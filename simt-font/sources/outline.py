"""Simt outlines: one clean outline per glyph.

`finalize` takes a glyph's drawn primitives (strokes, rings, polygons, which
overlap freely) and returns the outline a type designer would draw: the union
of the primitives with no overlapping or self-intersecting contour, on-curve
points on every horizontal and vertical extreme with their handles flat,
integer coordinates, points near a vertical zone put on it, and no collinear
or degenerate segment. The UFO masters store these cubic outlines; TrueType
is derived from them with cu2qu by `draw_truetype`, the one conversion the
build and the source check share.
"""

from __future__ import annotations

import math

from collections.abc import Sequence

import pathops
from fontTools.pens.basePen import AbstractPen
from fontTools.pens.pointPen import AbstractPointPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.recordingPen import RecordingPen

from geom import (Contour, _cubic, _fit_cubic, contour_from_segments, cubic_extrema, draw_contours,
                  flatten, signed_area, split_cubic)

# Maximum distance between a cubic and its TrueType conversion, in font units.
CU2QU_MAX_ERR = 1.0
# A point closer than this to a vertical zone it does not sit on is moved onto it.
ZONE_SNAP = 3
Point = tuple[float, float]

# Lines and handles within this angle of each other are treated as one direction.
COLLINEAR_DEG = 0.6
# A line closer than this to horizontal or vertical is made exactly so.
AXIS_TAN = math.tan(math.radians(1.0))
# Curves that meet smoothly away from an extreme become one curve when a
# single cubic stays this close to them, in font units: the offset fitter
# splits wherever it must, and this takes back every split it did not need.
MERGE_TOL = 1.0
SMOOTH_COS = math.cos(math.radians(2.0))
AXIS_SIN = math.sin(math.radians(1.0))


def _to_skia(contours):
    path = pathops.Path()
    for c in contours:
        pts = c.pts
        if len(pts) < 3 or not any(p[2] for p in pts):
            continue
        area = signed_area(flatten(c))
        if abs(area) < 1e-6:
            continue
        segs = list(c.segments())
        # outer contours counter-clockwise, holes clockwise (y up)
        if (area > 0) == c.hole:
            segs = _reverse(segs)
        path.moveTo(*segs[0][1])
        for s in segs:
            if s[0] == "L":
                path.lineTo(*s[2])
            else:
                path.cubicTo(*s[2], *s[3], *s[4])
        path.close()
    return path


def _reverse(segs):
    out = []
    for s in reversed(segs):
        out.append(("L", s[2], s[1]) if s[0] == "L" else ("C", s[4], s[3], s[2], s[1]))
    return out


def _from_skia(path):
    rec = RecordingPen()
    path.draw(rec)
    contours, cur, start, pos = [], [], None, None
    for op, args in rec.value:
        if op == "moveTo":
            cur, start, pos = [], args[0], args[0]
        elif op == "lineTo":
            cur.append(("L", pos, args[0]))
            pos = args[0]
        elif op == "curveTo":
            cur.append(("C", pos, args[0], args[1], args[2]))
            pos = args[2]
        elif op == "qCurveTo":
            # pathops returns quadratics only for quadratic input; elevate them
            pts = [pos] + list(args)
            for i in range(1, len(pts) - 1):
                q0 = pts[i - 1] if i == 1 else _mid(pts[i - 1], pts[i])
                q2 = pts[i + 1] if i == len(pts) - 2 else _mid(pts[i], pts[i + 1])
                q1 = pts[i]
                cur.append(("C", q0, _lerp(q0, q1, 2 / 3), _lerp(q2, q1, 2 / 3), q2))
            pos = args[-1]
        elif op in ("closePath", "endPath"):
            if cur and math.dist(pos, start) > 1e-9:
                cur.append(("L", pos, start))
            if cur:
                contours.append(cur)
            cur = []
    return contours


def _mid(p, q):
    return ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)


def _lerp(p, q, t):
    return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)


def _seg_len(s):
    if s[0] == "L":
        return math.dist(s[1], s[2])
    return math.dist(s[1], s[2]) + math.dist(s[2], s[3]) + math.dist(s[3], s[4])


def _dir_out(s):
    """Unit direction a segment leaves its start point in."""
    for q in s[2:]:
        d = (q[0] - s[1][0], q[1] - s[1][1])
        l = math.hypot(*d)
        if l > 1e-6:
            return (d[0] / l, d[1] / l)
    return (0.0, 0.0)


def _dir_in(s):
    """Unit direction a segment arrives at its end point in."""
    end = s[-1]
    for q in reversed(s[1:-1]):
        d = (end[0] - q[0], end[1] - q[1])
        l = math.hypot(*d)
        if l > 1e-6:
            return (d[0] / l, d[1] / l)
    return (0.0, 0.0)


def _straighten(s):
    """A cubic whose handles lie on its chord is a line."""
    if s[0] != "C":
        return s
    p0, c1, c2, p3 = s[1:]
    dx, dy = p3[0] - p0[0], p3[1] - p0[1]
    l = math.hypot(dx, dy)
    if l < 1e-9:
        return s
    for c in (c1, c2):
        if abs((c[0] - p0[0]) * dy - (c[1] - p0[1]) * dx) / l > 0.2:
            return s
        u = ((c[0] - p0[0]) * dx + (c[1] - p0[1]) * dy) / (l * l)
        if not -0.01 <= u <= 1.01:
            return s
    return ("L", p0, p3)


def _split_extrema(segs):
    """Put an on-curve point on every extreme of every curve. An extreme that
    falls within a sliver of either end is left to `_smooth_extremes`."""
    out = []
    for s in segs:
        if s[0] != "C":
            out.append(s)
            continue
        rest, done = s[1:], 0.0
        for t in cubic_extrema(*s[1:], 0.02, 0.98):
            a, b = split_cubic(*rest, (t - done) / (1 - done))
            if _seg_len(("C",) + a) > 2.5 and _seg_len(("C",) + b) > 2.5:
                out.append(("C",) + a)
                rest, done = b, t
        out.append(("C",) + rest)
    return out


def _joinable(a, b):
    """True when curve b continues curve a smoothly at a point that is no extreme."""
    if a[0] != "C" or b[0] != "C":
        return False
    din, dout = _dir_in(a), _dir_out(b)
    if din[0] * dout[0] + din[1] * dout[1] < SMOOTH_COS:
        return False
    return abs(dout[0]) > AXIS_SIN and abs(dout[1]) > AXIS_SIN


def _chain_points(chain, n=16):
    pts = [chain[0][1]]
    for s in chain:
        pts += [_cubic(*s[1:], i / n) for i in range(1, n + 1)]
    return pts


def _to_polyline(q, pts):
    """Distance from q to the polyline through pts."""
    best = math.inf
    for a, b in zip(pts, pts[1:]):
        dx, dy = b[0] - a[0], b[1] - a[1]
        l2 = dx * dx + dy * dy
        u = 0.0 if l2 < 1e-12 else max(0.0, min(1.0, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2))
        best = min(best, math.dist(q, (a[0] + u * dx, a[1] + u * dy)))
    return best


def _overshoots(cub, by=0.5):
    """True when a cubic runs more than `by` past its ends on either axis."""
    p0, p3 = cub[0], cub[3]
    for t in cubic_extrema(*cub, 0.001, 0.999):
        q = _cubic(*cub, t)
        for ax in (0, 1):
            if not min(p0[ax], p3[ax]) - by <= q[ax] <= max(p0[ax], p3[ax]) + by:
                return True
    return False


def _fit_chain(chain):
    """One cubic for a smooth run of curves, or None when none stays close.
    An extreme within half a unit of the ends is a run's wobble, not its
    shape, and `_clamp_handles` takes it out."""
    p0, p3 = chain[0][1], chain[-1][4]
    t0 = _dir_out(chain[0])
    t3 = _dir_in(chain[-1])
    pts = _chain_points(chain)
    cub, err = _fit_cubic(pts, p0, p3, t0, (-t3[0], -t3[1]))
    if err > MERGE_TOL or _overshoots(cub):
        return None
    if any(_to_polyline(_cubic(*cub, i / 24), pts) > MERGE_TOL for i in range(1, 24)):
        return None
    return ("C",) + cub


def _as_curve(segs, i):
    """A short line that continues a curve smoothly, as a cubic the curve can
    absorb; `_straighten` makes it a line again if it stays alone."""
    s = segs[i]
    if s[0] != "L" or _seg_len(s) > 24:
        return s
    a, b = segs[i - 1], segs[(i + 1) % len(segs)]
    d = _dir_out(s)
    for nb, nd in ((a, _dir_in(a)), (b, _dir_out(b))):
        if nb[0] == "C" and nd[0] * d[0] + nd[1] * d[1] >= SMOOTH_COS:
            return ("C", s[1], _lerp(s[1], s[2], 1 / 3), _lerp(s[1], s[2], 2 / 3), s[2])
    return s


def _merge_smooth(segs):
    """Join runs of curves that one cubic draws as well (see MERGE_TOL)."""
    segs = [_as_curve(segs, i) for i in range(len(segs))]
    n = len(segs)
    k = next((i for i in range(n) if not _joinable(segs[i - 1], segs[i])), None)
    if n < 3 or k is None:
        return segs
    segs = segs[k:] + segs[:k]
    out, chain = [segs[0]], [segs[0]]
    for s in segs[1:]:
        if _joinable(out[-1], s):
            merged = _fit_chain(chain + [s])
            if merged is not None:
                out[-1] = merged
                chain.append(s)
                continue
        out.append(s)
        chain = [s]
    return [_straighten(s) for s in out]


def _merge_lines(segs):
    out = []
    for s in segs:
        if out and s[0] == "L" and out[-1][0] == "L":
            a, b = _dir_out(out[-1]), _dir_out(s)
            if a[0] * b[0] + a[1] * b[1] > math.cos(math.radians(COLLINEAR_DEG)):
                out[-1] = ("L", out[-1][1], s[2])
                continue
        out.append(s)
    if len(out) > 2 and out[0][0] == "L" and out[-1][0] == "L":
        a, b = _dir_out(out[-1]), _dir_out(out[0])
        if a[0] * b[0] + a[1] * b[1] > math.cos(math.radians(COLLINEAR_DEG)):
            out[0] = ("L", out[-1][1], out[0][2])
            out.pop()
    return out


def _chord(s):
    return math.dist(s[1], s[-1])


def _drop_tiny(segs, eps=3.5, size=_seg_len):
    """Remove segments smaller than eps, closing the gap at the next point."""
    out = [s for s in segs if size(s) >= eps]
    if len(out) < 2:
        return segs
    fixed = []
    for i, s in enumerate(out):
        prev_end = out[i - 1][-1]
        if math.dist(prev_end, s[1]) > 1e-9:
            s = (s[0], prev_end) + s[2:]
        fixed.append(s)
    return fixed


def _round_segs(segs, zones):
    """Integer coordinates; points near a zone go onto it; extreme handles stay flat."""

    def snap_y(y):
        if not zones or y in zones:
            return y
        near = min(zones, key=lambda z: abs(y - z))
        return near if abs(y - near) <= ZONE_SNAP else y

    # on-curve points first, so a handle can follow its point
    n = len(segs)
    ons = [s[1] for s in segs]
    new_on = []
    for p in ons:
        new_on.append((round(p[0]), round(snap_y(round(p[1])))))
    out = []
    for i, s in enumerate(segs):
        p0, p3 = new_on[i], new_on[(i + 1) % n]
        if s[0] == "L":
            out.append(("L", p0, p3))
            continue
        o0, o3 = s[1], s[4]
        c1 = (s[2][0] + p0[0] - o0[0], s[2][1] + p0[1] - o0[1])
        c2 = (s[3][0] + p3[0] - o3[0], s[3][1] + p3[1] - o3[1])
        c1, c2 = (round(c1[0]), round(c1[1])), (round(c2[0]), round(c2[1]))
        # a handle that was flat (or upright) with its point stays exactly so
        if abs(s[2][1] - o0[1]) < 0.5:
            c1 = (c1[0], p0[1])
        if abs(s[2][0] - o0[0]) < 0.5:
            c1 = (p0[0], c1[1])
        if abs(s[3][1] - o3[1]) < 0.5:
            c2 = (c2[0], p3[1])
        if abs(s[3][0] - o3[0]) < 0.5:
            c2 = (p3[0], c2[1])
        out.append(("C", p0, c1, c2, p3))
    # near-horizontal and near-vertical lines become exact
    for i, s in enumerate(out):
        if s[0] != "L":
            continue
        (x0, y0), (x1, y1) = s[1], s[2]
        # within a degree and a few units of the axis: the line was meant square
        if y0 != y1 and abs(y1 - y0) <= 3 and abs(y1 - y0) < abs(x1 - x0) * AXIS_TAN:
            out[i] = ("L", (x0, y0), (x1, y0))
            nxt = out[(i + 1) % n]
            out[(i + 1) % n] = (nxt[0], (x1, y0)) + nxt[2:]
        elif x0 != x1 and abs(x1 - x0) <= 3 and abs(x1 - x0) < abs(y1 - y0) * AXIS_TAN:
            out[i] = ("L", (x0, y0), (x0, y1))
            nxt = out[(i + 1) % n]
            out[(i + 1) % n] = (nxt[0], (x0, y1)) + nxt[2:]
    return [s for s in out if not (s[0] == "L" and s[1] == s[2])
            and not (s[0] == "C" and s[1] == s[2] == s[3] == s[4])]


def _clamp_handles(seg):
    """Keep a curve between its ends on any axis it would otherwise overshoot.

    Splitting puts a point on every real extreme; what overshoots after
    rounding is a sliver a unit or two past a short curve's end, which the
    handles are pulled back to remove."""
    if seg[0] != "C":
        return seg
    p0, c1, c2, p3 = seg[1:]
    pts = [list(c1), list(c2)]
    for ax in (0, 1):
        lo, hi = sorted((p0[ax], p3[ax]))
        ext = cubic_extrema(p0, c1, c2, p3, 0.001, 0.999)
        over = False
        for t in ext:
            v = _cubic(p0, c1, c2, p3, t)[ax]
            if v < lo - 0.5 or v > hi + 0.5:
                over = True
        if over:
            for q in pts:
                q[ax] = min(max(q[ax], lo), hi)
    return ("C", p0, tuple(pts[0]), tuple(pts[1]), p3)


def _smooth_extremes(segs):
    """Where two curves meet smoothly at a near-extreme, make both handles exact."""
    n = len(segs)
    for i in range(n):
        a, b = segs[i], segs[(i + 1) % n]
        if a[0] != "C" or b[0] != "C":
            continue
        p = a[4]
        h_in, h_out = a[3], b[2]
        din = (p[0] - h_in[0], p[1] - h_in[1])
        dout = (h_out[0] - p[0], h_out[1] - p[1])
        li, lo = math.hypot(*din), math.hypot(*dout)
        if li < 1e-6 or lo < 1e-6:
            continue
        cos = (din[0] * dout[0] + din[1] * dout[1]) / (li * lo)
        if cos < math.cos(math.radians(4)):
            continue
        if abs(din[1]) / li < 0.07 and abs(dout[1]) / lo < 0.07:
            segs[i] = ("C", a[1], a[2], (a[3][0], p[1]), p)
            segs[(i + 1) % n] = ("C", p, (b[2][0], p[1]), b[3], b[4])
        elif abs(din[0]) / li < 0.07 and abs(dout[0]) / lo < 0.07:
            segs[i] = ("C", a[1], a[2], (p[0], a[3][1]), p)
            segs[(i + 1) % n] = ("C", p, (p[0], b[2][1]), b[3], b[4])
    return segs


def _start_low_left(segs):
    """Start each contour at its lowest, then leftmost, on-curve point."""
    k = min(range(len(segs)), key=lambda i: (segs[i][1][1], segs[i][1][0]))
    return segs[k:] + segs[:k]


def _depths(contours):
    """Nesting depth of each contour (0 = outermost)."""
    polys = [flatten(contour_from_segments(c), 8) for c in contours]
    out = []
    for i in range(len(contours)):
        q = _inner_point(polys[i])
        d = 0
        for j, poly in enumerate(polys):
            if j != i and _inside(q, poly):
                d += 1
        out.append(d)
    return out


def _inner_point(poly):
    """A point just inside a polygon: nudge an edge midpoint along its normal."""
    area = signed_area(poly)
    best = max(range(len(poly)), key=lambda i: math.dist(poly[i], poly[(i + 1) % len(poly)]))
    a, b = poly[best], poly[(best + 1) % len(poly)]
    m = _mid(a, b)
    dx, dy = b[0] - a[0], b[1] - a[1]
    l = math.hypot(dx, dy) or 1.0
    n = (-dy / l, dx / l) if area > 0 else (dy / l, -dx / l)
    return (m[0] + n[0] * 0.05, m[1] + n[1] * 0.05)


def _inside(q, poly):
    x, y = q
    c = False
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        if (y0 > y) != (y1 > y):
            if x < x0 + (y - y0) * (x1 - x0) / (y1 - y0):
                c = not c
    return c


def finalize(contours: Sequence[Contour], zones: Sequence[float] = ()) -> list[Contour]:
    """Merge drawn primitives into one clean outline (see module docstring)."""
    if not contours:
        return []
    merged = pathops.simplify(_to_skia(contours), fix_winding=True)
    raw = _from_skia(merged)
    cleaned = []
    for segs in raw:
        segs = [_straighten(s) for s in segs]
        segs = _split_extrema(segs)
        segs = _drop_tiny(segs)
        segs = _merge_lines(segs)
        segs = _merge_smooth(segs)
        if len(segs) < 2:
            continue
        segs = _round_segs(segs, zones)
        # by its ends: a curve that stops where it started is a sliver of the
        # merge, however far its handles reach
        segs = _drop_tiny(segs, 3.0, _chord)
        segs = _merge_lines(segs)
        segs = _smooth_extremes(segs)
        segs = [_clamp_handles(sg) for sg in segs]
        if len(segs) < 2 or abs(signed_area(flatten(contour_from_segments(segs), 8))) < 4:
            continue
        cleaned.append(_start_low_left(segs))
    depths = _depths(cleaned)
    out = []
    for segs, d in sorted(zip(cleaned, depths), key=lambda x: (x[1], x[0][0][1][0], x[0][0][1][1])):
        hole = d % 2 == 1
        area = signed_area(flatten(contour_from_segments(segs), 8))
        if (area > 0) == hole:
            segs = _start_low_left(_reverse(segs))
        out.append(contour_from_segments(segs, hole))
    return out


def is_smooth(p_in: Point, p: Point, p_out: Point, deg: float = 2.0) -> bool:
    """True when the handles either side of p leave it in one direction."""
    din = (p[0] - p_in[0], p[1] - p_in[1])
    dout = (p_out[0] - p[0], p_out[1] - p[1])
    li, lo = math.hypot(*din), math.hypot(*dout)
    if li < 1e-6 or lo < 1e-6:
        return False
    return (din[0] * dout[0] + din[1] * dout[1]) / (li * lo) > math.cos(math.radians(deg))


def draw_points(contours: Sequence[Contour], point_pen: AbstractPointPen) -> None:
    """Write cubic contours to a point pen, marking smooth points (UFO masters)."""
    for c in contours:
        pts = c.pts
        n = len(pts)
        point_pen.beginPath()
        for i, (x, y, on) in enumerate(pts):
            if not on:
                point_pen.addPoint((x, y))
                continue
            prev, nxt = pts[i - 1], pts[(i + 1) % n]
            seg_type = "curve" if not prev[2] else "line"
            smooth = is_smooth(prev[:2], (x, y), nxt[:2]) and not (prev[2] and nxt[2])
            point_pen.addPoint((x, y), segmentType=seg_type, smooth=smooth)
        point_pen.endPath()


def draw_truetype(contours: Sequence[Contour], pen: AbstractPen) -> None:
    """Draw cubic contours as TrueType quadratics, clockwise, into a segment pen."""
    draw_contours(Cu2QuPen(pen, CU2QU_MAX_ERR, reverse_direction=True), contours)
