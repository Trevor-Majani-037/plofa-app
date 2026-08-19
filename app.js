/* ══════════════════════════════════════════════════════════════════
   PLOFA STATS HUB — App Router & Data Manager
   ══════════════════════════════════════════════════════════════════ */

// ── Path config ──────────────────────────────────────────────────
// Points to your PLOFA source folder for match PNG images
// Update this path if you move the plofa folder
const PLOFA_BASE = 'http://localhost:8080/plofa_assets';

window.App = {
  // ── State ──────────────────────────────────────────────────────
  _data: {
    league: null,
    matchesIndex: null,
    players: null,
    teams: null,
    matchCache: {},
    playerAnalyticsCache: {},
  },
  _currentPage: null,
  _currentParams: {},
  _heroShown: false,

  // ── Boot ───────────────────────────────────────────────────────
  async init() {
    this._setupNav();
    this._setupHamburger();
    this._setupScrollShadow();

    try {
      await this._loadCoreData();
      this._hideLoading();
      this._routeFromHash();
      window.addEventListener('hashchange', () => this._routeFromHash());
    } catch (err) {
      console.error('Failed to load data:', err);
      this._showError(err);
    }
  },

  // ── Data Loading ───────────────────────────────────────────────
  async _loadCoreData() {
    const [league, matchesIndex, players, teams] = await Promise.all([
      this._fetch('data/league_table.json'),
      this._fetch('data/matches_index.json'),
      this._fetch('data/players.json'),
      this._fetch('data/teams.json'),
    ]);
    this._data.league = league;
    this._data.matchesIndex = matchesIndex;
    this._data.players = players;
    this._data.teams = teams;
  },

  async _loadMatch(matchId) {
    if (this._data.matchCache[matchId]) return this._data.matchCache[matchId];
    // Try to find the match file
    const match = await this._fetch(`data/matches/${matchId}.json`).catch(() => null);
    if (match) {
      this._data.matchCache[matchId] = match;
      return match;
    }
    // Fallback: search index
    return this._data.matchesIndex?.find(m => m.id === matchId) || null;
  },

  /** Lazy-load a single player's analytics bundle (shot/pass/touch maps). */
  async _loadPlayerAnalytics(playerName) {
    if (this._data.playerAnalyticsCache[playerName]) {
      return this._data.playerAnalyticsCache[playerName];
    }
    try {
      const data = await this._fetch(`data/player_analytics/${encodeURIComponent(playerName)}.json`);
      this._data.playerAnalyticsCache[playerName] = data;
      return data;
    } catch {
      return null;
    }
  },

  async _fetch(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
    return res.json();
  },

  // ── Routing ────────────────────────────────────────────────────
  _routeFromHash() {
    const hash = window.location.hash.replace('#', '') || 'league';
    const [page, ...paramParts] = hash.split('/');
    const params = {};
    for (let i = 0; i < paramParts.length; i += 2) {
      params[paramParts[i]] = decodeURIComponent(paramParts[i + 1] || '');
    }
    this._showPage(page, params);
  },

  navigate(page, params = {}) {
    let hash = '#' + page;
    Object.entries(params).forEach(([k, v]) => {
      hash += '/' + k + '/' + encodeURIComponent(v);
    });
    window.location.hash = hash;
  },

  async _showPage(page, params) {
    this._currentPage = page;
    this._currentParams = params;

    // Hide hero after first navigation
    if (!this._heroShown) {
      this._heroShown = true;
    } else {
      const hero = document.getElementById('hero-banner');
      if (hero) hero.classList.add('hidden');
    }

    // Update nav active state
    document.querySelectorAll('.nav-link').forEach(link => {
      const linkPage = link.dataset.page;
      const isActive = page === linkPage || page.startsWith(linkPage + '-');
      link.classList.toggle('active', isActive);
    });

    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

    // Route to correct renderer
    switch (page) {
      case 'league':
        await this._renderLeague();
        break;
      case 'matches':
        await this._renderMatches();
        break;
      case 'match-detail':
        await this._renderMatchDetail(params.matchId);
        break;
      case 'players':
        await this._renderPlayers();
        break;
      case 'player-detail':
        await this._renderPlayerDetail(params.player);
        break;
      case 'teams':
        await this._renderTeams();
        break;
      case 'team-detail':
        await this._renderTeamDetail(params.team);
        break;
      case 'compare':
        await this._renderCompare();
        break;
      default:
        await this._renderLeague();
    }

    // Close hamburger menu if open
    const navLinks = document.getElementById('nav-links');
    if (navLinks) navLinks.classList.remove('open');

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  // ── Page Renderers ─────────────────────────────────────────────
  async _renderLeague() {
    const container = document.getElementById('page-league');
    container.classList.add('active');
    if (!this._data.league) return;
    LeaguePage.render(container, this._data.league);
  },

  async _renderMatches() {
    const container = document.getElementById('page-matches');
    container.classList.add('active');
    if (!this._data.matchesIndex) return;
    MatchesPage.render(container, this._data.matchesIndex);
  },

  async _renderMatchDetail(matchId) {
    if (!matchId) { this.navigate('matches'); return; }
    const container = document.getElementById('page-match-detail');
    container.classList.add('active');
    container.innerHTML = this._loadingHTML('Loading match...');

    const match = await this._loadMatch(matchId);
    if (!match) {
      container.innerHTML = this._errorHTML('Match not found');
      return;
    }

    // plofa_assets is a junction pointing to plofa_output/
    // asset paths in match JSON look like: "plofa_output/Pearls_vs.../foo.png"
    // so we strip "plofa_output/" and prepend our junction path
    const plofaBase = 'plofa_assets';
    MatchDetailPage.render(container, match, plofaBase);
  },

  async _renderPlayers() {
    const container = document.getElementById('page-players');
    container.classList.add('active');
    if (!this._data.players) return;
    PlayersPage.render(container, this._data.players);
  },

  async _renderPlayerDetail(playerName) {
    if (!playerName) { this.navigate('players'); return; }
    const container = document.getElementById('page-player-detail');
    container.classList.add('active');

    const player = this._data.players?.[playerName];
    if (!player) {
      container.innerHTML = this._errorHTML(`Player "${playerName}" not found`);
      return;
    }
    PlayerDetailPage.render(container, player, this._data.players, playerName,
      (name) => this._loadPlayerAnalytics(name));
  },

  async _renderTeams() {
    const container = document.getElementById('page-teams');
    container.classList.add('active');
    if (!this._data.teams) return;
    TeamsPage.render(container, this._data.teams, this._data.league?.table || []);
  },

  async _renderTeamDetail(teamName) {
    if (!teamName) { this.navigate('teams'); return; }
    const container = document.getElementById('page-team-detail');
    container.classList.add('active');

    const teamData = this._data.teams?.[teamName];
    if (!teamData) {
      container.innerHTML = this._errorHTML(`Team "${teamName}" not found`);
      return;
    }
    const leagueRow = (this._data.league?.table || []).find(r => r.team === teamName);
    TeamDetailPage.render(container, teamData, leagueRow, this._data.players);
  },

  async _renderCompare() {
    const container = document.getElementById('page-compare');
    container.classList.add('active');
    ComparePage.render(container, this._data.players, this._data.teams, this._data.league?.table || []);
  },

  // ── UI Helpers ─────────────────────────────────────────────────
  _setupNav() {
    document.querySelectorAll('.nav-link[data-page]').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        this.navigate(link.dataset.page);
      });
    });
    document.getElementById('brand-link')?.addEventListener('click', e => {
      e.preventDefault();
      this.navigate('league');
    });
  },

  _setupHamburger() {
    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('nav-links');
    hamburger?.addEventListener('click', () => {
      navLinks?.classList.toggle('open');
    });
  },

  _setupScrollShadow() {
    const nav = document.getElementById('topnav');
    window.addEventListener('scroll', () => {
      nav?.classList.toggle('scrolled', window.scrollY > 10);
    }, { passive: true });
  },

  _hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      setTimeout(() => { overlay.style.display = 'none'; }, 500);
    }
  },

  _showError(err) {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.innerHTML = `
        <div style="text-align:center;max-width:560px;padding:40px;max-height:90vh;overflow-y:auto;">
          <div style="font-size:48px;margin-bottom:16px;">⚠️</div>
          <h2 style="font-family:var(--font-display);font-size:24px;font-weight:800;margin-bottom:12px;color:var(--c-red);">Failed to load data</h2>
          <p style="color:var(--t-secondary);margin-bottom:16px;">${err.message}</p>
          <div style="background:var(--c-surface-2);border-radius:var(--r-md);padding:16px;font-size:13px;text-align:left;color:var(--t-muted);font-family:var(--font-mono);">
            <div style="font-weight:700;color:var(--t-primary);margin-bottom:10px;font-size:14px;">
            🛠 After each matchday — rebuild in this order:
            </div>
            <ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;">
              <li>Run the simulation → new files in <span style="color:var(--c-accent);">plofa_output/&lt;match&gt;/</span></li>
              <li>Build core app data → <span style="color:var(--c-accent);">python.exe build_app_data.py</span> (in plofa folder)</li>
              <li>Build player analytics → <span style="color:var(--c-accent);">python.exe build_player_analytics.py</span> (in app root)</li>
              <li>Serve → <span style="color:var(--c-accent);">python -m http.server 8080</span> from the app root, open localhost:8080</li>
            </ol>
            <div style="margin-top:10px;color:var(--t-muted);">Steps 2 &amp; 3 can run in either order. Full commands are in the 🛠 panel (bottom-right) or index.html.</div>
          </div>
        </div>`;
    }
  },

  _loadingHTML(msg = 'Loading...') {
    return `<div style="display:flex;align-items:center;justify-content:center;padding:80px;color:var(--t-muted);">
      <div style="text-align:center;">
        <div style="width:40px;height:40px;border:2px solid transparent;border-top-color:var(--c-accent);border-radius:50%;animation:spin 1s linear infinite;margin:0 auto 16px;"></div>
        <div>${msg}</div>
      </div>
    </div>`;
  },

  _errorHTML(msg) {
    return `<div style="padding:60px;text-align:center;color:var(--t-muted);">
      <div style="font-size:40px;margin-bottom:16px;">🔍</div>
      <div style="font-size:16px;color:var(--t-secondary);">${msg}</div>
    </div>`;
  },

  toast(msg, duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }
};

// ── Boot ──────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
