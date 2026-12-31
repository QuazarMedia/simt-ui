"""Behavior tests for the simt-font release check."""

from pathlib import Path
import contextlib
import importlib.util
import io
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "simt-font/scripts/check_release.py"
RELEASED = ROOT / "simt-font/fonts"

try:
    import fontTools  # noqa: F401
except ImportError:
    fontTools = None


def load_module():
    spec = importlib.util.spec_from_file_location("check_release", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


check_release = load_module()
SIMT_FONT = check_release.load_families(ROOT / "simt-font").family("SimtFont")


def quiet(function, *args):
    with contextlib.redirect_stdout(io.StringIO()):
        return function(*args)


RECORDS = {"Simt One": "1.100", "Simt Two": "2.000"}


def write_module(root, versions, release="Project release 0.4.0."):
    """A module whose NOTICE states `versions`, beside records of `RECORDS`."""
    (root / "sources").mkdir(parents=True)
    lines = [release] if release else []
    lines += [f"{name}: font software version {version}" for name, version in versions.items()]
    (root / "NOTICE").write_text("\n".join(["Simt", "", *lines, ""]))
    (root / "sources/families.py").write_text(
        "from types import SimpleNamespace\n\n"
        "FAMILIES = {name: SimpleNamespace(name=name, version=version)\n"
        f"            for name, version in {RECORDS!r}.items()}}\n"
    )


class ReleaseVersionTests(unittest.TestCase):
    def setUp(self):
        check_release.failures.clear()
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)

    def release_of(self, versions, **module):
        write_module(self.root, versions, **module)
        return quiet(check_release.documented_release, self.root)

    def test_matching_documented_versions_pass(self):
        self.assertEqual(self.release_of(RECORDS), "0.4.0")
        self.assertEqual(check_release.failures, [])

    def test_font_version_drift_names_the_family(self):
        self.assertIsNone(self.release_of(RECORDS | {"Simt Two": "2.001"}))
        self.assertEqual(check_release.failures, ["Simt Two font software version matches the record"])

    def test_missing_family_is_named(self):
        self.assertIsNone(self.release_of({"Simt One": "1.100"}))
        self.assertEqual(check_release.failures, ["NOTICE states the font software version of Simt Two"])

    def test_unknown_family_is_named(self):
        self.assertIsNone(self.release_of(RECORDS | {"Simt Three": "1.000"}))
        self.assertEqual(check_release.failures, ["Simt Three is a family of sources/families.py"])

    def test_missing_release_statement_fails(self):
        self.assertIsNone(self.release_of(RECORDS, release=None))
        self.assertEqual(check_release.failures, ["NOTICE states the project release"])

    def test_unreadable_records_fail(self):
        write_module(self.root, RECORDS)
        (self.root / "sources/families.py").write_text("VERSION = '1.100'\n")
        self.assertIsNone(quiet(check_release.documented_release, self.root))
        self.assertEqual(check_release.failures, ["sources/families.py declares the families"])


@unittest.skipUnless(fontTools is not None, "fontTools is needed to compare fonts")
class FontComparisonTests(unittest.TestCase):
    def setUp(self):
        check_release.failures.clear()

    def test_identical_roots_pass(self):
        quiet(check_release.compare_fonts, RELEASED, RELEASED)
        self.assertEqual(check_release.failures, [])

    def test_other_weight_is_reported(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / "ttf").mkdir()
            bold = (RELEASED / "ttf/SimtFont-Bold.ttf").read_bytes()
            for style in SIMT_FONT.styles:
                (root / "ttf" / f"SimtFont-{style}.ttf").write_bytes(bold)
            quiet(check_release.compare_fonts, RELEASED, root)
        self.assertTrue(
            any("SimtFont-Regular.ttf matches" in failure for failure in check_release.failures),
            check_release.failures,
        )

    def test_changed_post_value_is_reported(self):
        from fontTools.ttLib import TTFont

        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / "ttf").mkdir()
            for style in SIMT_FONT.styles:
                font = TTFont(RELEASED / f"ttf/SimtFont-{style}.ttf")
                try:
                    if style == "Regular":
                        font["post"].italicAngle += 5
                    font.save(root / "ttf" / f"SimtFont-{style}.ttf")
                finally:
                    font.close()
            quiet(check_release.compare_fonts, RELEASED, root)
        self.assertTrue(
            any("SimtFont-Regular.ttf matches" in failure for failure in check_release.failures),
            check_release.failures,
        )

    def test_changed_substitution_value_is_reported(self):
        from fontTools.ttLib import TTFont

        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / "ttf").mkdir()
            for style in SIMT_FONT.styles:
                font = TTFont(RELEASED / f"ttf/SimtFont-{style}.ttf")
                try:
                    if style == "Regular":
                        subtable = next(
                            subtable
                            for lookup in font["GSUB"].table.LookupList.Lookup
                            for subtable in lookup.SubTable
                            if hasattr(subtable, "mapping") and subtable.mapping
                        )
                        glyph = next(iter(subtable.mapping))
                        replacement = "space" if subtable.mapping[glyph] != "space" else ".notdef"
                        self.assertIn(replacement, font.getGlyphOrder())
                        subtable.mapping[glyph] = replacement
                    font.save(root / "ttf" / f"SimtFont-{style}.ttf")
                finally:
                    font.close()
            quiet(check_release.compare_fonts, RELEASED, root)
        self.assertTrue(
            any("SimtFont-Regular.ttf matches" in failure for failure in check_release.failures),
            check_release.failures,
        )


class CommandLineTests(unittest.TestCase):
    def test_one_sided_comparison_is_rejected(self):
        result = subprocess.run(
            [
                sys.executable,
                str(SCRIPT),
                "--tag-version",
                "0.10.2",
                "--released-root",
                str(RELEASED),
            ],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 2)
        self.assertIn("give --released-root and --rebuilt-root together", result.stderr)

    def test_current_tag_passes(self):
        result = subprocess.run(
            [sys.executable, str(SCRIPT), "--tag-version", "0.10.2"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("PASS: the release tag and the fonts agree", result.stdout)

    def test_wrong_tag_is_rejected(self):
        result = subprocess.run(
            [sys.executable, str(SCRIPT), "--tag-version", "2.301"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 1)
        self.assertIn("tag version matches the project release", result.stdout)


if __name__ == "__main__":
    unittest.main()
