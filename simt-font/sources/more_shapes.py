"""The geometric shapes, marks and key signs Simt Display and Simt Text add.

A sign that SIMT Icons also draws takes the icon's drawing, from the numbers
of `simt-icons/src`: the check, the cross, the star, the four triangles, the
square and the control key's chevron; the shift key's point curves inward as
they do. Points are like starlight: sides that curve inward to a sharp tip.

Shapes keep one size in every weight and stand on the middle of the capital
height. A filled shape and its open form share the outer edge; the open line
is the nib, light. Keys are drawn between the baseline and the capital height.
"""
from __future__ import annotations

import math
from collections.abc import Callable, Mapping, Sequence

from fontTools.misc.bezierTools import segmentSegmentIntersections
from geom import (KAPPA, Contour, Nib, Path, Point, Segment, _fit_offset, _norm, _seg_deriv, _seg_point,
                  _seg_split, _split_at_extrema, bbox, contour_from_segments, disc, flatten, meet,
                  rect, ring, shift, signed_area)
from latin_base import B, CAP, ROUND_K, Glyph, centre, centre_ink, oval_arc_path, scaled
from more_arrows import arrow, corner

MIDDLE = CAP / 2
# One advance for the shapes, the check boxes, the check and the cross.
SHAPE_ADV = 720
SQUARE = 460                      # side of the square
CIRCLE = 255                      # radius: as much ink as the square
DIAMOND = (280, 310)              # half width and half height
# The icons' drawings, in their own units (y grows down).
STOP = (14.5, 3.5)                # `stop`: side of its box and radius of its corners
STARLIGHT = (10.6, 1.9)           # `star`: radius of the tips and of the sides' control points
PLAY = ((7, 4), (20.5, 12), (7, 20))                    # `play`: the tips,
PLAY_SIDES = ((12.75, 9.6), (12.75, 14.4), (8.75, 12))  # and the control of the side after each
TICK = ((-7.75, 1.35), (-5.45, 2.25), (-3.85, 3.85), (-2.75, 6.35),  # `tick`: one end to the turn,
        (-0.6, 0.55), (2.6, -3.45), (7.75, -6.35))                   # and on to the other
CHEVRON = ((6, 9), (8.4, 10.4), (10.4, 12.4), (12, 15))  # `chevron-up` before its half turn: one arm
# Font units to one icon unit, and the sizes drawn from them.
TRIANGLE_UNIT = 39
TICK_UNIT = 35
STAR = 350                        # radius of the star's tips
CROSS = 440                       # the cross is as wide as it is high, as the icon `close`
CHEVRON_TRIAL = 40                # any unit: ⌃ is measured at it, then drawn at the one that fits
BOX = (290, 305)                  # half width and half height of the check box
BOX_K = 0.9                       # its corners: rounded, which the square's are not
OPEN_PEN = 0.7                    # pen of an open shape, against the stem
BOX_PEN = 0.6                     # the check box's is lighter still
CHECK_IN_BOX = 0.58               # the check, as the box holds it
OUTLINE_PEN = 0.8                 # the line of an outlined key, against the stem
MARK_MITER = 3                    # lets the check turn in a sharp point
# The inward bow of the shift key's sides: the handles from a wing to the point,
# as shares of the head's height and half width.
SHIFT_BOW = ((0.72, 0.58), (0.40, 0.25))
# The level-cut chevron that gives ⌃ its width of ink and advance: its width and height.
CONTROL_ROOM = (400, 260)
TAB_AIR = 50                      # between the tab arrow's tip and its bar
# What ⇥ keeps its width by: how far the point of the arrow first drawn here ran
# past the tip, as two arms this share of the stem, meeting the axis at this
# angle, mitre. The shaft takes that room.
TAB_LEAD = (0.94, 40.5)
ESCAPE_HEAD = 0.65                # the escape arrow's head, against the arrows'
ESCAPE_TIP = 300                  # how far left of the ring's centre, and above it, its tip stands
ESCAPE_LENGTH = 420               # of that arrow, far enough out that its arms clear the ring


def _polar(cx: float, cy: float, r: float, degrees: float) -> Point:
    a = math.radians(degrees)
    return (cx + r * math.cos(a), cy + r * math.sin(a))


def _icon(point: Point, unit: float, origin: Point) -> Point:
    """A point of an icon's drawing at `unit` font units to one, its y turned
    up, seen from `origin`."""
    return ((point[0] - origin[0]) * unit, (origin[1] - point[1]) * unit)


def _quadratic(p0: Point, control: Point, p1: Point) -> Segment:
    """The icons' one-control curve, as a cubic."""
    c1, c2 = (tuple(end + (q - end) * 2 / 3 for end, q in zip(p, control)) for p in (p0, p1))
    return ("C", p0, c1, c2, p1)


def _curved(tips: Sequence[Point], controls: Sequence[Point]) -> list[Segment]:
    """A closed outline from tip to tip, each side bent towards its control."""
    return [_quadratic(p, c, q) for p, c, q in zip(tips, controls, [*tips[1:], tips[0]])]


def _sides(corners: Sequence[Point]) -> list[Segment]:
    """The straight sides of a polygon."""
    return [("L", p, q) for p, q in zip(corners, [*corners[1:], corners[0]])]


def _rounded(cx: float, cy: float, half: float, r: float) -> list[Segment]:
    """A square whose corners are quarter circles of radius `r`."""
    arcs = [oval_arc_path(cx + dx * (half - r), cy + dy * (half - r), r, r, a, a + 90, k=KAPPA).segs[0]
            for a, (dx, dy) in zip(range(0, 360, 90), ((1, 1), (-1, 1), (-1, -1), (1, -1)))]
    return [side for arc, after in zip(arcs, [*arcs[1:], arcs[0]])
            for side in (arc, ("L", arc[-1], after[1]))]


def _join(before: list[Segment], after: list[Segment]) -> None:
    """Make two runs of an inner edge meet: two straight sides where their
    lines cross, curves cut back to where they cross. A smooth joint stays."""
    a, b = before[-1], after[0]
    if math.dist(a[-1], b[1]) < 1:
        return
    if a[0] == b[0] == "L":
        corner_at = meet(*a[1:], *b[1:])
        before[-1], after[0] = ("L", a[1], corner_at), ("L", corner_at, b[2])
        return
    for i in reversed(range(len(before))):
        for j, other in enumerate(after):
            hits = segmentSegmentIntersections(before[i][1:], other[1:])
            if hits:
                before[i:] = [_seg_split(before[i], hits[0].t1)[0]]
                after[:j + 1] = [_seg_split(other, hits[0].t2)[1]]
                return
    raise ValueError("the sides of an outline do not meet")


def _placed(sides: Sequence[Segment], place: Callable[[Point], Point]) -> list[Segment]:
    """The same sides with every point moved by `place`."""
    return [(s[0], *(place(p) for p in s[1:])) for s in sides]


def _outlined(sides: Sequence[Segment], t: float, ratio: float) -> list[Contour]:
    """A closed shape drawn as a line inside its own edge: everywhere as thick
    as the nib `t` wide and `t * ratio` high draws a stroke in that direction."""
    outer = contour_from_segments(sides)
    turn = 1 if signed_area(flatten(outer)) > 0 else -1
    nib = Nib(t, ratio)

    def inward(side: Segment, u: float) -> Point:
        x, y = _seg_point(side, u)
        dx, dy = _norm(_seg_deriv(side, u))
        ox, oy = nib.offset(-dy * turn, dx * turn)
        return (x + 2 * ox, y + 2 * oy)

    inner = [[seg for part in _split_at_extrema([side])
              for seg in _fit_offset(lambda u, part=part: inward(part, u), 0.0, 1.0)]
             for side in sides]
    for i, run_ in enumerate(inner):
        _join(inner[i - 1], run_)
    return [outer, contour_from_segments([seg for run_ in inner for seg in run_], hole=True)]


def _centroid(points: Sequence[Point]) -> Point:
    """The centre of the area a polygon encloses."""
    edges = list(zip(points, [*points[1:], points[0]]))
    area = signed_area(points)
    return tuple(sum((p[i] + q[i]) * (p[0] * q[1] - q[0] * p[1]) for p, q in edges) / (6 * area)
                 for i in (0, 1))


def _level(contours: Sequence[Contour]) -> list[Contour]:
    """The ink moved up or down to the middle of the capital height."""
    _, y0, _, y1 = bbox(contours)
    return shift(contours, 0, MIDDLE - (y0 + y1) / 2)


def _key_pen(b: B) -> float:
    """The stem in Regular, growing slower, so a heavy key stays open."""
    return b.light(1.0)


# ---------------------------------------------------------------- shapes

def _shapes(P: Mapping[str, object]) -> list[Glyph]:
    b = B(P)
    adv = round(SHAPE_ADV * b.sx)
    mid = adv / 2
    t = b.light(OPEN_PEN)

    rx, ry = DIAMOND
    diamond = [(mid + rx, MIDDLE), (mid, MIDDLE + ry), (mid - rx, MIDDLE), (mid, MIDDLE - ry)]
    side, radius = STOP
    square = _rounded(mid, MIDDLE, SQUARE / 2, SQUARE * radius / side)

    tip, control = STARLIGHT
    tips = [_polar(mid, 0, STAR, 90 + i * 72) for i in range(5)]
    low, high = min(y for _, y in tips), max(y for _, y in tips)
    level = MIDDLE - (low + high) / 2
    star = _curved([(x, y + level) for x, y in tips],
                   [_polar(mid, level, STAR * control / tip, 126 + i * 72) for i in range(5)])

    drawn = {
        0x25CF: disc(mid, MIDDLE, CIRCLE, k=ROUND_K),
        0x25CB: ring(mid, MIDDLE, CIRCLE, CIRCLE, CIRCLE - t, CIRCLE - t * b.ratio, k=ROUND_K),
    }
    for filled, hollow, sides in ((0x25A0, 0x25A1, square), (0x25C6, 0x25C7, _sides(diamond)),
                                  (0x2605, 0x2606, star)):
        drawn[filled] = [contour_from_segments(sides)]
        drawn[hollow] = _outlined(sides, t, b.ratio)

    # the icon's triangle points right: turned about its centroid to up, left, down, right
    play = _curved(*([_icon(p, TRIANGLE_UNIT, PLAY[0]) for p in ps] for ps in (PLAY, PLAY_SIDES)))
    cx, cy = _centroid(flatten(contour_from_segments(play), 48))
    turned = _placed(play, lambda p: (cy - p[1], p[0] - cx))
    for uni in (0x25B2, 0x25C0, 0x25BC, 0x25B6):
        drawn[uni] = [contour_from_segments(_placed(turned, lambda p: (mid + p[0], MIDDLE + p[1])))]
        turned = _placed(turned, lambda p: (-p[1], p[0]))

    bx, by = BOX
    line = b.light(BOX_PEN)
    box = ring(mid, MIDDLE, bx, by, bx - line, by - line * b.ratio, k=BOX_K, ki=BOX_K)
    tick = scaled(_check(P), CHECK_IN_BOX, CHECK_IN_BOX)
    x0, y0, x1, y1 = bbox(tick)
    drawn[0x2610] = box
    drawn[0x2611] = box + shift(tick, mid - (x0 + x1) / 2, MIDDLE - (y0 + y1) / 2)

    return [Glyph("uni%04X" % uni, uni, adv, contours) for uni, contours in drawn.items()]


# ---------------------------------------------------------------- marks

def _check(P: Mapping[str, object]) -> list[Contour]:
    """The icons' tick: a short curve falling into a sharp turn and a long one
    rising from it, the ends on the bearing."""
    b = B(P)
    cut = ("tilt", b.design.cut / 2)
    start, c1, c2, low, c3, c4, end = (_icon(p, TICK_UNIT, (0, 0)) for p in TICK)
    b.stroke(Path(start).C(c1, c2, low).C(c3, c4, end), start=cut, end=cut, miter_limit=MARK_MITER)
    return _level(b.c)


def _marks(P: Mapping[str, object]) -> list[Glyph]:
    b = B(P)
    adv = round(SHAPE_ADV * b.sx)
    check = Glyph("uni2713", 0x2713, adv, centre_ink(_check(P), adv))
    cut = ("tilt", b.design.cut / 2)
    arm = CROSS / 2
    for rise in (arm, -arm):
        b.stroke(Path((-arm, -rise)).L((arm, rise)), start=cut, end=cut)
    b.c = _level(b.c)
    return [check, centre(b, adv, "uni2717", 0x2717)]


# ---------------------------------------------------------------- keys

def _command(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    w = _key_pen(b)
    a = 100                                        # half the middle square
    r = (MIDDLE - w * b.ratio / 2 - a) / 2         # the loops
    for side in (-a, a):
        b.stroke(Path((side, -a - r)).L((side, a + r)), w)
        b.stroke(Path((-a - r, side)).L((a + r, side)), w)
    for dx, dy, start in ((1, 1, -90), (-1, 1, 0), (-1, -1, 90), (1, -1, 180)):
        b.stroke(oval_arc_path(dx * (a + r), dy * (a + r), r, r, start, start + 270), w)
    b.c = _level(b.c)
    return b.fit("uni2318", 0x2318, "S", "S")


def _option(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    w = _key_pen(b)
    y1 = CAP - w * b.ratio / 2
    y0 = w * b.ratio / 2
    cut = ("cut", 90 - b.design.cut)
    b.stroke(b.path((0, y1)).L((170, y1)).L((390, y0)).L((580, y0)), w, start=cut, end=cut)
    b.stroke(b.path((360, y1)).L((580, y1)), w, start=cut, end=cut)
    return b.fit("uni2325", 0x2325, "S", "S")


def _chevron(P: Mapping[str, object], unit: float) -> list[Contour]:
    """The icons' chevron at `unit`, its arm ends cut at the bearing about its axis."""
    b = B(P)
    # turned over, so the arm ends stand below the point
    end, near, far, tip = [(x, -y) for x, y in (_icon(p, unit, CHEVRON[-1]) for p in CHEVRON)]
    path = Path(end).C(near, far, tip)
    path.C((-far[0], far[1]), (-near[0], near[1]), (-end[0], end[1]))
    b.stroke(path, b.light(OUTLINE_PEN), start=("cut", 90 + b.design.cut),
             end=("cut", 90 - b.design.cut), miter_limit=MARK_MITER)
    return b.c


def _control(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    wide, high = CONTROL_ROOM
    ink = b.x(wide) + 2 * b.x(b.across(math.degrees(math.atan2(high, b.x(wide / 2))), _key_pen(b)))
    # the arm ends reach as far past the centre line at every size, so one step finds the unit
    x0, _, x1, _ = bbox(_chevron(P, CHEVRON_TRIAL))
    arms = 2 * (CHEVRON[-1][0] - CHEVRON[0][0])
    b.c = _chevron(P, CHEVRON_TRIAL + (ink - (x1 - x0)) / arms)
    b.c = shift(b.c, 0, CAP - bbox(b.c)[3])
    return centre(b, round(ink + 2 * P["sp"]["V"]), "uni2303", 0x2303)


def _shift_key(P: Mapping[str, object]) -> Glyph:
    """An arrow drawn as a line: the sides of its point curve inward."""
    b = B(P)
    half, stem, neck = 340, 165, 340
    head = CAP - neck
    near, far = [(half * beside, CAP - head * behind) for behind, beside in SHIFT_BOW]
    tip = b.pt((0, CAP))

    def point(x: float, y: float) -> Point:
        return b.pt((x, y))

    sides = [("C", tip, point(-far[0], far[1]), point(-near[0], near[1]), point(-half, neck)),
             *_sides([point(x, y) for x, y in ((-half, neck), (-stem, neck), (-stem, 0), (stem, 0),
                                               (stem, neck), (half, neck))])[:-1],
             ("C", point(half, neck), point(*near), point(*far), tip)]
    b.c = _outlined(sides, b.light(OUTLINE_PEN), b.ratio)
    return b.fit("uni21E7", 0x21E7, "S", "S")


def _delete(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    w = b.light(OUTLINE_PEN)
    low, high = 60, CAP - 60
    corners = [(0, MIDDLE), (250, low), (780, low), (780, high), (250, high)]
    b.c = _outlined(_sides([b.pt(p) for p in corners]), w, b.ratio)
    cut = ("tilt", 0)
    for way in (1, -1):
        b.stroke(b.path((375, MIDDLE - 115 * way)).L((605, MIDDLE + 115 * way)), w,
                 start=cut, end=cut)
    return b.fit("uni232B", 0x232B, "S", "S")


def _return(P: Mapping[str, object]) -> Glyph:
    """The return key is the return arrow, ↵."""
    drawn = corner(P)
    return Glyph("uni23CE", 0x23CE, drawn.adv, drawn.contours)


def _arrow_to(P: Mapping[str, object], tip: Point, heading: float, length: float,
              size: float = 1.0) -> list[Contour]:
    """One of the font's arrows with its tip at `tip`."""
    b = B(P)
    arrow(b, heading, length, size=size)
    return shift(b.c, *tip)


def _tab(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    pen, spread = TAB_LEAD
    tip = b.x(430) + b.x(b.across(spread, pen * b.W))
    b.c = _arrow_to(P, (tip, MIDDLE), 0, tip)
    left = bbox(b.c)[2] + TAB_AIR
    b.c += rect(left, MIDDLE - 250, left + b.W, MIDDLE + 250)
    return b.fit("uni21E5", 0x21E5, "S", "S")


def _escape(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    w = _key_pen(b)
    r = MIDDLE - w * b.ratio / 2                   # the circle's centre line
    b.stroke(oval_arc_path(0, MIDDLE, r, r, 190, 440), w)
    b.c += _arrow_to(P, (-ESCAPE_TIP, MIDDLE + ESCAPE_TIP), 135, ESCAPE_LENGTH, ESCAPE_HEAD)
    return b.fit("uni238B", 0x238B, "S", "S")


KEYS = (_command, _option, _control, _shift_key, _delete, _return, _tab, _escape)


def glyphs(P: Mapping[str, object], by: Mapping[str, Glyph]) -> list[Glyph]:
    return [*_shapes(P), *_marks(P), *(key(P) for key in KEYS)]
