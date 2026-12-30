"""Behavior tests for the shape measurement of one font against others."""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from pathlib import Path
import contextlib
import importlib.util
import io
import json
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "simt-font/scripts/measure_shapes.py"

try:
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    from fontTools.ttLib import TTFont
    from fontTools.ttLib.tables.TupleVariation import TupleVariation
except ImportError:
    FontBuilder = None


def load_module():
    spec = importlib.util.spec_from_file_location("measure_shapes", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


measure_shapes = load_module() if FontBuilder else None
LATIN = measure_shapes.GLYPH_SETS["latin"] if measure_shapes else ""


def rectangle(x0, y0, x1, y1, reverse=False):
    points = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]
    return points[::-1] if reverse else points


SQUARE = [rectangle(0, 0, 600, 600)]
CORNERS = [rectangle(0, 0, 300, 300), rectangle(300, 300, 600, 600)]
OTHER_CORNERS = [rectangle(0, 300, 300, 600), rectangle(300, 0, 600, 300)]
ELL = [rectangle(0, 0, 200, 600), rectangle(200, 0, 600, 200)]
ELL_MERGED = [[(0, 0), (0, 600), (200, 600), (200, 200), (600, 200), (600, 0)]]
ELL_OVERLAPPING = [rectangle(0, 0, 200, 600), rectangle(0, 0, 600, 200)]
RING = [rectangle(0, 0, 600, 600), rectangle(150, 150, 450, 450, reverse=True)]


def draw(contours):
    pen = TTGlyphPen(None)
    for contour in contours:
        pen.moveTo(contour[0])
        for point in contour[1:]:
            pen.lineTo(point)
        pen.closePath()
    return pen.glyph()


def build_font(
    path: Path,
    glyphs: Mapping[str, Sequence],
    characters: Mapping[str, str],
    components: Mapping[str, Sequence] = {},
    style: str = "Regular",
    weight: int = 400,
    flavor: str | None = None,
) -> Path:
    """Write a TrueType font of polygons; components are (name, dx, dy)."""
    order = [".notdef", *glyphs, *components]
    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(order)
    builder.setupCharacterMap({ord(c): name for c, name in characters.items()})
    drawn = {".notdef": draw([])}
    drawn.update({name: draw(contours) for name, contours in glyphs.items()})
    for name, parts in components.items():
        pen = TTGlyphPen(dict.fromkeys(order))
        for base, dx, dy in parts:
            pen.addComponent(base, (1, 0, 0, 1, dx, dy))
        drawn[name] = pen.glyph()
    builder.setupGlyf(drawn)
    builder.setupHorizontalMetrics({name: (700, 0) for name in order})
    builder.setupHorizontalHeader(ascent=800, descent=-200)
    builder.setupNameTable({"familyName": "Probe", "styleName": style})
    builder.setupOS2(usWeightClass=weight, fsSelection=0)
    builder.setupPost()
    builder.font.flavor = flavor
    builder.save(path)
    return path


def uniform(path: Path, contours: Sequence, **options) -> Path:
    """A font that draws every Latin character as the same shape."""
    return build_font(path, {"shape": contours}, dict.fromkeys(LATIN, "shape"), **options)


def vary_counter(path: Path) -> Path:
    """Give a RING font a weight axis that shrinks its counter to half a side."""
    font = TTFont(path)
    builder = FontBuilder(font=font)
    builder.setupFvar([("wght", 400, 400, 700, "Weight")], [])
    inward = [(-75, 75), (-75, -75), (75, -75), (75, 75)]
    deltas = [(0, 0)] * 4 + inward + [(0, 0)] * 4  # outline, counter, metrics
    builder.setupGvar({"shape": [TupleVariation({"wght": (0, 1, 1)}, deltas)]})
    font.save(path)
    return path


@unittest.skipUnless(FontBuilder, "fontTools is not installed")
class MeasureShapesTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)

    def run_script(self, *args):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = measure_shapes.main([str(arg) for arg in args])
        return code, out.getvalue(), err.getvalue()

    def scores(self, font, reference):
        report = measure_shapes.measure(
            TTFont(font), [measure_shapes.Source("", reference)], LATIN)
        return report.results[0].glyphs

    def pair(self, contours_a, contours_b):
        font = build_font(self.root / "pair.ttf", {"a": contours_a, "b": contours_b},
                          {"a": "a", "b": "b"})
        return measure_shapes.pair_score(TTFont(font), "a:b")

    def test_a_font_against_itself_scores_one(self):
        font = uniform(self.root / "font.ttf", RING)
        self.assertEqual(set(self.scores(font, font).values()), {1.0})

    def test_shapes_that_do_not_overlap_score_zero(self):
        self.assertEqual(self.pair(CORNERS, OTHER_CORNERS), 0.0)

    def test_scale_and_position_are_ignored(self):
        self.assertEqual(self.pair(SQUARE, [rectangle(50, 70, 150, 470)]), 1.0)

    def test_overlapping_parts_score_as_their_merged_outline(self):
        self.assertEqual(self.pair(ELL_OVERLAPPING, ELL_MERGED), 1.0)
        self.assertEqual(self.pair(ELL, ELL_MERGED), 1.0)

    def test_reversed_winding_scores_as_the_same_outline(self):
        reversed_ell = [contour[::-1] for contour in ELL_MERGED]
        self.assertEqual(self.pair(reversed_ell, ELL_MERGED), 1.0)

    def test_a_counter_is_a_hole(self):
        self.assertAlmostEqual(self.pair(RING, SQUARE), 0.75, places=2)

    def test_components_are_decomposed(self):
        font = build_font(
            self.root / "font.ttf",
            {"part": [rectangle(0, 0, 300, 300)], "whole": CORNERS},
            {"a": "whole"},
            components={"built": [("part", 0, 0), ("part", 300, 300)]},
        )
        self.assertEqual(measure_shapes.pair_score(TTFont(font), "built:whole"), 1.0)

    def test_a_glyph_the_reference_lacks_scores_zero(self):
        font = uniform(self.root / "font.ttf", SQUARE)
        partial = build_font(self.root / "partial.ttf", {"shape": SQUARE},
                             dict.fromkeys(LATIN[1:], "shape"))
        scores = self.scores(font, partial)
        self.assertEqual(scores[LATIN[0]], 0.0)
        self.assertEqual(scores[LATIN[1]], 1.0)

    def test_the_measured_font_must_have_the_whole_set(self):
        partial = build_font(self.root / "partial.ttf", {"shape": SQUARE},
                             dict.fromkeys(LATIN[1:], "shape"))
        code, _, err = self.run_script(partial, "--glyphs", "latin", "--against", partial)
        self.assertEqual(code, 2)
        self.assertIn("lacks: a", err)

    def test_slanted_and_thin_faces_are_not_references(self):
        font = uniform(self.root / "font.ttf", SQUARE)
        folder = self.root / "faces"
        folder.mkdir()
        uniform(folder / "one.ttf", SQUARE, style="Italic")
        uniform(folder / "two.ttf", SQUARE, style="Condensed")
        uniform(folder / "three.ttf", SQUARE, weight=100)
        uniform(folder / "four.ttf", ELL_MERGED, style="Light", weight=300)
        report = measure_shapes.measure(
            TTFont(font), measure_shapes.path_sources([folder]), LATIN)
        self.assertEqual([r.label for r in report.results], ["Probe Light"])
        self.assertEqual(report.skipped_styles, 3)

    def test_a_variable_reference_is_read_at_the_measured_weight(self):
        heavy = [RING[0], rectangle(225, 225, 375, 375, reverse=True)]
        font = uniform(self.root / "font.ttf", heavy, weight=900)
        variable = vary_counter(uniform(self.root / "variable.ttf", RING))
        report = measure_shapes.measure(
            TTFont(font), [measure_shapes.Source("Probe", variable)], LATIN)
        self.assertEqual(report.results[0].label, "Probe wght 700")
        self.assertEqual(report.results[0].mean, 1.0)

    def test_max_fails_only_over_the_score_and_names_the_reference(self):
        font = uniform(self.root / "font.ttf", RING)
        reference = uniform(self.root / "reference.ttf", SQUARE, style="Book")
        arguments = (font, "--glyphs", "latin", "--against", reference, "--max")
        self.assertEqual(self.run_script(*arguments, "0.8")[0], 0)
        code, out, err = self.run_script(*arguments, "0.7")
        self.assertEqual(code, 1)
        self.assertIn("0.750  Probe Book", out)
        self.assertIn("over 0.7: Probe Book", err)

    def test_pair_by_character_and_by_name(self):
        font = build_font(self.root / "font.ttf",
                          {"ring": RING, "uni0647.init": SQUARE}, {"o": "ring"})
        code, out, _ = self.run_script(font, "--pair", "o:uni0647.init")
        self.assertEqual(code, 0)
        self.assertIn("pair o:uni0647.init  0.750", out)
        self.assertEqual(self.run_script(font, "--pair", "o:ring", "--max", "0.9")[0], 1)
        self.assertEqual(self.run_script(font, "--pair", "o:missing")[0], 2)

    def test_a_missing_reference_file_is_reported(self):
        font = uniform(self.root / "font.ttf", SQUARE)
        listed = self.root / "list.json"
        listed.write_text(json.dumps({"latin": [
            {"name": "Here", "file": str(font)},
            {"name": "Gone", "file": str(self.root / "gone.ttf")},
        ]}))
        code, out, err = self.run_script(font, "--glyphs", "latin", "--references", listed)
        self.assertEqual(code, 0)
        self.assertIn("missing reference: Gone", out)
        self.assertIn("missing reference: Gone", err)

    def test_every_reference_missing_is_an_error(self):
        font = uniform(self.root / "font.ttf", SQUARE)
        code, _, err = self.run_script(
            font, "--glyphs", "latin", "--against", self.root / "gone.ttf")
        self.assertEqual(code, 2)
        self.assertIn("gone.ttf", err)

    def test_a_woff2_font_reads_as_its_outlines(self):
        font = uniform(self.root / "font.ttf", RING)
        woff2 = uniform(self.root / "font.woff2", RING, flavor="woff2")
        self.assertEqual(woff2.read_bytes()[:4], b"wOF2")
        self.assertEqual(set(self.scores(font, woff2).values()), {1.0})


if __name__ == "__main__":
    unittest.main()
