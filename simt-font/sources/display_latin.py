"""Simt Display, Latin: the shapes only this family has.

`GLYPHS` maps a glyph's name to its drawing, which takes the weight's values
and returns that glyph (`latin.Drawing`). A letter replaced here carries into
its accented forms and ligatures. Letters the shared code draws from another
letter's function (ø, đ, ħ, ł, ª, º and the like) keep the shared shape until
they are replaced by name too.

What Simt Display does with the common skeleton:

- o, O and Q are orbits that never close; everything else that is round stays
  closed;
- e's bar climbs across the bowl;
- the arms of v w y A V thin as they reach their vertex;
- a capital stem that ends in the open takes the bearing cut, as a small one
  does;
- the feet of l and t run out fine along the baseline, and j's tail hangs from
  under its cut.
"""
from __future__ import annotations

import math
from collections.abc import Mapping

from geom import KAPPA, Contour, bbox, contour_from_segments
import latin_extended
import latin_lower
import latin_upper
from latin import Drawing, ligature
from latin_base import B, CAP, Glyph, refit
from latin_extended import g_Eng, g_Hbar, g_Lslash, g_Thorn
from latin_lower import O_RX, g_o, horizon_tail, o_ry, y_right_arm
from latin_signs import _ordinal
from latin_upper import O_RX as CAP_RX, O_RY as CAP_RY
from latin_upper import _cb, _fit, g_E, g_H, g_I, g_J, g_K, g_L, g_N, g_O, g_U, q_tail

Params = Mapping[str, object]

# An arm's width at its top and at its vertex, against the pen.
TAPER = (1.0, 0.6)
# The flat of a tapered vee's vertex, against the pen.
VERTEX = 0.3


# ---------------------------------------------------------------- the open orbit

def _gap(b: B) -> float:
    """How much of its line an orbit leaves undrawn: enough to read as an
    opening at 24 px, growing with the pen so a heavy one does not fill it."""
    return 42 + 0.36 * b.W


def g_o_open(P: Params) -> Glyph:
    """The o whose line stops short of itself in the upper right."""
    b = B(P)
    x = b.design.x_height
    b.orbit(O_RX, x / 2, O_RX, o_ry(b), _gap(b))
    return b.fit("o", 0x6F, "O", "O")


def g_O_open(P: Params) -> Glyph:
    b = _cb(P)
    b.orbit(CAP_RX, CAP / 2, CAP_RX, CAP_RY, _gap(b), k=0.6)
    return _fit(b, "O", 0x4F, "O", "O")


def g_Q(P: Params) -> Glyph:
    """The open O, with the horizon tail that leaves its foot."""
    b = _cb(P)
    b.orbit(CAP_RX, CAP / 2, CAP_RX, CAP_RY, _gap(b), k=0.6)
    q_tail(b)
    return _fit(b, "Q", 0x51, "O", "V")


# ---------------------------------------------------------------- e

# The climb of e's bar, degrees.
E_SLOPE = 20


def g_e(P: Params) -> Glyph:
    """e on a climbing bar: the bar rises through the middle of the bowl, and
    the bowl starts at the bar's underside, cut along the same line."""
    return latin_lower.g_e(P, slope=E_SLOPE, rise=-6)


# ---------------------------------------------------------------- vees

def g_v(P: Params) -> Glyph:
    return latin_lower.g_v(P, share=0.98, flat=VERTEX, taper=TAPER)


def g_w(P: Params) -> Glyph:
    return latin_lower.g_w(P, share=0.94, flat=VERTEX, taper=TAPER)


def g_V(P: Params) -> Glyph:
    return latin_upper.g_V(P, share=1.0, flat=VERTEX, taper=TAPER)


def g_A(P: Params) -> Glyph:
    """The thinning vee turned over: fine at the apex, broad on its feet."""
    return latin_upper.g_A(P, share=1.0, flat=VERTEX, taper=TAPER)


# Y's arms reach the cap height at the ink's edge, where a breve or a caron on
# the next letter rises to. This much more than a diagonal side's bearing lets
# an accented letter tuck under them as far as a plain one.
Y_AIR = 12


def g_Y(P: Params) -> Glyph:
    side = P["sp"]["V"] + Y_AIR
    return refit(latin_upper.g_Y(P), side, side)


# How far y's right arm has thinned where the left arm lands on it.
Y_WAIST = 0.8


def g_y(P: Params) -> Glyph:
    """A thinning left arm lands on the right one, which runs on below the
    baseline into a tail that ends very fine."""
    b = B(P)
    w = b.W * 0.96
    xl, xr, xv = 0, 456, 228
    x = b.design.x_height
    hw = b.across(math.degrees(math.atan2(x, b.x(xv - xl))), w)
    foot_x = xv - b.across(math.degrees(math.atan2(x, b.x(xr - xv))), w * Y_WAIST)
    b.poly((foot_x, 0), (foot_x + 2 * hw * TAPER[1], 0), (xl + hw, x), (xl - hw, x))
    path = y_right_arm(b, xr, xv, (236, 18, 158))
    baseline = math.dist((b.x(xr), x), (b.x(xv), 0)) / path.length()
    b.stroke(path, w, start=("cut", 0),
             profile=[(0.0, 1.0), (baseline, Y_WAIST), (1.0, b.design.tail_tip_pen)])
    return b.fit("y", 0x79, "V", "V")


# ---------------------------------------------------------------- the cut capitals

def _cut_tops(g: Glyph, degrees: float, faces: slice, height: float = CAP) -> Glyph:
    """Give the bearing cut to stems that end flat at `height`: the left corner
    of each chosen top face (counted from the left) drops."""
    found: list[tuple[Contour, int, float]] = []
    for c in g.contours:
        n = len(c.pts)
        for i in range(n):
            before, p, q, after = (c.pts[(i + k - 1) % n] for k in range(4))
            if (all(pt[2] for pt in (before, p, q, after))
                    and abs(p[1] - height) < 0.5 and abs(q[1] - height) < 0.5
                    and abs(before[0] - p[0]) < 0.5 and abs(after[0] - q[0]) < 0.5):
                left = i if p[0] < q[0] else (i + 1) % n
                found.append((c, left, abs(p[0] - q[0])))
    for c, i, width in sorted(found, key=lambda f: f[0].pts[f[1]][0])[faces]:
        x, y, on = c.pts[i]
        c.pts[i] = (x, y - width * math.tan(math.radians(degrees)), on)
    return g


def _bearing(draw: Drawing, faces: slice = slice(None)) -> Drawing:
    """A shared capital, its free stems cut."""
    def cut(P: Params) -> Glyph:
        return _cut_tops(draw(P), P["design"].cut, faces)
    return cut


# ---------------------------------------------------------------- feet and tails

def _foot(b: B, x: float, y_top: float, x_end: float) -> None:
    """The foot of l and t, drawn as its outline so that both edges are one
    curve in every weight: the underside lies on the baseline and lifts a
    little at the end, the upper edge falls from a full stroke to a fine one."""
    W, H = b.W, b.H
    xc, tip_x = b.x(x), b.x(x_end)
    left, right = xc - W / 2, xc + W / 2
    bend = 112                                  # radius of the turn's centre line
    out_x, out_y = bend + W / 2, bend + H / 2
    lift = 12
    end_h = H * b.design.foot_tip_pen
    corner = (left + out_x, 0.0)
    under = (tip_x, lift)
    over = (tip_x - end_h * 0.35, lift + end_h)
    inner = (right, H + bend - H / 2)
    run_u, run_o = tip_x - corner[0], over[0] - right
    k = KAPPA + 0.04
    b.c.append(contour_from_segments([
        ("L", (left, y_top), (left, out_y)),
        ("C", (left, out_y), (left, out_y * (1 - k)), (left + out_x * (1 - k), 0), corner),
        ("C", corner, (corner[0] + run_u * 0.5, 0), (tip_x - run_u * 0.2, lift * 0.35), under),
        ("L", under, over),
        ("C", over, (right + run_o * 0.34, over[1] + (H - over[1]) * 0.7),
         (right, over[1] + (inner[1] - over[1]) * 0.25), inner),
        ("L", inner, (right, y_top)),
        ("L", (right, y_top), (left, y_top)),
    ]))


def g_l(P: Params) -> Glyph:
    return latin_lower.g_l(P, draw_foot=_foot)


def g_lslash(P: Params) -> Glyph:
    return latin_extended.g_lslash(P, letter=g_l)


# The t's foot reaches past its crossbar, so it keeps only this share of a
# terminal's bearing, and the f opens to match.
FOOT_BEARING = 0.3


def g_t(P: Params) -> Glyph:
    return latin_lower.g_t(P, draw_foot=_foot, right=round(P["sp"]["T"] * FOOT_BEARING))


def _bar_end(g: Glyph) -> float:
    """Where the crossbar of t or f ends: the contour their drawing adds last."""
    return bbox(g.contours[-1:])[2]


def g_f(P: Params) -> Glyph:
    """f, whose crossbar stands as far from the next letter as t's does: the
    hook hangs over that letter by what is left."""
    t, f = g_t(P), latin_lower.g_f(P)
    left, _, right, _ = bbox(f.contours)
    return refit(f, left, t.adv - _bar_end(t) + _bar_end(f) - right)


def _j_body(b: B, x: float) -> None:
    """j drawn as one tail from its cut down: in a heavy weight the cut falls
    further than a separate stem hides."""
    top = b.design.x_height + 6
    horizon_tail(b, x, top, x - 190)
    _cut_tops(Glyph("j", None, 0, b.c), b.design.cut, slice(None), top)


def g_j(P: Params) -> Glyph:
    return latin_lower.g_j(P, body=_j_body)


def g_jdotless(P: Params) -> Glyph:
    return latin_lower.g_j(P, False, "jdotless", 0x237, body=_j_body)


# ---------------------------------------------------------------- what stays closed

# Where the bowl of a finds its floor, right of the bowl's left side: kept
# where Simt Font has it, the floor leaves a notch at the stem's foot.
A_FLOOR = 130
# The pen where that bowl meets the stem: thinned as far as the other joins, a
# heavy weight gets a bump in the counter's corner. It starts to thin where a
# light weight does: started as late as a heavy one's, the bump is back.
A_JOIN = 0.7
A_THINS = 0.8


def g_a(P: Params) -> Glyph:
    """Simt Font's a, its bowl's floor running cleanly into the stem's foot."""
    return latin_lower.g_a(P, floor=A_FLOOR, join=A_JOIN, thins=A_THINS)


def g_ordfeminine(P: Params) -> Glyph:
    return _ordinal(P, "ordfeminine", 0xAA, g_a)


def g_oe(P: Params) -> Glyph:
    """Joined from the closed o: a ligature's o is a bowl, not an orbit."""
    return ligature(g_o(P), g_e(P), "oe", 0x153, P["W"])


def g_OE(P: Params) -> Glyph:
    return ligature(g_O(P), g_E(P), "OE", 0x152, P["W"] * 1.06)


GLYPHS: Mapping[str, Drawing] = {
    "o": g_o_open, "O": g_O_open, "Q": g_Q, "oe": g_oe, "OE": g_OE,
    "a": g_a, "ordfeminine": g_ordfeminine, "e": g_e,
    "v": g_v, "w": g_w, "y": g_y, "A": g_A, "V": g_V, "Y": g_Y,
    "l": g_l, "lslash": g_lslash, "t": g_t, "f": g_f, "j": g_j, "jdotless": g_jdotless,
    **{name: _bearing(draw) for name, draw in (
        ("H", g_H), ("Hbar", g_Hbar), ("I", g_I), ("J", g_J), ("K", g_K), ("L", g_L),
        ("Lslash", g_Lslash), ("U", g_U), ("Thorn", g_Thorn))},
    # only the right stem of N ends in the open: the diagonal leaves the left
    "N": _bearing(g_N, slice(-1, None)), "Eng": _bearing(g_Eng, slice(-1, None)),
}
