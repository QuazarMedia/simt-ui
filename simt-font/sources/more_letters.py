"""The Latin letters Simt Display and Simt Text add: the rest of Latin Extended-A and the
letters that transliterate Arabic.

An accented letter is composed as every other one is. The rest are made of the
family's own letters and signs, so a family's own shapes carry into them.
"""
from __future__ import annotations

import unicodedata
from collections.abc import Mapping

from geom import Contour, bbox, poly, shift
from latin import acc, compose, ink_right_at, stem_half
from latin_base import B, CAP, OVC, Glyph, refit
from latin_extended import _bar_across
from outline import finalize

Params = Mapping[str, object]
Drawn = Mapping[str, Glyph]

# The block this module completes, and the letters beyond it that transliterate Arabic.
LATIN_EXTENDED_A = range(0x100, 0x180)
TRANSLITERATION = "ḤḥṢṣḌḍṬṭẒẓḎḏṮṯẖ"
# Half the bar through the stem of Ŧ, in design units, as on ħ.
BAR_HALF = 150
# The height of the middle of the lower bar of ŧ, against the x-height.
T_BAR_AT = 0.45


def _dotbelow(P: Params) -> Glyph:
    """The nuqta of the dot accent, hanging with its top at y=0."""
    mark = acc(P, "dotbelowcomb", 0x323, lambda b: b.dot(0, -b.dot_y(b.P["dot"])))
    mark.anchors = {"where": "bottom"}
    mark.contours = finalize(mark.contours, ())
    return mark


def _flush_cedilla(by: Drawn, base: str) -> Glyph:
    """The cedilla for a letter that stands on a stem at its middle: its right
    side continues the stem's, as an ogonek's does. Centred, the two sides run
    a hair apart and leave a step."""
    letter, cedilla = by[base], by["cedillacomb"]
    x0, _, x1, _ = bbox(letter.contours)
    dx = round(ink_right_at(letter.contours, 0.5) - (x0 + x1) / 2
               - ink_right_at(cedilla.contours, 0.5))
    return Glyph(cedilla.name, cedilla.uni, 0, shift(cedilla.contours, dx, 0), kind=cedilla.kind)


def _composed(P: Params, by: Drawn, mark: Glyph) -> list[Glyph]:
    """Every missing letter that is a letter and a mark. ĵ is placed on and
    built from the dotless j; Ţ takes a cedilla flush with its stem."""
    covered = {u for g in by.values() for u in g.uni}
    codepoints = [cp for cp in LATIN_EXTENDED_A
                  if cp not in covered and len(unicodedata.normalize("NFD", chr(cp))) == 2]
    codepoints += [ord(ch) for ch in TRANSLITERATION]
    flush = ord("Ţ")
    letters = compose(P, {**by, mark.name: mark, "j": by["jdotless"]},
                      [cp for cp in codepoints if cp != flush])
    letters += compose(P, {**by, "cedillacomb": _flush_cedilla(by, "T")}, [flush])
    for g in letters:
        g.components = [("jdotless" if name == "j" else name, x, y) for name, x, y in g.components]
    return letters


def _pair(first: Glyph, second: Glyph, name: str, uni: int, tighten: float) -> Glyph:
    """Two glyphs set as one, `tighten` units closer than their advances."""
    dx = round(first.adv - tighten)
    return Glyph(name, uni, dx + second.adv,
                 components=[(first.name, 0, 0), (second.name, dx, 0)])


def _middle_dot(P: Params, by: Drawn, base: str, name: str, uni: int, dy: float) -> Glyph:
    """L or l with the middle dot tucked in beside its stem."""
    letter, dot = by[base], by["periodcentered"]
    air = P["sp"]["S"]
    x0, _, x1, _ = bbox(dot.contours)
    dx = round(bbox(letter.contours)[0] + 2 * stem_half(base, P["W"]) + air - x0)
    return Glyph(name, uni, max(letter.adv, round(dx + x1 + air)),
                 components=[(letter.name, 0, 0), (dot.name, dx, round(dy))])


def _barred(P: Params, letter: Glyph, name: str, uni: int, xc: float, y: float,
            half: float) -> Glyph:
    copy = Glyph(name, uni, letter.adv, list(letter.contours))
    return _bar_across(P, copy, xc, y, half)


def _tbars(P: Params, by: Drawn) -> list[Glyph]:
    """Ŧ barred halfway down its stem; ŧ with a second crossbar like its first,
    which the t draws last."""
    cap, small = by["T"], by["t"]
    x0, _, x1, _ = bbox(cap.contours)
    left, _, right, _ = bbox(small.contours[-1:])
    half_bar = P["H"] * 0.94 / 2
    return [
        _barred(P, cap, "Tbar", 0x166, (x0 + x1) / 2, CAP / 2 - half_bar, BAR_HALF * P["sx"]),
        _barred(P, small, "tbar", 0x167, (left + right) / 2,
                P["design"].x_height * T_BAR_AT - half_bar, (right - left) / 2),
    ]


def _kgreenlandic(P: Params, by: Drawn) -> Glyph:
    """The k with its stem cut down to the x-height; arm and leg stay."""
    k = by["k"]
    design = P["design"]
    rise = design.ascender - design.x_height
    g = Glyph("kgreenlandic", 0x138, k.adv,
              [Contour(list(c.pts), c.hole) for c in k.contours])
    for c in g.contours:
        c.pts = [(x, y - rise if y > design.x_height + 10 else y, on) for x, y, on in c.pts]
    return g


def _longs(P: Params, by: Drawn) -> Glyph:
    """The f whose crossbar, drawn last, stops at its stem; its hook stays
    inside the advance."""
    f = by["f"]
    body, bar = f.contours[:-1], f.contours[-1:]
    x0, y0, _, y1 = bbox(bar)
    stem = bbox(body)[0] + P["W"] / 2
    nub = poly((x0, y0), (stem, y0), (stem, y1), (x0, y1))
    g = Glyph("longs", 0x17F, f.adv, body + nub)
    return refit(g, bbox(g.contours)[0], P["sp"]["T"] / 3)


def _half_ring(P: Params, name: str, uni: int, middle: float) -> Glyph:
    """Half a ring hung from the capitals' round height, its back towards
    `middle` degrees."""
    b = B(P)
    rx, ry = 94 + 18 * b.heft, 128 + 14 * b.heft
    b.oval_arc(rx, CAP + OVC - ry, rx, ry, middle - 90, middle + 90,
               w=b.light(0.74, 0.4))
    return b.fit(name, uni, "O", "O")


def glyphs(P: Mapping[str, object], by: Mapping[str, Glyph]) -> list[Glyph]:
    mark = _dotbelow(P)
    x = P["design"].x_height
    dot_box = bbox(by["periodcentered"].contours)
    cap_dot = CAP / 2 - (dot_box[1] + dot_box[3]) / 2
    air = P["sp"]["S"]
    return [
        mark,
        *_composed(P, by, mark),
        _pair(by["I"], by["J"], "IJ", 0x132, air / 2),
        _pair(by["i"], by["j"], "ij", 0x133, air / 2),
        _kgreenlandic(P, by),
        _middle_dot(P, by, "L", "Ldot", 0x13F, cap_dot),
        _middle_dot(P, by, "l", "ldot", 0x140, 0),
        _pair(by["quoteright"], by["n"], "napostrophe", 0x149, air),
        *_tbars(P, by),
        _longs(P, by),
        _half_ring(P, "uni02BE", 0x2BE, 0),
        _half_ring(P, "uni02BF", 0x2BF, 180),
    ]
