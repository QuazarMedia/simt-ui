"""Simt Text, Latin: the shapes only this family has.

`GLYPHS` maps a glyph's name to its drawing, which takes the weight's values
and returns that glyph (`latin.Drawing`). A letter replaced here carries into
its accented forms and ligatures. Letters the shared code draws from another
letter's function (ø, đ, ħ, ł, ª, º and the like) keep the shared shape until
they are replaced by name too.

One idea gives the family its endings: the horizon. A line that ends at the
foot or the head of a letter turns, runs level and is cut on the bearing: in
the reading direction, or against it where it descends, as an Arabic final
does. a, i, u, l and t set their stems down on it, c, C and e close along
it, f and r reach out along the head of their letter, and the tails of g, j,
y, J and Q lie along it. No end is thinner than 0.7 of its stem.
"""
from __future__ import annotations

from collections.abc import Mapping
from functools import partial
from typing import Optional

from geom import Cap, Path, bbox
import latin_lower
from latin import Drawing, _ogonek, _placement, acc, ligature, mark_room, merged
from latin_base import B, CAP, FIG, Glyph, OV, OVC, ROUND_K, oval_arc_path
from latin_extended import _slash_across
from latin_figures import _fig
from latin_lower import (N_SPAN, O_RX, _angle_at_y, _arch_from, _wd, a_bowl, bowl,
                         horizon_tail, o_ry, spaced_as_t, turned_arch)
from latin_signs import _ordinal, g_brace
from latin_upper import O_RX as CAP_O_RX, O_RY as CAP_O_RY, _cb, _fit
from outline import finalize


# The least thickness of a terminal, against the stem it belongs to.
TERMINAL = 0.72
# From the centre of a stem that lands to the end of its run, where the record
# gives no reach of its own (a, i, u; l and t have theirs).
LAND = 116
# How far the g's tail reaches past the record's: at the record's it shares
# 0.82 of its area with q in Bold, over the 0.80 a reader needs.
G_PAST = 20
# a's bowl, as `latin_lower.g_a` takes it. With the shared floor and join, Bold
# gets a bump in the lower right corner of the counter; with Simt Display's,
# the e of æ leaves a step under the stem.
A_FLOOR = 140
A_JOIN = 0.66
A_THINS = 0.8
# The radius of a brace's corners: at the shared one, a heavy curve runs a unit
# past the point where the nose begins and leaves a spike there.
BRACE_R = 79


def _end(b: B) -> Cap:
    """The cut that closes a level run: the stem's bearing, stood upright."""
    return ("cut", 90 - b.design.cut)


def _tip(b: B, wanted: float) -> float:
    """The pen at the end of a level run: the record's, but never so fine that
    the run ends thinner than `TERMINAL` of the stem."""
    return max(wanted, TERMINAL / b.ratio)


def _land(b: B, x: float, y_top: float, x_end: float, tip: float = 1.0) -> None:
    """A stem that comes down at x, turns onto the baseline and runs level,
    thinning along the run to `tip` of the pen: full for the short runs, the
    record's for the long feet of l and t."""
    yb = b.H / 2
    r = 105
    p = b.path((x, y_top)).L((x, yb + r))
    p.C((x, yb + r * 0.4), (x + r * 0.42, yb), (x + r, yb))
    turned = p.length()
    p.L((x_end, yb))
    # it thins along the level run only, so the turn still sits on the baseline
    b.stroke(p, end=_end(b), profile=[(0.0, 1.0), (turned / p.length(), 1.0), (1.0, _tip(b, tip))])


def _foot(b: B, x: float, y_top: float, x_end: float) -> None:
    """The long foot of l and t, thinning to the record's tip."""
    _land(b, x, y_top, x_end, b.design.foot_tip_pen)


def _tail(b: B, x: float, y_from: float, x_tip: float, rise: float = 10) -> None:
    """A horizon tail cut on the bearing, never finer than a terminal may be."""
    horizon_tail(b, x, y_from, x_tip, rise=rise, end=_end(b), tip=_tip(b, b.design.tail_tip_pen),
                 past_straight=True)


def g_a(P: Mapping[str, object], lands: bool = True) -> Glyph:
    """Two storeys: the head opens on a bearing cut and the stem lands on the
    horizon, which parts it from the grotesque a and its spur."""
    b = B(P)
    xs = 342                        # stem centre
    xl = _wd(b) / 2                 # bowl's left side, centre line
    x = b.design.x_height
    yA = x + OV - b.H / 2
    head = [(xl + 20, x - 112 + (b.H - 72) * 0.3, 66), (xl + 150, yA, 0), (xs, x - 175, -90)]
    p = b.spline(head, 1.05)
    p.L((xs, 190 if lands else 0))
    b.stroke(p, start=_end(b))
    if lands:
        _land(b, xs, 200, xs + LAND)
    a_bowl(b, xs, xl, floor=A_FLOOR, join=A_JOIN, thins=A_THINS)
    return b.fit("a", 0x61, "O", "T" if lands else "S")


def _right_stem(b: B, x: float, top: float, cut: str, lands: bool) -> None:
    """A stem that lands on the horizon, or runs straight to the baseline where
    something else ends it: an ogonek, or the letter it is ligated with."""
    if lands:
        b.stem(x, 200, top, top=cut)
        _land(b, x, 210, x + LAND)
    else:
        b.stem(x, 0, top, top=cut)


def g_u(P: Mapping[str, object], lands: bool = True) -> Glyph:
    """u lands as a does: its right stem turns onto the horizon."""
    b = B(P)
    xl = _wd(b) / 2
    xr = xl + N_SPAN
    turned_arch(b, xl, xr)
    _right_stem(b, xr, b.design.x_height + 6, "cut", lands)
    return b.fit("u", 0x75, "S", "T" if lands else "S")


def g_y(P: Mapping[str, object]) -> Glyph:
    """y is u with g's tail, so the two descenders are one stroke."""
    b = B(P)
    xl = _wd(b) / 2
    xr = xl + N_SPAN
    x = b.design.x_height
    turned_arch(b, xl, xr)
    b.stem(xr, x - 60, x + 6, top="cut")
    _tail(b, xr, x - 40, xr - b.design.g_tail_reach, b.design.g_tail_rise)
    return b.fit("y", 0x79, "S", "S")


def g_g(P: Mapping[str, object]) -> Glyph:
    """The tail reaches `G_PAST` beyond the record's, clear of the bowl's left
    side, so the rising tail is what a reader sees apart from q."""
    b = B(P)
    xs = 338
    bowl(b, xs, "L", join_bot=120, flush_top=True)
    x_tip = xs - b.design.g_tail_reach - G_PAST
    _tail(b, xs, b.design.x_height + OV, x_tip, b.design.g_tail_rise)
    return b.fit("g", 0x67, "O", "S")


def g_i(P: Mapping[str, object], dotted: bool = True, name: str = "i", uni: Optional[int] = 0x69,
        lands: bool = True) -> Glyph:
    """i lands too, which widens the thinnest letter of a line of text."""
    b = B(P)
    xl = _wd(b) / 2
    x = b.design.x_height
    _right_stem(b, xl, x + 6, "cut", lands)
    if dotted:
        b.dot(xl, x + 160)
    return b.fit(name, uni, "S", "T" if lands else "S")


def g_dotlessi(P: Mapping[str, object]) -> Glyph:
    return g_i(P, False, "dotlessi", 0x131)


def _j_body(b: B, x: float) -> None:
    """The shared j's stem, with this family's tail."""
    xh = b.design.x_height
    b.stem(x, xh - 60, xh + 6, top="cut")
    _tail(b, x, xh - 40, x - 190)


def g_j(P: Mapping[str, object]) -> Glyph:
    return latin_lower.g_j(P, body=_j_body)


def g_jdotless(P: Mapping[str, object]) -> Glyph:
    return latin_lower.g_j(P, False, "jdotless", 0x237, body=_j_body)


def g_l(P: Mapping[str, object]) -> Glyph:
    return latin_lower.g_l(P, draw_foot=_foot)


def g_lslash(P: Mapping[str, object]) -> Glyph:
    """The shared slash sits lower and reaches further here: where
    `latin_extended.g_lslash` puts it, its upper end leaves a step on this l's
    stem in Medium."""
    g = g_l(P)
    xc = bbox(g.contours)[0] + P["W"] / 2
    _slash_across(P, g, (xc - 125, 316), (xc + 130, 540), P["W"] * 0.86)
    b = B(P)
    b.c = g.contours
    return b.fit("lslash", 0x142, "T", "T")


def g_t(P: Mapping[str, object]) -> Glyph:
    return latin_lower.g_t(P, draw_foot=_foot)


def g_f(P: Mapping[str, object]) -> Glyph:
    """The head turns onto a level run, the foot's ending upside down."""
    b = B(P)
    xl = 122
    asc = b.design.ascender
    yt = asc - b.H / 2              # a level top stands on the ascender, with no overshoot
    p = b.path((xl, 0)).L((xl, asc - 190))
    p.C((xl, asc - 70), (xl + 50, yt), (xl + 140, yt)).L((xl + 248, yt))
    b.stroke(p, end=_end(b))
    b.bar(xl - 120, xl + 172, b.design.x_height - b.H)
    return spaced_as_t(g_t(P), b.fit("f", 0x66, "T", "T"))


def g_r(P: Mapping[str, object]) -> Glyph:
    """n's shoulder, ending level on the x-height instead of curling down."""
    b = B(P)
    x = b.design.x_height
    xl = _wd(b) / 2
    b.stem(xl, 0, x + 6, top="cut")
    yt = x + OV - b.H / 2
    s = (xl + _wd(b) * 0.12, _arch_from(b))
    p = b.path(s).C((s[0] + 6, s[1] + 105), (xl + 70, yt), (xl + 180, yt)).L((xl + 260, yt))
    b.stroke(p, end=_end(b), profile=[(0.0, b.design.join_pen), (0.45, 1.0), (1.0, 1.0)])
    return b.fit("r", 0x72, "S", "T")


def _open_round(b: B, rx: float, cy: float, ry: float, a0: float, k: float) -> Path:
    """The open side of c, C and e: the bowl from a0 round to its foot, then
    level along the horizon to the letter's right side."""
    cx = b.x(rx)
    arx, ary = cx - b.W / 2, ry - b.H / 2
    p = oval_arc_path(cx, cy, arx, ary, a0, 270, k)
    yb = cy - ary
    p.C((cx + arx * 0.5, yb), (cx + arx * 0.7, yb), (cx + arx * 0.94, yb))
    return p


def g_zero(P: Mapping[str, object]) -> Glyph:
    """Plain, narrower than O and squarer in its handles: its width alone
    parts them, with no mark to fill in small text."""
    b = B(P)
    b.oval(222, FIG / 2, 222, FIG / 2 + OVC, k=0.68)
    return _fig(b, "zero", 0x30)


def g_c(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    rx = O_RX - 12
    p = _open_round(b, rx, b.design.x_height / 2, o_ry(b), 46, ROUND_K)
    b.stroke(p, start=("tilt", 14), end=_end(b))
    return b.fit("c", 0x63, "O", "T")


def g_C(P: Mapping[str, object]) -> Glyph:
    b = _cb(P)
    rx = CAP_O_RX - 22
    b.stroke(_open_round(b, rx, CAP / 2, CAP_O_RY, 44, 0.6), start=("tilt", 14), end=_end(b))
    return _fit(b, "C", 0x43, "O", "T")


def g_e(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    rx = O_RX - 4
    H = b.H * 0.94
    mid = b.design.x_height / 2
    yb = mid + 12 - H / 2
    # the bowl starts cut level with the bar's underside, so the right side
    # is one curve down to one corner, and the bar ends inside the stroke
    a0 = _angle_at_y(b, rx, o_ry(b), yb)
    b.stroke(_open_round(b, rx, mid, o_ry(b), a0, ROUND_K), start=("cut", 0), end=_end(b))
    b.bar(_wd(b) / 2, 2 * rx - _wd(b) / 2, yb, H)
    return b.fit("e", 0x65, "O", "T")


def g_J(P: Mapping[str, object]) -> Glyph:
    """J lands on the horizon running back, as j does under the line."""
    b = _cb(P)
    xs = 300
    yb = b.H / 2
    p = b.path((xs, CAP)).L((xs, 150))
    p.C((xs, 60), (xs - 60, yb), (xs - 150, yb)).L((20, yb))
    b.stroke(p, end=_end(b), profile=[(0.0, 1.0), (0.8, 1.0), (1.0, _tip(b, b.design.tail_tip_pen))])
    return _fit(b, "J", 0x4A, "T", "S")


def g_Q(P: Mapping[str, object]) -> Glyph:
    """The tail leaves the bowl's foot and lies level under the baseline."""
    b = _cb(P)
    b.oval(CAP_O_RX, CAP / 2, CAP_O_RX, CAP_O_RY, k=0.6)
    yb = -OVC + b.H / 2
    y = -130
    p = b.path((CAP_O_RX - 10, yb))
    p.C((CAP_O_RX + 90, yb), (CAP_O_RX + 90, y), (CAP_O_RX + 210, y)).L((CAP_O_RX + 390, y))
    b.stroke(p, end=_end(b), profile=[(0.0, 1.0), (0.6, 1.0), (1.0, _tip(b, b.design.foot_tip_pen))])
    return _fit(b, "Q", 0x51, "O", "V")


def g_ogonekcomb(P: Mapping[str, object]) -> Glyph:
    """The shared ogonek, leaving the baseline a few degrees steeper: under
    this A's foot the shared angle left a step where the two edges part."""
    return acc(P, "ogonekcomb", 0x328, partial(_ogonek, heading=-100))


def _with_ogonek(P: Mapping[str, object], base: Glyph, name: str, uni: Optional[int]) -> Glyph:
    """The ogonek is the letter's ending: it continues the outer edge of a
    straight stem, so these letters do not land."""
    mark = g_ogonekcomb(P)
    mark.contours = finalize(mark.contours, ())
    dx, dy = _placement(base, mark, name[0], name[0], P, "ogonekcomb")
    lead, adv = mark_room(base, mark, dx)
    return Glyph(name, uni, adv, merged(base, mark, lead, dx, dy))


def g_aogonek(P: Mapping[str, object]) -> Glyph:
    return _with_ogonek(P, g_a(P, lands=False), "aogonek", 0x105)


def g_iogonek(P: Mapping[str, object]) -> Glyph:
    return _with_ogonek(P, g_i(P, lands=False), "iogonek", 0x12F)


def g_iogonek_dotless(P: Mapping[str, object]) -> Glyph:
    return _with_ogonek(P, g_i(P, False, lands=False), "iogonek.dotless", None)


def g_uogonek(P: Mapping[str, object]) -> Glyph:
    return _with_ogonek(P, g_u(P, lands=False), "uogonek", 0x173)


def g_ae(P: Mapping[str, object]) -> Glyph:
    """The shared ligature of this a, its stem straight where the e sits on it."""
    return ligature(g_a(P, lands=False), g_e(P), "ae", 0xE6, P["W"])


def g_ordfeminine(P: Mapping[str, object]) -> Glyph:
    return _ordinal(P, "ordfeminine", 0xAA, g_a)


def g_braceleft(P: Mapping[str, object]) -> Glyph:
    return g_brace(P, r=BRACE_R)


def g_braceright(P: Mapping[str, object]) -> Glyph:
    return g_brace(P, "braceright", 0x7D, True, r=BRACE_R)


GLYPHS: Mapping[str, Drawing] = {
    drawing.__name__.removeprefix("g_").replace("_", "."): drawing
    for drawing in (
        g_a, g_u, g_y, g_g, g_i, g_dotlessi, g_j, g_jdotless, g_l, g_lslash, g_t, g_f, g_r,
        g_c, g_C, g_e, g_zero, g_J, g_Q, g_ogonekcomb, g_ordfeminine, g_aogonek,
        g_iogonek, g_iogonek_dotless, g_uogonek, g_ae, g_braceleft, g_braceright)
}
