"""The Arabic drawings Simt Display and Simt Text share, each with its own pen.

`GLYPHS` maps the name of a shared drawing (`arabic_build.DRAWINGS`) to the
one that stands in for it in both families, with the same arguments and result.

One rule of length holds for every letter, measured against alef: the short
uprights stand at about half its height, the round heads and points a little
over them, and the letters that end a word are kept short. Hah alone and final
keeps the head it has when joined, which runs right to a point and falls back
under itself into an open bowl; ain ends in the same bowl.
"""
from __future__ import annotations

import math
from collections.abc import Callable, Mapping
from functools import partial
from typing import Optional

import arabic
from arabic import Forms, Params, form_name, form_uni
from arabic_base import TOOTH, A, Node
from arabic_loops import STEM_AT, sad_family, tah_family
from geom import bbox, poly, shift
from latin_base import Glyph

# Of a dot's width: the air a joined tooth keeps beside its dots. Two teeth side
# by side then hold their pairs twice as far apart as the dots within a pair.
DOT_ROOM = 0.3
LOOP = 236          # the clear width of the loop of sad and tah in Regular, drawing units
# Hah and ain, in drawing units but for the depth and the dot's height.
HAH_BOWL = -270     # the bottom of the open bowl, font units: under noon's, for jeem's dot
HEAD_AT = 40        # the head's free end, from the bowl's left side
HEAD_RUN = 232      # from there to its point, in Regular
HEAD_DROP = 38      # how far the point stands under the free end
FALL = 207          # degrees, the heading in which the body leaves the point
BOWL_END = -6       # how far right of the head's point the bowl ends
DOT_AT = 176        # jeem's dot, from the bowl's left side
DOT_MIDDLE = 28     # its middle, in font units
DOT_RISE = 0.3      # how much of the added weight it rises by
THREE = 0.66        # tcheh's dots, against jeem's


def open_bowl(a: A, xl: float, xt: float, side: float = -50) -> list[Node]:
    """The bowl of hah and ain after its start: down the left side, along the
    bottom and up a little to its end at xt. side: the height at which the left
    side runs straight down."""
    yb = a.low(HAH_BOWL)
    return [(xl, side, 270), (xl + (xt - xl) * 0.52, yb, 0), (xt, yb + 46, 24)]


def _bowled_hah(P: Params, name: str, uni: int, form: str, dot: Optional[str]) -> Glyph:
    """Hah alone or final, its pointed head over an open bowl. dot: None,
    'above', 'below' (jeem) or 'three' (tcheh)."""
    a = A(P)
    h, left = a.h, a.v / 2
    xl = left + HEAD_AT
    xv = xl + HEAD_RUN + a.e * 0.9
    yl = arabic._hat(a)
    yv = yl - HEAD_DROP
    turn = open_bowl(a, left, xv + BOWL_END)
    start, end = ("cut", 90 + a.design.cut), ("tilt", 0)
    right: object = "S"
    if form == "isol":
        head = a.path((xl, yl)).L((xv, yv))
        a.stroke(a.chain(head, a.spline([(xv, yv, FALL)] + turn)), start=start, end=end)
    else:
        # the join turns up into the point, so the bowl stays open for its
        # dots; head and join end in one upright side
        right = xv + a.f + 24
        side = xv + a.v / (2 * a.wx)
        a.stroke(a.path((xl, yl)).L((side, yv - HEAD_DROP * (side - xv) / HEAD_RUN)), start=start,
                 end=("cut", 90))
        a.nodes([(xv, yv, FALL)] + turn, end=end)
        a.tooth(xv, yv, exit=right, toward=1, flat=True)
    a.freeze()
    if dot == "above":
        a.dots(1, (xl + xv) / 2 - 10, yl + h / 2, gap=60)
    elif dot:
        n = 1 if dot == "below" else 3
        size = a.d if n == 1 else a.d * THREE - a.e * 0.55
        lean = size * math.tan(math.radians(a.design.cut)) / 2
        middle = (DOT_MIDDLE + DOT_RISE * a.e) / a.s + (size * 0.72 if n == 3 else 0)
        a.dots(n, left + DOT_AT + a.e * (0.5 if n == 1 else 0.8), middle + size / 2 + lean,
               below=True, size=size)
    a.ax = (xl + xv) / 2
    return a.finish(form_name(name, form), form_uni(uni, form), "O", right)


def hah_family(P: Params, name: str, uni: int, dot: Optional[str] = None) -> Forms:
    """The shared hah, its forms alone and final drawn with a pointed head."""
    forms = arabic.hah_family(P, name, uni, dot)
    return {**forms, **{form: _bowled_hah(P, name, uni, form, dot) for form in ("isol", "fina")}}


# ====================================================================== teeth

def _make_room(P: Params, g: Glyph, form: str) -> None:
    """Lengthen a joined tooth's join until the dots and marks over or under it
    stand DOT_ROOM inside its advance. Without it the pairs of two teeth run
    together into one row of dots, or the dots meet the alef before them."""
    a = A(P)
    body, room = a.short(TOOTH) * a.s, P["dot"] * P["design"].arabic_dot * DOT_ROOM
    marks = [c for c in g.contours if bbox([c])[1] > body or bbox([c])[3] < 0]
    if not marks:
        return
    x0, _, x1, _ = bbox(marks)
    left, right = max(0, round(room - x0)), max(0, round(room - (g.adv - x1)))
    g.contours = shift(g.contours, left)
    h = a.join_h
    if left:
        g.contours += poly((0, 0), (left + 1, 0), (left + 1, h), (0, h))
    if right and form == "medi":
        end = g.adv + left
        g.contours += poly((end - 1, 0), (end + right, 0), (end + right, h), (end - 1, h))
    g.adv += left + right
    g.anchors["ax"] += left


def _roomy(shared: Callable[..., Forms]) -> Callable[..., Forms]:
    """A tooth letter's family, its joined teeth given room for their dots."""
    def draw(P: Params, *args: object, **kwargs: object) -> Forms:
        forms = shared(P, *args, **kwargs)
        for form in ("init", "medi"):
            _make_room(P, forms[form], form)
        return forms
    return draw


GLYPHS: Mapping[str, Callable[..., object]] = {
    "beh_family": _roomy(partial(arabic.beh_family, tah_gap=73)),
    "noon_family": _roomy(arabic.noon_family),
    "yeh_family": _roomy(partial(arabic.yeh_family, bowl=310, run=16, lap=(250, 228))),
    "hah_family": hah_family,
    "ain_family": partial(arabic.ain_family, bowl=open_bowl, end=("tilt", 0)),
    "sad_family": partial(sad_family, counter=LOOP),
    # zah's stem takes alef's height, to stand over its dot and not beside it
    "tah_family": partial(tah_family, counter=LOOP, full_stem=True, stem_at=STEM_AT),
    # dal's flat foot on the line stands off the next letter as an upright does
    "dal_family": partial(arabic.dal_family, left="S"),
    "feh_family": partial(arabic.feh_family, boat=260, bowl=240),
}
