// Static Nutrition — Google Sheets Two-Way Sync (Google Identity Services + Sheets API v4)
// Compatible with the existing `Static` spreadsheet (112LoY2s15FwEAFg2CBPoIkDqRWhapM1AgnecYr1699c)
// and OAuth Web Client ID from Google Cloud project `static-517803`.
//
// Safety: Writes ONLY columns A:E on `🍴 Food Log` so the sheet's arrayformulas in F:R stay intact.

import { MEAL_SLOTS, DEFAULT_GOALS, uid } from './store.js';

export const DEFAULT_GOOGLE_CLIENT_ID = '722829046188-qtai3u79tivi1559ju8teo8ltr442fel.apps.googleusercontent.com';

const TABS = {
  nutrition: '🥗 Nutrition Tracker',
  foodLog: '🍴 Food Log',
  library: '📖 Food Library',
};

// Matches Static's exact row mapping for `🥗 Nutrition Tracker!E11:E23`
const GOAL_ROWS = [
  'cal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'satFat',
  null, // E18 is "4 minerals" label — never overwrite
  'sodium', 'potassium', 'calcium', 'magnesium', 'water',
];

const SCOPES = 'https://www.googleapis.com/auth/spreadsheets';

let accessToken = null;
let tokenExpiresAt = 0;
let gsiPromise = null;

function loadGIS() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gsiPromise) return gsiPromise;
  gsiPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      gsiPromise = null;
      reject(new Error('Could not load Google Sign-In script. Check internet or CSP.'));
    };
    document.head.appendChild(s);
  });
  return gsiPromise;
}

export function isConnected() {
  return Boolean(accessToken && Date.now() < tokenExpiresAt - 15000);
}

export function disconnectGoogle() {
  if (accessToken && window.google?.accounts?.oauth2?.revoke) {
    try { window.google.accounts.oauth2.revoke(accessToken); } catch {}
  }
  accessToken = null;
  tokenExpiresAt = 0;
}

export async function connectGoogle(clientId) {
  const cid = (clientId || DEFAULT_GOOGLE_CLIENT_ID).trim();
  if (!cid) throw new Error('Missing Google OAuth Client ID.');
  await loadGIS();
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: cid,
      scope: SCOPES,
      callback: (resp) => {
        if (resp.error) {
          reject(new Error(resp.error_description || resp.error));
          return;
        }
        accessToken = resp.access_token;
        tokenExpiresAt = Date.now() + (Number(resp.expires_in) || 3500) * 1000;
        resolve({ connected: true, expiresAt: tokenExpiresAt });
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Google sign-in popup was closed or blocked.'));
      },
    });
    client.requestAccessToken({ prompt: accessToken ? '' : 'consent' });
  });
}

async function sheetsFetch(sheetId, path, options = {}) {
  if (!isConnected()) throw new Error('Connect Google first to sync with your Static sheet.');
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    if (res.status === 401) {
      accessToken = null;
      tokenExpiresAt = 0;
      throw new Error('Google session expired — tap Connect Google again.');
    }
    throw new Error(`Sheets API ${res.status}: ${txt.slice(0, 180)}`);
  }
  return res.json();
}

function parseSheetNum(v) {
  if (v === null || v === undefined || v === '') return 0;
  const n = parseFloat(String(v).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : 0;
}

/**
 * Safely parse dates from Google Sheets formatted cells (e.g. "Mon, Dec 14", "12/14/2026", "2026-12-14").
 * Avoids the classic JS bug where yearless dates default to 2001.
 */
function parseSheetDate(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const slash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) {
    return `${slash[3]}-${slash[1].padStart(2, '0')}-${slash[2].padStart(2, '0')}`;
  }
  // Google Sheets serial number fallback
  if (/^\d{5}$/.test(s)) {
    const utcMs = (Number(s) - 25569) * 86400 * 1000;
    const d = new Date(utcMs);
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }
  // Yearless formatted date like "Mon, Dec 14"
  const curYear = new Date().getFullYear();
  const hasYear = /\b20\d{2}\b/.test(s);
  const candidate = hasYear ? s : `${s}, ${curYear}`;
  const dt = new Date(candidate);
  if (!Number.isNaN(dt.getTime())) {
    const y = dt.getFullYear();
    return `${y}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }
  return null;
}

function normalizeMealId(raw) {
  const s = String(raw || '').toLowerCase();
  if (s.includes('breakfast')) return 'breakfast';
  if (s.includes('lunch')) return 'lunch';
  if (s.includes('dinner')) return 'dinner';
  if (s.includes('drink')) return 'drink';
  return 'snack';
}

function splitGroup(groupFull) {
  const g = String(groupFull || '⭐ My Foods').trim();
  const m = g.match(/^(\S+)\s+(.+)$/);
  return {
    groupFull: g,
    emoji: m ? m[1] : '🍽️',
    group: m ? m[2] : g,
  };
}

/**
 * Pulls goals, full food library, and food log from the user's Static Google Sheet.
 */
export async function pullFromSheet(store) {
  const sheetId = store.state.syncConfig.sheetId;
  const ranges = [
    `'${TABS.nutrition}'!E11:E23`,
    `'${TABS.library}'!A5:P`,
    `'${TABS.foodLog}'!A5:R`,
  ].map(r => `ranges=${encodeURIComponent(r)}`).join('&');

  const json = await sheetsFetch(sheetId, `/values:batchGet?${ranges}&valueRenderOption=FORMATTED_VALUE`);
  const [goalsRes, libRes, logRes] = json.valueRanges || [];

  // 1) Goals
  const goalPatch = {};
  (goalsRes?.values || []).forEach((row, idx) => {
    const key = GOAL_ROWS[idx];
    if (!key) return;
    const val = parseSheetNum(row?.[0]);
    if (val > 0) goalPatch[key] = val;
  });

  // 2) Food Library
  const libRows = libRes?.values || [];
  const existingByName = new Map(store.getAllFoods().map(f => [f.name.toLowerCase(), f]));
  let libUpdated = 0;
  let libAdded = 0;
  for (const r of libRows) {
    const groupFull = (r[0] || '').trim();
    const name = (r[1] || '').trim();
    if (!groupFull || !name) continue;
    const g = splitGroup(groupFull);
    const data = {
      ...g,
      name,
      serving: (r[2] || '1 serving').trim(),
      cal: parseSheetNum(r[3]), protein: parseSheetNum(r[4]), carbs: parseSheetNum(r[5]), fat: parseSheetNum(r[6]),
      satFat: parseSheetNum(r[7]), fiber: parseSheetNum(r[8]), sugar: parseSheetNum(r[9]),
      sodium: parseSheetNum(r[10]), potassium: parseSheetNum(r[11]), calcium: parseSheetNum(r[12]),
      magnesium: parseSheetNum(r[13]), water: parseSheetNum(r[14]),
      sub: (r[15] || '').trim(),
    };
    const ex = existingByName.get(name.toLowerCase());
    if (ex) {
      store.state.foodOverrides[ex.id] = data;
      libUpdated++;
    } else {
      store.state.customFoods.push({ id: uid('sheet'), ...data, custom: true });
      libAdded++;
    }
  }

  // 3) Food Log
  const logRows = logRes?.values || [];
  const parsedEntries = [];
  const byName = new Map(store.getAllFoods().map(f => [f.name.toLowerCase(), f]));
  logRows.forEach((r, idx) => {
    const date = parseSheetDate(r[0]);
    const name = (r[3] || '').trim();
    if (!date || !name) return;
    const meal = normalizeMealId(r[1]);
    const g = splitGroup(r[2]);
    const servings = Math.max(0.05, parseSheetNum(r[4]) || 1);
    const matched = byName.get(name.toLowerCase());
    // Note: columns G:R in the sheet are row totals (servings × unit), so divide back to per-serving
    const unit = (colIdx, fallback) => {
      const cell = r[colIdx];
      if (cell !== undefined && cell !== '') return parseSheetNum(cell) / servings;
      return fallback || 0;
    };
    parsedEntries.push({
      id: `gs_${idx + 5}`,
      sheetRow: idx + 5,
      date,
      meal,
      foodId: matched?.id || `gs_food_${idx}`,
      name,
      group: g.group,
      emoji: matched?.emoji || g.emoji,
      servings,
      serving: (r[5] || matched?.serving || '1 serving').trim(),
      cal: unit(6, matched?.cal),
      protein: unit(7, matched?.protein),
      carbs: unit(8, matched?.carbs),
      fat: unit(9, matched?.fat),
      satFat: unit(10, matched?.satFat),
      fiber: unit(11, matched?.fiber),
      sugar: unit(12, matched?.sugar),
      sodium: unit(13, matched?.sodium),
      potassium: unit(14, matched?.potassium),
      calcium: unit(15, matched?.calcium),
      magnesium: unit(16, matched?.magnesium),
      water: unit(17, matched?.water),
      loggedAt: `${date}T12:${String(idx % 60).padStart(2, '0')}:00`,
      synced: true,
    });
  });

  // Preserve any local unsynced entries added while offline
  const unsynced = store.state.entries.filter(e => !e.synced && !String(e.id).startsWith('seed_') && !String(e.id).startsWith('gs_'));
  store.state.goals = { ...DEFAULT_GOALS, ...store.state.goals, ...goalPatch };
  store.state.entries = [...parsedEntries, ...unsynced];
  store.state.syncConfig.lastSyncAt = new Date().toISOString();
  store._save();

  return {
    goalsUpdated: Object.keys(goalPatch).length,
    foodsCount: libUpdated + libAdded,
    entriesCount: parsedEntries.length,
    unsyncedCount: unsynced.length,
  };
}

/**
 * Append a single logged entry to `🍴 Food Log!A:E` (leaving F:R formulas untouched).
 */
export async function appendEntryToSheet(store, entry) {
  const sheetId = store.state.syncConfig.sheetId;
  const mealObj = MEAL_SLOTS.find(m => m.id === entry.meal);
  const groupFull = `${entry.emoji || '🍽️'} ${entry.group || 'My Foods'}`.trim();
  const range = encodeURIComponent(`'${TABS.foodLog}'!A5:E`);
  await sheetsFetch(sheetId, `/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
    method: 'POST',
    body: JSON.stringify({
      values: [[entry.date, mealObj?.sheetLabel || '🍎 Snack', groupFull, entry.name, Number(entry.servings) || 1]],
    }),
  });
  entry.synced = true;
  store.state.syncConfig.lastSyncAt = new Date().toISOString();
  store._save();
}

/**
 * Push all unsynced local entries to `🍴 Food Log!A:E`.
 */
export async function pushUnsyncedEntries(store) {
  const sheetId = store.state.syncConfig.sheetId;
  const pending = store.state.entries.filter(e => !e.synced && !String(e.id).startsWith('seed_') && !String(e.id).startsWith('gs_'));
  if (!pending.length) return { pushed: 0 };
  const values = pending.map(entry => {
    const mealObj = MEAL_SLOTS.find(m => m.id === entry.meal);
    const groupFull = `${entry.emoji || '🍽️'} ${entry.group || 'My Foods'}`.trim();
    return [entry.date, mealObj?.sheetLabel || '🍎 Snack', groupFull, entry.name, Number(entry.servings) || 1];
  });
  const range = encodeURIComponent(`'${TABS.foodLog}'!A5:E`);
  await sheetsFetch(sheetId, `/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
    method: 'POST',
    body: JSON.stringify({ values }),
  });
  for (const e of pending) e.synced = true;
  store.state.syncConfig.lastSyncAt = new Date().toISOString();
  store._save();
  return { pushed: pending.length };
}

/**
 * Push daily goals to `🥗 Nutrition Tracker!E11:E23` (skipping E18 "4 minerals" via batchUpdate).
 */
export async function pushGoalsToSheet(store) {
  const sheetId = store.state.syncConfig.sheetId;
  const g = store.state.goals;
  const data = [
    { range: `'${TABS.nutrition}'!E11:E17`, values: GOAL_ROWS.slice(0, 7).map(k => [g[k] ?? 0]) },
    { range: `'${TABS.nutrition}'!E19:E23`, values: GOAL_ROWS.slice(8).map(k => [g[k] ?? 0]) },
  ];
  await sheetsFetch(sheetId, '/values:batchUpdate', {
    method: 'POST',
    body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data }),
  });
  store.state.syncConfig.lastSyncAt = new Date().toISOString();
  store._save();
}
