// Static Nutrition — Reactive Local Store & Nutrition Engine
// Offline-first localStorage state seeded with Static's 627 foods and Food Log history.

import { STATIC_FOODS, FOOD_GROUPS, STATIC_SHEET_ID } from './foods-data.js';
import { SEED_LOG_ENTRIES } from './seed-log.js';

const STORAGE_KEY = 'static_nutrition_state_v1';

export const MEAL_SLOTS = [
  { id: 'breakfast', label: 'Breakfast', emoji: '🌅', sheetLabel: '🌅 Breakfast' },
  { id: 'lunch',     label: 'Lunch',     emoji: '🌞', sheetLabel: '🌞 Lunch' },
  { id: 'dinner',    label: 'Dinner',    emoji: '🌙', sheetLabel: '🌙 Dinner' },
  { id: 'snack',     label: 'Snack',     emoji: '🍎', sheetLabel: '🍎 Snack' },
  { id: 'drink',     label: 'Drink',     emoji: '🥤', sheetLabel: '🥤 Drink' },
];

export const DEFAULT_GOALS = {
  cal: 2000,
  protein: 60,
  carbs: 275,
  fat: 78,
  fiber: 28,
  sugar: 50,     // limit
  satFat: 20,    // limit
  sodium: 1500,  // target; max 2300
  sodiumMax: 2300,
  potassium: 3400,
  calcium: 1000,
  magnesium: 400,
  water: 9,      // cups
};

export const GOAL_PRESETS = [
  {
    id: 'static_fda',
    name: 'Static FDA Default',
    desc: '2,000 kcal balanced (matches your sheet)',
    goals: { ...DEFAULT_GOALS },
  },
  {
    id: 'high_protein',
    name: 'High Protein',
    desc: '2,200 kcal · 150g protein for training',
    goals: { ...DEFAULT_GOALS, cal: 2200, protein: 150, carbs: 230, fat: 75, fiber: 32, water: 12, magnesium: 420 },
  },
  {
    id: 'heart_smart',
    name: 'Low Sodium / Heart',
    desc: '1,900 kcal · 1,400mg sodium · high K+',
    goals: { ...DEFAULT_GOALS, cal: 1900, protein: 90, carbs: 235, fat: 65, satFat: 15, sugar: 30, fiber: 34, sodium: 1400, sodiumMax: 1800, potassium: 4000 },
  },
  {
    id: 'lean_cut',
    name: 'Lean Cut',
    desc: '1,700 kcal · 130g protein · 30g fiber',
    goals: { ...DEFAULT_GOALS, cal: 1700, protein: 130, carbs: 165, fat: 56, satFat: 16, sugar: 30, fiber: 30, water: 11 },
  },
];

export const NUTRIENT_KEYS = [
  'cal', 'protein', 'carbs', 'fat', 'satFat', 'fiber',
  'sugar', 'sodium', 'potassium', 'calcium', 'magnesium', 'water'
];

export function todayISO() {
  const d = new Date();
  return toISODate(d);
}

export function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(iso, delta) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toISODate(dt);
}

export function formatFriendlyDate(iso) {
  const today = todayISO();
  if (iso === today) return 'Today';
  if (iso === addDays(today, -1)) return 'Yesterday';
  if (iso === addDays(today, 1)) return 'Tomorrow';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatLongDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

const WATER_SHORTCUTS = [
  { label: '+1 cup', sub: '8 oz', match: 'Water', fallbackWater: 1, serving: '1 cup (8 fl oz)' },
  { label: '+12 oz', sub: '1.5 cups', match: 'Water, 12 oz glass', fallbackWater: 1.5, serving: '12 fl oz' },
  { label: '+20 oz', sub: '2.5 cups', match: 'Water, 20 oz bottle', fallbackWater: 2.5, serving: '20 fl oz' },
  { label: '+32 oz', sub: '4 cups', match: 'Water, 32 oz bottle', fallbackWater: 4, serving: '32 fl oz' },
  { label: '+40 oz', sub: '5 cups', match: 'Water, 40 oz tumbler (Stanley-size)', fallbackWater: 5, serving: '40 fl oz' },
];
export { WATER_SHORTCUTS };

function createDefaultState() {
  return {
    version: 1,
    profileName: 'Drew',
    theme: 'light',
    goals: { ...DEFAULT_GOALS },
    activePresetId: 'static_fda',
    entries: [...SEED_LOG_ENTRIES],
    customFoods: [],       // User-added foods (⭐ My Foods or any group)
    foodOverrides: {},     // Edited values for built-in foods keyed by food.id
    favorites: ['static_001', 'static_002'],
    combos: [
      {
        id: 'combo_starter_1',
        name: 'High-Protein Morning',
        emoji: '🌅',
        meal: 'breakfast',
        items: [
          { foodName: 'Greek Yogurt', fallbackMatch: 'Greek yogurt', servings: 1 },
          { foodName: 'Banana', fallbackMatch: 'Banana', servings: 1 },
          { foodName: 'Protein bar', fallbackMatch: 'Protein bar', servings: 1 },
        ],
      },
    ],
    syncConfig: {
      sheetId: STATIC_SHEET_ID,
      clientId: '722829046188-qtai3u79tivi1559ju8teo8ltr442fel.apps.googleusercontent.com',
      lastSyncAt: null,
      lastExportAt: null,
    },
  };
}

class NutritionStore {
  constructor() {
    this.listeners = new Set();
    this.lastDeleted = null;
    this.state = this._load();
    // Auto-resolve smart defaults for starter favorites/combos if exact ids differ
    this._ensureStarterLinks();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return {
        ...createDefaultState(),
        ...parsed,
        goals: { ...DEFAULT_GOALS, ...(parsed.goals || {}) },
        syncConfig: {
          sheetId: STATIC_SHEET_ID,
          clientId: '722829046188-qtai3u79tivi1559ju8teo8ltr442fel.apps.googleusercontent.com',
          lastSyncAt: null,
          lastExportAt: null,
          ...(parsed.syncConfig || {}),
        },
      };
    } catch {
      return createDefaultState();
    }
  }

  _ensureStarterLinks() {
    if (this.state.combos?.length === 1 && this.state.combos[0].id === 'combo_starter_1') {
      const all = this.getAllFoods();
      const resolved = this.state.combos[0].items.map(it => {
        if (it.foodId) return it;
        const found = all.find(f => f.name.toLowerCase() === it.foodName.toLowerCase())
          || all.find(f => f.name.toLowerCase().includes(it.fallbackMatch.toLowerCase()));
        return found ? { foodId: found.id, name: found.name, servings: it.servings } : it;
      }).filter(it => it.foodId);
      if (resolved.length) this.state.combos[0].items = resolved;
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (err) {
      console.warn('Could not save state:', err);
    }
    this._emit();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    for (const fn of this.listeners) fn(this.state);
  }

  /* ---- Theme & Profile ---- */
  setTheme(theme) {
    this.state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    this._save();
  }

  setProfileName(name) {
    this.state.profileName = name.trim() || 'You';
    this._save();
  }

  /* ---- Foods Library (Built-in 627 + Overrides + Custom) ---- */
  getGroups() {
    return FOOD_GROUPS;
  }

  getAllFoods() {
    const overrides = this.state.foodOverrides || {};
    const builtIn = STATIC_FOODS.map(f => overrides[f.id] ? { ...f, ...overrides[f.id], edited: true } : f);
    const custom = (this.state.customFoods || []).map(f => ({ ...f, custom: true }));
    return [...custom, ...builtIn];
  }

  getFoodById(id) {
    const custom = (this.state.customFoods || []).find(f => f.id === id);
    if (custom) return { ...custom, custom: true };
    const built = STATIC_FOODS.find(f => f.id === id);
    if (!built) return null;
    const ov = this.state.foodOverrides?.[id];
    return ov ? { ...built, ...ov, edited: true } : built;
  }

  searchFoods(query = '', groupFilter = 'ALL') {
    let list = this.getAllFoods();
    if (groupFilter === 'FAVORITES') {
      const favs = new Set(this.state.favorites || []);
      list = list.filter(f => favs.has(f.id));
    } else if (groupFilter === 'CUSTOM') {
      list = list.filter(f => f.custom || f.groupFull === '⭐ My Foods');
    } else if (groupFilter === 'RECENT') {
      const recentIds = this.getRecentFoodIds();
      const map = new Map(list.map(f => [f.id, f]));
      return recentIds.map(id => map.get(id)).filter(Boolean);
    } else if (groupFilter !== 'ALL') {
      list = list.filter(f => f.groupFull === groupFilter || f.group === groupFilter);
    }

    const q = query.trim().toLowerCase();
    if (!q) return list;
    const tokens = q.split(/\s+/).filter(Boolean);
    return list
      .map(f => {
        const hay = `${f.name} ${f.group} ${f.sub || ''}`.toLowerCase();
        if (!tokens.every(t => hay.includes(t))) return null;
        let score = 0;
        const nl = f.name.toLowerCase();
        if (nl === q) score += 100;
        else if (nl.startsWith(q)) score += 60;
        else if (nl.includes(q)) score += 30;
        if (this.isFavorite(f.id)) score += 10;
        return { f, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || a.f.name.localeCompare(b.f.name))
      .map(x => x.f);
  }

  getRecentFoodIds(limit = 20) {
    const seen = new Set();
    const out = [];
    const sorted = [...this.state.entries].sort((a, b) => (b.loggedAt || '').localeCompare(a.loggedAt || ''));
    for (const e of sorted) {
      if (e.foodId && !seen.has(e.foodId)) {
        seen.add(e.foodId);
        out.push(e.foodId);
        if (out.length >= limit) break;
      }
    }
    return out;
  }

  isFavorite(foodId) {
    return (this.state.favorites || []).includes(foodId);
  }

  toggleFavorite(foodId) {
    const set = new Set(this.state.favorites || []);
    if (set.has(foodId)) set.delete(foodId);
    else set.add(foodId);
    this.state.favorites = [...set];
    this._save();
    return set.has(foodId);
  }

  addCustomFood(food) {
    const item = {
      id: uid('my'),
      group: food.group || 'My Foods',
      groupFull: food.groupFull || '⭐ My Foods',
      emoji: food.emoji || '⭐',
      sub: food.sub || 'Custom',
      name: food.name.trim(),
      serving: food.serving.trim() || '1 serving',
      cal: Number(food.cal) || 0,
      protein: Number(food.protein) || 0,
      carbs: Number(food.carbs) || 0,
      fat: Number(food.fat) || 0,
      satFat: Number(food.satFat) || 0,
      fiber: Number(food.fiber) || 0,
      sugar: Number(food.sugar) || 0,
      sodium: Number(food.sodium) || 0,
      potassium: Number(food.potassium) || 0,
      calcium: Number(food.calcium) || 0,
      magnesium: Number(food.magnesium) || 0,
      water: Number(food.water) || 0,
      custom: true,
    };
    this.state.customFoods.unshift(item);
    this._save();
    return item;
  }

  updateFood(id, patch) {
    const customIdx = this.state.customFoods.findIndex(f => f.id === id);
    if (customIdx !== -1) {
      this.state.customFoods[customIdx] = { ...this.state.customFoods[customIdx], ...patch };
    } else {
      this.state.foodOverrides[id] = { ...(this.state.foodOverrides[id] || {}), ...patch };
    }
    this._save();
  }

  deleteCustomFood(id) {
    this.state.customFoods = this.state.customFoods.filter(f => f.id !== id);
    this.state.favorites = this.state.favorites.filter(fid => fid !== id);
    this._save();
  }

  /* ---- Log Entries CRUD ---- */
  getEntriesForDate(date) {
    return this.state.entries
      .filter(e => e.date === date)
      .sort((a, b) => (a.loggedAt || '').localeCompare(b.loggedAt || ''));
  }

  getLoggedDates() {
    const counts = {};
    for (const e of this.state.entries) {
      counts[e.date] = (counts[e.date] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  logFood(food, { date = todayISO(), meal = 'snack', servings = 1 } = {}) {
    const entry = {
      id: uid('log'),
      date,
      meal,
      foodId: food.id,
      name: food.name,
      group: food.group,
      emoji: food.emoji || '🍽️',
      servings: Math.max(0.05, Number(servings) || 1),
      serving: food.serving || '1 serving',
      cal: Number(food.cal) || 0,
      protein: Number(food.protein) || 0,
      carbs: Number(food.carbs) || 0,
      fat: Number(food.fat) || 0,
      satFat: Number(food.satFat) || 0,
      fiber: Number(food.fiber) || 0,
      sugar: Number(food.sugar) || 0,
      sodium: Number(food.sodium) || 0,
      potassium: Number(food.potassium) || 0,
      calcium: Number(food.calcium) || 0,
      magnesium: Number(food.magnesium) || 0,
      water: Number(food.water) || 0,
      loggedAt: new Date().toISOString(),
    };
    this.state.entries.push(entry);
    this._save();
    return entry;
  }

  quickAddWater(date, shortcutIndex = 0) {
    const sc = WATER_SHORTCUTS[shortcutIndex] || WATER_SHORTCUTS[0];
    const all = this.getAllFoods();
    const waterFood = all.find(f => f.name === sc.match) || {
      id: 'water_quick',
      name: sc.match,
      group: 'Drinks',
      emoji: '💧',
      serving: sc.serving,
      cal: 0, protein: 0, carbs: 0, fat: 0, satFat: 0, fiber: 0, sugar: 0,
      sodium: 0, potassium: 0, calcium: 0, magnesium: 0, water: sc.fallbackWater,
    };
    return this.logFood(waterFood, { date, meal: 'drink', servings: 1 });
  }

  updateEntry(id, patch) {
    const idx = this.state.entries.findIndex(e => e.id === id);
    if (idx === -1) return;
    this.state.entries[idx] = { ...this.state.entries[idx], ...patch };
    this._save();
  }

  deleteEntry(id) {
    const idx = this.state.entries.findIndex(e => e.id === id);
    if (idx === -1) return null;
    const [removed] = this.state.entries.splice(idx, 1);
    this.lastDeleted = removed;
    this._save();
    return removed;
  }

  undoDelete() {
    if (!this.lastDeleted) return null;
    const restored = this.lastDeleted;
    this.lastDeleted = null;
    this.state.entries.push(restored);
    this._save();
    return restored;
  }

  copyDayTo(sourceDate, targetDate) {
    const src = this.getEntriesForDate(sourceDate);
    if (!src.length) return 0;
    const now = new Date().toISOString();
    for (const e of src) {
      this.state.entries.push({ ...e, id: uid('log'), date: targetDate, loggedAt: now });
    }
    this._save();
    return src.length;
  }

  /* ---- Saved Meal Combos ---- */
  saveCombo({ name, emoji = '🍽️', meal = 'breakfast', items }) {
    const combo = { id: uid('combo'), name: name.trim(), emoji, meal, items };
    this.state.combos.unshift(combo);
    this._save();
    return combo;
  }

  saveMealAsCombo(date, meal, name) {
    const items = this.getEntriesForDate(date)
      .filter(e => e.meal === meal)
      .map(e => ({ foodId: e.foodId, name: e.name, servings: e.servings }));
    if (!items.length) return null;
    const slot = MEAL_SLOTS.find(m => m.id === meal);
    return this.saveCombo({ name, emoji: slot?.emoji || '🍽️', meal, items });
  }

  logCombo(comboId, date) {
    const combo = this.state.combos.find(c => c.id === comboId);
    if (!combo) return 0;
    let count = 0;
    for (const it of combo.items) {
      const food = this.getFoodById(it.foodId);
      if (food) {
        this.logFood(food, { date, meal: combo.meal, servings: it.servings });
        count++;
      }
    }
    return count;
  }

  deleteCombo(comboId) {
    this.state.combos = this.state.combos.filter(c => c.id !== comboId);
    this._save();
  }

  /* ---- Goals ---- */
  updateGoals(patch, presetId = 'custom') {
    this.state.goals = { ...this.state.goals, ...patch };
    this.state.activePresetId = presetId;
    this._save();
  }

  applyPreset(presetId) {
    const p = GOAL_PRESETS.find(x => x.id === presetId);
    if (!p) return;
    this.state.goals = { ...p.goals };
    this.state.activePresetId = presetId;
    this._save();
  }

  /* ---- Totals & Smart Analytics ---- */
  getTotalsForDate(date) {
    const entries = this.getEntriesForDate(date);
    const totals = {};
    for (const k of NUTRIENT_KEYS) totals[k] = 0;
    const byMeal = {};
    for (const m of MEAL_SLOTS) {
      byMeal[m.id] = { cal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, water: 0, count: 0, entries: [] };
    }
    for (const e of entries) {
      const s = Number(e.servings) || 1;
      for (const k of NUTRIENT_KEYS) {
        totals[k] += (Number(e[k]) || 0) * s;
      }
      const bucket = byMeal[e.meal] || byMeal.snack;
      bucket.cal += (Number(e.cal) || 0) * s;
      bucket.protein += (Number(e.protein) || 0) * s;
      bucket.carbs += (Number(e.carbs) || 0) * s;
      bucket.fat += (Number(e.fat) || 0) * s;
      bucket.fiber += (Number(e.fiber) || 0) * s;
      bucket.water += (Number(e.water) || 0) * s;
      bucket.count++;
      bucket.entries.push(e);
    }

    const g = this.state.goals;
    const electroMet = [
      totals.sodium >= g.sodium && totals.sodium <= (g.sodiumMax || 2300),
      totals.potassium >= g.potassium,
      totals.calcium >= g.calcium,
      totals.magnesium >= g.magnesium,
    ].filter(Boolean).length;

    const pCal = totals.protein * 4;
    const cCal = totals.carbs * 4;
    const fCal = totals.fat * 9;
    const macroCalTotal = pCal + cCal + fCal;

    return {
      date,
      entries,
      entryCount: entries.length,
      totals,
      byMeal,
      electroMet,
      macroCalories: { protein: pCal, carbs: cCal, fat: fCal, total: macroCalTotal },
    };
  }

  /**
   * Smart "Fill Your Gaps" recommender:
   * Inspects the biggest nutrient deficits for the day and ranks real foods
   * from Static's 627-item library that close those gaps efficiently.
   */
  getGapSuggestions(date, limit = 4) {
    const { totals, entries } = this.getTotalsForDate(date);
    const g = this.state.goals;
    const remainingCal = Math.max(150, g.cal - totals.cal);
    const alreadyLogged = new Set(entries.map(e => e.foodId));

    const deficits = [
      { key: 'protein', label: 'Protein', unit: 'g', gap: g.protein - totals.protein, ratio: totals.protein / Math.max(1, g.protein), weight: 1.3 },
      { key: 'fiber', label: 'Fiber', unit: 'g', gap: g.fiber - totals.fiber, ratio: totals.fiber / Math.max(1, g.fiber), weight: 1.15 },
      { key: 'potassium', label: 'Potassium', unit: 'mg', gap: g.potassium - totals.potassium, ratio: totals.potassium / Math.max(1, g.potassium), weight: 1.05 },
      { key: 'magnesium', label: 'Magnesium', unit: 'mg', gap: g.magnesium - totals.magnesium, ratio: totals.magnesium / Math.max(1, g.magnesium), weight: 1.0 },
      { key: 'calcium', label: 'Calcium', unit: 'mg', gap: g.calcium - totals.calcium, ratio: totals.calcium / Math.max(1, g.calcium), weight: 0.9 },
    ]
      .filter(d => d.gap > 0)
      .sort((a, b) => (a.ratio / a.weight) - (b.ratio / b.weight));

    const topNeed = deficits[0];
    if (!topNeed) {
      return { focus: null, items: [] };
    }

    const secondNeed = deficits[1];
    const all = this.getAllFoods();
    const candidates = all.filter(f =>
      f.cal > 0 &&
      f.cal <= Math.min(remainingCal + 120, 520) &&
      f.sugar <= 14 &&
      !alreadyLogged.has(f.id) &&
      f[topNeed.key] > 0 &&
      !['Fast Food & Takeout', 'Sweets & Desserts'].includes(f.group)
    );

    const scored = candidates.map(f => {
      const p1 = Math.min(1, f[topNeed.key] / Math.max(1, g[topNeed.key] * 0.35));
      const p2 = secondNeed ? Math.min(1, f[secondNeed.key] / Math.max(1, g[secondNeed.key] * 0.3)) : 0;
      const density = (p1 * 1.4 + p2 * 0.6) / Math.max(0.4, f.cal / 220);
      const favBoost = this.isFavorite(f.id) ? 0.25 : 0;
      const penalty = f.sodium > 650 ? 0.35 : 0;
      const score = density + favBoost - penalty;
      const pct = Math.round((f[topNeed.key] / g[topNeed.key]) * 100);
      const reason = `+${Math.round(f[topNeed.key])}${topNeed.unit} ${topNeed.label.toLowerCase()} (${pct}% goal)`;
      return { food: f, score, reason };
    });

    scored.sort((a, b) => b.score - a.score);
    return { focus: topNeed, secondNeed, items: scored.slice(0, limit) };
  }

  getTrends(days = 14, endDate = todayISO()) {
    const series = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = addDays(endDate, -i);
      const data = this.getTotalsForDate(date);
      series.push({
        date,
        label: date.slice(5).replace('-', '/'),
        ...data.totals,
        entryCount: data.entryCount,
        electroMet: data.electroMet,
      });
    }
    const logged = series.filter(d => d.entryCount > 0);
    const avg = (k) => logged.length ? logged.reduce((s, d) => s + d[k], 0) / logged.length : 0;
    const proteinHits = logged.filter(d => d.protein >= this.state.goals.protein).length;
    const waterHits = logged.filter(d => d.water >= this.state.goals.water).length;
    const calHits = logged.filter(d => d.cal > 0 && d.cal >= this.state.goals.cal * 0.8 && d.cal <= this.state.goals.cal * 1.15).length;

    // Streak across entire log history (days ending at most recent logged day or today)
    const allDates = new Set(this.state.entries.map(e => e.date));
    let streak = 0;
    let cursor = endDate;
    if (!allDates.has(cursor)) cursor = addDays(endDate, -1);
    while (allDates.has(cursor)) {
      streak++;
      cursor = addDays(cursor, -1);
    }

    return {
      series,
      loggedDays: logged.length,
      avgCal: avg('cal'),
      avgProtein: avg('protein'),
      avgFiber: avg('fiber'),
      avgWater: avg('water'),
      avgSodium: avg('sodium'),
      avgPotassium: avg('potassium'),
      proteinHits,
      waterHits,
      calHits,
      streak,
    };
  }

  /* ---- Export / Import (JSON backup & Static Google Sheet CSV) ---- */
  exportJSON() {
    this.state.syncConfig.lastExportAt = new Date().toISOString();
    this._save();
    return JSON.stringify(this.state, null, 2);
  }

  importJSON(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.entries)) {
      throw new Error('Invalid Static Nutrition backup file.');
    }
    this.state = {
      ...createDefaultState(),
      ...parsed,
      goals: { ...DEFAULT_GOALS, ...(parsed.goals || {}) },
    };
    this._save();
  }

  exportFoodLogCSV() {
    // Matches exact column layout of the Static Google Sheet '🍴 Food Log' tab
    const header = [
      'Date', 'Meal', 'Food group', 'Food', 'Servings', 'Serving size',
      'Calories', 'Protein (g)', 'Carbs (g)', 'Fat (g)', 'Sat. fat (g)',
      'Fiber (g)', 'Added sugar (g)', 'Sodium (mg)', 'Potassium (mg)',
      'Calcium (mg)', 'Magnesium (mg)', 'Water (cups)'
    ];
    const esc = (v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const mealMap = Object.fromEntries(MEAL_SLOTS.map(m => [m.id, m.sheetLabel]));
    const rows = [header.map(esc).join(',')];
    const sorted = [...this.state.entries].sort((a, b) => a.date.localeCompare(b.date));
    for (const e of sorted) {
      const s = Number(e.servings) || 1;
      const line = [
        e.date,
        mealMap[e.meal] || e.meal,
        `${e.emoji || ''} ${e.group || ''}`.trim(),
        e.name,
        s,
        e.serving,
        Math.round(e.cal * s),
        (e.protein * s).toFixed(1),
        (e.carbs * s).toFixed(1),
        (e.fat * s).toFixed(1),
        (e.satFat * s).toFixed(1),
        (e.fiber * s).toFixed(1),
        (e.sugar * s).toFixed(1),
        Math.round(e.sodium * s),
        Math.round(e.potassium * s),
        Math.round(e.calcium * s),
        Math.round(e.magnesium * s),
        (e.water * s).toFixed(1),
      ];
      rows.push(line.map(esc).join(','));
    }
    return rows.join('\n');
  }

  importFoodLibraryCSV(csvText) {
    // Parse RFC4180 CSV exported from Static's '📖 Food Library' tab
    const rows = parseCSV(csvText);
    const headerIdx = rows.findIndex(r => r[0]?.trim() === 'Food group' && r[1]?.trim() === 'Food');
    if (headerIdx === -1) throw new Error('Could not find Food Library header row (Food group, Food).');
    const existingByName = new Map(this.getAllFoods().map(f => [f.name.toLowerCase(), f]));
    const parseN = (v) => {
      const n = parseFloat(String(v || '').replace(/,/g, '').trim());
      return Number.isFinite(n) ? n : 0;
    };
    let added = 0;
    let updated = 0;
    for (const r of rows.slice(headerIdx + 1)) {
      const groupFull = (r[0] || '').trim();
      const name = (r[1] || '').trim();
      if (!groupFull || !name) continue;
      const emojiMatch = groupFull.match(/^(\S+)\s+(.+)$/);
      const data = {
        groupFull,
        emoji: emojiMatch ? emojiMatch[1] : '🍽️',
        group: emojiMatch ? emojiMatch[2] : groupFull,
        name,
        serving: (r[2] || '1 serving').trim(),
        cal: parseN(r[3]), protein: parseN(r[4]), carbs: parseN(r[5]), fat: parseN(r[6]),
        satFat: parseN(r[7]), fiber: parseN(r[8]), sugar: parseN(r[9]),
        sodium: parseN(r[10]), potassium: parseN(r[11]), calcium: parseN(r[12]),
        magnesium: parseN(r[13]), water: parseN(r[14]),
        sub: (r[15] || '').trim(),
      };
      const ex = existingByName.get(name.toLowerCase());
      if (ex) {
        this.state.foodOverrides[ex.id] = data;
        updated++;
      } else {
        this.state.customFoods.push({ id: uid('my'), ...data, custom: true });
        added++;
      }
    }
    this._save();
    return { added, updated };
  }

  updateSyncConfig(patch) {
    this.state.syncConfig = { ...this.state.syncConfig, ...patch };
    this._save();
  }

  resetDemoData() {
    this.state = createDefaultState();
    this._ensureStarterLinks();
    this._save();
  }
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some(c => c.length)) rows.push(row);
        row = [];
      } else field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    if (row.some(c => c.length)) rows.push(row);
  }
  return rows;
}

export const store = new NutritionStore();
