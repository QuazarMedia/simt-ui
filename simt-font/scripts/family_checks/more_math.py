"""The mathematical signs and primes of the pair: what `check_design.py` cannot
say for every family.

Read from the built fonts: every sign is there, the comparisons tabulate with
`+` and `<` and keep air over their bar, the primes cannot be taken for a
quote, and the signs built from a letter stay with it.
"""
from __future__ import annotations

import math

from check_design import Check, FontSet, bounds, gap_between, name_of, outer_contours, polylines, runs
from latin_base import CAP
from latin_signs import MATH
from measure_shapes import boxed, filled_cells, overlap

SIGNS = "±≤≥≠≈≡¬∞√∑∏∂∫∅∆ΔΩΩµμπ‰‱′″‴"
TWINS = ("Δ∆", "ΩΩ", "µμ")
TABULATE = "±≤≥≠≈≡¬"
OVER_A_BAR = "±≤≥"
LEAST_AIR = 36
AXIS_TOLERANCE = 2
ARM_TOLERANCE = 8        # the blunted point of a flatter arm reaches a little less far
LEAST_SLANT = 15         # degrees a prime leans from the upright
MOST_SHARED = 0.6        # of the area a prime and a quote cover, each scaled to one box
END_DEPTH = 10           # how far inside a prime's foot and head it is measured


def run(font_set: FontSet, check: Check) -> None:
    design = font_set.family.design
    for style, built in font_set.weights.items():
        font, glyphset = built.font, built.glyphset
        cmap, hmtx = font.getBestCmap(), font["hmtx"]
        missing = [ch for ch in SIGNS if ord(ch) not in cmap]
        check(f"{style} mathematics and primes are mapped", not missing, " ".join(missing))
        if missing:
            continue

        def box(ch: str) -> tuple[float, float, float, float]:
            return bounds(glyphset, name_of(font, ch))

        def advance(ch: str) -> int:
            return hmtx[name_of(font, ch)][0]

        def pieces(ch: str) -> list[list[tuple[float, float]]]:
            return outer_contours(glyphset, name_of(font, ch))

        def cells(ch: str) -> set:
            return filled_cells(boxed(polylines(glyphset, name_of(font, ch))))

        split = [pair for pair in TWINS if name_of(font, pair[0]) != name_of(font, pair[1])]
        check(f"{style} twin code points share a glyph", not split, " ".join(split))

        off = [f"{ch} {advance(ch)}" for ch in TABULATE + "<" if advance(ch) != advance("+")]
        check(f"{style} comparisons take the operators' advance", not off, ", ".join(off))

        air = {ch: gap_between(*pieces(ch)[:2]) for ch in OVER_A_BAR}
        check(f"{style} at least {LEAST_AIR} units of air over the lower bar",
              min(air.values()) >= LEAST_AIR, ", ".join(f"{c} {v:.0f}" for c, v in air.items()))

        middles = {ch: (box(ch)[1] + box(ch)[3]) / 2 for ch in OVER_A_BAR}
        check(f"{style} {OVER_A_BAR} are centred on the math axis",
              all(abs(v - MATH) <= AXIS_TOLERANCE for v in middles.values()),
              ", ".join(f"{c} {v:.0f}" for c, v in middles.items()))

        arms = [f"{sign} {box(sign)[0]:.0f}-{box(sign)[2]:.0f}" for sign, plain in ("≤<", "≥>")
                if any(abs(box(sign)[i] - box(plain)[i]) > ARM_TOLERANCE for i in (0, 2))]
        check(f"{style} ≤ ≥ keep the arms of < >", not arms, ", ".join(arms))

        x0, y0, x1, y1 = box("′")

        def across(y: float) -> tuple[float, float]:
            (left, right), = runs(glyphset, name_of(font, "′"), y)
            return (left + right) / 2, right - left

        rise = x1 - x0
        low = y0 + END_DEPTH
        high = y1 - rise * math.tan(math.radians(design.cut)) - END_DEPTH
        (low_x, low_w), (high_x, high_w) = across(low), across(high)
        slant = math.degrees(math.atan2(high_x - low_x, high - low))
        check(f"{style} the prime leans at least {LEAST_SLANT} degrees and thins to its foot",
              slant >= LEAST_SLANT and low_w < high_w,
              f"{slant:.0f} degrees, foot {low_w:.0f}, head {high_w:.0f}")
        check(f"{style} the prime stands at the capital height", abs(y1 - CAP) <= 1, f"{y1:.0f}")
        shared = {quote: overlap(cells("′"), cells(quote)) for quote in "'’"}
        check(f"{style} the prime shares at most {MOST_SHARED} with a quote",
              max(shared.values()) <= MOST_SHARED,
              ", ".join(f"{c} {v:.3f}" for c, v in shared.items()))

        for count, ch in ((2, "″"), (3, "‴")):
            lefts = sorted(min(x for x, _ in piece) for piece in pieces(ch))
            steps = {round(b - a) for a, b in zip(lefts, lefts[1:])}
            widths = {round(max(x for x, _ in p) - min(x for x, _ in p)) for p in pieces(ch)}
            check(f"{style} {ch} is the prime repeated on one step",
                  len(lefts) == count and max(steps) - min(steps) <= 1
                  and all(abs(w - rise) <= 1 for w in widths),
                  f"{len(lefts)} strokes, steps {sorted(steps)}, widths {sorted(widths)}")

        rings = {ch: len(polylines(glyphset, name_of(font, ch))) for ch in "%‰‱"}
        check(f"{style} each per mille sign adds one ring to the one before",
              rings["‰"] == rings["%"] + 2 and rings["‱"] == rings["‰"] + 2, str(rings))

        mu, u = box("µ"), box("u")
        check(f"{style} µ is u with a descender on the left",
              advance("µ") == advance("u") and abs(mu[0] - u[0]) <= 1 and abs(mu[2] - u[2]) <= 1
              and abs(mu[1] - design.descender) <= 1, f"µ {mu}, u {u}")
        check(f"{style} Δ takes A's advance", advance("Δ") == advance("A"),
              f"Δ {advance('Δ')}, A {advance('A')}")
