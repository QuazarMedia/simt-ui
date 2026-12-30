"""The lengths of the Arabic of Simt Display and Simt Text, read from the built
fonts, all against the height of the alef: the teeth, the heads and points, the
bowls, the letters alone and the white after dal. Both families' checks call it."""
from __future__ import annotations

from collections.abc import Callable

from check_design import Check, FontSet, bounds, forms_of, outer_contours

ALEF = "uni0627"
TEETH = ("uni0628", "uni062A", "uni062B", "uni0646", "uni064A")    # beh, teh, theh, noon, yeh
TOOTH_MOST = 0.56
THREE_DOTS = ("uni062B.init", "uni062B.medi")
# Hah, dal, ain, feh, waw, meem and sad.
HEADS = ("uni062D", "uni062F", "uni0639", "uni0641", "uni0648", "uni0645", "uni0635")
HEAD_MOST = 0.72
# How deep the bowls go alone and at the end: noon, lam, seen, sad and qaf; then hah and ain.
BOWLS = ((("uni0646", "uni0644", "uni0633", "uni0635", "uni0642"), 0.30),
         (("uni062D", "uni0639"), 0.38))
# The most a letter alone runs across: what the widest weight of Simt Display
# and Simt Text measures, rounded up to the next 0.05.
WIDEST = {
    "uni062F": 0.70,            # dal
    "uni0646": 0.95,            # noon
    "uni064A": 1.00,            # yeh
    "uni062D": 0.85,            # hah
    "uni0639": 0.85,            # ain
    "uni0644": 0.90,            # lam
    "uni0641": 1.50,            # feh
    "uni0642": 1.30,            # qaf
    "uni0628": 1.30,            # beh
    "uni0644_uni0627": 0.80,    # lam-alef
}
DALS = ("uni062F", "uni062F.fina", "uni0630", "uni0630.fina")      # dal and thal
ROUNDING = 1        # units a white may fall short by, from rounding to whole units
# Limits that differ by weight: up to Medium, then SemiBold and Bold, whose
# heavier pen grows the dots and closes the white beside an upright. Bold system
# fonts reach 1.12 with three dots and leave 0.12 after dal.
HEAVY_FROM = 600
THREE_DOTS_MOST = (1.10, 1.15)
AFTER_DAL_LEAST = (0.14, 0.12)


def check_lengths(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        glyphset, hmtx = built.glyphset, built.font["hmtx"]
        heavy = font_set.family.weights[style]["wght"] >= HEAVY_FROM
        alef = bounds(glyphset, ALEF)[3]

        def body(name: str) -> tuple[float, float, float, float]:
            """The bounds of a letter's largest piece of ink: without its dots."""
            points = outer_contours(glyphset, name)[0]
            xs, ys = [x for x, _ in points], [y for _, y in points]
            return min(xs), min(ys), max(xs), max(ys)

        def width(name: str) -> float:
            # lam-alef is all one letter: its whole width counts
            box = bounds(glyphset, name) if "_" in name else body(name)
            return box[2] - box[0]

        def most(label: str, limits: dict[str, float], length: Callable[[str], float]) -> None:
            shares = {name: length(name) / alef for name in limits}
            over = [f"{name} {share:.3f} over {limits[name]:.2f}"
                    for name, share in shares.items() if share > limits[name]]
            nearest = max(shares, key=lambda name: shares[name] / limits[name])
            check(f"{style} {label}", not over,
                  ", ".join(over) or f"{nearest} {shares[nearest]:.3f} of {limits[nearest]:.2f}")

        teeth = dict.fromkeys((f"{n}.{form}" for n in TEETH for form in ("init", "medi")), TOOTH_MOST)
        most("joined teeth stand low", teeth, lambda name: body(name)[3])
        most("joined teeth with three dots stand low",
             dict.fromkeys(THREE_DOTS, THREE_DOTS_MOST[heavy]),
             lambda name: bounds(glyphset, name)[3])
        most("heads and points stand low", dict.fromkeys(forms_of(glyphset, HEADS), HEAD_MOST),
             lambda name: body(name)[3])
        most("bowls hang no deeper than their limits",
             {name: limit for names, limit in BOWLS
              for n in names for name in (n, n + ".fina")},
             lambda name: -body(name)[1])
        most("letters alone run no wider than their limits", WIDEST, width)

        def white(first: str, second: str) -> float:
            """Between two letters that do not join, the first standing on the right."""
            return bounds(glyphset, first)[0] + hmtx[second][0] - bounds(glyphset, second)[2]

        between = white(ALEF, ALEF)
        least = max(AFTER_DAL_LEAST[heavy] * alef, between - ROUNDING)
        short = [f"{name} {white(name, ALEF):.0f} under {least:.0f}"
                 for name in DALS if white(name, ALEF) < least]
        check(f"{style} dal and thal stand clear of a following alef", not short,
              ", ".join(short) or f"{min(white(n, ALEF) for n in DALS) / alef:.3f} of alef at least")
