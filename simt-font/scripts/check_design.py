#!/usr/bin/env python3
"""Regression checks for Simt Font drawing and spacing invariants."""

import argparse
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


def check_acute_joins(font, glyphset, style):
    for cp in (0x3C, 0x3E, 0x5E):
        x0, y0, x1, y1, advance = metrics(font, glyphset, cp)
        check(
            f"{style} U+{cp:04X} acute-join envelope",
            x0 >= 8 and advance - x1 >= 8 and y1 <= 735,
            f"ink {x0:.0f},{y0:.0f}..{x1:.0f},{y1:.0f}; advance {advance}",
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
    expected = {0x32: (1, 0), 0x33: (3, -12), 0x34: (2, 0)}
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


def check_latin_spacing(font, glyphset, style):
    expected_advances = {
        0x57: 960 if style == "Regular" else 1027,
        0x58: 620 if style == "Regular" else 663,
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
        check_acute_joins(font, glyphset, style)
        check_latin_numerals(font, glyphset, style)
        check_arabic_digits(font, glyphset, style)
        check_arabic_nine_contours(font, glyphset, style)
        check_arabic_letter_forms(font, glyphset, style)
        check_arabic_spacing(font, glyphset, style)
    if failures:
        raise SystemExit(f"{len(failures)} design regression check(s) failed")
    print("All design regression checks passed.")


if __name__ == "__main__":
    main()
