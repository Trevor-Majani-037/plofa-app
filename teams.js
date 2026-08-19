/* ══════════════════════════════════════════════════════════════════
   TEAMS PAGE + TEAM DETAIL
   ══════════════════════════════════════════════════════════════════ */

window.TeamsPage = {
  render(container, teams, leagueTable) {
    this._teams = teams;
    this._table = leagueTable;
    container.innerHTML = this._buildHTML();
    this._bindEvents(container);
  },

  _buildHTML() {
    const tableMap = {};
    (this._table || []).forEach(row => { tableMap[row.team] = row; });

    const teamList = Object.values(this._teams).sort((a, b) => {
      const posA = tableMap[a.name]?.pos || 99;
      const posB = tableMap[b.name]?.pos || 99;
      return posA - posB;
    });

    return `
      <div class="page-header">
        <h1 class="page-title">Teams <span class="sub">${teamList.length} clubs</span></h1>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:var(--gap-md);">
        ${teamList.map(team => {
          const row = tableMap[team.name] || {};
          const color = this._tc(team.name);
          const initials = team.name.slice(0, 2).toUpperCase();
          const topScorer = this._topScorer(team);
          const avgRating = this._avgRating(team);

          return `
            <div class="card" data-team="${team.name}" style="cursor:pointer;transition:all var(--tr-fast);padding:var(--gap-lg);display:flex;flex-direction:column;gap:var(--gap-md);">
              <div style="display:flex;align-items:center;gap:var(--gap-md);">
                <div style="width:52px;height:52px;border-radius:var(--r-lg);background:${color}22;color:${color};display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:22px;font-weight:900;flex-shrink:0;">${initials}</div>
                <div>
                  <div style="font-family:var(--font-display);font-size:17px;font-weight:800;">${team.name}</div>
                  <div style="font-size:12px;color:var(--t-muted);">${team.players?.length || 0} players · ${team.matches?.length || 0} matches</div>
                </div>
                ${row.pos ? `<div style="margin-left:auto;"><span class="pos-num ${row.pos === 1 ? 'pos-champion' : row.pos <= 3 ? 'pos-europa' : row.pos > (Object.keys(this._teams).length - 3) ? 'pos-relegation' : 'pos-normal'}">${row.pos}</span></div>` : ''}
              </div>

              <!-- Mini stats row -->
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;">
                ${[
                  [row.points || 0, 'Pts'],
                  [row.gf || 0, 'GF'],
                  [row.ga || 0, 'GA'],
                  [row.gd !== undefined ? (row.gd >= 0 ? '+' + row.gd : row.gd) : '—', 'GD'],
                ].map(([v, l]) => `
                  <div style="background:var(--c-surface-2);border-radius:var(--r-sm);padding:8px 4px;">
                    <div style="font-family:var(--font-mono);font-size:15px;font-weight:700;color:var(--t-primary);">${v}</div>
                    <div style="font-size:10px;color:var(--t-muted);text-transform:uppercase;">${l}</div>
                  </div>`).join('')}
              </div>

              <!-- Form -->
              ${row.form ? `<div style="display:flex;gap:4px;align-items:center;">
                <span style="font-size:11px;color:var(--t-muted);margin-right:4px;">Form:</span>
                ${row.form.map(r => `<span class="form-pill form-${r}">${r}</span>`).join('')}
              </div>` : ''}

              <!-- Top scorer + avg rating -->
              <div style="display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid var(--c-border);">
                <div style="font-size:12px;color:var(--t-secondary);">
                  ${topScorer ? `<span style="color:var(--t-muted);">Top scorer: </span><span style="font-weight:600;">${topScorer}</span>` : ''}
                </div>
                ${avgRating ? `<div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--t-muted);">Avg rating ${RatingBadge.html(avgRating, 'sm')}</div>` : ''}
              </div>
            </div>`;
        }).join('')}
      </div>`;
  },

  _tc(team) {
    const c = { 'Pearls':'hsl(145,68%,42%)','Triumpher':'hsl(210,85%,58%)','Uditon':'hsl(28,90%,58%)','Red Wolves':'hsl(0,75%,58%)','Claw':'hsl(270,70%,65%)','Natrican':'hsl(180,60%,48%)','Lige-8':'hsl(320,70%,58%)','Play City':'hsl(43,100%,55%)','Justice':'hsl(160,65%,45%)','Oxton':'hsl(240,65%,62%)','Club Chovers':'hsl(15,80%,56%)','Hartwell City':'hsl(200,70%,52%)','Thornfield United':'hsl(120,55%,45%)','Trendboys':'hsl(350,70%,58%)','Seafcea':'hsl(60,70%,48%)','Tryox City':'hsl(290,65%,58%)' };
    return c[team] || 'hsl(220,10%,60%)';
  },

  _topScorer(team) {
    const players = team.players || [];
    const sorted = [...players].sort((a, b) => (b.season?.goals || 0) - (a.season?.goals || 0));
    if (!sorted[0] || !sorted[0].season?.goals) return null;
    return `${sorted[0].name} (${sorted[0].season.goals}g)`;
  },

  _avgRating(team) {
    const players = team.players || [];
    const withRating = players.filter(p => p.season?.avg_rating && p.season.matches_played > 0);
    if (!withRating.length) return null;
    const avg = withRating.reduce((sum, p) => sum + p.season.avg_rating, 0) / withRating.length;
    return avg.toFixed(2);
  },

  _bindEvents(container) {
    container.querySelectorAll('[data-team]').forEach(card => {
      card.addEventListener('mouseenter', () => { card.style.transform = 'translateY(-3px)'; card.style.boxShadow = 'var(--shadow-lg)'; });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; card.style.boxShadow = ''; });
      card.addEventListener('click', () => {
        window.App.navigate('team-detail', { team: card.dataset.team });
      });
    });
  }
};

/* ── Team Detail ── */
window.TeamDetailPage = {
  render(container, teamData, leagueRow, players) {
    const t = teamData;
    const r = leagueRow || {};
    const color = this._tc(t.name);
    const initials = t.name.slice(0, 2).toUpperCase();

    // Squad sorted by position order
    const posOrder = { GK:0, CB:1, LB:2, RB:3, CDM:4, CM:5, CAM:6, LM:6, RM:6, LW:7, RW:7, CF:8, ST:9 };
    const squad = (t.players || [])
      .filter(p => p.season && p.season.matches_played > 0)
      .sort((a, b) => (posOrder[a.position] ?? 10) - (posOrder[b.position] ?? 10));

    const totalGoals = squad.reduce((s, p) => s + (p.season.goals || 0), 0);
    const totalAssists = squad.reduce((s, p) => s + (p.season.assists || 0), 0);
    const avgRating = squad.length ? (squad.reduce((s, p) => s + (p.season.avg_rating || 0), 0) / squad.length).toFixed(2) : '—';

    container.innerHTML = `
      <button class="btn-back" id="back-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        All Teams
      </button>

      <!-- Team header -->
      <div style="display:flex;align-items:center;gap:var(--gap-xl);margin-bottom:var(--gap-xl);flex-wrap:wrap;">
        <div style="width:80px;height:80px;border-radius:var(--r-xl);background:${color}22;color:${color};display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:36px;font-weight:900;box-shadow:0 0 32px ${color}40;">${initials}</div>
        <div>
          <h1 style="font-family:var(--font-display);font-size:36px;font-weight:900;color:${color};">${t.name}</h1>
          <div style="color:var(--t-secondary);margin-top:4px;">PLOFA 26/27 · ${squad.length} players</div>
        </div>
        <div style="margin-left:auto;text-align:right;">
          <div style="font-family:var(--font-display);font-size:44px;font-weight:900;color:var(--c-gold);line-height:1;">${r.points ?? '—'}</div>
          <div style="font-size:12px;color:var(--t-muted);text-transform:uppercase;letter-spacing:0.5px;">Points · Pos ${r.pos ?? '—'}</div>
        </div>
      </div>

      <!-- Key stats -->
      <div class="stat-grid section-gap">
        <div class="stat-tile"><div class="stat-tile-val">${r.played || 0}</div><div class="stat-tile-label">Played</div></div>
        <div class="stat-tile highlight"><div class="stat-tile-val">${r.won || 0}</div><div class="stat-tile-label">Won</div></div>
        <div class="stat-tile"><div class="stat-tile-val" style="color:var(--c-orange);">${r.drawn || 0}</div><div class="stat-tile-label">Drawn</div></div>
        <div class="stat-tile"><div class="stat-tile-val" style="color:var(--c-red);">${r.lost || 0}</div><div class="stat-tile-label">Lost</div></div>
        <div class="stat-tile"><div class="stat-tile-val">${r.gf || 0}</div><div class="stat-tile-label">Goals For</div></div>
        <div class="stat-tile"><div class="stat-tile-val">${r.ga || 0}</div><div class="stat-tile-label">Goals Against</div></div>
        <div class="stat-tile"><div class="stat-tile-val">${r.gd !== undefined ? (r.gd >= 0 ? '+' + r.gd : r.gd) : '—'}</div><div class="stat-tile-label">Goal Diff</div></div>
        <div class="stat-tile gold"><div class="stat-tile-val">${r.xgf || '—'}</div><div class="stat-tile-label">xGF</div></div>
        <div class="stat-tile"><div class="stat-tile-val">${r.xga || '—'}</div><div class="stat-tile-label">xGA</div></div>
        <div class="stat-tile"><div class="stat-tile-val">${r.cs || 0}</div><div class="stat-tile-label">Clean Sheets</div></div>
        <div class="stat-tile"><div class="stat-tile-val">${totalGoals}</div><div class="stat-tile-label">Total Goals</div></div>
        <div class="stat-tile"><div class="stat-tile-val">${totalAssists}</div><div class="stat-tile-label">Total Assists</div></div>
      </div>

      <!-- Form -->
      ${r.form && r.form.length ? `
        <div class="card mb-lg" style="padding:var(--gap-md) var(--gap-lg);display:flex;align-items:center;gap:var(--gap-md);">
          <span style="font-size:13px;font-weight:600;color:var(--t-secondary);">Recent Form</span>
          <div class="form-pills">
            ${r.form.map(f => `<span class="form-pill form-${f}">${f}</span>`).join('')}
          </div>
          <span style="margin-left:auto;font-size:12px;color:var(--t-muted);">Avg Rating ${RatingBadge.html(avgRating, 'sm')}</span>
        </div>` : ''}

      <!-- Grid: Squad + Matches -->
      <div style="display:grid;grid-template-columns:1fr 400px;gap:var(--gap-lg);align-items:start;">
        <!-- Squad table -->
        <div class="card section-gap">
          <div class="card-header"><span class="card-title">Squad (by appearances)</span></div>
          <div class="player-table-wrap">
            <table class="player-table">
              <thead><tr>
                <th style="text-align:left;">Player</th>
                <th>Pos</th>
                <th>👕</th>
                <th>⌚</th>
                <th>⚽</th>
                <th>A</th>
                <th>xG</th>
                <th>Rating</th>
              </tr></thead>
              <tbody>
                ${squad.sort((a,b)=>(b.season.matches_played||0)-(a.season.matches_played||0)).map(p => {
                  const pc = this._posColor(p.position);
                  const inits = p.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
                  return `<tr data-player="${p.name}" style="cursor:pointer;">
                    <td>
                      <div class="player-name-cell">
                        <div class="player-avatar" style="background:${pc}22;color:${pc};width:28px;height:28px;font-size:11px;">${inits}</div>
                        <span style="font-weight:600;font-size:13px;">${p.name}</span>
                        ${p.state?.is_injured ? '<span class="injury-badge" style="font-size:10px;padding:1px 5px;">INJ</span>' : ''}
                      </div>
                    </td>
                    <td><span class="pos-badge pos-${p.position}">${p.position}</span></td>
                    <td class="stat-num">${p.season.matches_played}</td>
                    <td class="stat-num">${p.season.minutes}</td>
                    <td class="stat-num" style="color:var(--c-accent);">${p.season.goals}</td>
                    <td class="stat-num">${p.season.assists}</td>
                    <td class="stat-num">${p.season.xg.toFixed(2)}</td>
                    <td>${RatingBadge.html(p.season.avg_rating, 'sm')}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Match results -->
        <div class="card section-gap">
          <div class="card-header"><span class="card-title">Results</span></div>
          <div style="max-height:600px;overflow-y:auto;">
            ${(t.matches || []).map(m => {
              const isHome = m.home_team === t.name;
              const opp = isHome ? m.away_team : m.home_team;
              const oppColor = this._tc(opp);
              const rCls = m.result === 'W' ? 'result-W' : m.result === 'D' ? 'result-D' : 'result-L';
              const date = m.date ? new Date(m.date).toLocaleDateString('en-GB', { day:'numeric', month:'short' }) : '';
              return `
                <div style="display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid var(--c-border);cursor:pointer;" data-match-id="${m.match_id}">
                  <span style="font-size:11px;color:var(--t-muted);font-family:var(--font-mono);width:28px;">MD${m.matchday}</span>
                  <span class="form-pill form-${m.result}" style="flex-shrink:0;">${m.result}</span>
                  <div style="display:flex;align-items:center;gap:6px;flex:1;">
                    <div class="team-crest" style="width:22px;height:22px;font-size:10px;border-radius:4px;background:${oppColor}22;color:${oppColor};">${opp.slice(0,2).toUpperCase()}</div>
                    <span style="font-size:13px;font-weight:600;">${isHome ? 'vs' : '✈️'} ${opp}</span>
                  </div>
                  <span style="font-family:var(--font-mono);font-weight:700;font-size:13px;">${m.score}</span>
                  <span style="font-size:11px;color:var(--t-muted);">${date}</span>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;

    container.querySelector('#back-btn').addEventListener('click', () => {
      window.App.navigate('teams');
    });
    container.querySelectorAll('tr[data-player]').forEach(tr => {
      tr.addEventListener('click', () => window.App.navigate('player-detail', { player: tr.dataset.player }));
    });
    container.querySelectorAll('[data-match-id]').forEach(el => {
      el.addEventListener('click', () => window.App.navigate('match-detail', { matchId: el.dataset.matchId }));
    });
  },

  _tc(team) {
    const c = { 'Pearls':'hsl(145,68%,42%)','Triumpher':'hsl(210,85%,58%)','Uditon':'hsl(28,90%,58%)','Red Wolves':'hsl(0,75%,58%)','Claw':'hsl(270,70%,65%)','Natrican':'hsl(180,60%,48%)','Lige-8':'hsl(320,70%,58%)','Play City':'hsl(43,100%,55%)','Justice':'hsl(160,65%,45%)','Oxton':'hsl(240,65%,62%)','Club Chovers':'hsl(15,80%,56%)','Hartwell City':'hsl(200,70%,52%)','Thornfield United':'hsl(120,55%,45%)','Trendboys':'hsl(350,70%,58%)','Seafcea':'hsl(60,70%,48%)','Tryox City':'hsl(290,65%,58%)' };
    return c[team] || 'hsl(220,10%,60%)';
  },
  _posColor(pos) {
    const m = { GK:'hsl(43,100%,55%)', CB:'hsl(210,85%,58%)', LB:'hsl(200,70%,52%)', RB:'hsl(200,70%,52%)', CDM:'hsl(145,68%,42%)', CM:'hsl(160,60%,50%)', CAM:'hsl(270,70%,65%)', LM:'hsl(270,70%,65%)', RM:'hsl(270,70%,65%)', LW:'hsl(28,90%,58%)', RW:'hsl(28,90%,58%)', CF:'hsl(0,75%,58%)', ST:'hsl(0,75%,58%)' };
    return m[pos] || 'hsl(220,10%,60%)';
  }
};
