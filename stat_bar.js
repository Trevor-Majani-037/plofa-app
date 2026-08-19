/* ── Components: Stat Bar ── */
window.StatBar = {
  /**
   * Render a dual-sided stat comparison bar row
   * homeVal, awayVal: numbers
   * label: string
   * format: 'num' | 'pct' | 'dec'
   */
  html(homeVal, awayVal, label, format = 'num') {
    const total = homeVal + awayVal;
    const homePct = total > 0 ? (homeVal / total) * 100 : 50;
    const awayPct = 100 - homePct;

    const fmt = (v) => {
      if (format === 'pct') return v.toFixed(1) + '%';
      if (format === 'dec') return v.toFixed(2);
      return Math.round(v);
    };

    const homeWin = homeVal > awayVal;
    const awayWin = awayVal > homeVal;

    return `
      <div class="stat-bar-row">
        <div style="text-align:right; display:flex; align-items:center; justify-content:flex-end; gap:8px;">
          <span class="font-mono fw-700" style="font-size:14px; color:${homeWin ? 'var(--c-accent)' : 'var(--t-primary)'}">${fmt(homeVal)}</span>
          <div class="stat-bar-home" style="width:100%; max-width:120px;">
            <div class="stat-bar-fill home" style="width:${homePct.toFixed(1)}%; background: linear-gradient(90deg, var(--c-accent), var(--c-blue));"></div>
          </div>
        </div>
        <div class="stat-bar-label">${label}</div>
        <div style="display:flex; align-items:center; gap:8px;">
          <div class="stat-bar-away" style="width:100%; max-width:120px;">
            <div class="stat-bar-fill away" style="width:${awayPct.toFixed(1)}%; background: linear-gradient(90deg, var(--c-purple), var(--c-red));"></div>
          </div>
          <span class="font-mono fw-700" style="font-size:14px; color:${awayWin ? 'hsl(270,70%,65%)' : 'var(--t-primary)'}">${fmt(awayVal)}</span>
        </div>
      </div>`;
  }
};
