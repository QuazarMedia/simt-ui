"""The superior and inferior figures, the fractions and the numero sign Simt Display and
Simt Text add.

A superior is the family's own figure drawn small, its pen compensated. An
inferior is the same outline lowered, and snapped to the zones it then meets.
Both figures of a fraction are components of the superiors.
"""
from __future__ import annotations

import math
from collections.abc import Mapping, Sequence

from build import own_drawings
from families import FAMILIES
from geom import Contour, bbox, flatten, shift
from latin import Drawing
from latin_base import B, CAP, FIG, FIGW, Glyph, centre_ink
from latin_figures import FIGURES
from latin_signs import MATH, g_minus, g_plus, small

# The size of a small figure against a full one, and its pen against the Regular
# stem. A heavier weight's small pen grows slower than its stem (`B.light`), so
# the counters stay open.
SCALE = 0.6
PEN = 0.78
# Where small figures stand: superiors reach the capital height, inferiors hang
# under the baseline, denominators stand on it.
SUPERIOR_FOOT = round(CAP - SCALE * FIG)
INFERIOR_FOOT = -140
# The fraction bar runs from the baseline to the capital height.
BAR_RUN = 260       # how far it leans
BAR_PEN = 0.8       # of the stem
BAR_AIR = 40        # level air between the bar and a fraction's figures

DIGITS = ("zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine")
# Name and code point of each small figure and sign: the superior, the inferior.
SMALL = {
    **{name: ((sup, sup_uni), (f"uni{0x2080 + i:04X}", 0x2080 + i))
       for i, (name, sup, sup_uni) in enumerate(zip(
           DIGITS,
           ("uni2070", "onesuperior", "twosuperior", "threesuperior",
            *(f"uni{0x2070 + i:04X}" for i in range(4, 10))),
           (0x2070, 0xB9, 0xB2, 0xB3, *range(0x2074, 0x207A))))},
    "plus": (("uni207A", 0x207A), ("uni208A", 0x208A)),
    "minus": (("uni207B", 0x207B), ("uni208B", 0x208B)),
}
# Name, code point, numerator and denominator.
FRACTIONS = (
    ("onehalf", 0xBD, 1, 2), ("onethird", 0x2153, 1, 3), ("twothirds", 0x2154, 2, 3),
    ("onequarter", 0xBC, 1, 4), ("threequarters", 0xBE, 3, 4), ("oneeighth", 0x215B, 1, 8),
    ("threeeighths", 0x215C, 3, 8), ("fiveeighths", 0x215D, 5, 8),
    ("seveneighths", 0x215E, 7, 8),
)


def _drawings(P: Mapping[str, object]) -> dict[str, Drawing]:
    """The full-size drawing of each figure and sign, the family's own first."""
    family = next(f for f in FAMILIES.values() if f.design is P["design"])
    shared = dict(zip(DIGITS, FIGURES), plus=g_plus, minus=g_minus)
    return {**shared, **{n: d for n, d in own_drawings(family.latin).items() if n in shared}}


def _superiors(P: Mapping[str, object]) -> dict[str, Glyph]:
    """Every superior, by the name of the full-size glyph it is drawn from."""
    advance = round(FIGW * P["sx"] * SCALE)
    weight = B(P).light(PEN) / P["W"]
    out = {}
    for full, drawing in _drawings(P).items():
        (name, uni), _ = SMALL[full]
        ink = centre_ink(small(P, drawing, SCALE, weight), advance)
        # a sign stands on the middle of the figures, a figure on their foot
        rise = SUPERIOR_FOOT + (SCALE * (FIG / 2 - MATH) if full in ("plus", "minus") else 0)
        out[full] = Glyph(name, uni, advance, shift(ink, 0, round(rise)))
    return out


def _bar(P: Mapping[str, object]) -> Glyph:
    """The fraction bar, which is the division slash too."""
    b = B(P)
    b.diag((0, 0), (BAR_RUN, CAP), b.W * BAR_PEN)
    x0, _, x1, _ = bbox(b.c)
    # no side room: figures and superiors bring their own bearing
    return Glyph("fraction", [0x2044, 0x2215], round(x1 - x0), shift(b.c, -x0))


def _points(contours: Sequence[Contour], dy: float) -> list[tuple[float, float]]:
    return [(x, y + dy) for c in contours for x, y in flatten(c)]


def _fraction(P: Mapping[str, object], name: str, uni: int, bar: Glyph, num: Glyph,
              den: Glyph) -> Glyph:
    """Numerator and denominator each set BAR_AIR from the bar, so every pair of
    figures is fitted by its own shapes."""
    x0, _, x1, _ = bbox(bar.contours)
    lean = (BAR_RUN * P["sx"]) / CAP
    drop = -SUPERIOR_FOOT
    num_x = math.floor(min(x0 + lean * y - x for x, y in _points(num.contours, 0)) - BAR_AIR)
    den_x = math.ceil(max(x1 - lean * (CAP - y) - x
                          for x, y in _points(den.contours, drop)) + BAR_AIR)
    left = min(x0, num_x + bbox(num.contours)[0])
    right = max(x1, den_x + bbox(den.contours)[2])
    side = P["sp"]["T"]
    move = round(side - left)
    return Glyph(name, uni, round(right + move + side), components=[
        (num.name, num_x + move, 0), (bar.name, move, 0), (den.name, den_x + move, drop)])


def glyphs(P: Mapping[str, object], by: Mapping[str, Glyph]) -> list[Glyph]:
    superiors = _superiors(P)
    drop = INFERIOR_FOOT - SUPERIOR_FOOT
    inferiors = [Glyph(name, uni, superiors[full].adv, shift(superiors[full].contours, 0, drop))
                 for full, (_, (name, uni)) in SMALL.items()]
    bar = _bar(P)
    fractions = [_fraction(P, name, uni, bar, superiors[DIGITS[n]], superiors[DIGITS[d]])
                 for name, uni, n, d in FRACTIONS]
    capital, raised = by["N"], by["ordmasculine"]
    numero = Glyph("uni2116", 0x2116, capital.adv + raised.adv,
                   components=[(capital.name, 0, 0), (raised.name, capital.adv, 0)])
    return [*superiors.values(), *inferiors, bar, *fractions, numero]
