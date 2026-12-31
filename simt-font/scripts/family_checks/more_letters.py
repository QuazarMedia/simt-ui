"""The added Latin letters: what `check_design.py` cannot say for every family.

Read from the built fonts: Latin Extended-A is whole and the transliteration
letters are there, the marks stand where the composer puts them, the new letters
kern as their base letters do, the half rings are no quotes, and the dot below
hangs under a letter it has no precomposed form with.
"""
from __future__ import annotations

import unicodedata

import uharfbuzz as hb
from fontTools.ttLib import TTFont

from check_design import Check, FontSet, GlyphSet, bounds, name_of, polylines, runs
from latin import GAP, HUNG, STEM_CENTRED, stem_half
from latin_base import CAP, LATIN_CORE_CODEPOINTS, OVC
from measure_shapes import boxed, filled_cells, overlap

LATIN_EXTENDED_A = range(0x100, 0x180)
TRANSLITERATION = "ḤḥṢṣḌḍṬṭẒẓḎḏṮṯẖʾʿ"
DOT_BELOW = "\u0323"
# Letters the fonts have no precomposed form of with a dot below.
UNCOMPOSED = "qxp"
# A mark is centred within this, and its height nudged off a zone by no more.
CENTRE_SLACK = 2
HEIGHT_SLACK = 8
# The combining classes of a mark over a letter and of one under it.
ABOVE, BELOW = 230, 220
# Two signs a reader could take for each other share at most this much.
MOST_SHARED = 0.8
TOLD_APART = (("ʿ", "ʾ"), ("ʿ", "‘"), ("ʾ", "’"), ("ʿ", "’"), ("ʾ", "‘"))
# How far under the baseline a cedilla reaches at least.
CEDILLA_DEPTH = 150


def _added() -> list[str]:
    assigned = [chr(cp) for cp in LATIN_EXTENDED_A if unicodedata.name(chr(cp), "")]
    return assigned + list(TRANSLITERATION) + [DOT_BELOW]


def _centre(box: tuple[float, float, float, float]) -> float:
    return (box[0] + box[2]) / 2


def _shaped(hb_font: hb.Font, text: str) -> tuple[list[hb.GlyphInfo], list[hb.GlyphPosition]]:
    buffer = hb.Buffer()
    buffer.add_str(text)
    buffer.guess_segment_properties()
    hb.shape(hb_font, buffer)
    return buffer.glyph_infos, buffer.glyph_positions


def _misplaced(font: TTFont, glyphset: GlyphSet, ch: str, stem: float) -> str | None:
    """What is wrong with the mark of a composite letter, if anything."""
    glyf = font["glyf"]
    glyph = glyf[name_of(font, ch)]
    base_ch, mark_ch = unicodedata.normalize("NFD", ch)
    if not glyph.isComposite() or ord(mark_ch) not in font.getBestCmap():
        return None
    letter, mark = glyph.components
    lb = bounds(glyphset, letter.glyphName)
    mb = bounds(glyphset, mark.glyphName)
    dx, dy = mark.x - letter.x, mark.y - letter.y
    plain = "dotlessi" if base_ch == "i" and unicodedata.combining(mark_ch) == ABOVE else base_ch
    want = lb[0] + stem_half(plain, stem) if plain in STEM_CENTRED else _centre(lb)
    # the j's mark stands over its stem, which the tail leaves off centre
    if base_ch.lower() != "j" and abs(dx + _centre(mb) - want) > CENTRE_SLACK:
        return f"{ch} is off centre by {dx + _centre(mb) - want:.0f}"
    if mark.glyphName in HUNG:
        height = 0
    elif unicodedata.combining(mark_ch) == BELOW:
        height = min(0, lb[1]) - GAP
    else:
        height = lb[3] + GAP
    off = dy - height
    if abs(off) > HEIGHT_SLACK:
        return f"{ch} stands {off:.0f} from the composer's height"
    return None


def run(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        font, glyphset = built.font, built.glyphset
        cmap = font.getBestCmap()
        stem = font_set.family.weights[style]["W"]
        hb_font = hb.Font(hb.Face(hb.Blob.from_file_path(str(built.path))))

        missing = [f"U+{ord(ch):04X}" for ch in _added() if ord(ch) not in cmap]
        check(f"{style} Latin Extended-A is whole and the transliteration letters are there",
              not missing, ", ".join(missing))
        if missing:
            continue

        # the letters this module composes: the core ones are not its own
        accented = [ch for ch in _added() if ord(ch) not in LATIN_CORE_CODEPOINTS
                    and len(unicodedata.normalize("NFD", ch)) == 2]
        wrong = [fault for ch in accented
                 if (fault := _misplaced(font, glyphset, ch, stem))]
        check(f"{style} marks stand where the composer puts them", not wrong, ", ".join(wrong))

        def contours(ch: str) -> int:
            return len(polylines(glyphset, name_of(font, ch)))

        cedilla = {ch: (bounds(glyphset, name_of(font, ch))[1], contours(ch) - contours(plain))
                   for ch, plain in (("Ţ", "T"), ("ţ", "t"), ("Ț", "T"), ("ț", "t"))}
        check(f"{style} Ţ ţ hang a cedilla from the letter and Ț ț keep the comma apart",
              all(low < -CEDILLA_DEPTH for low, _ in cedilla.values())
              and [apart for _, apart in cedilla.values()] == [0, 0, 1, 1],
              ", ".join(f"{ch} {low:.0f} +{apart}" for ch, (low, apart) in cedilla.items()))

        def kern(left: str, right: str) -> int:
            positions = _shaped(hb_font, left + right)[1]
            return positions[0].x_advance - font["hmtx"][name_of(font, left)][0]

        loose = []
        for ch in accented:
            base = unicodedata.normalize("NFD", ch)[0]
            if kern(base, ".") and kern(ch, ".") != kern(base, "."):
                loose.append(f"{ch}. {kern(ch, '.')} not {kern(base, '.')}")
            if kern("T", base) < 0 and not kern("T", ch) < 0:
                loose.append(f"T{ch} {kern('T', ch)}")
        check(f"{style} the new letters kern as their base letters do", not loose, ", ".join(loose))

        def cells(ch: str) -> int:
            return filled_cells(boxed(polylines(glyphset, name_of(font, ch))))

        shared = {f"{a} {b}": overlap(cells(a), cells(b)) for a, b in TOLD_APART}
        check(f"{style} the half rings and the quotes share at most {MOST_SHARED}",
              max(shared.values()) <= MOST_SHARED,
              ", ".join(f"{pair} {v:.2f}" for pair, v in shared.items()))
        openings = {}
        for ch in "ʿʾ":
            name = name_of(font, ch)
            x0, y0, x1, y1 = bounds(glyphset, name)
            ink = runs(glyphset, name, (y0 + y1) / 2)
            left = ink[0][0] < x0 + (x1 - x0) / 4
            right = ink[-1][1] > x1 - (x1 - x0) / 4
            openings[ch] = (left, right, y1)
        check(f"{style} ʿ opens right and ʾ left, both from the capitals' height",
              [(o[0], o[1]) for o in openings.values()] == [(True, False), (False, True)]
              and all(abs(o[2] - CAP - OVC) <= HEIGHT_SLACK for o in openings.values()),
              ", ".join(f"{ch} top {o[2]:.0f}" for ch, o in openings.items()))

        hung = []
        for ch in UNCOMPOSED:
            infos, positions = _shaped(hb_font, ch + DOT_BELOW)
            names = [font.getGlyphName(info.codepoint) for info in infos]
            if len(names) != 2 or names[1] != name_of(font, DOT_BELOW):
                hung.append(f"{ch} shapes to {' '.join(names)}")
                continue
            letter, mark = (bounds(glyphset, name) for name in names)
            x = positions[0].x_advance + positions[1].x_offset + _centre(mark)
            top = positions[1].y_offset + mark[3]
            want = min(0, letter[1]) - GAP
            if abs(x - _centre(letter)) > CENTRE_SLACK or abs(top - want) > HEIGHT_SLACK:
                hung.append(f"{ch} has it {x - _centre(letter):.0f} off, {top:.0f} not {want:.0f}")
        check(f"{style} the dot below hangs under {' '.join(UNCOMPOSED)}", not hung,
              ", ".join(hung))
