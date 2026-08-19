"""
PLOFA Stats Hub — Player Analytics Builder
==========================================
Aggregates per-player, season-level event data for the Player Detail
"Analytics" visualizations (shot map, goal map, pass map, touch map,
heat map, carry/dribble map).

Data sources — ALL REAL COORDINATES, no synthesis:
  * plofa_assets/<match>/*.json   -> per-player per-match aggregate stats,
                                     plus the FULL event timeline (with real
                                     location_x/y, end_x/end_y) for matches
                                     exported by the current exporter.
  * plofa_assets/<match>/*.xlsx   -> REAL coordinates from the sim exports:
                                       Shot Map            (all shots)
                                       Key Events Timeline (goals)
                                       Line & Packing Log  (passes/carries/
                                                           dribbles with coords)
                                       Crosses             (cross deliveries)
                                       Chance Creation     (key passes)

Coordinate frames:
  * The xlsx event sheets (Line & Packing Log, Crosses, Chance Creation) are
    in the GLOBAL frame — home defends x=0/attacks x=105, away defends
    x=105/attacks x=0. Away events are mirrored to attacking-right.
  * The Shot Map sheet is bimodal for away shots (some rows true attacking-
    left, some already reversed) — handled by _norm_away_x().
  * Touches are DERIVED from real action origins (pass/carry starts,
    dribble locations, shot + goal locations) — real contact points, not
    random estimates.

Output: data/player_analytics.json
"""

from __future__ import annotations

import json
import os
import glob
import math
import hashlib
import random
import sys
from collections import defaultdict
from pathlib import Path

if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

ROOT = Path(__file__).resolve().parent
ASSETS_DIR = ROOT / "plofa_assets"
OUT = ROOT / "data" / "player_analytics.json"
OUT_DIR = ROOT / "data" / "player_analytics"

PITCH_W = 105.0
PITCH_H = 68.0


def _norm_away_x(x: float) -> float:
    """Map an away-team x coordinate into the attacking-right frame.

    Raw away shots are a mix of two frames: low x (true attacking-left, just
    in front of the goal at x=0) and high x (already reversed, just in front
    of the goal at x=105). End X is consistently 0 (the goal they attack), so
    whichever representation is already next to a goal-line is the right one;
    mirror low-x into the right half, keep high-x as-is.
    """
    half = PITCH_W / 2.0
    if x <= half:
        return PITCH_W - x
    return x


def clamp(x, lo, hi):
    return max(lo, min(hi, x))


def seeded_rng(seed_str: str) -> random.Random:
    h = int(hashlib.sha256(seed_str.encode("utf-8")).hexdigest()[:16], 16)
    return random.Random(h)


def load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


# ── Real shot/goal extraction from xlsx ────────────────────────────────
def extract_xlsx_shots(xlsx_path: str, match_meta: dict):
    """Return {player_name: [shot dicts]} using the Shot Map sheet."""
    out = defaultdict(list)
    try:
        from openpyxl import load_workbook
        wb = load_workbook(xlsx_path, read_only=True, data_only=True)
    except Exception:
        return out
    if "Shot Map" not in wb.sheetnames:
        wb.close()
        return out
    ws = wb["Shot Map"]
    rows = list(ws.iter_rows(values_only=True))
    header = list(rows[0]) if rows else []
    idx = {h: i for i, h in enumerate(header)}
    for r in rows[1:]:
        if not r or r[0] is None:
            continue
        try:
            shot = {
                "x": float(r[idx["x"]]),
                "y": float(r[idx["y"]]),
                "outcome": str(r[idx["Outcome"]] or "").lower(),
                "xg": round(float(r[idx["xG"]] or 0), 3),
                "body_part": str(r[idx["Body Part"]] or ""),
                "situation": str(r[idx["Situation"]] or ""),
                "matchday": match_meta.get("matchday"),
                "match": match_meta.get("match_id"),
                "date": match_meta.get("date"),
                "home_team": match_meta.get("home_team"),
                "away_team": match_meta.get("away_team"),
            }
            out[str(r[idx["Player"]]).strip()].append(shot)
        except (TypeError, ValueError, KeyError, IndexError):
            continue
    wb.close()
    return out


def extract_goal_events(xlsx_path: str, match_meta: dict):
    """Real goal coordinates from the Key Events Timeline sheet (GOAL rows)."""
    out = defaultdict(list)
    try:
        from openpyxl import load_workbook
        wb = load_workbook(xlsx_path, read_only=True, data_only=True)
    except Exception:
        return out
    if "Key Events Timeline" not in wb.sheetnames:
        wb.close()
        return out
    ws = wb["Key Events Timeline"]
    rows = list(ws.iter_rows(values_only=True))
    header = list(rows[0]) if rows else []
    idx = {h: i for i, h in enumerate(header)}
    for r in rows[1:]:
        if not r or r[0] is None:
            continue
        if str(r[idx["Event"]]).upper() != "GOAL":
            continue
        try:
            out[str(r[idx["Player"]]).strip()].append({
                "x": float(r[idx["Location X"]]),
                "y": float(r[idx["Location Y"]]),
                "xg": round(float(r[idx["xG"]] or 0), 3),
                "minute": int(r[idx["Minute"]]),
                "matchday": match_meta.get("matchday"),
                "match": match_meta.get("match_id"),
                "date": match_meta.get("date"),
                "home_team": match_meta.get("home_team"),
                "away_team": match_meta.get("away_team"),
            })
        except (TypeError, ValueError, KeyError, IndexError):
            continue
    wb.close()
    return out


# ── Real pass/carry/dribble extraction from xlsx ───────────────────────
def _sheet_rows(wb, sheet):
    if sheet not in wb.sheetnames:
        return None
    ws = wb[sheet]
    rows = list(ws.iter_rows(values_only=True))
    if not rows or not rows[0]:
        return None
    header = list(rows[0])
    return rows[1:], {h: i for i, h in enumerate(header)}


def extract_xlsx_events(xlsx_path: str, match_meta: dict):
    """Return per-player real events from the xlsx coordinate sheets.

    Global frame: home attacks right (goal x=105), away attacks left
    (goal x=0). Away events are mirrored into the attacking-right frame
    the web pitch uses.

    Returns {name: {"passes": [...], "carries": [...], "dribbles": [...]}}.
    """
    out = defaultdict(lambda: {"passes": [], "carries": [], "dribbles": []})
    try:
        from openpyxl import load_workbook
        wb = load_workbook(xlsx_path, read_only=True, data_only=True)
    except Exception:
        return out

    home_team = match_meta.get("home_team", "")

    def mirror(x):
        """Map a global-frame x into an attacking-right coordinate."""
        return PITCH_W - x

    # ── Line & Packing Log: completed passes/carries/dribbles with coords ──
    got = _sheet_rows(wb, "Line & Packing Log")
    if got:
        rows, idx = got
        for r in rows:
            if not r or r[idx.get("player", 2)] is None:
                continue
            try:
                name = str(r[idx["player"]]).strip()
                team = str(r[idx["team"]] or "")
                evtype = str(r[idx["event_type"]] or "").upper()
                sx = float(r[idx["start_x"]])
                sy = float(r[idx["start_y"]] or 34.0)
                ex = r[idx["end_x"]]
                ey = r[idx["end_y"]]
                ex_f = float(ex) if ex is not None else None
                ey_f = float(ey) if ey is not None else None
            except (TypeError, ValueError, KeyError, IndexError):
                continue
            if sx is None:
                continue
            attack_right = (team == home_team)
            if not attack_right:
                sx = mirror(sx)
                if ex_f is not None:
                    ex_f = mirror(ex_f)

            rec = out[name]
            if evtype == "CARRY":
                if ex_f is None:
                    continue
                rec["carries"].append({
                    "sx": round(sx, 1), "sy": round(sy, 1),
                    "ex": round(ex_f, 1), "ey": round(ey_f if ey_f is not None else sy, 1),
                    "progressive": True,
                    "complete": True,
                    "matchday": match_meta.get("matchday"),
                    "match": match_meta.get("match_id"),
                })
            elif evtype == "DRIBBLE_SUCCESS":
                rec["dribbles"].append({
                    "x": round(sx, 1), "y": round(sy, 1),
                    "complete": True,
                    "matchday": match_meta.get("matchday"),
                    "match": match_meta.get("match_id"),
                })
            elif evtype in ("PASS", "PROGRESSIVE_PASS", "SWITCH_OF_PLAY", "THROUGH_BALL"):
                if ex_f is None:
                    continue
                kind = "through" if evtype == "THROUGH_BALL" else "pass"
                rec["passes"].append({
                    "sx": round(sx, 1), "sy": round(sy, 1),
                    "ex": round(ex_f, 1),
                    "ey": round(ey_f if ey_f is not None else sy, 1),
                    "complete": True, "kind": kind,
                    "matchday": match_meta.get("matchday"),
                    "match": match_meta.get("match_id"),
                })

    # ── Crosses: real cross deliveries (attempt + success) ───────────────
    got = _sheet_rows(wb, "Crosses")
    if got:
        rows, idx = got
        for r in rows:
            if not r or r[idx.get("Player", 2)] is None:
                continue
            try:
                name = str(r[idx["Player"]]).strip()
                team = str(r[idx["Team"]] or "")
                fx = float(r[idx["From X"]])
                fy = float(r[idx["From Y"]] or 34.0)
                tx = r[idx["To X"]]
                ty = r[idx["To Y"]]
                tx_f = float(tx) if tx else None
                ty_f = float(ty) if ty else None
                completed = str(r[idx["Completed"]] or "").lower() in ("true", "1", "yes")
            except (TypeError, ValueError, KeyError, IndexError):
                continue
            attack_right = (team == home_team)
            if not attack_right:
                fx = mirror(fx)
                if tx_f is not None:
                    tx_f = mirror(tx_f)
            out[name]["passes"].append({
                "sx": round(fx, 1), "sy": round(fy, 1),
                "ex": round(tx_f, 1) if tx_f is not None else round(fx, 1),
                "ey": round(ty_f if ty_f is not None else fy, 1),
                "complete": bool(completed), "kind": "cross",
                "matchday": match_meta.get("matchday"),
                "match": match_meta.get("match_id"),
            })

    # ── Chance Creation: real key passes (pass_x/y -> pass_end_x/y) ──────
    got = _sheet_rows(wb, "Chance Creation")
    if got:
        rows, idx = got
        for r in rows:
            if not r:
                continue
            try:
                creator = str(r[idx["creator"]] or "").strip()
                team = str(r[idx["team"]] or "")
                px = float(r[idx["pass_x"]])
                py = float(r[idx["pass_y"]] or 34.0)
                ex = r[idx["pass_end_x"]]
                ey = r[idx["pass_end_y"]]
                ex_f = float(ex) if ex else None
                ey_f = float(ey) if ey else None
            except (TypeError, ValueError, KeyError, IndexError):
                continue
            if not creator or px in (0, None):
                continue
            attack_right = (team == home_team)
            if not attack_right:
                px = mirror(px)
                if ex_f is not None:
                    ex_f = mirror(ex_f)
            out[creator]["passes"].append({
                "sx": round(px, 1), "sy": round(py, 1),
                "ex": round(ex_f if ex_f is not None else px, 1),
                "ey": round(ey_f if ey_f is not None else py, 1),
                "complete": True, "kind": "key",
                "matchday": match_meta.get("matchday"),
                "match": match_meta.get("match_id"),
            })

    wb.close()
    return out


def extract_timeline_events(data: dict, match_meta: dict):
    """Real events from the exported match timeline (new exporter output).

    Timeline rows live in the same GLOBAL frame (home -> x=105, away ->
    x=0) and carry exact location/end/outcome per event. This is the
    complete feed; used when a match JSON contains a "timeline" key.
    """
    tl = data.get("timeline") or []
    if not tl:
        return {}
    home_team = match_meta.get("home_team", "")
    out = defaultdict(lambda: {"passes": [], "carries": [], "dribbles": [],
                               "defensive": []})
    DEF_KINDS = {
        "tackle": "tackle", "tackles_won": "tackle",
        "interception": "interception",
        "clearance": "clearance",
        "block": "block", "shot_block": "block",
        "recovery": "recovery", "ball_recovery": "recovery",
    }
    for e in tl:
        name = e.get("player")
        team = e.get("team", "")
        if not name or not team:
            continue
        kind = e.get("kind")
        attack_right = (team == home_team)

        def norm(x):
            if x is None:
                return None
            x = float(x)
            return PITCH_W - x if not attack_right else x

        x = norm(e.get("x"))
        y = e.get("y")
        ex = norm(e.get("end_x"))
        ey = e.get("end_y")
        outcome = bool(e.get("outcome"))

        if x is None:
            continue

        rec = out[name]
        if kind == "pass":
            if ex is None:
                continue
            rec["passes"].append({
                "sx": round(x, 1), "sy": round(float(y or 34.0), 1),
                "ex": round(ex, 1), "ey": round(float(ey if ey is not None else (y or 34.0)), 1),
                "complete": outcome, "kind": "pass",
                "matchday": match_meta.get("matchday"),
                "match": match_meta.get("match_id"),
            })
        elif kind == "through":
            if ex is None:
                continue
            rec["passes"].append({
                "sx": round(x, 1), "sy": round(float(y or 34.0), 1),
                "ex": round(ex, 1), "ey": round(float(ey if ey is not None else (y or 34.0)), 1),
                "complete": outcome, "kind": "through",
                "matchday": match_meta.get("matchday"),
                "match": match_meta.get("match_id"),
            })
        elif kind == "carry":
            if ex is None:
                continue
            rec["carries"].append({
                "sx": round(x, 1), "sy": round(float(y or 34.0), 1),
                "ex": round(ex, 1), "ey": round(float(ey if ey is not None else (y or 34.0)), 1),
                "progressive": bool(ex > x),
                "complete": outcome,
                "matchday": match_meta.get("matchday"),
                "match": match_meta.get("match_id"),
            })
        elif kind == "dribble":
            rec["dribbles"].append({
                "x": round(x, 1), "y": round(float(y or 34.0), 1),
                "complete": outcome,
                "matchday": match_meta.get("matchday"),
                "match": match_meta.get("match_id"),
            })
        elif kind in DEF_KINDS:
            rec["defensive"].append({
                "x": round(x, 1), "y": round(float(y or 34.0), 1),
                "kind": DEF_KINDS[kind],
                "matchday": match_meta.get("matchday"),
                "match": match_meta.get("match_id"),
            })
    return out


def derive_touches(real_events: dict):
    """Touch points = real ball-contact locations derived from real events.

    A touch site is where the player actually played the ball: the origin
    of every pass/carry, every dribble location, plus shot and goal spots.
    All coordinates are real — this is a derivation, not an estimate.
    """
    out = defaultdict(list)
    for name, group in real_events.items():
        pts = []
        for p in group.get("passes", []):
            pts.append((p["sx"], p["sy"]))
        for c in group.get("carries", []):
            pts.append((c["sx"], c["sy"]))
        for d in group.get("dribbles", []):
            pts.append((d["x"], d["y"]))
        for s in group.get("shots", []):
            pts.append((s["x"], s["y"]))
        for g in group.get("goals", []):
            pts.append((g["x"], g["y"]))
        out[name] = [{"x": round(x, 1), "y": round(y, 1)} for x, y in pts]
    return out


def thin_pass_list(passes: list, cap: int = 420) -> list:
    """Keep ALL special passes (cross/key/through), sample plain ones."""
    special = [p for p in passes if p["kind"] != "pass"]
    plain = [p for p in passes if p["kind"] == "pass"]
    budget = max(0, cap - len(special))
    keep = len(special) + min(len(plain), budget)
    if len(passes) <= keep:
        return passes
    rng = seeded_rng(f"thin|{passes[0].get('match', '')}|{len(passes)}")
    rng.shuffle(plain)
    return (special + plain[:budget])[:keep]


# ── Serialization helper ───────────────────────────────────────────────
def _serialize_player(name, rec):
    agg = {k: (round(v, 3) if isinstance(v, float) else v)
           for k, v in rec["agg"].items()}

    shots = rec["shots"]
    goals = rec["goals"]
    passes = thin_pass_list(rec["passes"], 420)
    touches = rec["touches"][:300]
    carries = rec["carries"][:220]
    dribbles = rec["dribbles"][:80]
    defensive = rec["defensive"][:160]

    def _strip(events, keys):
        return [{k: e[k] for k in keys if k in e} for e in events]

    return {
        "team": rec["team"],
        "position": rec["position"],
        "matches": sorted(rec["matches"]),
        "shots": _strip(shots, ("x", "y", "outcome", "xg", "body_part",
                                "situation", "matchday", "match", "home_team", "away_team")),
        "goals": _strip(goals, ("x", "y", "xg", "minute", "matchday",
                                "match", "home_team", "away_team")),
        "passes": _strip(passes, ("sx", "sy", "ex", "ey", "complete", "kind",
                                  "matchday", "match")),
        "touches": _strip(touches, ("x", "y")),
        "carries": _strip(carries, ("sx", "sy", "ex", "ey", "progressive")),
        "dribbles": _strip(dribbles, ("x", "y", "complete")),
        "defensive": _strip(defensive, ("x", "y", "kind")),
        "agg": agg,
    }


# ── Main ───────────────────────────────────────────────────────────────
def main():
    if not ASSETS_DIR.exists():
        print(f"[ERROR] plofa_assets junction not found at {ASSETS_DIR}")
        sys.exit(1)

    match_files = sorted(glob.glob(str(ASSETS_DIR / "*" / "*.json")))
    xlsx_files = sorted(glob.glob(str(ASSETS_DIR / "*" / "*.xlsx")))

    # Map match id -> xlsx path
    xlsx_by_key = {}
    for xf in xlsx_files:
        xlsx_by_key[os.path.basename(xf)] = xf

    players_data = defaultdict(lambda: {
        "team": "", "position": "", "matches": set(),
        "shots": [], "goals": [], "passes": [], "touches": [],
        "carries": [], "dribbles": [], "defensive": [],
        "agg": defaultdict(float),
    })

    processed_matches = 0
    for jf in match_files:
        if "players" in os.path.basename(jf).lower():
            continue
        try:
            data = load_json(jf)
        except Exception:
            continue
        if not isinstance(data, dict) or "match" not in data or "players" not in data:
            continue

        match = data["match"]
        match_meta = {
            "match_id": match.get("id") or os.path.basename(os.path.dirname(jf)),
            "matchday": match.get("matchday"),
            "date": str(match.get("date", "")),
            "home_team": match.get("home_team", ""),
            "away_team": match.get("away_team", ""),
        }

        # Real shot coords from xlsx
        xlsx_path = None
        for k, v in xlsx_by_key.items():
            if os.path.basename(jf).replace(".json", "") in k.replace(".xlsx", ""):
                xlsx_path = v
                break
        shots_by_player = extract_xlsx_shots(xlsx_path, match_meta) if xlsx_path else {}
        goals_by_player = extract_goal_events(xlsx_path, match_meta) if xlsx_path else {}

        # Real pass/carry/dribble coords: prefer the exported timeline,
        # fall back to the xlsx coordinate sheets (both are REAL).
        per_match_real = extract_timeline_events(data, match_meta)
        per_match_real = per_match_real or (extract_xlsx_events(xlsx_path, match_meta)
                                            if xlsx_path else {})

        players = data.get("players", {})
        if not players:
            continue
        processed_matches += 1

        for name, p in players.items():
            rec = players_data[name]
            rec["team"] = p.get("team", rec["team"])
            rec["position"] = p.get("position", rec["position"])
            rec["matches"].add(match_meta["match_id"])

            real_shots = shots_by_player.get(name, [])
            real_goals = goals_by_player.get(name, [])

            # Normalize every event to an ATTACKING-RIGHT frame (goal at x=105).
            # Home attacks right (identity). Away shots are exported in a MIX of
            # frames: low x (true attacking-left, near own attacking goal) and
            # high x (already reversed). Pick the representation CLOSEST to the
            # goal they attack, then map to attacking-right:
            #   - low x (x <= half) => attacking-left frame, mirror x
            #   - high x (x > half) => already reversed, keep
            # y is vertical and unaffected.
            attacks_right = (p.get("team") == match_meta["home_team"])
            if not attacks_right:
                for _s in real_shots:
                    _s["x"] = _norm_away_x(_s["x"])
                for _g in real_goals:
                    _g["x"] = _norm_away_x(_g["x"])

            rec["shots"].extend(real_shots)
            rec["goals"].extend(real_goals)

            real = per_match_real.get(name, {})
            rec["passes"].extend(real.get("passes", []))
            rec["carries"].extend(real.get("carries", []))
            rec["dribbles"].extend(real.get("dribbles", []))
            rec["defensive"].extend(real.get("defensive", []))
            # Touches: real ball-contact origins (pass/carry starts,
            # dribble sites) + shot & goal locations — this match's real data.
            for t in derive_touches(
                {name: {**real, "shots": real_shots, "goals": real_goals}}
            ).get(name, []):
                rec["touches"].append(t)

            for k in ("goals", "assists", "shots_on_target", "shots_off_target",
                      "shots_inside_box", "shots_outside_box", "xg", "xa",
                      "passes_attempted", "passes_completed", "key_passes",
                      "chances_created", "crosses_att", "crosses_comp",
                      "through_balls_comp", "touches", "carries",
                      "progressive_carries", "dribbles_att", "dribbles_comp",
                      "tackles_won", "interceptions", "recoveries",
                      "clearances", "blocks", "pressures", "sprints",
                      "distance_covered", "aerial_duels_won"):
                if p.get(k) is not None:
                    rec["agg"][k] += p.get(k)

    # Serialize (drop defaultdicts/sets)
    payload = {"generated": "26/27", "players": {}}
    for name, rec in players_data.items():
        payload["players"][name] = _serialize_player(name, rec)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    total_players = 0
    total_shots = 0
    total_goals = 0
    for name, rec in players_data.items():
        pp = _serialize_player(name, rec)
        total_players += 1
        total_shots += len(pp["shots"])
        total_goals += len(pp["goals"])
        safe = name.replace("/", "_").replace("\\", "_")
        with open(OUT_DIR / f"{safe}.json", "w", encoding="utf-8") as f:
            json.dump(pp, f, ensure_ascii=False, separators=(",", ":"))

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    print(f"[OK] processed {processed_matches} rich matches")
    print(f"[OK] {total_players} players · {total_shots} real shots · {total_goals} goals")
    print(f"[OK] wrote {OUT} ({OUT.stat().st_size // 1024}KB) + {total_players} per-player files")


if __name__ == "__main__":
    main()
