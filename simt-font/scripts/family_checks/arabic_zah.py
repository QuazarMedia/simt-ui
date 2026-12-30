"""Zah of Simt Display and Simt Text, read from the built fonts: its stem stands
clear over its dot, so the two are not read as the pair of dots of teh marbuta,
and tah's stem stands as high. Both families' checks call it."""
from __future__ import annotations

from check_design import Check, FontSet, forms_of, gap_between, outer_contours

TAH, ZAH = "uni0637", "uni0638"
RISE = 60           # units the stem of zah ends above its dot, at least
CLEAR = 40          # units between the dot and the loop or the stem, at least
LEVEL = 2           # units the two stems may differ by, from rounding


def check_zah(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        glyphset = built.glyphset
        forms = forms_of(glyphset, (ZAH,))
        wrong, rises, gaps, uneven = [], [], [], []
        for name in forms:
            pieces = outer_contours(glyphset, name)
            if len(pieces) != 2:
                wrong.append(f"{name} is in {len(pieces)} pieces, not a letter and its dot")
                continue
            letter, dot = pieces
            stem = max(y for _, y in letter)
            rises.append((stem - max(y for _, y in dot), name))
            gaps.append((gap_between(letter, dot), name))
            tah = name.replace(ZAH, TAH)
            other = max(y for piece in outer_contours(glyphset, tah) for _, y in piece)
            if abs(other - stem) > LEVEL:
                uneven.append(f"{tah} {other:.0f} against {stem:.0f}")
        if len(forms) != 4:
            wrong.append("zah lacks a form")
        for label, limit, found in ((f"zah's stem ends at least {RISE} above its dot", RISE, rises),
                                    (f"zah's dot keeps {CLEAR} off its letter", CLEAR, gaps)):
            short = wrong + [f"{name} {value:.0f}" for value, name in found if value < limit]
            check(f"{style} {label}", not short,
                  ", ".join(short) or f"{min(found)[0]:.0f} at least")
        check(f"{style} tah's stem stands as high as zah's", not uneven, ", ".join(uneven))
