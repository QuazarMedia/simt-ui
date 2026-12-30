"""Simt Display, Arabic: meem alone opens, at the upper left, every other loop
stays closed, waw's side never swells past its head, and the initial heh is
neither the zero nor the two-eyed heh, and the letters keep their lengths.
All of it is read from the built outlines."""
from __future__ import annotations

import math

from fontTools.pens.recordingPen import RecordingPen

from check_design import (BuiltWeight, Check, FontSet, Point, bounds, forms_of, outer_contours,
                          polylines, runs)
from family_checks.arabic_heh import check_heh
from family_checks.arabic_lengths import check_lengths
from family_checks.arabic_zah import check_zah

MEEM = "uni0645"
OPENING = 28            # least clear width between the two cut ends, font units
CUT_TOLERANCE = 1.5     # degrees a face may lie off the bearing, from rounding to units
SWELL = 2               # units waw's side may pass its head's right side, from rounding
WAWS = ("uni0648", "uni0648.fina", "uni0624", "uni0624.fina")
# The letters built on a round or a flat loop, and the counters each form keeps.
# The joined heh goal is a hook and has no loop, so only its two other forms are here.
CLOSED = {
    **{f"uni{u}{form}": 1 for u in ("0648", "0624") for form in ("", ".fina")},
    **{f"uni{u}{form}": 1
       for u in ("0641", "06A1", "0642", "066F", "0635", "0636", "0637", "0638")
       for form in ("", ".init", ".medi", ".fina")},
    "uni0647": 1, "uni0647.init": 1, "uni0647.medi": 2, "uni0647.fina": 1,
    "uni0629": 1, "uni0629.fina": 1, "uni06C1": 1, "uni06C1.fina": 1,
    **{f"uni06BE{form}": 2 for form in ("", ".init", ".medi", ".fina")},
}


def counters(built: BuiltWeight, name: str) -> int:
    return len(polylines(built.glyphset, name)) - len(outer_contours(built.glyphset, name))


def straight_edges(built: BuiltWeight, name: str) -> list[tuple[Point, Point]]:
    """The straight segments of a glyph's outline."""
    pen = RecordingPen()
    built.glyphset[name].draw(pen)
    edges, first, last = [], (0.0, 0.0), (0.0, 0.0)
    for op, args in pen.value:
        if op == "moveTo":
            first = args[0]
        elif op == "lineTo":
            edges.append((last, args[0]))
        elif op == "closePath" and last != first:
            edges.append((last, first))
        last = args[-1] if args else last
    return edges


def opening(built: BuiltWeight, name: str, cut: float, face: float) -> tuple[float, Point] | None:
    """The break in a letter's ring: the clear width between its two faces and
    the point midway across it. The faces are the straight edges on the mirrored
    bearing, at least `face` long, in the upper half of the letter. None unless
    there are exactly two with no ink between them."""
    half = bounds(built.glyphset, name)[3] / 2
    middles = []
    for p, q in straight_edges(built, name):
        angle = math.degrees(math.atan2(q[1] - p[1], q[0] - p[0])) % 180
        middle = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        on_bearing = abs(angle - (180 - cut)) <= CUT_TOLERANCE
        if on_bearing and math.dist(p, q) >= face and middle[1] > half:
            middles.append(middle)
    if len(middles) != 2:
        return None
    (x0, y0), (x1, y1) = middles
    across = (math.sin(math.radians(cut)), math.cos(math.radians(cut)))
    width = abs((x1 - x0) * across[0] + (y1 - y0) * across[1])
    x, y = (x0 + x1) / 2, (y0 + y1) / 2
    if any(a <= x <= b for a, b in runs(built.glyphset, name, y)):
        return None
    return width, (x, y)


def upper_left(built: BuiltWeight, name: str, point: Point) -> bool:
    """Whether a point lies left of the ring's crest and above its middle."""
    crest_x, top = max((p for c in polylines(built.glyphset, name) for p in c), key=lambda p: p[1])
    return point[0] < crest_x and point[1] > top / 2


def swell(built: BuiltWeight, name: str, join: float) -> float:
    """How far the ink under the middle of waw's head stands right of the head
    itself. The middle is the counter's; `join` is the height the measure starts
    above in a final form, whose join runs out to the right."""
    ink = outer_contours(built.glyphset, name)
    hole = next(c for c in polylines(built.glyphset, name) if c not in ink)
    middle = (min(y for _, y in hole) + max(y for _, y in hole)) / 2
    head = max(x for x, y in ink[0] if y >= middle)
    low = join if name.endswith(".fina") else bounds(built.glyphset, name)[1]
    under = (runs(built.glyphset, name, y + 0.5) for y in range(math.ceil(low), int(middle)))
    return max(row[-1][1] for row in under if row) - head


def check_weight(built: BuiltWeight, style: str, font_set: FontSet, check: Check) -> None:
    family = font_set.family
    face = family.weights[style]["W"] * family.design.arabic_vertical / 2
    wrong, widths = [], []
    for name in forms_of(built.glyphset, (MEEM,)):
        found = opening(built, name, family.design.cut, face)
        if found is None or counters(built, name):
            wrong.append(f"{name} is not broken once between two faces on the bearing")
            continue
        width, point = found
        widths.append(width)
        if width < OPENING:
            wrong.append(f"{name} {width:.0f} wide")
        if not upper_left(built, name, point):
            wrong.append(f"{name} opens at ({point[0]:.0f}, {point[1]:.0f}), not the upper left")
    if len(forms_of(built.glyphset, (MEEM,))) != 4:
        wrong.append("meem lacks a form")
    check(f"{style} meem opens in four forms at the upper left by {OPENING} or more", not wrong,
          ", ".join(wrong) or f"{min(widths):.0f} to {max(widths):.0f} clear")
    shut = [f"{name} has {counters(built, name)} of {want}" for name, want in CLOSED.items()
            if counters(built, name) != want]
    check(f"{style} every other loop is closed", not shut, ", ".join(shut))
    design = family.design
    join = family.weights[style]["W"] * design.arabic_vertical * design.arabic_horizontal
    swells = {name: swell(built, name, join + 1) for name in WAWS}
    out = [f"{name} by {by:.0f}" for name, by in swells.items() if by > SWELL]
    check(f"{style} waw's side stays within its head", not out,
          ", ".join(out) or f"{max(swells.values()):.0f} past at most")


def run(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        check_weight(built, style, font_set, check)
    check_heh(font_set, check)
    check_zah(font_set, check)
    check_lengths(font_set, check)
