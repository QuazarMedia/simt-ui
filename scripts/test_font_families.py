"""Behavior tests for the family records and the drawings a family replaces."""

import argparse
from dataclasses import replace
from pathlib import Path
import sys
import tempfile
import unittest
from unittest import mock


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "simt-font/sources"))
sys.path.insert(0, str(ROOT / "simt-font/scripts"))

import embed_specimen
import families

try:
    import arabic_build
    import latin
    import latin_lower
    from arabic_base import A
    from geom import bbox
    from latin_base import B
    from outline import finalize
except ImportError:
    latin = None


class FamilyRecordTests(unittest.TestCase):
    def test_unknown_family_is_an_error(self):
        with self.assertRaisesRegex(ValueError, "SimtDisplay"):
            families.family("Nowhere")

    def test_without_the_option_a_script_covers_every_family(self):
        parser = argparse.ArgumentParser()
        families.add_family_option(parser)
        chosen = families.chosen_families(parser.parse_args([]))
        self.assertEqual(list(chosen), list(families.FAMILIES.values()))

    def test_file_stems_and_sheets_do_not_collide(self):
        records = families.FAMILIES.values()
        self.assertEqual([record.id for record in records], list(families.FAMILIES))
        self.assertEqual(len({record.name for record in records}), len(records))
        self.assertEqual(len({record.sheet_prefix for record in records}), len(records))

    def test_drawings_are_handed_their_family_s_design(self):
        for record in families.FAMILIES.values():
            for style in record.styles:
                self.assertIs(record.params(style)["design"], record.design)


class SpecimenTests(unittest.TestCase):
    def test_a_page_that_lacks_a_face_of_a_family_is_refused(self):
        page = embed_specimen.PAGE.read_text()
        dropped = embed_specimen.BLOCK.search(page).group(0)
        name, weight = embed_specimen.face(dropped)
        with tempfile.TemporaryDirectory() as temporary:
            copy = Path(temporary) / "specimen.html"
            copy.write_text(page.replace(dropped, ""))
            with mock.patch.object(embed_specimen, "PAGE", copy):
                with self.assertRaisesRegex(SystemExit, f"missing: {name} {weight};"):
                    embed_specimen.main()


@unittest.skipUnless(latin is not None, "the font requirements are needed to draw")
class ReplacedDrawingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.params = families.family("SimtFont").params("Regular")

    def drawn(self, own):
        return {glyph.name: glyph for glyph in latin.build_latin(self.params, own)}

    def test_a_replaced_letter_carries_into_its_accented_forms(self):
        def wide_o(P):
            b = B(P)
            b.oval(300, 260, 300, 272)
            return b.fit("o", 0x6F, "O", "O")

        shared, own = self.drawn({}), self.drawn({"o": wide_o})
        self.assertGreater(own["o"].adv, shared["o"].adv)
        self.assertEqual(own["oacute"].adv, own["o"].adv)
        self.assertGreater(own["oe"].adv, shared["oe"].adv)
        self.assertEqual(own["n"].adv, shared["n"].adv)

    def test_a_name_no_glyph_has_is_an_error(self):
        with self.assertRaisesRegex(ValueError, "nosuchglyph"):
            self.drawn({"nosuchglyph": latin_lower.g_o})

    def test_a_drawing_must_return_the_glyph_it_replaces(self):
        with self.assertRaisesRegex(ValueError, "the drawing for n made o"):
            self.drawn({"n": latin_lower.g_o})

    def test_an_orbit_opens_at_the_upper_right_and_mirrored_in_arabic(self):
        def contours(pen, lean, *patch):
            b = pen(self.params)
            b.orbit(200, 200, 200, 200, 60, lean=lean)
            if patch:
                b.oval_arc(200, 200, 200, 200, *patch)
            return len(finalize(b.c))

        right, left = (0, 90), (90, 180)
        for pen, lean, side, other in ((B, 1, right, left), (A, -1, left, right)):
            self.assertEqual(contours(pen, lean), 1)
            self.assertEqual(contours(pen, lean, *other), 1)
            self.assertEqual(contours(pen, lean, *side), 2)   # closed: a ring and its counter

    def test_a_hamza_inside_a_letter_is_sized_apart_from_one_over_it(self):
        def height(over, size=None):
            design = replace(self.params["design"], arabic_hamza=over)
            a = A(dict(self.params, design=design))
            a.hamza(0, 0, size=size)
            _, y0, _, y1 = bbox(a.c)
            return y1 - y0

        plain = height(1.0)
        for larger in (height(1.5), height(1.0, size=1.5)):
            self.assertGreater(larger, 1.35 * plain)
            self.assertLess(larger, 1.5 * plain)   # the pen grows less
        self.assertEqual(height(1.5, size=1.0), plain)

    def test_arabic_drawings_are_replaced_by_name(self):
        own = arabic_build.drawings({"meem_family": latin_lower.g_o})
        self.assertIs(own.meem_family, latin_lower.g_o)
        self.assertIs(own.waw_family, arabic_build.waw_family)
        with self.assertRaisesRegex(ValueError, "no_such_family"):
            arabic_build.drawings({"no_such_family": latin_lower.g_o})


if __name__ == "__main__":
    unittest.main()
