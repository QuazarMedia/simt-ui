"""Simt Display, Arabic: the shapes only this family has.

`GLYPHS` maps the name of a shared drawing (`arabic_build.DRAWINGS`) to the
one that stands in for it, with the same arguments and result.

Meem alone opens, and the initial heh winds as Simt Text's does. The rest answer
what this family's values do to the shared shapes: bigger dots over the same
teeth, a steeper cut on lam-alef's slanted alef, and horizontals much heavier
than verticals in the small shapes.
"""
from __future__ import annotations

import math
from collections.abc import Callable, Mapping
from dataclasses import replace
from functools import partial

from arabic import (Forms, Params, beh_family, lam_alef, meem_family, noon_family, waw_family,
                    yeh_family)
from arabic_base import A
from arabic_extra import arabic_signs
from arabic_heh import heh_family
from arabic_loops import STEM_AT, tah_family
from arabic_marks import arabic_digits, mark_glyphs
from geom import bbox, poly, shift
from latin_base import Glyph

# The clear width of meem's opening in Regular, font units, and how much of the
# stem's growth it follows: a heavier ring needs a wider break to read as one.
OPENING = 72
OPENING_GROWTH = 0.4
# Where it opens, degrees above the horizontal before mirroring: lower than the
# Latin orbit. Nearer the top the ring lies flat, and in Bold the cut through the
# upper end passes over the counter without meeting it.
OPENING_MIDDLE = 40
# Of a dot's width: the air a joined tooth keeps beside its dots. Two teeth side
# by side then hold their pairs twice as far apart as the dots within a pair.
DOT_ROOM = 0.3
# The heading of waw's tail in Regular, degrees, and how far it has steepened once
# the stem has grown by its own width. It follows the cube of the growth: only Bold's
# horizontals ripple under the shared heading, and a steeper one swells the side.
WAW_TURN = 250
WAW_TURN_FALL = 20
# The nuqta of ٪ and ؉, against the Latin dot: the full size runs into the slash.
SIGN_DOT = 0.9
# The initial heh under this family's heavy horizontals. Less air under the eye
# gives Bold's eye its height. An upright left side turns out of the dome without
# rising past the crest, which in Bold left a lump beside it.
HEH_AIR = 36
HEH_LEAN = -90
# Zah's stem has to stand over its dot, or the two read as the dots of teh
# marbuta. The stem takes alef's height, and the dot, this family's largest,
# gives up the rest: a little smaller, so Bold's stays under the stem; further
# from the stem, where the loop falls away under it; and set that far down,
# below the loop's crest, which still leaves it clear of the fallen side.
ZAH_DOT = 0.86
ZAH_AT = 0.43
ZAH_GAP = -18


# ====================================================================== meem

class _Open(A):
    """An Arabic builder whose loop is left open at the upper left, the Latin
    orbit mirrored."""

    def loop(self, cx: float, cy: float, cw: float, ch: float,
             k: float = 0.58) -> tuple[float, float]:
        rx, ry = cw / 2 + self.v, ch / 2 + self.h
        clear = OPENING * (1 + OPENING_GROWTH * self.heavier)
        # The orbit takes its gap round the frame's outer ring; the clear width
        # is measured in the set letter, whose ring is wider and larger.
        t = math.radians(180 - OPENING_MIDDLE)
        speed = self.s * math.hypot((rx - self.v / 2) * self.wx * math.sin(t),
                                    (ry - self.h / 2) * math.cos(t))
        self.orbit(cx, cy, rx, ry, clear * (rx + ry) / (2 * speed),
                   middle=OPENING_MIDDLE, k=k, lean=-1)
        return rx, ry


# ====================================================================== teeth

def _make_room(P: Params, g: Glyph, form: str) -> None:
    """Lengthen a joined tooth's join until the dots and marks over or under it
    stand DOT_ROOM inside its advance. Without it the pairs of two teeth run
    together into one row of dots, or the dots meet the alef before them."""
    a = A(P)
    body, room = P["design"].arabic_body, P["dot"] * P["design"].arabic_dot * DOT_ROOM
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


# ====================================================================== waw

def display_waw(P: Params, name: str = "uni0648", uni: int = 0x648, hamza: bool = False) -> Forms:
    """The shared waw, its tail turned a little steeper as the weight grows: its
    underside stays one curve under heavy horizontals, and the lighter weights,
    which need no help, keep a side that never swells past the head."""
    return waw_family(P, name, uni, hamza, turn=WAW_TURN - WAW_TURN_FALL * A(P).heavier ** 3)


# ====================================================================== lam-alef

def _slant_top(a: A, height: float, run: float) -> float:
    """The centre line's top of a slanted alef whose high corner is at `height`.
    A slanted stroke is wider across than an upright, so on a steep bearing its
    corner climbs further over the centre line, and the line starts lower."""
    cut = math.radians(a.design.cut)
    top = a.top(height)
    for _ in range(4):
        heading = math.atan2(top, run)                  # down to the right
        across = a.across(math.degrees(heading))        # half width, measured level
        lean = math.pi / 2 - heading                    # from the upright
        top = height - across * math.cos(lean) * math.sin(cut) / math.cos(cut + lean)
    return top


# ====================================================================== marks, digits, signs

def display_marks(P: Params) -> list[Glyph]:
    """The shared harakat, the damma's counter kept open under the pen's heavy
    horizontal: its height grows with that stroke."""
    return mark_glyphs(P, damma_ratio=P["design"].arabic_horizontal)


def display_signs(P: Params, latin: Mapping[str, Glyph]) -> list[Glyph]:
    """The shared signs, ٪ and ؉ with dots small enough to stand off the slash."""
    smaller = {**P, "design": replace(P["design"], arabic_dot=SIGN_DOT)}
    own = {g.name: g for g in arabic_signs(smaller, latin) if g.name in ("uni066A", "uni0609")}
    return [own.get(g.name, g) for g in arabic_signs(P, latin)]


GLYPHS: Mapping[str, Callable[..., object]] = {
    "meem_family": partial(meem_family, pen=_Open),
    "beh_family": _roomy(beh_family),
    "noon_family": _roomy(noon_family),
    "yeh_family": _roomy(yeh_family),
    "waw_family": display_waw,
    "heh_family": partial(heh_family, air=HEH_AIR, lean=HEH_LEAN),
    "tah_family": partial(tah_family, full_stem=True, stem_at=STEM_AT, dot_at=ZAH_AT,
                          dot_size=ZAH_DOT, dot_gap=ZAH_GAP),
    "lam_alef": partial(lam_alef, slant_top=_slant_top),
    "mark_glyphs": display_marks,
    # the first cup of ٢ and ٣ low enough to leave no sliver in the upright's cut
    "arabic_digits": partial(arabic_digits, cup_start=0.48),
    "arabic_signs": display_signs,
}
