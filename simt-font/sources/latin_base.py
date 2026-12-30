"""Simt Latin: the frame.

Metrics, the core codepoints, the glyph record and the builder every Latin
drawing uses. The builder holds the system the drawings share:

- one nib per weight: verticals `W` thick, horizontals `H` thick, every other
  direction in between;
- the bearing cut: a stem's entry is cut along a line rising toward the
  reading direction;
- the nuqta: one parallelogram dot, its long edges sloped at the bearing;
- the full point: the nuqta on a level foot, the dot of all punctuation;
- one spacing table: each side of a glyph is straight, round, diagonal or a
  terminal, and takes that class's sidebearing in both cases and the figures.
"""
from __future__ import annotations

import math
from collections.abc import Mapping, Sequence
from typing import Optional, Union

from families import Design
from geom import (Cap, Point, Contour, Nib, Path, _cubic, _fit_offset, _norm, _seg_deriv, _seg_point,
                  _split_at_extrema, bbox, contour_area, contour_from_segments, poly, shift,
                  spline, split_cubic, stroke)


# What no family changes; the rest is read from the family's `Design`.
CAP = 700
OV = 12          # overshoot of round lowercase at the baseline and x-height
OVC = 14         # overshoot of round capitals and figures
FIG = 700        # figure height
FIGW = 580       # tabular figure advance (Regular; Bold scales with the weight)
# A point this close to a zone must sit on it (the outline gate's tolerance).
ZONE_NEAR = 3
# One advance for the operator block (+ - = x / < >), so comparisons and
# arithmetic tabulate together.
OPS_ADV = 580
# Where an open orbit opens, degrees above the horizontal.
ORBIT_MIDDLE = 52
# The Regular stem, against which a weight's heft is measured.
REG_W = 86

LATIN_CORE_CODEPOINTS = frozenset(range(0x20, 0x7F)) | frozenset((
    0x00A2, 0x00A3, 0x00A5, 0x00A7, 0x00A9, 0x00AE, 0x00B0, 0x00B6, 0x00D7, 0x00F7,
    0x20AC, 0x2122, 0x2212, 0x00A0, 0x00A1, 0x00AB, 0x00B7, 0x00BB, 0x00BF, 0x2013,
    0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E, 0x2022, 0x2026, 0x2039,
    0x203A, 0x00A8, 0x00AF, 0x00B4, 0x00B8, 0x02C6, 0x02C7, 0x02D8, 0x02D9, 0x02DA,
    0x02DB, 0x02DC, 0x02DD, 0x0300, 0x0301, 0x0302, 0x0303, 0x0304, 0x0306, 0x0307,
    0x0308, 0x030A, 0x030B, 0x030C, 0x0326, 0x0327, 0x0328, 0x00AA, 0x00BA, 0x00C0,
    0x00C1, 0x00C2, 0x00C3, 0x00C4, 0x00C5, 0x00C6, 0x00C7, 0x00C8, 0x00C9, 0x00CA,
    0x00CB, 0x00CC, 0x00CD, 0x00CE, 0x00CF, 0x00D0, 0x00D1, 0x00D2, 0x00D3, 0x00D4,
    0x00D5, 0x00D6, 0x00D8, 0x00D9, 0x00DA, 0x00DB, 0x00DC, 0x00DD, 0x00DE, 0x00DF,
    0x00E0, 0x00E1, 0x00E2, 0x00E3, 0x00E4, 0x00E5, 0x00E6, 0x00E7, 0x00E8, 0x00E9,
    0x00EA, 0x00EB, 0x00EC, 0x00ED, 0x00EE, 0x00EF, 0x00F0, 0x00F1, 0x00F2, 0x00F3,
    0x00F4, 0x00F5, 0x00F6, 0x00F8, 0x00F9, 0x00FA, 0x00FB, 0x00FC, 0x00FD, 0x00FE,
    0x00FF, 0x0100, 0x0101, 0x0102, 0x0103, 0x0104, 0x0105, 0x0106, 0x0107, 0x010A,
    0x010B, 0x010C, 0x010D, 0x010E, 0x010F, 0x0110, 0x0111, 0x0112, 0x0113, 0x0116,
    0x0117, 0x0118, 0x0119, 0x011A, 0x011B, 0x011E, 0x011F, 0x0120, 0x0121, 0x0122,
    0x0123, 0x0126, 0x0127, 0x012A, 0x012B, 0x012E, 0x012F, 0x0130, 0x0131, 0x0136,
    0x0137, 0x0139, 0x013A, 0x013B, 0x013C, 0x013D, 0x013E, 0x0141, 0x0142, 0x0143,
    0x0144, 0x0145, 0x0146, 0x0147, 0x0148, 0x0150, 0x0151, 0x0152, 0x0153, 0x0154,
    0x0155, 0x0158, 0x0159, 0x015A, 0x015B, 0x015E, 0x015F, 0x0160, 0x0161, 0x0164,
    0x0165, 0x016A, 0x016B, 0x016E, 0x016F, 0x0170, 0x0171, 0x0172, 0x0173, 0x0174,
    0x0175, 0x0176, 0x0177, 0x0178, 0x0179, 0x017A, 0x017B, 0x017C, 0x017D, 0x017E,
    0x0218, 0x0219, 0x021A, 0x021B, 0x0237, 0x1E80, 0x1E81, 0x1E82, 0x1E83, 0x1E84,
    0x1E85, 0x1E9E, 0x1EF2, 0x1EF3,
))


class Glyph:
    def __init__(self, name: str, uni: Union[int, Sequence[int], None] = None, adv: float = 0,
                 contours: Optional[list[Contour]] = None,
                 components: Optional[list[tuple[str, float, float]]] = None, kind: str = "base",
                 anchors: Optional[dict[str, Point]] = None) -> None:
        self.name = name
        self.uni = uni if isinstance(uni, (list, tuple)) else ([uni] if uni else [])
        self.adv = adv
        self.contours = contours or []
        self.components = components or []  # (name, dx, dy)
        self.kind = kind
        self.anchors = anchors or {}


# Superellipse handle ratio of the round letters: a touch squarer than a circle.
ROUND_K = 0.58


def zones(design: Design) -> tuple[float, ...]:
    """The heights the outlines snap to: the metrics and the round letters'
    overshoots."""
    x = design.x_height
    return (0, x, CAP, design.ascender, design.descender, -OV, x + OV, -OVC, CAP + OVC)


class B:
    """Glyph builder. Design x coordinates are scaled by the weight's `sx`, so
    Bold widens its counters a little as its strokes thicken; y never scales."""

    def __init__(self, P: Mapping[str, object]) -> None:
        self.P = P
        self.design: Design = P["design"]
        self.sx = P["sx"]
        self.W = P["W"]
        self.H = P["H"]
        self.ratio = P["H"] / P["W"]
        self.c = []

    @property
    def heft(self) -> float:
        """How much heavier than the Regular stem this weight's stem is: 0 in
        Regular. A small shape grows by a multiple of it to stay open."""
        return self.W / REG_W - 1

    def light(self, f: float, grow: float = 0.55) -> float:
        """The pen of a small shape with a counter (an accent, the rings of %
        and the degree sign): f of the stem in Regular, growing only `grow` as
        fast as the stem, so a bolder weight darkens it without closing it."""
        return f * REG_W * (1 + grow * self.heft)

    # ------------------------------------------------------------ coordinates
    def x(self, v: float) -> float:
        return v * self.sx

    def pt(self, p: Point) -> Point:
        return (p[0] * self.sx, p[1])

    def path(self, start: Point) -> Path:
        pt = self.pt

        class SP(Path):
            def L(s, p):
                return Path.L(s, pt(p))

            def C(s, c1, c2, p):
                return Path.C(s, pt(c1), pt(c2), pt(p))
        return SP(pt(start))

    def spline(self, nodes: Sequence[tuple[float, ...]], tension: float = 1.0) -> Path:
        """`geom.spline` in design coordinates. A node's angle is drawn as
        given, so a curve that must stay round in Bold says so in its angles."""
        sx = self.sx
        sp = spline([(n[0] * sx,) + tuple(n[1:]) for n in nodes], tension)
        p = self.path((nodes[0][0], nodes[0][1]))
        p.segs, p.cur = sp.segs, sp.cur
        return p

    @property
    def drop(self) -> float:
        """How far a stem's bearing cut falls across the stem's width."""
        return self.W * math.tan(math.radians(self.design.cut))

    def across(self, deg: float, w: Optional[float] = None) -> float:
        """Half the width, in design units, of a straight stroke heading `deg`
        cut along a horizontal line: the nib's reach across the stroke over
        its slope."""
        w = w or self.W
        a = math.radians(deg)
        reach = math.hypot(w / 2 * math.sin(a), w * self.ratio / 2 * math.cos(a))
        return reach / abs(math.sin(a)) / self.sx

    def slant(self, top: Point, bottom: Point, w: Optional[float] = None,
              top_edge: int = 0, bottom_edge: int = 0) -> tuple[Point, Point, Point, Point]:
        """The corners of a straight stroke from `top` down to `bottom`, cut
        level at both ends: bottom left, bottom right, top right, top left, in
        drawn units. An edge of -1 or 1 puts that end's left or right edge, not
        its centre line, on the given x, so a diagonal lands exactly on the
        corner of the bar or stem it meets instead of a step short of or past it."""
        (xt, yt), (xb, yb) = top, bottom
        ct, cb, hw = xt, xb, 0.0
        for _ in range(12):
            hw = self.across(math.degrees(math.atan2(yt - yb, self.x(ct - cb))), w)
            ct, cb = xt - top_edge * hw, xb - bottom_edge * hw
        return tuple(self.pt(p) for p in ((cb - hw, yb), (cb + hw, yb), (ct + hw, yt), (ct - hw, yt)))

    # ------------------------------------------------------------ strokes
    def stroke(self, path: Path, w: Optional[float] = None, start: Cap = "butt", end: Cap = "butt",
               profile: Optional[Sequence[tuple[float, float]]] = None,
               ratio: Optional[float] = None, **kw: float) -> None:
        self.c += stroke(path, w or self.W, cap_start=start, cap_end=end,
                         ratio=self.ratio if ratio is None else ratio, profile=profile, **kw)

    def stem(self, xc: float, y0: float, y1: float, top: str = "flat", bottom: str = "flat",
             w: Optional[float] = None) -> None:
        """Vertical stem centred on design x `xc`. top/bottom: 'flat', or
        'cut' for the bearing cut (the top rises to the right)."""
        w = w or self.W
        xc = self.x(xc)
        a, b = xc - w / 2, xc + w / 2
        d = w * math.tan(math.radians(self.design.cut))
        tl = tr = y1
        if top == "cut":
            tl = y1 - d
        bl = br = y0
        if bottom == "cut":
            br = y0 + d
        self.c += poly((a, bl), (b, br), (b, tr), (a, tl))

    def bar(self, x0: float, x1: float, y0: float, h: Optional[float] = None) -> None:
        """Horizontal bar from design x0 to x1 with its bottom edge at y0."""
        h = h or self.H
        self.c += poly((self.x(x0), y0), (self.x(x1), y0), (self.x(x1), y0 + h), (self.x(x0), y0 + h))

    def diag(self, p0: Point, p1: Point, w: Optional[float] = None,
             ends: tuple[float, float] = (0, 0)) -> None:
        """Straight stroke drawn with the nib, its ends cut along the given
        angles (0 = horizontal cut, the usual end of a diagonal)."""
        p = self.path(p0).L(p1)
        self.stroke(p, w, start=("cut", ends[0]), end=("cut", ends[1]))

    def poly(self, *pts: Point) -> None:
        self.c += poly(*[self.pt(p) for p in pts])

    def oval(self, cx: float, cy: float, rx: float, ry: float, k: float = ROUND_K,
             w: Optional[float] = None) -> None:
        """Closed round stroke whose OUTER edge spans rx by ry around (cx, cy)."""
        w = w or self.W
        h = w * self.ratio
        p = oval_path(self.x(cx), cy, self.x(rx) - w / 2, ry - h / 2, k)
        self.c += closed_stroke(p, w, self.ratio)

    def oval_arc(self, cx: float, cy: float, rx: float, ry: float, a0: float, a1: float,
                 start: Cap = "butt", end: Cap = "butt", k: float = ROUND_K,
                 profile: Optional[Sequence[tuple[float, float]]] = None,
                 w: Optional[float] = None) -> None:
        """Open part of `oval` from angle a0 to a1 (degrees, counter-clockwise
        when a1 > a0), with its own end caps."""
        w = w or self.W
        h = w * self.ratio
        p = oval_arc_path(self.x(cx), cy, self.x(rx) - w / 2, ry - h / 2, a0, a1, k)
        self.stroke(p, w, start=start, end=end, profile=profile)

    def orbit(self, cx: float, cy: float, rx: float, ry: float, gap: float,
              middle: float = ORBIT_MIDDLE, k: float = ROUND_K, lean: int = 1) -> None:
        """An `oval` that never closes: its line is left open for `gap` units
        round the angle `middle`, both ends cut on the bearing (lean -1 mirrors
        it, for Arabic)."""
        half = math.degrees(gap / (rx + ry))
        at = middle if lean > 0 else 180 - middle
        cut = ("cut", lean * self.design.cut)
        self.oval_arc(cx, cy, rx, ry, at + half, at + 360 - half, start=cut, end=cut, k=k)

    def dot(self, xc: float, yc: float, size: Optional[float] = None, lean: int = 1) -> None:
        """The nuqta: a parallelogram centred on (xc, yc), its top and bottom
        edges sloped at the bearing (lean -1 mirrors it, for Arabic)."""
        d = size or self.P["dot"]
        s = d * math.tan(math.radians(self.design.cut)) / 2 * lean
        xc = self.x(xc)
        a, b = xc - d / 2, xc + d / 2
        h = d * 0.5
        self.c += poly((a, yc - h - s), (b, yc - h + s), (b, yc + h + s), (a, yc + h - s))

    def point(self, xc: float, foot: float, size: Optional[float] = None, lean: int = 1) -> None:
        """The full point: the nuqta on a level foot, its top alone cut at the
        bearing, as a stem's is. A sloped foot meets the baseline at one corner
        only, and in Bold the period and the colon looked about to tip.
        lean -1 cuts the top the Arabic way."""
        d = size or self.P["dot"]
        a, b = self.x(xc) - d / 2, self.x(xc) + d / 2
        s = d * math.tan(math.radians(self.design.cut)) / 2 * lean
        self.c += poly((a, foot), (b, foot), (b, foot + d + s), (a, foot + d - s))

    def point_h(self, d: float) -> float:
        """Height of a full point of width d: it holds as much ink as the nuqta."""
        return d + d * math.tan(math.radians(self.design.cut)) / 2

    def dot_y(self, d: float) -> float:
        """Centre height at which a nuqta of size d stands on the baseline."""
        return d * 0.5 + d * math.tan(math.radians(self.design.cut)) / 2

    def glyph(self, name: str, uni: Union[int, Sequence[int], None], adv: float,
              **kw: object) -> Glyph:
        return Glyph(name, uni, round(adv * self.sx), self.c, **kw)

    def fit(self, name: str, uni: Union[int, Sequence[int], None], left: float, right: float,
            **kw: object) -> Glyph:
        """Place the ink by the spacing table: `left` and `right` are side
        classes (S straight, O round, V diagonal, T terminal) or units."""
        sp = self.P["sp"]
        lsb = sp[left] if isinstance(left, str) else left
        rsb = sp[right] if isinstance(right, str) else right
        x0, _, x1, _ = bbox(self.c)
        self.c = shift(self.c, lsb - x0)
        return Glyph(name, uni, round(lsb + (x1 - x0) + rsb), self.c, **kw)


# ---------------------------------------------------------------- round paths

def oval_path(cx: float, cy: float, rx: float, ry: float, k: float = ROUND_K) -> Path:
    """Closed superellipse centre line, counter-clockwise from its right extreme."""
    E, N, W_, S = (cx + rx, cy), (cx, cy + ry), (cx - rx, cy), (cx, cy - ry)
    p = Path(E)
    p.C((cx + rx, cy + k * ry), (cx + k * rx, cy + ry), N)
    p.C((cx - k * rx, cy + ry), (cx - rx, cy + k * ry), W_)
    p.C((cx - rx, cy - k * ry), (cx - k * rx, cy - ry), S)
    p.C((cx + k * rx, cy - ry), (cx + rx, cy - k * ry), E)
    return p


def _quarter(cx, cy, rx, ry, q, k):
    """Control points of quarter q (0: E->N, 1: N->W, 2: W->S, 3: S->E)."""
    E, N, W_, S = (cx + rx, cy), (cx, cy + ry), (cx - rx, cy), (cx, cy - ry)
    return [
        (E, (cx + rx, cy + k * ry), (cx + k * rx, cy + ry), N),
        (N, (cx - k * rx, cy + ry), (cx - rx, cy + k * ry), W_),
        (W_, (cx - rx, cy - k * ry), (cx - k * rx, cy - ry), S),
        (S, (cx + k * rx, cy - ry), (cx + rx, cy - k * ry), E),
    ][q % 4]


def _angle_t(seg, cx, cy, rx, ry, base, rel_target):
    """Parameter on a quarter where the point sits rel_target degrees past base,
    measured as a polar angle on the circle the oval is stretched from."""
    lo, hi = 0.0, 1.0
    for _ in range(50):
        mid = (lo + hi) / 2
        x, y = _cubic(*seg, mid)
        rel = (math.degrees(math.atan2((y - cy) / ry, (x - cx) / rx)) - base) % 360
        if rel > 270:
            rel -= 360
        if rel < rel_target:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def oval_arc_path(cx: float, cy: float, rx: float, ry: float, a0: float, a1: float,
                  k: float = ROUND_K) -> Path:
    """Part of `oval_path` between angles a0 and a1 (degrees). Runs
    counter-clockwise when a1 > a0, clockwise when a1 < a0."""
    forward = a1 >= a0
    lo, hi = (a0, a1) if forward else (a1, a0)
    shift_ = math.floor(lo / 360) * 360
    lo, hi = lo - shift_, hi - shift_
    segs = []
    q = math.floor(lo / 90)
    while q * 90 < hi - 1e-9:
        base = q * 90
        s0, s1 = max(lo, base) - base, min(hi, base + 90) - base
        if s1 - s0 > 1e-6:
            seg = _quarter(cx, cy, rx, ry, q, k)
            t0 = 0.0 if s0 <= 1e-9 else _angle_t(seg, cx, cy, rx, ry, (q % 4) * 90, s0)
            t1 = 1.0 if s1 >= 90 - 1e-9 else _angle_t(seg, cx, cy, rx, ry, (q % 4) * 90, s1)
            if t1 < 1.0:
                seg, _ = split_cubic(*seg, t1)
            if t0 > 0.0:
                _, seg = split_cubic(*seg, t0 / t1)
            segs.append(seg)
        q += 1
    if not forward:
        segs = [(g[3], g[2], g[1], g[0]) for g in reversed(segs)]
    p = Path(segs[0][0])
    for g in segs:
        p.C(g[1], g[2], g[3])
    return p


def closed_stroke(path: Path, w: float, ratio: float) -> list[Contour]:
    """A closed centre line drawn with the nib: an outer contour and its hole."""
    nib = Nib(w, ratio)
    segs = _split_at_extrema(path.segs)
    sides = []
    for sign in (1, -1):
        out = []
        for s in segs:
            def fn(t, s=s):
                p = _seg_point(s, t)
                d = _norm(_seg_deriv(s, t))
                o = nib.offset(-d[1], d[0])
                return (p[0] + sign * o[0], p[1] + sign * o[1])
            out += _fit_offset(fn, 0.0, 1.0)
        sides.append(contour_from_segments(out))
    a, b = sides
    if abs(contour_area(a)) < abs(contour_area(b)):
        a.hole = True
    else:
        b.hole = True
    return [a, b]


# ---------------------------------------------------------------- placement

def centre_ink(contours: Sequence[Contour], advance: float) -> list[Contour]:
    """Shift drawn ink so its box is centred in `advance`, which does not change."""
    x0, _, x1, _ = bbox(contours)
    return shift(contours, (advance - (x1 - x0)) / 2 - x0)


def centre(b: B, advance: float, name: str, uni: Union[int, Sequence[int], None]) -> Glyph:
    """Centre the drawn ink in a fixed advance (font units)."""
    b.c = centre_ink(b.c, advance)
    return Glyph(name, uni, round(advance), b.c)


def refit(g: Glyph, left: float, right: float) -> Glyph:
    """Re-place a built glyph's ink with new sidebearings (font units)."""
    x0, _, x1, _ = bbox(g.contours)
    g.contours = shift(g.contours, left - x0)
    g.adv = round(left + (x1 - x0) + right)
    return g


def scaled(contours: Sequence[Contour], sx: float, sy: float, dx: float = 0,
           dy: float = 0) -> list[Contour]:
    return [
        Contour([(x * sx + dx, y * sy + dy, on) for x, y, on in c.pts], c.hole)
        for c in contours
    ]


def rotated180(contours: Sequence[Contour], cx: float, cy: float) -> list[Contour]:
    return [Contour([(2 * cx - x, 2 * cy - y, on) for x, y, on in c.pts], c.hole) for c in contours]
