"""Simt Text, Arabic: the shapes only this family has.

`GLYPHS` maps the name of a shared drawing (`arabic_build.DRAWINGS`) to the
one that stands in for it, with the same arguments and result.

Small text needs letters that are told apart at a glance: the initial heh is
one winding stroke and not a split ring, lam and alef turn into each other as
one letter, and a madda stands off its alef by more in the heavier weights.
"""
from __future__ import annotations

import math
from collections.abc import Callable, Mapping
from typing import Optional

import arabic
from arabic import Forms, Params, form_name, form_uni
from arabic_base import TOOTH, A
from geom import bbox, shift
from latin_base import Glyph

# The initial heh, in drawing units: where the left side and the right side
# stand, how wide its eye is, and the air under the eye.
HEH_LEFT, HEH_RIGHT, HEH_EYE, HEH_AIR = 34, 320, 190, 48
HEH_PEN = 0.72      # the pen inside the eye, against the stem: the knot stays open
MADDA_LIFT = 0.4    # how much of the stem's added weight a madda moves up by


def _initial_heh(P: Params, name: str, uni: int) -> Glyph:
    """The initial heh in one stroke: along the baseline, up the right side,
    over a dome, down the left side and round into a small eye that hangs over
    the foot. A split ring read as a barred zero here; a dome that winds into
    its own eye reads as heh and as nothing else. The eye's pen is lighter, so
    it stays open when the letter is bold."""
    a = A(P)
    h, v = a.h, a.v
    xl, xr = HEH_LEFT + v / 2, HEH_RIGHT + v / 2 + 1.6 * a.e
    yt = TOOTH - h / 2
    eye_foot = HEH_AIR + h * (1 + HEH_PEN / 2)      # the air over the join, then the eye's own pen
    eye_side = xl + HEH_EYE + 0.8 * a.e
    mid = (eye_foot + yt) / 2
    half = xl + HEH_EYE / 2
    turn = a.spline([(0, h / 2, 0), (xr - 84, h / 2, 0), (xr, 124, 90),
                     (xl + 130 + a.e / 2, yt, 180), (xl + 4, mid + 12, -92), (half, eye_foot, -8),
                     (eye_side, mid - 14, 94), (half + 2, yt - 4, 152)])
    a.stroke(turn, profile=[(0.0, 1.0), (0.62, 1.0), (0.74, HEH_PEN), (1.0, HEH_PEN)])
    a.freeze()
    a.ax = (xl + xr) / 2
    return a.finish(form_name(name, "init"), form_uni(uni, "init"), "join", "O")


def heh_family(P: Params, name: str = "uni0647", uni: int = 0x647,
               marbuta: bool = False) -> Forms:
    """The shared heh, its initial form drawn as one winding stroke."""
    forms = arabic.heh_family(P, name, uni, marbuta)
    if "init" in forms:
        forms["init"] = _initial_heh(P, name, uni)
    return forms


def _lift_madda(P: Params, g: Glyph) -> None:
    """Move a glyph's madda up by part of the weight's added stem: its pen is
    heavier along the line, so at one height it would close on the alef."""
    a = A(P)
    top = a.alef * a.s      # the alef under a madda stops here: all ink above it is the madda
    marks = [c for c in g.contours if bbox([c])[1] > top]
    kept = [c for c in g.contours if bbox([c])[1] <= top]
    g.contours = kept + shift(marks, 0, MADDA_LIFT * a.e * a.s)


def alef_family(P: Params, name: str = "uni0627", uni: int = 0x627,
                mark: Optional[str] = None) -> Forms:
    """The shared alef, a madda lifted."""
    forms = arabic.alef_family(P, name, uni, mark)
    if mark == "madda":
        for g in forms.values():
            _lift_madda(P, g)
    return forms


def lam_alef(P: Params, suffix: str, mark: Optional[str] = None) -> Forms:
    """Lam-alef in one stroke: the lam comes down, turns along the line and
    turns again, up into the leaning alef. Two strokes that only touched at the
    foot read as two letters; one round foot makes them one."""
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        h = a.h
        xa = a.v / 2
        xr = 310 + a.e
        # where the alef's line would reach the foot; the two turns share the way from there
        xk = 150 + a.e / 2
        leg = a.f = (xr - xk) / 2       # `square_foot` squares a turn of this radius
        ytop = a.top(arabic._alef_top(a, mark))
        rise = ytop - h / 2
        run = (xk - xa) * a.wx
        along = leg * a.wx / math.hypot(run, rise)      # the turn's share of the alef's line
        p = a.path((xr, a.top(a.tall))).L((xr, h / 2 + leg))
        p.C((xr, h / 2 + leg * 0.45), (xr - leg * 0.45, h / 2), (xr - leg, h / 2))
        p.C((xk + leg * 0.4, h / 2), (xk - (xk - xa) * along * 0.4, h / 2 + rise * along * 0.4),
            (xk - (xk - xa) * along, h / 2 + rise * along))
        p.L((xa, ytop))
        a.stroke(p, start=a.rise, end=a.rise)
        right: object = "S"
        if form == "fina":
            a.square_foot(xr)
            right = xr + a.v / 2 + 40
            a.join(xr, right)
        a.freeze()
        arabic._alef_mark(a, xa + 10, mark)
        a.ax = xr
        nm = "uni0644_" + suffix + (".fina" if form == "fina" else "")
        out[form] = a.finish(nm, None, "S", right, kind="lig")
        if mark == "madda":
            _lift_madda(P, out[form])
    return out


GLYPHS: Mapping[str, Callable[..., object]] = {
    "heh_family": heh_family, "alef_family": alef_family, "lam_alef": lam_alef}
