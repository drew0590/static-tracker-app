// Static Nutrition — Main Application Controller & Views
import {
  store, MEAL_SLOTS, GOAL_PRESETS, WATER_SHORTCUTS,
  todayISO, addDays, formatFriendlyDate, formatLongDate
} from './store.js';
import {
  renderCalorieRing, renderMacroDonut, renderBarTrendChart, renderMealStackedBar
} from './charts.js';
import {
  DEFAULT_GOOGLE_CLIENT_ID, isConnected, connectGoogle, disconnectGoogle,
  pullFromSheet, pushUnsyncedEntries, pushGoalsToSheet
} from './google-sync.js';

const ICONS = {
  today: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  meals: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9h8M8 13h5"/></svg>`,
  library: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  trends: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 5-6"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09c-.658.003-1.25.396-1.51 1z"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  chevL: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
  chevR: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
  close: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  star: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  starFill: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="currentColor" stroke-width="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  download: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>`,
};

const ui = {
  view: 'today',
  date: todayISO(),
  libQuery: '',
  libGroup: 'ALL',
  libSort: 'name',
  trendDays: 14,
  modal: null, // { type, ... }
  quickLogMeal: 'breakfast',
  quickLogQuery: '',
};

// True only when opened from a Home Screen icon on an iPhone or iPad (nothing else sets this)
const isIOSHomeScreenApp = window.navigator.standalone === true;

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(v, decimals = 0) {
  const n = Number(v) || 0;
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function showToast(message, { undo = false } = {}) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${esc(message)}</span>${undo ? `<button class="toast-undo" type="button">Undo</button>` : ''}`;
  if (undo) {
    el.querySelector('.toast-undo').addEventListener('click', () => {
      const restored = store.undoDelete();
      if (restored) showToast(`Restored ${restored.name}`);
      el.remove();
    });
  }
  toastRoot.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, undo ? 4800 : 2600);
}

/* ---------------- Shell Rendering ---------------- */
function renderApp() {
  document.documentElement.setAttribute('data-theme', store.state.theme || 'light');
  const todayStats = store.getTotalsForDate(ui.date);
  const waterPct = Math.min(100, (todayStats.totals.water / Math.max(1, store.state.goals.water)) * 100);
  const isDark = store.state.theme === 'dark';
  const foodCount = store.getAllFoods().length;

  const navItems = [
    { id: 'today', label: 'Today', icon: ICONS.today, badge: todayStats.entryCount || '' },
    { id: 'meals', label: 'Combos', icon: ICONS.meals, badge: store.state.combos.length || '' },
    { id: 'library', label: 'Food Library', icon: ICONS.library, badge: foodCount },
    { id: 'trends', label: 'Trends', icon: ICONS.trends, badge: '' },
    { id: 'settings', label: 'Goals & Sync', icon: ICONS.settings, badge: '' },
  ];
  // Phones open Combos from Today, so the bottom bar keeps Today highlighted there
  const onTodayTab = ui.view === 'today' || ui.view === 'meals';

  appEl.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar" aria-label="Primary navigation">
        <a href="#today" class="brand" data-nav="today">
          <img src="./assets/icon.svg" alt="Static Nutrition logo" width="36" height="36" />
          <div class="brand-text">
            <span class="brand-name">Static Nutrition</span>
            <span class="brand-sub">Order to disorder</span>
          </div>
        </a>

        <button class="sidebar-cta" type="button" data-action="open-quick-log" id="sidebar-log-btn">
          ${ICONS.plus.replace('<svg', '<svg width="17" height="17"')}
          <span>Log Food</span>
          <span class="kbd">/</span>
        </button>

        <nav class="nav-list">
          ${navItems.map(n => `
            <button type="button" class="nav-item ${ui.view === n.id ? 'active' : ''}" data-nav="${n.id}">
              ${n.icon}
              <span>${n.label}</span>
              ${n.badge ? `<span class="nav-badge tnum">${n.badge}</span>` : ''}
            </button>
          `).join('')}
        </nav>

        <div class="sidebar-water">
          <div class="sidebar-water-head">
            <span>💧 Hydration</span>
            <span class="sidebar-water-val">${todayStats.totals.water.toFixed(1)} / ${store.state.goals.water} cups</span>
          </div>
          <div class="water-bar-track">
            <div class="water-bar-fill" style="width:${waterPct.toFixed(1)}%"></div>
          </div>
          <div class="sidebar-water-btns">
            <button type="button" class="mini-pill-btn" data-action="quick-water" data-idx="0">+1 cup</button>
            <button type="button" class="mini-pill-btn" data-action="quick-water" data-idx="2">+20 oz</button>
          </div>
        </div>

        <div class="sidebar-footer">
          <button type="button" class="theme-toggle" data-action="toggle-theme" aria-label="Toggle color theme">
            ${isDark ? ICONS.sun : ICONS.moon}
            <span>${isDark ? 'Light' : 'Dark'}</span>
          </button>
          <span class="sync-dot" title="Google Sheets sync status">${isConnected() ? 'Sheets connected' : 'Offline ready'}</span>
        </div>
      </aside>

      <header class="mobile-header">
        <a href="#today" class="brand" data-nav="today" style="padding:0;">
          <img src="./assets/icon.svg" alt="Static Nutrition" width="32" height="32" />
          <div class="brand-text">
            <span class="brand-name" style="font-size:15.5px;">Static Nutrition</span>
          </div>
        </a>
        <div style="display:flex;gap:8px;align-items:center;">
          <button type="button" class="theme-toggle" data-action="toggle-theme" aria-label="Toggle theme" style="padding:7px;">
            ${isDark ? ICONS.sun : ICONS.moon}
          </button>
          <button type="button" class="btn btn-primary btn-sm" data-action="open-quick-log">+ Log</button>
        </div>
      </header>

      <main class="main-wrap">
        <div class="main-inner view-enter" id="view-container">
          ${renderCurrentView(todayStats)}
        </div>
      </main>

      <nav class="bottom-nav" aria-label="Mobile navigation">
        <button type="button" class="bnav-item ${onTodayTab ? 'active' : ''}" data-nav="today">${ICONS.today}<span>Today</span></button>
        <button type="button" class="bnav-item ${ui.view === 'library' ? 'active' : ''}" data-nav="library">${ICONS.library}<span>Library</span></button>
        <button type="button" class="bnav-fab" data-action="open-quick-log" aria-label="Log food">${ICONS.plus}</button>
        <button type="button" class="bnav-item ${ui.view === 'trends' ? 'active' : ''}" data-nav="trends">${ICONS.trends}<span>Trends</span></button>
        <button type="button" class="bnav-item ${ui.view === 'settings' ? 'active' : ''}" data-nav="settings">${ICONS.settings}<span>Goals</span></button>
      </nav>
    </div>
  `;

  renderModal();
}

function renderCurrentView(todayStats) {
  switch (ui.view) {
    case 'meals': return renderCombosView();
    case 'library': return renderLibraryView();
    case 'trends': return renderTrendsView();
    case 'settings': return renderSettingsView();
    default: return renderTodayView(todayStats);
  }
}

/* ---------------- VIEW 1: TODAY ---------------- */
function renderTodayView(stats) {
  const g = store.state.goals;
  const t = stats.totals;
  const remaining = Math.round(g.cal - t.cal);
  const isToday = ui.date === todayISO();
  const loggedDates = store.getLoggedDates();
  const gapData = store.getGapSuggestions(ui.date, 4);

  const macroRows = [
    { label: 'Protein', val: t.protein, goal: g.protein, unit: 'g', color: 'var(--c-protein)' },
    { label: 'Carbs', val: t.carbs, goal: g.carbs, unit: 'g', color: 'var(--c-carbs)' },
    { label: 'Fat', val: t.fat, goal: g.fat, unit: 'g', color: 'var(--c-fat)' },
    { label: 'Fiber', val: t.fiber, goal: g.fiber, unit: 'g', color: 'var(--c-fiber)' },
  ];

  const electrolytes = [
    {
      emoji: '🧂', name: 'Sodium', val: t.sodium, goal: g.sodium, max: g.sodiumMax || 2300,
      note: t.sodium > (g.sodiumMax || 2300) ? `Over ${fmtNum(g.sodiumMax || 2300)} max` : `goal ${fmtNum(g.sodium)} · max ${fmtNum(g.sodiumMax || 2300)}`,
      warn: t.sodium > (g.sodiumMax || 2300),
      color: t.sodium > (g.sodiumMax || 2300) ? 'var(--c-limit)' : 'var(--c-electrolyte)',
    },
    {
      emoji: '🍌', name: 'Potassium', val: t.potassium, goal: g.potassium,
      note: `goal ${fmtNum(g.potassium)} mg`, warn: false, color: 'var(--brand)',
    },
    {
      emoji: '🥛', name: 'Calcium', val: t.calcium, goal: g.calcium,
      note: `goal ${fmtNum(g.calcium)} mg`, warn: false, color: 'var(--c-water)',
    },
    {
      emoji: '🌰', name: 'Magnesium', val: t.magnesium, goal: g.magnesium,
      note: `goal ${fmtNum(g.magnesium)} mg`, warn: false, color: 'var(--c-fiber)',
    },
  ];

  const satPct = g.satFat > 0 ? Math.round((t.satFat / g.satFat) * 100) : 0;
  const sugPct = g.sugar > 0 ? Math.round((t.sugar / g.sugar) * 100) : 0;
  const sodPct = g.sodiumMax > 0 ? Math.round((t.sodium / g.sodiumMax) * 100) : 0;
  const limitStatus = (pct) => pct === 0 ? { cls: '', txt: 'None yet' } : pct <= 75 ? { cls: 'ok', txt: 'In range' } : pct <= 100 ? { cls: 'warn', txt: 'Near limit' } : { cls: 'over', txt: 'Over limit' };

  const mc = stats.macroCalories;
  const pctOf = (v) => mc.total > 0 ? Math.round((v / mc.total) * 100) : 0;

  return `
    <div class="view-header">
      <div>
        <h1 class="view-title">${formatFriendlyDate(ui.date)}</h1>
        <p class="view-subtitle">${formatLongDate(ui.date)} · ${stats.entryCount} ${stats.entryCount === 1 ? 'item' : 'items'} logged</p>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        ${!isToday ? `<button type="button" class="today-pill" data-action="jump-today">Jump to today</button>` : ''}
        <div class="date-bar">
          <button type="button" class="date-nav-btn" data-action="step-date" data-delta="-1" aria-label="Previous day">${ICONS.chevL}</button>
          <div class="date-picker-trigger">
            <span>📅 ${formatFriendlyDate(ui.date)}</span>
            <input type="date" id="date-input" value="${ui.date}" aria-label="Pick date" />
          </div>
          <button type="button" class="date-nav-btn" data-action="step-date" data-delta="1" aria-label="Next day">${ICONS.chevR}</button>
        </div>
      </div>
    </div>

    ${loggedDates.length > 0 ? `
      <div class="history-strip">
        <span style="font-size:11.5px;font-weight:700;color:var(--ink-muted);text-transform:uppercase;letter-spacing:0.04em;">Logged days:</span>
        ${loggedDates.slice(0, 6).map(d => {
          const dayCal = Math.round(store.getTotalsForDate(d.date).totals.cal);
          return `<button type="button" class="history-chip ${ui.date === d.date ? 'active' : ''}" data-action="set-date" data-date="${d.date}">
            ${d.date.slice(5)} · ${dayCal > 0 ? `${fmtNum(dayCal)} kcal` : `${d.count} water`}
          </button>`;
        }).join('')}
        ${stats.entryCount === 0 && loggedDates[0] ? `
          <button type="button" class="history-chip" data-action="copy-day" data-src="${loggedDates[0].date}" style="border-style:dashed;color:var(--brand);">
            + Copy ${loggedDates[0].date.slice(5)} into ${formatFriendlyDate(ui.date)}
          </button>
        ` : ''}
      </div>
    ` : ''}

    <section class="hero-grid" aria-label="Daily nutrition summary">
      <div class="calorie-hero">
        <div class="hero-ring-wrap">
          ${renderCalorieRing(t.cal, g.cal)}
          <div class="hero-ring-center">
            <span class="hero-cal-num">${fmtNum(Math.round(t.cal))}</span>
            <span class="hero-cal-unit">of ${fmtNum(g.cal)} kcal</span>
            <span class="hero-cal-sub ${remaining < 0 ? 'over' : ''}">
              ${remaining >= 0 ? `${fmtNum(remaining)} left` : `${fmtNum(Math.abs(remaining))} over`}
            </span>
          </div>
        </div>
        <div class="hero-macros">
          ${macroRows.map(m => {
            const pct = m.goal > 0 ? Math.min(100, (m.val / m.goal) * 100) : 0;
            const rawPct = m.goal > 0 ? Math.round((m.val / m.goal) * 100) : 0;
            return `
              <div class="macro-row">
                <div class="macro-row-top">
                  <span class="macro-label"><span class="dot" style="background:${m.color}"></span>${m.label}</span>
                  <span class="macro-val">${m.val.toFixed(m.val % 1 === 0 ? 0 : 1)}${m.unit} <span class="macro-goal">/ ${m.goal}${m.unit} · ${rawPct}%</span></span>
                </div>
                <div class="bar-track">
                  <div class="bar-fill" style="width:${pct.toFixed(1)}%;background:${m.color}"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card hydro-electro-card">
        <div>
          <div class="card-head" style="margin-bottom:12px;">
            <span class="card-title">⚡ Electrolytes</span>
            <span class="electro-badge ${stats.electroMet >= 3 ? 'good' : ''}">${stats.electroMet} of 4 at goal</span>
          </div>
          <div class="electro-grid">
            ${electrolytes.map(el => {
              const pct = el.goal > 0 ? Math.min(100, (el.val / el.goal) * 100) : 0;
              return `
                <div class="electro-tile ${el.warn ? 'warn' : ''}">
                  <div class="electro-tile-head">
                    <span>${el.emoji} ${el.name}</span>
                    <span class="tnum">${Math.round((el.val / Math.max(1, el.goal)) * 100)}%</span>
                  </div>
                  <div class="electro-tile-val">${fmtNum(Math.round(el.val))}<span style="font-size:11px;font-weight:600;color:var(--ink-muted);"> mg</span></div>
                  <div class="bar-track" style="height:5px;">
                    <div class="bar-fill" style="width:${pct.toFixed(1)}%;background:${el.color}"></div>
                  </div>
                  <span class="electro-tile-goal">${el.note}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="quick-water-strip">
          <div class="qw-info">
            <span style="font-size:22px;">💧</span>
            <div>
              <div class="qw-num">${t.water.toFixed(1)} <span style="font-size:13px;font-weight:600;color:var(--ink-muted);">/ ${g.water} cups</span></div>
              <div style="font-size:11.5px;color:var(--ink-muted);font-weight:600;">Quick-add water</div>
            </div>
          </div>
          <div class="qw-btns">
            ${WATER_SHORTCUTS.slice(0, 4).map((sc, i) => `
              <button type="button" class="mini-pill-btn" data-action="quick-water" data-idx="${i}" title="${sc.sub}">${sc.label}</button>
            `).join('')}
          </div>
        </div>
      </div>
    </section>

    <section class="limits-strip" aria-label="Daily limits">
      ${[
        { label: '🧈 Saturated fat', val: t.satFat, max: g.satFat, unit: 'g', pct: satPct },
        { label: '🍬 Added sugar', val: t.sugar, max: g.sugar, unit: 'g', pct: sugPct },
        { label: '🧂 Sodium ceiling', val: t.sodium, max: g.sodiumMax || 2300, unit: 'mg', pct: sodPct },
      ].map(item => {
        const st = limitStatus(item.pct);
        const color = st.cls === 'over' ? 'var(--c-limit)' : st.cls === 'warn' ? 'var(--c-carbs)' : 'var(--brand)';
        return `
          <div class="limit-item">
            <div class="limit-head">
              <span>${item.label}</span>
              <span class="limit-status ${st.cls}">${st.txt}</span>
            </div>
            <div style="display:flex;align-items:baseline;justify-content:space-between;font-variant-numeric:tabular-nums;">
              <strong style="font-size:17px;font-family:var(--font-display);">${item.unit === 'mg' ? fmtNum(Math.round(item.val)) : item.val.toFixed(1)}${item.unit}</strong>
              <span style="font-size:12px;color:var(--ink-muted);font-weight:600;">limit ${fmtNum(item.max)}${item.unit} (${item.pct}%)</span>
            </div>
            <div class="bar-track" style="height:6px;">
              <div class="bar-fill" style="width:${Math.min(100, item.pct)}%;background:${color}"></div>
            </div>
          </div>
        `;
      }).join('')}
    </section>

    <section class="today-split">
      <div>
        <div class="card-head" style="margin-bottom:12px;padding:0 2px;">
          <h2 class="card-title" style="font-size:19px;">Meals & Drinks</h2>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-secondary btn-sm combos-btn" data-nav="meals">Combos</button>
            <button type="button" class="btn btn-primary btn-sm" data-action="open-quick-log">+ Add food</button>
          </div>
        </div>

        ${MEAL_SLOTS.map(slot => {
          const b = stats.byMeal[slot.id];
          return `
            <div class="meal-group">
              <div class="meal-header">
                <div class="meal-header-left">
                  <span class="meal-emoji">${slot.emoji}</span>
                  <div>
                    <div class="meal-title">${slot.label}</div>
                    <div class="meal-stats">
                      ${b.count === 0 ? 'Nothing logged' : `${Math.round(b.cal)} kcal · ${b.protein.toFixed(0)}g P · ${b.carbs.toFixed(0)}g C · ${b.fat.toFixed(0)}g F${b.water > 0 ? ` · ${b.water.toFixed(1)} cups` : ''}`}
                    </div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;">
                  ${b.count >= 2 && slot.id !== 'drink' ? `
                    <button type="button" class="btn btn-ghost btn-sm" data-action="save-meal-combo" data-meal="${slot.id}" title="Save as reusable combo">Save combo</button>
                  ` : ''}
                  <button type="button" class="meal-add-btn" data-action="open-quick-log" data-meal="${slot.id}">+ Add</button>
                </div>
              </div>
              <div class="meal-items">
                ${b.count === 0 ? `
                  <div class="meal-empty">
                    <span>Tap + Add to log ${slot.label.toLowerCase()}</span>
                  </div>
                ` : b.entries.map(e => {
                  const s = Number(e.servings) || 1;
                  return `
                    <div class="log-row">
                      <div class="log-row-emoji">${esc(e.emoji || '🍽️')}</div>
                      <div class="log-row-main">
                        <div class="log-row-name">${esc(e.name)}</div>
                        <div class="log-row-meta">
                          ${s % 1 === 0 ? s : s.toFixed(2)}× ${esc(e.serving)}
                          ${e.water > 0 ? ` · ${(e.water * s).toFixed(1)} cups` : ''}
                        </div>
                      </div>
                      <div class="log-row-cals">
                        <strong>${Math.round(e.cal * s)} kcal</strong>
                        <span>${(e.protein * s).toFixed(1)}g P</span>
                      </div>
                      <div class="log-row-actions">
                        <button type="button" class="icon-btn" data-action="edit-entry" data-id="${e.id}" title="Edit servings or meal" aria-label="Edit ${esc(e.name)}">${ICONS.edit}</button>
                        <button type="button" class="icon-btn" data-action="dup-entry" data-id="${e.id}" title="Duplicate entry" aria-label="Duplicate ${esc(e.name)}">${ICONS.copy}</button>
                        <button type="button" class="icon-btn danger" data-action="del-entry" data-id="${e.id}" title="Delete" aria-label="Delete ${esc(e.name)}">${ICONS.trash}</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="side-stack">
        <div class="card">
          <div class="card-head">
            <h3 class="card-title">Where calories came from</h3>
            <span class="card-meta">Macro split</span>
          </div>
          <div class="donut-layout">
            <div class="donut-svg-wrap">
              ${renderMacroDonut(mc.protein, mc.carbs, mc.fat)}
            </div>
            <div class="donut-legend">
              <div class="legend-row">
                <span class="legend-label"><span class="dot" style="background:var(--c-protein)"></span>Protein</span>
                <span class="legend-val">${t.protein.toFixed(0)}g <span class="legend-pct">${pctOf(mc.protein)}%</span></span>
              </div>
              <div class="legend-row">
                <span class="legend-label"><span class="dot" style="background:var(--c-carbs)"></span>Carbs</span>
                <span class="legend-val">${t.carbs.toFixed(0)}g <span class="legend-pct">${pctOf(mc.carbs)}%</span></span>
              </div>
              <div class="legend-row">
                <span class="legend-label"><span class="dot" style="background:var(--c-fat)"></span>Fat</span>
                <span class="legend-val">${t.fat.toFixed(0)}g <span class="legend-pct">${pctOf(mc.fat)}%</span></span>
              </div>
            </div>
          </div>
          <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border);">
            <div style="font-size:12px;font-weight:700;color:var(--ink-secondary);margin-bottom:8px;">Share by meal</div>
            ${renderMealStackedBar(stats.byMeal, MEAL_SLOTS)}
          </div>
        </div>

        <div class="card">
          <div class="card-head" style="margin-bottom:10px;">
            <div>
              <h3 class="card-title">Smart gap picks</h3>
              <span class="card-meta">
                ${gapData.focus ? `Biggest need: ${gapData.focus.label} (${Math.round(gapData.focus.gap)}${gapData.focus.unit} left)` : 'All core targets met!'}
              </span>
            </div>
          </div>
          ${gapData.items.length ? `
            <div class="suggestion-list">
              ${gapData.items.map(({ food, reason }) => `
                <div class="suggestion-item">
                  <div class="sug-emoji">${esc(food.emoji)}</div>
                  <div class="sug-body" data-action="inspect-food" data-id="${food.id}" style="cursor:pointer;">
                    <div class="sug-name">${esc(food.name)}</div>
                    <div class="sug-reason">${esc(reason)}</div>
                    <div class="sug-meta">${Math.round(food.cal)} kcal · ${esc(food.serving)}</div>
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm" data-action="quick-add-food" data-id="${food.id}" data-meal="snack">+ Log</button>
                </div>
              `).join('')}
            </div>
          ` : `
            <p style="font-size:13.5px;color:var(--ink-secondary);margin:0;">🎉 You nailed your protein, fiber, potassium, magnesium, and calcium goals for the day.</p>
          `}
        </div>

        <div class="card card-tight">
          <div class="card-head" style="margin-bottom:8px;">
            <h3 class="card-title" style="font-size:15px;">Meal-by-meal totals</h3>
          </div>
          <table class="meal-table">
            <thead>
              <tr><th>Meal</th><th>Cal</th><th>P</th><th>C</th><th>F</th><th>Fib</th></tr>
            </thead>
            <tbody>
              ${MEAL_SLOTS.map(s => {
                const b = stats.byMeal[s.id];
                return `<tr>
                  <td>${s.emoji} ${s.label}</td>
                  <td>${Math.round(b.cal)}</td>
                  <td>${b.protein.toFixed(0)}g</td>
                  <td>${b.carbs.toFixed(0)}g</td>
                  <td>${b.fat.toFixed(0)}g</td>
                  <td>${b.fiber.toFixed(0)}g</td>
                </tr>`;
              }).join('')}
              <tr>
                <td>Total</td>
                <td>${Math.round(t.cal)}</td>
                <td>${t.protein.toFixed(0)}g</td>
                <td>${t.carbs.toFixed(0)}g</td>
                <td>${t.fat.toFixed(0)}g</td>
                <td>${t.fiber.toFixed(0)}g</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

/* ---------------- VIEW 2: SAVED COMBOS ---------------- */
function renderCombosView() {
  const combos = store.state.combos || [];
  return `
    <div class="view-header">
      <div>
        <h1 class="view-title">Meal Combos</h1>
        <p class="view-subtitle">Bundle go-to meals and log every item in one tap into ${formatFriendlyDate(ui.date)}.</p>
      </div>
      <button type="button" class="btn btn-primary" data-action="open-new-combo">+ New combo</button>
    </div>

    ${combos.length === 0 ? `
      <div class="card empty-state">
        <div class="big-em">🍱</div>
        <h3>No meal combos yet</h3>
        <p>Log a breakfast or lunch on Today and hit "Save combo", or build one from scratch.</p>
        <button type="button" class="btn btn-primary" data-action="open-new-combo">Create first combo</button>
      </div>
    ` : `
      <div class="combo-grid">
        ${combos.map(c => {
          const resolved = (c.items || []).map(it => ({ ...it, food: store.getFoodById(it.foodId) })).filter(it => it.food);
          const sum = resolved.reduce((acc, it) => ({
            cal: acc.cal + it.food.cal * it.servings,
            p: acc.p + it.food.protein * it.servings,
            c: acc.c + it.food.carbs * it.servings,
            f: acc.f + it.food.fat * it.servings,
          }), { cal: 0, p: 0, c: 0, f: 0 });
          const slot = MEAL_SLOTS.find(m => m.id === c.meal);
          return `
            <div class="combo-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <div style="min-width:0;">
                  <span class="food-card-badge">${slot?.emoji || '🍽️'} ${slot?.label || 'Meal'}</span>
                  <h3 style="font-size:17px;margin-top:3px;overflow-wrap:break-word;">${esc(c.name)}</h3>
                </div>
                <button type="button" class="icon-btn danger" data-action="del-combo" data-id="${c.id}" aria-label="Delete combo">${ICONS.trash}</button>
              </div>
              <div class="food-card-macros">
                <div class="fm-cell"><strong>${Math.round(sum.cal)}</strong><span>kcal</span></div>
                <div class="fm-cell"><strong>${sum.p.toFixed(0)}g</strong><span>Prot</span></div>
                <div class="fm-cell"><strong>${sum.c.toFixed(0)}g</strong><span>Carbs</span></div>
                <div class="fm-cell"><strong>${sum.f.toFixed(0)}g</strong><span>Fat</span></div>
              </div>
              <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--ink-secondary);display:flex;flex-direction:column;gap:3px;">
                ${resolved.map(it => `<li>${it.servings}× ${esc(it.food.name)}</li>`).join('')}
              </ul>
              <button type="button" class="btn btn-primary" style="margin-top:auto;" data-action="log-combo" data-id="${c.id}">
                + Log to ${formatFriendlyDate(ui.date)}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

/* ---------------- VIEW 3: FOOD LIBRARY (627+ Foods) ---------------- */
function renderLibraryView() {
  const allGroups = store.getGroups();

  return `
    <div class="view-header">
      <div>
        <h1 class="view-title">Food Library</h1>
        <p class="view-subtitle">All ${store.getAllFoods().length} foods from your Static sheet — search by name, brand, or category.</p>
      </div>
      <button type="button" class="btn btn-primary" data-action="open-new-food">+ Create custom food</button>
    </div>

    <div style="display:flex;gap:10px;margin-bottom:12px;flex-wrap:wrap;align-items:center;">
      <div class="search-box" style="flex:1;min-width:240px;">
        ${ICONS.search}
        <input type="text" class="search-input" id="lib-search-input"
          placeholder="Search chicken, yogurt, chips, LMNT, Dave's Killer Bread..."
          value="${esc(ui.libQuery)}" autocomplete="off" />
        <button type="button" class="search-clear" data-action="clear-lib-search" aria-label="Clear search" ${ui.libQuery ? '' : 'hidden'}>${ICONS.close}</button>
      </div>
      <select class="select" id="lib-sort-select" style="width:auto;min-width:170px;" aria-label="Sort foods">
        <option value="name" ${ui.libSort === 'name' ? 'selected' : ''}>Sort: Relevance / A–Z</option>
        <option value="protein" ${ui.libSort === 'protein' ? 'selected' : ''}>Sort: Highest protein</option>
        <option value="fiber" ${ui.libSort === 'fiber' ? 'selected' : ''}>Sort: Highest fiber</option>
        <option value="potassium" ${ui.libSort === 'potassium' ? 'selected' : ''}>Sort: Highest potassium</option>
        <option value="magnesium" ${ui.libSort === 'magnesium' ? 'selected' : ''}>Sort: Highest magnesium</option>
        <option value="cal-asc" ${ui.libSort === 'cal-asc' ? 'selected' : ''}>Sort: Lowest calories</option>
      </select>
    </div>

    <div class="chip-row" role="tablist" aria-label="Food group filter">
      <button type="button" class="filter-chip ${ui.libGroup === 'ALL' ? 'active' : ''}" data-action="set-lib-group" data-group="ALL">All (${store.getAllFoods().length})</button>
      <button type="button" class="filter-chip ${ui.libGroup === 'FAVORITES' ? 'active' : ''}" data-action="set-lib-group" data-group="FAVORITES">★ Starred</button>
      <button type="button" class="filter-chip ${ui.libGroup === 'RECENT' ? 'active' : ''}" data-action="set-lib-group" data-group="RECENT">Recent</button>
      <button type="button" class="filter-chip ${ui.libGroup === 'CUSTOM' ? 'active' : ''}" data-action="set-lib-group" data-group="CUSTOM">⭐ My Foods</button>
      ${allGroups.filter(g => g.name !== 'My Foods').map(g => `
        <button type="button" class="filter-chip ${ui.libGroup === g.full ? 'active' : ''}" data-action="set-lib-group" data-group="${esc(g.full)}">
          ${g.emoji} ${esc(g.name)}
        </button>
      `).join('')}
    </div>

    <div id="lib-results">
      ${renderLibraryResults()}
    </div>
  `;
}

// Kept apart from the search field so typing can refresh the results without replacing the field
function renderLibraryResults() {
  let foods = store.searchFoods(ui.libQuery, ui.libGroup);

  if (ui.libSort === 'protein') foods = [...foods].sort((a, b) => b.protein - a.protein);
  else if (ui.libSort === 'cal-asc') foods = [...foods].sort((a, b) => a.cal - b.cal);
  else if (ui.libSort === 'fiber') foods = [...foods].sort((a, b) => b.fiber - a.fiber);
  else if (ui.libSort === 'potassium') foods = [...foods].sort((a, b) => b.potassium - a.potassium);
  else if (ui.libSort === 'magnesium') foods = [...foods].sort((a, b) => b.magnesium - a.magnesium);

  const displayLimit = 60;
  const shown = foods.slice(0, displayLimit);

  return `
    <div style="font-size:12.5px;font-weight:600;color:var(--ink-muted);margin:8px 2px 12px;">
      Showing ${shown.length} of ${foods.length} matches${foods.length > displayLimit ? ' — refine search or pick a category to narrow down' : ''}
    </div>

    ${shown.length === 0 ? `
      <div class="card empty-state">
        <div class="big-em">🔎</div>
        <h3>No foods matched</h3>
        <p>Try another keyword or add "${esc(ui.libQuery || 'this food')}" to My Foods.</p>
        <button type="button" class="btn btn-primary" data-action="open-new-food">+ Add custom food</button>
      </div>
    ` : `
      <div class="food-grid">
        ${shown.map(f => {
          const starred = store.isFavorite(f.id);
          return `
            <div class="food-card" data-action="inspect-food" data-id="${f.id}">
              <div class="food-card-top">
                <div style="min-width:0;">
                  <span class="food-card-badge">${esc(f.emoji)} ${esc(f.sub || f.group)}${f.edited ? ' · edited' : ''}${f.custom ? ' · custom' : ''}</span>
                  <div class="food-card-name">${esc(f.name)}</div>
                  <div class="food-card-serving">${esc(f.serving)}</div>
                </div>
                <button type="button" class="star-btn ${starred ? 'starred' : ''}" data-action="toggle-fav" data-id="${f.id}" aria-label="Favorite ${esc(f.name)}">
                  ${starred ? ICONS.starFill : ICONS.star}
                </button>
              </div>
              <div class="food-card-macros">
                <div class="fm-cell"><strong>${Math.round(f.cal)}</strong><span>kcal</span></div>
                <div class="fm-cell"><strong>${f.protein}g</strong><span>Prot</span></div>
                <div class="fm-cell"><strong>${f.carbs}g</strong><span>Carbs</span></div>
                <div class="fm-cell"><strong>${f.fat}g</strong><span>Fat</span></div>
              </div>
              <div class="food-card-foot">
                <span style="font-size:11px;color:var(--ink-muted);font-weight:600;">
                  ${[
                    f.fiber > 0 ? `🌾 ${f.fiber}g` : '',
                    f.potassium >= 150 ? `🍌 ${f.potassium}mg` : '',
                    f.water > 0 ? `💧 ${f.water}c` : '',
                  ].filter(Boolean).join(' · ')}
                </span>
                <button type="button" class="btn btn-secondary btn-sm" data-action="quick-add-food" data-id="${f.id}" data-meal="${f.water > 0 ? 'drink' : 'snack'}">+ Log</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

/* ---------------- VIEW 4: TRENDS & INSIGHTS ---------------- */
function renderTrendsView() {
  const tr = store.getTrends(ui.trendDays, todayISO());
  const g = store.state.goals;

  return `
    <div class="view-header">
      <div>
        <h1 class="view-title">Trends & Insights</h1>
        <p class="view-subtitle">Consistency across calories, protein, fiber, hydration, and electrolytes.</p>
      </div>
      <div class="seg-tabs" role="tablist">
        ${[7, 14, 30].map(d => `
          <button type="button" class="seg-tab ${ui.trendDays === d ? 'active' : ''}" data-action="set-trend-days" data-days="${d}">${d} days</button>
        `).join('')}
      </div>
    </div>

    <div class="kpi-row">
      <div class="kpi-card">
        <div class="kpi-label">Avg Daily Calories</div>
        <div class="kpi-value">${fmtNum(Math.round(tr.avgCal))}</div>
        <div class="kpi-sub">Goal ${fmtNum(g.cal)} kcal · ${tr.loggedDays} active days</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Avg Protein</div>
        <div class="kpi-value" style="color:var(--c-protein);">${tr.avgProtein.toFixed(0)}g</div>
        <div class="kpi-sub">${tr.proteinHits} of ${tr.loggedDays || 0} days hit ${g.protein}g</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Avg Hydration</div>
        <div class="kpi-value" style="color:var(--c-water);">${tr.avgWater.toFixed(1)}c</div>
        <div class="kpi-sub">Goal ${g.water} cups/day</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Avg Fiber</div>
        <div class="kpi-value" style="color:var(--c-fiber);">${tr.avgFiber.toFixed(1)}g</div>
        <div class="kpi-sub">Streak: ${tr.streak} ${tr.streak === 1 ? 'day' : 'days'}</div>
      </div>
    </div>

    <div class="trend-grid">
      <div class="card">
        <div class="card-head">
          <h3 class="card-title">Calories (kcal)</h3>
          <span class="card-meta">Last ${ui.trendDays} days</span>
        </div>
        <div class="chart-box">
          ${renderBarTrendChart({ series: tr.series, key: 'cal', goal: g.cal, color: 'var(--c-cal)', unit: ' kcal' })}
        </div>
      </div>
      <div class="card">
        <div class="card-head">
          <h3 class="card-title">Protein (g)</h3>
          <span class="card-meta">Last ${ui.trendDays} days</span>
        </div>
        <div class="chart-box">
          ${renderBarTrendChart({ series: tr.series, key: 'protein', goal: g.protein, color: 'var(--c-protein)', unit: 'g' })}
        </div>
      </div>
      <div class="card">
        <div class="card-head">
          <h3 class="card-title">Water (cups)</h3>
          <span class="card-meta">Last ${ui.trendDays} days</span>
        </div>
        <div class="chart-box">
          ${renderBarTrendChart({ series: tr.series, key: 'water', goal: g.water, color: 'var(--c-water)', unit: ' cups' })}
        </div>
      </div>
      <div class="card">
        <div class="card-head">
          <h3 class="card-title">Potassium (mg)</h3>
          <span class="card-meta">Avg ${fmtNum(Math.round(tr.avgPotassium))} mg</span>
        </div>
        <div class="chart-box">
          ${renderBarTrendChart({ series: tr.series, key: 'potassium', goal: g.potassium, color: 'var(--c-electrolyte)', unit: ' mg' })}
        </div>
      </div>
    </div>
  `;
}

/* ---------------- VIEW 5: GOALS & SYNC ---------------- */
function renderSettingsView() {
  const g = store.state.goals;
  const sc = store.state.syncConfig;

  const fields = [
    ['cal', 'Calories (kcal)'],
    ['protein', 'Protein (g)'],
    ['carbs', 'Carbs (g)'],
    ['fat', 'Fat (g)'],
    ['fiber', 'Fiber (g)'],
    ['sugar', 'Added sugar limit (g)'],
    ['satFat', 'Saturated fat limit (g)'],
    ['water', 'Water (cups)'],
    ['sodium', 'Sodium target (mg)'],
    ['sodiumMax', 'Sodium ceiling / max (mg)'],
    ['potassium', 'Potassium (mg)'],
    ['calcium', 'Calcium (mg)'],
    ['magnesium', 'Magnesium (mg)'],
  ];

  return `
    <div class="view-header">
      <div>
        <h1 class="view-title">Goals & Static Sync</h1>
        <p class="view-subtitle">Customize every target and keep your data linked with your Static Google Sheet.</p>
      </div>
    </div>

    <div class="settings-grid">
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Daily Targets</h2>
          <span class="card-meta">Updates live across app</span>
        </div>
        <div class="preset-grid">
          ${GOAL_PRESETS.map(p => `
            <button type="button" class="preset-btn" data-action="apply-preset" data-id="${p.id}"
              style="${store.state.activePresetId === p.id ? 'border-color:var(--brand);background:var(--brand-soft);' : ''}">
              <strong>${esc(p.name)}</strong>
              <span>${esc(p.desc)}</span>
            </button>
          `).join('')}
        </div>
        <form id="goals-form">
          <div class="goal-form-grid">
            ${fields.map(([k, lbl]) => `
              <div class="field">
                <label for="goal-${k}">${lbl}</label>
                <input class="input tnum" type="number" step="any" min="0" id="goal-${k}" name="${k}" value="${g[k] ?? 0}" />
              </div>
            `).join('')}
          </div>
          <div style="margin-top:16px;display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Save daily goals</button>
          </div>
        </form>
      </div>

      <div class="side-stack">
        <div class="card">
          <div class="card-head">
            <h2 class="card-title">Static Sheet Bridge</h2>
            <span class="electro-badge ${isConnected() ? 'good' : ''}">${isConnected() ? 'Connected' : 'Not connected'}</span>
          </div>
          <div class="info-banner">
            <span style="font-size:20px;">📊</span>
            <div>
              <strong>Two-way sync with your Static sheet</strong><br />
              Writes only columns <code>A:E</code> on <em>🍴 Food Log</em> so arrayformulas in <code>F:R</code> stay untouched.
              ${sc.lastSyncAt ? `<br/><span style="color:var(--ink-muted);font-size:11.5px;">Last synced: ${new Date(sc.lastSyncAt).toLocaleString()}</span>` : ''}
            </div>
          </div>

          <div class="field" style="margin-bottom:10px;">
            <label for="sync-sheet-id">Static Google Sheet ID</label>
            <input class="input" id="sync-sheet-id" value="${esc(sc.sheetId)}" style="font-size:12px;" />
          </div>
          <div class="field" style="margin-bottom:12px;">
            <label for="sync-client-id">Google OAuth Web Client ID (<code>static-517803</code>)</label>
            <input class="input" id="sync-client-id" value="${esc(sc.clientId || DEFAULT_GOOGLE_CLIENT_ID)}" style="font-size:11.5px;" />
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
            <button type="button" class="btn btn-secondary btn-sm" data-action="save-sync-id">Save config</button>
            <a class="btn btn-ghost btn-sm" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(sc.sheetId)}/edit" target="_blank" rel="noopener">Open in Sheets ↗</a>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
            ${isConnected() ? `
              <button type="button" class="btn btn-primary" data-action="gs-pull">↓ Pull goals, foods &amp; log from Sheet</button>
              <button type="button" class="btn btn-secondary" data-action="gs-push-log">↑ Push pending entries (${store.state.entries.filter(e => !e.synced && !String(e.id).startsWith('seed_') && !String(e.id).startsWith('gs_')).length})</button>
              <button type="button" class="btn btn-secondary" data-action="gs-push-goals">↑ Push daily goals to Sheet</button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="disconnect-google">Disconnect Google</button>
            ` : `
              ${isIOSHomeScreenApp ? `
                <div class="info-banner" style="margin-bottom:4px;">
                  <span style="font-size:20px;">🧭</span>
                  <div>
                    <strong>To sync, use Safari instead</strong><br />
                    Google sign-in usually doesn't work when this app is opened from the Home Screen. Open <strong>${esc(location.host)}</strong> in Safari and connect there.<br />
                    Safari keeps a separate log. To switch to it, export a JSON backup below and restore it in Safari, which replaces anything logged there.
                  </div>
                </div>
              ` : ''}
              <button type="button" class="btn ${isIOSHomeScreenApp ? 'btn-secondary' : 'btn-primary'}" data-action="connect-google">🔗 Connect Google to Sync</button>
              <p style="font-size:11.5px;color:var(--ink-muted);margin:2px 2px 0;line-height:1.45;">
                One-time step: add <code>${esc(location.origin)}</code> to <strong>Authorized JavaScript origins</strong> on your OAuth client in Google Cloud Console (<code>static-517803</code>).
              </p>
            `}
          </div>

          <div style="padding-top:14px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">
            <span style="font-size:11.5px;font-weight:700;color:var(--ink-muted);text-transform:uppercase;letter-spacing:0.04em;">Offline CSV &amp; Backup</span>
            <button type="button" class="btn btn-secondary btn-sm" data-action="export-csv">${ICONS.download} Export Food Log CSV (Sheet format)</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="export-json">${ICONS.download} Export full JSON backup</button>
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              ${ICONS.upload} Import Food Library CSV
              <input type="file" accept=".csv,text/csv" id="import-lib-csv" class="sr-only" />
            </label>
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              ${ICONS.upload} Restore JSON backup
              <input type="file" accept=".json,application/json" id="import-json-file" class="sr-only" />
            </label>
          </div>
        </div>

        <div class="card card-tight">
          <div class="card-head" style="margin-bottom:8px;">
            <h3 class="card-title" style="font-size:15px;">Reset</h3>
          </div>
          <p style="font-size:13px;color:var(--ink-secondary);margin:0 0 12px;">
            Restore the initial Static import (627 foods, default FDA goals, and the Dec 14–23 sample entries).
          </p>
          <button type="button" class="btn btn-danger btn-sm" data-action="reset-data">Reset to Static defaults</button>
        </div>
      </div>
    </div>
  `;
}

/* ---------------- MODALS ---------------- */
function renderModal() {
  if (!ui.modal) {
    modalRoot.innerHTML = '';
    return;
  }

  if (ui.modal.type === 'quick-log') {
    const matches = ui.quickLogQuery.trim()
      ? store.searchFoods(ui.quickLogQuery, 'ALL').slice(0, 24)
      : store.searchFoods('', 'RECENT').concat(store.searchFoods('', 'FAVORITES')).filter((f, i, arr) => arr.findIndex(x => x.id === f.id) === i).slice(0, 12);

    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet wide" role="dialog" aria-modal="true">
          <div class="modal-head">
            <div>
              <h2 class="modal-title">Quick Log Food</h2>
              <p class="view-subtitle" style="margin-top:2px;">Adding to <strong>${formatFriendlyDate(ui.date)}</strong></p>
            </div>
            <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">${ICONS.close}</button>
          </div>

          <div class="seg-tabs" style="width:100%;overflow-x:auto;margin-bottom:12px;">
            ${MEAL_SLOTS.map(s => `
              <button type="button" class="seg-tab ${ui.quickLogMeal === s.id ? 'active' : ''}" data-action="set-ql-meal" data-meal="${s.id}" style="flex:1;white-space:nowrap;">
                ${s.emoji} ${s.label}
              </button>
            `).join('')}
          </div>

          <div class="search-box">
            ${ICONS.search}
            <input type="text" class="search-input" id="ql-search-input"
              placeholder="Type any food from Static's 627-item library..."
              value="${esc(ui.quickLogQuery)}" autocomplete="off" />
          </div>

          <div class="ql-results" id="ql-results">
            ${renderQuickLogRows(matches)}
          </div>

          <div class="modal-foot" style="justify-content:space-between;">
            <button type="button" class="btn btn-ghost btn-sm" data-action="open-new-food">+ Custom food</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="close-modal">Done</button>
          </div>
        </div>
      </div>
    `;
    const inp = document.getElementById('ql-search-input');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
    return;
  }

  if (ui.modal.type === 'inspect-food') {
    const f = store.getFoodById(ui.modal.foodId);
    if (!f) { ui.modal = null; modalRoot.innerHTML = ''; return; }
    const s = ui.modal.servings ?? 1;
    const meal = ui.modal.meal ?? (f.water > 0 ? 'drink' : 'snack');
    const starred = store.isFavorite(f.id);

    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" role="dialog" aria-modal="true">
          <div class="modal-head">
            <div style="min-width:0;">
              <span class="food-card-badge">${esc(f.emoji)} ${esc(f.group)}${f.sub ? ` · ${esc(f.sub)}` : ''}</span>
              <h2 class="modal-title" style="margin-top:4px;">${esc(f.name)}</h2>
            </div>
            <div style="display:flex;gap:4px;">
              <button type="button" class="star-btn ${starred ? 'starred' : ''}" data-action="toggle-fav" data-id="${f.id}" aria-label="Favorite">${starred ? ICONS.starFill : ICONS.star}</button>
              <button type="button" class="icon-btn" data-action="open-edit-food" data-id="${f.id}" title="Edit food numbers">${ICONS.edit}</button>
              <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">${ICONS.close}</button>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
            <div class="field">
              <label>Servings</label>
              <div class="stepper">
                <button type="button" data-action="step-servings" data-delta="-0.5">−</button>
                <input type="number" step="0.25" min="0.25" id="inspect-servings" value="${s}" />
                <button type="button" data-action="step-servings" data-delta="0.5">+</button>
              </div>
            </div>
            <div class="field">
              <label for="inspect-meal">Meal slot</label>
              <select class="select" id="inspect-meal">
                ${MEAL_SLOTS.map(m => `<option value="${m.id}" ${meal === m.id ? 'selected' : ''}>${m.emoji} ${m.label}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="nfacts">
            ${renderNutritionFactsInner(f, s)}
          </div>

          <div class="modal-foot">
            <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-primary" data-action="confirm-log-inspect">Log to ${formatFriendlyDate(ui.date)}</button>
          </div>
        </div>
      </div>
    `;
    return;
  }

  if (ui.modal.type === 'edit-entry') {
    const e = store.state.entries.find(x => x.id === ui.modal.entryId);
    if (!e) { ui.modal = null; modalRoot.innerHTML = ''; return; }
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" role="dialog" aria-modal="true">
          <div class="modal-head">
            <div>
              <h2 class="modal-title">Edit Entry</h2>
              <p class="view-subtitle">${esc(e.emoji)} ${esc(e.name)} · ${esc(e.serving)}</p>
            </div>
            <button type="button" class="icon-btn" data-action="close-modal">${ICONS.close}</button>
          </div>
          <form id="edit-entry-form">
            <div class="goal-form-grid">
              <div class="field">
                <label for="ee-servings">Servings</label>
                <input class="input tnum" id="ee-servings" type="number" step="any" min="0.05" value="${e.servings}" required />
              </div>
              <div class="field">
                <label for="ee-meal">Meal</label>
                <select class="select" id="ee-meal">
                  ${MEAL_SLOTS.map(m => `<option value="${m.id}" ${e.meal === m.id ? 'selected' : ''}>${m.emoji} ${m.label}</option>`).join('')}
                </select>
              </div>
              <div class="field" style="grid-column:1/-1;">
                <label for="ee-date">Date</label>
                <input class="input" id="ee-date" type="date" value="${e.date}" required />
              </div>
            </div>
            <div class="modal-foot" style="justify-content:space-between;">
              <button type="button" class="btn btn-danger btn-sm" data-action="del-entry" data-id="${e.id}">Delete</button>
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
                <button type="submit" class="btn btn-primary">Save changes</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
    return;
  }

  if (ui.modal.type === 'food-form') {
    const existing = ui.modal.foodId ? store.getFoodById(ui.modal.foodId) : null;
    const isEdit = Boolean(existing);
    const v = existing || { name: ui.libQuery || '', serving: '1 serving', groupFull: '⭐ My Foods', sub: '', cal: '', protein: '', carbs: '', fat: '', satFat: 0, fiber: 0, sugar: 0, sodium: 0, potassium: 0, calcium: 0, magnesium: 0, water: 0 };

    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet wide" role="dialog" aria-modal="true">
          <div class="modal-head">
            <div>
              <h2 class="modal-title">${isEdit ? 'Edit Food Nutrition' : 'Create Custom Food'}</h2>
              <p class="view-subtitle">Numbers are per 1 serving — just like your Static sheet.</p>
            </div>
            <button type="button" class="icon-btn" data-action="close-modal">${ICONS.close}</button>
          </div>
          <form id="custom-food-form">
            <div class="goal-form-grid">
              <div class="field" style="grid-column:1/-1;">
                <label for="cf-name">Food name *</label>
                <input class="input" id="cf-name" name="name" required value="${esc(v.name)}" placeholder="e.g. Homemade Turkey Chili" />
              </div>
              <div class="field">
                <label for="cf-serving">Serving size *</label>
                <input class="input" id="cf-serving" name="serving" required value="${esc(v.serving)}" placeholder="e.g. 1 cup (240 g)" />
              </div>
              <div class="field">
                <label for="cf-group">Food group</label>
                <select class="select" id="cf-group" name="groupFull">
                  ${store.getGroups().map(g => `<option value="${esc(g.full)}" ${v.groupFull === g.full ? 'selected' : ''}>${esc(g.full)}</option>`).join('')}
                </select>
              </div>
              ${[
                ['cal', 'Calories (kcal)'], ['protein', 'Protein (g)'],
                ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)'],
                ['satFat', 'Sat. fat (g)'], ['fiber', 'Fiber (g)'],
                ['sugar', 'Added sugar (g)'], ['sodium', 'Sodium (mg)'],
                ['potassium', 'Potassium (mg)'], ['calcium', 'Calcium (mg)'],
                ['magnesium', 'Magnesium (mg)'], ['water', 'Water (cups)'],
              ].map(([k, lbl]) => `
                <div class="field">
                  <label for="cf-${k}">${lbl}</label>
                  <input class="input tnum" id="cf-${k}" name="${k}" type="number" step="any" min="0" value="${v[k] ?? 0}" />
                </div>
              `).join('')}
            </div>
            <div class="modal-foot">
              <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">${isEdit ? 'Save edits' : 'Add to library'}</button>
            </div>
          </form>
        </div>
      </div>
    `;
    return;
  }

  if (ui.modal.type === 'new-combo') {
    const all = store.getAllFoods();
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" role="dialog" aria-modal="true">
          <div class="modal-head">
            <h2 class="modal-title">New Meal Combo</h2>
            <button type="button" class="icon-btn" data-action="close-modal">${ICONS.close}</button>
          </div>
          <form id="new-combo-form">
            <div class="field" style="margin-bottom:12px;">
              <label for="nc-name">Combo name</label>
              <input class="input" id="nc-name" required placeholder="e.g. Post-Workout Shake Bowl" />
            </div>
            <div class="field" style="margin-bottom:12px;">
              <label for="nc-meal">Default meal slot</label>
              <select class="select" id="nc-meal">
                ${MEAL_SLOTS.map(m => `<option value="${m.id}">${m.emoji} ${m.label}</option>`).join('')}
              </select>
            </div>
            <div class="field" style="margin-bottom:12px;">
              <label>Pick up to 3 starter items (add more anytime from Today)</label>
              <select class="select" id="nc-f1" style="margin-bottom:6px;">
                <option value="">— Item 1 —</option>
                ${all.slice(0, 120).map(f => `<option value="${f.id}">${esc(f.name)} (${Math.round(f.cal)} kcal)</option>`).join('')}
              </select>
              <select class="select" id="nc-f2" style="margin-bottom:6px;">
                <option value="">— Item 2 (optional) —</option>
                ${all.slice(0, 120).map(f => `<option value="${f.id}">${esc(f.name)} (${Math.round(f.cal)} kcal)</option>`).join('')}
              </select>
              <select class="select" id="nc-f3">
                <option value="">— Item 3 (optional) —</option>
                ${all.slice(0, 120).map(f => `<option value="${f.id}">${esc(f.name)} (${Math.round(f.cal)} kcal)</option>`).join('')}
              </select>
            </div>
            <div class="modal-foot">
              <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">Save combo</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }
}

function renderNutritionFactsInner(f, s) {
  return `
    <div class="nfacts-title">Nutrition Facts</div>
    <div class="nfacts-serv"><span>Serving size</span><span>${s}× ${esc(f.serving)}</span></div>
    <div class="nfacts-cal"><span>Calories</span><span class="big">${Math.round(f.cal * s)}</span></div>
    <div class="nfacts-row"><strong>Total Fat</strong><span>${(f.fat * s).toFixed(1)} g</span></div>
    <div class="nfacts-row indent"><span>Saturated Fat</span><span>${(f.satFat * s).toFixed(1)} g</span></div>
    <div class="nfacts-row"><strong>Sodium</strong><span>${Math.round(f.sodium * s)} mg</span></div>
    <div class="nfacts-row"><strong>Total Carbohydrate</strong><span>${(f.carbs * s).toFixed(1)} g</span></div>
    <div class="nfacts-row indent"><span>Dietary Fiber</span><span>${(f.fiber * s).toFixed(1)} g</span></div>
    <div class="nfacts-row indent"><span>Added Sugars</span><span>${(f.sugar * s).toFixed(1)} g</span></div>
    <div class="nfacts-row thick"><strong>Protein</strong><span>${(f.protein * s).toFixed(1)} g</span></div>
    <div class="nfacts-row"><span>Potassium</span><span>${Math.round(f.potassium * s)} mg</span></div>
    <div class="nfacts-row"><span>Calcium</span><span>${Math.round(f.calcium * s)} mg</span></div>
    <div class="nfacts-row"><span>Magnesium</span><span>${Math.round(f.magnesium * s)} mg</span></div>
    ${f.water > 0 ? `<div class="nfacts-row"><span>Water hydration</span><span>${(f.water * s).toFixed(1)} cups</span></div>` : ''}
  `;
}

function renderQuickLogRows(matches) {
  if (!matches.length) {
    return `<div class="empty-state" style="padding:20px;"><p>No matching foods found.</p></div>`;
  }
  return matches.map(f => `
    <div class="ql-row">
      <div class="log-row-emoji">${esc(f.emoji)}</div>
      <div class="ql-row-body" data-action="inspect-food" data-id="${f.id}" style="cursor:pointer;">
        <div class="ql-row-name">${esc(f.name)}</div>
        <div class="ql-row-meta">${Math.round(f.cal)} kcal · ${f.protein}g P · ${esc(f.serving)}</div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-action="ql-add" data-id="${f.id}">+ Log</button>
    </div>
  `).join('');
}

/* ---------------- Event Delegation ---------------- */
document.addEventListener('click', (e) => {
  const navBtn = e.target.closest('[data-nav]');
  if (navBtn) {
    e.preventDefault();
    ui.view = navBtn.dataset.nav;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'toggle-theme') {
    store.setTheme(store.state.theme === 'dark' ? 'light' : 'dark');
    renderApp();
    return;
  }
  if (action === 'step-date') {
    ui.date = addDays(ui.date, Number(el.dataset.delta));
    renderApp();
    return;
  }
  if (action === 'jump-today') {
    ui.date = todayISO();
    renderApp();
    return;
  }
  if (action === 'set-date') {
    ui.date = el.dataset.date;
    renderApp();
    return;
  }
  if (action === 'copy-day') {
    const count = store.copyDayTo(el.dataset.src, ui.date);
    showToast(`Copied ${count} entries into ${formatFriendlyDate(ui.date)}`);
    renderApp();
    return;
  }
  if (action === 'quick-water') {
    const idx = Number(el.dataset.idx);
    const sc = WATER_SHORTCUTS[idx];
    store.quickAddWater(ui.date, idx);
    showToast(`💧 Logged ${sc.sub} water`);
    renderApp();
    return;
  }
  if (action === 'open-quick-log') {
    ui.quickLogMeal = el.dataset.meal || guessCurrentMeal();
    ui.quickLogQuery = '';
    ui.modal = { type: 'quick-log' };
    renderModal();
    return;
  }
  if (action === 'set-ql-meal') {
    ui.quickLogMeal = el.dataset.meal;
    renderModal();
    return;
  }
  if (action === 'ql-add') {
    const food = store.getFoodById(el.dataset.id);
    if (food) {
      store.logFood(food, { date: ui.date, meal: ui.quickLogMeal, servings: 1 });
      showToast(`Added ${food.name} to ${ui.quickLogMeal}`);
      renderApp();
    }
    return;
  }
  if (action === 'quick-add-food') {
    e.stopPropagation();
    const food = store.getFoodById(el.dataset.id);
    if (food) {
      const meal = el.dataset.meal || (food.water > 0 ? 'drink' : 'snack');
      store.logFood(food, { date: ui.date, meal, servings: 1 });
      showToast(`Added ${food.name} to ${formatFriendlyDate(ui.date)}`);
      renderApp();
    }
    return;
  }
  if (action === 'inspect-food') {
    const food = store.getFoodById(el.dataset.id);
    if (!food) return;
    ui.modal = { type: 'inspect-food', foodId: food.id, servings: 1, meal: ui.modal?.type === 'quick-log' ? ui.quickLogMeal : (food.water > 0 ? 'drink' : guessCurrentMeal()) };
    renderModal();
    return;
  }
  if (action === 'step-servings') {
    const inp = document.getElementById('inspect-servings');
    const next = Math.max(0.25, Math.round(((Number(inp.value) || 1) + Number(el.dataset.delta)) * 4) / 4);
    ui.modal.servings = next;
    ui.modal.meal = document.getElementById('inspect-meal')?.value || ui.modal.meal;
    renderModal();
    return;
  }
  if (action === 'confirm-log-inspect') {
    const food = store.getFoodById(ui.modal.foodId);
    const s = Number(document.getElementById('inspect-servings')?.value) || 1;
    const meal = document.getElementById('inspect-meal')?.value || 'snack';
    if (food) {
      store.logFood(food, { date: ui.date, meal, servings: s });
      ui.modal = null;
      showToast(`Logged ${s}× ${food.name}`);
      renderApp();
    }
    return;
  }
  if (action === 'toggle-fav') {
    e.stopPropagation();
    const isNow = store.toggleFavorite(el.dataset.id);
    showToast(isNow ? 'Added to starred foods' : 'Removed from starred');
    renderApp();
    return;
  }
  if (action === 'edit-entry') {
    ui.modal = { type: 'edit-entry', entryId: el.dataset.id };
    renderModal();
    return;
  }
  if (action === 'dup-entry') {
    const orig = store.state.entries.find(x => x.id === el.dataset.id);
    if (orig) {
      store.logFood({ ...orig, id: orig.foodId }, { date: orig.date, meal: orig.meal, servings: orig.servings });
      showToast(`Duplicated ${orig.name}`);
      renderApp();
    }
    return;
  }
  if (action === 'del-entry') {
    const removed = store.deleteEntry(el.dataset.id);
    if (ui.modal?.type === 'edit-entry') ui.modal = null;
    if (removed) showToast(`Removed ${removed.name}`, { undo: true });
    renderApp();
    return;
  }
  if (action === 'save-meal-combo') {
    const meal = el.dataset.meal;
    const slot = MEAL_SLOTS.find(m => m.id === meal);
    const name = `${slot?.label || 'Meal'} Combo (${ui.date.slice(5)})`;
    store.saveMealAsCombo(ui.date, meal, name);
    showToast(`Saved "${name}" to Combos`);
    renderApp();
    return;
  }
  if (action === 'log-combo') {
    const count = store.logCombo(el.dataset.id, ui.date);
    showToast(`Logged ${count} items to ${formatFriendlyDate(ui.date)}`);
    ui.view = 'today';
    renderApp();
    return;
  }
  if (action === 'del-combo') {
    store.deleteCombo(el.dataset.id);
    showToast('Combo deleted');
    renderApp();
    return;
  }
  if (action === 'open-new-combo') {
    ui.modal = { type: 'new-combo' };
    renderModal();
    return;
  }
  if (action === 'set-lib-group') {
    ui.libGroup = el.dataset.group;
    renderApp();
    return;
  }
  if (action === 'clear-lib-search') {
    ui.libQuery = '';
    renderApp();
    return;
  }
  if (action === 'open-new-food') {
    ui.modal = { type: 'food-form', foodId: null };
    renderModal();
    return;
  }
  if (action === 'open-edit-food') {
    ui.modal = { type: 'food-form', foodId: el.dataset.id };
    renderModal();
    return;
  }
  if (action === 'set-trend-days') {
    ui.trendDays = Number(el.dataset.days);
    renderApp();
    return;
  }
  if (action === 'apply-preset') {
    store.applyPreset(el.dataset.id);
    showToast('Goal preset applied');
    renderApp();
    return;
  }
  if (action === 'save-sync-id') {
    const id = document.getElementById('sync-sheet-id')?.value.trim();
    const cid = document.getElementById('sync-client-id')?.value.trim();
    const patch = {};
    if (id) patch.sheetId = id;
    if (cid) patch.clientId = cid;
    store.updateSyncConfig(patch);
    showToast('Sync settings saved');
    return;
  }
  if (action === 'connect-google') {
    const cid = document.getElementById('sync-client-id')?.value.trim() || store.state.syncConfig.clientId || DEFAULT_GOOGLE_CLIENT_ID;
    store.updateSyncConfig({ clientId: cid });
    showToast('Opening Google Sign-In…');
    connectGoogle(cid)
      .then(() => {
        showToast('Connected to Google Sheets!');
        renderApp();
      })
      .catch(err => showToast(`Sign-in failed: ${err.message}`));
    return;
  }
  if (action === 'disconnect-google') {
    disconnectGoogle();
    showToast('Disconnected from Google');
    renderApp();
    return;
  }
  if (action === 'gs-pull') {
    showToast('Pulling from Static sheet…');
    pullFromSheet(store)
      .then(res => {
        showToast(`Synced ${res.foodsCount} foods, ${res.entriesCount} log rows`);
        renderApp();
      })
      .catch(err => showToast(err.message));
    return;
  }
  if (action === 'gs-push-log') {
    pushUnsyncedEntries(store)
      .then(res => {
        showToast(res.pushed ? `Pushed ${res.pushed} entries to Static sheet` : 'Nothing new to push');
        renderApp();
      })
      .catch(err => showToast(err.message));
    return;
  }
  if (action === 'gs-push-goals') {
    pushGoalsToSheet(store)
      .then(() => {
        showToast('Daily goals pushed to Static sheet');
        renderApp();
      })
      .catch(err => showToast(err.message));
    return;
  }
  if (action === 'export-csv') {
    downloadText(`static-food-log-${todayISO()}.csv`, store.exportFoodLogCSV(), 'text/csv')
      .then(saved => { if (saved) showToast('Exported Food Log CSV'); })
      .catch(err => showToast(`Export failed: ${err.message}`));
    return;
  }
  if (action === 'export-json') {
    downloadText(`static-nutrition-backup-${todayISO()}.json`, store.exportJSON(), 'application/json')
      .then(saved => { if (saved) showToast('Backup saved'); })
      .catch(err => showToast(`Export failed: ${err.message}`));
    return;
  }
  if (action === 'reset-data') {
    if (confirm('Reset all logged entries, custom foods, and goals back to your initial Static sheet import?')) {
      store.resetDemoData();
      showToast('Reset to Static defaults');
      renderApp();
    }
    return;
  }
  if (action === 'close-modal') {
    // Taps inside a dialog also bubble up to the backdrop around it; only a tap on the backdrop itself closes it
    if (el.classList.contains('modal-backdrop') && e.target !== el) return;
    ui.modal = null;
    renderModal();
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'lib-search-input') {
    ui.libQuery = e.target.value;
    const box = document.getElementById('lib-results');
    if (box) box.innerHTML = renderLibraryResults();
    const clearBtn = document.querySelector('.search-clear');
    if (clearBtn) clearBtn.hidden = !ui.libQuery;
  }
  if (e.target.id === 'ql-search-input') {
    ui.quickLogQuery = e.target.value;
    const matches = ui.quickLogQuery.trim()
      ? store.searchFoods(ui.quickLogQuery, 'ALL').slice(0, 24)
      : store.searchFoods('', 'RECENT').concat(store.searchFoods('', 'FAVORITES')).filter((f, i, arr) => arr.findIndex(x => x.id === f.id) === i).slice(0, 12);
    const box = document.getElementById('ql-results');
    if (box) box.innerHTML = renderQuickLogRows(matches);
  }
  if (e.target.id === 'inspect-servings' && ui.modal?.type === 'inspect-food') {
    ui.modal.servings = Math.max(0.05, Number(e.target.value) || 1);
    const f = store.getFoodById(ui.modal.foodId);
    if (f) {
      const nfacts = document.querySelector('.nfacts');
      if (nfacts) {
        const s = ui.modal.servings;
        nfacts.innerHTML = renderNutritionFactsInner(f, s);
      }
    }
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'date-input' && e.target.value) {
    ui.date = e.target.value;
    renderApp();
  }
  if (e.target.id === 'lib-sort-select') {
    ui.libSort = e.target.value;
    renderApp();
  }
  if (e.target.id === 'import-lib-csv' && e.target.files?.[0]) {
    e.target.files[0].text().then(txt => {
      try {
        const res = store.importFoodLibraryCSV(txt);
        showToast(`Library synced: ${res.updated} updated, ${res.added} added`);
        renderApp();
      } catch (err) {
        showToast(err.message);
      }
    });
  }
  if (e.target.id === 'import-json-file' && e.target.files?.[0]) {
    e.target.files[0].text().then(txt => {
      try {
        store.importJSON(txt);
        showToast('JSON backup restored');
        renderApp();
      } catch (err) {
        showToast(err.message);
      }
    });
  }
});

document.addEventListener('submit', (e) => {
  if (e.target.id === 'goals-form') {
    e.preventDefault();
    const fd = new FormData(e.target);
    const patch = {};
    for (const [k, val] of fd.entries()) patch[k] = Number(val) || 0;
    store.updateGoals(patch, 'custom');
    showToast('Daily goals saved');
    renderApp();
  }
  if (e.target.id === 'edit-entry-form') {
    e.preventDefault();
    store.updateEntry(ui.modal.entryId, {
      servings: Math.max(0.05, Number(document.getElementById('ee-servings').value) || 1),
      meal: document.getElementById('ee-meal').value,
      date: document.getElementById('ee-date').value,
    });
    ui.modal = null;
    showToast('Entry updated');
    renderApp();
  }
  if (e.target.id === 'custom-food-form') {
    e.preventDefault();
    const fd = new FormData(e.target);
    const groupFull = fd.get('groupFull') || '⭐ My Foods';
    const m = groupFull.match(/^(\S+)\s+(.+)$/);
    const data = {
      groupFull,
      emoji: m ? m[1] : '⭐',
      group: m ? m[2] : groupFull,
      name: fd.get('name'),
      serving: fd.get('serving'),
      cal: Number(fd.get('cal')) || 0,
      protein: Number(fd.get('protein')) || 0,
      carbs: Number(fd.get('carbs')) || 0,
      fat: Number(fd.get('fat')) || 0,
      satFat: Number(fd.get('satFat')) || 0,
      fiber: Number(fd.get('fiber')) || 0,
      sugar: Number(fd.get('sugar')) || 0,
      sodium: Number(fd.get('sodium')) || 0,
      potassium: Number(fd.get('potassium')) || 0,
      calcium: Number(fd.get('calcium')) || 0,
      magnesium: Number(fd.get('magnesium')) || 0,
      water: Number(fd.get('water')) || 0,
    };
    if (ui.modal.foodId) {
      store.updateFood(ui.modal.foodId, data);
      showToast(`Updated ${data.name}`);
    } else {
      store.addCustomFood(data);
      showToast(`Added ${data.name} to library`);
    }
    ui.modal = null;
    renderApp();
  }
  if (e.target.id === 'new-combo-form') {
    e.preventDefault();
    const name = document.getElementById('nc-name').value.trim();
    const meal = document.getElementById('nc-meal').value;
    const ids = ['nc-f1', 'nc-f2', 'nc-f3'].map(id => document.getElementById(id).value).filter(Boolean);
    if (!name || !ids.length) {
      showToast('Add a name and at least 1 food');
      return;
    }
    const items = ids.map(fid => {
      const f = store.getFoodById(fid);
      return { foodId: fid, name: f?.name || '', servings: 1 };
    });
    const slot = MEAL_SLOTS.find(m => m.id === meal);
    store.saveCombo({ name, emoji: slot?.emoji || '🍽️', meal, items });
    ui.modal = null;
    showToast(`Created combo "${name}"`);
    renderApp();
  }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (e.key === 'Escape' && ui.modal) {
    ui.modal = null;
    renderModal();
    return;
  }
  if (inInput || ui.modal) return;
  if (e.key === '/') {
    e.preventDefault();
    ui.quickLogMeal = guessCurrentMeal();
    ui.quickLogQuery = '';
    ui.modal = { type: 'quick-log' };
    renderModal();
  } else if (e.key === 'w' || e.key === 'W') {
    store.quickAddWater(ui.date, 0);
    showToast('💧 Logged +1 cup water');
    renderApp();
  } else if (e.key === 't' || e.key === 'T') {
    ui.date = todayISO();
    renderApp();
  } else if (e.key === 'ArrowLeft' && ui.view === 'today') {
    ui.date = addDays(ui.date, -1);
    renderApp();
  } else if (e.key === 'ArrowRight' && ui.view === 'today') {
    ui.date = addDays(ui.date, 1);
    renderApp();
  }
});

function guessCurrentMeal() {
  const h = new Date().getHours();
  if (h < 11) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snack';
}

// Resolves to false if the person closes the share sheet without saving
async function downloadText(filename, content, mime) {
  // A normal download in the iPhone Home Screen app fills the window with no way back
  if (isIOSHomeScreenApp) {
    const files = [new File([content], filename, { type: mime })];
    if (navigator.canShare?.({ files })) {
      try {
        await navigator.share({ files });
        return true;
      } catch (err) {
        if (err.name === 'AbortError') return false;
        throw err;
      }
    }
  }
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  return true;
}

// Register Service Worker for offline PWA support
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Initial render
renderApp();
