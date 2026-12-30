"""The initial heh of Simt Display and Simt Text, read from the built fonts: it
is not the zero, and not the two-eyed heh of Urdu. Both families' checks call it."""
from __future__ import annotations

from check_design import Check, FontSet
from measure_shapes import pair_score

# The most an initial heh may share with the zero, by the weight class.
HEH_ZERO = {400: 0.40}
HEH_ZERO_HEAVY = 0.50
HEH_TWO_EYED = 0.70         # the most it may share with any form of the two-eyed heh
TWO_EYED = ("uni06BE", "uni06BE.init", "uni06BE.medi", "uni06BE.fina")


def check_heh(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        limit = HEH_ZERO.get(font_set.family.weights[style]["wght"], HEH_ZERO_HEAVY)
        score = pair_score(built.font, "uni0647.init:zero")
        check(f"{style} the initial heh shares at most {limit:.2f} with the zero", score <= limit,
              f"{score:.3f}")
        scores = {name: pair_score(built.font, f"uni0647.init:{name}") for name in TWO_EYED}
        closest = max(scores, key=lambda name: scores[name])
        check(f"{style} the initial heh stays apart from the two-eyed heh",
              scores[closest] <= HEH_TWO_EYED, f"{closest} {scores[closest]:.3f}")
