#!/usr/bin/env python3
"""Measure how close one font's letter shapes are to other fonts'.

Each glyph is scaled to one square box by its own bounds, and two glyphs score
the area they share over the area they cover together. A font's score against
a reference face is the mean over the glyph set; a reference that lacks a glyph
scores 0 for it.

The areas are counted on a grid of the box, filled by the nonzero winding rule
as a renderer fills an outline: parts that overlap count once, whichever way
the outline is wound, and a score cannot leave 0..1. Curve-on-curve boolean
operations are not used, because scaling to one box lays the edges of two
glyphs on each other, where they can return a union with contours missing.

Faces that are italic, oblique, condensed or thinner than light are not
references. A variable font is read at the weight nearest the measured font's.

    measure_shapes.py FONT --glyphs latin --against PATH [PATH ...]
    measure_shapes.py FONT --glyphs arabic --references LIST.json --max 0.6
    measure_shapes.py FONT --pair g:q --max 0.8
"""

from __future__ import annotations

import argparse
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
import json
import math
from pathlib import Path
import re
import sys

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTCollection, TTFont
from fontTools.ttLib.ttGlyphSet import _TTGlyphSet

ROOT = Path(__file__).resolve().parents[2]

GLYPH_SETS = {
    # l, I and 1 are left out: a bare stem says nothing about a design.
    "latin": "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNOPQRSTUVWXYZ023456789",
    # The 28 letters; the character map gives their isolated forms.
    "arabic": "ابتثجحخدذرزسشصضطظعغفقكلمنهوي",
}
FONT_SUFFIXES = {".ttf", ".otf", ".ttc", ".otc", ".woff", ".woff2"}
BOX = 1000             # side of the box, and cells of the grid along it
CURVE_STEPS = 24       # straight pieces a curve is read as
LIGHTEST = 300         # OS/2 weight class below which a face is too thin
NORMAL_WIDTH = 5       # OS/2 width class below which a face is condensed
SLANTED_NAME = re.compile(r"italic|oblique", re.IGNORECASE)
NARROW_NAME = re.compile(r"condensed|compressed|narrow", re.IGNORECASE)
THIN_NAME = re.compile(r"thin|hairline|(ultra|extra)[ -]?light", re.IGNORECASE)

Point = tuple[float, float]


class MeasureError(Exception):
    """A measurement that cannot be made, said in words for the user."""


@dataclass(frozen=True)
class Source:
    """A font file of a reference family; the name is empty outside a list."""

    name: str
    path: Path


@dataclass(frozen=True)
class Result:
    """The score of one reference face, as a mean and glyph by glyph."""

    label: str
    mean: float
    glyphs: Mapping[str, float]


@dataclass(frozen=True)
class Report:
    """The reference faces closest first, and what was not measured."""

    results: Sequence[Result]
    skipped_styles: int
    without_glyphs: int
    missing: Sequence[Source]


class OutlinePen(BasePen):
    """Collect a glyph's contours as polygons, its components decomposed."""

    def __init__(self, glyph_set: _TTGlyphSet) -> None:
        super().__init__(glyph_set)
        self.contours: list[list[Point]] = []

    def _moveTo(self, pt: Point) -> None:
        self.contours.append([pt])

    def _lineTo(self, pt: Point) -> None:
        self.contours[-1].append(pt)

    def _qCurveToOne(self, pt1: Point, pt2: Point) -> None:
        self._flatten((self._getCurrentPoint(), pt1, pt2))

    def _curveToOne(self, pt1: Point, pt2: Point, pt3: Point) -> None:
        self._flatten((self._getCurrentPoint(), pt1, pt2, pt3))

    def _flatten(self, controls: Sequence[Point]) -> None:
        degree = len(controls) - 1
        for step in range(1, CURVE_STEPS + 1):
            t = step / CURVE_STEPS
            weights = [math.comb(degree, i) * t**i * (1 - t) ** (degree - i)
                       for i in range(degree + 1)]
            self.contours[-1].append((
                sum(w * p[0] for w, p in zip(weights, controls)),
                sum(w * p[1] for w, p in zip(weights, controls)),
            ))


def boxed(contours: Sequence[Sequence[Point]]) -> list[list[Point]]:
    """Scale contours to fill the box; nothing when they enclose no area."""
    points = [point for contour in contours for point in contour]
    if not points:
        return []
    x_min, x_max = min(p[0] for p in points), max(p[0] for p in points)
    y_min, y_max = min(p[1] for p in points), max(p[1] for p in points)
    if x_max - x_min < 1 or y_max - y_min < 1:
        return []
    sx, sy = BOX / (x_max - x_min), BOX / (y_max - y_min)
    return [[((x - x_min) * sx, (y - y_min) * sy) for x, y in contour]
            for contour in contours]


def filled_cells(contours: Sequence[Sequence[Point]]) -> int:
    """The grid cells whose centre the outline fills, as the bits of an integer."""
    crossings: list[list[tuple[float, int]]] = [[] for _ in range(BOX)]
    for contour in contours:
        for (x0, y0), (x1, y1) in zip(contour, [*contour[1:], contour[0]]):
            if y0 == y1:
                continue
            first = math.ceil(min(y0, y1) - 0.5)
            last = math.ceil(max(y0, y1) - 0.5)
            slope = (x1 - x0) / (y1 - y0)
            direction = 1 if y1 > y0 else -1
            for row in range(max(first, 0), min(last, BOX)):
                crossings[row].append((x0 + (row + 0.5 - y0) * slope, direction))
    rows = bytearray()
    for row_crossings in crossings:
        bits = winding = start = 0
        for x, direction in sorted(row_crossings):
            column = min(max(math.ceil(x - 0.5), 0), BOX)
            if not winding:
                start = column
            winding += direction
            if not winding:
                bits |= ((1 << (column - start)) - 1) << start
        rows += bits.to_bytes(BOX // 8, "little")
    return int.from_bytes(rows, "little")


def glyph_cells(glyph_set: _TTGlyphSet, name: str) -> int:
    """The cells a named glyph fills once scaled to the box."""
    pen = OutlinePen(glyph_set)
    glyph_set[name].draw(pen)
    return filled_cells(boxed(pen.contours))


def cell_count(cells: int) -> int:
    """The set bits of a grid; int.bit_count needs Python 3.10."""
    return bin(cells).count("1")


def overlap(first: int, second: int) -> float:
    """Shared area over covered area; 0 when neither glyph has any."""
    covered = cell_count(first | second)
    return cell_count(first & second) / covered if covered else 0.0


def load_faces(path: Path) -> list[TTFont]:
    """Every face of a font file."""
    if path.suffix.lower() in {".ttc", ".otc"}:
        return list(TTCollection(path).fonts)
    return [TTFont(path)]


def weight_of(font: TTFont) -> int:
    """The OS/2 weight class of a face."""
    return font["OS/2"].usWeightClass


def variable_weight(font: TTFont, weight: int) -> float | None:
    """The weight axis value nearest a weight; None without a weight axis."""
    for axis in font["fvar"].axes if "fvar" in font else []:
        if axis.axisTag == "wght":
            return min(max(weight, axis.minValue), axis.maxValue)
    return None


def glyph_set_at(font: TTFont, weight: int) -> _TTGlyphSet:
    """The glyphs of a face, at the instance nearest a weight if it varies."""
    value = variable_weight(font, weight)
    return font.getGlyphSet(location=None if value is None else {"wght": value})


def is_reference_style(font: TTFont) -> bool:
    """Whether a face is upright, of normal width or wider, and not thin.

    A variable face with a weight axis is never thin: the measured weight picks
    its instance, whatever its default one is called.
    """
    os2 = font["OS/2"]
    names = font["name"]
    style = " ".join(filter(None, (names.getDebugName(i) for i in (4, 2, 17))))
    italic_bits = os2.fsSelection & (1 << 0 | 1 << 9)
    slanted = italic_bits or font["post"].italicAngle or SLANTED_NAME.search(style)
    narrow = os2.usWidthClass < NORMAL_WIDTH or NARROW_NAME.search(style)
    thin = variable_weight(font, LIGHTEST) is None and (
        os2.usWeightClass < LIGHTEST or THIN_NAME.search(style))
    return not (slanted or narrow or thin)


def face_label(font: TTFont, family: str, weight: int) -> str:
    """How a reference face is named in the report."""
    names = font["name"]
    family = family or names.getDebugName(16) or names.getDebugName(1)
    value = variable_weight(font, weight)
    if value is None:
        return names.getDebugName(4) or f"{family} {names.getDebugName(2)}"
    return f"{family} wght {value:g}"


def set_cells(font: TTFont, weight: int, characters: str) -> dict[str, int]:
    """The filled cells of each character, 0 for one the face lacks."""
    cmap = font.getBestCmap() or {}
    glyphs = glyph_set_at(font, weight)
    return {c: glyph_cells(glyphs, cmap[ord(c)]) if ord(c) in cmap else 0
            for c in characters}


def measured_cells(font: TTFont, characters: str) -> dict[str, int]:
    """The filled cells of the measured font, which must have the whole set."""
    cmap = font.getBestCmap() or {}
    lacking = [c for c in characters if ord(c) not in cmap]
    if lacking:
        raise MeasureError(f"the measured font lacks: {' '.join(lacking)}")
    return set_cells(font, weight_of(font), characters)


def measure(font: TTFont, sources: Sequence[Source], characters: str) -> Report:
    """Score a font against every reference face of the sources."""
    mine = measured_cells(font, characters)
    weight = weight_of(font)
    results, missing = [], []
    skipped_styles = without_glyphs = 0
    for source in sources:
        if not source.path.is_file():
            missing.append(source)
            continue
        for face in load_faces(source.path):
            if not is_reference_style(face):
                skipped_styles += 1
                continue
            theirs = set_cells(face, weight, characters)
            if not any(theirs.values()):
                without_glyphs += 1
                continue
            glyphs = {c: overlap(mine[c], theirs[c]) for c in characters}
            results.append(Result(face_label(face, source.name, weight),
                                  sum(glyphs.values()) / len(glyphs), glyphs))
    if not results:
        absent = ", ".join(str(source.path) for source in missing)
        raise MeasureError("no reference face to measure against"
                           + (f"; missing: {absent}" if absent else ""))
    results.sort(key=lambda result: (-result.mean, result.label))
    return Report(results, skipped_styles, without_glyphs, missing)


def listed_sources(list_file: Path, script: str) -> list[Source]:
    """The sources a reference list gives for a script."""
    entries = json.loads(list_file.read_text(encoding="utf-8")).get(script)
    if not entries:
        raise MeasureError(f"{list_file} lists no {script} references")
    return [Source(entry["name"], ROOT / entry["file"]) for entry in entries]


def path_sources(paths: Sequence[Path]) -> list[Source]:
    """The sources given as font files and folders of them."""
    sources = []
    for path in paths:
        files = sorted(p for p in path.rglob("*")
                       if p.suffix.lower() in FONT_SUFFIXES) if path.is_dir() else [path]
        sources += [Source("", file) for file in files]
    return sources


def glyph_name(font: TTFont, side: str) -> str:
    """The glyph a character or a glyph name stands for."""
    if side in font.getGlyphOrder():
        return side
    name = (font.getBestCmap() or {}).get(ord(side)) if len(side) == 1 else None
    if name is None:
        raise MeasureError(f"the measured font has no glyph for {side!r}")
    return name


def pair_score(font: TTFont, pair: str) -> float:
    """Score two glyphs of one font, given as `first:second`."""
    first, _, second = pair.partition(":")
    if not first or not second:
        raise MeasureError(f"a pair is two glyphs, as g:q, not {pair!r}")
    glyphs = glyph_set_at(font, weight_of(font))
    return overlap(glyph_cells(glyphs, glyph_name(font, first)),
                   glyph_cells(glyphs, glyph_name(font, second)))


def print_report(report: Report, title: str, letters: int) -> None:
    """Print the scores closest first, then the closest letters and the gaps."""
    print(f"{title}, {len(report.results)} reference faces")
    for result in report.results:
        print(f"  {result.mean:.3f}  {result.label}")
    closest = report.results[0]
    ranked = sorted(closest.glyphs.items(), key=lambda item: -item[1])[:letters]
    print(f"closest letters to {closest.label}: "
          + ", ".join(f"{c} {value:.2f}" for c, value in ranked))
    print(f"skipped {report.skipped_styles} italic, condensed or thin faces and "
          f"{report.without_glyphs} without any of the glyphs")
    for source in report.missing:
        line = f"missing reference: {source.name or source.path.name} ({source.path})"
        print(line)
        print(line, file=sys.stderr)


def parse_arguments(argv: Sequence[str] | None) -> argparse.Namespace:
    """Read the command line, asking for references unless only pairs are."""
    parser = argparse.ArgumentParser(description=__doc__.partition("\n")[0])
    parser.add_argument("font", type=Path)
    parser.add_argument("--glyphs", choices=GLYPH_SETS)
    references = parser.add_mutually_exclusive_group()
    references.add_argument("--against", nargs="+", type=Path, metavar="PATH")
    references.add_argument("--references", type=Path, metavar="LIST.json")
    parser.add_argument("--max", type=float, metavar="SCORE")
    parser.add_argument("--letters", type=int, default=12, metavar="N")
    parser.add_argument("--pair", action="append", default=[], metavar="A:B")
    args = parser.parse_args(argv)
    compared = args.against or args.references
    if not compared and not args.pair:
        parser.error("give --against, --references or --pair")
    if bool(compared) != bool(args.glyphs):
        parser.error("--glyphs goes with --against or --references")
    return args


def main(argv: Sequence[str] | None = None) -> int:
    """Run the measurement; 1 when a score is over --max, 2 when it cannot run."""
    args = parse_arguments(argv)
    over = []
    try:
        font = load_faces(args.font)[0]
        if args.glyphs:
            sources = (path_sources(args.against) if args.against
                       else listed_sources(args.references, args.glyphs))
            characters = GLYPH_SETS[args.glyphs]
            report = measure(font, sources, characters)
            print_report(report, f"{args.font.name}, {args.glyphs}, "
                                 f"{len(characters)} glyphs", args.letters)
            scored = [(result.label, result.mean) for result in report.results]
        pairs = [(pair, pair_score(font, pair)) for pair in args.pair]
        for pair, value in pairs:
            print(f"pair {pair}  {value:.3f}")
        if not args.glyphs:
            scored = pairs
        if args.max is not None:
            over = [(label, value) for label, value in scored if value > args.max]
    except MeasureError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    for label, value in over:
        print(f"over {args.max:g}: {label} scores {value:.3f}", file=sys.stderr)
    return 1 if over else 0


if __name__ == "__main__":
    sys.exit(main())
