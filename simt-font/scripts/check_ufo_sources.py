#!/usr/bin/env python3
"""Verify that the editable UFO sources match the Simt TrueType fonts.

The UFOs hold cubic masters; each TTF glyph must be exactly what the build's
cubic-to-quadratic conversion makes of the UFO glyph.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import sys
from types import SimpleNamespace

from fontTools.designspaceLib import DesignSpaceDocument
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph as TTGlyph
from fontTools.ttLib.tables._g_l_y_f import table__g_l_y_f
from fontTools.ufoLib.glifLib import Glyph as GLIFGlyph
from fontTools.ufoLib import UFOReader

MODULE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(MODULE / "sources"))

from export_ufo import (  # noqa: E402
    glyph_unicodes,
    source_features,
    ufo_info,
)
from families import Family, add_family_option, chosen_families  # noqa: E402
from outline import CU2QU_MAX_ERR  # noqa: E402

DEFAULT_FONT_DIR = MODULE / "fonts" / "ttf"
DEFAULT_SOURCE_DIR = MODULE / "sources" / "ufo"
failures = []


def check(label, ok, detail=""):
    status = "ok" if ok else "FAIL"
    print(f"  [{status}] {label}" + (f" — {detail}" if detail else ""))
    if not ok:
        failures.append(label)


def check_designspace(family: Family, source_dir: Path) -> None:
    filename = f"{family.id}.designspace"
    path = source_dir / filename
    check(f"{filename} present", path.is_file())
    if not path.is_file():
        return
    try:
        document = DesignSpaceDocument.fromfile(path)
    except Exception as error:  # noqa: BLE001 - report any source parse failure
        check(f"{filename} parses", False, str(error))
        return

    check(f"{filename} parses", True)
    check("designspace has one Weight axis", len(document.axes) == 1)
    if len(document.axes) == 1:
        axis = document.axes[0]
        weights = [P["wght"] for P in family.weights.values()]
        check(
            "designspace Weight axis range",
            (axis.name, axis.tag, axis.minimum, axis.default, axis.maximum)
            == ("Weight", "wght", min(weights), 400, max(weights)),
        )
    check("designspace has one master per weight", len(document.sources) == len(family.weights))
    for style, P in family.weights.items():
        matches = [source for source in document.sources if source.styleName == style]
        check(f"designspace {style} master", len(matches) == 1)
        if len(matches) != 1:
            continue
        source = matches[0]
        expected_path = (source_dir / f"{family.id}-{style}.ufo").resolve()
        check(
            f"designspace {style} source path",
            source.path is not None and Path(source.path).resolve() == expected_path,
        )
        check(
            f"designspace {style} location",
            source.location == {"Weight": P["wght"]},
        )
        check(
            f"designspace {style} family",
            source.familyName == family.name,
        )


def glyph_key(glyph: TTGlyph, glyf: table__g_l_y_f) -> tuple:
    """What a TrueType glyph holds: its points, on-curve flags and contour
    ends, or its components and their offsets."""
    if glyph.isComposite():
        return ("components", [(c.glyphName, c.x, c.y) for c in glyph.components])
    if glyph.numberOfContours == 0:
        return ("empty",)
    coordinates, ends, flags = glyph.getCoordinates(glyf)
    return ("contours", list(coordinates), list(ends), [f & 1 for f in flags])


def converted(ufo_glyph: GLIFGlyph, order: list[str]) -> TTGlyph:
    """The TrueType glyph the build makes from a UFO glyph."""
    pen = TTGlyphPen({name: None for name in order})
    ufo_glyph.draw(Cu2QuPen(pen, CU2QU_MAX_ERR, reverse_direction=True))
    return pen.glyph()


def check_font(family: Family, style: str, font_dir: Path, source_dir: Path) -> None:
    font_path = font_dir / f"{family.id}-{style}.ttf"
    ufo_path = source_dir / f"{family.id}-{style}.ufo"
    check(f"{style} TTF present", font_path.is_file())
    check(f"{style} UFO present", ufo_path.is_dir())
    if not font_path.is_file() or not ufo_path.is_dir():
        return

    font = TTFont(font_path, recalcTimestamp=False)
    try:
        reader = UFOReader(ufo_path)
        check(f"{style} UFO format", reader.formatVersionTuple == (3, 0))
        glyph_set = reader.getGlyphSet()
        order = font.getGlyphOrder()
        ufo_order = list(glyph_set.keys())
        check(f"{style} glyph coverage", set(ufo_order) == set(order))
        check(
            f"{style} public.glyphOrder",
            reader.readLib().get("public.glyphOrder") == order,
        )

        expected_unicodes = glyph_unicodes(font)
        glyf = font["glyf"]
        width_mismatches = []
        unicode_mismatches = []
        outline_mismatches = []
        for glyph_name in order:
            if glyph_name not in glyph_set:
                continue
            glyph = glyph_set[glyph_name]
            # drawing loads the lazy UFO glyph, its advance and code points too
            actual = glyph_key(converted(glyph, order), glyf)
            if getattr(glyph, "width", 0) != font["hmtx"][glyph_name][0]:
                width_mismatches.append(glyph_name)
            if sorted(getattr(glyph, "unicodes", [])) != expected_unicodes[glyph_name]:
                unicode_mismatches.append(glyph_name)
            if actual != glyph_key(glyf[glyph_name], glyf):
                outline_mismatches.append(glyph_name)

        check(
            f"{style} glyph advances",
            not width_mismatches,
            ", ".join(width_mismatches[:10]),
        )
        check(
            f"{style} Unicode mappings",
            not unicode_mismatches,
            ", ".join(unicode_mismatches[:10]),
        )
        check(
            f"{style} cubic masters convert to the TrueType outlines",
            not outline_mismatches,
            ", ".join(outline_mismatches[:10]),
        )

        info = SimpleNamespace()
        reader.readInfo(info)
        expected_info = vars(ufo_info(font, style))
        metadata_mismatches = sorted(
            key
            for key, value in expected_info.items()
            if getattr(info, key, None) != value
        )
        check(
            f"{style} font metadata",
            not metadata_mismatches,
            ", ".join(metadata_mismatches),
        )
        features = reader.readFeatures()
        check(f"{style} OpenType feature source", features == source_features(family, style))
        print(
            f"  [ok] {style} source summary — {len(order)} glyphs, "
            f"{len(font.getBestCmap())} codepoints"
        )
    except Exception as error:  # noqa: BLE001 - report any source parse failure
        check(f"{style} UFO reads", False, str(error))
    finally:
        font.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    add_family_option(parser)
    parser.add_argument("--font-dir", type=Path, default=DEFAULT_FONT_DIR)
    parser.add_argument("--source-dir", type=Path, default=DEFAULT_SOURCE_DIR)
    args = parser.parse_args()

    for family in chosen_families(args):
        print(f"{family.name} editable source check")
        check_designspace(family, args.source_dir)
        for style in family.styles:
            check_font(family, style, args.font_dir, args.source_dir)
    print()
    if failures:
        print(f"FAILED: {len(failures)} check(s): " + "; ".join(failures))
        return 1
    print("PASS: all editable source checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
