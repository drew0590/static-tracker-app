# Static Nutrition

Dedicated offline-first nutrition tracker spun out of the **Static** planner and Google Sheet (`112LoY2s15FwEAFg2CBPoIkDqRWhapM1AgnecYr1699c`).

## What's included

- **Full Static Food Library (627 foods)** across 26 food groups & 94 subcategories (`js/foods-data.js`), searchable by name, brand, or group.
- **Actual Food Log History** imported from your `🍴 Food Log` tab (`js/seed-log.js`).
- **Today View**: Calorie hero ring, macro bars, 4-of-4 electrolyte matrix (Sodium, Potassium, Calcium, Magnesium + ceiling warning), daily limits strip (sat fat, added sugar, sodium max), quick-add water bar, meal-by-meal groups, macro calorie donut, stacked meal share bar, and **Smart gap picks**.
- **Meal Combos**: Save any meal as a reusable bundle and log all items in one tap.
- **Food Library & FDA Nutrition Facts Inspector**: Live serving scaling, edit any food's numbers, create custom foods (`⭐ My Foods`), star favorites, and sort by protein, fiber, potassium, magnesium, or calories.
- **Trends & Insights**: 7 / 14 / 30-day SVG charts for calories, protein, water, and potassium plus streaks and averages.
- **Goals & Static Sheet Bridge**: FDA default + High Protein, Low Sodium, and Lean Cut presets, CSV export matching `🍴 Food Log`, Food Library CSV import, and full JSON backup/restore.
- **Offline-first PWA**: Web App Manifest, custom app icon, Service Worker, Cloudflare Pages `_headers`, light & dark themes, and keyboard shortcuts (`/` quick log, `W` +1 cup water, `T` today, `←`/`→` step days).

## Run locally

```bash
python3 -m http.server 8787
```

Then open `http://localhost:8787`.

## Deploy to Cloudflare Pages

Upload the repository root directly to a Cloudflare Pages project (no build step required, `_headers` included).
