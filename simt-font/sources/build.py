"""Build Simt fonts.

Usage: python3 build.py  ->  writes fonts to ./fonts/
"""

import os
import sys
import unicodedata
from fontTools.fontBuilder import FontBuilder
from fontTools.misc.timeTools import timestampSinceEpoch
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import newTable, TTFont
from fontTools.ttLib.tables.ttProgram import Program
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.otlLib.builder import buildStatTable

from clearance import clearance_pairs, eased_pairs, spaced_shapes
from geom import bbox, Contour, poly, shift
import latin
from latin import GAP, STEM_CENTRED, stem_half
from latin_base import Glyph, X, CAP, ZONES
from outline import draw_truetype, finalize

VERSION = "2.301"
FAMILY = "Simt Font"
PS_FAMILY = "SimtFont"
AUTHOR = "Said Elimam"
AUTHOR_URL = "https://saidelimam.com"
COPYRIGHT = (
    "Copyright 2026 The Simt Font Project Authors "
    "(https://github.com/QuazarMedia/simt-ui)"
)
LICENSE_DESCRIPTION = (
    "This Font Software is licensed under the SIL Open Font License, Version 1.1. "
    "This license is available with a FAQ at: https://openfontlicense.org"
)
LICENSE_URL = "https://openfontlicense.org"
SOURCE_DATE_EPOCH = int(os.environ.get("SOURCE_DATE_EPOCH", "1795737600"))
BUILD_TIMESTAMP = timestampSinceEpoch(SOURCE_DATE_EPOCH)

# One nib per weight: W is a vertical stem, H a horizontal stroke. sx widens
# a bolder design so its counters keep their room. sp is the spacing table:
# the sidebearing of a straight, round, diagonal or terminal side. Medium
# stands on the line from Regular to Bold, a third of the way as 500 is
# between 400 and 700, and SemiBold two thirds, rounded so that shared advances
# are whole units and the dot is an even number wider than the stem it is
# centred on: half a unit there rounds two ways and leaves a nick in the j.
# SemiBold's nib is a unit or two off its two thirds, W=122 and H=100, which
# leave slivers in the joins of the braces, ٢ and ٣ and a ripple in ª.
# Light goes the other way from Regular: a thinner nib in a slightly narrower
# design with more air around it.
WEIGHTS = {
    "Light": dict(W=62, H=52, dot=78, sx=0.98, wght=300, g=20, k=50,
                  sp=dict(S=64, O=43, V=14, T=33)),
    "Regular": dict(W=86, H=72, dot=100, sx=1.0, wght=400, g=22, k=62,
                    sp=dict(S=60, O=40, V=12, T=30)),
    "Medium": dict(W=104, H=86, dot=116, sx=1.024, wght=500, g=23, k=71,
                   sp=dict(S=57, O=38, V=11, T=28)),
    "SemiBold": dict(W=120, H=101, dot=134, sx=1.047, wght=600, g=25, k=79,
                     sp=dict(S=55, O=36, V=9, T=26)),
    "Bold": dict(W=140, H=114, dot=150, sx=1.07, wght=700, g=26, k=88,
                 sp=dict(S=52, O=34, V=8, T=24)),
}

TYPO_ASC, TYPO_DESC, TYPO_GAP = 980, -400, 0
WIN_ASC, WIN_DESC = 1100, 600


def notdef(P):
    W = 60
    c = poly((60, 0), (500, 0), (500, CAP), (60, CAP))
    inner = Contour(
        [
            (60 + W, W, True),
            (500 - W, W, True),
            (500 - W, CAP - W, True),
            (60 + W, CAP - W, True),
        ],
        hole=True,
    )
    return Glyph(".notdef", None, 560, c + [inner])


def collect(P, with_arabic=True):
    glyphs = [notdef(P)]
    glyphs += latin.build_latin(P)
    feats = ""
    if with_arabic:
        from arabic_build import build_arabic

        ag, feats = build_arabic(P)
        glyphs += ag
    # zero-width controls, and the line and paragraph separators
    for name, u in (
        ("uni200C", 0x200C),
        ("uni200D", 0x200D),
        ("uni200E", 0x200E),
        ("uni200F", 0x200F),
        ("uni2028", 0x2028),
        ("uni2029", 0x2029),
    ):
        glyphs.append(Glyph(name, u, 0))
    return glyphs, feats


def final_glyphs(style: str, with_arabic: bool = True) -> tuple[list[Glyph], str]:
    """Every glyph of a weight with its drawing merged into one clean outline."""
    glyphs, arabic_fea = collect(WEIGHTS[style], with_arabic)
    for g in glyphs:
        if g.contours and not g.components:
            g.contours = finalize(g.contours, ZONES)
    return glyphs, arabic_fea


def build(style, out_dir, with_arabic=True, extra_cmap=None):
    P = WEIGHTS[style]
    glyphs, arabic_fea = final_glyphs(style, with_arabic)
    order = [g.name for g in glyphs]
    assert len(order) == len(set(order)), [n for n in order if order.count(n) > 1]
    by = {g.name: g for g in glyphs}

    fb = FontBuilder(1000, isTTF=True)
    # Fixed timestamps keep rebuilds identical on one interpreter; compiled table
    # order can still change between Python versions for the same font content.
    fb.font["head"].created = BUILD_TIMESTAMP
    fb.font["head"].modified = BUILD_TIMESTAMP
    fb.setupGlyphOrder(order)
    cmap = {}
    for g in glyphs:
        for u in g.uni:
            cmap[u] = g.name
    if extra_cmap:
        cmap.update(extra_cmap)
    fb.setupCharacterMap(cmap)

    tt = {}
    for g in glyphs:
        pen = TTGlyphPen({n: None for n in order})
        if g.components:
            for cn, dx, dy in g.components:
                pen.addComponent(cn, (1, 0, 0, 1, dx, dy))
        else:
            draw_truetype(g.contours, pen)
        tt[g.name] = pen.glyph()
    fb.setupGlyf(tt)
    glyf = fb.font["glyf"]

    metrics = {}
    for name in order:
        gl = glyf[name]
        gl.recalcBounds(glyf)
        lsb = gl.xMin if hasattr(gl, "xMin") and (gl.numberOfContours != 0) else 0
        metrics[name] = (by[name].adv, lsb)
    fb.setupHorizontalMetrics(metrics)

    # vertical metrics: typo metrics drive line spacing (USE_TYPO_METRICS);
    # win metrics cover the real extremes so nothing clips on Windows.
    fb.setupHorizontalHeader(
        ascent=TYPO_ASC, descent=TYPO_DESC, lineGap=TYPO_GAP
    )  # hhea = typo: same line height on every platform

    is_bold = style == "Bold"
    # Name IDs 1 and 2 hold only Regular and Bold. Any other weight is the
    # Regular of a family of its own there, and names its place in this family
    # in IDs 16 and 17.
    style_linked = style in ("Regular", "Bold")
    psname = f"{PS_FAMILY}-{style}"
    typographic = {} if style_linked else {
        "typographicFamily": FAMILY,
        "typographicSubfamily": style,
    }
    fb.setupNameTable(
        {
            "copyright": COPYRIGHT,
            "familyName": FAMILY if style_linked else f"{FAMILY} {style}",
            "styleName": style if style_linked else "Regular",
            "uniqueFontIdentifier": f"{VERSION};NONE;{psname}",
            "fullName": f"{FAMILY} {style}",
            "version": f"Version {VERSION}",
            "psName": psname,
            "manufacturer": AUTHOR,
            "designer": AUTHOR,
            "designerURL": AUTHOR_URL,
            "vendorURL": AUTHOR_URL,
            "description": "Simt Font: a Latin and Arabic typeface on the theme of direction, compass and space.",
            "sampleText": "Simt \u0633\u0645\u062a",
            "licenseDescription": LICENSE_DESCRIPTION,
            "licenseInfoURL": LICENSE_URL,
            **typographic,
        }
    )
    fs_sel = 1 << 7  # USE_TYPO_METRICS
    fs_sel |= 1 << 8  # WWS: family and style names are weight/width/slope names
    fs_sel |= (1 << 5) if is_bold else (1 << 6)
    fb.setupOS2(
        version=4,
        usWeightClass=P["wght"],
        usWidthClass=5,
        fsType=0,
        achVendID="NONE",
        fsSelection=fs_sel,
        sTypoAscender=TYPO_ASC,
        sTypoDescender=TYPO_DESC,
        sTypoLineGap=TYPO_GAP,
        usWinAscent=WIN_ASC,
        usWinDescent=WIN_DESC,
        sxHeight=X,
        sCapHeight=CAP,
        usDefaultChar=0,
        usBreakChar=32,
        usMaxContext=3,
        panose={
            "bFamilyType": 2,
            "bSerifStyle": 11,
            "bWeight": 6 if not is_bold else 8,
            "bProportion": 3,
            "bContrast": 2,
            "bStrokeVariation": 2,
            "bArmStyle": 2,
            "bLetterForm": 2,
            "bMidline": 2,
            "bXHeight": 4,
        },
    )
    fb.font["OS/2"].usFirstCharIndex = min(cmap)
    fb.font["OS/2"].usLastCharIndex = min(max(cmap), 0xFFFF)
    # the scripts and code pages the character map really covers
    fb.font["OS/2"].recalcUnicodeRanges(fb.font)
    fb.font["OS/2"].recalcCodePageRanges(fb.font)
    fb.setupPost(keepGlyphNames=True, underlinePosition=-120, underlineThickness=60)
    fb.font["head"].macStyle = 1 if is_bold else 0
    fb.font["head"].fontRevision = float(VERSION)
    set_unhinted(fb.font)
    # meta: design / supported languages
    meta = newTable("meta")
    meta.data = {"dlng": "Latn, Arab", "slng": "Latn, Arab"}
    fb.font["meta"] = meta

    fea = features(glyphs, arabic_fea, P["W"], P["sp"]["O"])
    addOpenTypeFeaturesFromString(fb.font, fea)
    fix_mark_mark_anchors(fb.font)
    # STAT: this font's own place on the family's weight axis (a static
    # font names only its own, or Windows lists the weights twice), and upright
    weight = dict(value=P["wght"], name=style)
    if style == "Regular":
        weight.update(flags=0x2, linkedValue=WEIGHTS["Bold"]["wght"])
    buildStatTable(fb.font, [
        dict(tag="wght", name="Weight", values=[weight]),
        dict(tag="ital", name="Italic", values=[dict(value=0, name="Roman", flags=0x2)]),
    ], elidedFallbackName="Regular")
    if "ltag" in fb.font:
        del fb.font["ltag"]
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, f"{psname}.ttf")
    fb.save(path)
    return path, fea


def set_unhinted(font: TTFont) -> None:
    """What Google Fonts asks of an unhinted font (gftools fix-nonhinting):
    smooth it at every size, and keep thin strokes whole when rasterised."""
    gasp = newTable("gasp")
    gasp.gaspRange = {0xFFFF: 0x000F}
    font["gasp"] = gasp
    prep = newTable("prep")
    prep.program = Program()
    prep.program.fromAssembly(["PUSHW[]", "511", "SCANCTRL[]", "PUSHB[]", "4", "SCANTYPE[]"])
    font["prep"] = prep
    font["maxp"].maxStackElements = 1


def fix_mark_mark_anchors(font):
    """Hold a mark stacked on a Latin accent STACK_GAP above the accent's
    drawn top, measured on this weight's outline (Bold's accents are taller
    than the constants in LATIN_MARK_ANCHORS).

    Mark-to-mark aligns the attaching mark's anchor (Mark1, the foot it is
    drawn on, at 0) with the anchor the mark below holds out (Mark2): that one
    is set here. The Arabic harakat are drawn up from their anchor and hold
    theirs as compiled.
    """
    glyf = font["glyf"]
    for lookup in font["GPOS"].table.LookupList.Lookup:
        if lookup.LookupType != 6:
            continue
        for sub in lookup.SubTable:
            for name, record in zip(sub.Mark2Coverage.glyphs, sub.Mark2Array.Mark2Record):
                if name in LATIN_MARK_ANCHORS:
                    for anchor in record.Mark2Anchor:
                        if anchor:
                            anchor.YCoordinate = glyf[name].yMax + STACK_GAP


def features(glyphs, arabic_fea, W, clear):
    head = """languagesystem DFLT dflt;
languagesystem latn dflt;
languagesystem arab dflt;
languagesystem arab URD;
languagesystem arab FAR;
"""
    return head + latin_kerning(glyphs, clear) + latin_marks(glyphs, W) + arabic_fea + gdef(glyphs)


def gdef(glyphs: list[Glyph]) -> str:
    """One GDEF table for both scripts: Latin and Arabic letters, figures and
    signs are bases, lam-alef is a ligature with its caret between the two
    letters, and the Latin accents and Arabic harakat are marks. Without the
    Latin accents among the marks, a shaper takes them for letters and never
    stacks one mark on another."""
    bases = [g.name for g in glyphs if g.kind == "base" and (g.contours or g.components)]
    ligs = [g for g in glyphs if g.kind == "lig"]
    marks = [g.name for g in glyphs if g.kind in ("mark", "accent")]
    carets = "".join(f"  LigatureCaretByPos {g.name} {round(g.adv / 2)};\n" for g in ligs)
    return (f"@GDEF_base = [{' '.join(bases)}];\n@GDEF_lig = [{' '.join(g.name for g in ligs)}];\n"
            f"@GDEF_mark = [{' '.join(marks)}];\n"
            "table GDEF {\n  GlyphClassDef @GDEF_base, @GDEF_lig, @GDEF_mark, ;\n"
            f"{carets}}} GDEF;\n")


# Between an accent and a mark stacked on it: closer than a mark stands over
# its letter (GAP), so a stack stays compact.
STACK_GAP = 40

# The Latin marks above, with Regular's drawn tops; fix_mark_mark_anchors
# holds a stacked mark over each from this weight's own outline.
LATIN_MARK_ANCHORS = {
    "acutecomb": 150, "gravecomb": 150, "circumflexcomb": 172,
    "tildecomb": 120, "macroncomb": 121, "brevecomb": 150,
    "dotaccentcomb": 150, "dieresiscomb": 97, "ringcomb": 185,
    "hungarumlautcomb": 155, "caroncomb": 170,
}


# Soft-dotted letters, and what each becomes under a mark above it.
SOFT_DOTTED = {"i": "dotlessi", "j": "jdotless", "iogonek": "iogonek.dotless"}


def latin_marks(glyphs, W):
    by = {g.name: g for g in glyphs}

    def ink(g):
        if g.contours:
            return g.contours
        return [c for cn, dx, dy in g.components for c in shift(ink(by[cn]), dx, dy)]

    def anchor_x(g):
        """Where a mark centres over a letter: an accented letter's is its
        base letter's, so a second mark stacks over the first."""
        if g.components:
            cn, dx, _ = g.components[0]
            return anchor_x(by[cn]) + dx
        bb = bbox(g.contours)
        if g.name in STEM_CENTRED:
            # the stem's own centre, the same place the composer puts a mark on
            # these letters, so an attached mark and a precomposed one agree
            return bb[0] + stem_half(g.name, W)
        if g.name in ("J", "j", "jdotless"):
            return bb[2] - (bb[2] - bb[0]) * 0.08
        return (bb[0] + bb[2]) / 2

    top_marks = " ".join(LATIN_MARK_ANCHORS)
    soft = " ".join(n for n in SOFT_DOTTED if n in by)
    dotless = " ".join(SOFT_DOTTED[n] for n in SOFT_DOTTED if n in by)
    lines = [
        f"markClass {name} <anchor 0 0> @MC_top;"
        for name in LATIN_MARK_ANCHORS
    ]
    lines += [
        f"@LATIN_TOP = [{top_marks}];",
        "feature ccmp {",
        "  lookup soft_dotted {",
        f"    sub [{soft}]' @LATIN_TOP by [{dotless}];",
        "  } soft_dotted;",
        "} ccmp;",
    ]
    lines += ["feature mark {", "  script latn;"]
    for g in glyphs:
        latin_letter = any(unicodedata.name(chr(u), "").startswith("LATIN ") for u in g.uni)
        carries = latin_letter or g.name in SOFT_DOTTED.values() or 0x25CC in g.uni
        if not (g.contours or g.components) or not carries:
            continue
        # over an accented letter a mark stacks on the accent
        stacked = any(cn in LATIN_MARK_ANCHORS for cn, _, _ in g.components)
        top = bbox(ink(g))[3] + (STACK_GAP if stacked else GAP)
        lines.append(
            f"  pos base {g.name} <anchor {round(anchor_x(g))} {round(top)}> "
            "mark @MC_top;"
        )
    lines += ["} mark;", "feature mkmk {", "  script latn;"]
    for name, top in LATIN_MARK_ANCHORS.items():
        lines.append(
            f"  pos mark {name} <anchor 0 {top}> mark @MC_top;"
        )
    lines += ["} mkmk;"]
    return "\n".join(lines) + "\n"


# Least room a kern leaves between two inks: an accent under an overhanging
# capital comes this close and no closer.
KERN_CLEAR = 30


def kern_classes(glyphs: list[Glyph]) -> dict[str, list[str]]:
    """The kerning classes. An accented letter joins its base letter's, so Tā
    is set as tight as Ta."""
    groups = {
        "@K_T": "T",
        "@K_V": "VW",
        "@K_Y": "Y",
        "@K_A": "A",
        "@K_L": "L",
        "@K_F": "FP",
        "@K_lc_round": "acdegoqsœæ",
        "@K_lc_vy": "vwy",
        "@K_lc_rn": "mnpru",
        "@K_punct": ".,",
        "@K_O": "OCGQ",
    }
    base = {g.name: unicodedata.normalize("NFD", chr(g.uni[0]))[0] for g in glyphs if g.uni}
    return {k: [n for n, letter in base.items() if letter in v] for k, v in groups.items()}


def latin_kerning(glyphs: list[Glyph], clear: float) -> str:
    classes = kern_classes(glyphs)
    shapes = spaced_shapes(glyphs)
    out = [f"{name} = [{' '.join(members)}];" for name, members in classes.items()]
    pairs = [
        ("@K_T", "@K_lc_round", -70),
        ("@K_T", "@K_lc_rn", -50),
        ("@K_T", "@K_A", -55),
        ("@K_T", "@K_punct", -80),
        ("@K_V", "@K_lc_round", -45),
        ("@K_V", "@K_A", -45),
        ("@K_V", "@K_punct", -70),
        ("@K_Y", "@K_lc_round", -70),
        ("@K_Y", "@K_A", -55),
        ("@K_Y", "@K_punct", -80),
        ("@K_A", "@K_T", -55),
        ("@K_A", "@K_V", -45),
        ("@K_A", "@K_Y", -55),
        ("@K_A", "@K_lc_vy", -25),
        ("@K_L", "@K_T", -70),
        ("@K_L", "@K_V", -60),
        ("@K_L", "@K_Y", -70),
        ("@K_F", "@K_punct", -80),
        ("@K_F", "@K_A", -35),
        ("@K_lc_vy", "@K_punct", -50),
        ("@K_O", "@K_punct", -15),
    ]
    # glyph pairs ahead of the class pairs, so a pair's own room wins over its class
    own = {(a, b): v for a, b, v in eased_pairs(shapes, classes, pairs, KERN_CLEAR)}
    own.update({(a, b): v for a, b, v in clearance_pairs(shapes, clear)})
    body = "\n".join(f"  pos {a} {b} {v};" for a, b, v in [(*k, v) for k, v in own.items()] + pairs)
    return "\n".join(out) + f"\nfeature kern {{\n  script latn;\n{body}\n}} kern;\n"


if __name__ == "__main__":
    with_ar = "--latin-only" not in sys.argv
    ttf_dir = "fonts/ttf"
    woff_dir = "fonts/webfonts"
    os.makedirs(woff_dir, exist_ok=True)
    for style in WEIGHTS:
        p, fea = build(style, ttf_dir, with_arabic=with_ar)
        open(f"fonts/features-{style}.fea", "w").write(fea)
        print("built", p)

        f = TTFont(p, recalcTimestamp=False)
        f.flavor = "woff"
        woff = os.path.join(woff_dir, os.path.basename(p).replace(".ttf", ".woff"))
        f.save(woff)
        print("built", woff)
