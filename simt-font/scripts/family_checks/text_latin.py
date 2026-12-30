"""Simt Text, Latin: what `check_design.py` cannot say for every family.

Read from the built fonts: the look-alikes stay apart, the zero is plain and
narrow, the level and descending ends keep their pen, and the round letters
are closed.
"""
from __future__ import annotations

from check_design import Check, FontSet, bounds, name_of, outer_contours, polylines, runs
from fontTools.ttLib import TTFont
from measure_shapes import OutlinePen, boxed, filled_cells, overlap

# Two that a reader could take for each other share at most this much of the
# area they cover, each scaled to one box.
MOST_SHARED = 0.80
LOOK_ALIKES = (("I", "l"), ("I", "1"), ("l", "1"), ("O", "0"), ("g", "q"), ("rn", "m"), ("cl", "d"))
ZERO_OVER_O = 0.68
LEAST_PEN = 0.7          # of the stem
CAPITAL_STEM = 1.06      # a capital's stem over a lowercase one
# The ends drawn here that thin, or could: which side of the letter they are
# on, and whether they are its highest or lowest ink there.
ENDS = {
    "a": ("right", "low"), "u": ("right", "low"), "i": ("right", "low"),
    "l": ("right", "low"), "t": ("right", "low"), "c": ("right", "low"), "C": ("right", "low"),
    "e": ("right", "low"), "Q": ("right", "low"), "f": ("right", "high"), "r": ("right", "high"),
    "g": ("left", "low"), "j": ("left", "low"), "y": ("left", "low"), "J": ("left", "low"),
}
# How far in from its extreme an end is measured: past the slant of its cut.
INSIDE = 0.25
# The counters of each closed letter.
COUNTERS = {"o": 1, "O": 1, "0": 1, "Q": 1, "b": 1, "d": 1, "p": 1, "q": 1, "a": 1, "e": 1,
            "g": 1, "6": 1, "9": 1, "8": 2, "B": 2}


def _set_cells(font: TTFont, text: str) -> int:
    """The cells a string fills, its letters on their advances, in one box."""
    glyphs, x, contours = font.getGlyphSet(), 0, []
    for ch in text:
        name = name_of(font, ch)
        pen = OutlinePen(glyphs)
        glyphs[name].draw(pen)
        contours += [[(px + x, py) for px, py in contour] for contour in pen.contours]
        x += font["hmtx"][name][0]
    return filled_cells(boxed(contours))


def run(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        font, glyphset = built.font, built.glyphset
        stem = font_set.family.weights[style]["W"]

        shared = {f"{a}:{b}": overlap(_set_cells(font, a), _set_cells(font, b))
                  for a, b in LOOK_ALIKES}
        check(f"{style} look-alikes share at most {MOST_SHARED}",
              max(shared.values()) <= MOST_SHARED,
              ", ".join(f"{pair} {v:.3f}" for pair, v in shared.items()))

        def box(ch: str) -> tuple[float, float, float, float]:
            return bounds(glyphset, name_of(font, ch))

        zero = len(polylines(glyphset, name_of(font, "0")))
        ratio = (box("0")[2] - box("0")[0]) / (box("O")[2] - box("O")[0])
        check(f"{style} zero is plain and at most {ZERO_OVER_O} of O wide",
              zero == 2 and ratio <= ZERO_OVER_O, f"{zero} contours, {ratio:.3f}")

        pens = {}
        for ch, (side, level) in ENDS.items():
            own = stem * (CAPITAL_STEM if ch.isupper() else 1)
            x0, _, x1, _ = box(ch)
            x = x1 - own * INSIDE if side == "right" else x0 + own * INSIDE
            ink = runs(glyphset, name_of(font, ch), x, "x")
            low, high = ink[0] if level == "low" else ink[-1]
            pens[ch] = (high - low) / own
        thinnest = min(pens, key=pens.get)
        check(f"{style} no level or descending end is thinner than {LEAST_PEN} of its stem",
              pens[thinnest] >= LEAST_PEN, f"thinnest {thinnest} {pens[thinnest]:.2f}")

        counters = {ch: len(polylines(glyphset, name_of(font, ch)))
                    - len(outer_contours(glyphset, name_of(font, ch))) for ch in COUNTERS}
        opened = [f"{ch} {counters[ch]}" for ch, want in COUNTERS.items() if counters[ch] != want]
        check(f"{style} round letters are closed", not opened, ", ".join(opened))
