/* ══════════════════════════════════════════════════════════════════
   PLOFA STATS HUB — Event Map Renderer (components/pitch.js)
   ══════════════════════════════════════════════════════════════════
   Canvas-based player event maps drawn over data/pitch_bg.png.
   Coordinates: x ∈ [0,105] attacking RIGHT, y ∈ [0,68] top→bottom
   (the exact frame build_player_analytics.py exports and
   build_pitch_bg.py renders).

   Usage:
     const em = new EventMap(containerEl, { bgUrl: 'data/pitch_bg.png' });
     em.setData(playerAnalytics);
     em.setTab('PASS'); em.setFilter('accurate');
     em.legend(); // -> [{label, color, shape} ...]
   ══════════════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  const PW = 105;   // pitch length  (matches build_pitch_bg.py / builder)
  const PH = 68;    // pitch width
  const TAU = Math.PI * 2;

  // Match the dark design system (index.css tokens)
  const COLORS = {
    passComplete: 'hsl(145, 65%, 45%)',
    passIncomplete: 'hsl(0, 72%, 58%)',
    passKey: 'hsl(43, 95%, 55%)',       // gold — key / chances created
    passThrough: 'hsl(270, 70%, 68%)',  // purple — through balls
    passCross: 'hsl(210, 85%, 62%)',    // blue — crosses
    shotGoal: 'hsl(145, 68%, 42%)',
    shotOn: 'hsl(43, 100%, 55%)',
    shotOff: 'hsl(0, 75%, 58%)',
    shotBlocked: 'hsl(208, 20%, 62%)',
    touch: 'hsl(220, 12%, 78%)',
    carry: 'hsl(220, 14%, 82%)',
    dribOk: 'hsl(145, 65%, 45%)',
    dribBad: 'hsl(0, 75%, 58%)',
    defTackle: 'hsl(28, 90%, 55%)',
    defInterception: 'hsl(330, 75%, 60%)',
    defClearance: 'hsl(195, 80%, 58%)',
    defBlock: 'hsl(0, 75%, 58%)',
    defRecovery: 'hsl(145, 68%, 42%)',
    markerStroke: 'rgba(255,255,255,0.85)',
  };

  // Tab / sub-filter registry. Page shells (player_detail.js) consume this
  // to render the Sofascore-style nav row + chip row.
  const TABS = [
    { id: 'SHOT', label: 'SHOT' },
    { id: 'GOAL', label: 'GOAL' },
    { id: 'PASS', label: 'PASS' },
    { id: 'TOUCH', label: 'TOUCH' },
    { id: 'DRIB', label: 'DRIB' },
    { id: 'DEF', label: 'DEF' },
    { id: 'HEAT', label: 'HEAT' },
  ];

  const FILTERS = {
    SHOT: [
      ['all', 'All shots'], ['goal', 'Goals'], ['on_target', 'On target'],
      ['off_target', 'Off target'], ['blocked', 'Blocked'],
    ],
    GOAL: [['all', 'All goals']],
    PASS: [
      ['all', 'All passes'], ['complete', 'Accurate'], ['incomplete', 'Inaccurate'],
      ['key', 'Key passes'], ['through', 'Through balls'], ['cross', 'Crosses'],
    ],
    TOUCH: [['all', 'All touches']],
    DRIB: [
      ['all', 'All'], ['carry', 'Carries'], ['dribbles', 'Dribbles'],
      ['success', 'Successful'], ['fail', 'Unsucc. dribbles'],
    ],
    DEF: [
      ['all', 'All'], ['tackle', 'Tackles'], ['interception', 'Interceptions'],
      ['clearance', 'Clearances'], ['block', 'Blocks'], ['recovery', 'Recoveries'],
    ],
    HEAT: [['all', 'Heat map']],
  };

  function shotClass(outcome) {
    const o = (outcome || '').toLowerCase();
    if (o.includes('goal')) return 'goal';
    if (o.includes('block')) return 'blocked';
    if (o.includes('on') || o.includes('saved')) return 'on_target';
    return 'off_target';
  }

  class EventMap {
    constructor(container, opts = {}) {
      this.container = container;
      this.opts = opts;
      this.tab = opts.tab || 'PASS';
      this.filter = 'all';
      this.data = opts.data || {};
      this.dpr = global.devicePixelRatio || 1;

      this.canvas = document.createElement('canvas');
      this.canvas.className = 'event-map-canvas';
      container.appendChild(this.canvas);
      this.ctx = this.canvas.getContext('2d');

      this._bg = null;
      this._bgReady = new Promise((resolve) => {
        const img = new Image();
        img.onload = () => { this._bg = img; resolve(); this.render(); };
        img.onerror = () => resolve();  // draw without bg
        img.src = opts.bgUrl || 'data/pitch_bg.png';
      });

      if (global.ResizeObserver) {
        this._ro = new ResizeObserver(() => this.render());
        this._ro.observe(container);
      }
    }

    setData(d) { this.data = d || {}; this.render(); }
    setTab(t) { this.tab = t; this.render(); }
    setFilter(f) { this.filter = f; this.render(); }
    destroy() { this._ro && this._ro.disconnect(); this.canvas.remove(); }

    /* coordinate transforms ------------------------------------------------ */
    get halfView() { return this.tab === 'SHOT' || this.tab === 'GOAL'; }
    _px(x) {
      const w = this.canvas.width / this.dpr;
      if (this.halfView) return ((x - PW / 2) / (PW / 2)) * w;
      return (x / PW) * w;
    }
    _py(y) { return (y / PH) * (this.canvas.height / this.dpr); }

    render() {
      if (!this.canvas.isConnected) return;
      const w = this.container.clientWidth;
      if (!w) return;
      const aspect = this.halfView ? (PH / (PW / 2)) : (PH / PW);
      const h = Math.max(180, Math.min(w * aspect, 520));
      this.canvas.width = w * this.dpr;
      this.canvas.height = h * this.dpr;
      this.canvas.style.height = h + 'px';
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this._drawPitch(w, h);

      const draw = {
        SHOT: () => this._drawShots(false),
        GOAL: () => this._drawShots(true),
        PASS: () => this._drawPasses(),
        TOUCH: () => this._drawTouches(),
        DRIB: () => this._drawDribbles(),
        DEF: () => this._drawDefensive(),
        HEAT: () => this._drawHeat(),
      }[this.tab];
      draw && draw();
    }

    _drawPitch(w, h) {
      const { ctx } = this;
      ctx.fillStyle = '#0a1a12';
      ctx.fillRect(0, 0, w, h);
      if (this._bg) {
        if (this.halfView) {
          const sw = this._bg.width / 2;
          ctx.drawImage(this._bg, sw, 0, sw, this._bg.height, 0, 0, w, h);
        } else {
          ctx.drawImage(this._bg, 0, 0, w, h);
        }
      } else {
        // fallback frame so maps still read without the bg asset
        ctx.strokeStyle = 'rgba(233,240,234,0.5)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(4, 4, w - 8, h - 8);
      }
    }

    /* primitives ----------------------------------------------------------- */
    _dot(x, y, r, fill, alpha = 1) {
      const { ctx } = this;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(this._px(x), this._py(y), r, 0, TAU);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = COLORS.markerStroke;
      ctx.lineWidth = Math.max(1, r * 0.16);
      ctx.stroke();
      ctx.restore();
    }

    _arrow(x1, y1, x2, y2, color, width = 1.8, alpha = 0.92) {
      const { ctx } = this;
      const ax = this._px(x1), ay = this._py(y1);
      const bx = this._px(x2), by = this._py(y2);
      const dx = bx - ax, dy = by - ay;
      const len = Math.hypot(dx, dy);
      if (len < 2) return;
      const head = Math.min(6, len * 0.32);
      const ex = bx - (dx / len) * head * 0.8;
      const ey = by - (dy / len) * head * 0.8;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      const ang = Math.atan2(dy, dx);
      ctx.translate(bx, by);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-head, head * 0.55);
      ctx.lineTo(-head, -head * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /* filters -------------------------------------------------------------- */
    _passesFiltered() {
      const all = this.data.passes || [];
      switch (this.filter) {
        case 'complete': return all.filter(p => p.complete);
        case 'incomplete': return all.filter(p => !p.complete);
        case 'key': return all.filter(p => p.kind === 'key');
        case 'through': return all.filter(p => p.kind === 'through');
        case 'cross': return all.filter(p => p.kind === 'cross');
        default: return all;
      }
    }

    _passColor(p) {
      if (this.filter !== 'all') return p.complete ? COLORS.passComplete : COLORS.passIncomplete;
      if (p.kind === 'key') return COLORS.passKey;
      if (p.kind === 'through') return COLORS.passThrough;
      if (p.kind === 'cross') return COLORS.passCross;
      return p.complete ? COLORS.passComplete : COLORS.passIncomplete;
    }

    /* layers --------------------------------------------------------------- */
    _drawPasses() {
      const list = this._passesFiltered();
      const dense = list.length > 220;
      const width = dense ? 1.1 : 1.8;
      const alpha = dense ? 0.55 : 0.9;
      for (const p of list) {
        if (p.ex == null || p.sy == null) continue;
        this._arrow(p.sx, p.sy, p.ex, p.ey, this._passColor(p), width, alpha);
      }
    }

    _drawShots(goalsOnly) {
      let list = this.data.shots || [];
      if (goalsOnly) list = list.filter(s => shotClass(s.outcome) === 'goal');
      else if (this.filter !== 'all') {
        list = list.filter(s => shotClass(s.outcome) === this.filter);
      }
      const colorOf = {
        goal: COLORS.shotGoal, on_target: COLORS.shotOn,
        off_target: COLORS.shotOff, blocked: COLORS.shotBlocked,
      };
      for (const s of list) {
        if (this.halfView && s.x < PW / 2) continue;
        const cls = shotClass(s.outcome);
        const xg = Math.max(0.01, Math.min(1.2, s.xg || 0.1));
        const r = 3 + xg * 13;
        this._dot(s.x, s.y, r, colorOf[cls], 0.9);
        if (cls === 'goal') {
          this.ctx.save();
          this.ctx.globalAlpha = 0.55;
          this.ctx.strokeStyle = colorOf.goal;
          this.ctx.lineWidth = 1.6;
          this.ctx.beginPath();
          this.ctx.arc(this._px(s.x), this._py(s.y), r * 1.7, 0, TAU);
          this.ctx.stroke();
          this.ctx.restore();
        }
      }
    }

    _drawTouches() {
      const list = this.data.touches || [];
      const { ctx } = this;
      ctx.save();
      for (const t of list) {
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(this._px(t.x), this._py(t.y), 2.6, 0, TAU);
        ctx.fillStyle = COLORS.touch;
        ctx.fill();
      }
      ctx.restore();
    }

    _drawDribbles() {
      const carries = (this.data.carries || []).filter(() =>
        this.filter === 'all' || this.filter === 'carry');
      const drib = (this.data.dribbles || []).filter(d =>
        this.filter === 'all' || this.filter === 'dribbles' ||
        (this.filter === 'success' ? d.complete : this.filter === 'fail' ? !d.complete : false));
      const density = carries.length + drib.length > 200;
      for (const c of carries) {
        if (c.ex == null) continue;
        this._arrow(c.sx, c.sy, c.ex, c.ey, COLORS.carry, density ? 1.1 : 1.6, density ? 0.5 : 0.85);
      }
      for (const d of drib) {
        if (d.complete) {
          // successful dribbles are drawn as short directed marks when an
          // end point exists in feeds; otherwise a dot
          if (d.ex != null) this._arrow(d.x, d.y, d.ex, d.ey, COLORS.dribOk, 1.6, 0.9);
          else this._dot(d.x, d.y, 3.4, COLORS.dribOk, 0.9);
        } else {
          this._dot(d.x, d.y, 3.6, COLORS.dribBad, 0.95);
        }
      }
    }

    _drawDefensive() {
      const list = (this.data.defensive || []).filter(e =>
        this.filter === 'all' || e.kind === this.filter);
      const colorOf = {
        tackle: COLORS.defTackle, interception: COLORS.defInterception,
        clearance: COLORS.defClearance, block: COLORS.defBlock,
        recovery: COLORS.defRecovery,
      };
      for (const e of list) {
        this._dot(e.x, e.y, 4, colorOf[e.kind] || COLORS.defRecovery, 0.92);
      }
    }

    _drawHeat() {
      const pts = (this.data.touches || []).concat(this.data.heat || []);
      if (pts.length < 8) { this._drawTouches(); return; }
      const w = this.canvas.width, h = this.canvas.height;
      const off = document.createElement('canvas');
      off.width = w; off.height = h;
      const octx = off.getContext('2d');
      const radius = Math.max(12, (w / this.dpr) * 0.04 * this.dpr);
      // density-adaptive: keep the peak near (not at) saturation
      const alpha = Math.min(0.18, 6 / pts.length);
      octx.globalCompositeOperation = 'lighter';
      for (const p of pts) {
        const x = this._px(p.x) * this.dpr, y = this._py(p.y) * this.dpr;
        const g = octx.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, `rgba(255,255,255,${alpha})`);
        g.addColorStop(0.4, `rgba(255,255,255,${alpha * 0.5})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        octx.fillStyle = g;
        octx.beginPath();
        octx.arc(x, y, radius, 0, TAU);
        octx.fill();
      }
      const img = octx.getImageData(0, 0, w, h);
      const d = img.data;
      // density lives in the alpha channel (additive 'lighter' blending)
      const hist = new Uint32Array(256);
      let v, vmax = 0;
      for (let i = 3; i < d.length; i += 4) {
        v = d[i];
        if (v > 0) { hist[v]++; if (v > vmax) vmax = v; }
      }
      let acc = 0, total = 0, cutoffQ = 0;
      for (v = 0; v < 256; v++) total += hist[v];
      const target = total * 0.35;   // start color above the 35th percentile
      for (v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= target) { cutoffQ = Math.max(1, v); break; }
      }
      const lut = HEAT_LUT;
      for (let i = 0; i < d.length; i += 4) {
        v = d[i + 3];
        if (v > cutoffQ) {
          const t = Math.pow((v - cutoffQ) / (vmax - cutoffQ), 0.8);
          const c = lut[Math.floor(t * 255)];
          d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
          d[i + 3] = Math.floor(120 + t * 135);
        } else d[i + 3] = 0;
      }
      octx.putImageData(img, 0, 0);
      this.ctx.drawImage(off, 0, 0, w / this.dpr, h / this.dpr);
    }

    /* legend for the active tab/filter ------------------------------------- */
    legend() {
      switch (this.tab) {
        case 'SHOT':
          return [
            { label: 'Goal', color: COLORS.shotGoal, shape: 'dot' },
            { label: 'On target', color: COLORS.shotOn, shape: 'dot' },
            { label: 'Off target', color: COLORS.shotOff, shape: 'dot' },
            { label: 'Blocked', color: COLORS.shotBlocked, shape: 'dot' },
          ].filter(l => this.filter === 'all' || l.label.toLowerCase().replace(' ', '_') === this.filter);
        case 'GOAL':
          return [{ label: 'Goal', color: COLORS.shotGoal, shape: 'dot' }];
        case 'PASS':
          return this.filter === 'all' ? [
            { label: 'Accurate', color: COLORS.passComplete, shape: 'arrow' },
            { label: 'Inaccurate', color: COLORS.passIncomplete, shape: 'arrow' },
            { label: 'Key', color: COLORS.passKey, shape: 'arrow' },
            { label: 'Through', color: COLORS.passThrough, shape: 'arrow' },
            { label: 'Cross', color: COLORS.passCross, shape: 'arrow' },
          ] : [
            { label: 'Accurate', color: COLORS.passComplete, shape: 'arrow' },
            { label: 'Inaccurate', color: COLORS.passIncomplete, shape: 'arrow' },
          ];
        case 'DRIB':
          return [
            { label: 'Carries', color: COLORS.carry, shape: 'arrow' },
            { label: 'Successful', color: COLORS.dribOk, shape: 'dot' },
            { label: 'Unsuccessful', color: COLORS.dribBad, shape: 'dot' },
          ];
        case 'DEF':
          return [
            { label: 'Tackles', color: COLORS.defTackle, shape: 'dot' },
            { label: 'Interceptions', color: COLORS.defInterception, shape: 'dot' },
            { label: 'Clearances', color: COLORS.defClearance, shape: 'dot' },
            { label: 'Blocks', color: COLORS.defBlock, shape: 'dot' },
            { label: 'Recoveries', color: COLORS.defRecovery, shape: 'dot' },
          ];
        default:
          return [];
      }
    }
  }

  // Heat LUT: transparent→yellow→orange→red (Sofascore palette)
  const HEAT_LUT = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 1;
    const g = c.getContext('2d').createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, 'rgba(255,226,120,0)');
    g.addColorStop(0.2, '#ffe258');
    g.addColorStop(0.55, '#fa9a1e');
    g.addColorStop(0.8, '#e83829');
    g.addColorStop(1, '#b41221');
    const ctx = c.getContext('2d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 1);
    const px = ctx.getImageData(0, 0, 256, 1).data;
    const lut = [];
    for (let i = 0; i < 256; i++) lut.push([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
    return lut;
  })();

  global.EventMap = EventMap;
  global.EventMapRegistry = { TABS, FILTERS, COLORS, shotClass };
})(window);
