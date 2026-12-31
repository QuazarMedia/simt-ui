"""Rules of shape every family keeps, read from the built fonts:

- a kaf with three dots, alone or joined, carries each dot as a piece of its
  own that stands off the letter;
- j and dotless j enter with the bearing cut of dotless i, with no step in it.
"""
from __future__ import annotations

from check_design import Check, FontSet, GlyphSet, Point, forms_of, gap_between, outer_contours
from family_checks.text_arabic import is_dot

THREE_DOT_KAFS = ("uni06AD", "uni0763")     # ng and the Moroccan gaf
# Least air between such a dot and its letter. Lower than the 50 of veh and the
# Tunisian gaf: the Moroccan gaf alone leaves 46 under its arm in the heaviest
# Simt Display, which reads as apart.
DOT_AIR = 40
CUT_STEMS = ("j", "jdotless")


def top_corners(glyphset: GlyphSet, name: str, floor: float) -> list[Point]:
    """The points of the glyph's largest piece at or above `floor`, each with
    its x measured from the highest."""
    piece = outer_contours(glyphset, name)[0]
    apex = max(piece, key=lambda p: p[1])
    return sorted({(round(x - apex[0]), round(y)) for x, y in piece if y >= floor})


def check_kaf_dots(glyphset: GlyphSet, style: str, cut: float, check: Check) -> None:
    close = []
    for name in forms_of(glyphset, THREE_DOT_KAFS):
        pieces = outer_contours(glyphset, name)
        dots = [p for p in pieces if is_dot(p, cut)]
        if len(dots) != 3:
            close.append(f"{name} {len(dots)}/3 dots apart")
            continue
        air = min(gap_between(d, p) for d in dots for p in pieces if p not in dots)
        if air < DOT_AIR:
            close.append(f"{name} {air:.0f}")
    check(f"{style} a three-dot kaf's dots stand {DOT_AIR} off the letter", not close,
          ", ".join(close))


def check_stem_cuts(glyphset: GlyphSet, style: str, stem: float, check: Check) -> None:
    top = max(y for _, y in outer_contours(glyphset, "dotlessi")[0])
    # the cut falls less than the stem is wide, and the stem runs on far below it
    corners = top_corners(glyphset, "dotlessi", top - stem)
    floor = min(y for _, y in corners)
    other = [f"{name} {found}" for name in CUT_STEMS
             if (found := top_corners(glyphset, name, floor)) != corners]
    check(f"{style} j's cut is dotless i's", len(corners) == 2 and not other,
          ", ".join(other) or f"{corners}")


def run(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        check_kaf_dots(built.glyphset, style, font_set.family.design.cut, check)
        check_stem_cuts(built.glyphset, style, font_set.family.weights[style]["W"], check)
