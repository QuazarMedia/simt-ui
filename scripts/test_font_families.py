"""Behavior tests for the family records and the drawings a family replaces."""

import argparse
from dataclasses import replace
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest import mock


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "simt-font/sources"))
sys.path.insert(0, str(ROOT / "simt-font/scripts"))

import embed_specimen
import families

try:
    import arabic
    import arabic_build
    import arabic_pair
    import build
    import display_arabic
    import text_arabic
    import latin
    import latin_lower
    from arabic_base import A
    from geom import bbox
    from latin_base import B, Glyph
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

    def test_only_the_pair_adds_characters_and_from_the_same_modules(self):
        single = families.family("SimtFont")
        self.assertEqual((single.more_latin, single.more_arabic, single.modules), ((), None, ()))
        display, text = families.family("SimtDisplay"), families.family("SimtText")
        self.assertEqual((display.more_latin, display.more_arabic), (text.more_latin, text.more_arabic))
        self.assertLessEqual({*display.more_latin, display.more_arabic}, set(display.modules))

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

    def designed(self, **changes):
        return dict(self.params, design=replace(self.params["design"], **changes))

    def test_a_family_sets_how_high_the_short_uprights_stand(self):
        def height(share):
            tooth = arabic.tooth_forms(self.designed(arabic_teeth=share), "tooth")["init"]
            return bbox(tooth.contours)[3]

        self.assertAlmostEqual(height(0.8), 0.8 * height(1.0), delta=12)

    def test_a_family_sets_how_deep_the_bowls_hang(self):
        for depth in (-250, -212):
            noon = arabic.noon_family(self.designed(arabic_bowl=depth), "noon", 0x646, dot=False)["isol"]
            self.assertAlmostEqual(bbox(noon.contours)[1], depth, delta=2)

    def test_three_dots_can_grow_less_than_one_with_the_weight(self):
        bold = families.family("SimtFont").params("Bold")

        def dot_width(params, n, share):
            a = A(dict(params, design=replace(params["design"], arabic_three_dots=share)))
            a.dots(n, 0, 0)
            x0, _, x1, _ = bbox([a.c[0]])
            return x1 - x0

        self.assertLess(dot_width(bold, 3, 0.5), dot_width(bold, 3, 0.0))
        self.assertGreater(dot_width(bold, 3, 0.5), dot_width(self.params, 3, 0.5))
        self.assertEqual(dot_width(self.params, 3, 0.5), dot_width(self.params, 3, 0.0))
        self.assertEqual(dot_width(bold, 1, 0.5), dot_width(bold, 1, 0.0))

    def test_a_family_sets_the_room_beside_an_upright(self):
        spacing = self.params["sp"]
        for share in (0.75, 1.1):
            a = A(self.designed(arabic_side=share))
            self.assertEqual(a.side("S"), spacing["S"] * share)
            self.assertEqual(a.side("O"), spacing["O"])

    def test_the_pair_s_hah_is_shorter_only_where_it_ends_a_word(self):
        params = families.family("SimtDisplay").params("Regular")
        shared = arabic.hah_family(params, "hah", 0x62D)
        own = arabic_pair.hah_family(params, "hah", 0x62D)
        for form in ("isol", "fina"):
            self.assertLess(own[form].adv, shared[form].adv)
        for form in ("init", "medi"):
            self.assertEqual([c.pts for c in own[form].contours], [c.pts for c in shared[form].contours])

    def test_both_families_of_the_pair_draw_its_shared_shapes(self):
        for module in (display_arabic, text_arabic):
            drawn = arabic_build.drawings(module.GLYPHS)
            for name in arabic_pair.GLYPHS:
                self.assertIsNot(getattr(drawn, name), getattr(arabic_build, name))

    def test_arabic_drawings_are_replaced_by_name(self):
        own = arabic_build.drawings({"meem_family": latin_lower.g_o})
        self.assertIs(own.meem_family, latin_lower.g_o)
        self.assertIs(own.waw_family, arabic_build.waw_family)
        with self.assertRaisesRegex(ValueError, "no_such_family"):
            arabic_build.drawings({"no_such_family": latin_lower.g_o})


@unittest.skipUnless(latin is not None, "the font requirements are needed to draw")
class AddedCharacterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.record = families.family("SimtText")
        cls.params = cls.record.params("Regular")
        cls.shared = latin.build_latin(cls.params)
        cls.by = {glyph.name: glyph for glyph in cls.shared}

    def collect_with(self, *added):
        module = SimpleNamespace(glyphs=lambda P, by: list(added))
        with mock.patch.dict(sys.modules, {"fake_more": module}):
            record = replace(self.record, more_latin=("fake_more",), more_arabic=None)
            return build.collect(record, "Regular", with_arabic=False)[0]

    def test_added_glyphs_follow_the_shared_ones_and_see_those_before_them(self):
        def first(P, by):
            return [Glyph("first", 0xE000, by["o"].adv)]

        def second(P, by):
            return [Glyph("second", 0xE001, by["first"].adv)]

        drawn = latin.build_latin(self.params, more=(first, second))
        self.assertEqual([g.name for g in drawn],
                         [g.name for g in self.shared] + ["first", "second"])
        self.assertEqual(drawn[-1].adv, self.by["o"].adv)

    def test_a_name_or_a_code_point_drawn_twice_is_refused(self):
        with self.assertRaisesRegex(ValueError, "glyph name drawn twice: o$"):
            self.collect_with(Glyph("o", 0xE000, 100))
        with self.assertRaisesRegex(ValueError, r"code point drawn twice: U\+006F$"):
            self.collect_with(Glyph("other", 0x6F, 100))

    def test_a_code_point_outside_the_core_set_is_composed(self):
        (omacron,) = latin.compose(self.params, self.by, [0x14D])
        self.assertEqual((omacron.name, omacron.uni), ("omacron", [0x14D]))
        self.assertEqual([part for part, _, _ in omacron.components], ["o", "macroncomb"])
        with self.assertRaisesRegex(ValueError, r"U\+006F"):
            latin.compose(self.params, self.by, [0x6F])

    def test_a_mark_a_module_brings_composes_and_attaches_under_a_letter(self):
        dot = latin.acc(self.params, "dotbelowcomb", 0x323,
                        lambda b: b.dot(0, -b.P["dot"] / 2, b.P["dot"]))
        dot.anchors = {"where": "bottom"}
        by = {**self.by, dot.name: dot}
        for letter, base in zip(latin.compose(self.params, by, [0x1E24, 0x1EF5]), "Hy"):
            mark, _, dy = letter.components[1]
            self.assertEqual(mark, dot.name)
            self.assertLess(dy, bbox(self.by[base].contours)[1])
        self.assertIn("@MC_below", build.latin_marks([*self.shared, dot], self.params["W"]))
        self.assertNotIn("@MC_below", build.latin_marks(self.shared, self.params["W"]))

    def test_a_bar_below_hangs_clear_of_its_letter(self):
        (hbar,) = latin.compose(self.params, self.by, [0x1E96])
        self.assertLess(hbar.components[1][2], 0)


if __name__ == "__main__":
    unittest.main()
