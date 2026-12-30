"""Simt Text, Arabic: what only this family draws, read from the built fonts.

- the initial heh is not the zero, and not the two-eyed heh of Urdu;
- lam-alef is one outline whose two strokes turn into each other at the foot,
  with no corner there, as two strokes that only touch would leave;
- the two or three dots of a letter stand apart.
"""
from __future__ import annotations

import math

from check_design import Check, FontSet, Point, bounds, gap_between, outer_contours, runs
from measure_shapes import pair_score

# The most an initial heh may share with the zero, by the weight class.
HEH_ZERO = {400: 0.40}
HEH_ZERO_HEAVY = 0.50
HEH_TWO_EYED = 0.70         # the most it may share with any form of the two-eyed heh
TWO_EYED = ("uni06BE", "uni06BE.init", "uni06BE.medi", "uni06BE.fina")

LAM_ALEFS = tuple(f"uni0644_uni06{code}{form}" for code in ("27", "22", "23", "25", "71")
                  for form in ("", ".fina"))
FOOT = 0.4                  # of the ligature's height: where the two strokes meet
SHARPEST_TURN = 30          # degrees the outline may turn at one point of the foot
SHORTEST_EDGE = 3.0         # units: shorter edges only carry the rounding to whole units

DOT_GAP = 54                # units between any two dots of a letter: 0.75 px at 14 px
DOT_ROUNDING = 5            # units a dot's height may stray, its corners rounded to whole units
# Letters with a pair of dots, alone or under a third, and how many dots they have.
DOTTED = {
    **{f"uni{code}{form}": count for code, count in
       (("062A", 2), ("062B", 3), ("067E", 3), ("0634", 3), ("0642", 2))
       for form in ("", ".init", ".medi", ".fina")},
    **{f"uni0686{form}": 3 for form in ("", ".init", ".medi", ".fina")},
    **{f"uni064A{form}": 2 for form in ("", ".init", ".medi", ".fina")},
    "uni0629": 2, "uni0698": 3,
}


def sharpest_turn(contour: list[Point], inside: tuple[float, float]) -> float:
    """The sharpest turn, in degrees, the outline makes at any point left of
    and below `inside`."""
    points = [contour[0]]
    for p in contour[1:]:
        if math.dist(p, points[-1]) >= SHORTEST_EDGE:
            points.append(p)
    if math.dist(points[-1], points[0]) < SHORTEST_EDGE:
        points.pop()
    worst = 0.0
    for before, at, after in zip(points[-1:] + points, points, points[1:] + points[:1]):
        if at[0] < inside[0] and at[1] < inside[1]:
            turn = (math.atan2(after[1] - at[1], after[0] - at[0])
                    - math.atan2(at[1] - before[1], at[0] - before[0]))
            worst = max(worst, abs(math.degrees(math.remainder(turn, math.tau))))
    return worst


def is_dot(piece: list[Point], cut: float) -> bool:
    """Whether a piece of ink is a nuqta: four corners, upright sides as long
    as it is wide, top and bottom sloped at the bearing."""
    corners = {(round(x), round(y)) for x, y in piece}
    if len(corners) != 4:
        return False
    xs, ys = [x for x, _ in corners], [y for _, y in corners]
    width = max(xs) - min(xs)
    return abs(max(ys) - min(ys) - width * (1 + math.tan(math.radians(cut)))) <= DOT_ROUNDING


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


def check_lam_alef(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        split, cornered, worst = [], [], 0.0
        for name in LAM_ALEFS:
            glyphset = built.glyphset
            _, y0, _, y1 = bounds(glyphset, "uni0644_uni0627")
            strokes = runs(glyphset, name, y0 + (y1 - y0) * 0.6)
            ink = outer_contours(glyphset, name)[0]
            alef, lam = strokes[0], strokes[-1]
            if len(strokes) != 2 or not (min(x for x, _ in ink) < alef[1]
                                         and max(x for x, _ in ink) >= lam[1]):
                split.append(name)
                continue
            turn = sharpest_turn(ink, (lam[0] - 5, y0 + (y1 - y0) * FOOT))
            worst = max(worst, turn)
            if turn > SHARPEST_TURN:
                cornered.append(f"{name} {turn:.0f}")
        check(f"{style} lam-alef is one outline", not split, ", ".join(split))
        check(f"{style} lam-alef turns at its foot with no corner over {SHARPEST_TURN} degrees",
              not cornered, ", ".join(cornered) or f"{worst:.0f} at most")


def check_dots(font_set: FontSet, check: Check) -> None:
    cut = font_set.family.design.cut
    for style, built in font_set.weights.items():
        lost, close, least = [], [], math.inf
        for name, count in DOTTED.items():
            dots = [c for c in outer_contours(built.glyphset, name) if is_dot(c, cut)]
            if len(dots) != count:
                lost.append(f"{name} {len(dots)}/{count}")
                continue
            gap = min(gap_between(a, b) for i, a in enumerate(dots) for b in dots[i + 1:])
            least = min(least, gap)
            if gap < DOT_GAP:
                close.append(f"{name} {gap:.0f}")
        check(f"{style} two and three dots are each drawn apart", not lost, ", ".join(lost))
        check(f"{style} dots stand at least {DOT_GAP} apart", not close,
              ", ".join(close) or f"{least:.0f} at least")


def run(font_set: FontSet, check: Check) -> None:
    check_heh(font_set, check)
    check_lam_alef(font_set, check)
    check_dots(font_set, check)
