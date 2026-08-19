/* ══════════════════════════════════════════════════════════════════
   LEAGUE TABLE PAGE
   ══════════════════════════════════════════════════════════════════ */

window.LeaguePage = {
  sortKey: 'points',
  sortDir: -1, // -1 = desc, 1 = asc
  showExtra: false,

  render(container, data) {
    this._data = data;
    this._table = data.table;
    container.innerHTML = this._buildHTML();
    this._bindEvents(container);
    this._animateRows(container);
  },

  _buildHTML() {
    const t = this._table;
    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">League Table <span class="sub">PLOFA 26/27</span></h1>
        </div>
        <div class="page-controls">
          <button class="btn btn-ghost" id="toggle-extra">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
            Extra Stats
          </button>
        </div>
      </div>

      <div class="card section-gap">
        <div class="league-table-wrap">
          <table class="league-table" id="league-table-el">
            <thead>
              <tr>
                <th data-sort="pos" class="sorted" style="width:44px"># <span class="sort-icon">↓</span></th>
                <th data-sort="team" style="min-width:160px">Club</th>
                <th data-sort="played">P</th>
                <th data-sort="won">W</th>
                <th data-sort="drawn">D</th>
                <th data-sort="lost">L</th>
                <th data-sort="gf">GF</th>
                <th data-sort="ga">GA</th>
                <th data-sort="gd">GD</th>
                <th data-sort="points">Pts</th>
                <th data-sort="form">Form</th>
                <th class="extra-col hidden" data-sort="xgf">xGF</th>
                <th class="extra-col hidden" data-sort="xga">xGA</th>
                <th class="extra-col hidden" data-sort="xgd">xGD</th>
                <th class="extra-col hidden" data-sort="cs">CS</th>
              </tr>
            </thead>
            <tbody id="table-body">
              ${t.map((row, i) => this._rowHTML(row, i)).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Legend -->
      <div style="display:flex; gap:20px; flex-wrap:wrap; margin-top:16px; font-size:12px; color:var(--t-muted);">
        <div style="display:flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;background:hsl(43,100%,55%);border-radius:3px;display:inline-block;"></span> Championship</div>
        <div style="display:flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;background:hsl(210,85%,58%);border-radius:3px;display:inline-block;"></span> Continental</div>
        <div style="display:flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;background:hsl(0,75%,58%);border-radius:3px;display:inline-block;"></span> Relegation</div>
      </div>
    `;
  },

  _rowHTML(row, i) {
    const n = this._table.length;
    let zone = '';
    if (i === 0) zone = 'zone-champion';
    else if (i <= 2) zone = 'zone-europa';
    else if (i >= n - 3) zone = 'zone-relegation';

    const posCls = i === 0 ? 'pos-champion' : i <= 2 ? 'pos-europa' : i >= n - 3 ? 'pos-relegation' : 'pos-normal';

    const formHtml = (row.form || []).map(r =>
      `<span class="form-pill form-${r}">${r}</span>`
    ).join('');

    const gd = row.gd >= 0 ? '+' + row.gd : row.gd;
    const gdCls = row.gd > 0 ? 'positive' : row.gd < 0 ? 'negative' : '';

    const color = this._teamColor(row.team);
    const initials = row.team.slice(0, 2).toUpperCase();

    return `
      <tr class="${zone} transition-row" data-team="${row.team}" style="cursor:pointer;">
        <td><span class="pos-num ${posCls}">${row.pos}</span></td>
        <td>
          <div class="team-name-cell">
            <div class="team-crest" style="background:${color}22; color:${color};">${initials}</div>
            <span style="font-weight:600;">${row.team}</span>
          </div>
        </td>
        <td class="stat-num">${row.played}</td>
        <td class="stat-num" style="color:var(--c-accent)">${row.won}</td>
        <td class="stat-num" style="color:var(--c-blue)">${row.drawn}</td>
        <td class="stat-num" style="color:var(--c-red)">${row.lost}</td>
        <td class="stat-num">${row.gf}</td>
        <td class="stat-num">${row.ga}</td>
        <td class="stat-num stat-gd ${gdCls}">${gd}</td>
        <td class="stat-pts">${row.points}</td>
        <td><div class="form-pills">${formHtml}</div></td>
        <td class="extra-col hidden stat-num">${row.xgf}</td>
        <td class="extra-col hidden stat-num">${row.xga}</td>
        <td class="extra-col hidden stat-num" style="color:${row.xgd>0?'var(--c-accent)':row.xgd<0?'var(--c-red)':'var(--t-secondary)'}">${row.xgd > 0 ? '+' + row.xgd : row.xgd}</td>
        <td class="extra-col hidden stat-num">${row.cs}</td>
      </tr>`;
  },

  _teamColor(team) {
    const colors = {
      'Pearls': 'hsl(145, 68%, 42%)',
      'Triumpher': 'hsl(210, 85%, 58%)',
      'Uditon': 'hsl(28, 90%, 58%)',
      'Red Wolves': 'hsl(0, 75%, 58%)',
      'Claw': 'hsl(270, 70%, 65%)',
      'Natrican': 'hsl(180, 60%, 48%)',
      'Lige-8': 'hsl(320, 70%, 58%)',
      'Play City': 'hsl(43, 100%, 55%)',
      'Justice': 'hsl(160, 65%, 45%)',
      'Oxton': 'hsl(240, 65%, 62%)',
      'Club Chovers': 'hsl(15, 80%, 56%)',
      'Hartwell City': 'hsl(200, 70%, 52%)',
      'Thornfield United': 'hsl(120, 55%, 45%)',
      'Trendboys': 'hsl(350, 70%, 58%)',
      'Seafcea': 'hsl(60, 70%, 48%)',
      'Tryox City': 'hsl(290, 65%, 58%)',
    };
    return colors[team] || 'hsl(220, 10%, 60%)';
  },

  _bindEvents(container) {
    // Sort on header click
    container.querySelectorAll('.league-table th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const key = th.dataset.sort;
        if (this.sortKey === key) {
          this.sortDir *= -1;
        } else {
          this.sortKey = key;
          this.sortDir = -1;
        }
        this._sortAndRender(container);
      });
    });

    // Team row click → team detail
    container.querySelectorAll('.league-table tr[data-team]').forEach(tr => {
      tr.addEventListener('click', () => {
        window.App.navigate('team-detail', { team: tr.dataset.team });
      });
    });

    // Extra stats toggle
    const toggleBtn = container.querySelector('#toggle-extra');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        this.showExtra = !this.showExtra;
        container.querySelectorAll('.extra-col').forEach(el => {
          el.classList.toggle('hidden', !this.showExtra);
        });
        toggleBtn.classList.toggle('btn-ghost', !this.showExtra);
        toggleBtn.style.color = this.showExtra ? 'var(--c-accent)' : '';
      });
    }
  },

  _sortAndRender(container) {
    const key = this.sortKey;
    const dir = this.sortDir;
    const sorted = [...this._table].sort((a, b) => {
      const av = a[key], bv = b[key];
      if (typeof av === 'string') return av.localeCompare(bv) * dir;
      return ((av || 0) - (bv || 0)) * dir;
    });
    const tbody = container.querySelector('#table-body');
    if (tbody) {
      tbody.innerHTML = sorted.map((row, i) => this._rowHTML(row, i)).join('');
      tbody.querySelectorAll('tr[data-team]').forEach(tr => {
        tr.addEventListener('click', () => {
          window.App.navigate('team-detail', { team: tr.dataset.team });
        });
      });
    }
    // Update sort indicators
    container.querySelectorAll('.league-table th').forEach(th => {
      th.classList.remove('sorted');
      const icon = th.querySelector('.sort-icon');
      if (icon) icon.textContent = '↕';
    });
    const activeTh = container.querySelector(`th[data-sort="${key}"]`);
    if (activeTh) {
      activeTh.classList.add('sorted');
      const icon = activeTh.querySelector('.sort-icon');
      if (icon) icon.textContent = dir === -1 ? '↓' : '↑';
    }
  },

  _animateRows(container) {
    const rows = container.querySelectorAll('.league-table tbody tr');
    rows.forEach((row, i) => {
      row.style.opacity = '0';
      row.style.transform = 'translateX(-8px)';
      setTimeout(() => {
        row.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        row.style.opacity = '1';
        row.style.transform = 'translateX(0)';
      }, i * 30);
    });
  }
};
