"""The arrows Simt Display and Simt Text add: single, double and hooked, all
with one head.

Simt means direction, so the head is drawn as the letters are: two arms of
the family's nib that bow in to meet in one sharp tip, thinning toward their
ends as the parentheses do, those ends cut at the family's bearing about the
arrow's axis. Every arrow is that head on a shaft, drawn along a heading;
the nib gives a level shaft the weight of the minus, and an upright one is
drawn halfway from the stem to it. An opposite arrow is the mirror or the half turn of its partner.
"""
from __future__ import annotations

import math
from collections.abc import Callable, Mapping
from typing import Optional

from geom import Contour, Path, Point, bbox, mirror_x, shift
from latin_base import B, CAP, ROUND_K, Glyph, centre, rotated180
from latin_signs import MATH

# Shared advances, before the weight's width: level arrows, upright ones and
# diagonals.
LEVEL_ADV = 850
UPRIGHT_ADV = 560
SLANT_ADV = 620
BOTH_DOUBLE_ADV = 1060  # of ⇔, whose two deep heads need the length
LEVEL_SIDE = 55         # bearing of a level arrow, so its ink is as wide as every other's
SLANT_LENGTH = 620      # of a diagonal
HEAD_REACH = 210        # how far an arm's end stands from the axis
HEAD_DEPTH = 225        # how far behind the tip it stands
HEAD_GROW = 8           # what each grows per heft
DOUBLE_GROW = 60        # how much deeper and wider a double head is
# The bow of an arm: its two handles, from its end to the tip, as shares of
# the head's depth and reach.
BOW = ((0.67, 0.60), (0.35, 0.32))
ARM_END_PEN = 0.82      # the pen at an arm's end, against the pen at the tip
DOUBLE_AIR = 96         # air between the two shafts of a double arrow
STACKED_HEAD = 0.8      # the two heads of ↕, smaller so they stay apart
STACKED_RISE = 50       # how far ↕ passes the cap height, and the baseline
ARM_PEN = 0.94          # of the stem, as the arms of < >
HOOK_RADIUS = 125       # of the turn of the hooked arrows
HOOK_TAIL = 110         # the hook's return past its turn
CORNER_RADIUS = 130     # of the return sign's corner


def _head_size(b: B, double: bool, size: float = 1.0) -> tuple[float, float]:
    """(depth, reach) of a head; a double head is larger by the same amount."""
    grow = HEAD_GROW * b.heft + (DOUBLE_GROW if double else 0)
    return (HEAD_DEPTH + grow) * size, (HEAD_REACH + grow) * size


def _turn(heading: float, tip: Point) -> Callable[[float, float], Point]:
    """Places a point given along (u) and across (v) an arrow's axis: the tip
    is the origin and u grows toward `heading` degrees."""
    c, s = math.cos(math.radians(heading)), math.sin(math.radians(heading))

    def at(u: float, v: float) -> Point:
        return (tip[0] + u * c - v * s, tip[1] + u * s + v * c)
    return at


def arrow_head(b: B, tip: Point, heading: float, double: bool = False, size: float = 1.0) -> None:
    """Two bowed arms meeting at `tip`, their ends cut at the bearing about the
    axis."""
    at = _turn(heading, tip)
    depth, reach = _head_size(b, double, size)
    (near_u, near_v), (far_u, far_v) = ((depth * u, reach * v) for u, v in BOW)
    path = Path(at(-depth, reach))
    path.C(at(-near_u, near_v), at(-far_u, far_v), at(0, 0))
    path.C(at(-far_u, -far_v), at(-near_u, -near_v), at(-depth, -reach))
    b.stroke(path, b.W * ARM_PEN, start=("cut", heading + b.design.cut),
             end=("cut", heading - b.design.cut),
             profile=[(0.0, ARM_END_PEN), (0.5, 1.0), (1.0, ARM_END_PEN)])


def _arrow(b: B, heading: float, length: float, both: bool = False, double: bool = False,
           size: float = 1.0) -> None:
    """An arrow from a tip at the origin, `length` long toward its tail: one
    shaft, or two with `double`; a second head at the tail with `both`."""
    at = _turn(heading, (0, 0))
    upright = math.sin(math.radians(heading)) ** 2
    # a whole stem would stand heavier than the level arrows beside it
    pen = b.W - (b.W - b.H) / 2 * upright
    depth, reach = _head_size(b, double, size)
    offsets = (0.0,)
    if double:
        thick = pen * (b.ratio + (1 - b.ratio) * upright)
        offsets = ((thick + DOUBLE_AIR) / 2, -(thick + DOUBLE_AIR) / 2)
    for v in offsets:
        # a shaft off the axis stops on the arm it runs into
        inset = abs(v) * depth / reach
        end = -length + inset if both else -length
        b.stroke(Path(at(end, v)).L(at(-inset, v)), pen)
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
    size = STACKED_HEAD if both and heading == 90 else 1.0
    # a second head reaches past its own tip as much as the first
    over = _head_box(b, heading, double, size)[3 if heading == 90 else 2] * (2 if both else 1)
    _arrow(b, heading, span - over, both, double, size)
    return b.c


def _level_span(b: B, advance: float = LEVEL_ADV) -> float:
    return (advance - 2 * LEVEL_SIDE) * b.sx


def _standing(P: Mapping[str, object], both: bool = False, double: bool = False) -> list[Contour]:
    """An arrow pointing up whose ink stands from the baseline to the cap height;
    with `both`, it passes each by STACKED_RISE."""
    rise = STACKED_RISE if both else 0
    ink = _spanning(P, 90, CAP + 2 * rise, both, double)
    return shift(ink, 0, -rise - bbox(ink)[1])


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
    side = P["sp"]["S"]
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
        x0, _, x1, _ = bbox(ink)
        # a double head is wider than the single arrows' advance
        advance = x1 - x0 + 2 * side if double else None
        out.append(_upright(B(P), up, up_uni, ink, advance))
        out.append(_upright(B(P), down, down_uni, _turned(ink), advance))
    out.append(_upright(B(P), "arrowupdn", 0x2195, _standing(P, both=True)))
    return out


def _slanted(P: Mapping[str, object]) -> list[Glyph]:
    """↖ ↗ ↘ ↙: one arrow at 45 degrees, mirrored and turned."""
    b = B(P)
    _arrow(b, 45, SLANT_LENGTH)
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
    path = Path((0, 0)).L((turn, 0))
    path.C((turn + radius * ROUND_K, 0), (end, radius * (1 - ROUND_K)), (end, radius))
    path.C((end, radius * (1 + ROUND_K)), (turn + radius * ROUND_K, 2 * radius), (turn, 2 * radius))
    path.L((turn - HOOK_TAIL * b.sx, 2 * radius))
    b.stroke(path)
    arrow_head(b, (0, 0), 180)
    return [_level(B(P), "uni21A9", 0x21A9, b.c), _level(B(P), "uni21AA", 0x21AA, _mirrored(b.c))]


def _corner(P: Mapping[str, object]) -> Glyph:
    """↵: a stem entered on the bearing that turns a round corner into the head."""
    b = B(P)
    _, low, over, _ = _head_box(b, 0)
    foot = -low
    x = _level_span(b) - over - b.W / 2
    radius = CORNER_RADIUS + HEAD_GROW * b.heft
    # the cut's higher corner stands at the cap height
    path = Path((x, CAP - b.drop / 2)).L((x, foot + radius))
    path.C((x, foot + radius * (1 - ROUND_K)), (x - radius * (1 - ROUND_K), foot), (x - radius, foot))
    path.L((0, foot))
    b.stroke(path, start=("cut", b.design.cut))
    arrow_head(b, (0, foot), 180)
    return centre(b, LEVEL_ADV * b.sx, "uni21B5", 0x21B5)


def glyphs(P: Mapping[str, object], by: Mapping[str, Glyph]) -> list[Glyph]:
    return [*_straight(P), *_slanted(P), *_hook(P), _corner(P)]
