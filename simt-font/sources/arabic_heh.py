"""The initial heh of Simt Display and Simt Text, drawn once with each family's pen.

`heh_family` stands in for the shared drawing of the same name. A split ring
read as a barred zero, in a heading as in small text.
"""
from __future__ import annotations

import arabic
from arabic import Forms, Params, form_name, form_uni
from arabic_base import TOOTH, A
from latin_base import Glyph

# The initial heh, in drawing units: where the left side and the right side
# stand, and how wide its eye is.
HEH_LEFT, HEH_RIGHT, HEH_EYE = 34, 320, 190
HEH_RISE = 1.6      # how much of the stem's growth its dome rises by: a heavy eye keeps its height
HEH_AIR = 48        # the air under the eye
HEH_LEAN = -92      # degrees, the left side's heading where the dome turns down into it
HEH_PEN = 0.72      # the pen inside the eye, against the stem: the knot stays open


def _initial_heh(P: Params, name: str, uni: int, air: float, lean: float) -> Glyph:
    """The initial heh in one stroke: along the baseline, up the right side,
    over a dome, down the left side and round into a small eye that hangs over
    the foot. A split ring read as a barred zero here; a dome that winds into
    its own eye reads as heh and as nothing else. The eye's pen is lighter, so
    it stays open when the letter is bold."""
    a = A(P)
    h, v = a.h, a.v
    xl, xr = HEH_LEFT + v / 2, HEH_RIGHT + v / 2 + 2.0 * a.e
    yt = TOOTH + HEH_RISE * a.e - h / 2
    eye_foot = air + h * (1 + HEH_PEN / 2)      # the air over the join, then the eye's own pen
    eye_side = xl + HEH_EYE + 1.3 * a.e
    mid = (eye_foot + yt) / 2
    half = xl + HEH_EYE / 2
    turn = a.spline([(0, h / 2, 0), (xr - 84, h / 2, 0), (xr, 124, 90),
                     (xl + 130 + a.e / 2, yt, 180), (xl + 4, mid + 12, lean), (half, eye_foot, -8),
                     (eye_side, mid - 14, 94), (half + 2, yt - 4, 152)])
    a.stroke(turn, profile=[(0.0, 1.0), (0.62, 1.0), (0.74, HEH_PEN), (1.0, HEH_PEN)])
    a.freeze()
    a.ax = (xl + xr) / 2
    return a.finish(form_name(name, "init"), form_uni(uni, "init"), "join", "O")


def heh_family(P: Params, name: str = "uni0647", uni: int = 0x647,
               marbuta: bool = False, air: float = HEH_AIR, lean: float = HEH_LEAN) -> Forms:
    """The shared heh, its initial form drawn as one winding stroke. `air`: the
    room under its eye; `lean`: the heading of its left side."""
    forms = arabic.heh_family(P, name, uni, marbuta)
    if "init" in forms:
        forms["init"] = _initial_heh(P, name, uni, air, lean)
    return forms
