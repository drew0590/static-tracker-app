// Static Nutrition — Crisp Zero-Dependency SVG Charts

export function renderCalorieRing(consumed, goal) {
  const size = 176;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = goal > 0 ? Math.min(1, consumed / goal) : 0;
  const offset = circ * (1 - pct);
  const isOver = consumed > goal * 1.05;
  const strokeColor = isOver ? 'var(--c-limit)' : 'var(--c-cal)';

  return `
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="${size/2}" cy="${size/2}" r="${r}"
        fill="none" stroke="var(--bg-subtle)" stroke-width="${stroke}" />
      <circle cx="${size/2}" cy="${size/2}" r="${r}"
        fill="none" stroke="${strokeColor}" stroke-width="${stroke}"
        stroke-linecap="round"
        stroke-dasharray="${circ.toFixed(2)}"
        stroke-dashoffset="${offset.toFixed(2)}"
        transform="rotate(-90 ${size/2} ${size/2})"
        style="transition: stroke-dashoffset 0.65s cubic-bezier(0.22,1,0.36,1);" />
    </svg>
  `;
}

export function renderMacroDonut(proteinCal, carbsCal, fatCal) {
  const total = proteinCal + carbsCal + fatCal;
  const size = 132;
  const stroke = 18;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;

  if (total <= 0) {
    return `
      <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
        <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="${stroke}" />
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="var(--ink-muted)" font-size="12" font-weight="700">No data</text>
      </svg>
    `;
  }

  const slices = [
    { val: proteinCal, color: 'var(--c-protein)' },
    { val: carbsCal, color: 'var(--c-carbs)' },
    { val: fatCal, color: 'var(--c-fat)' },
  ].filter(s => s.val > 0);

  let cumulative = 0;
  const gap = slices.length > 1 ? 3 : 0;
  const arcs = slices.map(s => {
    const frac = s.val / total;
    const len = Math.max(0, frac * circ - gap);
    const dashOffset = -(cumulative * circ);
    cumulative += frac;
    return `<circle cx="${size/2}" cy="${size/2}" r="${r}"
      fill="none" stroke="${s.color}" stroke-width="${stroke}"
      stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}"
      stroke-dashoffset="${dashOffset.toFixed(2)}"
      transform="rotate(-90 ${size/2} ${size/2})"
      style="transition: stroke-dasharray 0.5s ease;" />`;
  }).join('');

  return `
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-label="Macro calorie split donut chart">
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="${stroke}" />
      ${arcs}
      <text x="50%" y="47%" dominant-baseline="middle" text-anchor="middle" fill="var(--ink)" font-family="var(--font-display)" font-size="19" font-weight="800">${Math.round(total)}</text>
      <text x="50%" y="61%" dominant-baseline="middle" text-anchor="middle" fill="var(--ink-muted)" font-size="10" font-weight="700">KCAL</text>
    </svg>
  `;
}

export function renderBarTrendChart({ series, key, goal, color, unit = '', height = 190 }) {
  const width = 460;
  const padL = 42, padR = 12, padT = 18, padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const vals = series.map(d => d[key] || 0);
  const maxVal = Math.max(goal * 1.15, ...vals, 1);
  const barGap = series.length > 16 ? 3 : 6;
  const barW = Math.max(5, (plotW - barGap * (series.length - 1)) / series.length);

  const goalY = padT + plotH * (1 - goal / maxVal);
  const midLabel = Math.round(maxVal / 2);
  const topLabel = Math.round(maxVal);

  const step = series.length <= 10 ? 1 : Math.ceil(series.length / 7);
  const bars = series.map((d, i) => {
    const val = d[key] || 0;
    const h = Math.max(val > 0 ? 4 : 2, (val / maxVal) * plotH);
    const x = padL + i * (barW + barGap);
    const y = padT + plotH - h;
    const fill = val === 0 ? 'var(--bg-subtle)' : color;
    const isRegular = i % step === 0;
    const isLastSpaced = i === series.length - 1 && (i % step >= Math.ceil(step * 0.65));
    const showTick = isRegular || isLastSpaced;
    const lbl = showTick ? `<text x="${x + barW/2}" y="${height - 8}" text-anchor="middle" fill="var(--ink-muted)" font-size="10" font-weight="600">${d.label}</text>` : '';
    return `
      <g>
        <title>${d.date}: ${Math.round(val * 10) / 10}${unit} (goal ${goal}${unit})</title>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}"
          rx="${Math.min(6, barW/2)}" fill="${fill}" opacity="${val === 0 ? 0.85 : 0.92}" />
        ${lbl}
      </g>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 ${width} ${height}" width="100%" style="display:block;max-height:${height}px;" role="img" aria-label="${key} trend chart">
      <line x1="${padL}" y1="${padT}" x2="${width - padR}" y2="${padT}" stroke="var(--border)" stroke-width="1" />
      <line x1="${padL}" y1="${padT + plotH/2}" x2="${width - padR}" y2="${padT + plotH/2}" stroke="var(--border)" stroke-width="1" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${width - padR}" y2="${padT + plotH}" stroke="var(--border-strong)" stroke-width="1" />

      <text x="${padL - 7}" y="${padT + 4}" text-anchor="end" fill="var(--ink-muted)" font-size="10" font-weight="600">${topLabel}</text>
      <text x="${padL - 7}" y="${padT + plotH/2 + 4}" text-anchor="end" fill="var(--ink-muted)" font-size="10" font-weight="600">${midLabel}</text>
      <text x="${padL - 7}" y="${padT + plotH + 4}" text-anchor="end" fill="var(--ink-muted)" font-size="10" font-weight="600">0</text>

      ${bars}

      ${goal > 0 ? `
        <line x1="${padL}" y1="${goalY.toFixed(1)}" x2="${width - padR}" y2="${goalY.toFixed(1)}"
          stroke="var(--ink)" stroke-width="1.25" stroke-dasharray="4 4" opacity="0.45" />
        <text x="${width - padR}" y="${Math.max(11, goalY - 4).toFixed(1)}" text-anchor="end"
          fill="var(--ink-secondary)" font-size="9.5" font-weight="700">Goal ${goal}${unit}</text>
      ` : ''}
    </svg>
  `;
}

export function renderMealStackedBar(byMeal, mealSlots) {
  const total = mealSlots.reduce((s, m) => s + (byMeal[m.id]?.cal || 0), 0);
  if (total <= 0) return `<div style="font-size:12.5px;color:var(--ink-muted);padding:6px 0;">Log a meal to see its calorie share.</div>`;
  const colors = {
    breakfast: '#E39A2D',
    lunch: '#1D7A52',
    dinner: '#2D627C',
    snack: '#C46847',
    drink: '#2E93B5',
  };
  const segs = mealSlots.map(m => {
    const val = byMeal[m.id]?.cal || 0;
    if (val <= 0) return '';
    const pct = (val / total) * 100;
    return `<div title="${m.label}: ${Math.round(val)} kcal (${Math.round(pct)}%)"
      style="width:${pct.toFixed(2)}%;background:${colors[m.id] || 'var(--brand)'};height:100%;transition:width 0.4s ease;"></div>`;
  }).join('');

  const legend = mealSlots.filter(m => (byMeal[m.id]?.cal || 0) > 0).map(m => {
    const val = byMeal[m.id].cal;
    const pct = Math.round((val / total) * 100);
    return `<span style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:var(--ink-secondary);">
      <span class="dot" style="background:${colors[m.id]}"></span>${m.label} ${pct}%
    </span>`;
  }).join('');

  return `
    <div style="height:12px;border-radius:999px;overflow:hidden;display:flex;background:var(--bg-subtle);gap:2px;margin-bottom:10px;">
      ${segs}
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:8px 14px;">${legend}</div>
  `;
}
