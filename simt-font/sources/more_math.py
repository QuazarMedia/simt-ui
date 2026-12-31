"""The mathematical signs and the primes Simt Display and Simt Text add.

The comparisons and the plus-minus share the advance of the operators and are
centred on their axis. A sign that is a letter is built from the family's own:
the increment from A's legs, the micro sign from u. The per mille signs repeat
the lower ring of the percent.
"""
from __future__ import annotations

import math
from collections.abc import Mapping

from geom import Contour, bbox, poly, shift
from latin_base import B, CAP, OV, OVC, Glyph
from latin_lower import foot, vee
from latin_signs import MATH, _hbar, _ops, _wd
from latin_upper import CH

# Least air between a sign and the bar under it, and between repeated strokes.
AIR = 56
# How far the plus-minus reaches above and below the math axis.
PLUSMINUS_HALF = 230


def _terminal(b: B) -> tuple[str, float]:
    """The cap of a curved end, tilted by half the family's bearing."""
    return ("tilt", b.design.cut / 2)


# ---------------------------------------------------------------- comparisons

def g_plusminus(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    bottom, top = MATH - PLUSMINUS_HALF, MATH + PLUSMINUS_HALF
    foot = bottom + b.H + AIR
    _hbar(b, bottom + b.H / 2)
    _hbar(b, (foot + top) / 2)
    b.stem(290, foot, top)
    return _ops(b, "plusminus", 0xB1)


def g_lessequal(P: Mapping[str, object], name: str = "lessequal", uni: int = 0x2264,
                flip: bool = False) -> Glyph:
    """The arms of `<`, flattened to make room for the bar; the pair is centred
    on the math axis."""
    b = B(P)
    x0, x1 = 90, 490
    tip, end = (x1, x0) if flip else (x0, x1)
    h = 170 - 70 * b.heft
    p = b.path((end, h)).L((tip, 0)).L((end, -h))
    b.stroke(p, b.W * 0.94, start=("cut", 90), end=("cut", 90))
    left, low, right, high = bbox(b.c)
    b.c = shift(b.c, 0, b.H + AIR - low)
    b.bar(left / b.sx, right / b.sx, 0)
    b.c = shift(b.c, 0, MATH - (high - low + b.H + AIR) / 2)
    return _ops(b, name, uni)


def g_greaterequal(P: Mapping[str, object]) -> Glyph:
    return g_lessequal(P, "greaterequal", 0x2265, True)


def g_notequal(P: Mapping[str, object], equal: Glyph) -> Glyph:
    b = B(P)
    b.c = list(equal.contours)
    b.diag((200, MATH - 230), (380, MATH + 230), b.W * 0.86)
    return _ops(b, "notequal", 0x2260)


def g_approxequal(P: Mapping[str, object], tilde: Glyph) -> Glyph:
    b = B(P)
    for dy in (105, -105):
        b.c += shift(tilde.contours, 0, dy)
    return _ops(b, "approxequal", 0x2248)


def g_equivalence(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    for dy in (160, 0, -160):
        _hbar(b, MATH + dy)
    return _ops(b, "equivalence", 0x2261)


def g_logicalnot(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    y = MATH + 60
    _hbar(b, y)
    b.stem(510 - _wd(b) / 2, y - 190, y + b.H / 2)
    return _ops(b, "logicalnot", 0xAC)


# ---------------------------------------------------------------- mathematics

def g_infinity(P: Mapping[str, object]) -> Glyph:
    """One line through two round lobes, crossing itself in the middle."""
    b = B(P)
    w = b.light(0.9)
    rx, ry, cross = 290, 128 + 14 * b.heft, 42
    p = b.spline([(0, MATH, cross), (rx * 0.54, MATH + ry, 0), (rx, MATH, -90),
                  (rx * 0.54, MATH - ry, 180), (0, MATH, 180 - cross),
                  (-rx * 0.54, MATH + ry, 180), (-rx, MATH, -90), (-rx * 0.54, MATH - ry, 0),
                  (0, MATH, cross)], 1.06)
    b.stroke(p, w)
    return b.fit("infinity", 0x221E, "O", "O")


def g_radical(P: Mapping[str, object]) -> Glyph:
    """A tick, a vee that rises to the capital height and the start of a roof."""
    b = B(P)
    w = b.W * 0.9
    tick, xr = 330, 470
    vee(b, 110, xr, 240, CAP, 0, w, flat=w * 0.55, top_l=tick)
    b.bar(10, 120, tick - b.H)
    b.bar(xr, xr + 90, CAP - b.H)
    return b.fit("radical", 0x221A, "T", "T")


def g_summation(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    w = b.W * 0.94
    right, waist = 440, 230
    b.bar(0, right, CAP - b.H)
    b.bar(0, right, 0)
    # the arms' level ends stand flush with the ends of the bars
    *_, high_right, high_left = b.slant((0, CAP), (waist, CAP / 2), w, top_edge=-1)
    end = (high_right[0] + high_left[0]) / 2 / b.sx
    p = b.path((end, CAP)).L((waist, CAP / 2)).L((end, 0))
    b.stroke(p, w, start=("cut", 0), end=("cut", 0))
    return b.fit("summation", 0x2211, "T", "T")


def g_product(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    W = _wd(b)
    xl, xr = 50 + W / 2, 440 + W / 2
    b.stem(xl, 0, CAP)
    b.stem(xr, 0, CAP)
    b.bar(0, xr + W / 2 + 50, CAP - b.H)
    return b.fit("product", 0x220F, "T", "T")


def g_partialdiff(P: Mapping[str, object]) -> Glyph:
    """A round bowl whose right side runs on up and turns back to the left."""
    b = B(P)
    W, H = _wd(b), b.H
    rx, ry = 210, 225
    b.oval(rx, ry - OV, rx, ry)
    x = 2 * rx - W / 2
    p = b.spline([(x, ry - OV, 90), (rx - 10, CAP + OVC - H / 2, 180), (80, CAP - 90, -130)], 1.02)
    b.stroke(p, end=_terminal(b), profile=[(0.0, 1.0), (0.6, 1.0), (1.0, 0.75)])
    return b.fit("partialdiff", 0x2202, "O", "O")


def g_integral(P: Mapping[str, object]) -> Glyph:
    """A long stroke from the ascender to the descender, its two ends turned
    opposite ways."""
    b = B(P)
    H = b.H
    top, bottom = b.design.ascender - H / 2, b.design.descender + H / 2
    p = b.spline([(270, top - 40, 145), (210, top, 180), (135, top - 150, -96),
                  (135, bottom + 150, -96), (60, bottom, 180), (0, bottom + 40, 145)], 1.0)
    b.stroke(p, b.W * 0.94, start=_terminal(b), end=_terminal(b))
    return b.fit("integral", 0x222B, "T", "T")


def g_emptyset(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    r = 290
    b.oval(r, CAP / 2, r, r)
    b.diag((30, CAP / 2 - r - 40), (2 * r - 30, CAP / 2 + r + 40), b.W * 0.82)
    return b.fit("emptyset", 0x2205, "O", "O")


# ---------------------------------------------------------------- letters

def g_Delta(P: Mapping[str, object], A: Glyph) -> Glyph:
    """A's legs, its last contour (the bar) left off, closed along the foot."""
    b = B(P)
    legs = A.contours[:-1]
    x0, _, x1, _ = bbox(legs)
    apex = min(x for c in legs for x, y, _ in c.pts if y == CAP)
    h = b.H * CH
    inset = (apex - x0) * h / CAP
    b.c = list(legs) + poly((x0, 0), (x1, 0), (x1 - inset, h), (x0 + inset, h))
    return Glyph("Delta", [0x394, 0x2206], A.adv, b.c)


def g_Omega(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    W, H = _wd(b), b.H
    width = 620
    mid = width / 2
    yt = CAP + OVC - H / 2
    cy = CAP * 0.56
    foot = 105
    p = b.spline([(mid - foot, H / 2, 122), (W / 2, cy, 90), (mid, yt, 0),
                  (width - W / 2, cy, -90), (mid + foot, H / 2, -122)], 1.04)
    b.stroke(p, start=("cut", 0), end=("cut", 0))
    inner = mid - foot + b.across(58)
    b.bar(10, inner, 0)
    b.bar(width - inner, width - 10, 0)
    return b.fit("Omega", [0x3A9, 0x2126], "O", "O")


def g_mu(P: Mapping[str, object], u: Glyph) -> Glyph:
    """The family's u, its left stem carried down to the descender."""
    b = B(P)
    b.c = list(u.contours)
    x0 = bbox(b.c)[0]
    b.stem((x0 + b.W / 2) / b.sx, b.design.descender, b.design.x_height / 2)
    return Glyph("mu", [0xB5, 0x3BC], u.adv, b.c)


def g_pi(P: Mapping[str, object]) -> Glyph:
    """A long bar leaning on the bearing, a straight leg, and a leg that turns
    out on the foot of l and t."""
    b = B(P)
    H = b.H
    x = b.design.x_height
    lean = H * math.tan(math.radians(b.design.cut)) / 2 / b.sx
    b.poly((-lean, x - H), (500 - lean, x - H), (500 + lean, x), (lean, x))
    b.stem(130, 0, x - H / 2)
    foot(b, 345, x - H / 2, 510)
    return b.fit("pi", 0x3C0, "T", "T")


# ---------------------------------------------------------------- per mille

def _per(P: Mapping[str, object], percent: Glyph, name: str, uni: int, more: int) -> Glyph:
    """The percent with `more` further rings beside its lower one, which is its
    second oval: contours three and four."""
    b = B(P)
    ring: list[Contour] = percent.contours[2:4]
    x0, _, x1, _ = bbox(ring)
    pitch = round(x1 - x0 + 24 + 16 * b.heft)
    b.c = list(percent.contours)
    for i in range(1, more + 1):
        b.c += shift(ring, i * pitch)
    return Glyph(name, uni, percent.adv + more * pitch, b.c)


# ---------------------------------------------------------------- primes

def _primes(P: Mapping[str, object], name: str, uni: int, n: int) -> Glyph:
    """n strokes leaning forward from a fine foot to a broad head at the capital
    height, its top cut at the bearing."""
    b = B(P)
    head, foot = b.W * 1.32, b.W * 0.6
    lean, height = b.x(130), 300
    y = CAP - height
    rise = head * math.tan(math.radians(b.design.cut))
    pitch = head + b.x(40)
    for i in range(n):
        x = i * pitch
        b.c += poly((x - foot / 2, y), (x + foot / 2, y), (x + lean + head / 2, CAP),
                    (x + lean - head / 2, CAP - rise))
    return b.fit(name, uni, "V", "V")


def glyphs(P: Mapping[str, object], by: Mapping[str, Glyph]) -> list[Glyph]:
    drawings = (g_plusminus, g_lessequal, g_greaterequal, g_equivalence, g_logicalnot,
                g_infinity, g_radical, g_summation, g_product, g_partialdiff, g_integral,
                g_emptyset, g_Omega, g_pi)
    return [
        *(draw(P) for draw in drawings),
        g_notequal(P, by["equal"]),
        g_approxequal(P, by["asciitilde"]),
        g_Delta(P, by["A"]),
        g_mu(P, by["u"]),
        _per(P, by["percent"], "perthousand", 0x2030, 1),
        _per(P, by["percent"], "uni2031", 0x2031, 2),
        _primes(P, "minute", 0x2032, 1),
        _primes(P, "second", 0x2033, 2),
        _primes(P, "uni2034", 0x2034, 3),
    ]
