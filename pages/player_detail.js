/* ══════════════════════════════════════════════════════════════════
   PLOFA STATS HUB — Player Detail Page (pages/player_detail.js)
   ══════════════════════════════════════════════════════════════════
   Sofascore-style season event maps:
   SHOT · GOAL · PASS · TOUCH · DRIB · DEF · HEAT  (tabs)
   with sub-filter chips per tab and a stat panel fed from the player's
   season aggregates (data/player_analytics/<name>.json).
   ══════════════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  const { TABS, FILTERS, shotClass } = window.EventMapRegistry;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmt(v, d = 0) {
    if (v == null || Number.isNaN(Number(v))) return '—';
    return d ? Number(v).toFixed(d) : String(Math.round(Number(v)));
  }

  function pct(num, den) {
    if (!den || num == null) return '—';
    return `${Math.round((num / den) * 100)}%`;
  }

  /* Per-tab stat rows — read the builder's season aggregate keys */
  function statRows(tab, data) {
    const agg = (data && data.agg) || {};
    const rows = [];
    const row = (label, value) => rows.push({ label, value });
    const n = (arr) => (arr || []).length;

    switch (tab) {
      case 'SHOT': {
        const shots = n(data.shots);
        row('Total shots', shots);
        row('Goals', fmt(agg.goals));
        row('On target', fmt(agg.shots_on_target));
        row('Off target', fmt(agg.shots_off_target));
        row('Blocked', fmt((data.shots || []).filter(s => shotClass(s.outcome) === 'blocked').length));
        row('Expected goals (xG)', fmt(agg.xg, 2));
        row('Shot accuracy', pct(agg.shots_on_target, shots));
        row('Conversion', pct(agg.goals, shots));
        break;
      }
      case 'GOAL': {
        row('Goals', fmt(agg.goals));
        row('Expected goals (xG)', fmt(agg.xg, 2));
        row('xG over/under', fmt((agg.goals || 0) - (agg.xg || 0), 2));
        row('Best matchday', bestGoalDay(data));
        break;
      }
      case 'PASS': {
        const att = agg.passes_attempted || 0;
        row('Passes (completed)', `${fmt(att)} (${fmt(agg.passes_completed)})`);
        row('Completion', pct(agg.passes_completed, att));
        row('Key passes', fmt(agg.key_passes));
        row('Chances created', fmt(agg.chances_created));
        row('Through balls completed', fmt(agg.through_balls_comp));
        row('Crosses (accurate)', `${fmt(agg.crosses_att)} (${fmt(agg.crosses_comp)})`);
        row('Expected assists (xA)', fmt(agg.xa, 2));
        break;
      }
      case 'TOUCH': {
        row('Touches', fmt(agg.touches || n(data.touches)));
        break;
      }
      case 'DRIB': {
        row('Carries', fmt(agg.carries || n(data.carries)));
        row('Progressive carries', fmt(agg.progressive_carries));
        row('Dribbles (successful)',
          `${fmt(agg.dribbles_att)} (${fmt(agg.dribbles_comp)})`);
        row('Dribble success', pct(agg.dribbles_comp, agg.dribbles_att));
        break;
      }
      case 'DEF': {
        row('Tackles won', fmt(agg.tackles_won));
        row('Interceptions', fmt(agg.interceptions));
        row('Clearances', fmt(agg.clearances));
        row('Blocks', fmt(agg.blocks));
        row('Recoveries', fmt(agg.recoveries));
        row('Pressures', fmt(agg.pressures));
        break;
      }
      case 'HEAT': {
        row('Touches', fmt(agg.touches || n(data.touches)));
        row('Most active zone', heatZone(data));
        break;
      }
    }
    return rows;
  }

  function bestGoalDay(data) {
    const counts = {};
    for (const g of data.goals || []) {
      if (g.matchday != null) counts[g.matchday] = (counts[g.matchday] || 0) + 1;
    }
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return best ? `MD ${best[0]} (${best[1]}×)` : '—';
  }

  function heatZone(data) {
    const pts = (data.touches || []);
    if (!pts.length) return '—';
    let third = [0, 0, 0];
    for (const p of pts) third[p.x < 35 ? 0 : p.x < 70 ? 1 : 2]++;
    const i = third.indexOf(Math.max(...third));
    return ['Defensive third', 'Middle third', 'Attacking third'][i];
  }

  const state = { tab: 'PASS', filter: 'all' };

  function html_header(player, name, analytics) {
    const agg = (analytics && analytics.agg) || {};
    const pos = analytics?.position || player.position || player.pos || '';
    const team = analytics?.team || player.team || '';
    const rating = player.rating ?? player.season_rating ?? null;
    const badges = [
      ['G', fmt(agg.goals), 'Goals'],
      ['A', fmt(agg.assists), 'Assists'],
      ['xG', fmt(agg.xg, 2), 'Expected goals'],
      ['TCH', fmt(agg.touches), 'Touches'],
      ['DEF', fmt((agg.tackles_won || 0) + (agg.interceptions || 0)), 'Tackles + INT'],
    ];
    return `
      <div class="pd-header card-glass">
        <div class="pd-avatar">${esc(initials(name))}</div>
        <div class="pd-head-info">
          <h1 class="pd-name">${esc(name)}</h1>
          <div class="pd-meta">${esc(team)}${pos ? ' · ' + esc(pos) : ''}</div>
          <div class="pd-badges">
            ${badges.map(([icon, v, label]) => `
              <div class="pd-badge"><span class="pd-badge-icon">${icon}</span>
                <span class="pd-badge-value">${v}</span>
                <span class="pd-badge-label">${label}</span></div>`).join('')}
          </div>
        </div>
        ${rating != null ? `<div class="pd-rating"><div class="pd-rating-val">${fmt(rating, 1)}</div><div class="pd-rating-label">Rating</div></div>` : ''}
      </div>`;
  }

  function initials(name) {
    return (name || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }

  function renderLegend(em, legendEl) {
    legendEl.innerHTML = em.legend().map(l =>
      `<span class="emap-legend-item">
         <span class="emap-legend-dot" style="background:${l.color};${l.shape === 'arrow' ? 'height:3px;border-radius:2px;width:16px;' : ''}"></span>
         ${esc(l.label)}</span>`).join('');
  }

  function renderStats(data, tab, statsEl) {
    const rows = statRows(tab, data);
    statsEl.innerHTML = rows.length ? rows.map(r =>
      `<div class="emap-stat"><span class="emap-stat-label">${esc(r.label)}</span>
       <span class="emap-stat-value">${esc(r.value)}</span></div>`).join('')
      : `<div class="emap-empty">No season aggregates available.</div>`;
  }

  function renderEmptyState(container, message) {
    container.innerHTML = `
      <div class="emap-empty card-glass" style="margin-top:16px;">
        <div style="font-size:32px;">📊</div>
        <p>${esc(message)}</p>
      </div>`;
  }

  window.PlayerDetailPage = {
    async render(container, player, players, playerName, analyticsLoader) {
      const name = playerName || player?.name || 'Unknown player';

      container.innerHTML = `
        <div class="player-detail-page">
          <div id="pd-header-slot"></div>
          <section class="emap card-glass" id="emap-card">
            <div class="emap-head">
              <h2>Season event maps</h2>
              <span class="emap-sub">All matches · attacking right</span>
            </div>
            <div class="tabs emap-tabs" id="emap-tabs"></div>
            <div class="emap-chips" id="emap-chips"></div>
            <div class="emap-canvas-wrap" id="emap-canvas-wrap"></div>
            <div class="emap-legend" id="emap-legend"></div>
            <div class="emap-stats" id="emap-stats"></div>
          </section>
        </div>`;

      // analytics feed (lazy) — header + map both consume it
      const analytics = await analyticsLoader(name);
      document.getElementById('pd-header-slot').innerHTML =
        html_header(player, name, analytics);

      if (!analytics) {
        renderEmptyState(document.getElementById('emap-card'),
          'No analytics bundle for this player yet — run build_player_analytics.py.');
        return;
      }

      const em = new window.EventMap(
        document.getElementById('emap-canvas-wrap'),
        { data: analytics, tab: state.tab }
      );
      const legendEl = document.getElementById('emap-legend');
      const statsEl = document.getElementById('emap-stats');

      const sync = () => {
        em.setTab(state.tab);
        em.setFilter(state.filter);
        renderLegend(em, legendEl);
        renderStats(analytics, state.tab, statsEl);
      };

      // tab row
      document.getElementById('emap-tabs').innerHTML = TABS.map(t =>
        `<button class="tab-btn emap-tab ${t.id === state.tab ? 'active' : ''}"
           data-tab="${t.id}">${t.label}</button>`).join('');

      // chip row (re-rendered on tab change)
      const chipsEl = document.getElementById('emap-chips');
      const renderChips = () => {
        chipsEl.innerHTML = (FILTERS[state.tab] || [['all', 'All']]).map(([k, label]) =>
          `<button class="emap-chip ${k === state.filter ? 'active' : ''}"
             data-filter="${k}">${esc(label)}</button>`).join('');
      };

      document.getElementById('emap-tabs').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-tab]');
        if (!btn) return;
        state.tab = btn.dataset.tab;
        state.filter = 'all';
        document.querySelectorAll('#emap-tabs .emap-tab').forEach(b =>
          b.classList.toggle('active', b === btn));
        renderChips();
        sync();
      });
      chipsEl.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-filter]');
        if (!chip) return;
        state.filter = chip.dataset.filter;
        chipsEl.querySelectorAll('.emap-chip').forEach(c =>
          c.classList.toggle('active', c === chip));
        sync();
      });

      renderChips();
      sync();
    },
  };
})(window);
