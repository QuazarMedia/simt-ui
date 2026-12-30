"""Simt Latin: the letters beyond a-z, drawn from the same parts.

Each is its base letter with one added stroke (the bar of Đ đ Ħ ħ, the slash
of Ø ø Ł ł) or a letter built from the lowercase and capital parts (ð þ ß ŋ
and their capitals).
"""
import math

from geom import bbox, poly
from latin_base import B, CAP, OV, OVC, refit
from latin_lower import (N_SPAN, O_RX, _wd, arch, bowl, g_d, g_l, g_n, g_o, horizon_tail,
                         o_ry)
from latin_upper import _cb, _fit, g_D, g_H, g_L, g_O, g_thorn_cap


def _bar_across(P, g, xc, y, half):
    """A horizontal bar across a stem whose centre sits at glyph x `xc`
    (font units), its bottom edge at y."""
    h = P["H"] * 0.94
    g.contours = g.contours + poly((xc - half, y), (xc + half, y), (xc + half, y + h),
                                   (xc - half, y + h))
    return g


def _slash_across(P, g, p0, p1, w):
    """A straight nib stroke from p0 to p1 (font units) laid over a glyph."""
    b = B(P)
    p = b.path((p0[0] / b.sx, p0[1])).L((p1[0] / b.sx, p1[1]))
    b.stroke(p, w, start=("cut", 0), end=("cut", 0))
    g.contours = g.contours + b.c
    return g


def _name(g, name, uni):
    g.name, g.uni = name, [uni]
    return g


# ---------------------------------------------------------------- bars

def g_Dcroat(P, name="Dcroat", uni=0x110):
    g = g_D(P, name, uni, bar=True)
    return g


def g_Eth(P):
    return g_Dcroat(P, "Eth", 0xD0)


def g_dcroat(P):
    g = g_d(P, "dcroat", 0x111)
    x0, _, x1, _ = bbox(g.contours)
    W = P["W"]
    xc = x1 - W / 2
    _bar_across(P, g, xc + 30, P["design"].ascender - 150, 150 * P["sx"])
    sp = P["sp"]
    # The stem is spaced as the d's; the bar's tip hangs over the next
    # letter above the x-height instead of opening a hole after the stem,
    # and the clearance kerning keeps it off a tall neighbour.
    return refit(g, sp["O"], sp["S"] - (bbox(g.contours)[2] - x1))


def g_Hbar(P):
    g = g_H(P, "Hbar", 0x126)
    x0, _, x1, _ = bbox(g.contours)
    _bar_across(P, g, (x0 + x1) / 2, CAP - 190, (x1 - x0) / 2 + 40 * P["sx"])
    sp = P["sp"]
    return refit(g, sp["T"], sp["T"])


def g_hbar(P):
    g = g_n(P, "hbar", 0x127, asc=True)
    x0, _, x1, _ = bbox(g.contours)
    W = P["W"]
    _bar_across(P, g, x0 + W / 2, P["design"].ascender - 150, 150 * P["sx"])
    sp = P["sp"]
    # The stem is spaced as the h's; the bar's tip hangs over the letter
    # before it above the x-height instead of opening a hole before the stem,
    # and the clearance kerning keeps it off a tall neighbour.
    return refit(g, sp["S"] - (x0 - bbox(g.contours)[0]), sp["S"])


# ---------------------------------------------------------------- slashes

def g_Oslash(P):
    g = g_O(P, "Oslash", 0xD8)
    x0, y0, x1, y1 = bbox(g.contours)
    _slash_across(P, g, (x0 + 20, -40), (x1 - 20, CAP + 40), P["W"] * 0.92)
    sp = P["sp"]
    return refit(g, sp["O"], sp["O"])


def g_oslash(P):
    g = g_o(P)
    _name(g, "oslash", 0xF8)
    x0, y0, x1, y1 = bbox(g.contours)
    _slash_across(P, g, (x0 + 14, -36), (x1 - 14, P["design"].x_height + 36), P["W"] * 0.9)
    sp = P["sp"]
    return refit(g, sp["O"], sp["O"])


def g_Lslash(P):
    g = g_L(P)
    _name(g, "Lslash", 0x141)
    x0, _, _, _ = bbox(g.contours)
    xc = x0 + P["W"] * 1.06 / 2
    _slash_across(P, g, (xc - 110, 240), (xc + 130, 440), P["W"] * 0.86)
    sp = P["sp"]
    return refit(g, sp["T"], sp["T"])


def g_lslash(P, letter=g_l):
    g = letter(P)
    _name(g, "lslash", 0x142)
    x0, _, _, _ = bbox(g.contours)
    xc = x0 + P["W"] / 2
    _slash_across(P, g, (xc - 110, 340), (xc + 120, 540), P["W"] * 0.86)
    sp = P["sp"]
    return refit(g, sp["T"], sp["T"])


# ---------------------------------------------------------------- built

def g_Thorn(P):
    return g_thorn_cap(P)


def g_thorn(P):
    b = B(P)
    xs = _wd(b) / 2
    b.stem(xs, b.design.descender, b.design.ascender + 6, top="cut")
    bowl(b, xs, "R")
    return b.fit("thorn", 0xFE, "S", "O")


def g_eth(P):
    """ð: an o whose right shoulder rises into a stroke that leans back over
    the bowl, crossed by a short bar."""
    b = B(P)
    W, H = _wd(b), b.H
    rx = O_RX
    x, asc = b.design.x_height, b.design.ascender
    b.oval(rx, x / 2, rx, o_ry(b))
    xr = 2 * rx - W / 2
    p = b.spline([(xr, x / 2, 90), (xr - 10, x + 40, 97), (xr - 95, asc, 122)], 1.0)
    b.stroke(p, end=("tilt", 0), profile=[(0.0, 1.0), (0.75, 1.0), (1.0, 0.86)])
    # the bar crosses the stroke at the bearing angle
    cx, cy = xr - 48, asc - 100
    a = math.radians(20)
    ux, uy, h = math.cos(a), math.sin(a), b.H * 0.86 / 2
    x0, x1 = -165, 120
    c = (b.x(cx), cy)
    b.c += poly(*[(c[0] + t * ux - s * uy * h, c[1] + t * uy + s * ux * h)
                  for t, s in ((x0, -1), (x1, -1), (x1, 1), (x0, 1))])
    return b.fit("eth", 0xF0, "O", "O")


def g_germandbls(P):
    """ß: a stem that rises and turns into two right-hand bowls."""
    b = B(P)
    W, H = _wd(b), b.H
    xs = W / 2
    asc = b.design.ascender
    yt = asc + OV - H / 2
    p = b.path((xs, 0)).L((xs, asc - 230))
    up = b.spline([(xs, asc - 230, 90), (xs + 165, yt, 0), (xs + 315, asc - 175, -90),
                   (xs + 160, 440, -150)], 1.04)
    lo = b.spline([(xs + 160, 440, -20), (xs + 360, 240, -90), (xs + 190, -OV + H / 2, 180),
                   (xs + W / 2 + 92, 64, 150)], 1.04)
    # one path, so the waist between the bowls is one corner with no nick
    p.segs += up.segs + lo.segs
    p.cur = lo.cur
    b.stroke(p, end=("tilt", 0))
    return b.fit("germandbls", 0xDF, "S", "O")


def g_Germandbls(P):
    """ẞ: a capital form with a flat top and a diagonal into the lower bowl."""
    b = _cb(P)
    W, H = b.W / b.sx, b.H
    xs = W / 2
    p = b.path((xs, 0)).L((xs, CAP - 160))
    top = b.spline([(xs, CAP - 160, 90), (xs + 140, CAP - H / 2, 0)], 1.0)
    p.segs += top.segs
    p.cur = top.cur
    p.L((xs + 470, CAP - H / 2)).L((xs + 250, 410))
    lo = b.spline([(xs + 250, 410, 0), (xs + 500, 210, -90), (xs + 280, -OVC + H / 2, 180),
                   (xs + 130, 50, 150)], 1.04)
    p.segs += lo.segs
    p.cur = lo.cur
    b.stroke(p, end=("tilt", -6))
    return _fit(b, "Germandbls", 0x1E9E, "S", "O")


def g_eng(P):
    """ŋ: n whose right leg falls into a horizon tail."""
    b = B(P)
    xl = _wd(b) / 2
    x = b.design.x_height
    b.stem(xl, 0, x + 6, top="cut")
    xr = xl + N_SPAN
    arch(b, xl, xr, leg=False)
    b.stem(xr, x - 215 - 40, x - 215 + 2)
    horizon_tail(b, xr, x - 215, xr - 190)
    return b.fit("eng", 0x14B, "S", "S")


def g_Eng(P):
    """Ŋ: N's right stem carried below the baseline into the same tail."""
    b = _cb(P)
    ws = b.W * 0.9
    Wd = ws / b.sx
    xl, xr = Wd / 2, Wd / 2 + 520
    b.stem(xl, 0, CAP, w=ws)
    b.stem(xr, 40, CAP, w=ws)
    w = b.W * 0.98
    hw = w / 2 / math.sin(math.atan2(CAP, b.x(xr - xl)))
    x0 = b.x(xl) - ws / 2 + hw
    x1 = b.x(xr) + ws / 2 - hw
    b.c += poly((x0 - hw, CAP), (x0 + hw, CAP), (x1 + hw, 0), (x1 - hw, 0))
    horizon_tail(b, xr, 60, xr - 220, depth=-180, w=ws)
    return _fit(b, "Eng", 0x14A, "S", "S")


EXTENDED = [g_Eth, g_eth, g_Oslash, g_oslash, g_Thorn, g_thorn, g_Dcroat, g_dcroat,
            g_Hbar, g_hbar, g_Lslash, g_lslash, g_germandbls, g_Germandbls, g_Eng, g_eng]
