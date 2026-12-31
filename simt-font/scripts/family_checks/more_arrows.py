"""The arrows: what `check_design.py` cannot say for every family.

Read from the built fonts: level arrows sit on the math axis and upright ones
between the baseline and the capital height, but ↕ passes both alike, each
kind shares one advance, opposite arrows mirror each other, the shafts of a
double arrow stay apart, two heads leave their shaft free between them, the
sides of a head curve inward, and the shafts are weighed against the minus and
the stem.
"""
from __future__ import annotations

from check_design import Check, FontSet, bounds, name_of, polylines, runs, to_segment
from fontTools.ttLib.ttGlyphSet import _TTGlyphSet as GlyphSet
from latin_base import CAP
from latin_signs import FOOT, MATH

LEVEL = "←→↔⇐⇒⇔"
UPRIGHT = "↑↓⇑⇓↵"
SHARED_ADVANCE = ("←→↔⇐⇒↩↪↵", "↑↓↕", "⇑⇓", "↖↗↘↙")
# The least shaft, one or two, left between the inner ends of two heads.
LEAST_FREE, LEAST_FREE_DOUBLE = 60, 90
STEP = 2                    # units between the lines that look for a free shaft
# An arrow and its partner, and whether the mirror runs left to right.
MIRRORS = (("←", "→", True), ("⇐", "⇒", True), ("↩", "↪", True), ("↖", "↗", True),
           ("↙", "↘", True), ("↑", "↓", False), ("⇑", "⇓", False), ("↗", "↘", False))
LEVEL_DOUBLES, UPRIGHT_DOUBLES = "⇐⇒⇔", "⇑⇓"
LEAST_AIR = 40
AXIS_TOLERANCE = 2
MIRROR_TOLERANCE = 4        # units: each outline is rounded and snapped to the zones by itself
# How far a shaft may measure from the nib it is drawn with.
NIB_TOLERANCE = 3
# The most of its reach a head's side may stand off the axis halfway from the
# tip to the arm's end: a straight arm stands at about half.
MOST_FLARE = 0.4


def _off_mirror(glyphset: GlyphSet, one: str, other: str, advance: int, sideways: bool) -> float:
    """How far the mirrored outline of `one` strays from the outline of `other`."""
    _, y0, _, y1 = bounds(glyphset, one)
    _, z0, _, z1 = bounds(glyphset, other)
    edges = [edge for c in polylines(glyphset, other) for edge in zip(c, c[1:])]
    worst = 0.0
    for contour in polylines(glyphset, one):
        for x, y in contour:
            point = (advance - x, y) if sideways else (x, (y0 + y1 + z0 + z1) / 2 - y)
            worst = max(worst, min(to_segment(point, a, b) for a, b in edges))
    return worst


def _shaft(glyphset: GlyphSet, name: str, at: float, axis: str) -> float:
    """The width of the first ink a line meets, where only a shaft is."""
    ink = runs(glyphset, name, at, axis)
    return ink[0][1] - ink[0][0] if ink else 0


def _air(glyphset: GlyphSet, name: str, at: float, axis: str, middle: float) -> float:
    """The empty run round `middle` on a line across a double arrow's shafts."""
    ink = runs(glyphset, name, at, axis)
    return next((b[0] - a[1] for a, b in zip(ink, ink[1:]) if a[1] <= middle <= b[0]), 0)


def _free(glyphset: GlyphSet, name: str, axis: str, shafts: int, pen: float) -> int:
    """The longest stretch of an arrow where lines across it meet nothing but
    its `shafts`, each `pen` wide."""
    x0, y0, x1, y1 = bounds(glyphset, name)
    start, end = (x0, x1) if axis == "x" else (y0, y1)
    longest = length = 0
    for at in range(round(start), round(end), STEP):
        ink = runs(glyphset, name, at, axis)
        bare = len(ink) == shafts and all(b - a <= pen + NIB_TOLERANCE for a, b in ink)
        length = length + STEP if bare else 0
        longest = max(longest, length)
    return longest


def _flare(glyphset: GlyphSet, name: str, axis: str) -> float:
    """How far off the axis the side of a head stands halfway from the tip to
    its widest point, as a share of how far it stands there; the arrow points
    up `axis`."""
    along = 0 if axis == "x" else 1
    points = [p for contour in polylines(glyphset, name) for p in contour]
    across = [p[1 - along] for p in points]
    middle = (min(across) + max(across)) / 2
    widest = max(points, key=lambda p: p[1 - along])
    tip = max(p[along] for p in points)
    side = runs(glyphset, name, (tip + widest[along]) / 2, axis)[-1][1]
    return (side - middle) / (widest[1 - along] - middle)


def run(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        font, glyphset = built.font, built.glyphset
        names = {c: name_of(font, c) for c in "".join(SHARED_ADVANCE) + "⇔"}
        advance = {c: font["hmtx"][name][0] for c, name in names.items()}
        box = {c: bounds(glyphset, name) for c, name in names.items()}

        off = [f"{c} {(box[c][1] + box[c][3]) / 2:.0f}" for c in LEVEL
               if abs((box[c][1] + box[c][3]) / 2 - MATH) > AXIS_TOLERANCE]
        check(f"{style} level arrows are centred on the math axis", not off, ", ".join(off))
        off = [f"{c} {box[c][1]:.0f}..{box[c][3]:.0f}" for c in UPRIGHT
               if abs(box[c][1]) > AXIS_TOLERANCE or abs(box[c][3] - CAP) > AXIS_TOLERANCE]
        check(f"{style} upright arrows stand between the baseline and the capital height",
              not off, ", ".join(off))
        _, low, _, high = box["↕"]
        check(f"{style} ↕ passes the baseline and the capital height alike",
              abs(high - CAP + low) <= AXIS_TOLERANCE and CAP < high <= font_set.family.design.ascender
              and low >= FOOT, f"{low:.0f}..{high:.0f}")
        off = [f"{kind}: {sorted({advance[c] for c in kind})}" for kind in SHARED_ADVANCE
               if len({advance[c] for c in kind}) != 1]
        check(f"{style} arrows of a kind share one advance", not off, ", ".join(off))

        off = []
        for one, other, sideways in MIRRORS:
            stray = _off_mirror(glyphset, names[one], names[other], advance[one], sideways)
            if stray > MIRROR_TOLERANCE:
                off.append(f"{one}{other} {stray:.1f}")
        check(f"{style} opposite arrows mirror each other", not off, ", ".join(off))

        shut = []
        for c in LEVEL_DOUBLES:
            air = _air(glyphset, names[c], advance[c] / 2, "x", MATH)
            if air < LEAST_AIR:
                shut.append(f"{c} {air:.0f}")
        for c, tail in zip(UPRIGHT_DOUBLES, (CAP / 5, CAP * 4 / 5)):
            air = _air(glyphset, names[c], tail, "y", advance[c] / 2)
            if air < LEAST_AIR:
                shut.append(f"{c} {air:.0f}")
        check(f"{style} double arrows keep {LEAST_AIR} units of air between their shafts",
              not shut, ", ".join(shut))

        flare = {c: _flare(glyphset, names[c], axis) for c, axis in (("→", "x"), ("↑", "y"))}
        check(f"{style} the sides of an arrowhead curve inward",
              all(share <= MOST_FLARE for share in flare.values()),
              ", ".join(f"{c} {share:.2f}" for c, share in flare.items()))

        weight = font_set.family.weights[style]
        minus = weight["H"]
        level = _shaft(glyphset, names["→"], advance["→"] / 4, "x")
        check(f"{style} a level shaft weighs as the minus does", abs(level - minus) <= NIB_TOLERANCE,
              f"{level:.0f}, minus {minus}")
        upright, halfway = _shaft(glyphset, names["↑"], CAP / 4, "y"), (minus + weight["W"]) / 2
        for c, axis, shafts, pen, least in (("↕", "y", 1, halfway, LEAST_FREE),
                                            ("⇔", "x", 2, minus, LEAST_FREE_DOUBLE)):
            free = _free(glyphset, names[c], axis, shafts, pen)
            check(f"{style} {c} leaves {least} units of free shaft between its heads",
                  free >= least, f"{free}")
        check(f"{style} an upright shaft stands halfway from the minus to the stem",
              abs(upright - halfway) <= NIB_TOLERANCE, f"{upright:.0f}, halfway {halfway:.0f}")
