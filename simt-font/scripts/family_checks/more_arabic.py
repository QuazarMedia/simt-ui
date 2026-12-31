"""The Arabic characters Simt Display and Simt Text add, read from the built fonts.

- veh, the Tunisian gaf and ng take all four forms, each the body of the letter
  it comes from under or beside three dots that stand apart;
- ng stands no higher than kaf, and its dots keep off the small mark;
- words with them shape into the joined forms, and harakat stand clear;
- the rial and afghani signs reach the figures' height;
- the direction controls are empty and take no room.
"""
from __future__ import annotations

import uharfbuzz as hb

from arabic_marks import DIGIT
from check_design import (HAMZA_CLEARANCE, BuiltWeight, Check, FontSet, Point, bounds, gap_between,
                          outer_contours, polylines, runs)
from family_checks.text_arabic import DOT_ROUNDING, is_dot
from more_arabic import DIRECTION_CONTROLS

FORMS = ("", ".init", ".medi", ".fina")
ZWJ = "\u200d"
# Each new letter, and the letter whose body its forms have. Joined on, ng runs
# its base further than kaf to carry the dots: there only its height is kaf's.
BODIES = {"uni06A4": "uni0641", "uni06A8": "uni0642", "uni06AD": "uni0643"}
LONGER = ("uni06AD.init", "uni06AD.medi")
# The glyphs each word shapes to, in reading order.
WORDS = {
    "\u06a4\u064a\u062f\u064a\u0648": ("uni06A4.init", "uni064A.medi", "uni062F.fina", "uni064A.init",
                                       "uni0648.fina"),
    "\u06a8\u0641\u0635\u0629": ("uni06A8.init", "uni0641.medi", "uni0635.medi", "uni0629.fina"),
    "\u06ad\u0627\u062f\u064a\u0631": ("uni06AD.init", "uni0627.fina", "uni062F", "uni064A.init",
                                       "uni0631.fina"),
    "\u0646\u0627\u06a4\u064a\u062a": ("uni0646.init", "uni0627.fina", "uni06A4.init", "uni064A.medi",
                                       "uni062A.fina"),
}
HARAKAT = ("\u064e", "\u064f", "\u0650", "\u0651", "\u0652")    # fatha, damma, kasra, shadda, sukun
LETTER_GAP = 50             # least air between a dot and its letter; feh's own dot keeps over 60
SIGN_TOLERANCE = 8          # units a sign's top may stray from the figures', its cuts rounded
EDGE_TOLERANCE = 1          # units the afghani sign's right edge may stray, its curve rounded
RIAL_PIECES = 5             # reh, yeh joined to alef, lam and yeh's two dots


def shape(built: BuiltWeight, text: str) -> list[tuple[str, int, int]]:
    """The glyphs `text` shapes to, from the left, each with where it is put."""
    font = hb.Font(hb.Face(hb.Blob.from_file_path(str(built.path))))
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf)
    out, pen = [], 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        out.append((built.font.getGlyphName(info.codepoint), pen + pos.x_offset, pos.y_offset))
        pen += pos.x_advance
    return out


def span(piece: list[Point]) -> tuple[float, float]:
    """A piece's size, whatever its place."""
    xs, ys = [x for x, _ in piece], [y for _, y in piece]
    return max(xs) - min(xs), max(ys) - min(ys)


def closest(dots: list[list[Point]]) -> float:
    """The least gap between two of the dots."""
    return min(gap_between(a, b) for i, a in enumerate(dots) for b in dots[i + 1:])


def check_letters(built: BuiltWeight, style: str, cut: float, check: Check) -> None:
    glyphset = built.glyphset
    missing = [name + form for name in BODIES for form in FORMS if name + form not in glyphset]
    check(f"{style} veh, gaf and ng have four forms", not missing, ", ".join(missing))
    if missing:
        return
    other, dots_off, close = [], [], []
    as_theh = closest([p for p in outer_contours(glyphset, "uni062B") if is_dot(p, cut)])
    for name, body in BODIES.items():
        for form in FORMS:
            pieces = outer_contours(glyphset, name + form)
            of_body = slice(1, None) if name + form in LONGER else slice(None)
            if span(pieces[0])[of_body] != span(outer_contours(glyphset, body + form)[0])[of_body]:
                other.append(name + form)
            dots = [p for p in pieces[1:] if is_dot(p, cut)]
            if len(dots) != 3:
                dots_off.append(f"{name}{form} {len(dots)}/3")
                continue
            apart = closest(dots)
            off = min(gap_between(d, p) for d in dots for p in pieces if p not in dots)
            if apart < as_theh - DOT_ROUNDING or off < LETTER_GAP:
                close.append(f"{name}{form} {apart:.0f}/{off:.0f}")
    check(f"{style} veh, gaf and ng have the body of their letter", not other, ", ".join(other))
    check(f"{style} veh, gaf and ng carry three dots", not dots_off, ", ".join(dots_off))
    check(f"{style} their dots stand apart as theh's do, {LETTER_GAP} off the letter", not close,
          ", ".join(close))
    wrong = []
    for name in ("uni06AD", "uni06AD.fina"):
        pieces = outer_contours(glyphset, name)
        marks = [p for p in pieces[1:] if not is_dot(p, cut)]
        room = min((gap_between(m, pieces[0]) for m in marks), default=0.0)
        top = bounds(glyphset, name)[3]
        if len(marks) != 1 or room < HAMZA_CLEARANCE or top > bounds(glyphset, "uni0643")[3]:
            wrong.append(f"{name} mark {room:.0f} off, top {top:.0f}")
    check(f"{style} ng keeps kaf's mark clear by {HAMZA_CLEARANCE} and stands no higher than kaf",
          not wrong, ", ".join(wrong))


def check_words(built: BuiltWeight, style: str, check: Check) -> None:
    wrong = []
    for word, expected in WORDS.items():
        names = tuple(name for name, _, _ in shape(built, word))[::-1]
        if names != expected:
            wrong.append(f"{word}: {' '.join(names)}")
    check(f"{style} words with veh, gaf and ng shape into their joined forms", not wrong,
          "; ".join(wrong))


def check_harakat(built: BuiltWeight, style: str, check: Check) -> None:
    glyphset = built.glyphset
    bad = []
    for name in BODIES:
        letter = chr(int(name[3:], 16))
        for before, after in (("", ""), ("", ZWJ), (ZWJ, ZWJ), (ZWJ, "")):
            for mark in HARAKAT:
                # HarfBuzz sets the joiners as empty spaces
                shaped = [g for g in shape(built, before + letter + mark + after)
                          if g[0] != "space"]
                (on, x, y), (under, at, _) = sorted(shaped, key=lambda g: g[0].startswith("uni06A"))
                x0, y0, x1, y1 = bounds(glyphset, on)
                ink = [p for c in outer_contours(glyphset, under) for p in c
                       if x + x0 <= at + p[0] <= x + x1]
                above = y + (y0 + y1) / 2 > 0
                if any(p[1] >= y + y0 if above else p[1] <= y + y1 for p in ink):
                    bad.append(f"{under} {on}")
    check(f"{style} harakat stand clear of veh, gaf and ng", not bad, ", ".join(bad))


def check_signs(built: BuiltWeight, style: str, check: Check) -> None:
    glyphset = built.glyphset
    off = [f"{name} {bounds(glyphset, name)[3]:.0f}" for name in ("uniFDFC", "uni060B")
           if abs(bounds(glyphset, name)[3] - DIGIT) > SIGN_TOLERANCE]
    check(f"{style} the rial and afghani signs reach the figures' height", not off, ", ".join(off))
    pieces = len(outer_contours(glyphset, "uniFDFC"))
    check(f"{style} the rial sign is the word in its letters", pieces == RIAL_PIECES,
          f"{pieces} pieces")
    head = outer_contours(glyphset, "uni060B")
    foot = bounds(glyphset, "uni060B")[1]
    check(f"{style} the afghani sign is a dotted head on a hanging upright",
          len(head) == 2 and foot < 0, f"{len(head)} pieces, foot {foot:.0f}")
    counter = min((c for c in polylines(glyphset, "uni060B") if c not in head),
                  key=lambda c: min(x for x, _ in c))
    middle = (min(y for _, y in counter) + max(y for _, y in counter)) / 2
    edge = [runs(glyphset, "uni060B", y)[-1][1] for y in range(int(foot) + 1, int(middle) + 1)]
    check(f"{style} the afghani sign's loop runs straight on into its upright",
          max(edge) - min(edge) <= EDGE_TOLERANCE, f"{max(edge) - min(edge):.1f} off straight")
    cmap = built.font.getBestCmap()
    kept = [f"U+{u:04X}" for u in DIRECTION_CONTROLS
            if u not in cmap or built.font["hmtx"][cmap[u]][0]
            or outer_contours(glyphset, cmap[u])]
    check(f"{style} direction controls are empty and take no room", not kept, ", ".join(kept))


def run(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        check_letters(built, style, font_set.family.design.cut, check)
        check_words(built, style, check)
        check_harakat(built, style, check)
        check_signs(built, style, check)
