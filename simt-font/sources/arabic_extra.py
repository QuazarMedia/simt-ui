"""Simt Arabic: the rest of Google Fonts' Arabic Core.

The Urdu letters with a shape of their own (the two-eyed heh, heh goal, yeh
barree), the Persian and Urdu digits, the signs for numbers and dates, the
ornate parentheses, and the small signs of the Quran and of Urdu. The letters
that differ from an Arabic one only by their dots are drawn in `arabic` by the
family they belong to.
"""
from __future__ import annotations

import math
from collections.abc import Callable, Mapping

from arabic import FORMS, Forms, Params, form_name, form_uni, split_loop
from arabic_base import BOWL, TOOTH, A
from arabic_marks import DIGIT, DIGITW
from geom import bbox, mirror_x, poly, shift
from latin_base import B, Glyph, centre_ink
from latin_signs import FOOT

DOTTED_CIRCLE = "uni25CC"


# ====================================================================== letters

def heh_two_eyed(P: Params) -> Forms:
    """The Urdu heh that marks an aspirate: the split loop in every form."""
    out = {}
    for form in FORMS:
        a = A(P)
        cx, rx, ry = split_loop(a, 20)
        right: object = "O"
        if form in ("init", "medi"):
            a.join(0, cx)
        if form in ("medi", "fina"):
            right = cx + rx + 24
            a.join(cx, right)
        a.freeze()
        a.ax = cx
        left = "join" if form in ("init", "medi") else "O"
        out[form] = a.finish(form_name("uni06BE", form), form_uni(0x6BE, form), left, right)
    return out


def heh_goal(P: Params, heh: Mapping[str, Glyph]) -> Forms:
    """The Urdu heh: heh's own loop alone and at the end; joined on, a tooth
    with a small hook hanging under it."""
    out = {form: Glyph(form_name("uni06C1", form), form_uni(0x6C1, form), heh[form].adv,
                       list(heh[form].contours), anchors=dict(heh[form].anchors))
           for form in ("isol", "fina")}
    for form in ("init", "medi"):
        a = A(P)
        xc = a.f + 50 + a.v / 2
        a.tooth(xc, a.short(TOOTH), exit=0, back=form == "medi")
        right: object = "S"
        if form == "medi":
            right = xc + a.v / 2 + 30
            a.join(xc, right)
        a.freeze()
        w = a.small_pen(0.72)
        drop = -62 - a.e * 0.3
        a.nodes([(xc + 22, drop, -92), (xc - 52 - a.e * 0.2, drop - 112 - a.e * 0.3, 204)], w=w,
                start=a.rise, end=("tilt", 0), profile=[(0.0, 1.0), (0.4, 1.0), (1.0, 0.72)])
        a.ax = xc
        out[form] = a.finish(form_name("uni06C1", form), None, "join", right)
    return out


def yeh_barree(P: Params) -> Forms:
    """The Urdu e: from its head, or from the join, round to the left and back
    under the line in one long flat stroke to the right."""
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        h = a.h
        xl, yb = a.v / 2, a.low(BOWL + 40)
        if form == "isol":
            xr = 440 + a.e
            a.nodes([(xr - 150, TOOTH - h / 2, 188), (xl, 60, 270), (xl + 210, yb, 0), (xr, yb, 0)],
                    start=("tilt", 0), end=("cut", 90 - a.design.cut))
            right: object = "T"
        else:
            right = 470 + a.e
            a.nodes([(right, h / 2, 180), (xl + 190, h / 2, 180), (xl, (h / 2 + yb) / 2, 270),
                     (xl + 190, yb, 0), (right - 40, yb, 0)], end=("cut", 90 - a.design.cut))
        a.freeze()
        a.ax = 200 + a.e * 0.5
        out[form] = a.finish(form_name("uni06D2", form), form_uni(0x6D2, form), "O", right)
    return out


# ====================================================================== marks

def extra_marks(P: Params) -> list[Glyph]:
    """Marks drawn on their anchor at (0, 0), like those of `arabic_marks`."""
    gl = []

    def mk(name: str, uni: int, a: A, where: str) -> None:
        g = Glyph(name, uni, 0, a.c, kind="mark")
        _, low, _, high = bbox(a.c)
        g.anchors["where"] = where
        g.anchors["height"] = round(high if where == "top" else -low)
        gl.append(g)

    a = A(P, letters=False)
    a.small_tah(0, 0)
    mk("uni0615", 0x615, a, "top")                    # small high tah
    a = A(P, letters=False)
    a.v *= 0.66
    a.stem(0, -150, 0)
    mk("uni0656", 0x656, a, "bottom")                 # subscript alef
    a = A(P, letters=False)
    w = a.small_pen(0.5)
    half, high = 64 + a.e * 0.4, 104 + a.e * 0.4
    a.nodes([(-half, high, -84), (0, w * a.ratio / 2, 0), (half, high, 84)], w=w,
            start=("cut", 0), end=("cut", 0))
    mk("uni0658", 0x658, a, "top")                    # noon ghunna
    a = A(P, letters=False)
    a.dots(3, 0, 0, size=a.d * 0.62)
    mk("uni06DB", 0x6DB, a, "top")                    # three dots
    return gl


# ====================================================================== digits

def persian_digits(P: Params, arabic: Mapping[str, Glyph]) -> list[Glyph]:
    """The Persian and Urdu digits on the Arabic-Indic ones' advance. Seven of
    them are the same drawing; four, five and six have their own."""
    adv = DIGITW * P["sx"]
    T = DIGIT

    def four(a: A) -> None:
        # an upright, and from its middle a c open to the right
        e = a.e
        yw = T * 0.5
        xs = 100 + e * 0.9
        a.stem(0, 0, T)
        a.join_at(0, xs + 130, yw - a.h / 2)
        a.nodes([(xs + 120, T - a.h / 2 - 4, 184), (xs, (T + yw) / 2, 270), (xs + 90, yw, 0)],
                start=("tilt", 0))

    def five(a: A) -> None:
        # a heart point up: two lobes that meet in a notch at the foot
        e = a.e
        side, notch, tip = 128 + e * 1.0, 130 + e * 0.5, T * 0.8 + e * 0.6
        half = a.spline([(0, notch, -66), (side * 0.52, a.h / 2, 0), (side, 190 + e * 0.5, 90),
                         (0, tip, 128)])
        a.stroke(half, start=("cut", 90), end=("cut", 90))
        a.c += mirror_x(a.c, 0)

    def six(a: A) -> None:
        # a hamza's open head on a long leg falling to the left
        e = a.e
        xr = 150 + e * 0.8
        head = a.spline([(xr - 10, T - a.h / 2 - 10, 176), (-20, T * 0.76, 270), (xr, T * 0.53, -8)])
        a.stroke(a.chain(head, a.path((xr, T * 0.53)).L((10, 0))), start=("tilt", 0),
                 end=("cut", 0))

    own: dict[int, Callable[[A], None]] = {4: four, 5: five, 6: six}
    gl = []
    for i in range(10):
        name, uni = f"uni06F{i}", 0x6F0 + i
        if i in own:
            a = A(P, letters=False)
            own[i](a)
            gl.append(Glyph(name, uni, round(adv), centre_ink(a.c, adv)))
        else:
            same = arabic[f"uni066{i}"]
            gl.append(Glyph(name, uni, same.adv, components=[(same.name, 0, 0)]))
    return gl


# ====================================================================== signs

def arabic_signs(P: Params, latin: Mapping[str, Glyph]) -> list[Glyph]:
    """The signs of numbers, dates and verse, and the Urdu full stop."""
    gl = []
    sp = P["sp"]

    def put(name: str, uni: int, a: B, left: float, right: float) -> None:
        gl.append(a.fit(name, uni, left, right))

    def fraction(name: str, uni: int, below: int) -> None:
        # a slash between full points, one over it and one or two under
        a = A(P, letters=False)
        d = a.d * 0.92
        a.line((0, 0), (300 + a.e, DIGIT), w=a.v * 0.9, start=("cut", 0), end=("cut", 0))
        a.point(20, DIGIT - a.point_h(d), d)
        x = 284 + a.e
        for i in range(below):
            a.point(x + i * d * 1.3, 0, d)
        put(name, uni, a, sp["O"], sp["O"])
    fraction("uni066A", 0x66A, 1)                     # percent
    fraction("uni0609", 0x609, 2)                     # per mille

    # the decimal mark is the Latin comma as it is, not turned as the Arabic
    # comma is; the thousands mark is the same, up at the digits' height
    comma = latin["comma"]
    lift = DIGIT - bbox(comma.contours)[3]
    gl.append(Glyph("uni066B", 0x66B, comma.adv, list(comma.contours)))
    gl.append(Glyph("uni066C", 0x66C, comma.adv, shift(comma.contours, 0, lift)))

    a = A(P, letters=False)                           # date separator
    a.nodes([(130, a.top(DIGIT * 0.62), -100), (0, -90, 226)], start=a.rise, end=("tilt", 0),
            profile=[(0.0, 1.0), (0.6, 1.0), (1.0, 0.78)])
    put("uni060D", 0x60D, a, sp["T"], sp["S"])

    a = A(P, letters=False)                           # five-pointed star
    r, cy = 150 + a.e * 0.4, DIGIT / 2
    a.c += poly(*[(k * math.cos(t), cy + k * math.sin(t))
                  for k, t in ((r * (0.44 if i % 2 else 1.0), math.radians(90 + i * 36))
                               for i in range(10))])
    put("uni066D", 0x66D, a, sp["O"], sp["O"])

    a = A(P, letters=False)                           # Urdu full stop
    slant = ("cut", 90 - a.design.cut)
    a.line((0, a.h / 2), (210 + a.e * 0.5, a.h / 2), start=slant, end=slant)
    put("uni06D4", 0x6D4, a, sp["S"], sp["S"])

    for name, uni, flip in (("uniFD3E", 0xFD3E, False), ("uniFD3F", 0xFD3F, True)):
        # two arcs from one pair of points, and a full point at the back of the bow
        a = A(P, letters=False)
        high = a.design.ascender
        mid, e = (high + FOOT) / 2, a.e
        tip = 210 + e
        for x, w in ((0.0, 0.74), (100 + e * 0.8, 0.5)):
            turn = 24 if x == 0 else 12
            a.nodes([(tip, high, -90 - turn), (x, mid, -90), (tip, FOOT, -90 + turn)], w=a.small_pen(w),
                    start=("cut", 0), end=("cut", 0))
        a.point(-a.d * 0.5 - 44 - e * 0.4, mid - a.point_h(a.d * 0.7) / 2, a.d * 0.7)
        if flip:
            a.c = mirror_x(a.c, 0)
        put(name, uni, a, sp["O"], sp["O"])
    return gl


def dotted_circle(P: Params) -> Glyph:
    """The stand-in for a letter under a mark shown on its own: twelve small
    nuqtas round a circle that rests on the baseline."""
    a = A(P, letters=False)
    size, r = a.small_pen(0.62), 210 + a.e * 0.5
    cy = r + size / 2
    for k in range(12):
        t = math.radians(k * 30)
        a.dot(r * math.cos(t), cy + r * math.sin(t), size)
    g = a.fit(DOTTED_CIRCLE, 0x25CC, "O", "O")
    return g
