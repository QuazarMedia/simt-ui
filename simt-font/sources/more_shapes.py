"""The geometric shapes, marks and key signs Simt Display and Simt Text add.

Shapes keep one size in every weight and stand on the middle of the capital
height. A filled shape and its open form share the outer edge; the open line
is the nib, light. Keys are drawn between the baseline and the capital height.
"""
from __future__ import annotations

import math
from collections.abc import Mapping, Sequence

from geom import Contour, Path, Point, bbox, disc, meet, poly, rect, ring, shift, signed_area
from latin_base import B, CAP, ROUND_K, Glyph, centre, centre_ink, oval_arc_path, scaled
from more_arrows import arrow, corner

MIDDLE = CAP / 2
# One advance for the shapes, the check boxes, the check and the cross.
SHAPE_ADV = 720
SQUARE = 460                      # side of the square
CIRCLE = 255                      # radius: as much ink as the square
DIAMOND = (280, 310)              # half width and half height
TRIANGLE = (590, 510)             # base and height
STAR = (330, 0.48)                # outer radius, and the inner one against it
BOX = (290, 305)                  # half width and half height of the check box
BOX_K = 0.9                       # its corners: rounded, which the square's are not
OPEN_PEN = 0.7                    # pen of an open shape, against the stem
BOX_PEN = 0.6                     # the check box's is lighter still
CHECK_IN_BOX = 0.58               # the check, as the box holds it
OUTLINE_PEN = 0.8                 # the line of an outlined key, against the stem
TAB_AIR = 50                      # between the tab arrow's tip and its bar
ESCAPE_HEAD = 0.7                 # the escape arrow's head, against the arrows'


def _polar(cx: float, cy: float, r: float, degrees: float) -> Point:
    a = math.radians(degrees)
    return (cx + r * math.cos(a), cy + r * math.sin(a))


def _outlined(corners: Sequence[Point], t: float, ratio: float) -> list[Contour]:
    """A polygon drawn as a line inside its own edge: each side is as thick as
    the nib `t` wide and `t * ratio` high draws a stroke in its direction."""
    turn = 1 if signed_area(corners) > 0 else -1
    sides = []
    for p, q in zip(corners, [*corners[1:], corners[0]]):
        dx, dy = q[0] - p[0], q[1] - p[1]
        length = math.hypot(dx, dy)
        inset = math.hypot(t * dy, t * ratio * dx) / length
        ox, oy = -dy / length * inset * turn, dx / length * inset * turn
        sides.append(((p[0] + ox, p[1] + oy), (q[0] + ox, q[1] + oy)))
    inner = [meet(*sides[i - 1], *side) for i, side in enumerate(sides)]
    hole = poly(*inner)[0]
    hole.hole = True
    return [*poly(*corners), hole]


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

    square = [(mid + x * SQUARE / 2, MIDDLE + y * SQUARE / 2)
              for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    rx, ry = DIAMOND
    diamond = [(mid + rx, MIDDLE), (mid, MIDDLE + ry), (mid - rx, MIDDLE), (mid, MIDDLE - ry)]
    outer, inner = STAR
    star = [_polar(mid, 0, outer * (inner if i % 2 else 1), 90 + i * 36) for i in range(10)]
    low, high = min(y for _, y in star), max(y for _, y in star)
    star = [(x, y + MIDDLE - (low + high) / 2) for x, y in star]

    drawn = {
        0x25CF: disc(mid, MIDDLE, CIRCLE, k=ROUND_K),
        0x25CB: ring(mid, MIDDLE, CIRCLE, CIRCLE, CIRCLE - t, CIRCLE - t * b.ratio, k=ROUND_K),
    }
    for filled, hollow, corners in ((0x25A0, 0x25A1, square), (0x25C6, 0x25C7, diamond),
                                    (0x2605, 0x2606, star)):
        drawn[filled] = poly(*corners)
        drawn[hollow] = _outlined(corners, t, b.ratio)

    # the triangle turned about its centroid: up, left, down, right
    base, height = TRIANGLE
    corners = [(0, height * 2 / 3), (-base / 2, -height / 3), (base / 2, -height / 3)]
    for uni in (0x25B2, 0x25C0, 0x25BC, 0x25B6):
        drawn[uni] = poly(*[(mid + x, MIDDLE + y) for x, y in corners])
        corners = [(-y, x) for x, y in corners]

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
    """A short falling stroke into a long rising one, the ends on the bearing."""
    b = B(P)
    cut = ("tilt", b.design.cut / 2)
    b.stroke(b.path((0, 330)).L((165, 130)).L((500, 590)), start=cut, end=cut, miter_limit=2)
    return _level(b.c)


def _marks(P: Mapping[str, object]) -> list[Glyph]:
    b = B(P)
    adv = round(SHAPE_ADV * b.sx)
    check = Glyph("uni2713", 0x2713, adv, centre_ink(_check(P), adv))
    cut = ("tilt", b.design.cut / 2)
    for start, end in (((0, 590), (400, 110)), ((0, 110), (400, 590))):
        b.stroke(b.path(start).L(end), start=cut, end=cut)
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


def _control(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    b.stroke(b.path((0, 420)).L((200, 680)).L((400, 420)), _key_pen(b),
             start=("cut", 0), end=("cut", 0), miter_limit=2)
    b.c = shift(b.c, 0, CAP - bbox(b.c)[3])
    return b.fit("uni2303", 0x2303, "V", "V")


def _shift_key(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    half, stem, neck = 340, 185, 340
    corners = [(0, CAP), (-half, neck), (-stem, neck), (-stem, 0), (stem, 0), (stem, neck),
               (half, neck)]
    b.c = _outlined([b.pt(p) for p in corners], b.light(OUTLINE_PEN), b.ratio)
    return b.fit("uni21E7", 0x21E7, "S", "S")


def _delete(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    w = b.light(OUTLINE_PEN)
    low, high = 60, CAP - 60
    corners = [(0, MIDDLE), (250, low), (780, low), (780, high), (250, high)]
    b.c = _outlined([b.pt(p) for p in corners], w, b.ratio)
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
    tip = b.x(430)
    b.c = _arrow_to(P, (tip, MIDDLE), 0, tip)
    left = bbox(b.c)[2] + TAB_AIR
    b.c += rect(left, MIDDLE - 250, left + b.W, MIDDLE + 250)
    return b.fit("uni21E5", 0x21E5, "S", "S")


def _escape(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    w = _key_pen(b)
    r = MIDDLE - w * b.ratio / 2                   # the circle's centre line
    b.stroke(oval_arc_path(0, MIDDLE, r, r, 190, 440), w)
    b.c += _arrow_to(P, (-240, MIDDLE + 240), 135, 360, ESCAPE_HEAD)
    return b.fit("uni238B", 0x238B, "S", "S")


KEYS = (_command, _option, _control, _shift_key, _delete, _return, _tab, _escape)


def glyphs(P: Mapping[str, object], by: Mapping[str, Glyph]) -> list[Glyph]:
    return [*_shapes(P), *_marks(P), *(key(P) for key in KEYS)]
