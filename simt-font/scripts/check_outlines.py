#!/usr/bin/env python3
"""Outline quality gate for the Simt fonts.

Checks the drawing itself, the way a type reviewer reads it:

- no overlapping contours (a glyph's outline is already merged);
- points at the extremes: no cubic segment of a UFO master bulges past its
  own ends horizontally or vertically;
- no near misses: no on-curve point within a few units of a vertical zone
  (baseline, x-height, cap height, ascender, descender) without sitting on it;
- no short segments, no jaggy spikes, no collinear line runs, and no lines a
  fraction of a degree off horizontal or vertical;
- no steps: no segment of a UFO master a few units long between two sharp
  turns, the notch two strokes leave where they meet a hair apart;
- no ripples: a smooth curve of a UFO master that turns back on itself does so
  by more than a few units. A bowl with two bottoms a hair apart is a curve
  that overshot its node.

The UFO masters are read for the extremes, the steps and the ripples; every
other check reads the TrueType outlines the fonts ship, components decomposed.
"""

from __future__ import annotations

import argparse
from collections.abc import Sequence
import math
from pathlib import Path
import sys

import pathops
from fontTools.pens.recordingPen import DecomposingRecordingPen, RecordingPen
from fontTools.ttLib import TTFont
from fontTools.ufoLib import UFOReader

MODULE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(MODULE / "sources"))

from families import Design, Family, add_family_option, chosen_families  # noqa: E402
from latin_base import zones  # noqa: E402

Point = tuple[float, float]
Segment = tuple[str, list]

ZONE_NEAR = 3          # a point this close to a zone must sit on it
SHORT = 3.0            # shortest segment worth a point, in font units
JAGGY_DEG = 12.0       # a turn sharper than this is a spike
COLLINEAR_DEG = 0.5    # consecutive lines closer than this are one line
SEMI_DEG = 1.0         # a line this close to horizontal or vertical must be one
EXTREMA_EPS = 0.5      # how far past its ends a cubic may reach before it is flagged
STEP = 10.0            # a segment shorter than this between two sharp turns is a step
STEP_DEG = 30.0        # how sharp a turn either side of a step must be
RIPPLE = (1.5, 10.0)   # a smooth curve that rises and falls again by this much ripples
SMOOTH_DEG = 8.0       # segments meeting within this angle are one smooth curve
SAMPLES = 24           # points read along each curve when looking for ripples


def zone_heights(design: Design) -> list[float]:
    return sorted(set(zones(design)))


def contours_of(recording: Sequence[tuple[str, tuple]]) -> list[list[Segment]]:
    """Split a recording into contours of (kind, points) segments."""
    out, cur, start, last = [], [], None, None
    for op, args in recording:
        if op == "moveTo":
            cur, start, last = [], args[0], args[0]
        elif op == "lineTo":
            cur.append(("L", [last, args[0]]))
            last = args[0]
        elif op in ("qCurveTo", "curveTo"):
            pts = list(args)
            if pts[-1] is None:
                # a contour of off-curve points only: it starts and ends at the
                # implied point between its last and first handles
                implied = ((pts[-2][0] + pts[0][0]) / 2, (pts[-2][1] + pts[0][1]) / 2)
                pts = pts[:-1] + [implied]
                last = start = implied
            cur.append(("Q" if op == "qCurveTo" else "C", [last] + pts))
            last = pts[-1]
        elif op in ("closePath", "endPath"):
            if last is not None and start is not None and last != start:
                cur.append(("L", [last, start]))
            if cur:
                out.append(cur)
            cur, start, last = [], None, None
    return out


def _dir(a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = math.hypot(dx, dy)
    return (dx / d, dy / d) if d > 1e-9 else None


def _angle(u, v):
    dot = max(-1.0, min(1.0, u[0] * v[0] + u[1] * v[1]))
    return math.degrees(math.acos(dot))


def seg_dirs(seg: Segment) -> tuple[Point | None, Point | None]:
    """Tangent at the start and at the end of a segment."""
    kind, pts = seg
    pts = [p for p in pts if p is not None]
    start = next((d for d in (_dir(pts[0], p) for p in pts[1:]) if d), None)
    end = next((d for d in (_dir(p, pts[-1]) for p in reversed(pts[:-1])) if d), None)
    return start, end


def seg_len(seg: Segment) -> float:
    pts = [p for p in seg[1] if p is not None]
    return sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))


def check_contours(name: str, contours: list[list[Segment]], zone_list: Sequence[float],
                   problems: list[str]) -> None:
    for c in contours:
        for i, seg in enumerate(c):
            kind, pts = seg
            if seg_len(seg) < SHORT:
                problems.append(f"{name}: short segment at {pts[0]}")
            end = pts[-1]
            for z in ([] if end[1] in zone_list else zone_list):
                if 0 < abs(end[1] - z) <= ZONE_NEAR:
                    problems.append(f"{name}: point {end} misses zone {z}")
            if kind == "L":
                d = _dir(pts[0], pts[1])
                if d is not None:
                    a = math.degrees(math.atan2(abs(d[1]), abs(d[0])))
                    off = min(a, 90 - a)
                    if 0 < off < SEMI_DEG and seg_len(seg) > 12:
                        problems.append(f"{name}: line {pts[0]}->{pts[1]} is {off:.2f} deg off axis")
            nxt = c[(i + 1) % len(c)]
            _, out_dir = seg_dirs(seg)
            in_dir, _ = seg_dirs(nxt)
            if out_dir is None or in_dir is None:
                continue
            turn = _angle(out_dir, in_dir)
            if turn > 180 - JAGGY_DEG:
                problems.append(f"{name}: spike at {pts[-1]}")
            if kind == "L" and nxt[0] == "L" and 0 < turn < COLLINEAR_DEG:
                problems.append(f"{name}: collinear lines at {pts[-1]}")


def overlap_area(recording: DecomposingRecordingPen) -> float:
    """Area the glyph's contours cover twice (0 for a merged outline)."""
    path = pathops.Path()
    recording.replay(path.getPen())
    raw = abs(path.area)
    merged = pathops.simplify(path, fix_winding=True)
    return abs(raw - abs(merged.area))


def cubic_extremes(p0: Point, p1: Point, p2: Point, p3: Point) -> bool:
    """True when the cubic reaches past its end points on either axis."""
    for ax in (0, 1):
        lo, hi = sorted((p0[ax], p3[ax]))
        a = -p0[ax] + 3 * p1[ax] - 3 * p2[ax] + p3[ax]
        b = 2 * (p0[ax] - 2 * p1[ax] + p2[ax])
        c = p1[ax] - p0[ax]
        roots = []
        if abs(a) < 1e-12:
            if abs(b) > 1e-12:
                roots = [-c / b]
        else:
            disc = b * b - 4 * a * c
            if disc >= 0:
                r = math.sqrt(disc)
                roots = [(-b + r) / (2 * a), (-b - r) / (2 * a)]
        for t in roots:
            if 0.001 < t < 0.999:
                mt = 1 - t
                v = (mt ** 3 * p0[ax] + 3 * mt * mt * t * p1[ax]
                     + 3 * mt * t * t * p2[ax] + t ** 3 * p3[ax])
                if v < lo - EXTREMA_EPS or v > hi + EXTREMA_EPS:
                    return True
    return False


def steps(contour: list[Segment]) -> list[Point]:
    """End points of the short segments that turn sharply in and out again."""
    found = []
    for i, seg in enumerate(contour):
        if seg_len(seg) >= STEP:
            continue
        before, after = contour[i - 1], contour[(i + 1) % len(contour)]
        start, end = seg_dirs(seg)
        _, into = seg_dirs(before)
        out, _ = seg_dirs(after)
        if None in (start, end, into, out):
            continue
        if _angle(into, start) > STEP_DEG and _angle(end, out) > STEP_DEG:
            found.append(seg[1][-1])
    return found


def cubic_at(pts: Sequence[Point], t: float) -> Point:
    u = 1 - t
    a, b, c, d = u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3
    return tuple(a * p + b * q + c * r + d * s for p, q, r, s in zip(*pts))


def turning_points(values: Sequence[float]) -> list[int]:
    """Indexes where a closed run of values stops rising or stops falling,
    from its highest round to its highest again."""
    top = max(range(len(values)), key=values.__getitem__)
    found, last, rising = [top], top, False
    for i in (*range(top + 1, len(values)), *range(top + 1)):
        step = values[i] - values[last]
        if (step < 0) if rising else (step > 0):
            found.append(last)
            rising = not rising
        if step:
            last = i
    return found + [top]


def ripples(contour: list[Segment]) -> list[tuple[Point, Point]]:
    """Pairs of neighbouring turning points of a smooth curve, on either axis,
    that differ by no more than a ripple. Turns at a corner are drawn."""
    pts, corner = [], []
    for i, seg in enumerate(contour):
        _, into = seg_dirs(contour[i - 1])
        out, _ = seg_dirs(seg)
        pts.append(seg[1][0])
        corner.append(None in (into, out) or _angle(into, out) > SMOOTH_DEG)
        if seg[0] == "C":
            pts += [cubic_at(seg[1], k / SAMPLES) for k in range(1, SAMPLES)]
            corner += [False] * (SAMPLES - 1)
    found = []
    for axis in (0, 1):
        turns = turning_points([p[axis] for p in pts])
        for a, b in zip(turns, turns[1:]):
            if (RIPPLE[0] < abs(pts[a][axis] - pts[b][axis]) < RIPPLE[1]
                    and not corner[a] and not corner[b]):
                found.append((pts[a], pts[b]))
    return found


def check_style(family: Family, style: str, font_dir: Path, source_dir: Path) -> list[str]:
    problems = []
    zone_list = zone_heights(family.design)
    font = TTFont(font_dir / f"{family.id}-{style}.ttf", recalcTimestamp=False)
    glyph_set = font.getGlyphSet()
    for name in font.getGlyphOrder():
        rec = DecomposingRecordingPen(glyph_set)
        glyph_set[name].draw(rec)
        if not rec.value:
            continue
        area = overlap_area(rec)
        if area > 4:
            problems.append(f"{name}: overlapping contours ({area:.0f} units²)")
        check_contours(name, contours_of(rec.value), zone_list, problems)
    font.close()

    reader = UFOReader(source_dir / f"{family.id}-{style}.ufo")
    ufo_glyphs = reader.getGlyphSet()
    for name in ufo_glyphs.keys():
        rec = RecordingPen()
        ufo_glyphs[name].draw(rec)
        for c in contours_of(rec.value):
            for kind, pts in c:
                if kind == "C" and cubic_extremes(*pts):
                    problems.append(f"{name} (UFO): curve from {pts[0]} to {pts[-1]} misses an extreme")
                    break
            for at in steps(c):
                problems.append(f"{name} (UFO): step at {at}")
            for a, b in ripples(c):
                problems.append(f"{name} (UFO): ripple from ({a[0]:.0f}, {a[1]:.0f}) "
                                f"to ({b[0]:.0f}, {b[1]:.0f})")
    return problems


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    add_family_option(parser)
    parser.add_argument("--font-dir", type=Path, default=MODULE / "fonts" / "ttf")
    parser.add_argument("--source-dir", type=Path, default=MODULE / "sources" / "ufo")
    parser.add_argument("--limit", type=int, default=40)
    args = parser.parse_args()
    failed = 0
    for family in chosen_families(args):
        print(f"{family.name} outline check")
        for style in family.styles:
            problems = check_style(family, style, args.font_dir, args.source_dir)
            glyphs = sorted({p.split(":")[0].split(" ")[0] for p in problems})
            status = "ok" if not problems else "FAIL"
            print(f"  [{status}] {style}: {len(problems)} problem(s) in {len(glyphs)} glyph(s)")
            for p in problems[: args.limit]:
                print(f"      {p}")
            failed += len(problems)
    print()
    if failed:
        print(f"FAILED: {failed} outline problem(s)")
        return 1
    print("PASS: outlines are merged, extreme-pointed and clean")
    return 0


if __name__ == "__main__":
    sys.exit(main())
