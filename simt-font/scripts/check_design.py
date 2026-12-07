#!/usr/bin/env python3
"""Regression checks for Simt Font drawing and spacing invariants."""

import argparse
import math
import unicodedata
from pathlib import Path

from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont

MODULE = Path(__file__).resolve().parent.parent
STYLES = ("Regular", "Bold")
failures = []

def check(label, ok, detail=""):
    status = "ok" if ok else "FAIL"
    print(f"  [{status}] {label}" + (f" — {detail}" if detail else ""))
    if not ok:
        failures.append(label)


def metrics(font, glyphset, codepoint):
    name = font.getBestCmap()[codepoint]
    pen = BoundsPen(glyphset)
    glyphset[name].draw(pen)
    if pen.bounds is None:
        raise ValueError(f"{name} has no outline")
    x0, y0, x1, y1 = pen.bounds
    advance = font["hmtx"][name][0]
    return x0, y0, x1, y1, advance


class ContourPen(BasePen):
    def __init__(self, glyphset):
        super().__init__(glyphset)
        self.contours = []
        self.contour = []
        self.start = None

    def _moveTo(self, point):
        self.contour = [point]
        self.start = point

    def _lineTo(self, point):
        self.contour.append(point)

    def _qCurveToOne(self, control, endpoint):
        previous = self.contour[-1]
        for step in range(1, 9):
            t = step / 8
            u = 1 - t
            self.contour.append((
                u * u * previous[0] + 2 * u * t * control[0] + t * t * endpoint[0],
                u * u * previous[1] + 2 * u * t * control[1] + t * t * endpoint[1],
            ))

    def _closePath(self):
        if self.contour[-1] != self.start:
            self.contour.append(self.start)
        self.contours.append(self.contour)
        self.contour = []


def orientation(a, b, c):
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def segments_cross(a, b, c, d):
    return (
        orientation(a, b, c) * orientation(a, b, d) < 0
        and orientation(c, d, a) * orientation(c, d, b) < 0
    )


def contour_crossings(contours):
    crossings = 0
    for i, first in enumerate(contours):
        for j in range(i, len(contours)):
            second = contours[j]
            for a in range(len(first) - 1):
                for b in range(len(second) - 1):
                    if i == j and b <= a + 1:
                        continue
                    if segments_cross(first[a], first[a + 1], second[b], second[b + 1]):
                        crossings += 1
    return crossings


def check_quotes(font, glyphset, style):
    right = metrics(font, glyphset, 0x2019)
    left = metrics(font, glyphset, 0x2018)
    double_right = metrics(font, glyphset, 0x201D)
    double_left = metrics(font, glyphset, 0x201C)
    for label, a, b in (
        ("single", right, left),
        ("double", double_right, double_left),
    ):
        check(
            f"{style} {label} curly quotes share vertical position",
            abs(a[1] - b[1]) <= 1 and abs(a[3] - b[3]) <= 1,
            f"right {a[1]:.0f}..{a[3]:.0f}; left {b[1]:.0f}..{b[3]:.0f}",
        )
    for cp in (0x2018, 0x2019, 0x201C, 0x201D, 0x27, 0x22):
        x0, y0, x1, y1, advance = metrics(font, glyphset, cp)
        check(
            f"{style} U+{cp:04X} quote bounds",
            500 <= y0 and y1 <= 705 and x0 >= 8 and advance - x1 >= 8,
            f"ink {x0:.0f},{y0:.0f}..{x1:.0f},{y1:.0f}; advance {advance}",
        )


def check_arabic_digits(font, glyphset, style):
    expected_contours = {0x0662: 1, 0x0663: 2, 0x0664: 1, 0x0669: 2}
    for cp, contour_count in expected_contours.items():
        x0, y0, x1, y1, advance = metrics(font, glyphset, cp)
        name = font.getBestCmap()[cp]
        check(
            f"{style} U+{cp:04X} Arabic digit construction",
            font["glyf"][name].numberOfContours == contour_count,
            f"{font['glyf'][name].numberOfContours} contours; expected {contour_count}",
        )
        check(
            f"{style} U+{cp:04X} Arabic digit envelope",
            advance == 590 and -1 <= y0 and y1 <= 681,
            f"advance {advance}; vertical bounds {y0:.0f}..{y1:.0f}",
        )
        check(
            f"{style} U+{cp:04X} Arabic digit centering",
            abs(x0 - (advance - x1)) <= 8,
            f"side bearings {x0:.0f}/{advance - x1:.0f}",
        )


def check_arabic_nine_contours(font, glyphset, style):
    name = font.getBestCmap()[0x0669]
    pen = ContourPen(glyphset)
    glyphset[name].draw(pen)
    crossings = contour_crossings(pen.contours)
    check(
        f"{style} U+0669 Arabic digit contour intersections",
        crossings == 0,
        f"{crossings} crossings across {len(pen.contours)} contours",
    )


def check_arabic_letter_forms(font, glyphset, style):
    init_advance = 479 if style == "Regular" else 523
    medi_advance = 593 if style == "Regular" else 639
    for base, dot_count in (
        ("uni062C", 1),
        ("uni062D", 0),
        ("uni062E", 1),
        ("uni0686", 3),
    ):
        for suffix, advance, contour_count in (
            (".init", init_advance, 3),
            (".medi", medi_advance, 5),
        ):
            name = base + suffix
            check(
                f"{style} {name} calligraphic construction",
                font["glyf"][name].numberOfContours == contour_count + dot_count,
                f"{font['glyf'][name].numberOfContours} contours; "
                f"expected {contour_count + dot_count}",
            )
            check(
                f"{style} {name} joining advance",
                font["hmtx"][name][0] == advance,
                f"advance {font['hmtx'][name][0]}; expected {advance}",
            )

    head_top = 530 if style == "Regular" else 550
    for name in ("uni062D", "uni062D.init", "uni062D.medi", "uni062D.fina"):
        pen = BoundsPen(glyphset)
        glyphset[name].draw(pen)
        y0, y1 = pen.bounds[1], pen.bounds[3]
        check(
            f"{style} {name} shared hah head envelope",
            abs(y0) <= 1 if name.endswith((".init", ".medi")) else y0 < 0,
            f"vertical bounds {y0:.0f}..{y1:.0f}",
        )
        check(
            f"{style} {name} hah head height",
            abs(y1 - head_top) <= 1,
            f"head top {y1:.0f}; expected {head_top}",
        )

    top = (423, 638) if style == "Regular" else (442, 707)
    for name, contour_count, advance, head_top in (
        ("uni0639.fina", 7, 442 if style == "Regular" else 480, top[0]),
        ("uni063A.fina", 8, 442 if style == "Regular" else 480, top[1]),
    ):
        pen = BoundsPen(glyphset)
        glyphset[name].draw(pen)
        x0, y0, x1, y1 = pen.bounds
        check(
            f"{style} {name} bowl construction",
            font["glyf"][name].numberOfContours == contour_count,
            f"{font['glyf'][name].numberOfContours} contours; expected {contour_count}",
        )
        check(
            f"{style} {name} bowl envelope",
            x0 >= 0 and abs(y0 + 300) <= 1 and abs(y1 - head_top) <= 1
            and x1 <= advance + 14,
            f"ink {x0:.0f},{y0:.0f}..{x1:.0f},{y1:.0f}; advance {advance}",
        )


def check_centred(font, glyphset, style, cp, advance, label):
    x0, y0, x1, y1, got = metrics(font, glyphset, cp)
    offset = (x0 + x1) / 2 - got / 2
    check(
        f"{style} U+{cp:04X} {label} centred in its advance",
        abs(offset) <= 1 and got == advance,
        f"ink {x0:.0f}..{x1:.0f} in advance {got}; off centre {offset:+.1f}, expected {advance}",
    )


# Glyphs whose ink must sit centred in a fixed advance: (codepoint, Regular, Bold).
# The operator block belongs here as well as in `check_operator_advances`: its
# air is meant to follow its ink symmetrically, which is what decides that < and
# > keep 560/599 rather than being widened.
CENTRED_ADVANCES = (
    ("ellipsis", 0x2026, 712, 789),
    ("angle bracket", 0x3C, 560, 599),
    ("angle bracket", 0x3E, 560, 599),
    ("plus", 0x2B, 560, 599),
    ("minus", 0x2212, 560, 599),
    ("equals", 0x3D, 560, 599),
    ("multiply", 0xD7, 560, 599),
    ("divide", 0xF7, 560, 599),
    ("figure one", 0x31, 590, 631),
    ("Arabic-Indic six", 0x666, 590, 590),
    ("guillemet", 0xAB, 500, 535),
    ("guillemet", 0xBB, 500, 535),
    ("single guillemet", 0x2039, 400, 428),
    ("single guillemet", 0x203A, 400, 428),
)


def check_ink_centring(font, glyphset, style):
    # Each of these was drawn from a spine that is not the box's middle: the
    # ellipsis started on its left margin, the brackets carried the apex miter on
    # one side only, Bold's 1 sat 8.5 units right of centre and the Arabic-Indic
    # six 15/5 units left. The advances are fixed, so centring the ink cannot
    # change them and a redraw cannot drift back.
    for label, cp, regular, bold in CENTRED_ADVANCES:
        check_centred(font, glyphset, style, cp, regular if style == "Regular" else bold, label)


def check_bracket_hug(font, glyphset, style):
    """The square bracket keeps the same hug in both weights.

    The Regular's 270 advance gives 49/40; the Bold's thicker stem had pushed
    the mark 8.5 units left, so its 289 gave 35/43 and the hug moved to the
    outside. Nine units of hug, on the inside, wherever the advance lands.
    """
    for cp, label, side in ((0x5B, "bracketleft", 1), (0x5D, "bracketright", -1)):
        x0, _, x1, _, adv = metrics(font, glyphset, cp)
        outside, inside = (x0, adv - x1) if side > 0 else (adv - x1, x0)
        check(
            f"{style} U+{cp:04X} {label} hugs nine units inside",
            abs((outside - inside) - 9) <= 1,
            f"air {outside}/{inside} in advance {adv}, hug {outside - inside:+.1f}, expected +9",
        )


def check_ellipsis_dots(font, glyphset, style):
    """Equal air is not enough: the three dots also have to step evenly.

    A run centred as a whole with one dot out of place keeps 80/80 air and still
    reads lopsided, which is the shape this glyph had before.
    """
    name = font.getBestCmap()[0x2026]
    pen = ContourPen(glyphset)
    glyphset[name].draw(pen)
    centres = sorted((min(p[0] for p in c) + max(p[0] for p in c)) / 2 for c in pen.contours)
    gaps = [centres[i + 1] - centres[i] for i in range(len(centres) - 1)]
    check(
        f"{style} U+2026 ellipsis dots step evenly",
        len(centres) == 3 and max(gaps) - min(gaps) <= 1,
        f"centres {', '.join(f'{c:.1f}' for c in centres)}; "
        f"gaps {', '.join(f'{g:.1f}' for g in gaps)}",
    )


def check_acute_joins(font, glyphset, style):
    for cp in (0x3C, 0x3E, 0x5E):
        x0, y0, x1, y1, advance = metrics(font, glyphset, cp)
        check(
            f"{style} U+{cp:04X} acute-join envelope",
            x0 >= 8 and advance - x1 >= 8 and y1 <= 735,
            f"ink {x0:.0f},{y0:.0f}..{x1:.0f},{y1:.0f}; advance {advance}",
        )


# Every precomposed Latin letter must stand on its base letter's advance: the
# marks are drawn 176 units wide so they fit the narrowest base (i, 198), and a
# mark that outgrew its base would widen the glyph and break the spacing run.
# This is the property the narrow marks exist for, so it is checked for every
# accented letter rather than a list of names.
def check_operator_advances(font, glyphset, style):
    """The operator block shares one advance.

    Comparisons and arithmetic have to tabulate together, and keeping < and >
    at 560/599 instead of widening them rests on that being true.
    """
    advance = 560 if style == "Regular" else 599
    cmap = font.getBestCmap()
    off = []
    for cp in (0x2B, 0x2212, 0x3D, 0xD7, 0xF7, 0x3C, 0x3E):
        name = cmap.get(cp)
        if name is None:
            continue
        got = font["hmtx"][name][0]
        if got != advance:
            off.append(f"{chr(cp)} {got}")
    check(
        f"{style} operators share one advance",
        not off,
        ", ".join(off) or f"+ - = x / < > all at {advance}",
    )


def check_accent_advances(font, glyphset, style):
    cmap, hmtx = font.getBestCmap(), font["hmtx"]
    grown, outside = [], []
    for cp, name in sorted(cmap.items()):
        decomposed = unicodedata.normalize("NFD", chr(cp))
        if len(decomposed) != 2:
            continue
        base = decomposed[0]
        if not (base.isascii() and base.isalpha()) or ord(base) not in cmap:
            continue
        advance, base_advance = hmtx[name][0], hmtx[cmap[ord(base)]][0]
        if advance > base_advance:
            grown.append(f"{chr(cp)} {advance}>{base_advance}")
        x0, y0, x1, y1, _ = metrics(font, glyphset, cp)
        if x0 < 0 or x1 > base_advance:
            outside.append(f"{chr(cp)} ink {x0:.0f}..{x1:.0f}")
    check(
        f"{style} accented letters keep their base advance",
        not grown,
        ", ".join(grown) or "every accented letter keeps it",
    )
    check(
        f"{style} accented letters stay inside that advance",
        not outside,
        ", ".join(outside) or "no accent reaches past the advance",
    )


def check_attached_anchors(font, glyphset, style):
    """An attached mark must land where the same letter's composite has it.

    The composite records the composer's x as the accent component's
    translation, so the base anchor for that letter has to equal it: otherwise
    "I" + circumflex and "Î" disagree. And mark-over-mark has to attach at the
    lower mark's drawn top, or a stacked accent lands inside the mark below it.
    """
    cmap, glyf = font.getBestCmap(), font["glyf"]
    anchors, tops = {}, {}
    for lookup in font["GPOS"].table.LookupList.Lookup:
        if lookup.LookupType == 4:
            for sub in lookup.SubTable:
                for i, name in enumerate(sub.BaseCoverage.glyphs):
                    anchors[name] = sub.BaseArray.BaseRecord[i].BaseAnchor[0].XCoordinate
        elif lookup.LookupType == 6:
            for sub in lookup.SubTable:
                for i, record in enumerate(sub.Mark1Array.MarkRecord):
                    tops[sub.Mark1Coverage.glyphs[i]] = record.MarkAnchor.YCoordinate

    differ = []
    for base, accented in (("I", "Î"), ("i", "î"), ("l", "ľ"), ("t", "ť")):
        glyph = glyf[cmap[ord(accented)]]
        placed = [c.x for c in glyph.components if not c.glyphName.isascii()]
        if placed and anchors.get(base) != placed[0]:
            differ.append(f"{base} anchor {anchors.get(base)} not {placed[0]}")
    check(
        f"{style} attached marks land where the composite has them",
        not differ,
        ", ".join(differ) or "I i l t anchor on the composite's place",
    )

    def top(name):
        pen = BoundsPen(glyphset)
        glyphset[name].draw(pen)
        return pen.bounds[3]

    floating = [
        f"{name} {y} not {top(name):.1f}"
        for name, y in sorted(tops.items())
        if abs(y - top(name)) > 1
    ]
    check(
        f"{style} stacked marks sit on the mark below",
        not floating,
        ", ".join(floating) or f"{len(tops)} mark anchors at the drawn top",
    )


def check_arabic_spacing(font, glyphset, style):
    for base in ("uni062C", "uni062D", "uni062E", "uni0686"):
        for suffix in (".init", ".medi", ".fina"):
            name = base + suffix
            pen = BoundsPen(glyphset)
            glyphset[name].draw(pen)
            x0, y0, x1, y1 = pen.bounds
            advance = font["hmtx"][name][0]
            left_ok = suffix == ".fina" or x0 >= -8
            right_ok = x1 <= advance + 8
            check(
                f"{style} {name} joining clearance",
                left_ok and right_ok,
                f"ink {x0:.0f}..{x1:.0f}; advance {advance}",
            )
        name = base
        pen = BoundsPen(glyphset)
        glyphset[name].draw(pen)
        x0, y0, x1, y1 = pen.bounds
        advance = font["hmtx"][name][0]
        check(
            f"{style} {name} isolated clearance",
            x0 >= 0 and x1 <= advance,
            f"ink {x0:.0f}..{x1:.0f}; advance {advance}",
        )
    for name in ("uni0639", "uni0639.fina", "uni063A", "uni063A.fina"):
        pen = BoundsPen(glyphset)
        glyphset[name].draw(pen)
        x0, y0, x1, y1 = pen.bounds
        advance = font["hmtx"][name][0]
        check(
            f"{style} {name} bowl clearance",
            x0 >= 0 and x1 <= advance + 8,
            f"ink {x0:.0f}..{x1:.0f}; advance {advance}",
        )


def check_latin_numerals(font, glyphset, style):
    advance = 590 if style == "Regular" else 631
    for cp in range(0x30, 0x3A):
        name = font.getBestCmap()[cp]
        actual = font["hmtx"][name][0]
        check(
            f"{style} U+{cp:04X} tabular advance",
            actual == advance,
            f"advance {actual}; expected {advance}",
        )
    # the 3 is one continuous stroke (head, waist cusp and lower bowl joined),
    # so it is a single contour; the 2 and 4 stay as they were
    expected = {0x32: (1, 0), 0x33: (1, -12), 0x34: (2, 0)}
    for cp, (contour_count, bottom) in expected.items():
        x0, y0, x1, y1, actual = metrics(font, glyphset, cp)
        name = font.getBestCmap()[cp]
        check(
            f"{style} U+{cp:04X} Latin numeral construction",
            font["glyf"][name].numberOfContours == contour_count,
            f"{font['glyf'][name].numberOfContours} contours; expected {contour_count}",
        )
        check(
            f"{style} U+{cp:04X} Latin numeral envelope",
            abs(y0 - bottom) <= 1 and 691 <= y1 <= 694,
            f"vertical bounds {y0:.0f}..{y1:.0f}",
        )
        check(
            f"{style} U+{cp:04X} Latin numeral side bearings",
            x0 >= 20 and actual - x1 >= 20,
            f"side bearings {x0:.0f}/{actual - x1:.0f}",
        )
    # section sign: two bowls, each cut open on one side, so every end is a
    # distinct terminal with a white notch beside it. A thickened s has one
    # contour and no notch, and at x-height the bowls close up and read as an s
    cmap = font.getBestCmap()
    name = cmap[0x00A7]
    n = font["glyf"][name].numberOfContours
    check(f"{style} U+00A7 section sign construction", n == 2, f"{n} contours; expected 2 (two bowls)")
    x0, y0, x1, y1, adv = metrics(font, glyphset, 0x00A7)
    check(f"{style} U+00A7 section sign side bearings", x0 >= 14 and adv - x1 >= 14, f"side bearings {x0:.0f}/{adv - x1:.0f}")
    # the sign stands from under the baseline to the cap height
    _, _, _, cap, _ = metrics(font, glyphset, 0x48)
    check(f"{style} U+00A7 section sign height", y0 <= -40 and cap - 20 <= y1 <= cap + 12,
          f"y {y0:.0f}..{y1:.0f}, cap {cap:.0f}")
    sx0, sy0, sx1, sy1, _ = metrics(font, glyphset, 0x73)
    check(f"{style} U+00A7 section sign width", 0.85 <= (x1 - x0) / (sx1 - sx0) <= 1.1, f"width {x1 - x0:.0f} vs s {sx1 - sx0:.0f}")
    # a bowl is a band that reaches both sides of the sign and stays short: a
    # thickened s is one tall contour, and small corner blobs are neither wide
    pen = ContourPen(glyphset)
    glyphset[name].draw(pen)
    bowls, wide = [], True
    for contour in pen.contours:
        xs = [p[0] for p in contour]
        ys = [p[1] for p in contour]
        bowls.append((max(xs) - min(xs), max(ys) - min(ys), min(ys), max(ys)))
    wide = all(w >= 0.8 * (x1 - x0) for w, _, _, _ in bowls)
    short = all(0.4 * (y1 - y0) <= h <= 0.72 * (y1 - y0) for _, h, _, _ in bowls)
    check(f"{style} U+00A7 section sign bowls", wide and short,
          "widths " + "/".join(f"{w:.0f}" for w, _, _, _ in bowls) + f" of {x1 - x0:.0f}, "
          "heights " + "/".join(f"{h:.0f}" for _, h, _, _ in bowls) + f" of {y1 - y0:.0f}")
    waist = min(b[3] for b in bowls) - max(b[2] for b in bowls)
    check(f"{style} U+00A7 section sign waist", waist >= 40, f"bowls overlap by {waist:.0f}")
    # each bowl runs most of the way round its own centre, but not all of it:
    # a closed eight has no mouth, and a bracket is missing half its ring
    runs = []
    for contour in pen.contours:
        xs = [p[0] for p in contour]
        ys = [p[1] for p in contour]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        angles = sorted(math.atan2(p[1] - cy, p[0] - cx) for p in contour)
        mouth = max(b - a for a, b in zip(angles, angles[1:] + [angles[0] + 2 * math.pi]))
        runs.append(360 - math.degrees(mouth))
    check(f"{style} U+00A7 section sign bowl mouths", all(250 <= r <= 330 for r in runs),
          "bowls run " + "/".join(f"{r:.0f}°" for r in runs) + " of 360°")
    # three: one continuous contour, in the figure envelope
    name = cmap[0x33]
    n = font["glyf"][name].numberOfContours
    check(f"{style} U+0033 three is one contour", n == 1, f"{n} contours; expected 1")
    x0, y0, x1, y1, adv = metrics(font, glyphset, 0x33)
    check(f"{style} U+0033 three envelope", 691 <= y1 <= 694 and abs(y0 + 12) <= 1, f"vertical bounds {y0:.0f}..{y1:.0f}")
    # The waist doubles back exactly once, where the bar's two passes overlap into
    # one ribbon. Every extra self-crossing is what a bad junction leaves behind:
    # a broken tangent grows a miter spur, and a return tighter than half the
    # stroke folds the offset into a ledge. The waist that read as a Ʒ counted 6
    # crossings in Regular and 7 in Bold against this one.
    pen = ContourPen(glyphset)
    glyphset[name].draw(pen)
    crosses = contour_crossings(pen.contours)
    check(f"{style} U+0033 three waist doubles back once", crosses <= 1,
          f"{crosses} self-crossing(s); expected ≤ 1")
    hinted = bool(font["glyf"][name].flags[0] & 0x40)
    check(f"{style} U+0033 three overlap hint", (crosses > 0) == hinted,
          f"{crosses} self-crossing(s), OVERLAP_SIMPLE {'set' if hinted else 'clear'}")


def check_latin_spacing(font, glyphset, style):
    # W and X carry 30 and 31 units of bearing on each side, so their advances
    # are the drawn ink plus twice that; Y keeps its 17/17.
    expected_advances = {
        0x57: 963 if style == "Regular" else 1032,
        0x58: 663 if style == "Regular" else 703,
        0x59: 620 if style == "Regular" else 663,
    }
    for cp in (0x57, 0x58, 0x59, 0x0141, 0x0142, 0x012E, 0x012F):
        x0, y0, x1, y1, advance = metrics(font, glyphset, cp)
        check(
            f"{style} U+{cp:04X} Latin side bearings",
            x0 >= 8 and advance - x1 >= 8,
            f"ink {x0:.0f},{y0:.0f}..{x1:.0f},{y1:.0f}; advance {advance}",
        )
        if cp in expected_advances:
            check(
                f"{style} U+{cp:04X} Latin diagonal advance",
                advance == expected_advances[cp],
                f"advance {advance}; expected {expected_advances[cp]}",
            )


# Glyphs the advance-box check leaves alone: combining marks are zero-width
# by design, blanks and controls are not drawn, and the Arabic script joins
# contextually, so its shapes are allowed to overlap their neighbours.
UNCHECKED_CATEGORIES = ("Mn", "Mc", "Me", "Zs", "Zl", "Zp", "Cc", "Cf")
ARABIC_BLOCKS = (
    (0x0600, 0x06FF),
    (0x0750, 0x077F),
    (0x08A0, 0x08FF),
    (0xFB50, 0xFDFF),
    (0xFE70, 0xFEFF),
)


def checked_for_advance(codepoint):
    """True for every spacing glyph that stands on its own in running text.

    That is all letters in any script, punctuation, symbols and modifier
    letters such as U+02BC MODIFIER LETTER APOSTROPHE — not just what is ASCII
    or named LATIN.
    """
    if unicodedata.category(chr(codepoint)) in UNCHECKED_CATEGORIES:
        return False
    return not any(lo <= codepoint <= hi for lo, hi in ARABIC_BLOCKS)


def check_advance_box(font, glyphset, style):
    """Every spacing glyph has to draw inside its own advance.

    Ink outside the advance is a collision that tracking or kerning cannot
    repair, so it is checked for every glyph that is set next to its neighbours:
    letters, punctuation, symbols and modifier letters. Combining marks, blanks
    and the Arabic script are out of scope for the reasons above.
    """
    cmap = font.getBestCmap()
    glyf = font["glyf"]
    hmtx = font["hmtx"]
    bad = []
    for cp, name in sorted(cmap.items()):
        ch = chr(cp)
        if not checked_for_advance(cp):
            continue
        glyph = glyf[name]
        if glyph.numberOfContours == 0:
            continue
        glyph.recalcBounds(glyf)
        advance = hmtx[name][0]
        if glyph.xMin < 0 or glyph.xMax > advance:
            bad.append(f"{ch} {glyph.xMin}..{glyph.xMax}/{advance}")
    check(
        f"{style} ink stays inside its advance",
        not bad,
        ", ".join(bad) or "letters, punctuation, symbols and modifier letters",
    )


def check_r_leg(font, glyphset, style):
    """The R leg's horizontal cut must sit inside the bowl's ink, both edges.

    The leg springs from the bowl's bottom-right junction, and its cut is only
    hidden while the bowl covers it; the right margin was never asserted.
    """
    name = font.getBestCmap()[0x52]
    pen = ContourPen(glyphset)
    glyphset[name].draw(pen)
    cut_y = 300

    def span_at(contour, y):
        xs = []
        for (x0, y0), (x1, y1) in zip(contour, contour[1:]):
            if y0 == y1:
                if y == y0:
                    xs.extend((x0, x1))
            elif min(y0, y1) <= y <= max(y0, y1):
                xs.append(x0 + (y - y0) * (x1 - x0) / (y1 - y0))
        return (min(xs), max(xs)) if xs else None

    flat = [(a, b) for contour in pen.contours
            for a, b in zip(contour, contour[1:]) if a[1] == b[1] == cut_y]
    check(f"{style} U+0052 R leg cut present", len(flat) == 1,
          f"{len(flat)} horizontal edges at y={cut_y}; expected only the leg's cut")
    if len(flat) != 1:
        return
    lo, hi = sorted((flat[0][0][0], flat[0][1][0]))
    owner = next(contour for contour in pen.contours
                 if any(a[1] == b[1] == cut_y for a, b in zip(contour, contour[1:])))
    host = next((span for span in (span_at(contour, cut_y) for contour in pen.contours
                                   if contour is not owner)
                 if span and span[0] <= lo and hi <= span[1]), None)
    check(f"{style} U+0052 R leg cut inside the bowl", host is not None,
          f"cut {lo:.1f}-{hi:.1f} at y={cut_y}; bowl span "
          + (f"{host[0]:.1f}-{host[1]:.1f}, margins {lo - host[0]:.1f}/{host[1] - hi:.1f}"
             if host else "does not cover it"))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--font-dir",
        type=Path,
        default=MODULE / "fonts" / "ttf",
        help="directory containing SimtFont-Regular.ttf and SimtFont-Bold.ttf",
    )
    args = parser.parse_args()
    print("Simt Font design regression check")
    for style in STYLES:
        path = args.font_dir / f"SimtFont-{style}.ttf"
        if not path.is_file():
            check(f"{style} font present", False, str(path))
            continue
        font = TTFont(path)
        glyphset = font.getGlyphSet()
        check_quotes(font, glyphset, style)
        check_latin_spacing(font, glyphset, style)
        check_advance_box(font, glyphset, style)
        check_acute_joins(font, glyphset, style)
        check_ink_centring(font, glyphset, style)
        check_bracket_hug(font, glyphset, style)
        check_ellipsis_dots(font, glyphset, style)
        check_accent_advances(font, glyphset, style)
        check_attached_anchors(font, glyphset, style)
        check_operator_advances(font, glyphset, style)
        check_latin_numerals(font, glyphset, style)
        check_r_leg(font, glyphset, style)
        check_arabic_digits(font, glyphset, style)
        check_arabic_nine_contours(font, glyphset, style)
        check_arabic_letter_forms(font, glyphset, style)
        check_arabic_spacing(font, glyphset, style)
    if failures:
        raise SystemExit(f"{len(failures)} design regression check(s) failed")
    print("All design regression checks passed.")


if __name__ == "__main__":
    main()
