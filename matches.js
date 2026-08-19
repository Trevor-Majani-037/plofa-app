/* ══════════════════════════════════════════════════════════════════
   MATCHES PAGE + MATCH DETAIL
   ══════════════════════════════════════════════════════════════════ */

window.MatchesPage = {
  _matches: [],
  _filtered: [],
  _filter: '',
  _teamFilter: '',

  render(container, matches) {
    this._matches = matches;
    this._filtered = matches;
    container.innerHTML = this._buildListHTML();
    this._bindEvents(container);
  },

  _buildListHTML() {
    const matchdays = [...new Set(this._filtered.map(m => m.matchday))].sort((a, b) => a - b);
    return `
      <div class="page-header">
        <h1 class="page-title">Matches <span class="sub">${this._filtered.length} played</span></h1>
      </div>
      <div class="matches-filter">
        <div class="search-box" style="flex:1; max-width:300px;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input class="search-input" id="match-search" placeholder="Search team..." value="${this._filter}" />
        </div>
        <select class="select-input" id="md-filter">
          <option value="">All Matchdays</option>
          ${[...new Set(this._matches.map(m => m.matchday))].sort((a,b)=>a-b).map(md => `<option value="${md}" ${this._teamFilter == md ? 'selected' : ''}>Matchday ${md}</option>`).join('')}
        </select>
      </div>
      <div class="matches-grid" id="matches-grid">
        ${matchdays.map(md => {
          const dayMatches = this._filtered.filter(m => m.matchday === md);
          return `
            <div class="mb-md">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
                <div class="matchday-badge" style="font-size:12px;padding:4px 12px;">Matchday ${md}</div>
                <div style="flex:1;height:1px;background:var(--c-border);"></div>
              </div>
              ${dayMatches.map(m => this._matchCardHTML(m)).join('')}
            </div>`;
        }).join('')}
      </div>`;
  },

  _matchCardHTML(m) {
    const homeColor = this._teamColor(m.home_team);
    const awayColor = this._teamColor(m.away_team);
    const homeInitials = m.home_team.slice(0, 2).toUpperCase();
    const awayInitials = m.away_team.slice(0, 2).toUpperCase();
    const date = m.date ? new Date(m.date).toLocaleDateString('en-GB', { day:'numeric', month:'short' }) : '';

    const resultColor = (res) => res === 'W' ? 'var(--c-accent)' : res === 'L' ? 'var(--c-red)' : 'var(--c-blue)';

    return `
      <div class="match-card${m.is_derby ? ' derby' : ''}" data-match-id="${m.id}">
        <div class="match-team home">
          <div class="team-crest" style="background:${homeColor}22; color:${homeColor};">${homeInitials}</div>
          <span style="font-weight:700; font-size:15px; color:${resultColor(m.home_result)}">${m.home_team}</span>
        </div>
        <div class="match-center">
          <div class="match-score">${m.score}</div>
          <div class="match-xg-row">
            <span style="color:${resultColor(m.home_result)}">${m.home_xg}</span>
            <span>xG</span>
            <span style="color:${resultColor(m.away_result)}">${m.away_xg}</span>
          </div>
          <div class="match-meta" style="margin-top:4px;">
            ${m.is_derby ? '<span class="derby-badge">Derby</span>' : ''}
            <span class="match-date">${date}</span>
          </div>
        </div>
        <div class="match-team away">
          <div class="team-crest" style="background:${awayColor}22; color:${awayColor};">${awayInitials}</div>
          <span style="font-weight:700; font-size:15px; color:${resultColor(m.away_result)}">${m.away_team}</span>
        </div>
      </div>`;
  },

  _teamColor(team) {
    const colors = { 'Pearls':'hsl(145,68%,42%)','Triumpher':'hsl(210,85%,58%)','Uditon':'hsl(28,90%,58%)', 'Red Wolves':'hsl(0,75%,58%)','Claw':'hsl(270,70%,65%)','Natrican':'hsl(180,60%,48%)','Lige-8':'hsl(320,70%,58%)','Play City':'hsl(43,100%,55%)','Justice':'hsl(160,65%,45%)','Oxton':'hsl(240,65%,62%)','Club Chovers':'hsl(15,80%,56%)','Hartwell City':'hsl(200,70%,52%)','Thornfield United':'hsl(120,55%,45%)','Trendboys':'hsl(350,70%,58%)','Seafcea':'hsl(60,70%,48%)','Tryox City':'hsl(290,65%,58%)' };
    return colors[team] || 'hsl(220,10%,60%)';
  },

  _bindEvents(container) {
    container.querySelector('#match-search')?.addEventListener('input', e => {
      this._filter = e.target.value.toLowerCase();
      this._applyFilter(container);
    });
    container.querySelector('#md-filter')?.addEventListener('change', e => {
      this._teamFilter = e.target.value;
      this._applyFilter(container);
    });
    container.querySelectorAll('.match-card[data-match-id]').forEach(card => {
      card.addEventListener('click', () => {
        window.App.navigate('match-detail', { matchId: card.dataset.matchId });
      });
    });
  },

  _applyFilter(container) {
    this._filtered = this._matches.filter(m => {
      const textMatch = !this._filter ||
        m.home_team.toLowerCase().includes(this._filter) ||
        m.away_team.toLowerCase().includes(this._filter);
      const mdMatch = !this._teamFilter || String(m.matchday) === String(this._teamFilter);
      return textMatch && mdMatch;
    });
    const grid = container.querySelector('#matches-grid');
    if (grid) {
      // Re-render list
      const matchdays = [...new Set(this._filtered.map(m => m.matchday))].sort((a, b) => a - b);
      grid.innerHTML = matchdays.map(md => {
        const dayMatches = this._filtered.filter(m => m.matchday === md);
        return `<div class="mb-md">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
            <div class="matchday-badge" style="font-size:12px;padding:4px 12px;">Matchday ${md}</div>
            <div style="flex:1;height:1px;background:var(--c-border);"></div>
          </div>
          ${dayMatches.map(m => this._matchCardHTML(m)).join('')}
        </div>`;
      }).join('');
      grid.querySelectorAll('.match-card[data-match-id]').forEach(card => {
        card.addEventListener('click', () => {
          window.App.navigate('match-detail', { matchId: card.dataset.matchId });
        });
      });
    }
  }
};

/* ── Match Detail ── */
window.MatchDetailPage = {
  render(container, match, plofa_base) {
    const m = match;
    const hc = this._tc(m.home_team), ac = this._tc(m.away_team);
    const date = m.date ? new Date(m.date).toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' }) : '';

    const goalsHTML = this._goalsHTML(m);
    const statsHTML = this._statsHTML(m);
    const homePlayersHTML = this._playersTableHTML(m.home_players, m.home_team, hc);
    const awayPlayersHTML = this._playersTableHTML(m.away_players, m.away_team, ac);
    const assetsHTML = this._assetsHTML(m, plofa_base);

    container.innerHTML = `
      <button class="btn-back" id="back-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        All Matches
      </button>

      <!-- Header -->
      <div class="match-detail-header section-gap">
        <div class="detail-meta mb-md">
          <span class="detail-meta-item">
            <span class="matchday-badge">Matchday ${m.matchday}</span>
          </span>
          ${m.is_derby ? '<span class="derby-badge">Derby</span>' : ''}
          <span class="detail-meta-item" style="font-size:13px;color:var(--t-muted)">${date}</span>
          <span class="detail-meta-item" style="font-size:13px;color:var(--t-muted)">${m.venue || ''}</span>
        </div>
        <div class="detail-teams">
          <div class="detail-team-name home" style="color:${hc}">${m.home_team}</div>
          <div class="detail-score-block">
            <div class="detail-score">${m.score}</div>
            <div class="detail-xg">xG: ${m.home_xg} — ${m.away_xg}</div>
            <div style="margin-top:8px;font-size:12px;color:var(--t-muted);">Poss: ${m.home_possession}% — ${m.away_possession}%</div>
          </div>
          <div class="detail-team-name away" style="color:${ac}">${m.away_team}</div>
        </div>
        <!-- Goals timeline -->
        <div class="goals-timeline" style="margin-top:24px;">
          ${goalsHTML}
        </div>
      </div>

      <!-- Team Stats Comparison -->
      <div class="grid-2 section-gap" style="align-items:start;">
        <div class="card">
          <div class="card-header"><span class="card-title">Team Statistics</span></div>
          <div class="card-body">
            ${statsHTML}
          </div>
        </div>

        <!-- Match assets -->
        ${assetsHTML ? `
        <div class="card">
          <div class="card-header"><span class="card-title">Match Visuals</span></div>
          <div class="card-body" style="padding:var(--gap-sm);">
            ${assetsHTML}
          </div>
        </div>` : '<div></div>'}
      </div>

      <!-- Lineups & Ratings -->
      <div class="section-gap">
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;">
          <h2 style="font-family:var(--font-display);font-size:20px;font-weight:800;">Player Ratings</h2>
        </div>
        <div class="grid-2" style="align-items:start;">
          <div class="card">
            <div class="card-header">
              <span class="card-title" style="color:${hc}">${m.home_team}</span>
            </div>
            ${homePlayersHTML}
          </div>
          <div class="card">
            <div class="card-header">
              <span class="card-title" style="color:${ac}">${m.away_team}</span>
            </div>
            ${awayPlayersHTML}
          </div>
        </div>
      </div>

      <!-- Full Player Stats Table -->
      <div class="section-gap">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
          <h2 style="font-family:var(--font-display);font-size:20px;font-weight:800;">Full Match Stats</h2>
          <div class="toggle-group">
            <button class="toggle-btn active" data-tab-match="summary" id="tab-summary">Summary</button>
            <button class="toggle-btn" data-tab-match="passing" id="tab-passing">Passing</button>
            <button class="toggle-btn" data-tab-match="defending" id="tab-defending">Defending</button>
            <button class="toggle-btn" data-tab-match="physical" id="tab-physical">Physical</button>
          </div>
        </div>
        <div class="card">
          <div id="match-stats-table" class="player-table-wrap">
            ${this._fullStatsTable([...m.home_players, ...m.away_players], 'summary', m.home_team, m.away_team, hc, ac)}
          </div>
        </div>
      </div>
    `;

    // Back button
    container.querySelector('#back-btn').addEventListener('click', () => {
      window.App.navigate('matches');
    });

    // Tab switching
    container.querySelectorAll('[data-tab-match]').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('[data-tab-match]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tableEl = container.querySelector('#match-stats-table');
        if (tableEl) {
          tableEl.innerHTML = this._fullStatsTable(
            [...m.home_players, ...m.away_players],
            btn.dataset.tabMatch, m.home_team, m.away_team, hc, ac
          );
          tableEl.querySelectorAll('tr[data-player]').forEach(tr => {
            tr.addEventListener('click', () => {
              window.App.navigate('player-detail', { player: tr.dataset.player });
            });
          });
        }
      });
    });

    // Player clicks
    container.querySelectorAll('tr[data-player]').forEach(tr => {
      tr.addEventListener('click', () => {
        window.App.navigate('player-detail', { player: tr.dataset.player });
      });
    });
  },

  _tc(team) {
    const colors = { 'Pearls':'hsl(145,68%,42%)','Triumpher':'hsl(210,85%,58%)','Uditon':'hsl(28,90%,58%)', 'Red Wolves':'hsl(0,75%,58%)','Claw':'hsl(270,70%,65%)','Natrican':'hsl(180,60%,48%)','Lige-8':'hsl(320,70%,58%)','Play City':'hsl(43,100%,55%)','Justice':'hsl(160,65%,45%)','Oxton':'hsl(240,65%,62%)','Club Chovers':'hsl(15,80%,56%)','Hartwell City':'hsl(200,70%,52%)','Thornfield United':'hsl(120,55%,45%)','Trendboys':'hsl(350,70%,58%)','Seafcea':'hsl(60,70%,48%)','Tryox City':'hsl(290,65%,58%)' };
    return colors[team] || 'hsl(220,10%,60%)';
  },

  _goalsHTML(m) {
    if (!m.goals || m.goals.length === 0) return '<p style="color:var(--t-muted);text-align:center;font-size:14px;">No goals recorded</p>';
    return m.goals.map(g => {
      const isHome = g.team === m.home_team;
      return `
        <div class="goal-event ${isHome ? 'home' : 'away'}">
          <span class="goal-minute">${g.minute}'</span>
          <span class="goal-icon">⚽</span>
          <div class="goal-info">
            <div class="goal-scorer">${g.scorer}</div>
            ${g.assist ? `<div class="goal-assist">Assist: ${g.assist}</div>` : ''}
          </div>
          <span class="goal-xg">xG ${g.xg}</span>
        </div>`;
    }).join('');
  },

  _statsHTML(m) {
    const hs = m.home_stats || {}, as = m.away_stats || {};
    const rows = [
      ['Shots on Target', hs.shots_on_target || 0, as.shots_on_target || 0, 'num'],
      ['Total Shots', (hs.shots_on_target || 0) + (hs.shots_off_target || 0), (as.shots_on_target || 0) + (as.shots_off_target || 0), 'num'],
      ['xG', m.home_xg, m.away_xg, 'dec'],
      ['Key Passes', hs.key_passes || 0, as.key_passes || 0, 'num'],
      ['Passes', hs.passes_attempted || 0, as.passes_attempted || 0, 'num'],
      ['Pass Accuracy', m.home_stats ? (hs.passes_completed / (hs.passes_attempted || 1) * 100) : 0, m.away_stats ? (as.passes_completed / (as.passes_attempted || 1) * 100) : 0, 'pct'],
      ['Tackles Won', hs.tackles_won || 0, as.tackles_won || 0, 'num'],
      ['Interceptions', hs.interceptions || 0, as.interceptions || 0, 'num'],
      ['Clearances', hs.clearances || 0, as.clearances || 0, 'num'],
      ['Fouls', hs.fouls_committed || 0, as.fouls_committed || 0, 'num'],
      ['Yellow Cards', hs.yellow_cards || 0, as.yellow_cards || 0, 'num'],
    ];

    // Team name headers
    const hc = this._tc(m.home_team), ac = this._tc(m.away_team);
    return `
      <div style="display:flex;justify-content:space-between;margin-bottom:16px;">
        <span style="font-weight:700;color:${hc}">${m.home_team}</span>
        <span style="font-weight:700;color:${ac}">${m.away_team}</span>
      </div>
      <div class="team-stat-bars">
        ${rows.map(([label, hv, av, fmt]) => StatBar.html(hv, av, label, fmt)).join('')}
      </div>`;
  },

  _playersTableHTML(players, team, teamColor) {
    if (!players || players.length === 0) return '<p style="padding:16px;color:var(--t-muted);">No player data</p>';
    const starters = players.filter(p => p.is_starter);
    const subs = players.filter(p => !p.is_starter && p.minutes_played > 0);

    const playerRow = (p) => `
      <tr data-player="${p.name}" style="cursor:pointer;">
        <td>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="pos-badge pos-${p.position}">${p.position}</span>
            <span style="font-weight:600;">${p.name}</span>
            ${p.is_mvp ? ' <span style="color:var(--c-gold);font-size:14px;" title="Player of the Match">★</span>' : ''}
            ${p.goals > 0 ? `<span style="font-size:12px;" title="${p.goals} goal(s)">⚽×${p.goals}</span>` : ''}
            ${p.assists > 0 ? `<span style="font-size:12px;" title="${p.assists} assist(s)">🅐×${p.assists}</span>` : ''}
            ${p.yellow_cards > 0 ? '<span style="background:hsl(43,100%,55%);width:10px;height:14px;border-radius:2px;display:inline-block;"></span>' : ''}
            ${p.red_cards > 0 ? '<span style="background:hsl(0,75%,58%);width:10px;height:14px;border-radius:2px;display:inline-block;"></span>' : ''}
          </div>
        </td>
        <td style="font-size:12px;color:var(--t-muted);">${p.minutes_played}'${p.sub_out ? ` ↑${p.sub_out}'` : ''}</td>
        <td>${RatingBadge.html(p.rating, 'sm')}</td>
      </tr>`;

    return `
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead><tr>
          <th style="text-align:left;padding:8px 12px;font-size:11px;font-weight:600;color:var(--t-muted);border-bottom:1px solid var(--c-border);">Player</th>
          <th style="text-align:right;padding:8px 12px;font-size:11px;font-weight:600;color:var(--t-muted);border-bottom:1px solid var(--c-border);">⌚</th>
          <th style="text-align:right;padding:8px 12px;font-size:11px;font-weight:600;color:var(--t-muted);border-bottom:1px solid var(--c-border);">Rating</th>
        </tr></thead>
        <tbody>
          ${starters.map(playerRow).join('')}
          ${subs.length > 0 ? `<tr><td colspan="3" style="padding:6px 12px;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:var(--t-muted);background:var(--c-bg-2);font-weight:600;">Substitutes</td></tr>` : ''}
          ${subs.map(playerRow).join('')}
        </tbody>
      </table>`;
  },

  _assetsHTML(m, plofa_base) {
    const assets = m.assets || {};
    const items = [];
    // Asset paths stored as "plofa_output/MatchDir/file.png"
    // plofa_base is "plofa_assets" (junction to plofa_output)
    // So: strip "plofa_output/" prefix, then prepend plofa_base
    const assetUrl = (rel) => {
      if (!rel) return null;
      const stripped = rel.replace(/^plofa_output\//, '');
      return `${plofa_base}/${stripped}`;
    };
    if (assets.shot_map) items.push({ src: assetUrl(assets.shot_map), label: 'Shot Map' });
    if (assets.xg_timeline) items.push({ src: assetUrl(assets.xg_timeline), label: 'xG Timeline' });
    if (assets.pass_network) items.push({ src: assetUrl(assets.pass_network), label: 'Pass Network' });
    if (assets.pressure_map) items.push({ src: assetUrl(assets.pressure_map), label: 'Pressure Map' });
    if (items.length === 0) return '';
    return `<div style="display:flex;flex-direction:column;gap:8px;">
      ${items.map(it => `
        <div class="match-image-card">
          <img src="${it.src}" alt="${it.label}" loading="lazy" onerror="this.parentElement.style.display='none'" />
          <div class="match-image-label">${it.label}</div>
        </div>`).join('')}
    </div>`;
  },

  _fullStatsTable(players, tab, homeTeam, awayTeam, hc, ac) {
    const cols = {
      summary: [
        { key: 'goals', label: 'G' }, { key: 'assists', label: 'A' },
        { key: 'xg', label: 'xG' }, { key: 'xa', label: 'xA' },
        { key: 'shots_on_target', label: 'SoT' }, { key: 'key_passes', label: 'KP' },
        { key: 'passes_attempted', label: 'Pass' }, { key: 'pass_accuracy', label: 'Acc%' },
        { key: 'rating', label: 'Rat.' },
      ],
      passing: [
        { key: 'passes_attempted', label: 'Att' }, { key: 'passes_completed', label: 'Comp' },
        { key: 'pass_accuracy', label: 'Acc%' }, { key: 'key_passes', label: 'KP' },
        { key: 'xg', label: 'xA' }, { key: 'dribbles_comp', label: 'Drib' },
        { key: 'interceptions', label: 'Int' },
      ],
      defending: [
        { key: 'tackles_won', label: 'Tkl' }, { key: 'interceptions', label: 'Int' },
        { key: 'clearances', label: 'Clr' },
        { key: 'saves', label: 'Sv' }, { key: 'goals_conceded', label: 'GA' },
      ],
      physical: [
        { key: 'distance_covered', label: 'Dist(km)' },
        { key: 'passes_attempted', label: 'Pass' },
        { key: 'fouls_committed', label: 'Fouls' },
        { key: 'yellow_cards', label: 'YC' },
        { key: 'red_cards', label: 'RC' },
        { key: 'offsides', label: 'Off' },
      ],
    };
    const activeCols = cols[tab] || cols.summary;

    const fmtVal = (p, key) => {
      const v = p[key];
      if (v === null || v === undefined) return '—';
      if (key === 'rating') return RatingBadge.html(v, 'sm');
      if (key === 'pass_accuracy') return typeof v === 'number' ? v.toFixed(1) + '%' : '—';
      if (typeof v === 'number' && !Number.isInteger(v)) return v.toFixed(2);
      return v;
    };

    const rows = players
      .filter(p => p.minutes_played > 0)
      .sort((a, b) => {
        if (a.is_starter !== b.is_starter) return b.is_starter - a.is_starter;
        const teamOrder = [homeTeam, awayTeam];
        return teamOrder.indexOf(a.team) - teamOrder.indexOf(b.team);
      });

    let lastTeam = null;
    const rowsHTML = rows.map(p => {
      let separator = '';
      if (p.team !== lastTeam) {
        separator = `<tr><td colspan="${activeCols.length + 2}" style="padding:6px 12px;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:${p.team === homeTeam ? hc : ac};background:var(--c-bg-2);font-weight:700;">${p.team}</td></tr>`;
        lastTeam = p.team;
      }
      return separator + `
        <tr data-player="${p.name}" style="cursor:pointer;">
          <td>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="pos-badge pos-${p.position}">${p.position}</span>
              ${p.name}
              ${p.is_mvp ? ' <span style="color:var(--c-gold);" title="POTM">★</span>' : ''}
            </div>
          </td>
          <td style="font-size:12px;color:var(--t-muted);font-family:var(--font-mono);">${p.minutes_played}'</td>
          ${activeCols.map(c => `<td style="text-align:right;">${fmtVal(p, c.key)}</td>`).join('')}
        </tr>`;
    }).join('');

    return `
      <table class="player-table">
        <thead><tr>
          <th style="text-align:left;">Player</th>
          <th>⌚</th>
          ${activeCols.map(c => `<th>${c.label}</th>`).join('')}
        </tr></thead>
        <tbody>${rowsHTML}</tbody>
      </table>`;
  }
};
