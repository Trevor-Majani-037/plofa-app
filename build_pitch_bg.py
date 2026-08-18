"""PLOFA Stats Hub — Pitch Background Generator
================================================
Renders a premium, regulation football pitch background PNG using
mplsoccer (StatsBomb-style geometry, 105 x 68, attacking RIGHT).

The frontend (components/pitch.js) loads data/pitch_bg.png as the pitch
base layer and draws event markers (shots, goals, passes, ...) on top,
so the pitch itself is always the authentic mplsoccer one.

Output: data/pitch_bg.png
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "data" / "pitch_bg.png"


def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        from mplsoccer import Pitch
    except Exception as e:  # pragma: no cover
        print(f"[WARN] mplsoccer unavailable ({e}) — keeping existing pitch bg if present")
        return

    W, H = 105.0, 68.0
    # Render so that the axes = full figure (no margins) and the pitch fills
    # axes exactly. That makes the PNG a PURE linear map: x=[0,105] -> [0,imgW],
    # y (flipped) -> [0,imgH], so the browser overlay aligns with zero drift.
    DPI = 120
    FIG_W = 10.5
    FIG_H = FIG_W * H / W  # exactly 105:68 => pitch fills frame

    pitch = Pitch(
        pitch_type="custom",
        pitch_length=W,
        pitch_width=H,
        pitch_color="#0c1f16",
        line_color="#e9f0ea",
        line_zorder=2,
        stripe=True,
        stripe_color="#0f241a",
        goal_type="line",
        goal_alpha=0.9,
        linewidth=1.4,
        # No outside pads: the image is exactly the 105 x 68 pitch so the
        # browser can map coordinates linearly with zero drift.
        pad_left=0, pad_right=0, pad_top=0, pad_bottom=0,
    )

    fig, ax = pitch.draw(figsize=(FIG_W, FIG_H))
    ax.set_axis_off()
    fig.patch.set_facecolor("#0a1a12")
    fig.subplots_adjust(left=0, right=1, top=1, bottom=0)

    TMP = ROOT / "data" / "_pitch_bg_raw.png"
    try:
        fig.savefig(TMP, dpi=DPI, facecolor=fig.get_facecolor(), transparent=False)
    except Exception as e:
        print(f"[ERROR] failed to save pitch bg: {e}")
        return

    # matplotlib adds a small axis margin around the pitch. Crop to the exact
    # line bounding box so pixel (0,0) == pitch corner (0,68) and the browser's
    # linear transform aligns perfectly (zero drift).
    try:
        from PIL import Image
        import numpy as np
        im = np.array(Image.open(TMP).convert("RGB"))
        hgt, wid, _ = im.shape
        bright = (im[:, :, 0].astype(int) + im[:, :, 1].astype(int) + im[:, :, 2].astype(int)) / 3 > 150
        ys, xs = np.where(bright)
        if len(xs) and len(ys):
            x0, x1 = xs.min(), xs.max() + 1
            y0, y1 = ys.min(), ys.max() + 1
            Image.open(TMP).convert("RGB").crop((x0, y0, x1, y1)).save(OUT)
            TMP.unlink(missing_ok=True)
            print(f"[OK] wrote {OUT} ({OUT.stat().st_size // 1024}KB, {x1 - x0}x{y1 - y0} exact frame)")
        else:
            print("[WARN] no pitch lines detected, keeping raw render")
            TMP.replace(OUT)
    except Exception as e:
        print(f"[WARN] crop failed ({e}) — keeping raw render")
        TMP.replace(OUT)


if __name__ == "__main__":
    if sys.stdout.encoding != "utf-8":
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()