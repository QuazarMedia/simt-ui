"""The arrows Simt Display and Simt Text add: single, double and hooked, all
with one head.

The head is the SIMT icons' (`barbs` in simt-icons): two arms of the family's
nib that leave one sharp tip along the shaft and flare outward, their sides
curving inward as starlight does. The nib cannot end in a point, so the point
is filled: it runs out from where the arms part. The arms thin toward their
ends as the parentheses do, those ends cut at the family's bearing about the
arrow's axis. Every arrow is that head on a shaft: the diagonals bow as the
arrow-up-right icon does, and the return sign sweeps as the enter icon does.
The nib gives a level shaft the weight of the minus, and an upright one is
drawn halfway from the stem to it. An opposite arrow is the mirror or the half
turn of its partner.
"""
from __future__ import annotations

import math
from collections.abc import Callable, Mapping
from typing import Optional

from geom import Cap, Contour, Nib, Path, Point, bbox, contour_from_segments, mirror_x, shift, split_cubic
from latin_base import B, CAP, ROUND_K, Glyph, centre, rotated180
from latin_signs import MATH

# Shared advances, before the weight's width: level arrows, upright ones and
# diagonals.
LEVEL_ADV = 850
UPRIGHT_ADV = 560
SLANT_ADV = 620
BOTH_DOUBLE_ADV = 1060  # of ⇔, whose two deep heads need the length
# The room of ⇑ and ⇓ between their side bearings, as the pair first shipped
# them: this much, and a share of the stem that rises with the family's bearing.
STANDING_DOUBLE_INK = 526.5
STANDING_DOUBLE_STEM = (0.211, 0.0095)  # the share at no bearing, and per degree
LEVEL_SIDE = 55         # bearing of a level arrow, so its ink is as wide as every other's
SLANT_LENGTH = 720      # of a diagonal
HEAD_REACH = 240        # how far an arm's end stands from the axis
HEAD_GROW = 40          # what it grows per heft
DOUBLE_GROW = 30        # how much wider a double head is
# The head's shape, the icons' `barbs`: how deep it is for its reach, and the
# two handles of an arm, from its end to the tip, as shares of the head's depth
# behind the tip and of its reach beside the axis.
HEAD_DEPTH = 1.04
BOW = ((0.892, 0.408), (0.577, 0.088))
ARM_END_PEN = 0.82      # the pen at an arm's end, against its full width
PART = 2.0              # where the point starts on an arm, in half pens off the axis
POINT_HANDLE = 0.6      # how full the point's sides are drawn
ARM_OVERLAP = 0.05      # how far back, along an arm, the point is rooted in it
DOUBLE_AIR = 96         # air between the two shafts of a double arrow
PAIRED_HEAD = 0.8       # the two heads of ↔ and ↕, smaller so they stay apart
STACKED_RISE = 50       # how far ↕ passes the cap height, and the baseline
# The shaft of the arrow-up-right icon, as shares of its length: where the
# handle of its curve stands behind the tip and beside the chord, and the
# degrees the head is turned from the chord.
SLANT_BOW = (0.512, 0.031)
SLANT_HEAD_TURN = -2.0
ARM_PEN = 0.9           # of the Regular stem, a little lighter than < >
ARM_PEN_GROW = 0.45     # how fast it grows beside the stem, to keep the flare open
HOOK_RADIUS = 125       # of the turn of the hooked arrows
HOOK_TAIL = 110         # the hook's return past its turn
ENTER_HEAD = 0.8        # the return sign's head, smaller as the enter icon's
# The sweep of the enter icon: how far down its height the first handle
# stands, and how far along its width the second.
ENTER_SWEEP = (0.628, 1 / 3)


def _head_size(b: B, double: bool, size: float = 1.0) -> tuple[float, float]:
    """(depth, reach) of a head; a double head is larger."""
    reach = (HEAD_REACH + HEAD_GROW * b.heft + (DOUBLE_GROW if double else 0)) * size
    return HEAD_DEPTH * reach, reach


def _turn(heading: float, tip: Point) -> Callable[[float, float], Point]:
    """Places a point given along (u) and across (v) an arrow's axis: the tip
    is the origin and u grows toward `heading` degrees."""
    c, s = math.cos(math.radians(heading)), math.sin(math.radians(heading))

    def at(u: float, v: float) -> Point:
        return (tip[0] + u * c - v * s, tip[1] + u * s + v * c)
    return at


def _arm(depth: float, reach: float) -> tuple[Point, Point, Point, Point]:
    """The centre line of the arm on the positive side, from its end to the
    meeting point at the origin; u along the axis, v across it."""
    (near_u, near_v), (far_u, far_v) = BOW
    return ((-depth, reach), (-near_u * depth, near_v * reach),
            (-far_u * depth, far_v * reach), (0.0, 0.0))


def _along(arm: tuple[Point, Point, Point, Point], across: float) -> float:
    """The parameter at which the arm stands `across` off the axis."""
    low, high = 0.0, 1.0
    for _ in range(30):
        t = (low + high) / 2
        point = split_cubic(*arm, t)[0][3]
        low, high = (t, high) if point[1] > across else (low, t)
    return low


def _arm_pen(b: B) -> float:
    return b.light(ARM_PEN, ARM_PEN_GROW)


def _arm_nib(b: B) -> Nib:
    return Nib(_arm_pen(b), b.ratio)


def _half_arm(b: B, heading: float) -> float:
    """Half the thickness of an arm where it runs along `heading`; the point
    also stands this far ahead of where the arms' centre lines meet."""
    nx, ny = -math.sin(math.radians(heading)), math.cos(math.radians(heading))
    x, y = _arm_nib(b).offset(nx, ny)
    return x * nx + y * ny


def _point(b: B, at: Callable[[float, float], Point], heading: float,
           arm: tuple[Point, Point, Point, Point]) -> Contour:
    """The solid point of a head: from the tip, two sides that curve inward and
    run on into the arms' outer edges where those are PART half pens apart."""
    half = _half_arm(b, heading)
    root = _along(arm, PART * half)
    crotch = split_cubic(*arm, _along(arm, max(half, _shaft_pen(b, heading)[1] / 2)))[0][3]
    nib = _arm_nib(b)
    tip = at(0, 0)
    sides = []
    for side in (1, -1):
        def place(point: Point) -> Point:
            return at(point[0] - half, side * point[1])

        _, _, before, on = split_cubic(*arm, root)[0]
        centre_line, back = place(on), place(split_cubic(*arm, root - ARM_OVERLAP)[0][3])
        ahead = [p - q for p, q in zip(centre_line, place(before))]
        length = math.hypot(*ahead)
        ahead = [v / length for v in ahead]
        ox, oy = nib.offset(-ahead[1], ahead[0])
        out = [p - q for p, q in zip(at(0, side), tip)]
        if ox * out[0] + oy * out[1] < 0:
            ox, oy = -ox, -oy
        outer = (centre_line[0] + ox, centre_line[1] + oy)
        inner = (centre_line[0] - ox, centre_line[1] - oy)
        # the side leaves the tip as the arm's centre line does and ends along the arm
        leave = [p - q for p, q in zip(at(arm[2][0], side * arm[2][1]), tip)]
        gap = (outer[0] - tip[0], outer[1] - tip[1])
        reach = ((gap[0] * ahead[1] - gap[1] * ahead[0]) /
                 (leave[0] * ahead[1] - leave[1] * ahead[0]))
        cross = (tip[0] + reach * leave[0], tip[1] + reach * leave[1])
        handles = [tuple(p + (c - p) * POINT_HANDLE for p, c in zip(end, cross))
                   for end in (tip, outer)]
        sides.append((handles, outer, back, inner))
    (near, outer, back, inner), (far, other_outer, other_back, other_inner) = sides
    corners = [outer, back, inner, at(crotch[0] - half, 0), other_inner, other_back, other_outer]
    return contour_from_segments([
        ("C", tip, *near, outer),
        *(("L", p, q) for p, q in zip(corners, corners[1:])),
        ("C", other_outer, far[1], far[0], tip),
    ])


def arrow_head(b: B, tip: Point, heading: float, double: bool = False, size: float = 1.0) -> None:
    """Two inward-curving arms that leave a point at `tip`, their ends cut at
    the bearing about the axis."""
    arm = _arm(*_head_size(b, double, size))
    at = _turn(heading, tip)
    meet = _half_arm(b, heading)
    end, near, far, on = split_cubic(*arm, _along(arm, PART * meet))[0]
    for side in (1, -1):
        path = Path(at(end[0] - meet, side * end[1]))
        path.C(*(at(u - meet, side * v) for u, v in (near, far, on)))
        b.stroke(path, _arm_pen(b), start=("cut", heading + side * b.design.cut),
                 profile=[(0.0, ARM_END_PEN), (1.0, 1.0)])
    b.c.append(_point(b, at, heading, arm))


def _joint(b: B, heading: float, double: bool, size: float, across: float) -> tuple[float, float]:
    """Where a shaft `across` off the axis runs into the positive arm: how far
    behind the tip, and the arm's slope there in degrees from the axis."""
    arm = _arm(*_head_size(b, double, size))
    _, _, before, (u, v) = split_cubic(*arm, _along(arm, across))[0]
    return (_half_arm(b, heading) - u,
            math.degrees(math.atan2(v - before[1], u - before[0])))


def _shaft_pen(b: B, heading: float) -> tuple[float, float]:
    """The nib width of a shaft along `heading`, and the thickness it draws."""
    upright = math.sin(math.radians(heading)) ** 2
    # a whole stem would stand heavier than the level arrows beside it
    pen = b.W - (b.W - b.H) / 2 * upright
    return pen, pen * (b.ratio + (1 - b.ratio) * upright)


def arrow(b: B, heading: float, length: float, both: bool = False, double: bool = False,
          size: float = 1.0) -> None:
    """An arrow from a tip at the origin, `length` long toward its tail: one
    shaft, or two with `double`; a second head at the tail with `both`."""
    at = _turn(heading, (0, 0))
    pen, thick = _shaft_pen(b, heading)
    offsets = ((thick + DOUBLE_AIR) / 2, -(thick + DOUBLE_AIR) / 2) if double else (0.0,)
    for v in offsets:
        # a single shaft ends inside the point, a double one along the arm it meets
        inset, slope = _joint(b, heading, double, size, abs(v) if v else thick / 2)
        lean = math.copysign(slope, slope * v)
        tip_cap: Cap = ("cut", heading + lean) if v else "butt"
        tail_cap: Cap = ("cut", heading - lean) if v and both else "butt"
        end = -length + inset if both else -length
        b.stroke(Path(at(end, v)).L(at(-inset, v)), pen, start=tail_cap, end=tip_cap)
    arrow_head(b, at(0, 0), heading, double, size)
    if both:
        arrow_head(b, at(-length, 0), heading + 180, double, size)


def _level(b: B, name: str, uni: int, ink: list[Contour], advance: float = LEVEL_ADV) -> Glyph:
    """A level arrow: its ink centred on the math axis and in `advance`."""
    _, y0, _, y1 = bbox(ink)
    b.c = shift(ink, 0, MATH - (y0 + y1) / 2)
    return centre(b, advance * b.sx, name, uni)


def _head_box(b: B, heading: float, double: bool = False,
              size: float = 1.0) -> tuple[float, float, float, float]:
    """The bounds of a head's ink around its tip."""
    probe = B(b.P)
    arrow_head(probe, (0, 0), heading, double, size)
    return bbox(probe.c)


def _spanning(P: Mapping[str, object], heading: float, span: float, both: bool = False,
              double: bool = False) -> list[Contour]:
    """A level or upright arrow whose ink is `span` long, tip to tail."""
    b = B(P)
    size = PAIRED_HEAD if both and not double else 1.0
    # a second head reaches past its own tip as much as the first
    over = _head_box(b, heading, double, size)[3 if heading == 90 else 2] * (2 if both else 1)
    arrow(b, heading, span - over, both, double, size)
    return b.c


def _level_span(b: B, advance: float = LEVEL_ADV) -> float:
    return (advance - 2 * LEVEL_SIDE) * b.sx


def _standing(P: Mapping[str, object], both: bool = False, double: bool = False) -> list[Contour]:
    """An arrow pointing up whose ink stands from the baseline to the cap height;
    with `both`, it passes each by STACKED_RISE."""
    rise = STACKED_RISE if both else 0
    ink = _spanning(P, 90, CAP + 2 * rise, both, double)
    return shift(ink, 0, -rise - bbox(ink)[1])


def _standing_double_advance(b: B) -> float:
    share, per_degree = STANDING_DOUBLE_STEM
    return STANDING_DOUBLE_INK + (share + per_degree * b.design.cut) * b.W + 2 * b.P["sp"]["S"]


def _upright(b: B, name: str, uni: int, ink: list[Contour], advance: Optional[float] = None) -> Glyph:
    b.c = ink
    return centre(b, advance or UPRIGHT_ADV * b.sx, name, uni)


def _turned(ink: list[Contour]) -> list[Contour]:
    """The same ink turned half way round inside its own box."""
    x0, y0, x1, y1 = bbox(ink)
    return rotated180(ink, (x0 + x1) / 2, (y0 + y1) / 2)


def _mirrored(ink: list[Contour]) -> list[Contour]:
    x0, _, x1, _ = bbox(ink)
    return mirror_x(ink, (x0 + x1) / 2)


def _straight(P: Mapping[str, object]) -> list[Glyph]:
    """← ↑ → ↓ ↔ ↕ and ⇐ ⇑ ⇒ ⇓ ⇔."""
    span = _level_span(B(P))
    out = []
    for names, double in ((("arrowleft", 0x2190, "arrowright", 0x2192, "arrowboth", 0x2194), False),
                          (("arrowdblleft", 0x21D0, "arrowdblright", 0x21D2, "arrowdblboth", 0x21D4), True)):
        left, left_uni, right, right_uni, both, both_uni = names
        ink = _spanning(P, 0, span, double=double)
        out.append(_level(B(P), right, right_uni, ink))
        out.append(_level(B(P), left, left_uni, _mirrored(ink)))
        advance = BOTH_DOUBLE_ADV if double else LEVEL_ADV
        ink = _spanning(P, 0, _level_span(B(P), advance), True, double)
        out.append(_level(B(P), both, both_uni, ink, advance))
    for names, double in ((("arrowup", 0x2191, "arrowdown", 0x2193), False),
                          (("arrowdblup", 0x21D1, "arrowdbldown", 0x21D3), True)):
        up, up_uni, down, down_uni = names
        ink = _standing(P, double=double)
        # a double head is wider than the single arrows' advance
        advance = _standing_double_advance(B(P)) if double else None
        out.append(_upright(B(P), up, up_uni, ink, advance))
        out.append(_upright(B(P), down, down_uni, _turned(ink), advance))
    out.append(_upright(B(P), "arrowupdn", 0x2195, _standing(P, both=True)))
    return out


def _slanted(P: Mapping[str, object]) -> list[Glyph]:
    """↖ ↗ ↘ ↙: one arrow at 45 degrees with a bowed shaft, mirrored and turned."""
    b = B(P)
    at = _turn(45, (0, 0))
    heading = 45 + SLANT_HEAD_TURN
    pen, thick = _shaft_pen(b, 45)
    inset, _ = _joint(b, heading, False, 1.0, thick / 2)
    tail, end = at(-SLANT_LENGTH, 0), _turn(heading, (0, 0))(-inset, 0)
    handle = at(-SLANT_BOW[0] * SLANT_LENGTH, SLANT_BOW[1] * SLANT_LENGTH)
    # the icon's quadratic curve, as a cubic
    first, second = (tuple(p + (h - p) * 2 / 3 for p, h in zip(point, handle))
                     for point in (tail, end))
    b.stroke(Path(tail).C(first, second, end), pen)
    arrow_head(b, (0, 0), heading)
    ink = b.c
    _, y0, _, y1 = bbox(ink)
    ink = shift(ink, 0, MATH - (y0 + y1) / 2)
    out = []
    for name, uni, turned in (("uni2196", 0x2196, _mirrored(ink)), ("uni2197", 0x2197, ink),
                              ("uni2198", 0x2198, _turned(_mirrored(ink))), ("uni2199", 0x2199, _turned(ink))):
        part = B(P)
        part.c = turned
        out.append(centre(part, SLANT_ADV * b.sx, name, uni))
    return out


def _hook(P: Mapping[str, object]) -> list[Glyph]:
    """↩ ↪: the shaft turns round in a bowl and comes back over itself."""
    b = B(P)
    radius = HOOK_RADIUS + HEAD_GROW * b.heft
    end = _level_span(b) - _head_box(b, 0)[2] - b.W / 2
    turn = end - radius
    inset, _ = _joint(b, 180, False, 1.0, b.H / 2)
    path = Path((inset, 0)).L((turn, 0))
    path.C((turn + radius * ROUND_K, 0), (end, radius * (1 - ROUND_K)), (end, radius))
    path.C((end, radius * (1 + ROUND_K)), (turn + radius * ROUND_K, 2 * radius), (turn, 2 * radius))
    path.L((turn - HOOK_TAIL * b.sx, 2 * radius))
    b.stroke(path)
    arrow_head(b, (0, 0), 180)
    return [_level(B(P), "uni21A9", 0x21A9, b.c), _level(B(P), "uni21AA", 0x21AA, _mirrored(b.c))]


def corner(P: Mapping[str, object]) -> Glyph:
    """↵: a stem entered on the bearing that sweeps down into the head."""
    b = B(P)
    _, low, over, _ = _head_box(b, 0, size=ENTER_HEAD)
    foot = -low
    x = _level_span(b) - over - b.W / 2
    # the cut's higher corner stands at the cap height
    top = CAP - b.drop / 2
    down, along = ENTER_SWEEP
    inset, _ = _joint(b, 180, False, ENTER_HEAD, b.H / 2)
    path = Path((x, top)).C((x, top - down * (top - foot)), (x * (1 - along), foot), (inset, foot))
    b.stroke(path, start=("cut", b.design.cut))
    arrow_head(b, (0, foot), 180, size=ENTER_HEAD)
    return centre(b, LEVEL_ADV * b.sx, "uni21B5", 0x21B5)


def glyphs(P: Mapping[str, object], by: Mapping[str, Glyph]) -> list[Glyph]:
    return [*_straight(P), *_slanted(P), *_hook(P), corner(P)]
