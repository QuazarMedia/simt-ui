#!/usr/bin/env python3
"""Verify a simt-font release tag, its documented versions and its binaries.

The tag must name the project release in ``simt-font/NOTICE``, the versions
stated there must be those of every family in ``sources/families.py``, and an
optional comparison proves that the released binaries and a fresh rebuild carry the
same glyph order, metrics, names, class definitions and OpenType layout
content. Compiled table order depends on the build interpreter, so the
released bytes are pinned by ``checksums.sha256`` and the content is compared
here.
"""

from __future__ import annotations

import argparse
import importlib.util
import io
from pathlib import Path
import re
import sys
from types import ModuleType

MODULE = Path(__file__).resolve().parents[1]
RELEASE_STATEMENT = re.compile(r"^Project release ([0-9]+\.[0-9]+\.[0-9]+)\.[ \t]*$", re.MULTILINE)
FAMILY_STATEMENT = re.compile(r"^(.+): font software version ([0-9]+\.[0-9]+)[ \t]*$", re.MULTILINE)
OS2_FIELDS = (
    "sTypoAscender",
    "sTypoDescender",
    "sTypoLineGap",
    "usWinAscent",
    "usWinDescent",
    "usWeightClass",
    "fsSelection",
    "fsType",
    "achVendID",
    "usFirstCharIndex",
    "usLastCharIndex",
    "usMaxContext",
    "sxHeight",
    "sCapHeight",
    "ulUnicodeRange1",
    "ulUnicodeRange2",
    "ulUnicodeRange3",
    "ulUnicodeRange4",
    "ulCodePageRange1",
    "ulCodePageRange2",
)
failures = []


def check(label, ok, detail=""):
    status = "ok" if ok else "FAIL"
    print(f"  [{status}] {label}" + (f" — {detail}" if detail else ""))
    if not ok:
        failures.append(label)
    return ok


def load_families(module_dir: Path) -> ModuleType:
    """The family records of the module in `module_dir`, not of this one."""
    path = module_dir / "sources" / "families.py"
    spec = importlib.util.spec_from_file_location("release_families", path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module    # where its dataclasses look themselves up
    spec.loader.exec_module(module)
    return module


def documented_release(module_dir: Path) -> str | None:
    """The project release NOTICE states, or None on any failure."""
    notice = module_dir / "NOTICE"
    source = module_dir / "sources" / "families.py"
    if not check("NOTICE present", notice.is_file(), str(notice)):
        return None
    if not check("sources/families.py present", source.is_file(), str(source)):
        return None
    text = notice.read_text()
    statement = RELEASE_STATEMENT.search(text)
    if not check(
        "NOTICE states the project release",
        statement is not None,
        "" if statement else "expected 'Project release <x.y.z>.'",
    ):
        return None
    try:
        records = {family.name: family.version for family in load_families(module_dir).FAMILIES.values()}
    except Exception as error:  # noqa: BLE001 - report any record load failure
        check("sources/families.py declares the families", False, str(error))
        return None
    stated = FAMILY_STATEMENT.findall(text)
    before = len(failures)
    for name, version in stated:
        if check(f"{name} is a family of sources/families.py", name in records):
            check(
                f"{name} font software version matches the record",
                version == records[name],
                f"NOTICE {version}, families.py {records[name]}",
            )
    named = {name for name, _ in stated}
    for name in records:
        check(f"NOTICE states the font software version of {name}", name in named)
    return statement.group(1) if len(failures) == before else None


def table_xml(table, font):
    """Canonical XML of one OpenType subtable or table object."""
    from fontTools.misc.xmlWriter import XMLWriter

    buffer = io.BytesIO()
    writer = XMLWriter(buffer)
    writer.begintag("table")
    writer.newline()
    table.toXML(writer, font)
    writer.endtag("table")
    writer.newline()
    return buffer.getvalue().decode("utf-8", "replace")


def lookup_signature(lookup, font):
    """Every value a lookup carries, with subtable order removed."""
    mark_set = getattr(lookup, "MarkFilteringSet", None)
    return (
        lookup.LookupType,
        lookup.LookupFlag,
        -1 if mark_set is None else mark_set,
        tuple(sorted(table_xml(subtable, font) for subtable in lookup.SubTable)),
    )


def layout_signature(table, font):
    """Order-insensitive description of a GSUB or GPOS table."""
    feature_tags = [record.FeatureTag for record in table.FeatureList.FeatureRecord]
    lookups = table.LookupList.Lookup
    features = [
        (
            record.FeatureTag,
            tuple(sorted(lookup_signature(lookups[index], font) for index in record.Feature.LookupListIndex)),
        )
        for record in table.FeatureList.FeatureRecord
    ]
    scripts = []
    for record in table.ScriptList.ScriptRecord:
        languages = []
        if record.Script.DefaultLangSys is not None:
            languages.append(
                ("dflt", tuple(sorted(feature_tags[index] for index in record.Script.DefaultLangSys.FeatureIndex)))
            )
        for language in record.Script.LangSysRecord:
            languages.append(
                (
                    language.LangSysTag,
                    tuple(sorted(feature_tags[index] for index in language.LangSys.FeatureIndex)),
                )
            )
        scripts.append((record.ScriptTag, tuple(sorted(languages))))
    return {
        "features": sorted(features),
        "scripts": sorted(scripts),
        # every lookup, including those only a contextual lookup calls (ccmp's
        # dotless i and j), which no feature lists
        "lookups": sorted(lookup_signature(lookup, font) for lookup in lookups),
        "lookup_count": table.LookupList.LookupCount,
    }


def gdef_signature(font):
    if "GDEF" not in font:
        return None
    table = font["GDEF"].table
    result = {}
    for name in ("GlyphClassDef", "MarkAttachClassDef"):
        definition = getattr(table, name, None)
        result[name] = sorted(definition.classDefs.items()) if definition is not None else []
    marks = getattr(table, "MarkGlyphSetsDef", None)
    result["MarkGlyphSetsDef"] = [sorted(coverage.glyphs) for coverage in marks.Coverage] if marks is not None else []
    return result


def font_signature(path):
    """Everything a consumer can observe without rasterising an outline.

    ``check_ufo_sources.py`` compares the outlines themselves; this signature
    covers the values that shape a line of text, and the table order is
    irrelevant on purpose.
    """
    from fontTools.ttLib import TTFont

    font = TTFont(path, recalcTimestamp=False)
    try:
        order = font.getGlyphOrder()
        hmtx = font["hmtx"]
        os2 = font["OS/2"]
        post = font["post"]
        signature = {
            "glyph_order": order,
            "advances": [(name, hmtx[name]) for name in order],
            "cmap": sorted((code, name) for code, name in font.getBestCmap().items()),
            "names": sorted(
                (record.nameID, record.platformID, record.platEncID, record.langID, str(record))
                for record in font["name"].names
            ),
            "os2": {
                **{field: getattr(os2, field) for field in OS2_FIELDS},
                "panose": sorted(vars(os2.panose).items()),
            },
            "post": (post.italicAngle, post.underlinePosition, post.underlineThickness, post.isFixedPitch),
            "hhea": (font["hhea"].ascent, font["hhea"].descent, font["hhea"].lineGap),
            "head": (font["head"].unitsPerEm, font["head"].macStyle),
            "gdef": gdef_signature(font),
        }
        for tag in ("GSUB", "GPOS"):
            if tag in font:
                signature[tag] = layout_signature(font[tag].table, font)
        return signature
    finally:
        font.close()


def compare_fonts(released_root, rebuilt_root):
    """Prove the released binaries carry the same font as a fresh rebuild."""
    try:
        import fontTools  # noqa: F401
    except ImportError:
        check("fontTools is installed", False, "install simt-font/requirements.txt")
        return
    families = load_families(MODULE)
    for family in families.FAMILIES.values():
        for style in family.styles:
            stem = f"{family.id}-{style}"
            rebuilt = rebuilt_root / "ttf" / f"{stem}.ttf"
            if not check(f"rebuilt {stem} TTF present", rebuilt.is_file(), str(rebuilt)):
                continue
            try:
                rebuilt_signature = font_signature(rebuilt)
            except Exception as error:  # noqa: BLE001 - report any font parse failure
                check(f"rebuilt {stem} TTF reads", False, str(error))
                continue
            for relative in (
                Path("ttf") / f"{stem}.ttf",
                *(Path("webfonts") / f"{stem}.{flavor}" for flavor in families.WEB_FLAVORS),
            ):
                released = released_root / relative
                if not check(f"{relative} present", released.is_file(), str(released)):
                    continue
                try:
                    signature = font_signature(released)
                except Exception as error:  # noqa: BLE001 - report any font parse failure
                    check(f"{relative} reads", False, str(error))
                    continue
                differing = sorted(key for key in signature if signature[key] != rebuilt_signature[key])
                check(
                    f"{relative} matches the rebuilt {stem} font",
                    not differing,
                    ", ".join(differing),
                )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--module-dir",
        type=Path,
        default=MODULE,
        help="the simt-font module directory (default: %(default)s)",
    )
    parser.add_argument("--tag-version", required=True, help="the release tag version, for example 0.4.0")
    parser.add_argument(
        "--released-root",
        type=Path,
        help="the released fonts root that holds ttf/ and webfonts/",
    )
    parser.add_argument(
        "--rebuilt-root",
        type=Path,
        help="a freshly built fonts root that holds ttf/ and webfonts/",
    )
    args = parser.parse_args()
    if (args.released_root is None) != (args.rebuilt_root is None):
        parser.error("give --released-root and --rebuilt-root together")

    failures.clear()
    print("simt-font release check")
    project = documented_release(args.module_dir)
    if project:
        check(
            "tag version matches the project release",
            project == args.tag_version,
            f"tag {args.tag_version}, NOTICE {project}",
        )
    if args.released_root is not None:
        print()
        compare_fonts(args.released_root, args.rebuilt_root)
    print()
    if failures:
        print(f"FAILED: {len(failures)} check(s): " + "; ".join(failures))
        return 1
    print("PASS: the release tag and the fonts agree")
    return 0


if __name__ == "__main__":
    sys.exit(main())
