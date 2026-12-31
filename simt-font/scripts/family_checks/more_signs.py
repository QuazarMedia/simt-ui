"""The text signs, spaces and currency signs Simt Display and Simt Text add.

Read from the built fonts: the spaces are empty and take their widths, the
hyphens and the horizontal bar are the hyphen and the em dash, the currency
signs keep the figures' advance, the bars of a sign stay apart, and the
letters inside the signs are the family's own.
"""
from __future__ import annotations

from check_design import Check, FontSet, bounds, name_of, outer_contours, runs
from latin_base import CAP
from more_signs import EM_SPACE, EN_SPACE, HAIR_SPACE, PESO_AIR, THIN_SPACE

SIGNS = "†‡¦¤℠℗‐‑\u00ad‒―"
FIGURE_CURRENCIES = "ƒ₺₪₿₫₴₸₼₾\u20c1"
# Wider than a figure by their form: a capital and the bars that run out of it.
WIDE_CURRENCIES = "₽₱₩₦"
# Code points that are one drawing: each set as its model.
SAME_AS = {"‐": "-", "‑": "-", "\u00ad": "-", "―": "—", "\u202f": "\u2009"}
LEAST_AIR = 25          # between two bars or uprights, font units
ROUNDING = 1.5          # two outlines of one drawing, after the TrueType conversion
# Lines that cross only the two bars of a sign, this far inside its left edge.
BARRED = "₽₱₩₦₴₺₸"
BAR_INSET = 10
PESO_EVEN = 3           # how far the gaps inside ₱ may differ: a zone snaps an edge
# A line across each sign where only its letter is: the letter, and the height
# against the capitals'.
LETTERS = {"₽": ("P", 0.8), "₱": ("P", 0.2), "₿": ("B", 0.75), "₦": ("N", 0.15),
           "₩": ("W", 0.15), "₸": ("T", 0.2), "₫": ("đ", 0.3)}


def run(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        font, glyphset = built.font, built.glyphset
        cmap, hmtx = font.getBestCmap(), font["hmtx"]

        spaces = {"\u2002": EN_SPACE, "\u2003": EM_SPACE, "\u2009": THIN_SPACE,
                  "\u200a": HAIR_SPACE, "\u202f": THIN_SPACE}
        wanted = SIGNS + FIGURE_CURRENCIES + WIDE_CURRENCIES + "\u2007" + "".join(spaces)
        missing = [f"U+{ord(c):04X}" for c in wanted if ord(c) not in cmap]
        check(f"{style} has the text signs, spaces and currencies", not missing, ", ".join(missing))
        if missing:
            continue

        def advance(ch: str) -> int:
            return hmtx[name_of(font, ch)][0]

        figure = advance("0")
        spaces["\u2007"] = figure
        off = [f"U+{ord(c):04X} {advance(c)} not {want}" for c, want in spaces.items()
               if advance(c) != want or font["glyf"][name_of(font, c)].numberOfContours != 0]
        check(f"{style} spaces are empty and take their widths", not off, ", ".join(off))
        check(f"{style} the thin space is within the word space", THIN_SPACE < advance(" "),
              f"{THIN_SPACE} of {advance(' ')}")

        def box(ch: str) -> tuple[float, float, float, float]:
            return bounds(glyphset, name_of(font, ch))

        def shape(ch: str) -> tuple[int, object]:
            glyph = name_of(font, ch)
            return advance(ch), bounds(glyphset, glyph)

        off = [f"U+{ord(c):04X}" for c, model in SAME_AS.items() if shape(c) != shape(model)]
        check(f"{style} hyphens, bars and narrow spaces match their models", not off, ", ".join(off))

        off = [f"{c} {advance(c)}" for c in "‒" + FIGURE_CURRENCIES if advance(c) != figure]
        off += [f"{c} {advance(c)} is not wide" for c in WIDE_CURRENCIES if advance(c) <= figure]
        check(f"{style} currencies and the figure dash keep the figures' advance, but for "
              f"{WIDE_CURRENCIES}", not off, ", ".join(off) or f"{figure}")

        def apart(ch: str, at: float, axis: str, count: int) -> str | None:
            ink = runs(glyphset, name_of(font, ch), at, axis)
            air = min((b[0] - a[1] for a, b in zip(ink, ink[1:])), default=0)
            return None if len(ink) >= count and air >= LEAST_AIR else f"{ch} {len(ink)} {air:.0f}"

        crossings = [apart(c, box(c)[0] + BAR_INSET, "x", 2) for c in BARRED]
        crossings += [apart("¦", (box("¦")[0] + box("¦")[2]) / 2, "x", 2),
                      apart("₿", CAP + 50, "y", 2), apart("₾", CAP * 0.5, "y", 4), apart("₪", CAP / 2, "y", 4),
                      apart("\u20c1", CAP * 0.78, "y", 2),
                      apart("\u20c1", box("\u20c1")[0] + BAR_INSET, "x", 2),
                      apart("\u20c1", box("\u20c1")[2] - BAR_INSET, "x", 3)]
        off = [c for c in crossings if c]
        check(f"{style} bars and uprights stay {LEAST_AIR} apart", not off, ", ".join(off))

        def ink(ch: str, at: float, axis: str = "y") -> list[tuple[float, float]]:
            return runs(glyphset, name_of(font, ch), at, axis)

        counter = ink("₱", (box("₱")[0] + box("₱")[2]) / 2, "x")
        gaps = [b[0] - a[1] for a, b in zip(counter, counter[1:])]
        check(f"{style} the bars of ₱ share its counter evenly",
              len(gaps) == 3 and min(gaps) >= PESO_AIR - ROUNDING
              and max(gaps) - min(gaps) <= PESO_EVEN, ", ".join(f"{g:.0f}" for g in gaps))

        check(f"{style} the stem of ₼ rises above its dome and stops above the baseline",
              len(ink("₼", CAP - 20)) == 1 and len(ink("₼", CAP * 0.1)) == 2)

        x0, _, x1, _ = box("₾")
        low, high = ink("₾", CAP * 0.25), ink("₾", CAP * 0.6)
        check(f"{style} ₾ is open on the right only",
              len(low) == 1 and low[0][1] < (x0 + x1) / 2 and high[-1][1] > x1 - (x1 - x0) / 8
              and high[0][0] < x0 + (x1 - x0) / 8)

        x0, _, x1, _ = box("\u20c1")
        pieces = len(outer_contours(glyphset, name_of(font, "\u20c1")))
        ends = [len(ink("\u20c1", x, "x")) for x in (x0 + BAR_INSET, x1 - BAR_INSET)]
        check(f"{style} the riyal is two pieces, with 2 bars at the left and 3 at the right",
              pieces == 2 and ends == [2, 3], f"{pieces} pieces, {ends}")

        def across(ch: str, y: float) -> list[float]:
            spans = ink(ch, y)
            return [edge - spans[0][0] for span in spans for edge in span]

        off = []
        for sign, (letter, height) in LETTERS.items():
            have, want = across(sign, CAP * height), across(letter, CAP * height)
            if len(have) != len(want) or any(abs(a - b) > ROUNDING for a, b in zip(have, want)):
                off.append(f"{sign} is not {letter}")
        check(f"{style} letters inside signs are the family's own", not off, ", ".join(off))
