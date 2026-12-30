"""Simt geometry engine.

A glyph is drawn from centre-line strokes, polygons and elliptical rings. A
stroke is drawn with an elliptical nib: its thickness depends on its direction,
so one nib gives a vertical stem its full weight and a horizontal its lighter
one, in every letter alike. Each primitive is a closed contour of lines and
cubic Beziers; `outline.finalize` merges a glyph's primitives into one outline
with no overlaps and points on its extremes before anything is written.

Contour points are (x, y, on) with cubic semantics: between two on-curve points
there are either no off-curve points (a line) or exactly two (a cubic).
"""
from __future__ import annotations

import math
from collections.abc import Iterator, Sequence
from typing import TYPE_CHECKING, Optional, Union

if TYPE_CHECKING:
    from fontTools.pens.basePen import AbstractPen

# A point, and a contour point: x, y and whether it lies on the curve.
Point = tuple[float, float]
OnPoint = tuple[float, float, Optional[bool]]
# A segment: ("L", p0, p1) or ("C", p0, c1, c2, p3).
Segment = tuple
# A stroke end: "butt", "round", ("cut", degrees) or ("tilt", degrees).
Cap = Union[str, tuple[str, float]]

# How far a corner's point may stand from the centre line, in half widths;
# past it the corner is drawn blunt.
MITER_LIMIT = 1.6
# Largest distance, in font units, between a fitted offset curve and the true
# offset of the centre line.
FIT_TOL = 0.9
KAPPA = 0.5523  # cubic handle ratio of a quarter circle


# ---------------------------------------------------------------- Bezier math

def _norm(v):
    l = math.hypot(v[0], v[1])
    return (v[0] / l, v[1] / l) if l > 1e-12 else (0.0, 0.0)


def _lerp(p, q, t):
    return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)


def _cubic(p0, p1, p2, p3, t):
    mt = 1 - t
    a, b, c, d = mt ** 3, 3 * mt * mt * t, 3 * mt * t * t, t ** 3
    return (a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
            a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1])


def _cubic_d(p0, p1, p2, p3, t):
    mt = 1 - t
    a, b, c = 3 * mt * mt, 6 * mt * t, 3 * t * t
    return (a * (p1[0] - p0[0]) + b * (p2[0] - p1[0]) + c * (p3[0] - p2[0]),
            a * (p1[1] - p0[1]) + b * (p2[1] - p1[1]) + c * (p3[1] - p2[1]))


def split_cubic(p0: Point, p1: Point, p2: Point, p3: Point,
                t: float) -> tuple[tuple[Point, ...], tuple[Point, ...]]:
    """De Casteljau split: two cubics, (p0, a, b, m) and (m, c, d, p3)."""
    a, bc, d = _lerp(p0, p1, t), _lerp(p1, p2, t), _lerp(p2, p3, t)
    b, c = _lerp(a, bc, t), _lerp(bc, d, t)
    m = _lerp(b, c, t)
    return (p0, a, b, m), (m, c, d, p3)


def _quad_roots(a, b, c):
    if abs(a) < 1e-12:
        return [] if abs(b) < 1e-12 else [-c / b]
    disc = b * b - 4 * a * c
    if disc < 0:
        return []
    r = math.sqrt(disc)
    return [(-b - r) / (2 * a), (-b + r) / (2 * a)]


def cubic_extrema(p0: Point, p1: Point, p2: Point, p3: Point, lo: float = 1e-3,
                  hi: float = 1 - 1e-3) -> list[float]:
    """Parameters in (lo, hi) where the cubic's x or y derivative is zero."""
    ts = []
    for i in (0, 1):
        a = -p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]
        b = 2 * (p0[i] - 2 * p1[i] + p2[i])
        c = p1[i] - p0[i]
        ts += [t for t in _quad_roots(3 * a, 3 * b, 3 * c) if lo < t < hi]
    return sorted(set(round(t, 9) for t in ts))


# ---------------------------------------------------------------- centre lines

def _seg_point(s, t):
    if s[0] == "L":
        return _lerp(s[1], s[2], t)
    return _cubic(*s[1:], t)


def _seg_deriv(s, t):
    if s[0] == "L":
        return (s[2][0] - s[1][0], s[2][1] - s[1][1])
    d = _cubic_d(*s[1:], t)
    if math.hypot(*d) < 1e-6:
        # a handle that sits on its point: look along the hull instead
        p0, p1, p2, p3 = s[1:]
        d = (p2[0] - p0[0], p2[1] - p0[1]) if t < 0.5 else (p3[0] - p1[0], p3[1] - p1[1])
        if math.hypot(*d) < 1e-6:
            d = (p3[0] - p0[0], p3[1] - p0[1])
    return d


def _seg_split(s, t):
    if s[0] == "L":
        m = _lerp(s[1], s[2], t)
        return ("L", s[1], m), ("L", m, s[2])
    a, b = split_cubic(*s[1:], t)
    return ("C",) + a, ("C",) + b


class Path:
    """A centre-line path made of line and cubic segments."""

    def __init__(self, start: Point) -> None:
        self.start = tuple(start)
        self.segs = []
        self.cur = tuple(start)

    def L(self, p: Point) -> Path:
        p = tuple(p)
        if math.dist(p, self.cur) > 1e-9:
            self.segs.append(("L", self.cur, p))
        self.cur = p
        return self

    def C(self, c1: Point, c2: Point, p: Point) -> Path:
        p = tuple(p)
        self.segs.append(("C", self.cur, tuple(c1), tuple(c2), p))
        self.cur = p
        return self

    def samples(self, step: float = 8.0) -> list[Point]:
        """Points along the path, roughly `step` units apart."""
        pts = [self.start]
        for s in self.segs:
            n = max(2, int(math.ceil(_seg_len(s) / step)))
            pts += [_seg_point(s, i / n) for i in range(1, n + 1)]
        return pts

    def length(self) -> float:
        return sum(_seg_len(s) for s in self.segs)


# A quarter turn that passes its own end by more than TURN_OVER units has the
# handle at fault pulled back to TURN_REACH of the turn's height or width: at
# the whole of it the curve would flatten out before the node.
TURN_OVER, TURN_REACH = 1.0, 0.88


def _overshoot(p0: Point, p1: Point, p2: Point, p3: Point) -> float:
    """How far a cubic reaches past its own ends, on either axis."""
    past = 0.0
    for t in cubic_extrema(p0, p1, p2, p3):
        for v, a, b in zip(_cubic(p0, p1, p2, p3, t), p0, p3):
            past = max(past, min(a, b) - v, v - max(a, b))
    return past


def spline(nodes: Sequence[tuple[float, ...]], tension: float = 1.0) -> Path:
    """A smooth centre line through nodes (x, y, angle) or (x, y, angle, t).

    Each node fixes the direction (degrees) the line passes through it, so
    consecutive segments always meet tangent to each other. Handle lengths
    follow the circular arc that leaves and arrives at those angles, times
    the tension (the node's own t, if given, for the handles either side of
    it): above 1 squares a curve towards a superellipse, below 1 slackens it.

    On a quarter turn (a level node and an upright one) the arc's length
    alone overshoots a turn much wider than it is tall: the line would dip
    past the node and come back to it, and a bowl get two bottoms. There the
    handle stops short of the far node's own height or width.
    """
    def unit(a):
        r = math.radians(a)
        return (math.cos(r), math.sin(r))

    p = Path(nodes[0][:2])
    for n0, n1 in zip(nodes, nodes[1:]):
        p0, p1 = n0[:2], n1[:2]
        d0, d1 = unit(n0[2]), unit(n1[2])
        chord = math.dist(p0, p1)
        if chord < 1e-9:
            continue
        c = ((p1[0] - p0[0]) / chord, (p1[1] - p0[1]) / chord)
        t0 = n0[3] if len(n0) > 3 else tension
        t1 = n1[3] if len(n1) > 3 else tension

        def ratio(d):
            th = math.acos(max(-1.0, min(1.0, d[0] * c[0] + d[1] * c[1])))
            if th < 1e-4:
                return 1 / 3
            return (2 / 3) * math.tan(th / 2) / math.sin(th)
        h0 = chord * ratio(d0) * t0
        h1 = chord * ratio(d1) * t1

        def handles():
            return ((p0[0] + d0[0] * h0, p0[1] + d0[1] * h0),
                    (p1[0] - d1[0] * h1, p1[1] - d1[1] * h1))
        square = min(abs(d0[0]), abs(d0[1])) < 1e-6 and abs(d0[0] * d1[0] + d0[1] * d1[1]) < 1e-6
        if square and _overshoot(p0, *handles(), p1) > TURN_OVER:
            r0, r1 = (abs(c[0] * d[0] + c[1] * d[1]) * chord for d in (d0, d1))
            h0 = TURN_REACH * r0 if h0 > r0 else h0
            h1 = TURN_REACH * r1 if h1 > r1 else h1
        p.C(*handles(), p1)
    return p


def _seg_len(s, n=24):
    if s[0] == "L":
        return math.dist(s[1], s[2])
    pts = [_seg_point(s, i / n) for i in range(n + 1)]
    return sum(math.dist(pts[i], pts[i + 1]) for i in range(n))


def _split_at_extrema(segs):
    """Cut cubics where their tangent turns horizontal or vertical, so each
    offset is fitted between extremes and its points land on them."""
    out = []
    for s in segs:
        if s[0] != "C":
            out.append(s)
            continue
        ts = [t for t in cubic_extrema(*s[1:], 0.04, 0.96)]
        rest, done = s, 0.0
        for t in ts:
            a, rest = _seg_split(rest, (t - done) / (1 - done))
            out.append(a)
            done = t
        out.append(rest)
    return out


# ---------------------------------------------------------------- contours

class Contour:
    """Closed contour: list of (x, y, on) with cubic semantics."""

    def __init__(self, pts: list[OnPoint], hole: bool = False) -> None:
        self.pts = pts
        self.hole = hole

    def segments(self) -> Iterator[Segment]:
        """Yield ('L', p0, p1) and ('C', p0, c1, c2, p3) around the contour."""
        pts = self.pts
        n = len(pts)
        k = next((i for i, p in enumerate(pts) if p[2]), None)
        if k is None:
            raise ValueError("contour without an on-curve point")
        seq = pts[k:] + pts[:k] + [pts[k]]
        i = 0
        while i < n:
            p0 = seq[i][:2]
            if seq[i + 1][2]:
                yield ("L", p0, seq[i + 1][:2])
                i += 1
            else:
                yield ("C", p0, seq[i + 1][:2], seq[i + 2][:2], seq[i + 3][:2])
                i += 3


def contour_from_segments(segs: Sequence[Segment], hole: bool = False) -> Contour:
    pts = []
    for s in segs:
        if not pts:
            pts.append((s[1][0], s[1][1], True))
        if s[0] == "L":
            pts.append((s[2][0], s[2][1], True))
        else:
            pts += [(s[2][0], s[2][1], False), (s[3][0], s[3][1], False), (s[4][0], s[4][1], True)]
    if len(pts) > 1 and math.dist(pts[0][:2], pts[-1][:2]) < 1e-9:
        pts.pop()
    return Contour(pts, hole)


def _reverse_segs(segs):
    out = []
    for s in reversed(segs):
        if s[0] == "L":
            out.append(("L", s[2], s[1]))
        else:
            out.append(("C", s[4], s[3], s[2], s[1]))
    return out


# ---------------------------------------------------------------- the nib

class Nib:
    """An elliptical nib: `w` wide (the thickness of a vertical stroke),
    `w * ratio` tall (the thickness of a horizontal one), turned by `angle`."""

    def __init__(self, w: float, ratio: float = 1.0, angle: float = 0.0) -> None:
        self.a = w / 2
        self.b = w * ratio / 2
        r = math.radians(angle)
        self.ca, self.sa = math.cos(r), math.sin(r)

    def offset(self, nx: float, ny: float, scale: float = 1.0) -> Point:
        """The nib's edge point facing the unit normal (nx, ny)."""
        lx = nx * self.ca + ny * self.sa
        ly = -nx * self.sa + ny * self.ca
        a, b = self.a * scale, self.b * scale
        h = math.sqrt((a * lx) ** 2 + (b * ly) ** 2) or 1e-12
        px, py = a * a * lx / h, b * b * ly / h
        return (px * self.ca - py * self.sa, px * self.sa + py * self.ca)


def _fit_cubic(pts, p0, p3, t0, t3):
    """Least-squares cubic through sampled pts with fixed ends and end tangents."""
    n = len(pts)
    d = [0.0]
    for i in range(1, n):
        d.append(d[-1] + math.dist(pts[i - 1], pts[i]))
    total = d[-1] or 1.0
    u = [x / total for x in d]
    chord = math.dist(p0, p3)
    for _ in range(4):
        c00 = c01 = c11 = x0 = x1 = 0.0
        for ui, q in zip(u, pts):
            mt = 1 - ui
            b0, b1, b2, b3 = mt ** 3, 3 * mt * mt * ui, 3 * mt * ui * ui, ui ** 3
            a1 = (t0[0] * b1, t0[1] * b1)
            a2 = (t3[0] * b2, t3[1] * b2)
            c00 += a1[0] * a1[0] + a1[1] * a1[1]
            c01 += a1[0] * a2[0] + a1[1] * a2[1]
            c11 += a2[0] * a2[0] + a2[1] * a2[1]
            tmp = (q[0] - (p0[0] * (b0 + b1) + p3[0] * (b2 + b3)),
                   q[1] - (p0[1] * (b0 + b1) + p3[1] * (b2 + b3)))
            x0 += a1[0] * tmp[0] + a1[1] * tmp[1]
            x1 += a2[0] * tmp[0] + a2[1] * tmp[1]
        det = c00 * c11 - c01 * c01
        if abs(det) > 1e-9:
            al = (x0 * c11 - c01 * x1) / det
            ar = (c00 * x1 - c01 * x0) / det
        else:
            al = ar = chord / 3
        if al < chord * 0.01 or ar < chord * 0.01 or al > chord * 2 or ar > chord * 2:
            al = ar = chord / 3
        c1 = (p0[0] + t0[0] * al, p0[1] + t0[1] * al)
        c2 = (p3[0] + t3[0] * ar, p3[1] + t3[1] * ar)
        # Newton step on each parameter towards its sample
        nu = []
        for ui, q in zip(u, pts):
            pt = _cubic(p0, c1, c2, p3, ui)
            d1 = _cubic_d(p0, c1, c2, p3, ui)
            mt = 1 - ui
            d2 = (6 * mt * (c2[0] - 2 * c1[0] + p0[0]) + 6 * ui * (p3[0] - 2 * c2[0] + c1[0]),
                  6 * mt * (c2[1] - 2 * c1[1] + p0[1]) + 6 * ui * (p3[1] - 2 * c2[1] + c1[1]))
            num = (pt[0] - q[0]) * d1[0] + (pt[1] - q[1]) * d1[1]
            den = d1[0] ** 2 + d1[1] ** 2 + (pt[0] - q[0]) * d2[0] + (pt[1] - q[1]) * d2[1]
            nu.append(min(1.0, max(0.0, ui - num / den)) if abs(den) > 1e-12 else ui)
        u = nu
    err = max(math.dist(_cubic(p0, c1, c2, p3, ui), q) for ui, q in zip(u, pts))
    return (p0, c1, c2, p3), err


def _fit_offset(fn, t0, t1, depth=0):
    """Fit the offset curve fn(t) on [t0, t1] with cubics; returns segments."""
    p0, p3 = fn(t0), fn(t1)
    h = (t1 - t0) * 1e-3
    d0 = _norm((fn(t0 + h)[0] - p0[0], fn(t0 + h)[1] - p0[1]))
    d3 = _norm((fn(t1 - h)[0] - p3[0], fn(t1 - h)[1] - p3[1]))
    n = 18
    pts = [fn(t0 + (t1 - t0) * i / n) for i in range(n + 1)]
    # a straight run stays a line
    if all(_dist_to_line(q, p0, p3) < 0.05 for q in pts):
        return [("L", p0, p3)]
    if d0 == (0.0, 0.0) or d3 == (0.0, 0.0):
        d0 = _norm((p3[0] - p0[0], p3[1] - p0[1]))
        d3 = (-d0[0], -d0[1])
    cub, err = _fit_cubic(pts, p0, p3, d0, d3)
    if err > FIT_TOL and depth < 6:
        tm = (t0 + t1) / 2
        return _fit_offset(fn, t0, tm, depth + 1) + _fit_offset(fn, tm, t1, depth + 1)
    return [("C",) + cub]


def _dist_to_line(q, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    l = math.hypot(dx, dy)
    if l < 1e-9:
        return math.dist(q, a)
    return abs((q[0] - a[0]) * dy - (q[1] - a[1]) * dx) / l


def _smooth(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def _profile_fn(w, w_end, taper_from, profile):
    """Width scale as a function of the fraction of path length."""
    if profile:
        knots = sorted(profile)

        def f(u):
            if u <= knots[0][0]:
                return knots[0][1]
            for (u0, s0), (u1, s1) in zip(knots, knots[1:]):
                if u <= u1:
                    return s0 + (s1 - s0) * _smooth((u - u0) / ((u1 - u0) or 1))
            return knots[-1][1]
        return f
    if w_end is None:
        return lambda u: 1.0
    k = w_end / w

    def g(u):
        if u <= taper_from:
            return 1.0
        return 1.0 + (k - 1.0) * _smooth((u - taper_from) / ((1 - taper_from) or 1))
    return g


def _cap_cut(segs, end_pt, forward, cut_dir):
    """Trim or extend a side so it ends on the line through end_pt along cut_dir."""
    sgn = 1 if (cut_dir[0] * forward[1] - cut_dir[1] * forward[0]) > 0 else -1

    def g(p):
        return sgn * (cut_dir[0] * (p[1] - end_pt[1]) - cut_dir[1] * (p[0] - end_pt[0]))

    last = segs[-1]
    q = last[-1]
    if abs(g(q)) < 0.05:
        return segs
    if g(q) > 0:
        # the side runs past the cut: trim it back to the crossing
        for i in range(len(segs) - 1, -1, -1):
            s = segs[i]
            if g(s[1]) <= 0:
                lo, hi = 0.0, 1.0
                for _ in range(40):
                    mid = (lo + hi) / 2
                    if g(_seg_point(s, mid)) > 0:
                        hi = mid
                    else:
                        lo = mid
                a, _ = _seg_split(s, (lo + hi) / 2)
                return segs[:i] + [a]
        return segs
    # the side stops short: run on along its own tangent to the cut
    d = _norm(_seg_deriv(last, 1.0))
    den = cut_dir[0] * d[1] - cut_dir[1] * d[0]
    if abs(den) < 1e-6:
        return segs
    t = (cut_dir[0] * (q[1] - end_pt[1]) - cut_dir[1] * (q[0] - end_pt[0])) / -den
    reach = math.dist(q, end_pt)
    if not 0 < t <= 2.5 * reach:
        # the side runs nearly along the cut: meet it square instead
        n = (-cut_dir[1], cut_dir[0])
        k = (q[0] - end_pt[0]) * n[0] + (q[1] - end_pt[1]) * n[1]
        hit = (q[0] - n[0] * k, q[1] - n[1] * k)
    else:
        hit = (q[0] + d[0] * t, q[1] + d[1] * t)
    return segs + [("L", q, hit)]


def _cut_dir(cap, forward):
    """Direction of an end cut. ('cut', a): a line at a degrees from the
    horizontal. ('tilt', d): square to the stroke's own direction at that end,
    turned d degrees counter-clockwise, so a curved terminal stays close to
    square however the curve arrives."""
    kind, a = cap
    if kind == "tilt":
        a = math.degrees(math.atan2(forward[1], forward[0])) + 90 + a
    return (math.cos(math.radians(a)), math.sin(math.radians(a)))


def stroke(path: Path, w: float, w_end: Optional[float] = None, taper_from: float = 0.0,
           cap_start: Cap = "butt", cap_end: Cap = "butt", ratio: float = 1.0, angle: float = 0.0,
           profile: Optional[Sequence[tuple[float, float]]] = None,
           miter_limit: float = MITER_LIMIT) -> list[Contour]:
    """Expand an open centre-line path into closed outlines.

    w: nib width, the thickness of a vertical stroke. ratio: the nib's height
    over its width, so a horizontal stroke is `w * ratio` thick. w_end and
    taper_from: the width eases from w to w_end, starting at that fraction of
    the length. profile: [(fraction, scale), ...] eased width scale instead.
    cap_start / cap_end: 'butt', 'round', ('cut', degrees) for an end cut
    along a line at that angle from the horizontal, or ('tilt', degrees) for
    a cut that many degrees off square to the stroke. miter_limit: see
    MITER_LIMIT; at 1 every corner is blunt.
    """
    nib = Nib(w, ratio, angle)
    segs = _split_at_extrema(path.segs)
    if not segs:
        return []
    lens = [_seg_len(s) for s in segs]
    total = sum(lens) or 1.0
    starts = [sum(lens[:i]) for i in range(len(segs))]
    scale_at = _profile_fn(w, w_end, taper_from, profile)
    # cumulative length within each segment, sampled, for the width profile
    tables = []
    for s, l0 in zip(segs, starts):
        n = 24
        pts = [_seg_point(s, i / n) for i in range(n + 1)]
        acc = [0.0]
        for i in range(n):
            acc.append(acc[-1] + math.dist(pts[i], pts[i + 1]))
        tables.append((l0, acc))

    def frac(i, t):
        l0, acc = tables[i]
        x = t * 24
        k = min(23, int(x))
        return (l0 + acc[k] + (acc[k + 1] - acc[k]) * (x - k)) / total

    def side_fn(i, sign):
        s = segs[i]

        def fn(t):
            p = _seg_point(s, t)
            d = _norm(_seg_deriv(s, t))
            o = nib.offset(-d[1], d[0], scale_at(frac(i, t)))
            return (p[0] + sign * o[0], p[1] + sign * o[1])
        return fn

    # split into smooth pieces at corners
    pieces, cur = [], [0]
    for i in range(1, len(segs)):
        a = _norm(_seg_deriv(segs[i - 1], 1.0))
        b = _norm(_seg_deriv(segs[i], 0.0))
        if a[0] * b[0] + a[1] * b[1] < math.cos(math.radians(3)):
            pieces.append(cur)
            cur = []
        cur.append(i)
    pieces.append(cur)

    out = []
    for pi, idx in enumerate(pieces):
        left, right = [], []
        for i in idx:
            left += _fit_offset(side_fn(i, 1), 0.0, 1.0)
            right += _fit_offset(side_fn(i, -1), 0.0, 1.0)
        first, last = segs[idx[0]], segs[idx[-1]]
        p_start, p_end = first[1], last[-1]
        f_end = _norm(_seg_deriv(last, 1.0))
        f_start = _norm(_seg_deriv(first, 0.0))
        if pi == len(pieces) - 1 and isinstance(cap_end, tuple):
            cd = _cut_dir(cap_end, f_end)
            left = _cap_cut(left, p_end, f_end, cd)
            right = _cap_cut(right, p_end, f_end, cd)
        if pi == 0 and isinstance(cap_start, tuple):
            back = (-f_start[0], -f_start[1])
            cd = _cut_dir(cap_start, back)
            left = _reverse_segs(_cap_cut(_reverse_segs(left), p_start, back, cd))
            right = _reverse_segs(_cap_cut(_reverse_segs(right), p_start, back, cd))
        ring_segs = list(left)
        ring_segs.append(("L", left[-1][-1], right[-1][-1]))
        ring_segs += _reverse_segs(right)
        ring_segs.append(("L", right[0][1], left[0][1]))
        ring_segs = [s for s in ring_segs if not (s[0] == "L" and math.dist(s[1], s[2]) < 1e-6)]
        out.append(contour_from_segments(ring_segs))
        # join wedge to the next piece
        if pi < len(pieces) - 1:
            nxt = segs[pieces[pi + 1][0]]
            c = p_end
            d1, d2 = f_end, _norm(_seg_deriv(nxt, 0.0))
            turn = d1[0] * d2[1] - d1[1] * d2[0]
            sc = scale_at(frac(idx[-1], 1.0))
            sign = -1 if turn > 0 else 1  # outer side: right for a left turn
            o1 = nib.offset(-d1[1], d1[0], sc)
            o2 = nib.offset(-d2[1], d2[0], sc)
            q1 = (c[0] + sign * o1[0], c[1] + sign * o1[1])
            q2 = (c[0] + sign * o2[0], c[1] + sign * o2[1])
            pts = [c, q1]
            den = d1[0] * d2[1] - d1[1] * d2[0]
            if abs(den) > 1e-6:
                t = ((q2[0] - q1[0]) * d2[1] - (q2[1] - q1[1]) * d2[0]) / den
                m = (q1[0] + d1[0] * t, q1[1] + d1[1] * t)
                hw = max(math.hypot(*o1), math.hypot(*o2))
                if 0 < t and math.dist(m, c) <= miter_limit * hw:
                    pts.append(m)
            pts.append(q2)
            out += poly(*pts)
    if cap_start == "round":
        out += _nib_disc(nib, path.start, scale_at(0.0))
    if cap_end == "round":
        out += _nib_disc(nib, path.cur, scale_at(1.0))
    return out


def _nib_disc(nib, p, sc):
    a, b = nib.a * sc, nib.b * sc
    ang = math.degrees(math.atan2(nib.sa, nib.ca))
    return [Contour(ellipse(p[0], p[1], a, b, ang))]


# ---------------------------------------------------------------- shapes

def _arc_segs(cx, cy, rx, ry, a0, a1, rot=0.0):
    """Elliptical arc from parametric angle a0 to a1 (degrees) as cubics,
    split at every quarter so its points fall on the ellipse's extremes."""
    cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))

    def P(a):
        x, y = rx * math.cos(a), ry * math.sin(a)
        return (cx + x * cr - y * sr, cy + x * sr + y * cr)

    def D(a):
        x, y = -rx * math.sin(a), ry * math.cos(a)
        return (x * cr - y * sr, x * sr + y * cr)

    step = 1 if a1 >= a0 else -1
    cuts = [a0]
    q = (math.floor(a0 / 90) + 1) * 90 if step > 0 else (math.ceil(a0 / 90) - 1) * 90
    while (q < a1 - 1e-6) if step > 0 else (q > a1 + 1e-6):
        if abs(q - a0) > 1e-6:
            cuts.append(q)
        q += 90 * step
    cuts.append(a1)
    out = []
    for u, v in zip(cuts, cuts[1:]):
        ra, rb = math.radians(u), math.radians(v)
        k = 4 / 3 * math.tan((rb - ra) / 4)
        p0, p3 = P(ra), P(rb)
        d0, d3 = D(ra), D(rb)
        out.append(("C", p0, (p0[0] + k * d0[0], p0[1] + k * d0[1]),
                    (p3[0] - k * d3[0], p3[1] - k * d3[1]), p3))
    return out


def ellipse(cx: float, cy: float, rx: float, ry: float, rot: float = 0.0) -> list[OnPoint]:
    """Closed ellipse as four cubic quarters, starting at angle 0."""
    return contour_from_segments(_arc_segs(cx, cy, rx, ry, 0, 360, rot)).pts


def superellipse(cx: float, cy: float, rx: float, ry: float, k: float = KAPPA,
                 rot: float = 0.0) -> list[OnPoint]:
    """Closed ellipse-like contour whose four handles are `k` of each radius."""
    cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))

    def R(x, y):
        return (cx + x * cr - y * sr, cy + x * sr + y * cr, None)
    E, N, W, S = (rx, 0), (0, ry), (-rx, 0), (0, -ry)
    raw = [
        (E, (rx, k * ry), (k * rx, ry), N),
        (N, (-k * rx, ry), (-rx, k * ry), W),
        (W, (-rx, -k * ry), (-k * rx, -ry), S),
        (S, (k * rx, -ry), (rx, -k * ry), E),
    ]
    pts = []
    for p0, c1, c2, _ in raw:
        pts.append((R(*p0)[0], R(*p0)[1], True))
        pts.append((R(*c1)[0], R(*c1)[1], False))
        pts.append((R(*c2)[0], R(*c2)[1], False))
    return pts


def ring(cx: float, cy: float, rxo: float, ryo: float, rxi: float, ryi: float,
         n: Optional[int] = None, rot: float = 0.0, k: float = KAPPA,
         ki: Optional[float] = None) -> list[Contour]:
    """Elliptical ring: outer contour and inner hole."""
    res = [Contour(superellipse(cx, cy, rxo, ryo, k, rot))]
    if rxi > 0 and ryi > 0:
        res.append(Contour(superellipse(cx, cy, rxi, ryi, k if ki is None else ki, rot), hole=True))
    return res


def disc(cx: float, cy: float, rx: float, ry: Optional[float] = None, n: Optional[int] = None,
         k: float = KAPPA) -> list[Contour]:
    return [Contour(superellipse(cx, cy, rx, ry if ry is not None else rx, k))]


def arc_band(cx: float, cy: float, rxo: float, ryo: float, rxi: float, ryi: float,
             a0: float, a1: float) -> list[Contour]:
    """Part of an elliptical ring between parametric angles a0 and a1 (degrees,
    counter-clockwise), squared off along the radii at both ends."""
    if a1 < a0:
        a1 += 360
    outer = _arc_segs(cx, cy, rxo, ryo, a0, a1)
    inner = _reverse_segs(_arc_segs(cx, cy, rxi, ryi, a0, a1))
    segs = outer + [("L", outer[-1][-1], inner[0][1])] + inner + [("L", inner[-1][-1], outer[0][1])]
    return [contour_from_segments(segs)]


def poly(*pts: Point) -> list[Contour]:
    return [Contour([(x, y, True) for x, y in pts])]


def rect(x0: float, y0: float, x1: float, y1: float) -> list[Contour]:
    return poly((x0, y0), (x1, y0), (x1, y1), (x0, y1))


def diag_quad(p0: Point, p1: Point, w: float) -> list[Point]:
    """Corners of a straight stroke whose ends are cut horizontally."""
    (x0, y0), (x1, y1) = p0, p1
    dy = y1 - y0
    dx = x1 - x0
    sin = abs(dy) / math.hypot(dx, dy)
    hw = (w / 2) / max(sin, 0.2)
    return [(x0 - hw, y0), (x0 + hw, y0), (x1 + hw, y1), (x1 - hw, y1)]


def meet(p: Point, q: Point, r: Point, s: Point) -> Point:
    """Intersection of line p-q with line r-s."""
    d = (q[0] - p[0], q[1] - p[1])
    e = (s[0] - r[0], s[1] - r[1])
    det = d[0] * e[1] - d[1] * e[0]
    t = ((r[0] - p[0]) * e[1] - (r[1] - p[1]) * e[0]) / det
    return (p[0] + t * d[0], p[1] + t * d[1])


def flatten(contour: Contour, n: int = 12) -> list[Point]:
    """The contour as a polygon: each cubic sampled at n steps."""
    out = []
    for s in contour.segments():
        if s[0] == "L":
            out.append(s[1])
        else:
            out += [_seg_point(s, i / n) for i in range(n)]
    return out


def diag(p0: Point, p1: Point, w: float) -> list[Contour]:
    """Straight stroke whose ends are cut horizontally (for diagonals)."""
    return poly(*diag_quad(p0, p1, w))


def signed_area(pts: Sequence[Point]) -> float:
    a = 0.0
    for i in range(len(pts)):
        x0, y0 = pts[i][0], pts[i][1]
        x1, y1 = pts[(i + 1) % len(pts)][0], pts[(i + 1) % len(pts)][1]
        a += x0 * y1 - x1 * y0
    return a / 2


def contour_area(c: Contour) -> float:
    return signed_area(flatten(c))


def draw_contours(pen: AbstractPen, contours: Sequence[Contour]) -> None:
    """Write cubic contours to a segment pen as they are (no reorientation)."""
    for c in contours:
        segs = list(c.segments())
        if not segs:
            continue
        pen.moveTo(segs[0][1])
        for s in segs:
            if s[0] == "L":
                if s is segs[-1] and math.dist(s[2], segs[0][1]) < 1e-9:
                    continue
                pen.lineTo(s[2])
            else:
                pen.curveTo(s[2], s[3], s[4])
        pen.closePath()


def mirror_x(contours: Sequence[Contour], axis: float) -> list[Contour]:
    return [Contour([(2 * axis - x, y, on) for x, y, on in c.pts], c.hole) for c in contours]


def shift(contours: Sequence[Contour], dx: float = 0, dy: float = 0) -> list[Contour]:
    return [Contour([(x + dx, y + dy, on) for x, y, on in c.pts], c.hole) for c in contours]


def bbox(contours: Sequence[Contour]) -> tuple[float, float, float, float]:
    """Exact bounds of the drawn outline (cubic extremes included)."""
    xs, ys = [], []
    for c in contours:
        if not any(p[2] for p in c.pts):
            continue
        for s in c.segments():
            if s[0] == "L":
                xs += [s[1][0], s[2][0]]
                ys += [s[1][1], s[2][1]]
            else:
                pts = [s[1], s[4]] + [_cubic(*s[1:], t) for t in cubic_extrema(*s[1:], 0, 1)]
                xs += [p[0] for p in pts]
                ys += [p[1] for p in pts]
    if not xs:
        return (0, 0, 0, 0)
    return (min(xs), min(ys), max(xs), max(ys))
