/* ── Components: Radar Chart ── */
/* Uses HTML5 Canvas for a Sofascore-style hexagonal radar chart */

window.RadarChart = {
  /**
   * Draw a radar chart on a canvas element.
   * @param {HTMLCanvasElement} canvas
   * @param {Array<{label, value}>} data  – values 0-100
   * @param {Object} options
   */
  draw(canvas, data, options = {}) {
    const opts = {
      color1: options.color1 || 'hsl(145, 68%, 42%)',
      color2: options.color2 || null,
      data2: options.data2 || null,
      ...options
    };

    const dpr = window.devicePixelRatio || 1;
    const size = canvas.offsetWidth || 240;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const cx = size / 2, cy = size / 2;
    const r = size * 0.36;
    const n = data.length;
    const angleStep = (Math.PI * 2) / n;
    const startAngle = -Math.PI / 2;

    ctx.clearRect(0, 0, size, size);

    // Helper: get point on polygon
    const pt = (i, radius, offset = 0) => ({
      x: cx + radius * Math.cos(startAngle + angleStep * i + offset),
      y: cy + radius * Math.sin(startAngle + angleStep * i + offset),
    });

    // Draw background rings
    const rings = 5;
    for (let ring = rings; ring >= 1; ring--) {
      const rr = r * (ring / rings);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const p = pt(i, rr);
        i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.strokeStyle = ring === rings ? 'hsla(220,18%,30%,0.6)' : 'hsla(220,18%,25%,0.4)';
      ctx.lineWidth = ring === rings ? 0.5 : 0.8;
      ctx.stroke();
      if (ring === rings) {
        ctx.fillStyle = 'hsla(220,20%,10%,0.5)';
        ctx.fill();
      }
    }

    // Draw spokes
    for (let i = 0; i < n; i++) {
      const p = pt(i, r);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = 'hsla(220,18%,30%,0.5)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Draw filled polygon helper
    const drawPoly = (vals, color, alpha = 0.15) => {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const v = (vals[i] / 100) * r;
        const p = pt(i, v);
        i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = color.replace('hsl', 'hsla').replace(')', `, ${alpha})`).replace('hsla', 'hsla');
      // Simpler approach:
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    // Draw second dataset (compare)
    if (opts.data2 && opts.color2) {
      const vals2 = opts.data2.map(d => d.value);
      drawPoly(vals2, opts.color2, 0.12);
      // Dots
      for (let i = 0; i < n; i++) {
        const v = (vals2[i] / 100) * r;
        const p = pt(i, v);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = opts.color2;
        ctx.fill();
      }
    }

    // Draw main dataset
    const vals = data.map(d => d.value);
    drawPoly(vals, opts.color1, 0.2);
    // Dots
    for (let i = 0; i < n; i++) {
      const v = (vals[i] / 100) * r;
      const p = pt(i, v);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = opts.color1;
      ctx.shadowColor = opts.color1;
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Labels
    ctx.font = `600 11px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'hsl(220, 8%, 62%)';
    const labelR = r * 1.22;
    for (let i = 0; i < n; i++) {
      const p = pt(i, labelR);
      ctx.fillText(data[i].label, p.x, p.y);
    }
  }
};
