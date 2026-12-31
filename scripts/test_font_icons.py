"""The signs of Simt Display and Simt Text that SIMT Icons also draws take the
icons' design.

An icon is a thin centre line, a glyph is ink. The icon is laid on the glyph
and points along both are compared, in font units:

- a line sign (check, cross, chevron): the icon, laid where it strays least,
  lies in the ink, and the ink stays within half a stroke of the icon, but for
  the mitre of a sharp corner;
- an arrow: the head is fitted by its tip and reach, and compared in the same
  two ways within its own depth. Its size against the shaft differs from the
  icon's on purpose and is not compared, nor is a straight shaft. The bowed
  shaft of ↗ and the sweep of ↵ run from the tail to that tip, each axis on its
  own scale, and lie in the ink;
- a filled sign (star, play, stop): the icon's line lies on the glyph's edge.
  The filled glyph closes the gap the icon leaves at rest.
"""

from __future__ import annotations

from collections.abc import Iterator, Mapping, Sequence
import math
from pathlib import Path
import sys
import unittest
import xml.etree.ElementTree as ElementTree


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "simt-font/sources"))

import families

try:
    from fontTools.pens.basePen import BasePen
    from fontTools.svgLib.path import parse_path
    from fontTools.ttLib import TTFont
except ImportError:
    BasePen = None

Point = tuple[float, float]
Lines = list[list[Point]]
Corner = tuple[int, int]  # of a box: 0 its low side, 1 its high one, along x and y

ICONS = ROOT / "app-icons/src/androidMain/res/drawable"
FONTS = ROOT / "simt-font/fonts/ttf"
PATH_DATA = "{http://schemas.android.com/apk/res/android}pathData"
STEP = 6.0          # between two compared points, in font units
CURVE_PARTS = 24    # straight pieces a curve is read as
CORNER = 30         # degrees an icon's line turns at once to make a corner
FIT_EVERY = 4       # which points the search for a line's place reads
MITRE = 3           # how far, in half strokes, the ink of a corner may reach
TIP_BAND = 1.0      # how near the foremost ink a point still counts as the tip
# How far, in font units, a sign may stray from its icon.
LIMIT = 14.5
# The check's short arm runs across the oval nib, so it is thicker than the mean
# stroke the measure allows.
TICK_LIMIT = 31.0

# (signs, icon, how it is laid on them, the arrow's heading, the corner of the
# ink box where its tail ends, if the tail is compared, and how far it may
# stray). `y` grows up.
PAIRS = (
    ("→", "arrow_right", "head", 0, None, LIMIT),
    ("←", "arrow_left", "head", 180, None, LIMIT),
    ("↑", "arrow_up", "head", 90, None, LIMIT),
    ("↓", "arrow_down", "head", 270, None, LIMIT),
    ("↗", "arrow_up_right", "head", 45, (0, 0), LIMIT),
    ("↵⏎", "enter", "head", 180, (1, 1), LIMIT),
    ("✓", "check", "line", None, None, TICK_LIMIT),
    ("✗", "close", "line", None, None, LIMIT),
    ("⌃", "chevron_up", "line", None, None, LIMIT),
    ("★", "star", "edge", None, None, LIMIT),
    ("▶", "play", "edge", None, None, LIMIT),
    ("■", "stop", "edge", None, None, LIMIT),
)


class FlatPen(BasePen or object):
    """Reads an outline as polylines."""

    def __init__(self, glyph_set: Mapping[str, object] | None = None) -> None:
        super().__init__(glyph_set)
        self.lines: Lines = []

    def _moveTo(self, point: Point) -> None:
        self.lines.append([point])

    def _lineTo(self, point: Point) -> None:
        self.lines[-1].append(point)

    def _curveToOne(self, first: Point, second: Point, end: Point) -> None:
        start = self.lines[-1][-1]
        for i in range(1, CURVE_PARTS + 1):
            t = i / CURVE_PARTS
            weights = ((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3)
            self.lines[-1].append(tuple(sum(w * p[axis] for w, p in zip(weights, (start, first, second, end)))
                                        for axis in (0, 1)))

    def _closePath(self) -> None:
        self.lines[-1].append(self.lines[-1][0])


def icon_lines(name: str) -> Lines:
    """The subpaths of an icon, `y` turned up."""
    pen = FlatPen()
    for path in ElementTree.parse(ICONS / f"simt_{name}.xml").iter("path"):
        parse_path(path.get(PATH_DATA), pen)
    return [[(x, -y) for x, y in line] for line in pen.lines]


def segments(lines: Lines) -> Iterator[tuple[Point, Point]]:
    return ((p, q) for line in lines for p, q in zip(line, line[1:]))


def points(lines: Lines) -> list[Point]:
    """Points STEP apart along the lines."""
    out = []
    for p, q in segments(lines):
        count = max(1, math.ceil(math.dist(p, q) / STEP))
        out.extend((p[0] + (q[0] - p[0]) * i / count, p[1] + (q[1] - p[1]) * i / count)
                   for i in range(count + 1))
    return out


def distance(point: Point, lines: Lines) -> float:
    def to_segment(p: Point, q: Point) -> float:
        dx, dy = q[0] - p[0], q[1] - p[1]
        length = dx * dx + dy * dy
        t = max(0.0, min(1.0, ((point[0] - p[0]) * dx + (point[1] - p[1]) * dy) / length)) if length else 0.0
        return math.dist(point, (p[0] + t * dx, p[1] + t * dy))
    return min(to_segment(p, q) for p, q in segments(lines))


def inside(point: Point, outline: Lines) -> bool:
    x, y = point
    crossings = sum((p[1] > y) != (q[1] > y) and x < p[0] + (y - p[1]) * (q[0] - p[0]) / (q[1] - p[1])
                    for p, q in segments(outline))
    return crossings % 2 == 1


def outside_ink(samples: list[Point], outline: Lines) -> float:
    """How far the worst of `samples` stands off the ink."""
    return max(0.0 if inside(p, outline) else distance(p, outline) for p in samples)


def box(samples: list[Point]) -> tuple[Point, Point]:
    xs, ys = zip(*samples)
    return (min(xs), min(ys)), (max(xs), max(ys))


def half_stroke(outline: Lines) -> float:
    """Half the mean thickness of the ink: its area over its outline's length."""
    area = sum(p[0] * q[1] - q[0] * p[1] for p, q in segments(outline)) / 2
    return abs(area) / sum(math.dist(p, q) for p, q in segments(outline))


def placed(lines: Lines, scale: Point, origin: Point, to: Point) -> Lines:
    return [[tuple(to[a] + (p[a] - origin[a]) * scale[a] for a in (0, 1)) for p in line]
            for line in lines]


def boxed(icon: Lines, outline: Lines, inset: float) -> Lines:
    """The icon at one scale, its box on the ink's box less `inset` all round."""
    (low, high), (ink_low, ink_high) = box(points(icon)), box(points(outline))
    scale = sum((ink_high[a] - ink_low[a] - 2 * inset) / (high[a] - low[a]) for a in (0, 1)) / 2
    return placed(icon, (scale, scale), [(low[a] + high[a]) / 2 for a in (0, 1)],
                  [(ink_low[a] + ink_high[a]) / 2 for a in (0, 1)])


def corners(lines: Lines) -> list[Point]:
    """Where a line turns by more than CORNER degrees."""
    out = []
    for line in lines:
        steps = [(p, q) for p, q in zip(line, line[1:]) if p != q]
        for (p, q), (_, r) in zip(steps, steps[1:]):
            turn = math.atan2(r[1] - q[1], r[0] - q[0]) - math.atan2(q[1] - p[1], q[0] - p[0])
            if abs(math.remainder(turn, math.tau)) > math.radians(CORNER):
                out.append(q)
    return out


def line_strays(icon: Lines, outline: Lines, half: float, every: int = 1) -> list[float]:
    """How far the icon stands off the ink, and the ink past half a stroke off
    the icon, at every `every`th point of each."""
    mitred = corners(icon)
    off_ink = [0.0 if inside(p, outline) else distance(p, outline) for p in points(icon)[::every]]
    off_line = [max(0.0, distance(p, icon) - half) for p in points(outline)[::every]
                if all(math.dist(p, c) > MITRE * half for c in mitred)]
    return off_ink + off_line


def fitted(icon: Lines, outline: Lines, half: float) -> Lines:
    """The icon at the one scale and place where it strays least: a search from
    its box, halving its steps until they are under a unit."""
    start = boxed(icon, outline, half)
    low, high = box(points(start))
    centre = [(low[a] + high[a]) / 2 for a in (0, 1)]
    size = max(high[a] - low[a] for a in (0, 1))

    def laid(move: Sequence[float]) -> Lines:
        scale = 1 + move[0] / size
        return placed(start, (scale, scale), centre, (centre[0] + move[1], centre[1] + move[2]))

    def cost(move: Sequence[float]) -> float:
        return sum(s * s for s in line_strays(laid(move), outline, half, every=FIT_EVERY))

    best, least, step = [0.0, 0.0, 0.0], cost((0, 0, 0)), half
    while step >= 1:
        for axis, way in ((a, w) for a in range(3) for w in (step, -step)):
            move = [v + (way if a == axis else 0) for a, v in enumerate(best)]
            value = cost(move)
            if value < least:
                best, least = move, value
                break
        else:
            step /= 2
    return laid(best)


def turned(lines: Lines, degrees: float) -> Lines:
    c, s = math.cos(math.radians(degrees)), math.sin(math.radians(degrees))
    return [[(x * c - y * s, x * s + y * c) for x, y in line] for line in lines]


def head_strays(icon: Lines, outline: Lines, heading: float, tail: Corner | None) -> float:
    half = half_stroke(outline)
    # seen with the arrow pointing along x
    level, ink = turned(icon, -heading), turned(outline, -heading)
    head = level[-1]
    (back, low), (front, high) = box(head)
    samples = points(ink)
    foremost = max(u for u, _ in samples)
    tip_across = [v for u, v in samples if u > foremost - TIP_BAND]
    axis = (min(tip_across) + max(tip_across)) / 2
    (_, ink_low), (_, ink_high) = box(samples)
    scale = (min(axis - ink_low, ink_high - axis) - half) / ((high - low) / 2)
    origin, tip = (front, (low + high) / 2), (foremost - half, axis)
    laid = placed(level, (scale, scale), origin, tip)
    reach = scale * (high - low) / 2 + half
    near = [p for p in samples
            if p[0] > foremost - scale * (front - back) and abs(p[1] - axis) <= reach]
    worst = max(outside_ink(points([laid[-1]]), ink),
                max(distance(p, laid) for p in near) - half)
    if tail is None:
        return worst
    shaft = icon[0]
    ink_box = box(points(outline))
    end = [ink_box[corner][a] + (half if corner == 0 else -half) for a, corner in enumerate(tail)]
    point = turned([[tip]], heading)[0][0]
    start, stop = shaft[0], turned([[origin]], heading)[0][0]
    stretch = [(point[a] - end[a]) / (stop[a] - start[a]) for a in (0, 1)]
    return max(worst, outside_ink(points(placed([shaft], stretch, start, end)), outline))


def strays(font: TTFont, sign: str, icon: str, fit: str,
           heading: float | None, tail: Corner | None) -> float:
    """How far, in font units, the glyph of `sign` strays from the icon."""
    glyphs = font.getGlyphSet()
    pen = FlatPen(glyphs)
    glyphs[font.getBestCmap()[ord(sign)]].draw(pen)
    outline, lines = pen.lines, icon_lines(icon)
    if fit == "head":
        return head_strays(lines, outline, heading, tail)
    if fit == "edge":
        return max(distance(p, outline) for p in points(boxed(lines, outline, 0)))
    half = half_stroke(outline)
    return max(line_strays(fitted(lines, outline, half), outline, half))


def measure(path: Path) -> dict[str, tuple[float, float]]:
    """For every sign of the face at `path`, how far it strays and may stray."""
    with TTFont(path) as font:
        return {sign: (strays(font, sign, *pair), limit) for signs, *pair, limit in PAIRS for sign in signs}


@unittest.skipUnless(BasePen is not None, "the font requirements are needed to read outlines")
class IconDesignTests(unittest.TestCase):
    def test_every_shared_sign_follows_its_icon(self) -> None:
        for record in map(families.family, ("SimtDisplay", "SimtText")):
            for style in record.styles:
                for sign, (value, limit) in measure(FONTS / f"{record.id}-{style}.ttf").items():
                    with self.subTest(face=f"{record.id}-{style}", sign=sign):
                        self.assertLessEqual(value, limit)


if __name__ == "__main__":
    unittest.main()
