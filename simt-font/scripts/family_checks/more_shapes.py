"""The shapes, marks and keys, read from the built fonts.

A filled shape and its open form share the outer edge; the shapes look equally
large; the check box is told from the square and holds the check; the keys
stand on the capital height with their counters open, the outlined ones in a
lighter line, and take their arrows from the font's own.
"""
from __future__ import annotations

import math

from check_design import Check, FontSet, bounds, name_of, outer_contours, polylines, runs, signed_area
from fontTools.ttLib import TTFont
from fontTools.ttLib.ttGlyphSet import _TTGlyphSet as GlyphSet
from latin_base import CAP
from measure_shapes import boxed, filled_cells, overlap

SHAPES = "●○■□▲▼◀▶◆◇★☆☐☑✓✗"
PAIRS = ("●○", "■□", "◆◇", "★☆")
TRIANGLES = "▲▼◀▶"
KEYS = "⌘⌥⌃⇧⌫⏎⇥⎋"
# The side of a square with a shape's ink, against the square's own.
LEAST_SIZE, MOST_SIZE = 0.8, 1.05
EDGE_TOLERANCE = 2
MIDDLE_TOLERANCE = 6
BOX_TALLER = 100         # the check box over the square
OPEN_COUNTER = 40        # least width and height of a counter in ⌘
PEN = (0.75, 1.05)       # a key's stroke, against the stem
OUTLINE = (0.6, 0.85)    # the line of an outlined key, against the stem
SAME_CHECK = 0.95        # shared area of the two checks, each scaled to one box


def _area(glyphset: GlyphSet, name: str) -> float:
    return sum(abs(signed_area(c)) for c in outer_contours(glyphset, name))


def _centroid(points: list[tuple[float, float]]) -> tuple[float, float]:
    cross = [(p[0] * q[1] - q[0] * p[1], p, q) for p, q in zip(points, points[1:])]
    total = 3 * sum(c for c, _, _ in cross)
    return tuple(sum(c * (p[i] + q[i]) for c, p, q in cross) / total for i in (0, 1))


def _extent(contour: list[tuple[float, float]]) -> tuple[float, float]:
    xs, ys = zip(*contour)
    return max(xs) - min(xs), max(ys) - min(ys)


def check_shapes(font: TTFont, glyphset: GlyphSet, style: str, check: Check) -> None:
    def name(ch: str) -> str:
        return name_of(font, ch)

    def box(ch: str) -> tuple[float, float, float, float]:
        return bounds(glyphset, name(ch))

    advances = {ch: font["hmtx"][name(ch)][0] for ch in SHAPES}
    check(f"{style} shapes, boxes and marks share one advance", len(set(advances.values())) == 1,
          ", ".join(f"{c} {v}" for c, v in advances.items()))
    off = [f"{a}{b}" for a, b in PAIRS
           if any(abs(x - y) > EDGE_TOLERANCE for x, y in zip(box(a), box(b)))
           or len(polylines(glyphset, name(b))) != 2]
    check(f"{style} open shapes keep the filled one's outer edge", not off, ", ".join(off))

    square = math.sqrt(_area(glyphset, name("■")))
    sizes = {ch: math.sqrt(_area(glyphset, name(ch))) / square for ch in "●◆★" + TRIANGLES}
    check(f"{style} shapes look as large as the square",
          all(LEAST_SIZE <= v <= MOST_SIZE for v in sizes.values()),
          ", ".join(f"{c} {v:.2f}" for c, v in sizes.items()))
    off = []
    for ch in TRIANGLES:
        x, y = _centroid(outer_contours(glyphset, name(ch))[0])
        if abs(x - advances[ch] / 2) > EDGE_TOLERANCE or abs(y - CAP / 2) > EDGE_TOLERANCE:
            off.append(f"{ch} {x:.0f},{y:.0f}")
    check(f"{style} triangles are centred by their centroid", not off, ", ".join(off))


def check_boxes(font: TTFont, glyphset: GlyphSet, style: str, check: Check) -> None:
    def pieces(ch: str) -> list[list[tuple[float, float]]]:
        return sorted(polylines(glyphset, name_of(font, ch)), key=lambda c: -abs(signed_area(c)))

    empty, ticked, tick = pieces("☐"), pieces("☑"), pieces("✓")
    taller = _extent(empty[0])[1] - _extent(pieces("□")[0])[1]
    check(f"{style} the check box is taller than the square", taller >= BOX_TALLER, f"{taller:.0f}")
    lines = [_extent(c[0])[0] - _extent(c[1])[0] for c in (empty, pieces("□"))]
    check(f"{style} the check box has the lighter line", lines[0] < lines[1],
          f"{lines[0] / 2:.0f} / {lines[1] / 2:.0f}")
    held = ticked[2:]
    shared = overlap(*(filled_cells(boxed(c)) for c in (held, tick))) if held else 0.0
    check(f"{style} ☑ is ☐ holding the check", ticked[:2] == empty and len(held) == 1
          and shared >= SAME_CHECK, f"{shared:.2f} shared")


def check_keys(font: TTFont, glyphset: GlyphSet, style: str, stem: float, check: Check) -> None:
    off = []
    for ch in KEYS:
        _, y0, _, y1 = bounds(glyphset, name_of(font, ch))
        level = y1 == CAP if ch == "⌃" else abs((y0 + y1) / 2 - CAP / 2) <= MIDDLE_TOLERANCE
        if not (level and y0 >= -EDGE_TOLERANCE and y1 <= CAP + EDGE_TOLERANCE):
            off.append(f"{ch} {y0:.0f}..{y1:.0f}")
    check(f"{style} keys stand within the capital height", not off, ", ".join(off))

    command = name_of(font, "⌘")
    ink = outer_contours(glyphset, command)
    counters = [_extent(c) for c in polylines(glyphset, command) if c not in ink]
    least = min((min(size) for size in counters), default=0.0)
    check(f"{style} ⌘ keeps its loops and middle open", len(counters) == 5 and least >= OPEN_COUNTER,
          f"{len(counters)} counters, least {least:.0f}")

    # the bar ⇥ ends on is one stem of the keys' pen
    bar = runs(glyphset, name_of(font, "⇥"), CAP / 2 + 220)[-1]
    share = (bar[1] - bar[0]) / stem
    check(f"{style} keys carry the letters' stroke", PEN[0] <= share <= PEN[1], f"{share:.2f} of the stem")

    # the left side of ⇧'s stem and the right side of ⌫'s tag
    lines = [runs(glyphset, name_of(font, "⇧"), CAP / 4)[0],
             runs(glyphset, name_of(font, "⌫"), CAP * 0.7)[-1]]
    shares = [(x1 - x0) / stem for x0, x1 in lines]
    check(f"{style} outlined keys take a lighter line", all(OUTLINE[0] <= v <= OUTLINE[1] for v in shares),
          ", ".join(f"{v:.2f}" for v in shares))
    check(f"{style} ⏎ is the return arrow",
          polylines(glyphset, name_of(font, "⏎")) == polylines(glyphset, name_of(font, "↵")))


def run(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        check_shapes(built.font, built.glyphset, style, check)
        check_boxes(built.font, built.glyphset, style, check)
        check_keys(built.font, built.glyphset, style, font_set.family.weights[style]["W"], check)
