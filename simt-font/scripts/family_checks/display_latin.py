"""What only Simt Display's Latin draws, read from the built fonts.

- o, O, Q and their accented forms are open; every other letter and figure
  keeps the counters Simt Font gives it, and the round signs stay closed;
- the opening of an orbit is wide enough to be read, and both of its ends are
  cut on the bearing;
- a capital stem that ends in the open is cut on the bearing;
- the bar of e climbs through the middle of the bowl.
"""
from __future__ import annotations

import math
import unicodedata

from fontTools.ttLib import TTFont

from check_design import (MODULE, Check, FontSet, Point, bounds, name_of, polylines, runs,
                          spaced)
from latin_base import CAP

# The letters whose bowl is an orbit; their accented forms follow them.
ORBITS = "oOQ"
# The round signs, which stay closed, and the counters each has at least. They
# are not held to Simt Font's count: there a heavy R fills its circle.
SIGN_COUNTERS = {"%": 2, "°": 1, "©": 1, "®": 2}
# The least clear width of an orbit's opening, square to its two ends.
LEAST_GAP = 28
# Capitals with a stem that ends in the open, and how many such ends each has.
FREE_TOPS = {"H": 2, "I": 1, "J": 1, "K": 1, "L": 1, "N": 1, "U": 2, "Þ": 1, "Ħ": 2,
             "Ł": 1, "Ŋ": 1}
E_SLOPE = 20
# Degrees an edge may miss its angle by, its ends rounded to whole units.
ANGLE_TOLERANCE = 1.5

Edge = tuple[Point, Point]


def _edges(contours: list[list[Point]], degrees: float, length: float) -> list[Edge]:
    """The straight edges at least `length` long that lie `degrees` above level."""
    found = []
    for contour in contours:
        for p, q in zip(contour, contour[1:]):
            angle = math.degrees(math.atan2(q[1] - p[1], q[0] - p[0])) % 180
            if math.dist(p, q) >= length and abs(angle - degrees) <= ANGLE_TOLERANCE:
                found.append((p, q))
    return found


def _inside(point: Point, contour: list[Point]) -> bool:
    x, y = point
    hits = sum(1 for p, q in zip(contour, contour[1:])
               if (p[1] <= y) != (q[1] <= y)
               and x < p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0]))
    return hits % 2 == 1


def _counters(contours: list[list[Point]]) -> int:
    """How many contours are holes: those inside an odd number of others."""
    return sum(1 for i, c in enumerate(contours)
               if sum(_inside(c[0], other) for j, other in enumerate(contours) if i != j) % 2)


def _check_openings(font_set: FontSet, check: Check, style: str) -> None:
    built = font_set.weights[style]
    shared = TTFont(MODULE / "fonts" / "ttf" / f"SimtFont-{style}.ttf")
    shared_set, shared_cmap = shared.getGlyphSet(), shared.getBestCmap()
    opened, wrong = [], []
    for cp, name in sorted(built.font.getBestCmap().items()):
        # a character the pair adds has no shared drawing to compare with
        if cp not in shared_cmap:
            continue
        ch = chr(cp)
        if not spaced(cp) or unicodedata.category(ch)[0] not in "LN":
            continue
        orbit = unicodedata.normalize("NFD", ch)[0] in ORBITS
        have = _counters(polylines(built.glyphset, name))
        want = _counters(polylines(shared_set, name_of(shared, ch))) - orbit
        if have != want:
            wrong.append(f"{ch} has {have} counters, not {want}")
        elif orbit:
            opened.append(ch)
    for ch, least in SIGN_COUNTERS.items():
        have = _counters(polylines(built.glyphset, name_of(built.font, ch)))
        if have < least:
            wrong.append(f"{ch} has {have} counters, not {least}")
    check(f"{style} only o, O, Q and their accented forms open", not wrong,
          ", ".join(wrong[:12]) or "".join(opened))


def _check_orbit_ends(font_set: FontSet, check: Check, style: str) -> None:
    built = font_set.weights[style]
    cut = font_set.family.design.cut
    nib = font_set.family.weights[style]["H"]
    normal = (-math.sin(math.radians(cut)), math.cos(math.radians(cut)))
    bad, widths = [], []
    for ch in ORBITS:
        name = name_of(built.font, ch)
        x0, _, x1, y1 = bounds(built.glyphset, name)
        # the opening is in the upper right quarter, which holds no other cut
        ends = [e for e in _edges(polylines(built.glyphset, name), cut, nib * 0.8)
                if e[0][0] > (x0 + x1) / 2 and e[0][1] > y1 / 2]
        if len(ends) != 2:
            bad.append(f"{ch} has {len(ends)} ends cut at {cut:.0f}")
            continue
        (p, _), (q, _) = ends
        width = abs((q[0] - p[0]) * normal[0] + (q[1] - p[1]) * normal[1])
        widths.append(f"{ch} {width:.0f}")
        if width < LEAST_GAP:
            bad.append(f"{ch} opens only {width:.0f}")
    check(f"{style} both ends of an orbit are cut at {cut:.0f}, at least {LEAST_GAP} apart",
          not bad, ", ".join(bad or widths))


def _check_free_tops(font_set: FontSet, check: Check, style: str) -> None:
    built = font_set.weights[style]
    cut = font_set.family.design.cut
    stem = font_set.family.weights[style]["W"]
    bad = []
    for ch, want in FREE_TOPS.items():
        contours = polylines(built.glyphset, name_of(built.font, ch))
        have = sum(1 for p, q in _edges(contours, cut, stem * 0.8)
                   if abs(max(p[1], q[1]) - CAP) <= 1)
        if have != want:
            bad.append(f"{ch} {have} not {want}")
    check(f"{style} free capital stems take the {cut:.0f} degree cut", not bad,
          ", ".join(bad) or " ".join(FREE_TOPS))


def _check_e_bar(font_set: FontSet, check: Check, style: str) -> None:
    built = font_set.weights[style]
    name = name_of(built.font, "e")
    x0, _, x1, _ = bounds(built.glyphset, name)
    contours = polylines(built.glyphset, name)
    edges = _edges(contours, E_SLOPE, (x1 - x0) / 3)
    check(f"{style} the bar of e climbs {E_SLOPE} degrees", len(edges) >= 2,
          f"{len(edges)} long edges at {E_SLOPE} degrees")
    # up the middle of the letter: the foot, the bar and the top
    ink = runs(built.glyphset, name, (x0 + x1) / 2, "x")
    middle = font_set.family.design.x_height / 2
    centre = sum(ink[1]) / 2 if len(ink) == 3 else None
    check(f"{style} the bar of e runs through the middle of the bowl",
          centre is not None and abs(centre - middle) <= 20,
          f"bar centre {centre if centre is None else round(centre)}, middle {middle:.0f}")


def run(font_set: FontSet, check: Check) -> None:
    for style in font_set.weights:
        _check_openings(font_set, check, style)
        _check_orbit_ends(font_set, check, style)
        _check_free_tops(font_set, check, style)
        _check_e_bar(font_set, check, style)
