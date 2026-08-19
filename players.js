/* ══════════════════════════════════════════════════════════════════
   PLAYERS PAGE + PLAYER DETAIL
   ══════════════════════════════════════════════════════════════════ */

window.PlayersPage = {
  _players: [],
  _filtered: [],
  _search: '',
  _posFilter: '',
  _teamFilter: '',
  _sortKey: 'avg_rating',
  _sortDir: -1,
  _per90: false,
  _activeTab: 'summary',
  _minMins: 0,

  render(container, players) {
    this._players = Object.values(players);
    this._filtered = this._getFiltered();
    container.innerHTML = this._buildHTML();
    this._bindEvents(container);
  },

  _getFiltered() {
    return this._players.filter(p => {
      const mins = p.season.minutes || 0;
      const nm = (p.name || '').toLowerCase();
      const tm = (p.team || '').toLowerCase();
      return (
        (!this._search || nm.includes(this._search) || tm.includes(this._search)) &&
        (!this._posFilter || p.position === this._posFilter) &&
        (!this._teamFilter || p.team === this._teamFilter) &&
        mins >= this._minMins
      );
    }).sort((a, b) => {
      const av = this._getSortVal(a), bv = this._getSortVal(b);
      if (typeof av === 'string') return av.localeCompare(bv) * this._sortDir;
      return ((av || 0) - (bv || 0)) * this._sortDir;
    });
  },

  _getSortVal(p) {
    const key = this._sortKey;
    if (key === 'name') return p.name;
    if (key === 'team') return p.team;
    if (key === 'position') return p.position;
    if (key === 'age') return p.age;
    if (key === 'avg_rating') return p.season.avg_rating;
    return p.season[key] || 0;
  },

  _buildHTML() {
    const positions = [...new Set(this._players.map(p => p.position))].sort();
    const teams = [...new Set(this._players.map(p => p.team))].sort();

    const cols = this._getCols();

    return `
      <div class="page-header">
        <h1 class="page-title">Players <span class="sub">${this._filtered.length} of ${this._players.length}</span></h1>
        <div class="page-controls">
          <div class="toggle-group">
            <button class="toggle-btn ${!this._per90 ? 'active' : ''}" id="toggle-totals">Totals</button>
            <button class="toggle-btn ${this._per90 ? 'active' : ''}" id="toggle-per90">Per 90</button>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:var(--gap-lg);align-items:center;">
        <div class="search-box" style="flex:1;min-width:200px;max-width:300px;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input class="search-input" id="player-search" placeholder="Search player or team..." value="${this._search}" />
        </div>
        <select class="select-input" id="pos-filter">
          <option value="">All Positions</option>
          ${positions.map(p => `<option value="${p}" ${this._posFilter === p ? 'selected' : ''}>${p}</option>`).join('')}
        </select>
        <select class="select-input" id="team-filter">
          <option value="">All Teams</option>
          ${teams.map(t => `<option value="${t}" ${this._teamFilter === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
        <select class="select-input" id="mins-filter">
          <option value="0" ${this._minMins === 0 ? 'selected' : ''}>Min. 0 mins</option>
          <option value="90" ${this._minMins === 90 ? 'selected' : ''}>Min. 90 mins</option>
          <option value="270" ${this._minMins === 270 ? 'selected' : ''}>Min. 270 mins</option>
          <option value="450" ${this._minMins === 450 ? 'selected' : ''}>Min. 450 mins</option>
        </select>
      </div>

      <!-- Stat Tabs -->
      <div class="tabs" style="margin-bottom:0;">
        ${['Summary','Attacking','Passing','Defending','Physical','Advanced','GK'].map(t =>
          `<button class="tab-btn ${this._activeTab === t.toLowerCase() ? 'active' : ''}" data-player-tab="${t.toLowerCase()}">${t}</button>`
        ).join('')}
      </div>

      <!-- Table -->
      <div class="card" style="border-radius:0 0 var(--r-lg) var(--r-lg);">
        <div class="player-table-wrap" id="player-table-wrap">
          ${this._tableHTML(this._filtered, cols)}
        </div>
      </div>`;
  },

  _getCols() {
    const p90 = this._per90;
    const tabs = {
      summary: [
        { key: 'avg_rating', label: 'Avg Rat.', fmt: 'rating' },
	{ key: 'matches_played', label: '👕', fmt: 'int' },
        { key: p90 ? 'goals_per90' : 'goals', label: p90 ? 'G/90' : '⚽', fmt: 'num' },
        { key: p90 ? 'assists_per90' : 'assists', label: p90 ? 'A/90' : 'A', fmt: 'num' },
        { key: p90 ? 'xg_per90' : 'xg', label: p90 ? 'xG/90' : 'xG', fmt: 'dec2' },
        { key: p90 ? 'xa_per90' : 'xa', label: p90 ? 'xA/90' : 'xA', fmt: 'dec2' },
        { key: p90 ? 'shots_on_target_per90' : 'shots_on_target', label: p90 ? 'SoT/90' : 'SoT', fmt: 'num' },
        { key: p90 ? 'chances_created_per90' : 'chances_created', label: p90 ? 'CC/90' : 'CC', fmt: 'num' },
        { key: 'minutes', label: '⌚', fmt: 'int' },
      ],
      attacking: [
	{ key: 'matches_played', label: '👕', fmt: 'int' },
        { key: p90 ? 'goals_per90' : 'goals', label: p90 ? '⚽/90' : '⚽', fmt: 'num' },
        { key: p90 ? 'assists_per90' : 'assists', label: p90 ? 'A/90' : 'A', fmt: 'num' },
        { key: p90 ? 'xg_per90' : 'xg', label: p90 ? 'xG/90' : 'xG', fmt: 'dec2' },
        { key: p90 ? 'xa_per90' : 'xa', label: p90 ? 'xA/90' : 'xA', fmt: 'dec2' },
        { key: 'npxg', label: 'npxG', fmt: 'dec2' },
        { key: p90 ? 'shots_on_target_per90' : 'shots_on_target', label: p90 ? 'SoT/90' : 'SoT', fmt: 'num' },
        { key: p90 ? 'big_chances_created_per90' : 'big_chances_created', label: p90 ? 'BCC/90' : 'BCC', fmt: 'num' },
        { key: p90 ? 'sca_per90' : 'sca', label: p90 ? 'SCA/90' : 'SCA', fmt: 'num' },
        { key: p90 ? 'gca_per90' : 'gca', label: p90 ? 'GCA/90' : 'GCA', fmt: 'num' },
        { key: 'xT', label: 'xT', fmt: 'dec2' },
        { key: 'gpa', label: 'GPA', fmt: 'dec2' },
      ],
      passing: [
	{ key: 'matches_played', label: '👕', fmt: 'int' },
        { key: 'passes_attempted', label: 'Att', fmt: 'int' },
        { key: 'passes_completed', label: 'Comp', fmt: 'int' },
        { key: 'pass_accuracy', label: 'Acc%', fmt: 'pct' },
        { key: 'short_pass_acc', label: 'Short%', fmt: 'pct' },
        { key: 'long_pass_acc', label: 'Long%', fmt: 'pct' },
        { key: p90 ? 'chances_created_per90' : 'chances_created', label: p90 ? 'CC/90' : 'CC', fmt: 'num' },
        { key: 'key_passes', label: 'KP', fmt: 'int' },
        { key: 'through_balls_comp', label: 'TB', fmt: 'int' },
        { key: 'progressive_passes', label: 'ProgP', fmt: 'int' },
        { key: 'crosses_att', label: 'Crs', fmt: 'int' },
        { key: 'dribbles_comp', label: 'Drb', fmt: 'int' },
        { key: 'pva', label: 'PVA', fmt: 'dec2' },
      ],
      defending: [
	{ key: 'matches_played', label: '👕', fmt: 'int' },
        { key: p90 ? 'tackles_won_per90' : 'tackles_won', label: p90 ? 'Tac/90' : 'Tac', fmt: 'num' },
        { key: p90 ? 'interceptions_per90' : 'interceptions', label: p90 ? 'Int/90' : 'Int', fmt: 'num' },
        { key: p90 ? 'clearances_per90' : 'clearances', label: p90 ? 'Clr/90' : 'Clr', fmt: 'num' },
        { key: p90 ? 'blocks_per90' : 'blocks', label: p90 ? 'Blk/90' : 'Blk', fmt: 'num' },
        { key: p90 ? 'pressures_per90' : 'pressures', label: p90 ? 'Press/90' : 'Press', fmt: 'num' },
	{ key: 'aerial_duels_att', label: 'AerAtt', fmt: 'int' },
        { key: 'aerial_duels_won', label: 'AerWon', fmt: 'int' },
        { key: 'fouls_committed', label: 'Fouls', fmt: 'int' },
        { key: 'yellow_cards', label: '🟧', fmt: 'int' },
        { key: 'red_cards', label: '🟥', fmt: 'int' },
      ],
      physical: [
	{ key: 'matches_played', label: '👕', fmt: 'int' },
        { key: 'distance_covered', label: '🏃🏼(km)', fmt: 'dec1' },
        { key: 'sprints', label: 'Sprints', fmt: 'int' },
        { key: p90 ? 'touches_per90' : 'touches', label: p90 ? 'Touch/90' : 'Touches', fmt: 'num' },
        { key: p90 ? 'carries_per90' : 'carries', label: p90 ? 'Car/90' : 'Carries', fmt: 'num' },
        { key: p90 ? 'dribbles_comp_per90' : 'dribbles_comp', label: p90 ? 'Drb/90' : 'Dribbles', fmt: 'num' },
        { key: p90 ? 'recoveries_per90' : 'recoveries', label: p90 ? 'Rec/90' : 'Recoveries', fmt: 'num' },
        { key: p90 ? 'fouls_committed_per90' : 'fouls_committed', label: p90 ? 'Fls/90' : 'Fouls', fmt: 'num' },
      ],
      advanced: [
	{ key: 'matches_played', label: '👕', fmt: 'int' },
        { key: 'xT', label: 'xT', fmt: 'dec3' },
        { key: 'gpa', label: 'GPA', fmt: 'dec3' },
        { key: 'pva', label: 'PVA', fmt: 'dec3' },
        { key: p90 ? 'sca_per90' : 'sca', label: p90 ? 'SCA/90' : 'SCA', fmt: 'dec1' },
        { key: p90 ? 'gca_per90' : 'gca', label: p90 ? 'GCA/90' : 'GCA', fmt: 'dec1' },
        { key: 'progressive_passes', label: 'ProgP', fmt: 'int' },
        { key: 'progressive_carries', label: 'ProgC', fmt: 'int' },
        { key: p90 ? 'turnovers_per90' : 'turnovers', label: p90 ? 'Turnov/90' : 'Turnovers', fmt: 'dec1' },
        { key: 'npxg', label: 'npxG', fmt: 'dec2' },
      ],
      gk: [
	{ key: 'matches_played', label: '👕', fmt: 'int' },
        { key: 'saves', label: '🧤', fmt: 'int' },
        { key: 'goals_conceded', label: 'GA', fmt: 'int' },
        { key: 'save_pct', label: '🧤%', fmt: 'pct' },
        { key: 'clean_sheet_pct', label: 'CS%', fmt: 'pct' },
        { key: 'avg_rating', label: 'Avg Rat.', fmt: 'rating' },
        { key: 'minutes', label: '⌚', fmt: 'int' },
      ],
    };
    return tabs[this._activeTab] || tabs.summary;
  },

  _tableHTML(rows, cols) {
    const fmtVal = (p, col) => {
      const v = p.season[col.key];
      if (v === null || v === undefined) return '<span style="color:var(--t-muted);">—</span>';
      if (col.fmt === 'rating') return RatingBadge.html(v, 'sm');
      if (col.fmt === 'pct') return typeof v === 'number' ? v.toFixed(1) + '%' : '—';
      if (col.fmt === 'dec1') return typeof v === 'number' ? v.toFixed(1) : '—';
      if (col.fmt === 'dec2') return typeof v === 'number' ? v.toFixed(2) : '—';
      if (col.fmt === 'dec3') return typeof v === 'number' ? v.toFixed(3) : '—';
      if (col.fmt === 'int') return Math.round(v || 0);
      if (col.fmt === 'num') return typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(2)) : '—';
      return v;
    };

    return `
      <table class="player-table">
        <thead>
          <tr>
            <th style="text-align:left; min-width:160px;" data-player-sort="name">Player</th>
            <th style="text-align:left;" data-player-sort="team">Team</th>
            <th data-player-sort="position">Pos</th>
            <th data-player-sort="age">Age</th>
            ${cols.map(c => `<th data-player-sort="${c.key}" class="${this._sortKey === c.key ? 'sorted' : ''}">${c.label} ${this._sortKey === c.key ? (this._sortDir === -1 ? '↓' : '↑') : ''}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map(p => {
            const color = this._posColor(p.position);
            const initials = p.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
            const injuryBadge = p.state.is_injured
              ? `<span class="injury-badge" title="${p.state.injury_type}">INJ</span>` : '';
            return `
              <tr data-player="${p.name}" style="cursor:pointer;">
                <td>
                  <div class="player-name-cell">
                    <div class="player-avatar" style="background:${color}22; color:${color};">${initials}</div>
                    <div class="player-info-mini">
                      <span class="player-fullname">${p.name}</span>
                      <span class="player-sub-info">${p.archetype || ''} ${injuryBadge}</span>
                    </div>
                  </div>
                </td>
                <td style="font-size:13px; color:var(--t-secondary); text-align:left;">${p.team}</td>
                <td><span class="pos-badge pos-${p.position}">${p.position}</span></td>
                <td class="stat-num">${p.age}</td>
                ${cols.map(c => `<td class="stat-num">${fmtVal(p, c)}</td>`).join('')}
              </tr>`;
          }).join('')}
        </tbody>
      </table>`;
  },

  _posColor(pos) {
    const m = { GK:'hsl(43,100%,55%)', CB:'hsl(210,85%,58%)', LB:'hsl(200,70%,52%)', RB:'hsl(200,70%,52%)', CDM:'hsl(145,68%,42%)', CM:'hsl(160,60%,50%)', CAM:'hsl(270,70%,65%)', LM:'hsl(270,70%,65%)', RM:'hsl(270,70%,65%)', LW:'hsl(28,90%,58%)', RW:'hsl(28,90%,58%)', CF:'hsl(0,75%,58%)', ST:'hsl(0,75%,58%)' };
    return m[pos] || 'hsl(220,10%,60%)';
  },

  _bindEvents(container) {
    container.querySelector('#player-search')?.addEventListener('input', e => {
      this._search = e.target.value.toLowerCase();
      this._refresh(container);
    });
    container.querySelector('#pos-filter')?.addEventListener('change', e => {
      this._posFilter = e.target.value;
      this._refresh(container);
    });
    container.querySelector('#team-filter')?.addEventListener('change', e => {
      this._teamFilter = e.target.value;
      this._refresh(container);
    });
    container.querySelector('#mins-filter')?.addEventListener('change', e => {
      this._minMins = parseInt(e.target.value) || 0;
      this._refresh(container);
    });
    container.querySelector('#toggle-totals')?.addEventListener('click', () => {
      this._per90 = false;
      this._refresh(container);
    });
    container.querySelector('#toggle-per90')?.addEventListener('click', () => {
      this._per90 = true;
      this._refresh(container);
    });
    container.querySelectorAll('[data-player-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        this._activeTab = btn.dataset.playerTab;
        this._refresh(container);
      });
    });
    this._bindTableEvents(container);
  },

  _bindTableEvents(container) {
    container.querySelectorAll('tr[data-player]').forEach(tr => {
      tr.addEventListener('click', () => {
        window.App.navigate('player-detail', { player: tr.dataset.player });
      });
    });
    container.querySelectorAll('th[data-player-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const key = th.dataset.playerSort;
        if (this._sortKey === key) {
          this._sortDir *= -1;
        } else {
          this._sortKey = key;
          this._sortDir = -1;
        }
        this._refresh(container);
      });
    });
  },

  _refresh(container) {
    this._filtered = this._getFiltered();
    const title = container.querySelector('.page-title');
    if (title) title.innerHTML = `Players <span class="sub">${this._filtered.length} of ${this._players.length}</span>`;

    // Update toggle active state
    container.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
    const activeToggle = this._per90
      ? container.querySelector('#toggle-per90')
      : container.querySelector('#toggle-totals');
    activeToggle?.classList.add('active');

    // Update tab active state
    container.querySelectorAll('[data-player-tab]').forEach(b => {
      b.classList.toggle('active', b.dataset.playerTab === this._activeTab);
    });

    const wrap = container.querySelector('#player-table-wrap');
    if (wrap) {
      wrap.innerHTML = this._tableHTML(this._filtered, this._getCols());
      this._bindTableEvents(container);
    }
  }
};

/* ── Player Detail ── */
window.PlayerDetailPage = {
  render(container, player, allPlayers, loadAnalytics) {
    const p = player;
    const s = p.season;
    const color = this._posColor(p.position);
    const initials = p.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    this._loadAnalytics = loadAnalytics;

    container.innerHTML = `
      <button class="btn-back" id="back-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        All Players
      </button>

      <div class="player-profile-grid">
        <!-- Sidebar -->
        <div class="profile-sidebar">
          <!-- Identity card -->
          <div class="profile-card">
            <div class="profile-avatar-large" style="background:${color}22; color:${color};">${initials}</div>
            <div>
              <div class="profile-name">${p.name}</div>
              <div style="color:var(--t-secondary); margin-top:4px;">${p.team}</div>
              <div style="margin-top:8px; display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
                <span class="pos-badge pos-${p.position}">${p.position}</span>
                <span style="font-size:12px; color:var(--t-muted);">${p.archetype || ''}</span>
              </div>
            </div>
            ${p.state.is_injured ? `<div class="injury-badge">⚕ Injured (${p.state.injury_type})</div>` : ''}
            <div class="profile-detail-row">
              <div class="profile-detail-item">
                <div class="profile-detail-label">Age</div>
                <div class="profile-detail-value">${p.age}</div>
              </div>
              <div class="profile-detail-item">
                <div class="profile-detail-label">Foot</div>
                <div class="profile-detail-value" style="text-transform:capitalize;">${p.preferred_foot}</div>
              </div>
              <div class="profile-detail-item">
                <div class="profile-detail-label">Nation</div>
                <div class="profile-detail-value">${p.nationality || '—'}</div>
              </div>
              <div class="profile-detail-item">
                <div class="profile-detail-label">Mins</div>
                <div class="profile-detail-value">${s.minutes}</div>
              </div>
            </div>
          </div>

          <!-- Season rating -->
          <div class="card card-glass" style="padding:var(--gap-lg); text-align:center;">
            <div class="card-title" style="margin-bottom:var(--gap-md);">Season Rating</div>
            ${RatingBadge.html(s.avg_rating, 'xxl')}
            <div style="color:var(--t-muted); font-size:12px; margin-top:var(--gap-sm);">
              ${s.matches_played} appearances · ${s.starts} starts
            </div>
            <div style="margin-top:var(--gap-md); display:flex; gap:16px; justify-content:center;">
              <span style="color:var(--c-accent); font-weight:700;">${s.wins}W</span>
              <span style="color:var(--c-blue); font-weight:700;">${s.draws}D</span>
              <span style="color:var(--c-red); font-weight:700;">${s.losses}L</span>
            </div>
            <!-- Rating trend mini -->
            <div style="margin-top:var(--gap-md);">
              <div style="font-size:11px; color:var(--t-muted); margin-bottom:6px; text-transform:uppercase; letter-spacing:0.5px;">Last 5 matches</div>
              <div style="display:flex; gap:4px; justify-content:center;">
                ${(p.ratings_list || []).slice(-5).map(r => `
                  <div style="display:flex;flex-direction:column;align-items:center;gap:2px;">
                    ${RatingBadge.html(r, 'sm')}
                  </div>`).join('')}
              </div>
            </div>
          </div>

          <!-- DNA Radar -->
          <div class="card" style="padding:var(--gap-lg);">
            <div class="card-title" style="margin-bottom:var(--gap-md);">Player DNA</div>
            <div class="radar-container">
              <canvas class="radar-canvas" id="player-radar" width="240" height="240" style="width:100%;max-width:240px;"></canvas>
            </div>
            <!-- DNA bar values -->
            <div class="dna-bars" style="margin-top:var(--gap-md);">
              ${[
                ['Pace', p.dna.pace, 'hsl(28,90%,58%)'],
                ['Finishing', p.dna.finishing, 'hsl(0,75%,58%)'],
                ['Passing', p.dna.passing, 'hsl(210,85%,58%)'],
                ['Defending', p.dna.defending, 'hsl(145,68%,42%)'],
                ['Vision', p.dna.vision, 'hsl(270,70%,65%)'],
                ['Composure', p.dna.composure, 'hsl(43,100%,55%)'],
              ].map(([label, val, clr]) => `
                <div class="dna-bar-row">
                  <span class="dna-label">${label}</span>
                  <div class="dna-track">
                    <div class="dna-fill" style="width:${val}%;background:${clr};"></div>
                  </div>
                  <span class="dna-value">${val}</span>
                </div>`).join('')}
            </div>
            <div style="text-align:center;margin-top:var(--gap-md);">
              <span style="font-family:var(--font-display);font-size:28px;font-weight:900;color:var(--c-gold);">${p.dna.overall}</span>
              <div style="font-size:11px;color:var(--t-muted);text-transform:uppercase;letter-spacing:0.5px;">DNA Overall</div>
            </div>
          </div>

          <!-- State / Availability -->
          <div class="card" style="padding:var(--gap-md);">
            <div class="card-title" style="margin-bottom:var(--gap-md);">Availability</div>
            <div class="stat-grid" style="grid-template-columns:1fr 1fr;">
              <div class="stat-tile">
                <div class="stat-tile-val" style="font-size:20px;color:${p.state.fatigue_level > 20 ? 'var(--c-red)' : 'var(--c-accent)'};">${(p.state.fatigue_level || 0).toFixed(0)}%</div>
                <div class="stat-tile-label">Fatigue</div>
              </div>
              <div class="stat-tile">
                <div class="stat-tile-val" style="font-size:20px;color:var(--c-gold);">${(p.state.confidence || 50).toFixed(0)}</div>
                <div class="stat-tile-label">Confidence</div>
              </div>
            </div>
            ${p.state.yellow_cards_last_6 && p.state.yellow_cards_last_6.some(v => v > 0) ? `
              <div style="margin-top:var(--gap-sm);display:flex;gap:4px;align-items:center;">
                ${p.state.yellow_cards_last_6.map(v => `<span style="width:10px;height:14px;border-radius:2px;background:${v>0?'hsl(43,100%,55%)':'var(--c-surface-3)'};display:inline-block;"></span>`).join('')}
                <span style="font-size:12px;color:var(--t-muted);margin-left:4px;">Yellow cards (last 6)</span>
              </div>` : ''}
            ${p.state.injury_history && p.state.injury_history.length > 0 ? `
              <div style="margin-top:var(--gap-sm);">
                <div style="font-size:11px;color:var(--t-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">Injury history</div>
                ${p.state.injury_history.map(inj => `
                  <div style="font-size:12px;color:var(--t-secondary);padding:4px 0;border-bottom:1px solid var(--c-border);">
                    ${inj.injury_type} · ${inj.date} · ${inj.recovery_days}d
                  </div>`).join('')}
              </div>` : ''}
          </div>
        </div>

        <!-- Main content -->
        <div>
          <!-- Key Stats Grid -->
          <div class="stat-grid section-gap">
            ${p.position === 'GK' ? `
              <div class="stat-tile highlight"><div class="stat-tile-val">${s.saves}</div><div class="stat-tile-label">Saves</div></div>
              <div class="stat-tile"><div class="stat-tile-val">${s.goals_conceded}</div><div class="stat-tile-label">Goals Against</div></div>
              <div class="stat-tile gold"><div class="stat-tile-val">${s.save_pct.toFixed(0)}%</div><div class="stat-tile-label">Save %</div></div>
              <div class="stat-tile"><div class="stat-tile-val">${s.clean_sheet_pct.toFixed(0)}%</div><div class="stat-tile-label">Clean Sheet %</div></div>
            ` : `
	      <div class="stat-tile"><div class="stat-tile-val">${s.matches_played}</div><div class="stat-tile-label">Matches</div></div>
              <div class="stat-tile highlight"><div class="stat-tile-val">${s.goals}</div><div class="stat-tile-label">Goals</div></div>
              <div class="stat-tile highlight"><div class="stat-tile-val">${s.assists}</div><div class="stat-tile-label">Assists</div></div>
              <div class="stat-tile"><div class="stat-tile-val">${s.xg.toFixed(2)}</div><div class="stat-tile-label">xG</div></div>
              <div class="stat-tile"><div class="stat-tile-val">${s.xa.toFixed(2)}</div><div class="stat-tile-label">xA</div></div>
              <div class="stat-tile"><div class="stat-tile-val">${s.chances_created}</div><div class="stat-tile-label">Chances Created</div></div>
              <div class="stat-tile"><div class="stat-tile-val">${s.key_passes}</div><div class="stat-tile-label">Key Passes</div></div>
              <div class="stat-tile"><div class="stat-tile-val">${s.tackles_won}</div><div class="stat-tile-label">Tackles Won</div></div>
              <div class="stat-tile"><div class="stat-tile-val">${s.interceptions}</div><div class="stat-tile-label">Interceptions</div></div>
            `}
          </div>

          <!-- Percentile Rank Pizza -->
          <div class="card section-gap" style="padding:var(--gap-lg);display:flex;justify-content:center;">
            <div id="player-pizza" style="width:100%;display:flex;justify-content:center;"></div>
          </div>

          <!-- Per 90 quick view -->
          <div class="card section-gap">
            <div class="card-header"><span class="card-title">Per 90 Rates</span></div>
            <div class="card-body">
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;">
                ${[
                  ['Goals', s.goals_per90],
                  ['Assists', s.assists_per90],
                  ['xG', s.xg_per90],
                  ['xA', s.xa_per90],
                  ['Chances Created', s.chances_created_per90],
                  ['Key Passes', (s.shot_assists / (s.minutes / 90)).toFixed(2)],
                  ['Tackles Won', s.tackles_won_per90],
                  ['Interceptions', s.interceptions_per90],
                  ['Pressures', s.pressures_per90],
                  ['Touches', s.touches_per90],
                  ['Carries', s.carries_per90],
                  ['Dribbles', s.dribbles_comp_per90],
                ].map(([label, val]) => `
                  <div style="background:var(--c-surface-2);border-radius:var(--r-md);padding:12px;text-align:center;">
                    <div style="font-family:var(--font-display);font-size:22px;font-weight:800;color:var(--t-primary);">${(+val || 0).toFixed(2)}</div>
                    <div style="font-size:11px;color:var(--t-muted);text-transform:uppercase;letter-spacing:0.4px;margin-top:2px;">${label}</div>
                  </div>`).join('')}
              </div>
            </div>
          </div>

          <!-- Analytics / Event Maps -->
          <div class="card section-gap">
            <div class="card-header"><span class="card-title">Season Event Maps</span></div>
            <div class="card-body">
              <div class="tabs" id="map-tabs" style="margin-bottom:var(--gap-md);">
                <button class="tab-btn active" data-map-tab="shots">Goals</button>
                <button class="tab-btn" data-map-tab="passes">Passes</button>
                <button class="tab-btn" data-map-tab="touches">Touches</button>
                <button class="tab-btn" data-map-tab="heat">Heat Map</button>
                <button class="tab-btn" data-map-tab="carries">Carries</button>
                <button class="tab-btn" data-map-tab="dribbles">Dribbles</button>
              </div>
              <div id="map-canvas-wrap" style="min-height:420px;"></div>
            </div>
          </div>

          <!-- Match Log -->
          <div class="card section-gap">
            <div class="card-header"><span class="card-title">Match by Match</span></div>
            <div class="card-body" style="padding:0;">
              <div class="sparkline-wrap">
                <table class="match-log-table">
                  <thead><tr>
                    <th style="text-align:left;">Match</th>
                    <th>MD</th>
                    <th>Mins</th>
                    <th>G</th>
                    <th>A</th>
                    <th>xG</th>
                    <th>xA</th>
                    <th>Result</th>
                    <th>Rating</th>
                  </tr></thead>
                  <tbody>
                    ${(p.match_log || []).map(ml => `
                      <tr>
                        <td style="font-size:13px;">MD ${ml.matchday}</td>
                        <td>${ml.matchday}</td>
                        <td>${ml.minutes_played}'</td>
                        <td>${ml.goals || '—'}</td>
                        <td>${ml.assists || '—'}</td>
                        <td>${ml.xg ? ml.xg.toFixed(2) : '—'}</td>
                        <td>${ml.xa ? ml.xa.toFixed(2) : '—'}</td>
                        <td class="result-${ml.match_result?.charAt(0).toUpperCase()}">${ml.match_result?.toUpperCase() || '—'}</td>
                        <td>${RatingBadge.html(ml.rating, 'sm')} ${ml.is_mvp ? '<span class="mvp-star" title="POTM">★</span>' : ''}</td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>`;

    container.querySelector('#back-btn').addEventListener('click', () => {
      window.App.navigate('players');
    });

    // Draw radar
    setTimeout(() => {
      const canvas = container.querySelector('#player-radar');
      if (canvas && window.RadarChart) {
        RadarChart.draw(canvas, [
          { label: 'Pace', value: p.dna.pace },
          { label: 'Finishing', value: p.dna.finishing },
          { label: 'Passing', value: p.dna.passing },
          { label: 'Vision', value: p.dna.vision },
          { label: 'Composure', value: p.dna.composure },
          { label: 'Defending', value: p.dna.defending },
        ], { color1: color });
      }
    }, 80);

    // Draw percentile pizza (Opta-style) vs positional peers
    const pizzaEl = container.querySelector('#player-pizza');
    if (pizzaEl) {
      if (!window.PizzaChart) {
        console.error('[Pizza] PizzaChart not found on window — script not loaded.');
        pizzaEl.innerHTML = `<div style="padding:24px;color:var(--c-red);font-size:13px;text-align:center;">
          Pizza chart component failed to load. Check the browser console.
        </div>`;
      } else {
        console.log('[Pizza] allPlayers passed in:', allPlayers ? Object.keys(allPlayers).length + ' players' : 'MISSING/undefined');
        console.log('[Pizza] player position:', p.position, '| season keys sample:', Object.keys(p.season || {}).slice(0, 10));
        const pizzaData = this._buildPercentileData(p, allPlayers, true);
        if (pizzaData) {
          PizzaChart.render(pizzaEl, pizzaData);
        } else {
          pizzaEl.innerHTML = `<div style="padding:24px;color:var(--t-muted);font-size:13px;text-align:center;">
            Not enough minutes played across ${p.position}s this season to rank percentiles yet. (See console for details.)
          </div>`;
        }
      }
    }

    // Event maps (lazy-loaded analytics bundle)
    this._initMaps(container, p.name);
  },

  // ── Event Maps (player analytics) ─────────────────────────────
  _MAP_TABS: {
    shots:   { label: 'Goals', mode: 'shots', dataKey: null, legend: '⚽ = goal · real coordinates.' },
    passes:  { label: 'Passes', mode: 'passes', dataKey: 'passes', legend: 'Teal = completed · Red = incomplete · Purple = cross · Gold = key pass · Orange = through ball (real coordinates).' },
    touches: { label: 'Touches', mode: 'touches', dataKey: 'touches', legend: 'Real touch points — origins of passes/carries, dribble sites, shot & goal locations.' },
    heat:    { label: 'Heat Map', mode: 'heat', dataKey: 'touches', legend: 'Touch density from real event origins.' },
    carries: { label: 'Carries', mode: 'carries', dataKey: 'carries', legend: 'White dashed = successful carry (real coordinates).' },
    dribbles:{ label: 'Dribbles', mode: 'dribbles', dataKey: 'dribbles', legend: 'Filled = completed dribble (real coordinates).' },
  },

  _initMaps(container, playerName) {
    const wrap = container.querySelector('#map-canvas-wrap');
    const tabs = container.querySelectorAll('[data-map-tab]');
    if (!wrap) return;
    wrap.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;padding:80px;color:var(--t-muted);">
      <div style="text-align:center;">
        <div style="width:36px;height:36px;border:2px solid transparent;border-top-color:var(--c-accent);border-radius:50%;animation:spin 1s linear infinite;margin:0 auto 16px;"></div>
        <div>Loading event maps...</div>
      </div>
    </div>`;

    let activeTab = 'shots';
    let data = null;

    tabs.forEach(t => t.addEventListener('click', () => {
      activeTab = t.dataset.mapTab;
      tabs.forEach(b => b.classList.toggle('active', b === t));
      this._drawMap(wrap, data, activeTab);
    }));

    if (typeof this._loadAnalytics === 'function') {
      this._loadAnalytics(playerName).then(d => {
        data = d;
        if (!data) {
          wrap.innerHTML = `<div style="padding:60px;text-align:center;color:var(--t-muted);">
            <div style="font-size:36px;margin-bottom:12px;">🗺️</div>
            <div style="font-size:14px;color:var(--t-secondary);">No event data available for this player.</div>
          </div>`;
          return;
        }
        this._drawMap(wrap, data, activeTab);
      }).catch(() => {
        wrap.innerHTML = `<div style="padding:60px;text-align:center;color:var(--t-muted);">
          <div style="font-size:36px;margin-bottom:12px;">🗺️</div>
          <div style="font-size:14px;color:var(--t-secondary);">Failed to load event data.</div>
        </div>`;
      });
    }
  },

  _drawMap(wrap, data, tab) {
    if (!data || !wrap || !window.Pitch) return;
    const meta = this._MAP_TABS[tab];
    const mode = meta.mode;
    let mapData = {};
    if (mode === 'shots') {
      mapData = { shots: data.shots || [], goals: data.goals || [] };
    } else if (meta.dataKey) {
      mapData[meta.dataKey] = data[meta.dataKey] || [];
    }

    // Shot map merges the goal layer on top
    wrap.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:var(--gap-lg);align-items:flex-start;justify-content:center;">
        <div style="flex:1 1 440px;max-width:680px;min-width:300px;">
          <canvas class="pitch-canvas" id="map-canvas" style="width:100%;"></canvas>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:var(--gap-md);flex-wrap:wrap;margin-top:var(--gap-sm);">
            <span style="font-size:12px;color:var(--t-muted);">${meta.legend}</span>
            <span style="font-size:12px;color:var(--t-secondary);">
              ${mode === 'shots'
                ? `${(data.goals || []).length} goals`
                : `${(data[meta.dataKey] || []).length} events`}
            </span>
          </div>
        </div>
      </div>`;

    const canvas = wrap.querySelector('#map-canvas');
    if (canvas && window.Pitch) {
      setTimeout(() => {
        Pitch.render(canvas, { mode, data: mapData, size: canvas.offsetWidth || 480 });
      }, 40);
    }
  },

  // ── Percentile Pizza data ────────────────────────────────────────
  _percentileGroupMeta: {
    att:  { label: 'Attacking',   color: 'var(--c-red)' },
    poss: { label: 'Possession',  color: 'var(--c-accent)' },
    def:  { label: 'Defending',   color: 'var(--c-blue)' },
    gk:   { label: 'Goalkeeping', color: 'var(--c-gold)' },
  },

  _percentileTemplate(position) {
    const T = {
      GK: [
        { key: 'save_pct', label: 'Save %', group: 'gk' },
        { key: 'clean_sheet_pct', label: 'Clean Sheet %', group: 'gk' },
        { key: 'saves', label: 'Saves', group: 'gk' },
        { key: 'pass_accuracy', label: 'Pass Accuracy', group: 'gk' },
        { key: 'long_pass_acc', label: 'Long Pass Acc', group: 'gk' },
        { key: 'avg_rating', label: 'Avg Rating', group: 'gk' },
      ],
      CB: [
        { key: 'tackles_won_per90', label: 'Tackles Won', group: 'def' },
        { key: 'interceptions_per90', label: 'Interceptions', group: 'def' },
        { key: 'clearances_per90', label: 'Clearances', group: 'def' },
        { key: 'blocks_per90', label: 'Blocks', group: 'def' },
        { key: 'aerial_duels_won', label: 'Aerial Duels Won', group: 'def' },
        { key: 'recoveries_per90', label: 'Recoveries', group: 'def' },
        { key: 'pass_accuracy', label: 'Pass Accuracy', group: 'poss' },
        { key: 'progressive_passes', label: 'Progressive Passes', group: 'poss' },
      ],
      FB: [
        { key: 'tackles_won_per90', label: 'Tackles Won', group: 'def' },
        { key: 'interceptions_per90', label: 'Interceptions', group: 'def' },
        { key: 'crosses_att', label: 'Crosses', group: 'poss' },
        { key: 'progressive_carries', label: 'Progressive Carries', group: 'poss' },
        { key: 'dribbles_comp_per90', label: 'Dribbles Completed', group: 'poss' },
        { key: 'chances_created_per90', label: 'Chances Created', group: 'att' },
        { key: 'pass_accuracy', label: 'Pass Accuracy', group: 'poss' },
      ],
      CDM: [
        { key: 'tackles_won_per90', label: 'Tackles Won', group: 'def' },
        { key: 'interceptions_per90', label: 'Interceptions', group: 'def' },
        { key: 'pressures_per90', label: 'Pressures', group: 'def' },
        { key: 'recoveries_per90', label: 'Recoveries', group: 'def' },
        { key: 'pass_accuracy', label: 'Pass Accuracy', group: 'poss' },
        { key: 'progressive_passes', label: 'Progressive Passes', group: 'poss' },
        { key: 'xT', label: 'xThreat', group: 'poss' },
      ],
      CM: [
        { key: 'progressive_passes', label: 'Progressive Passes', group: 'poss' },
        { key: 'key_passes', label: 'Key Passes', group: 'poss' },
        { key: 'chances_created_per90', label: 'Chances Created', group: 'att' },
        { key: 'xa_per90', label: 'xA', group: 'att' },
        { key: 'dribbles_comp_per90', label: 'Dribbles Completed', group: 'poss' },
        { key: 'tackles_won_per90', label: 'Tackles Won', group: 'def' },
        { key: 'pass_accuracy', label: 'Pass Accuracy', group: 'poss' },
      ],
      AM: [
        { key: 'xa_per90', label: 'xA', group: 'att' },
        { key: 'chances_created_per90', label: 'Chances Created', group: 'att' },
        { key: 'key_passes', label: 'Key Passes', group: 'att' },
        { key: 'sca_per90', label: 'SCA', group: 'att' },
        { key: 'gca_per90', label: 'GCA', group: 'att' },
        { key: 'progressive_carries', label: 'Progressive Carries', group: 'poss' },
        { key: 'dribbles_comp_per90', label: 'Dribbles Completed', group: 'poss' },
      ],
      W: [
        { key: 'goals_per90', label: 'Goals', group: 'att' },
        { key: 'xg_per90', label: 'xG', group: 'att' },
        { key: 'assists_per90', label: 'Assists', group: 'att' },
        { key: 'dribbles_comp_per90', label: 'Dribbles Completed', group: 'poss' },
        { key: 'chances_created_per90', label: 'Chances Created', group: 'poss' },
        { key: 'sca_per90', label: 'SCA', group: 'att' },
        { key: 'progressive_carries', label: 'Progressive Carries', group: 'poss' },
      ],
      FWD: [
        { key: 'goals_per90', label: 'Goals', group: 'att' },
        { key: 'xg_per90', label: 'xG', group: 'att' },
        { key: 'npxg', label: 'npxG', group: 'att' },
        { key: 'shots_on_target_per90', label: 'Shots on Target', group: 'att' },
        { key: 'assists_per90', label: 'Assists', group: 'att' },
        { key: 'big_chances_created_per90', label: 'Big Chances Created', group: 'att' },
        { key: 'aerial_duels_won', label: 'Aerial Duels Won', group: 'def' },
      ],
    };
    const map = {
      GK: 'GK', CB: 'CB', LB: 'FB', RB: 'FB', CDM: 'CDM', CM: 'CM',
      CAM: 'AM', LM: 'AM', RM: 'AM', LW: 'W', RW: 'W', CF: 'FWD', ST: 'FWD',
    };
    return T[map[position]] || null;
  },

  _buildPercentileData(p, allPlayers, debug) {
    if (!allPlayers) {
      if (debug) console.warn('[Pizza] bail: allPlayers is missing — app.js is not passing this._data.players through.');
      return null;
    }
    const template = this._percentileTemplate(p.position);
    if (!template) {
      if (debug) console.warn('[Pizza] bail: no template for position', JSON.stringify(p.position));
      return null;
    }

    const allInPos = Object.values(allPlayers).filter(x => x.position === p.position);
    if (debug) console.log('[Pizza] players at position', p.position, ':', allInPos.length);
    let population = allInPos.filter(x => (x.season?.minutes || 0) >= 450);
    if (debug) console.log('[Pizza] population with >=450 mins:', population.length);
    if (population.length < 5) population = allInPos.filter(x => (x.season?.minutes || 0) >= 1);
    if (debug) console.log('[Pizza] population fallback with >=1 min:', population.length);
    if (population.length < 3) {
      if (debug) console.warn('[Pizza] bail: population too small (<3) even with fallback.');
      return null;
    }

    const usedGroups = new Set();
    const params = template.map(m => {
      const vals = population
        .map(x => x.season?.[m.key])
        .filter(v => typeof v === 'number' && !isNaN(v));
      const playerVal = p.season?.[m.key];
      if (debug && vals.length < 3) {
        console.warn(`[Pizza] metric "${m.key}" dropped — only ${vals.length} numeric values in population (need 3+). playerVal=`, playerVal);
      }
      if (typeof playerVal !== 'number' || isNaN(playerVal) || vals.length < 3) return null;

      const below = vals.filter(v => v < playerVal).length;
      const equal = vals.filter(v => v === playerVal).length;
      const pct = Math.round(((below + 0.5 * equal) / vals.length) * 100);

      usedGroups.add(m.group);
      return { name: m.label, value: pct, group: m.group };
    }).filter(Boolean);

    if (debug) console.log('[Pizza] metrics that resolved:', params.length, 'of', template.length, params);

    if (params.length < 4) {
      if (debug) console.warn('[Pizza] bail: fewer than 4 metrics resolved — check season key names above against your actual players.json schema.');
      return null;
    }

    const groups = {};
    usedGroups.forEach(g => { groups[g] = this._percentileGroupMeta[g]; });

    return {
      title: `${p.name.toUpperCase()} — PERCENTILE RANK`,
      subtitle: `vs ${p.position} · min. 450 mins · PLOFA 26/27`,
      params,
      groups,
      size: 340,
    };
  },

  _posColor(pos) {
    const m = { GK:'hsl(43,100%,55%)', CB:'hsl(210,85%,58%)', LB:'hsl(200,70%,52%)', RB:'hsl(200,70%,52%)', CDM:'hsl(145,68%,42%)', CM:'hsl(160,60%,50%)', CAM:'hsl(270,70%,65%)', LM:'hsl(270,70%,65%)', RM:'hsl(270,70%,65%)', LW:'hsl(28,90%,58%)', RW:'hsl(28,90%,58%)', CF:'hsl(0,75%,58%)', ST:'hsl(0,75%,58%)' };
    return m[pos] || 'hsl(220,10%,60%)';
  }
};