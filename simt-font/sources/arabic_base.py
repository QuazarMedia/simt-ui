"""Simt Arabic: the frame and the pen.

The Arabic is written with the Latin's elliptical nib, turned so its
horizontals (the line Arabic is written along) are a little heavier than its
verticals, where the Latin's are lighter: a line of mixed text keeps one
colour. Every stroke that rises to an end is cut at the Latin's bearing,
mirrored, so it stands high on the left, the way the script reads. How much
heavier, at what angle, and the sizes below are the family's (`Design`).

The letters are drawn at one scale under their size, with the nib at that
scale too, and set at full size: the letter grows and its strokes keep the
Latin's weight. Set, the frame is the family's `arabic_body`: TOOTH lands
there, and the other heights below are drawn in the same frame. Alef and lam
stand as high as the Latin l. A family says how much of the frame its short
uprights and tips take, how deep the bowls of noon and its kin go and how much
room stands beside an upright. Simt Font's teeth fill the frame, a little over
the Latin x-height, so the short letters stand near the tall ones; the pair's
stand at about half the alef's height. The drawing runs wider than it stands.
Below the baseline it grows only by DEPTH, so bowls and tails widen with the
letter but hang no lower than they were drawn.

Glyphs are drawn left to right. A joining form meets the letter before it at
its right edge (x = advance) and the letter after it at x = 0, on one baseline
join whose bottom edge is the baseline.
"""
from __future__ import annotations

import math
from collections.abc import Mapping, Sequence
from typing import Optional, Union

from geom import Cap, Path, Point, bbox, poly, shift, spline
from latin_base import B, CAP, REG_W, ROUND_K, Glyph, closed_stroke, oval_arc_path, oval_path, scaled

TOOTH = 360      # the frame's height, as drawn: where Simt Font's beh, noon and yeh teeth stand
DEPTH = 1.0      # drawing to font units under the baseline, where the letters' scale does not apply
SEEN = 300       # seen teeth, a little under beh's
TIP = 230        # the rising tip that ends beh, feh and kaf
HEAD = 345       # centre line of the hah head, its top just over TOOTH
BOWL = -250      # bottom of Simt Font's open hah and ain bowls; the yeh barree's is 40 higher
YEH = -195       # the yeh bowl is a little wider and shallower than noon's
YEH_TIP = 175    # its left side rises to half of TOOTH, a round bowl and not a flat line
TAIL = -215      # where the reh, waw and meem tails end
JOIN_OVL = 6     # a join runs this far into the next glyph
HAMZA_CREST = 156  # a full hamza's centre line on a letter, from its foot to its crest

Side = Union[str, float]
Node = tuple[float, ...]


class A(B):
    """Arabic glyph builder: the Latin builder with the Arabic nib and no
    horizontal stretch, plus the join, bowl and nuqta helpers.

    letters: draw at the letters' scale and width. The harakat, digits and
    punctuation are drawn at their size and width."""

    def __init__(self, P: Mapping[str, object], letters: bool = True) -> None:
        super().__init__(P)
        self.sx = 1.0
        design = self.design
        body_scale = design.arabic_body / TOOTH  # drawing to font units
        scale = body_scale if letters else 1.0
        self.s = scale
        self.wx = design.arabic_width if letters else 1.0
        self.k = DEPTH / scale              # what a depth keeps, drawn under the baseline
        self.v = self.W = P["W"] * design.arabic_vertical / scale
        self.ratio = design.arabic_horizontal
        self.h = self.H = self.v * self.ratio
        self.d = P["dot"] * design.arabic_dot / scale
        self.e = (P["W"] - REG_W) * design.arabic_vertical / scale   # the extra room a bolder weight needs
        # kaf, tah, and alef under a hamza or madda, drawn to stand at the capital height
        self.alef = CAP / body_scale
        # alef and lam, the tallest strokes: their high corner level with the Latin l's
        self.tall = (design.ascender + 6) / body_scale
        self.f = self.v * 0.9 + 16          # radius of a foot turning into the join
        self.ax: Optional[float] = None
        self.body: Optional[tuple[float, float, float, float]] = None

    # ------------------------------------------------------------ width and depth
    def pt(self, p: Point) -> Point:
        """Where a point of the drawing goes: the letters' width times further
        across, and under the baseline only DEPTH of its depth, unscaled. Paths and
        splines drawn with the pen's own methods pass through it."""
        return (p[0] * self.wx, p[1] * self.k if p[1] < 0 else p[1])

    def low(self, y: float) -> float:
        """The centre line whose stroke's lower edge is set at y's depth."""
        return y + self.h * self.s / (2 * DEPTH)

    def short(self, y: float) -> float:
        """The height of a short upright or a tip, drawn at y, as the family has it."""
        return y * self.design.arabic_teeth

    def bend(self, p: Path) -> Path:
        """A path drawn without the pen's own methods, put where they put theirs."""
        q = Path(self.pt(p.start))
        q.segs = [(s[0],) + tuple(self.pt(pt) for pt in s[1:]) for s in p.segs]
        q.cur = self.pt(p.cur)
        return q

    def spline(self, nodes: Sequence[Node], tension: float = 1.0) -> Path:
        """`geom.spline` through the nodes as put: each node's direction turns
        with the width and depth, so the line stays smooth."""
        put = []
        for n in nodes:
            x, y, a = n[0], n[1], n[2]
            r = math.radians(a)
            a = math.degrees(math.atan2(math.sin(r) * (self.k if y < 0 else 1.0),
                                        math.cos(r) * self.wx))
            put.append(self.pt((x, y)) + (a,) + tuple(n[3:]))
        sp = spline(put, tension)
        p = self.path((nodes[0][0], nodes[0][1]))
        p.segs, p.cur = sp.segs, sp.cur
        return p

    def oval(self, cx: float, cy: float, rx: float, ry: float, k: float = ROUND_K,
             w: Optional[float] = None) -> None:
        w = w or self.W
        p = self.bend(oval_path(cx, cy, rx - w / 2, ry - w * self.ratio / 2, k))
        self.c += closed_stroke(p, w, self.ratio)

    def oval_arc(self, cx: float, cy: float, rx: float, ry: float, a0: float, a1: float,
                 start: Cap = "butt", end: Cap = "butt", k: float = ROUND_K,
                 profile: Optional[Sequence[tuple[float, float]]] = None,
                 w: Optional[float] = None) -> None:
        w = w or self.W
        p = self.bend(oval_arc_path(cx, cy, rx - w / 2, ry - w * self.ratio / 2, a0, a1, k))
        self.stroke(p, w, start=start, end=end, profile=profile)

    # ------------------------------------------------------------ ends
    @property
    def rise(self) -> Cap:
        """The cap of a stroke that rises to its end: the bearing, mirrored."""
        return ("cut", -self.design.cut)

    def top(self, y: float) -> float:
        """Centre line height of a rising end whose high (left) corner is y."""
        return y - self.v / 2 * math.tan(math.radians(self.design.cut))

    # ------------------------------------------------------------ strokes
    def join(self, x0: float, x1: float) -> None:
        """The baseline join from x0 to x1."""
        if x1 > x0:
            x0, x1 = x0 * self.wx, x1 * self.wx
            self.c += poly((x0, 0), (x1, 0), (x1, self.h), (x0, self.h))

    def join_at(self, x0: float, x1: float, y: float) -> None:
        """A bar as thick as the join, its lower edge at y."""
        self.c += poly((x0 * self.wx, y), (x1 * self.wx, y), (x1 * self.wx, y + self.h),
                       (x0 * self.wx, y + self.h))

    def stem(self, xc: float, y0: float, y1: float) -> None:
        """Upright from y0 to y1, its top cut at the mirrored bearing."""
        (xc, y0), (_, y1) = self.pt((xc, y0)), self.pt((xc, y1))
        a, b = xc - self.v / 2, xc + self.v / 2
        self.c += poly((a, y0), (b, y0), (b, y1 - self.v * math.tan(math.radians(self.design.cut))), (a, y1))

    def tooth(self, xc: float, top: float, exit: Optional[float] = None, toward: int = -1,
              back: bool = False, flat: bool = False) -> None:
        """An upright whose foot turns into the join: toward -1 (left, to the
        next letter) or +1 (right, from the letter before). exit: where that
        join runs on to. back: the other side is joined too, so the upright
        stands square on the baseline there. flat: its top is level, for one
        that ends inside another stroke."""
        h, f = self.h, self.f
        p = self.path((xc, top if flat else self.top(top))).L((xc, h / 2 + f))
        p.C((xc, h / 2 + f * 0.45), (xc + toward * f * 0.45, h / 2), (xc + toward * f, h / 2))
        if exit is not None and (exit - (xc + toward * f)) * toward > 0:
            p.L((exit, h / 2))
        self.stroke(p, start=("cut", 0) if flat else self.rise)
        if back:
            self.square_foot(xc, toward)

    def square_foot(self, xc: float, toward: int = -1) -> None:
        """Square the foot of an upright at xc that turns toward -1 (left) or
        +1 (right), where a join or nothing meets it from the other side: the
        back of the upright runs straight to the baseline and the bottom runs
        flat under the turn into the join, with no notch between them."""
        v, h, f = self.v, self.h, self.f
        xw = xc * self.wx
        xb, xv = xw - toward * v / 2, xw + toward * v / 2
        xf = (xc + toward * f) * self.wx
        self.c += poly((xb, 0), (xf, 0), (xf, h / 2), (xv, h / 2), (xv, h / 2 + f), (xb, h / 2 + f))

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

    def bowl(self, entry: Sequence[Node], xl: float, tip: float, depth: Optional[float] = None,
             bottom: Optional[float] = None, start: Cap = "butt") -> float:
        """A bowl below the baseline rising to a tip on the left.

        entry: nodes bringing the stroke down the bowl's right side, the last
        heading straight down. xl: the left side's centre line; tip: the
        height of its high corner; depth: of its bottom, the family's
        `arabic_bowl` if not given; bottom: x of the lowest point (midway if
        not given). Returns that x."""
        x_r = entry[-1][0]
        yb = self.low(self.design.arabic_bowl if depth is None else depth)
        xm = (x_r + xl) / 2 if bottom is None else bottom
        tail = [(xm, yb, 180), (xl, self.top(tip), 90)]
        self.nodes(list(entry) + tail, start=start, end=self.rise)
        return xm

    # ------------------------------------------------------------ dots
    def dot(self, xc: float, yc: float, size: Optional[float] = None, lean: int = -1) -> None:
        """The nuqta, leaning the Arabic way."""
        super().dot(*self.pt((xc, yc)), size or self.d, lean)

    def point(self, xc: float, foot: float, size: Optional[float] = None, lean: int = -1) -> None:
        """The full point, its top cut the Arabic way."""
        super().point(*self.pt((xc, foot)), size or self.d, lean)

    def dots(self, n: int, xc: float, y: float, below: bool = False,
             size: Optional[float] = None, gap: float = 0) -> None:
        """n nuqtas (1-3) centred on xc. y: the edge they keep off, gap font
        units away; the bottom of dots above it or the top of dots below it.
        Three make a triangle pointing away from the letter; its far dot leans
        with the dots' own slant, so the sloped corners keep clear of the pair.
        size: the nuqta's width, if not the weight's own; a family may let three
        grow less than one, so a bold letter under them stays short. A family's
        least air between two nuqtas opens the pair and moves the far dot off it."""
        d = size or self.d - (self.design.arabic_three_dots * self.e if n == 3 else 0)
        air = self.design.arabic_dot_air / self.s
        g = max(d * 0.3, air)
        cut = math.radians(self.design.cut)
        s = d * math.tan(cut) / 2
        sign = -1 if below else 1
        xc, y = self.pt((xc, y))
        y0 = y + sign * (gap / self.s + d / 2 + s)
        pair = [(xc - (d + g) / 2, y0), (xc + (d + g) / 2, y0)]
        # the far dot's edge runs beside its neighbour's, sloped alike: the air is across both
        clear = d + air / math.cos(cut) + math.tan(cut) * ((d + g) / 2 - d * 0.25)
        far = (xc + sign * d * 0.25, y0 + sign * max(d * 1.45, clear))
        spots = {1: [(xc, y0)], 2: pair, 3: pair + [far]}[n]
        for x, yc in spots:
            super().dot(x, yc, d, -1)

    # ------------------------------------------------------------ small marks
    @property
    def heavier(self) -> float:
        """How much heavier this weight's stem is than Regular's: 0 in Regular."""
        return self.P["W"] / REG_W - 1

    def small_pen(self, w: float) -> float:
        """The pen of a mark drawn on a letter, `w` of the upright's in Regular.
        As with the Latin accents a bolder weight grows it far less than the
        stem, or the mark's own counter would fill."""
        return w * self.v * (1 + 0.35 * self.heavier) / (1 + self.heavier)

    def hamza_height(self, s: float) -> float:
        """How high the centre line of a hamza of size s on a letter rises
        from its foot, sized as the family and the weight have it."""
        size = self.design.arabic_hamza
        return HAMZA_CREST * s * size * (1 + self.design.arabic_hamza_growth * self.heavier)

    def hamza(self, x: float, y: float, s: float = 1.0, w: float = 0.55,
              gap: float = 0, letter: bool = False, size: Optional[float] = None) -> None:
        """The hamza: an open head over a slanting foot, drawn whole at its own
        size. (x, y): the bottom of the foot's centre line, gap font units
        above y; s: its size in font units against a full hamza; w: its pen
        against the upright's. letter: the hamza that stands alone, at the
        letters' own weight. On a letter it is small, so its head is drawn
        more open. There the family sizes it and says how far a bolder
        weight grows it, and its pen grows as the root of that size: the head
        opens and the mark stays lighter than the letter. size: the family's
        factor for a hamza inside a letter, which has room there; over or under
        one, where the line's height limits it, the family's `arabic_hamza`."""
        pen, lift = w * self.v, 0.0
        if not letter:
            size = size or self.design.arabic_hamza
            pen, lift = self.small_pen(w) * size ** 0.5, 14.0
            s *= size * (1 + self.design.arabic_hamza_growth * self.heavier)
        x, y = self.pt((x, y))
        y += gap / self.s
        s /= self.s
        # the head turns back into the foot at a point: steep enough to mitre
        head = spline([(x + 50 * s, y + (142 + lift) * s, 165),
                       (x - 28 * s, y + (108 + lift / 3) * s, 268), (x + 44 * s, y + 62 * s, -72)])
        foot = Path((x + 44 * s, y + 62 * s)).L((x - 62 * s, y))
        self.stroke(self.chain(head, foot), pen, start=("tilt", 0), end=self.rise)

    def small_tah(self, x: float, y: float, gap: float = 0, s: float = 1.0) -> None:
        """The small tah of the Urdu retroflex letters: a flat loop with an
        upright from its left, its foot gap font units over (x, y)."""
        w = self.small_pen(0.42)
        h = w * self.ratio
        u = s * (1 + 0.2 * self.heavier) / self.s
        x, y = self.pt((x, y))
        y += gap / self.s
        rx, ry = 88 * u, 62 * u
        self.c += closed_stroke(oval_path(x, y + ry, rx - w / 2, ry - h / 2, 0.64), w, self.ratio)
        a, b = x - rx * 0.42 - w / 2, x - rx * 0.42 + w / 2
        foot, top = y + 2 * ry - h, y + 226 * u
        self.c += poly((a, foot), (b, foot), (b, top - w * math.tan(math.radians(self.design.cut))), (a, top))

    def wasla(self, x: float, y: float, gap: float = 0) -> None:
        """The wasla over an alef: a small sad's head, its loop to the right of
        a tooth, gap font units over (x, y)."""
        w = self.small_pen(0.42)
        h = w * self.ratio
        u = (1 + 0.2 * self.heavier) / self.s
        x, y = self.pt((x, y))
        y += gap / self.s
        rx, ry = 72 * u, 58 * u
        cx = x + 34 * u
        self.c += closed_stroke(oval_path(cx, y + ry, rx - w / 2, ry - h / 2, 0.62), w, self.ratio)
        tooth = spline([(cx, y + h / 2, 180), (cx - rx - 26 * u, y + 104 * u, 96)])
        self.stroke(tooth, w, end=self.rise)

    def madda(self, x: float, y: float, w: Optional[float] = None, gap: float = 0,
              s: float = 1.0) -> None:
        """The madda: a wave whose lowest centre point is gap font units over
        (x, y), drawn whole at its own size; s: its width against a full one."""
        w = w or self.v * 0.62
        x, y = self.pt((x, y))
        y += gap / self.s
        u = 1 / self.s
        wave = spline([(x - 105 * u * s, y + 12 * u, 55), (x - 52 * u * s, y + 60 * u, 0),
                       (x + 52 * u * s, y, 0), (x + 105 * u * s, y + 48 * u, 55)])
        self.stroke(wave, w, start=self.rise, end=self.rise)

    # ------------------------------------------------------------ placing
    def freeze(self) -> None:
        """Space by the ink drawn so far: marks drawn after it may overhang."""
        self.body = bbox(self.c)

    def side(self, kind: Side) -> float:
        """A sidebearing: S an upright, O a round side, T a tip, or units."""
        if not isinstance(kind, str):
            return kind
        sp = self.P["sp"]
        return {"S": sp["S"] * self.design.arabic_side, "O": sp["O"], "T": sp["T"]}[kind]

    def finish(self, name: str, uni: Optional[int], left: Side, right: Side,
               kind: str = "base") -> Glyph:
        """Set the drawing at its scale and place the ink. left: 'join' keeps
        the drawing where it is, its join ending at x = 0; else a side class or
        font units. right: a number is the x (in drawing units) where the right
        join ends; a class string spaces the right side instead."""
        s = self.s
        x0, _, x1, _ = self.body or bbox(self.c)
        x0, x1 = x0 * s, x1 * s
        dx = 0.0 if left == "join" else self.side(left) - x0
        adv = x1 + dx + self.side(right) if isinstance(right, str) else right * self.wx * s + dx
        g = Glyph(name, uni, round(adv), shift(scaled(self.c, s, s), dx), kind=kind)
        if self.ax is not None:
            g.anchors["ax"] = self.ax * self.wx * s + dx
        return g

    @property
    def join_h(self) -> float:
        """The join's thickness in font units."""
        return self.h * self.s


def overlap(g: Glyph, left: bool, right: bool, h: float) -> None:
    """Run a joining glyph's join past its edges, so neighbours never part."""
    if left:
        g.contours += poly((-JOIN_OVL, 0), (8, 0), (8, h), (-JOIN_OVL, h))
    if right:
        g.contours += poly((g.adv - 8, 0), (g.adv + JOIN_OVL, 0), (g.adv + JOIN_OVL, h),
                           (g.adv - 8, h))
