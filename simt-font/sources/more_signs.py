"""The text signs, spaces and currency signs Simt Display and Simt Text add.

A letter inside a sign is the family's own, taken as drawn so far; its bars
and ticks are added to it. Currency signs stand on the figures' tabular
advance, but for those whose form is wider than a figure.
"""
from __future__ import annotations

import math
from collections.abc import Mapping, Sequence

from geom import bbox, mirror_x, poly, shift
from latin_base import B, CAP, FIGW, OVC, Glyph, scaled
from latin_figures import _fig
from latin_lower import s_path
from latin_signs import FOOT, _circled, g_hyphen, small
from latin_upper import CH, CW, g_M, g_P, g_S

EN_SPACE, EM_SPACE, THIN_SPACE, HAIR_SPACE = 500, 1000, 200, 80
P_BOWL_FOOT = 0.42      # where the floor of P's bowl lies, against the capital height
PESO_AIR = 26           # least air between P's floor, the peso's bars and its roof


# ---------------------------------------------------------------- shared parts

def _same(by: Mapping[str, Glyph], of: str, name: str, uni: Sequence[int]) -> Glyph:
    """A second glyph that is `of` in every way, for code points `of` lacks."""
    return Glyph(name, uni, by[of].adv, components=[(of, 0, 0)])


def _letter(P: Mapping[str, object], by: Mapping[str, Glyph],
            name: str) -> tuple[B, float, float]:
    """A builder that holds the family's letter, with its ink's left and right."""
    b = B(P)
    b.c = shift(by[name].contours, 0)
    x0, _, x1, _ = bbox(b.c)
    return b, x0, x1


def _bar_h(b: B) -> float:
    """A bar across a sign: a bolder weight keeps a pair of them apart."""
    return b.light(1.0, 0.4) * b.ratio


def _bars(b: B, x0: float, x1: float, middles: Sequence[float], h: float) -> None:
    """Level bars from x0 to x1, in font units, centred on each of `middles`."""
    for y in middles:
        b.c += poly((x0, y - h / 2), (x1, y - h / 2), (x1, y + h / 2), (x0, y + h / 2))


def _rising(b: B, x0: float, x1: float, y: float, rise: float, w: float) -> None:
    """A bar that climbs from (x0, y) by `rise`, its ends cut upright."""
    b.diag((x0, y), (x1, y + rise), w, ends=(90, 90))


def _wide(b: B, name: str, uni: int) -> Glyph:
    """A currency sign wider than a figure, spaced by its own ink."""
    return b.fit(name, uni, "T", "T")


# ---------------------------------------------------------------- text signs

def _dagger(P: Mapping[str, object], name: str, uni: int, bars: Sequence[float]) -> Glyph:
    b = B(P)
    b.stem(150, FOOT, CAP, top="cut")
    _bars(b, 0, b.x(300), bars, b.H)
    return b.fit(name, uni, "T", "T")


def g_brokenbar(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    foot, top = -200, b.design.ascender
    middle, half = (foot + top) / 2, 70
    b.stem(0, foot, middle - half, w=b.W * 0.9)
    b.stem(0, middle + half, top, w=b.W * 0.9)
    return b.fit("brokenbar", 0xA6, "S", "S")


def g_currency(P: Mapping[str, object]) -> Glyph:
    b = B(P)
    cx, cy, r = 250, CAP / 2, 165
    w = b.light(0.9)
    b.oval(cx, cy, r, r, w=w)
    for dx in (-1, 1):
        for dy in (-1, 1):
            b.diag((cx + dx * r * 0.6, cy + dy * r * 0.6), (cx + dx * 230, cy + dy * 230), w,
                   ends=(-45 * dx * dy, -45 * dx * dy))
    return _fig(b, "currency", 0xA4)


def g_servicemark(P: Mapping[str, object]) -> Glyph:
    """SM raised to the capital height, as the trademark sets its TM."""
    b = B(P)
    scale = 0.44
    s, m = (small(P, fn, scale, 0.72) for fn in (g_S, g_M))
    sb, mb = bbox(s), bbox(m)
    b.c += shift(s, -sb[0], CAP - sb[3])
    b.c += shift(m, sb[2] - sb[0] + 40 - mb[0], CAP - mb[3])
    return b.fit("servicemark", 0x2120, "T", "S")


def _open_P(P: Mapping[str, object]) -> Glyph:
    """The P of the sound recording sign, its pen lighter than ®'s R takes:
    P's bowl is the smaller, and its counter would close in Bold."""
    return g_P({**P, "W": P["W"] * 0.8, "H": P["H"] * 0.8})


# ---------------------------------------------------------------- currencies

def g_florin(P: Mapping[str, object]) -> Glyph:
    """A leaning stem that hooks right at the top and left under the baseline."""
    b = B(P)
    h = b.H
    yt, yb = CAP + OVC - h / 2, b.design.descender + 30 + h / 2
    p = b.path((0, yb + 40)).C((25, yb), (50, yb), (75, yb))
    p.C((150, yb), (170, -90), (185, 0))
    p.L((270, CAP - 190))
    p.C((290, CAP - 50), (340, yt), (410, yt))
    p.C((440, yt), (465, yt - 8), (485, yt - 24))
    b.stroke(p, start=("tilt", 12), end=("tilt", -12))
    b.bar(90, 400, 360 - h / 2)
    return _fig(b, "florin", 0x192)


def g_lira(P: Mapping[str, object]) -> Glyph:
    """A stem whose foot curves up to the right, under two rising bars."""
    b = B(P)
    xs, low = 150, b.H / 2
    p = b.path((xs, CAP)).L((xs, 180))
    p.C((xs, 70), (xs + 45, low), (xs + 110, low))
    p.C((xs + 230, low), (xs + 310, 120), (xs + 320, 270))
    b.stroke(p, start=("cut", b.design.cut), end=("cut", 0))
    for y in (270, 420):
        _rising(b, 10, 370, y, 130, _bar_h(b) / b.ratio)
    return _fig(b, "uni20BA", 0x20BA)


def g_ruble(P: Mapping[str, object], by: Mapping[str, Glyph]) -> Glyph:
    """P whose bowl floor runs on through the stem, and a bar under it."""
    b, x0, _ = _letter(P, by, "P")
    left, stem = x0 - b.x(80), b.W * CW
    floor = b.H * CH
    _bars(b, left, x0 + stem / 2, [CAP * P_BOWL_FOOT + floor / 2], floor)
    _bars(b, left, x0 + stem + b.x(190), [CAP * 0.21], _bar_h(b))
    return _wide(b, "uni20BD", 0x20BD)


def g_bitcoin(P: Mapping[str, object], by: Mapping[str, Glyph]) -> Glyph:
    """B with two strokes that run out above and below it."""
    b, x0, _ = _letter(P, by, "B")
    w, reach = b.light(0.8, 0.4), 95
    stem = (x0 + b.W * CW / 2) / b.sx
    for x in (stem + 40, stem + 40 + 70 + w / b.sx):
        b.stem(x, CAP - b.H / 2, CAP + reach, w=w)
        b.stem(x, -reach, b.H / 2, w=w)
    return _fig(b, "uni20BF", 0x20BF)


def g_peso(P: Mapping[str, object], by: Mapping[str, Glyph]) -> Glyph:
    """P crossed by two bars that share the height of its counter evenly."""
    b, x0, x1 = _letter(P, by, "P")
    floor, roof = CAP * P_BOWL_FOOT + b.H * CH, CAP - b.H * CH
    h = min(_bar_h(b) * 0.7, (roof - floor - 3 * PESO_AIR) / 2)
    gap = (roof - floor - 2 * h) / 3
    low = floor + gap + h / 2
    _bars(b, x0 - b.x(70), x1 + b.x(40), [low, low + h + gap], h)
    return _wide(b, "uni20B1", 0x20B1)


def _struck(P: Mapping[str, object], by: Mapping[str, Glyph], letter: str, name: str,
            uni: int) -> Glyph:
    """A wide capital crossed by two bars that run out on both sides."""
    b, x0, x1 = _letter(P, by, letter)
    out = b.x(45)
    _bars(b, x0 - out, x1 + out, [CAP * 0.37, CAP * 0.62], _bar_h(b) * 0.85)
    return _wide(b, name, uni)


def g_tenge(P: Mapping[str, object], by: Mapping[str, Glyph]) -> Glyph:
    """T under a second bar. T draws its bar first, then its stem."""
    b = B(P)
    bar, stem = by["T"].contours[:1], by["T"].contours[1:]
    drop = b.H * CH + 56 + 10 * b.heft
    top = bbox(stem)[3]
    b.c = shift(bar, 0) + shift(bar, 0, -drop) + scaled(stem, 1, (top - drop) / top)
    return _fig(b, "uni20B8", 0x20B8)


def g_dong(P: Mapping[str, object], by: Mapping[str, Glyph]) -> Glyph:
    """The crossed d over a line."""
    b, x0, x1 = _letter(P, by, "dcroat")
    _bars(b, x0, x1, [-110 - b.H / 2], b.H)
    return _fig(b, "dong", 0x20AB)


def g_shekel(P: Mapping[str, object]) -> Glyph:
    """Two right-angled hooks, one turned over, each inside the other."""
    b = B(P)
    # an even height, so both edges of a level run round to whole units alike
    h = 2 * round(b.light(0.96, 0.4) * b.ratio / 2)
    w = h / b.ratio
    nib = w / b.sx
    step = nib + 56                 # from one upright to the next
    reach, r = 2 * step, 56         # a hook's width and its corner
    short = CAP * 0.29              # what a hook's short side stops short of

    def hook(x: float, start: float, turn: float, end: float) -> None:
        sign = 1 if turn > start else -1
        p = b.path((x, start)).L((x, turn - sign * r))
        p.C((x, turn - sign * r * 0.45), (x + r * 0.45, turn), (x + r, turn))
        p.L((x + reach - r, turn))
        p.C((x + reach - r * 0.45, turn), (x + reach, turn - sign * r * 0.45),
            (x + reach, turn - sign * r))
        p.L((x + reach, end))
        b.stroke(p, w)

    hook(0, 0, CAP - h / 2, short)
    hook(step, CAP - short, h / 2, CAP)
    return _fig(b, "uni20AA", 0x20AA)


def g_hryvnia(P: Mapping[str, object]) -> Glyph:
    """A turned-about S through two bars."""
    b = B(P)
    b.stroke(s_path(b, 0, 440, CAP, 0, OVC), start=("tilt", 12), end=("tilt", -12))
    b.c = mirror_x(b.c, b.x(220))
    h = _bar_h(b)
    gap = h / 2 + 30
    _bars(b, b.x(-30), b.x(470), [CAP / 2 - gap, CAP / 2 + gap], h)
    return _fig(b, "uni20B4", 0x20B4)


def g_manat(P: Mapping[str, object]) -> Glyph:
    """A round dome on two legs, and a stem that breaks through its crown and
    stops short of the baseline."""
    b = B(P)
    w = b.W * 0.94
    half, x0 = 220, w / b.sx / 2
    xm, x1 = x0 + half, x0 + 2 * half
    top = CAP - b.W * 1.05 - w * b.ratio / 2
    spring, k = top - 240, 0.6
    p = b.path((x0, 0)).L((x0, spring))
    p.C((x0, spring + 240 * k), (xm - half * k, top), (xm, top))
    p.C((xm + half * k, top), (x1, spring + 240 * k), (x1, spring))
    p.L((x1, 0))
    b.stroke(p, w)
    b.stem(xm, CAP * 0.2, CAP, top="cut", w=w)
    return _fig(b, "uni20BC", 0x20BC)


def g_lari(P: Mapping[str, object]) -> Glyph:
    """One round stroke from an arm on the right, over the crown and down into a
    level foot, under two uprights that cross the crown."""
    b = B(P)
    w = b.light(1.0)      # the arm stays clear of the upright beside it
    h = w * b.ratio
    cx, rx, k = 258, 258 - w / b.sx / 2, 0.6
    left, right = cx - rx, cx + rx
    yb, yt = h / 2, CAP * 0.8 - h / 2
    cy, arm = (yb + yt) / 2, CAP * 0.47
    p = b.path((right, arm))
    p.C((right, arm + (yt - arm) * k), (cx + rx * k, yt), (cx, yt))
    p.C((cx - rx * k, yt), (left, cy + (yt - cy) * k), (left, cy))
    p.C((left, cy - (cy - yb) * k), (cx - rx * k, yb), (cx, yb))
    p.L((2 * cx, yb))
    b.stroke(p, w)
    upright = b.light(0.9, 0.35)
    apart = (upright / b.sx + 56) / 2
    for x in (cx - apart, cx + apart):
        b.stem(x, arm, CAP, top="cut", w=upright)
    return _fig(b, "uni20BE", 0x20BE)


def g_riyal(P: Mapping[str, object]) -> Glyph:
    """The Saudi riyal. A long bar rises across two uprights. The left upright,
    the taller, turns at its foot into a bar that falls away to the left; the
    right one turns into a bar that rises to the right, over a short third bar.
    All bars are parallel and end upright."""
    b = B(P)
    w = b.light(1.0, 0.42)
    h = _bar_h(b)
    end = b.x(530)                  # where the right-hand bars end
    slope = math.tan(math.radians(12))

    def line(x: float, y: float, at: float) -> float:
        """The height at `x` of a bar's underside, its middle at (at, y)."""
        return y - h / 2 + slope * (x - at)

    def bar(x0: float, x1: float, y: float, at: float) -> None:
        low0, low1 = line(x0, y, at), line(x1, y, at)
        b.c += poly((x0, low0), (x1, low1), (x1, low1 + h), (x0, low0 + h))

    def upright(x: float, top: float, y: float, at: float) -> None:
        """A stem down to the underside of the bar it turns into."""
        x0, x1 = x - w / 2, x + w / 2
        fall = w * math.tan(math.radians(b.design.cut))
        b.c += poly((x0, line(x0, y, at)), (x1, line(x1, y, at)), (x1, top), (x0, top - fall))

    left, right = b.x(217), b.x(342)
    # the right-hand bars stand evenly, the short one's low end on the baseline
    step = 150
    short = h / 2 + slope * (end - right + w / 2)
    foot, long = short + step, short + 2 * step
    left_foot = long - slope * end - CAP * 0.26
    bar(0, end, long, end)
    bar(0, left + w / 2, left_foot, 0)
    bar(right - w / 2, end, foot, end)
    bar(right - w / 2, end, short, end)
    upright(left, CAP, left_foot, 0)
    upright(right, CAP * 0.95, foot, end)
    return _fig(b, "uni20C1", 0x20C1)


# ---------------------------------------------------------------- all

def glyphs(P: Mapping[str, object], by: Mapping[str, Glyph]) -> list[Glyph]:
    figure = round(FIGW * P["sx"])
    spaces = [Glyph(f"uni{uni[0]:04X}", uni, adv) for uni, adv in (
        ((0x2002,), EN_SPACE), ((0x2003,), EM_SPACE), ((0x2007,), figure),
        ((0x2009, 0x202F), THIN_SPACE), ((0x200A,), HAIR_SPACE))]
    signs = [
        _dagger(P, "dagger", 0x2020, [CAP - 190]),
        _dagger(P, "daggerdbl", 0x2021, [CAP - 180, FOOT + 180]),
        g_brokenbar(P),
        g_currency(P),
        g_servicemark(P),
        _circled(P, "uni2117", 0x2117, _open_P, 0.48),
        _same(by, "hyphen", "uni2010", [0x2010, 0x2011]),
        # on its own glyph: a shaper hides the soft hyphen, not the hyphens
        _same(by, "hyphen", "uni00AD", [0xAD]),
        g_hyphen(P, "figuredash", 0x2012, FIGW, 0),
        _same(by, "emdash", "uni2015", [0x2015]),
    ]
    currencies = [
        g_florin(P), g_lira(P), g_ruble(P, by), g_bitcoin(P, by), g_shekel(P),
        _struck(P, by, "W", "uni20A9", 0x20A9), _struck(P, by, "N", "uni20A6", 0x20A6),
        g_dong(P, by), g_hryvnia(P), g_peso(P, by), g_tenge(P, by), g_manat(P), g_lari(P),
        g_riyal(P),
    ]
    return spaces + signs + currencies
