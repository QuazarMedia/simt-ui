#!/usr/bin/env python3
"""Arabic shaping gate for the Simt fonts, read through HarfBuzz.

Shapes proof strings the way a browser would and checks what a reader sees:

- each letter takes its joining form, and lam-alef its ligature, in Arabic,
  Persian and Urdu alike: text shapes the same under each language;
- no two glyphs collide: dots, bowls and tails keep clear of the letters
  beside them, and every haraka keeps clear of all other ink, its own letter
  and the haraka it stacks on included. Joined neighbours share ink only at
  their joint.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from pathlib import Path
import sys

import pathops
import uharfbuzz as hb
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.ttGlyphSet import _TTGlyphSet as GlyphSet

MODULE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(MODULE / "sources"))

from families import Family, add_family_option, chosen_families  # noqa: E402

CLEAR = 12          # least room between two glyphs' ink, in font units
JOINT = 14          # half the width of the band two joined neighbours share
JOIN_TOP = 150      # the band runs from under the baseline to above the join stroke
NEAR = 4            # glyphs this many places apart are compared
LANGUAGES = ("ar", "fa", "ur")  # what a page may tag Arabic script text as

STRINGS = (
    "ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي ء ة ى",
    "ببب ججج ححح ععع ههه ككك للل ممم ننن سسس صصص ففف ققق ييي",
    "بسم الله الرحمن الرحيم — سمت السعيد في الطريق",
    "الخط العربي فن جميل يجمع بين الدقة والجمال، والحروف تتصل ببعضها على خط واحد.",
    "پ چ ژ ک گ ی لا لأ لإ لآ ؤ ئ إ أ آ ٠١٢٣٤٥٦٧٨٩ ، ؛ ؟",
    "بَ بِ بُ بّ بْ بً بٍ بٌ كُتُبٌ مُحَمَّدٌ عِلْمٌ قُرْآنٌ مَدْرَسَةٌ",
    "تثبيت يستثني نجيب جنح خبز فيض ضغط ظبي غيث قنينة شجيرة",
    "ثلاثة بيت نبي تين جيب ينبت بنت ثبت يثبت تنبيه",
    "آثار إثبات أثاث آتي لاتين الثبات آئب",
    "فيلم كتب مكتبة طبيب حبيب لجنة يجب نخبة عجيب غريب",
    "إسلام أحمد آمنة مؤمن سائل رئيس هيئة بيئة",
    "ريم زيت وين ربي زبيب وبين دين ذيل رنين",
    # Urdu, the dotless letters, alef wasla and the Moroccan gaf
    "ٹ ڈ ڑ ں ھ ہ ے ٮ ٯ ڡ ٱ ݣ ٹٹٹ ہہہ ھھھ ٮٮٮ ٯٯٯ ڡڡڡ ݣݣݣ بے ںں",
    "ٹماٹر ڈاکٹر لڑکا پہاڑ بڑی بڑے ہے ہیں یہ وہ کہا مہینہ بھائی گھر پھول ساتھ میں یہاں کے لئے۔",
    "ٱلرحمن ٱلْكتاب لٱ سلٱ ݣال حݣم نݣٱ بٖ نٛ م٘ طؕ ٱَ ہَ ھَ بےَ ٹَ ڈَ",
    "۰۱۲۳۴۵۶۷۸۹ ٥٠٪ ٥؉ ١٬٢٣٤٫٥٦ ١٢؍٢٠٢٦ ٭ ﴿بسم الله﴾",
    "\u25cc\u064e \u25cc\u0650 \u25cc\u0651 \u25cc\u0656 \u25cc\u0658 \u25cc\u0615 \u25cc\u06db",
    "o \u25cc\u0301 \u25cc\u0308 \u25cc\u0327",
    # Latin marks stacked on an accent, decomposed and on precomposed letters
    "i\u0307\u0301 i\u0307\u0300 i\u0307\u0303 \u0117\u0303 \u0116\u0301 \u016b\u0301 \u016a\u0303 a\u0301\u0302",
)

# text -> the glyphs it must shape to, in visual order (left to right)
FORMS = {
    "ببب": ["uni0628.fina", "uni0628.medi", "uni0628.init"],
    "ههه": ["uni0647.fina", "uni0647.medi", "uni0647.init"],
    "لا": ["uni0644_uni0627"],
    "سلام": ["uni0645", "uni0644_uni0627.fina", "uni0633.init"],
    "لأ": ["uni0644_uni0623"],
    "لٱ": ["uni0644_uni0671"],
    "ٹٹٹ": ["uni0679.fina", "uni0679.medi", "uni0679.init"],
    "ہہہ": ["uni06C1.fina", "uni06C1.medi", "uni06C1.init"],
    "ھھھ": ["uni06BE.fina", "uni06BE.medi", "uni06BE.init"],
    "ݣݣݣ": ["uni0763.fina", "uni0763.medi", "uni0763.init"],
    "بے": ["uni06D2.fina", "uni0628.init"],
    # Persian and Urdu words, with their own letters
    "پیچ": ["uni0686.fina", "uni06CC.medi", "uni067E.init"],
    "گژ": ["uni0698.fina", "uni06AF.init"],
    "ٹھیک": ["uni06A9.fina", "uni06CC.medi", "uni06BE.medi", "uni0679.init"],
    "لڑکی": ["uni06CC.fina", "uni06A9.init", "uni0691.fina", "uni0644.init"],
    "کہیں": ["uni06BA.fina", "uni06CC.medi", "uni06C1.medi", "uni06A9.init"],
    "بڈھے": ["uni06D2.fina", "uni06BE.init", "uni0688.fina", "uni0628.init"],
    # a soft-dotted letter loses its dot under a mark above it
    "j\u0303": ["jdotless", "tildecomb"],
    "\u012f\u0301": ["iogonek.dotless", "acutecomb"],
    "i\u0307\u0301": ["dotlessi", "dotaccentcomb", "acutecomb"],
}


@dataclass
class Placed:
    name: str
    mark: bool
    ink: pathops.Path
    left: int
    right: int


def shape(font: hb.Font, text: str, language: str) -> tuple[list[str], list[tuple[int, int, int, int]]]:
    """Glyph names and (pen x, advance, x offset, y offset) in visual order."""
    buf = hb.Buffer()
    buf.add_str(text)
    buf.language = language
    buf.guess_segment_properties()
    hb.shape(font, buf)
    names = [font.glyph_to_string(info.codepoint) for info in buf.glyph_infos]
    places, x = [], 0
    for pos in buf.glyph_positions:
        places.append((x, pos.x_advance, pos.x_offset, pos.y_offset))
        x += pos.x_advance
    return names, places


def ink(glyph_set: GlyphSet, name: str, dx: int, dy: int) -> pathops.Path:
    path = pathops.Path()
    # the glyph set lets the pen draw an accented letter's components
    glyph_set[name].draw(TransformPen(path.getPen(glyphSet=glyph_set), (1, 0, 0, 1, dx, dy)))
    return pathops.simplify(path, fix_winding=True)


def grown(path: pathops.Path, by: float) -> pathops.Path:
    edge = pathops.Path(path)
    edge.stroke(2 * by, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    edge.convertConicsToQuads()
    return pathops.op(path, edge, pathops.PathOp.UNION)


def band(x: float) -> pathops.Path:
    path = pathops.Path()
    pen = path.getPen()
    x0, x1 = x - JOINT - CLEAR, x + JOINT + CLEAR
    for p in ((x0, -12), (x1, -12), (x1, JOIN_TOP), (x0, JOIN_TOP)):
        (pen.lineTo if path.points else pen.moveTo)(p)
    pen.closePath()
    return path


def collisions(run: list[Placed]) -> list[str]:
    found = []
    for i, a in enumerate(run):
        near = grown(a.ink, CLEAR)
        for b in run[i + 1:i + 1 + NEAR]:
            hit = pathops.op(near, b.ink, pathops.PathOp.INTERSECTION)
            if not (a.mark or b.mark) and a.right == b.left:
                hit = pathops.op(hit, band(a.right), pathops.PathOp.DIFFERENCE)
            if abs(hit.area) > 2:
                x0, y0, _, _ = hit.bounds
                found.append(f"{a.name} and {b.name} at ({x0:.0f}, {y0:.0f})")
    return found


def check_style(family: Family, style: str, font_dir: Path) -> list[str]:
    path = font_dir / f"{family.id}-{style}.ttf"
    tt = TTFont(path)
    glyph_set = tt.getGlyphSet()
    classes = tt["GDEF"].table.GlyphClassDef.classDefs
    font = hb.Font(hb.Face(path.read_bytes()))
    problems = []
    first, *others = LANGUAGES
    for text, want in FORMS.items():
        for language in LANGUAGES:
            got, _ = shape(font, text, language)
            if got != want:
                problems.append(f"«{text}» in {language} shapes to {got}, not {want}")
    for text in STRINGS:
        names, places = shape(font, text, first)
        for language in others:
            if shape(font, text, language) != (names, places):
                problems.append(f"«{text[:20]}…» shapes differently in {language} than in {first}")
        run = []
        for name, (x, adv, dx, dy) in zip(names, places):
            run.append(Placed(name, classes.get(name) == 3, ink(glyph_set, name, x + dx, dy), x, x + adv))
        problems += [f"«{text[:20]}…»: {c}" for c in collisions(run)]
    tt.close()
    return problems


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    add_family_option(parser)
    parser.add_argument("--font-dir", type=Path, default=MODULE / "fonts" / "ttf")
    args = parser.parse_args()
    total = 0
    for family in chosen_families(args):
        print(f"{family.name} shaping check")
        for style in family.styles:
            problems = check_style(family, style, args.font_dir)
            total += len(problems)
            mark = "ok" if not problems else "FAIL"
            print(f"  [{mark}] {style}: {len(problems)} problem(s) in {len(STRINGS)} strings")
            for p in problems:
                print(f"      {p}")
    if total:
        print(f"\nFAILED: {total} shaping problem(s)")
        return 1
    print("\nPASS: joining forms shape, and nothing collides")
    return 0


if __name__ == "__main__":
    sys.exit(main())
