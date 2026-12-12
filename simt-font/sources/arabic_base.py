"""Simt Arabic: the frame and the pen.

The Arabic is written with the Latin's elliptical nib, turned so its
horizontals (the line Arabic is written along) are a little heavier than its
verticals, where the Latin's are lighter: a line of mixed text keeps one
colour. Every stroke that rises to an end is cut at the Latin's bearing,
mirrored, so it stands high on the left, the way the script reads.

Glyphs are drawn left to right in font units. A joining form meets the letter
before it at its right edge (x = advance) and the letter after it at x = 0,
on one baseline join whose bottom edge is the baseline.
"""
from __future__ import annotations

import math
from collections.abc import Mapping, Sequence
from typing import Optional, Union

from geom import Cap, Path, Point, bbox, poly, shift
from latin_base import B, CAP, CUT, Glyph

V_SCALE = 0.86   # vertical stroke, against the Latin stem
RATIO = 1.08     # horizontal stroke over vertical stroke
DOT = 0.9        # nuqta, against the Latin dot
ALEF = CAP       # alef, lam, kaf and tah stand at the capital height
TOOTH = 360      # beh, noon and yeh teeth: dots above them sit in the x-height
SEEN = 250       # seen and sad teeth
TIP = 200        # the rising tip that ends beh, feh and kaf
HEAD = 380       # centre line of the hah head
BOWL = -250      # bottom of the noon, lam, seen, qaf, hah and ain bowls
YEH = -195       # the yeh bowl is wider and shallower than noon's
TAIL = -215      # where the reh, waw and meem tails end
JOIN_OVL = 6     # a join runs this far into the next glyph

Side = Union[str, float]
Node = tuple[float, ...]


class A(B):
    """Arabic glyph builder: the Latin builder with the Arabic nib and no
    horizontal stretch, plus the join, bowl and nuqta helpers."""

    def __init__(self, P: Mapping[str, object]) -> None:
        super().__init__(P)
        self.sx = 1.0
        self.v = self.W = P["W"] * V_SCALE
        self.ratio = RATIO
        self.h = self.H = self.v * RATIO
        self.d = P["dot"] * DOT
        self.e = self.v - 86 * V_SCALE      # the extra room a bolder weight needs
        self.f = self.v * 0.9 + 16          # radius of a foot turning into the join
        self.ax: Optional[float] = None
        self.body: Optional[tuple[float, float, float, float]] = None

    # ------------------------------------------------------------ ends
    @property
    def rise(self) -> Cap:
        """The cap of a stroke that rises to its end: the bearing, mirrored."""
        return ("cut", -CUT)

    def top(self, y: float) -> float:
        """Centre line height of a rising end whose high (left) corner is y."""
        return y - self.v / 2 * math.tan(math.radians(CUT))

    # ------------------------------------------------------------ strokes
    def join(self, x0: float, x1: float) -> None:
        """The baseline join from x0 to x1."""
        if x1 > x0:
            self.c += poly((x0, 0), (x1, 0), (x1, self.h), (x0, self.h))

    def stem(self, xc: float, y0: float, y1: float) -> None:
        """Upright from y0 to y1, its top cut at the mirrored bearing."""
        a, b = xc - self.v / 2, xc + self.v / 2
        self.c += poly((a, y0), (b, y0), (b, y1 - self.v * math.tan(math.radians(CUT))), (a, y1))

    def tooth(self, xc: float, top: float, exit: Optional[float] = None, toward: int = -1,
              back: bool = False) -> None:
        """An upright whose foot turns into the join: toward -1 (left, to the
        next letter) or +1 (right, from the letter before). exit: where that
        join runs on to. back: the other side is joined too, so the upright
        stands square on the baseline there."""
        v, h, f = self.v, self.h, self.f
        p = self.path((xc, self.top(top))).L((xc, h / 2 + f))
        p.C((xc, h / 2 + f * 0.45), (xc + toward * f * 0.45, h / 2), (xc + toward * f, h / 2))
        if exit is not None and (exit - (xc + toward * f)) * toward > 0:
            p.L((exit, h / 2))
        self.stroke(p, start=self.rise)
        if back:
            xb = xc - toward * v / 2
            self.c += poly((xc, 0), (xb, 0), (xb, h / 2 + f), (xc, h / 2 + f))

    def nodes(self, nodes: Sequence[Node], start: Cap = "butt", end: Cap = "butt",
              w: Optional[float] = None, profile: Optional[Sequence[tuple[float, float]]] = None,
              tension: float = 1.0) -> None:
        """A smooth stroke through (x, y, angle[, tension]) nodes."""
        self.stroke(self.spline(nodes, tension), w, start=start, end=end, profile=profile)

    def chain(self, *parts: Path) -> Path:
        """One path through several, each starting where the last ended: their
        meetings become the stroke's corners, mitred, not two strokes welded."""
        p = parts[0]
        for q in parts[1:]:
            p.segs += q.segs
            p.cur = q.cur
        return p

    def line(self, *pts: Point, start: Cap = "butt", end: Cap = "butt",
             w: Optional[float] = None) -> None:
        """A straight or bent stroke through points, its corners mitred."""
        p = self.path(pts[0])
        for q in pts[1:]:
            p.L(q)
        self.stroke(p, w, start=start, end=end)

    def loop(self, cx: float, cy: float, cw: float, ch: float, k: float = 0.58) -> tuple[float, float]:
        """A loop round (cx, cy) whose counter is cw by ch: sized by what it
        leaves open, so a bolder weight grows the loop, not closes it.
        Returns the outer half width and half height."""
        rx, ry = cw / 2 + self.v, ch / 2 + self.h
        self.oval(cx, cy, rx, ry, k=k)
        return rx, ry

    def bowl(self, entry: Sequence[Node], xl: float, tip: float, depth: float = BOWL,
             bottom: Optional[float] = None, start: Cap = "butt") -> float:
        """A bowl below the baseline rising to a tip on the left.

        entry: nodes bringing the stroke down the bowl's right side, the last
        heading straight down. xl: the left side's centre line; tip: the
        height of its high corner; bottom: x of the lowest point (midway if
        not given). Returns that x."""
        x_r = entry[-1][0]
        yb = depth + self.h / 2
        xm = (x_r + xl) / 2 if bottom is None else bottom
        tail = [(xm, yb, 180), (xl, self.top(tip), 90)]
        self.nodes(list(entry) + tail, start=start, end=self.rise)
        return xm

    # ------------------------------------------------------------ dots
    def dot(self, xc: float, yc: float, size: Optional[float] = None, lean: int = -1) -> None:
        """The nuqta, leaning the Arabic way."""
        super().dot(xc, yc, size or self.d, lean)

    def dots(self, n: int, xc: float, y: float, below: bool = False,
             size: Optional[float] = None) -> None:
        """n nuqtas (1-3) centred on xc. y: the edge nearest the letter, the
        bottom of dots above it or the top of dots below it. Three make a
        triangle pointing away from the letter; its far dot leans with the
        dots' own slant, so the sloped corners keep clear of the pair.
        size: the nuqta's width, if not the weight's own."""
        d = size or self.d
        g = d * 0.3
        s = d * math.tan(math.radians(CUT)) / 2
        sign = -1 if below else 1
        y0 = y + sign * (d / 2 + s)
        pair = [(xc - (d + g) / 2, y0), (xc + (d + g) / 2, y0)]
        far = (xc + sign * d * 0.25, y0 + sign * d * 1.45)
        spots = {1: [(xc, y0)], 2: pair, 3: pair + [far]}[n]
        for x, yc in spots:
            self.dot(x, yc, d)

    # ------------------------------------------------------------ small marks
    def hamza(self, x: float, y: float, s: float = 1.0, w: Optional[float] = None) -> None:
        """The hamza: an open head over a slanting foot. (x, y): the bottom
        of the foot's centre line; s: its size against a full hamza."""
        w = w or self.v * 0.66
        # the head turns back into the foot at a point: steep enough to mitre
        head = self.spline([(x + 50 * s, y + 142 * s, 165), (x - 28 * s, y + 108 * s, 268),
                            (x + 44 * s, y + 62 * s, -72)])
        foot = self.path((x + 44 * s, y + 62 * s)).L((x - 62 * s, y))
        self.stroke(self.chain(head, foot), w, start=("tilt", 0), end=("cut", -CUT))

    def madda(self, x: float, y: float, w: Optional[float] = None) -> None:
        """The madda: a wave whose lowest centre point is (x, y)."""
        w = w or self.v * 0.62
        self.nodes([(x - 105, y + 12, 55), (x - 52, y + 60, 0), (x + 52, y, 0),
                    (x + 105, y + 48, 55)], w=w, start=("cut", -CUT), end=("cut", -CUT))

    # ------------------------------------------------------------ placing
    def freeze(self) -> None:
        """Space by the ink drawn so far: marks drawn after it may overhang."""
        self.body = bbox(self.c)

    def side(self, kind: Side) -> float:
        """A sidebearing: S an upright, O a round side, T a tip, or units."""
        if not isinstance(kind, str):
            return kind
        sp = self.P["sp"]
        return {"S": sp["S"] * 0.75, "O": sp["O"], "T": sp["T"]}[kind]

    def finish(self, name: str, uni: Optional[int], left: Side, right: Side,
               kind: str = "base") -> Glyph:
        """Place the ink. left: 'join' keeps the drawing where it is, its join
        ending at x = 0; else a side class or units. right: a number is the x
        (in drawing units) where the right join ends; a class string spaces
        the right side instead."""
        x0, _, x1, _ = self.body or bbox(self.c)
        dx = 0.0 if left == "join" else self.side(left) - x0
        adv = x1 + dx + self.side(right) if isinstance(right, str) else right + dx
        g = Glyph(name, uni, round(adv), shift(self.c, dx), kind=kind)
        if self.ax is not None:
            g.anchors["ax"] = self.ax + dx
        return g


def overlap(g: Glyph, left: bool, right: bool, h: float) -> None:
    """Run a joining glyph's join past its edges, so neighbours never part."""
    if left:
        g.contours += poly((-JOIN_OVL, 0), (8, 0), (8, h), (-JOIN_OVL, h))
    if right:
        g.contours += poly((g.adv - 8, 0), (g.adv + JOIN_OVL, 0), (g.adv + JOIN_OVL, h),
                           (g.adv - 8, h))
