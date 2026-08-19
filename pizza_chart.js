/* ══════════════════════════════════════════════════════════════════
   PIZZA CHART — Opta / mplsoccer-style percentile chart
   Vanilla SVG, no dependencies. Matches PLOFA design tokens.
   ══════════════════════════════════════════════════════════════════

   Usage:
     PizzaChart.render(containerEl, {
       title: 'KEVIN DE BRUYNE — PERCENTILE RANK vs CM, 26/27',
       params: [
         { name: 'Non-Penalty Goals', value: 82, group: 'attacking' },
         { name: 'xG', value: 74, group: 'attacking' },
         { name: 'Shot-Creating Actions', value: 91, group: 'attacking' },
         { name: 'Progressive Passes', value: 97, group: 'possession' },
         { name: 'Pass Completion %', value: 63, group: 'possession' },
         { name: 'Progressive Carries', value: 55, group: 'possession' },
         { name: 'Tackles Won', value: 22, group: 'defending' },
         { name: 'Interceptions', value: 31, group: 'defending' },
         { name: 'Pressures', value: 44, group: 'defending' },
       ],
       groups: {
         attacking:  { label: 'Attacking',  color: 'var(--c-red)' },
         possession: { label: 'Possession', color: 'var(--c-accent)' },
         defending:  { label: 'Defending',  color: 'var(--c-blue)' },
       },
     });

   `value` must be a 0–100 percentile (already computed against the
   comparison population — this component only draws, it doesn't rank).
   ══════════════════════════════════════════════════════════════════ */

window.PizzaChart = {
  render(container, opts) {
    const {
      title = '',
      subtitle = '',
      params = [],
      groups = {},
      size = 540,
    } = opts;

    if (!params.length) {
      container.innerHTML = '';
      return;
    }

    const cx = size / 2;
    const cy = size / 2;
    const rMax = size * 0.32;   // outer radius at 100th percentile
    const rMin = size * 0.09;   // inner "hole" radius (0th percentile)
    const labelR = rMax + 34;   // label ring radius
    const n = params.length;
    const sliceAngle = 360 / n;
    const gapDeg = 1.4; // small gap between slices

    const toXY = (angleDeg, r) => {
      const rad = (angleDeg - 90) * (Math.PI / 180);
      return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
    };

    const wedgePath = (startDeg, endDeg, r) => {
      const [x1, y1] = toXY(startDeg, r);
      const [x2, y2] = toXY(endDeg, r);
      const [ix2, iy2] = toXY(endDeg, rMin);
      const [ix1, iy1] = toXY(startDeg, rMin);
      const large = endDeg - startDeg > 180 ? 1 : 0;
      return [
        `M ${ix1} ${iy1}`,
        `L ${x1} ${y1}`,
        `A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`,
        `L ${ix2} ${iy2}`,
        `A ${rMin} ${rMin} 0 ${large} 0 ${ix1} ${iy1}`,
        'Z',
      ].join(' ');
    };

    const trackR = rMax;

    let slices = '';
    let labels = '';

    params.forEach((p, i) => {
      const start = i * sliceAngle + gapDeg / 2;
      const end = (i + 1) * sliceAngle - gapDeg / 2;
      const mid = (start + end) / 2;
      const pct = Math.max(0, Math.min(100, p.value));
      const r = rMin + (trackR - rMin) * (pct / 100);
      const color = (groups[p.group] && groups[p.group].color) || 'var(--c-accent)';

      // background track (full 0-100 range, faint)
      slices += `<path d="${wedgePath(start, end, trackR)}" fill="var(--c-surface-3)" opacity="0.5"/>`;
      // value wedge
      slices += `<path class="pizza-slice" data-idx="${i}" d="${wedgePath(start, end, r)}" fill="${color}" fill-opacity="0.85" stroke="var(--c-surface)" stroke-width="1.5"/>`;
      // value number, placed just outside the wedge tip (or inside the ring if wedge is tall)
      const valR = Math.max(r - 14, rMin + 10);
      const [vx, vy] = toXY(mid, valR);
      slices += `<text x="${vx}" y="${vy}" text-anchor="middle" dominant-baseline="middle" class="pizza-slice-value" font-size="${Math.max(9, size * 0.032)}">${Math.round(pct)}</text>`;

      // outer label, wrapped to two lines if long, rotated for readability
      const [lx, ly] = toXY(mid, labelR);
      const words = p.name.split(' ');
      let line1 = p.name, line2 = '';
      if (words.length > 1 && p.name.length > 14) {
        const half = Math.ceil(words.length / 2);
        line1 = words.slice(0, half).join(' ');
        line2 = words.slice(half).join(' ');
      }
      const anchor = mid > 180 ? 'end' : (mid === 0 || mid === 180 ? 'middle' : 'start');
      const dy1 = line2 ? -2 : 3;
      labels += `<text x="${lx}" y="${ly + dy1}" text-anchor="${anchor}" class="pizza-slice-label">${this._esc(line1)}</text>`;
      if (line2) {
        labels += `<text x="${lx}" y="${ly + 12}" text-anchor="${anchor}" class="pizza-slice-label">${this._esc(line2)}</text>`;
      }
    });

    // faint percentile ring guides (25/50/75)
    let guides = '';
    [25, 50, 75, 100].forEach(g => {
      const gr = rMin + (trackR - rMin) * (g / 100);
      guides += `<circle cx="${cx}" cy="${cy}" r="${gr}" fill="none" stroke="var(--c-border)" stroke-width="1" stroke-dasharray="2 3" opacity="0.5"/>`;
    });

    const legendItems = Object.values(groups).map(g =>
      `<div class="pizza-legend-item"><span class="pizza-legend-dot" style="background:${g.color}"></span>${this._esc(g.label)}</div>`
    ).join('');

    container.innerHTML = `
      <div class="pizza-chart-card">
        ${title ? `<div class="pizza-chart-title">${this._esc(title)}</div>` : ''}
        ${subtitle ? `<div class="pizza-chart-sub">${this._esc(subtitle)}</div>` : ''}
        <div style="position:relative;">
          <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="max-width:auto;height:auto;">
            ${guides}
            ${slices}
            ${labels}
          </svg>
          <div class="pizza-tooltip" id="pizza-tooltip-${this._uid}"></div>
        </div>
        ${legendItems ? `<div class="pizza-legend">${legendItems}</div>` : ''}
      </div>
    `;

    // hover tooltips
    const tooltip = container.querySelector(`#pizza-tooltip-${this._uid}`);
    this._uid++;
    container.querySelectorAll('.pizza-slice').forEach(el => {
      const p = params[+el.dataset.idx];
      el.addEventListener('mousemove', e => {
        const rect = container.getBoundingClientRect();
        tooltip.textContent = `${p.name}: ${Math.round(p.value)}th percentile`;
        tooltip.style.left = (e.clientX - rect.left + 12) + 'px';
        tooltip.style.top = (e.clientY - rect.top - 8) + 'px';
        tooltip.classList.add('show');
      });
      el.addEventListener('mouseleave', () => tooltip.classList.remove('show'));
    });
  },

  _uid: 0,

  _esc(str) {
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
  },
};
