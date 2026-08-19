/* ── Components: Pitch Visualizer ──────────────────────────────────────
   Loads the authentic mplsoccer-rendered pitch background
   (data/pitch_bg.png, StatsBomb geometry, 105 x 68, attack RIGHT) and
   overlays event markers (shots, goals, passes, touches, ...) on top.
   The PNG is cropped exactly to the pitch boundary, so the overlay maps
   linearly: px = x/105 * W, py = (1 - y/68) * H.
   Goals are rendered as a ⚽ emoji scaled by xG (bigger xG = bigger ball). */

window.Pitch = {
  W: 105,
  H: 68,
  _bg: null,
  _bgReady: false,
  _bgFailed: false,
  _pending: [],

  COLORS: {
    goalGlow: 'rgba(255, 213, 74, 0.55)',
    shot: '#ff5d5d',
    shotOnTarget: '#4ea6ff',
    shotBlocked: '#9aa4b2',
    shotMiss: '#e2e6ec',
    shotWoodwork: '#ffb04d',
    passComplete: '#00B4D8',
    passIncomplete: '#E63946',
    cross: '#B388FF',
    key: '#F5C518',
    through: '#F5C518',
    touch: 'hsla(0, 0%, 100%, 0.85)',
    carryProg: '#FFFFFF',
    carry: 'rgba(255,255,255,0.55)',
    dribbleOk: '#2DC653',
    dribbleFail: '#E63946',
  },

  /**
   * Load (and cache) the mplsoccer pitch background image.
   * Re-renders any canvases that were drawn while it was still loading.
   */
  _ensureBg() {
    if (this._bgReady || this._bgFailed) return;
    if (this._bg) return; // loading in progress
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this._bg = img;
      this._bgReady = true;
      this._pending.splice(0).forEach(fn => fn());
    };
    img.onerror = () => {
      this._bgFailed = true;
      this._pending.splice(0).forEach(fn => fn());
    };
    img.src = 'data/pitch_bg.png';
    this._bg = img;
  },

  _whenBg(fn) {
    this._ensureBg();
    if (this._bgReady || this._bgFailed) return fn();
    this._pending.push(fn);
  },

  /**
   * Render one map onto a canvas element.
   * @param {HTMLCanvasElement} canvas
   * @param {Object} opts { mode, data, size }
   */
  render(canvas, opts = {}) {
    this._whenBg(() => this._render(canvas, opts));
  },

  _render(canvas, opts) {
    const mode = opts.mode || 'shots';
    const size = opts.size || 480;

    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const cssW = size;
    const cssH = size * (this.H / this.W);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // Base: the authentic mplsoccer pitch image fills the frame exactly.
    if (this._bgReady) {
      ctx.drawImage(this._bg, 0, 0, cssW, cssH);
    } else {
      ctx.fillStyle = '#0c1f16';
      ctx.fillRect(0, 0, cssW, cssH);
    }

    // Linear mapping (image is cropped to the pitch boundary).
    const X = (x) => (x / this.W) * cssW;
    const Y = (y) => (1 - y / this.H) * cssH;
    const S = (m) => (m / this.W) * cssW;

    switch (mode) {
      case 'shots':
      case 'goals':
        this._drawGoals(ctx, opts.data.goals, X, Y, S);
        break;
      case 'passes': this._drawPasses(ctx, opts.data.passes, X, Y, S); break;
      case 'touches': this._drawTouches(ctx, opts.data.touches, X, Y, S); break;
      case 'heat': this._drawHeat(ctx, opts.data.touches, X, Y, S, cssW, cssH); break;
      case 'carries': this._drawCarries(ctx, opts.data.carries, X, Y, S); break;
      case 'dribbles': this._drawDribbles(ctx, opts.data.dribbles, X, Y, S); break;
    }
  },

  /* ══ Layers ════════════════════════════════════════════════════ */

  /**
   * Goals rendered as a ⚽ emoji, fixed small size. Glow halo + minute label.
   */
  _drawGoals(ctx, goals, X, Y, S) {
    if (!goals || !goals.length) return;
    const sorted = [...goals].sort((a, b) => (a.xg || 0) - (b.xg || 0));

    sorted.forEach(g => {
      const cx = X(g.x);
      const cy = Y(g.y);
      const ballPx = S(2.1);

      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, ballPx * 1.4);
      halo.addColorStop(0, 'rgba(255, 213, 74, 0.45)');
      halo.addColorStop(1, 'rgba(255, 213, 74, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, ballPx * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, ballPx * 0.82, 0, Math.PI * 2);
      ctx.fillStyle = '#00000055';
      ctx.fill();

      ctx.font = `${Math.round(ballPx * 2.1)}px "Segoe UI Emoji","Noto Color Emoji","Apple Color Emoji","sans-serif"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(255,213,74,0.9)';
      ctx.shadowBlur = ballPx * 0.5;
      ctx.fillText('⚽', cx, cy + ballPx * 0.02);
      ctx.shadowBlur = 0;

      ctx.font = `600 ${Math.max(9, S(0.62))}px JetBrains Mono, monospace`;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 3;
      ctx.fillText(g.minute || '', cx, cy + ballPx * 0.85);
      ctx.shadowBlur = 0;
    });
  },

  _drawPasses(ctx, passes, X, Y, S) {
    if (!passes || !passes.length) return;
    const kindColor = (p) => {
      switch (p.kind) {
        case 'cross': return this.COLORS.cross;
        case 'key':
        case 'chance': return this.COLORS.key;
        case 'through': return this.COLORS.through;
        default: return p.complete ? this.COLORS.passComplete : this.COLORS.passIncomplete;
      }
    };

    const under = passes.filter(p => !p.complete || ['cross', 'through', 'long'].includes(p.kind));
    const over = passes.filter(p => p.complete && !['cross', 'through', 'long'].includes(p.kind));

    const drawPass = (p) => {
      const color = kindColor(p);
      const dashed = ['cross', 'through', 'long'].includes(p.kind);
      ctx.strokeStyle = color;
      ctx.globalAlpha = p.complete ? 0.9 : 0.55;
      ctx.lineWidth = p.kind === 'key' || p.kind === 'chance'
        ? Math.max(2.2, S(0.18))
        : (p.complete ? Math.max(1.4, S(0.10)) : Math.max(1, S(0.08)));
      ctx.setLineDash(dashed ? [S(0.6), S(0.5)] : []);
      ctx.beginPath();
      ctx.moveTo(X(p.sx), Y(p.sy));
      ctx.lineTo(X(p.ex), Y(p.ey));
      ctx.stroke();
      ctx.setLineDash([]);

      const ang = Math.atan2(Y(p.ey) - Y(p.sy), X(p.ex) - X(p.sx));
      const head = Math.max(3.5, S(0.34));
      const ax = X(p.ex);
      const ay = Y(p.ey);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - head * Math.cos(ang - 0.42), ay - head * Math.sin(ang - 0.42));
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - head * Math.cos(ang + 0.42), ay - head * Math.sin(ang + 0.42));
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ax, ay, Math.max(1.2, S(0.10)), 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Key pass: gold star at the receiving end (player_maps.py spec).
      if (p.kind === 'key' || p.kind === 'chance') {
        const star_r = Math.max(4, S(0.42));
        ctx.save();
        ctx.translate(ax, ay);
        ctx.fillStyle = '#F5C518';
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? star_r : star_r * 0.45;
          const a = -Math.PI / 2 + i * Math.PI / 5;
          const px = r * Math.cos(a), py = r * Math.sin(a);
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    };

    under.forEach(drawPass);
    over.forEach(drawPass);
  },

  _drawTouches(ctx, touches, X, Y, S) {
    if (!touches || !touches.length) return;
    const r = Math.max(1.6, S(0.16));
    touches.forEach(t => {
      ctx.beginPath();
      ctx.arc(X(t.x), Y(t.y), r, 0, Math.PI * 2);
      ctx.fillStyle = this.COLORS.touch;
      ctx.globalAlpha = 0.5;
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  },

  _drawHeat(ctx, touches, X, Y, S, w, h) {
    if (!touches || !touches.length) return;
    const cols = 56;
    const rows = Math.round(cols * (this.H / this.W));
    const bw = w / cols;
    const bh = h / rows;
    const grid = new Float32Array(cols * rows);

    touches.forEach(t => {
      const px = X(t.x);
      const py = Y(t.y);
      const cx = Math.min(cols - 1, Math.max(0, Math.floor(px / bw)));
      const cy = Math.min(rows - 1, Math.max(0, Math.floor(py / bh)));
      grid[cy * cols + cx]++;
    });

    const max = Math.max(1, ...grid);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const v = grid[y * cols + x] / max;
        if (v < 0.03) continue;
        const cxx = x * bw + bw / 2;
        const cyy = y * bh + bh / 2;
        const rad = bw * 1.8;
        const g = ctx.createRadialGradient(cxx, cyy, 0, cxx, cyy, rad);
        g.addColorStop(0, `hsla(152, 70%, 46%, ${Math.min(0.82, 0.18 + v * 0.64)})`);
        g.addColorStop(1, 'hsla(152, 70%, 46%, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cxx, cyy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },

  _drawCarries(ctx, carries, X, Y, S) {
    if (!carries || !carries.length) return;
    ctx.lineCap = 'round';
    carries.forEach(c => {
      ctx.strokeStyle = c.complete === false ? 'rgba(255,255,255,0.35)' : this.COLORS.carryProg;
      ctx.globalAlpha = c.complete === false ? 0.5 : 0.8;
      ctx.lineWidth = Math.max(1.6, S(0.13));
      ctx.setLineDash([S(0.7), S(0.45)]);
      ctx.beginPath();
      ctx.moveTo(X(c.sx), Y(c.sy));
      ctx.lineTo(X(c.ex), Y(c.ey));
      ctx.stroke();
      ctx.setLineDash([]);
    });
    ctx.globalAlpha = 1;
  },

  _drawDribbles(ctx, dribbles, X, Y, S) {
    if (!dribbles || !dribbles.length) return;
    dribbles.forEach(d => {
      const isOk = d.complete !== false;
      const cx = X(d.x), cy = Y(d.y);
      const r = Math.max(3, S(0.32));
      if (isOk) {
        // successful dribble — filled green dot (player_maps.py spec)
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = this.COLORS.dribbleOk;
        ctx.globalAlpha = 0.9;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        // unsuccessful dribble — red X (player_maps.py spec)
        ctx.strokeStyle = this.COLORS.dribbleFail;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = Math.max(1.6, S(0.14));
        ctx.beginPath();
        ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
        ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r);
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  },
};