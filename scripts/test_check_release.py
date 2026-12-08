"""Behavior tests for the Simt Font release check."""

from pathlib import Path
import contextlib
import importlib.util
import io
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


def quiet(function, *args):
    with contextlib.redirect_stdout(io.StringIO()):
        return function(*args)


def write_module(root, statement, version):
    (root / "sources").mkdir(parents=True)
    notice = "Simt Font\n"
    if statement is not None:
        notice += f"\n{statement}\n"
    (root / "NOTICE").write_text(notice)
    (root / "sources/build.py").write_text(f'VERSION = "{version}"\n')


class ReleaseVersionTests(unittest.TestCase):
    def setUp(self):
        check_release.failures.clear()
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)

    def test_matching_documented_versions_pass(self):
        write_module(
            self.root,
            "Project release 0.4.0 uses font software version 1.100.",
            "1.100",
        )
        result = quiet(check_release.documented_versions, self.root)
        self.assertEqual(result, ("0.4.0", "1.100"))
        self.assertEqual(check_release.failures, [])

    def test_font_version_drift_fails(self):
        write_module(
            self.root,
            "Project release 0.4.0 uses font software version 1.100.",
            "1.101",
        )
        quiet(check_release.documented_versions, self.root)
        self.assertIn("NOTICE font software version matches VERSION", check_release.failures)

    def test_missing_statement_fails(self):
        write_module(self.root, None, "1.100")
        self.assertIsNone(quiet(check_release.documented_versions, self.root))
        self.assertIn(
            "NOTICE states the project release and font software version",
            check_release.failures,
        )

    def test_unreadable_version_fails(self):
        write_module(
            self.root,
            "Project release 0.4.0 uses font software version 1.100.",
            "1.100",
        )
        (self.root / "sources/build.py").write_text("VERSION = '1.100'\n")
        self.assertIsNone(quiet(check_release.documented_versions, self.root))
        self.assertIn("sources/build.py declares VERSION", check_release.failures)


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
            for name in ("SimtFont-Regular.ttf", "SimtFont-Bold.ttf"):
                (root / "ttf" / name).write_bytes(bold)
            quiet(check_release.compare_fonts, RELEASED, root)
        self.assertTrue(
            any("SimtFont-Regular.ttf matches" in failure for failure in check_release.failures),
            check_release.failures,
        )


if __name__ == "__main__":
    unittest.main()
