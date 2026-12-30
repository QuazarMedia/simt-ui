#!/usr/bin/env python3
"""Export the Simt fonts' cubic outlines as editable UFO 3 sources.

The UFO masters hold the drawing itself: the finalized cubic contours the
TrueType fonts are converted from, so their points sit at the extremes and an
editor opens them with their curves intact. Names, metrics and metadata are
read back from the built TTFs so the two always agree.
"""

import argparse
from datetime import datetime, timezone
from pathlib import Path
import shutil
import sys
import tempfile
from types import SimpleNamespace

from fontTools.designspaceLib import (
    AxisDescriptor,
    DesignSpaceDocument,
    SourceDescriptor,
)
from fontTools.misc.timeTools import epoch_diff
from fontTools.ttLib import TTFont
from fontTools.ufoLib import UFOWriter
from fontTools.ufoLib.glifLib import Glyph

import build as font_build
from families import Family, add_family_option, chosen_families
from outline import draw_points as draw_contour_points

MODULE = Path(__file__).resolve().parents[1]
DEFAULT_FONT_DIR = MODULE / "fonts" / "ttf"
DEFAULT_SOURCE_DIR = MODULE / "sources" / "ufo"
PANOSE_ATTRIBUTES = (
    "bFamilyType",
    "bSerifStyle",
    "bWeight",
    "bProportion",
    "bContrast",
    "bStrokeVariation",
    "bArmStyle",
    "bLetterForm",
    "bMidline",
    "bXHeight",
)


def glyph_unicodes(font):
    unicodes = {name: [] for name in font.getGlyphOrder()}
    for codepoint, name in font.getBestCmap().items():
        unicodes[name].append(codepoint)
    for values in unicodes.values():
        values.sort()
    return unicodes


def name(font, name_id):
    return font["name"].getDebugName(name_id)


def set_bits(value, count):
    return [bit for bit in range(count) if value & (1 << bit)]


def ufo_info(font, style):
    head = font["head"]
    hhea = font["hhea"]
    os2 = font["OS/2"]
    post = font["post"]
    family = name(font, 16) or name(font, 1)
    version_major = int(head.fontRevision)
    created = datetime.fromtimestamp(head.created + epoch_diff, timezone.utc)
    return SimpleNamespace(
        familyName=family,
        styleName=name(font, 17) or name(font, 2),
        styleMapFamilyName=name(font, 1),
        styleMapStyleName="bold" if style == "Bold" else "regular",
        unitsPerEm=head.unitsPerEm,
        ascender=hhea.ascent,
        descender=hhea.descent,
        xHeight=os2.sxHeight,
        capHeight=os2.sCapHeight,
        copyright=name(font, 0),
        versionMajor=version_major,
        versionMinor=round((head.fontRevision - version_major) * 1000),
        postscriptFontName=name(font, 6),
        postscriptUnderlinePosition=post.underlinePosition,
        postscriptUnderlineThickness=post.underlineThickness,
        openTypeNameDesigner=name(font, 9),
        openTypeNameDesignerURL=name(font, 12),
        openTypeNameManufacturer=name(font, 8),
        openTypeNameManufacturerURL=name(font, 11),
        openTypeNameLicense=name(font, 13),
        openTypeNameLicenseURL=name(font, 14),
        openTypeNameDescription=name(font, 10),
        openTypeNameSampleText=name(font, 19),
        openTypeNameRecords=[
            {
                "nameID": record.nameID,
                "platformID": record.platformID,
                "encodingID": record.platEncID,
                "languageID": record.langID,
                "string": record.toUnicode(),
            }
            for record in font["name"].names
        ],
        openTypeOS2WeightClass=os2.usWeightClass,
        openTypeOS2WidthClass=os2.usWidthClass,
        openTypeOS2TypoAscender=os2.sTypoAscender,
        openTypeOS2TypoDescender=os2.sTypoDescender,
        openTypeOS2TypoLineGap=os2.sTypoLineGap,
        openTypeOS2WinAscent=os2.usWinAscent,
        openTypeOS2WinDescent=os2.usWinDescent,
        openTypeOS2VendorID=os2.achVendID,
        openTypeOS2FamilyClass=[os2.sFamilyClass >> 8, os2.sFamilyClass & 0xFF],
        openTypeOS2UnicodeRanges=set_bits(os2.ulUnicodeRange1, 32)
        + set_bits(os2.ulUnicodeRange2, 32)
        + set_bits(os2.ulUnicodeRange3, 32)
        + set_bits(os2.ulUnicodeRange4, 32),
        openTypeOS2CodePageRanges=set_bits(os2.ulCodePageRange1, 32)
        + set_bits(os2.ulCodePageRange2, 32),
        openTypeOS2Selection=[
            bit
            for bit in (1, 2, 3, 4, 7, 8, 9)
            if os2.fsSelection & (1 << bit)
        ],
        openTypeOS2Panose=[getattr(os2.panose, key) for key in PANOSE_ATTRIBUTES],
        openTypeHheaAscender=hhea.ascent,
        openTypeHheaDescender=hhea.descent,
        openTypeHheaLineGap=hhea.lineGap,
        openTypeHeadCreated=created.strftime("%Y/%m/%d %H:%M:%S"),
        openTypeHeadFlags=set_bits(head.flags, 14),
        openTypeHeadLowestRecPPEM=head.lowestRecPPEM,
    )


def source_features(family: Family, style: str) -> str:
    P = family.params(style)
    glyphs, arabic_features = font_build.collect(family, style)
    return font_build.features(glyphs, arabic_features, P["W"], P["sp"]["O"])


def export_font(font_path: Path, family: Family, style: str, ufo_path: Path) -> None:
    font = TTFont(font_path, recalcTimestamp=False)
    try:
        order = font.getGlyphOrder()
        unicodes = glyph_unicodes(font)
        drawn, _ = font_build.final_glyphs(family, style)
        by_name = {g.name: g for g in drawn}
        missing = [n for n in order if n not in by_name]
        if missing:
            raise ValueError(f"{style}: no drawing for {', '.join(missing[:10])}")
        writer = UFOWriter(ufo_path, formatVersion=3, fileCreator="org.simt.font")
        glyph_set = writer.getGlyphSet()
        for glyph_name in order:
            glyph = Glyph(glyph_name, glyph_set)
            glyph.width = font["hmtx"][glyph_name][0]
            glyph.unicodes = unicodes[glyph_name]
            source = by_name[glyph_name]

            def draw_points(point_pen, source=source):
                if source.components:
                    for component, dx, dy in source.components:
                        point_pen.addComponent(component, (1, 0, 0, 1, dx, dy))
                else:
                    draw_contour_points(source.contours, point_pen)

            glyph_set.writeGlyph(
                glyph_name, glyphObject=glyph, drawPointsFunc=draw_points
            )
        glyph_set.writeContents()
        writer.writeLayerContents()
        writer.writeInfo(ufo_info(font, style))
        writer.writeFeatures(source_features(family, style))
        writer.writeLib({"public.glyphOrder": order})
        writer.close()
    finally:
        font.close()


def write_designspace(family: Family, source_dir: Path) -> None:
    document = DesignSpaceDocument()
    axis = AxisDescriptor()
    axis.name = "Weight"
    axis.tag = "wght"
    axis.minimum = min(P["wght"] for P in family.weights.values())
    axis.default = 400
    axis.maximum = max(P["wght"] for P in family.weights.values())
    document.addAxis(axis)

    for style, P in family.weights.items():
        source = SourceDescriptor()
        source.filename = f"{family.id}-{style}.ufo"
        source.familyName = family.name
        source.styleName = style
        source.location = {"Weight": P["wght"]}
        source.copyInfo = style == "Regular"
        source.copyLib = style == "Regular"
        source.copyFeatures = style == "Regular"
        document.addSource(source)

    document.write(source_dir / f"{family.id}.designspace")


def export(family: Family, font_dir: Path, source_dir: Path) -> None:
    """Replace one family's masters in `source_dir`, leaving any other's."""
    font_dir = font_dir.resolve()
    source_dir = source_dir.resolve()
    for style in family.styles:
        if not (font_dir / f"{family.id}-{style}.ttf").is_file():
            raise FileNotFoundError(f"missing {font_dir / f'{family.id}-{style}.ttf'}")

    source_dir.mkdir(parents=True, exist_ok=True)
    temporary = Path(tempfile.mkdtemp(prefix=".simt-ufo-", dir=source_dir.parent))
    try:
        for style in family.styles:
            export_font(
                font_dir / f"{family.id}-{style}.ttf",
                family,
                style,
                temporary / f"{family.id}-{style}.ufo",
            )
        write_designspace(family, temporary)
        for old in source_dir.glob(f"{family.id}-*.ufo"):
            shutil.rmtree(old)
        for new in temporary.iterdir():
            new.replace(source_dir / new.name)
    finally:
        shutil.rmtree(temporary)

    for style in family.styles:
        print(f"exported {source_dir / f'{family.id}-{style}.ufo'}")
    print(f"exported {source_dir / f'{family.id}.designspace'}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    add_family_option(parser)
    parser.add_argument("--font-dir", type=Path, default=DEFAULT_FONT_DIR)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_SOURCE_DIR)
    args = parser.parse_args()
    try:
        for family in chosen_families(args):
            export(family, args.font_dir, args.output_dir)
    except (OSError, ValueError) as error:
        parser.exit(1, f"error: {error}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
