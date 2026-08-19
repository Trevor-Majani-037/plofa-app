/* ══════════════════════════════════════════════════════════════════
   COMPARE PAGE — Player vs Player / Team vs Team
   ══════════════════════════════════════════════════════════════════ */

window.ComparePage = {
  _mode: 'player', // 'player' | 'team'
  _left: null,
  _right: null,
  _players: {},
  _teams: {},
  _table: [],

  render(container, players, teams, leagueTable) {
    this._players = players;
    this._teams = teams;
    this._table = leagueTable || [];
    container.innerHTML = this._buildHTML();
    this._bindEvents(container);
  },

  _buildHTML() {
    return `
      <div class="page-header">
        <h1 class="page-title">Compare</h1>
        <div class="page-controls">
          <div class="toggle-group">
            <button class="toggle-btn ${this._mode === 'player' ? 'active' : ''}" id="mode-player">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;display:inline;margin-right:4px;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              Players
            </button>
            <button class="toggle-btn ${this._mode === 'team' ? 'active' : ''}" id="mode-team">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;display:inline;margin-right:4px;"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              Teams
            </button>
          </div>
        </div>
      </div>

      <!-- Selectors -->
      <div style="display:grid;grid-template-columns:1fr 80px 1fr;gap:var(--gap-lg);align-items:start;margin-bottom:var(--gap-xl);">
        <div class="compare-selector" id="left-selector">
          ${this._selectorHTML('left')}
        </div>
        <div class="compare-vs">VS</div>
        <div class="compare-selector" id="right-selector">
          ${this._selectorHTML('right')}
        </div>
      </div>

      <!-- Comparison content -->
      <div id="compare-content">
        ${this._buildContent()}
      </div>`;
  },

  _selectorHTML(side) {
    const selected = side === 'left' ? this._left : this._right;
    const options = this._mode === 'player'
      ? Object.keys(this._players).sort()
      : Object.keys(this._teams).sort();

    const label = this._mode === 'player' ? 'Select Player' : 'Select Team';
    return `
      <select class="select-input" id="${side}-select" style="width:100%;font-size:15px;padding:12px 14px;">
        <option value="">— ${label} —</option>
        ${options.map(opt => `<option value="${opt}" ${selected === opt ? 'selected' : ''}>${opt}</option>`).join('')}
      </select>
      ${selected ? this._selectedPreview(selected, side) : ''}`;
  },

  _selectedPreview(name, side) {
    if (this._mode === 'player') {
      const p = this._players[name];
      if (!p) return '';
      const color = this._posColor(p.position);
      const initials = p.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
      return `
        <div style="text-align:center;padding:var(--gap-md) 0;">
          <div style="width:60px;height:60px;border-radius:50%;background:${color}22;color:${color};display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;font-family:var(--font-display);margin:0 auto var(--gap-sm);">${initials}</div>
          <div style="font-family:var(--font-display);font-size:17px;font-weight:800;">${p.name}</div>
          <div style="color:var(--t-secondary);font-size:13px;">${p.team} · <span class="pos-badge pos-${p.position}">${p.position}</span></div>
          <div style="margin-top:var(--gap-sm);">${RatingBadge.html(p.season.avg_rating, 'lg')}</div>
        </div>`;
    } else {
      const t = this._teams[name];
      if (!t) return '';
      const color = this._tc(name);
      const row = this._table.find(r => r.team === name) || {};
      return `
        <div style="text-align:center;padding:var(--gap-md) 0;">
          <div style="width:60px;height:60px;border-radius:var(--r-lg);background:${color}22;color:${color};display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;font-family:var(--font-display);margin:0 auto var(--gap-sm);">${name.slice(0,2).toUpperCase()}</div>
          <div style="font-family:var(--font-display);font-size:17px;font-weight:800;">${name}</div>
          <div style="color:var(--t-secondary);font-size:13px;">Position ${row.pos || '—'} · ${row.points || 0} pts</div>
        </div>`;
    }
  },

  _buildContent() {
    if (!this._left || !this._right) {
      return `<div style="text-align:center;padding:60px;color:var(--t-muted);">
        <div style="font-size:48px;margin-bottom:16px;">⚔️</div>
        <div style="font-size:18px;font-weight:600;margin-bottom:8px;">Select two ${this._mode === 'player' ? 'players' : 'teams'} to compare</div>
        <div style="font-size:14px;">Use the dropdowns above to choose your subjects</div>
      </div>`;
    }
    return this._mode === 'player' ? this._playerComparison() : this._teamComparison();
  },

  _playerComparison() {
    const L = this._players[this._left];
    const R = this._players[this._right];
    if (!L || !R) return '';

    const lColor = this._posColor(L.position);
    const rColor = this._posColor(R.position);

    const statRows = [
      { label: 'Avg Rating', lv: L.season.avg_rating, rv: R.season.avg_rating, fmt: 'rating', higher: 'better' },
      { label: 'Appearances', lv: L.season.matches_played, rv: R.season.matches_played, fmt: 'int', higher: 'neutral' },
      { label: 'Goals', lv: L.season.goals, rv: R.season.goals, fmt: 'int', higher: 'better' },
      { label: 'Assists', lv: L.season.assists, rv: R.season.assists, fmt: 'int', higher: 'better' },
      { label: 'xG', lv: L.season.xg, rv: R.season.xg, fmt: 'dec2', higher: 'better' },
      { label: 'xA', lv: L.season.xa, rv: R.season.xa, fmt: 'dec2', higher: 'better' },
      { label: 'npxG', lv: L.season.npxg, rv: R.season.npxg, fmt: 'dec2', higher: 'better' },
      { label: 'Goals / 90', lv: L.season.goals_per90, rv: R.season.goals_per90, fmt: 'dec2', higher: 'better' },
      { label: 'Assists / 90', lv: L.season.assists_per90, rv: R.season.assists_per90, fmt: 'dec2', higher: 'better' },
      { label: 'xG / 90', lv: L.season.xg_per90, rv: R.season.xg_per90, fmt: 'dec2', higher: 'better' },
      { label: 'Chances Created', lv: L.season.chances_created, rv: R.season.chances_created, fmt: 'int', higher: 'better' },
      { label: 'Key Passes', lv: L.season.key_passes, rv: R.season.key_passes, fmt: 'int', higher: 'better' },
      { label: 'Pass Accuracy', lv: L.season.pass_accuracy, rv: R.season.pass_accuracy, fmt: 'pct', higher: 'better' },
      { label: 'Progressive Passes', lv: L.season.progressive_passes, rv: R.season.progressive_passes, fmt: 'int', higher: 'better' },
      { label: 'Dribbles Comp', lv: L.season.dribbles_comp, rv: R.season.dribbles_comp, fmt: 'int', higher: 'better' },
      { label: 'Tackles Won', lv: L.season.tackles_won, rv: R.season.tackles_won, fmt: 'int', higher: 'better' },
      { label: 'Interceptions', lv: L.season.interceptions, rv: R.season.interceptions, fmt: 'int', higher: 'better' },
      { label: 'Clearances', lv: L.season.clearances, rv: R.season.clearances, fmt: 'int', higher: 'better' },
      { label: 'Pressures / 90', lv: L.season.pressures_per90, rv: R.season.pressures_per90, fmt: 'dec1', higher: 'better' },
      { label: 'xT', lv: L.season.xT, rv: R.season.xT, fmt: 'dec3', higher: 'better' },
      { label: 'GPA', lv: L.season.gpa, rv: R.season.gpa, fmt: 'dec3', higher: 'better' },
      { label: 'Distance (km)', lv: L.season.distance_covered, rv: R.season.distance_covered, fmt: 'dec1', higher: 'better' },
      { label: 'Yellow Cards', lv: L.season.yellow_cards, rv: R.season.yellow_cards, fmt: 'int', higher: 'lower' },
      { label: 'Minutes', lv: L.season.minutes, rv: R.season.minutes, fmt: 'int', higher: 'neutral' },
    ];

    const fmtVal = (v, fmt) => {
      if (v === null || v === undefined) return '—';
      if (fmt === 'rating') return RatingBadge.html(v, 'md');
      if (fmt === 'pct') return (+v).toFixed(1) + '%';
      if (fmt === 'dec1') return (+v).toFixed(1);
      if (fmt === 'dec2') return (+v).toFixed(2);
      if (fmt === 'dec3') return (+v).toFixed(3);
      if (fmt === 'int') return Math.round(+v || 0);
      return v;
    };

    const rowHTML = (row) => {
      const lNum = +row.lv || 0;
      const rNum = +row.rv || 0;
      const lWins = row.higher === 'better' ? lNum > rNum : row.higher === 'lower' ? lNum < rNum : false;
      const rWins = row.higher === 'better' ? rNum > lNum : row.higher === 'lower' ? rNum < lNum : false;
      const total = lNum + rNum;
      const lPct = total > 0 ? (lNum / total * 100) : 50;
      const rPct = 100 - lPct;

      return `
        <div class="compare-stat-row">
          <div style="text-align:right; display:flex; justify-content:flex-end; align-items:center; gap:8px;">
            <span class="compare-val home ${lWins ? 'winner' : ''}" style="color:${lWins ? lColor : 'var(--t-primary)'};">${fmtVal(row.lv, row.fmt)}</span>
            <div style="width:80px; height:6px; background:var(--c-surface-3); border-radius:4px; overflow:hidden; direction:rtl;">
              <div style="height:100%; width:${lPct.toFixed(1)}%; background:${lColor}; border-radius:4px;"></div>
            </div>
          </div>
          <div class="compare-stat-label">${row.label}</div>
          <div style="display:flex; align-items:center; gap:8px;">
            <div style="width:80px; height:6px; background:var(--c-surface-3); border-radius:4px; overflow:hidden;">
              <div style="height:100%; width:${rPct.toFixed(1)}%; background:${rColor}; border-radius:4px;"></div>
            </div>
            <span class="compare-val away ${rWins ? 'winner' : ''}" style="color:${rWins ? rColor : 'var(--t-primary)'};">${fmtVal(row.rv, row.fmt)}</span>
          </div>
        </div>`;
    };

    const liColor = this._posColor(L.position);
    const riColor = this._posColor(R.position);
    const liInits = L.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
    const riInits = R.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();

    return `
      <!-- Radar comparison -->
      <div class="card section-gap">
        <div class="card-header"><span class="card-title">DNA Comparison</span></div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:1fr 280px 1fr;gap:var(--gap-xl);align-items:center;">
            <div style="text-align:right;">
              <div style="width:48px;height:48px;border-radius:50%;background:${liColor}22;color:${liColor};display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:900;font-family:var(--font-display);margin-left:auto;">${liInits}</div>
              <div style="font-family:var(--font-display);font-size:16px;font-weight:800;margin-top:6px;">${L.name}</div>
              <div style="font-size:12px;color:var(--t-secondary);">${L.team}</div>
              <div style="display:flex;gap:6px;justify-content:flex-end;margin-top:6px;">
                <span class="pos-badge pos-${L.position}">${L.position}</span>
                ${RatingBadge.html(L.season.avg_rating, 'md')}
              </div>
            </div>
            <canvas id="compare-radar" style="width:100%;"></canvas>
            <div style="text-align:left;">
              <div style="width:48px;height:48px;border-radius:50%;background:${riColor}22;color:${riColor};display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:900;font-family:var(--font-display);">${riInits}</div>
              <div style="font-family:var(--font-display);font-size:16px;font-weight:800;margin-top:6px;">${R.name}</div>
              <div style="font-size:12px;color:var(--t-secondary);">${R.team}</div>
              <div style="display:flex;gap:6px;margin-top:6px;">
                <span class="pos-badge pos-${R.position}">${R.position}</span>
                ${RatingBadge.html(R.season.avg_rating, 'md')}
              </div>
            </div>
          </div>
          <!-- Legend -->
          <div style="display:flex;justify-content:center;gap:24px;margin-top:16px;font-size:12px;">
            <div style="display:flex;align-items:center;gap:6px;"><div style="width:12px;height:3px;background:${liColor};border-radius:2px;"></div>${L.name}</div>
            <div style="display:flex;align-items:center;gap:6px;"><div style="width:12px;height:3px;background:${riColor};border-radius:2px;"></div>${R.name}</div>
          </div>
        </div>
      </div>

      <!-- Stat rows -->
      <div class="card">
        <div class="card-header">
          <span style="font-weight:700;color:${lColor};">${L.name}</span>
          <span class="card-title" style="text-align:center;">Head to Head Stats</span>
          <span style="font-weight:700;color:${rColor};text-align:right;">${R.name}</span>
        </div>
        <div class="card-body">
          <div style="display:flex;flex-direction:column;gap:4px;">
            ${statRows.map(rowHTML).join('')}
          </div>
        </div>
      </div>`;
  },

  _teamComparison() {
    const L = this._teams[this._left];
    const R = this._teams[this._right];
    if (!L || !R) return '';

    const lRow = this._table.find(r => r.team === this._left) || {};
    const rRow = this._table.find(r => r.team === this._right) || {};
    const lColor = this._tc(this._left);
    const rColor = this._tc(this._right);

    const lAvg = this._teamAvgRating(L);
    const rAvg = this._teamAvgRating(R);

    const stats = [
      { label: 'Points', lv: lRow.points, rv: rRow.points, fmt: 'int', higher: 'better' },
      { label: 'Position', lv: lRow.pos, rv: rRow.pos, fmt: 'int', higher: 'lower' },
      { label: 'Wins', lv: lRow.won, rv: rRow.won, fmt: 'int', higher: 'better' },
      { label: 'Draws', lv: lRow.drawn, rv: rRow.drawn, fmt: 'int', higher: 'neutral' },
      { label: 'Losses', lv: lRow.lost, rv: rRow.lost, fmt: 'int', higher: 'lower' },
      { label: 'Goals For', lv: lRow.gf, rv: rRow.gf, fmt: 'int', higher: 'better' },
      { label: 'Goals Against', lv: lRow.ga, rv: rRow.ga, fmt: 'int', higher: 'lower' },
      { label: 'Goal Difference', lv: lRow.gd, rv: rRow.gd, fmt: 'int', higher: 'better' },
      { label: 'xG For', lv: lRow.xgf, rv: rRow.xgf, fmt: 'dec2', higher: 'better' },
      { label: 'xG Against', lv: lRow.xga, rv: rRow.xga, fmt: 'dec2', higher: 'lower' },
      { label: 'xGD', lv: lRow.xgd, rv: rRow.xgd, fmt: 'dec2', higher: 'better' },
      { label: 'Clean Sheets', lv: lRow.cs, rv: rRow.cs, fmt: 'int', higher: 'better' },
      { label: 'Avg Player Rating', lv: lAvg, rv: rAvg, fmt: 'dec2', higher: 'better' },
      { label: 'Squad Size', lv: (L.players||[]).length, rv: (R.players||[]).length, fmt: 'int', higher: 'neutral' },
    ];

    const fmtVal = (v, fmt) => {
      if (v === null || v === undefined) return '—';
      if (fmt === 'pct') return (+v).toFixed(1) + '%';
      if (fmt === 'dec1') return (+v).toFixed(1);
      if (fmt === 'dec2') return (+v).toFixed(2);
      if (fmt === 'int') return Math.round(+v || 0);
      return v;
    };

    const rowHTML = (row) => {
      const lNum = +row.lv || 0;
      const rNum = +row.rv || 0;
      const lWins = row.higher === 'better' ? lNum > rNum : row.higher === 'lower' ? lNum < rNum : false;
      const rWins = row.higher === 'better' ? rNum > lNum : row.higher === 'lower' ? rNum < lNum : false;
      const minVal = Math.min(lNum, rNum);
      const maxVal = Math.max(lNum, rNum);
      const range = maxVal - minVal || 1;
      const lPct = row.higher === 'lower' ? ((maxVal - lNum) / range * 80 + 10) : ((lNum - minVal) / range * 80 + 10);
      const rPct = row.higher === 'lower' ? ((maxVal - rNum) / range * 80 + 10) : ((rNum - minVal) / range * 80 + 10);

      return `
        <div class="compare-stat-row">
          <div style="text-align:right; display:flex; justify-content:flex-end; align-items:center; gap:8px;">
            <span class="compare-val home" style="font-weight:700;color:${lWins ? lColor : 'var(--t-primary)'};">${fmtVal(row.lv, row.fmt)}</span>
            <div style="width:80px; height:6px; background:var(--c-surface-3); border-radius:4px; overflow:hidden; direction:rtl;">
              <div style="height:100%; width:${lPct.toFixed(1)}%; background:${lColor}; border-radius:4px;"></div>
            </div>
          </div>
          <div class="compare-stat-label">${row.label}</div>
          <div style="display:flex; align-items:center; gap:8px;">
            <div style="width:80px; height:6px; background:var(--c-surface-3); border-radius:4px; overflow:hidden;">
              <div style="height:100%; width:${rPct.toFixed(1)}%; background:${rColor}; border-radius:4px;"></div>
            </div>
            <span class="compare-val away" style="font-weight:700;color:${rWins ? rColor : 'var(--t-primary)'};">${fmtVal(row.rv, row.fmt)}</span>
          </div>
        </div>`;
    };

    return `
      <div class="card">
        <div class="card-header">
          <span style="font-weight:800;font-size:16px;color:${lColor};">${this._left}</span>
          <span class="card-title">Head to Head</span>
          <span style="font-weight:800;font-size:16px;color:${rColor};text-align:right;">${this._right}</span>
        </div>
        <div class="card-body">
          <div style="display:flex;flex-direction:column;gap:4px;">
            ${stats.map(rowHTML).join('')}
          </div>
        </div>
      </div>`;
  },

  _teamAvgRating(team) {
    const players = (team.players || []).filter(p => p.season && p.season.matches_played > 0);
    if (!players.length) return 0;
    return (players.reduce((s, p) => s + (p.season.avg_rating || 0), 0) / players.length);
  },

  _bindEvents(container) {
    container.querySelector('#mode-player')?.addEventListener('click', () => {
      this._mode = 'player'; this._left = null; this._right = null;
      this._rerender(container);
    });
    container.querySelector('#mode-team')?.addEventListener('click', () => {
      this._mode = 'team'; this._left = null; this._right = null;
      this._rerender(container);
    });
    container.querySelector('#left-select')?.addEventListener('change', e => {
      this._left = e.target.value || null;
      this._updateSelectors(container);
      this._updateContent(container);
    });
    container.querySelector('#right-select')?.addEventListener('change', e => {
      this._right = e.target.value || null;
      this._updateSelectors(container);
      this._updateContent(container);
    });
  },

  _rerender(container) {
    container.innerHTML = this._buildHTML();
    this._bindEvents(container);
  },

  _updateSelectors(container) {
    const lSel = container.querySelector('#left-selector');
    const rSel = container.querySelector('#right-selector');
    if (lSel) lSel.innerHTML = this._selectorHTML('left');
    if (rSel) rSel.innerHTML = this._selectorHTML('right');
    // Re-bind selects
    container.querySelector('#left-select')?.addEventListener('change', e => {
      this._left = e.target.value || null;
      this._updateSelectors(container);
      this._updateContent(container);
    });
    container.querySelector('#right-select')?.addEventListener('change', e => {
      this._right = e.target.value || null;
      this._updateSelectors(container);
      this._updateContent(container);
    });
  },

  _updateContent(container) {
    const content = container.querySelector('#compare-content');
    if (content) {
      content.innerHTML = this._buildContent();
      // Draw radar if player mode and both selected
      if (this._mode === 'player' && this._left && this._right) {
        setTimeout(() => {
          const canvas = content.querySelector('#compare-radar');
          if (canvas && window.RadarChart) {
            const L = this._players[this._left];
            const R = this._players[this._right];
            const lColor = this._posColor(L.position);
            const rColor = this._posColor(R.position);
            RadarChart.draw(canvas, [
              { label: 'Pace', value: L.dna.pace },
              { label: 'Finishing', value: L.dna.finishing },
              { label: 'Passing', value: L.dna.passing },
              { label: 'Vision', value: L.dna.vision },
              { label: 'Composure', value: L.dna.composure },
              { label: 'Defending', value: L.dna.defending },
            ], {
              color1: lColor,
              color2: rColor,
              data2: [
                { label: 'Pace', value: R.dna.pace },
                { label: 'Finishing', value: R.dna.finishing },
                { label: 'Passing', value: R.dna.passing },
                { label: 'Vision', value: R.dna.vision },
                { label: 'Composure', value: R.dna.composure },
                { label: 'Defending', value: R.dna.defending },
              ]
            });
          }
        }, 80);
      }
    }
  },

  _posColor(pos) {
    const m = { GK:'hsl(43,100%,55%)', CB:'hsl(210,85%,58%)', LB:'hsl(200,70%,52%)', RB:'hsl(200,70%,52%)', CDM:'hsl(145,68%,42%)', CM:'hsl(160,60%,50%)', CAM:'hsl(270,70%,65%)', LM:'hsl(270,70%,65%)', RM:'hsl(270,70%,65%)', LW:'hsl(28,90%,58%)', RW:'hsl(28,90%,58%)', CF:'hsl(0,75%,58%)', ST:'hsl(0,75%,58%)' };
    return m[pos] || 'hsl(220,10%,60%)';
  },
  _tc(team) {
    const c = { 'Pearls':'hsl(145,68%,42%)','Triumpher':'hsl(210,85%,58%)','Uditon':'hsl(28,90%,58%)','Red Wolves':'hsl(0,75%,58%)','Claw':'hsl(270,70%,65%)','Natrican':'hsl(180,60%,48%)','Lige-8':'hsl(320,70%,58%)','Play City':'hsl(43,100%,55%)','Justice':'hsl(160,65%,45%)','Oxton':'hsl(240,65%,62%)','Club Chovers':'hsl(15,80%,56%)','Hartwell City':'hsl(200,70%,52%)','Thornfield United':'hsl(120,55%,45%)','Trendboys':'hsl(350,70%,58%)','Seafcea':'hsl(60,70%,48%)','Tryox City':'hsl(290,65%,58%)' };
    return c[team] || 'hsl(220,10%,60%)';
  }
};
