"""The small figures, the fractions and the numero sign, read from the built fonts."""
from __future__ import annotations

import math
import unicodedata

import uharfbuzz as hb

from check_design import (Check, FontSet, Point, bounds, gap_between, ink_profile, kerned_air,
                          name_of, outer_contours, polylines, runs)
from latin_base import CAP, OVC

SUPERIORS = "⁰¹²³⁴⁵⁶⁷⁸⁹"
INFERIORS = "₀₁₂₃₄₅₆₇₈₉"
SIGNS = "⁺⁻₊₋"
FRACTIONS = "½⅓⅔¼¾⅛⅜⅝⅞"
LEAST_PEN = 0.62     # of the stem: a heavy weight's small pen grows slower than its stem
LEAST_OPENING = 60   # across a small figure's counter where it is narrowest
BAR_AIR = 24         # least air between the fraction bar and its figures
SNAP = 3             # units an outline may move to sit on a zone


def _narrowest(contour: list[Point]) -> float:
    """The least distance between two parallel lines that hold the contour."""
    spans = []
    for degrees in range(180):
        a = math.radians(degrees)
        across = [x * math.cos(a) + y * math.sin(a) for x, y in contour]
        spans.append(max(across) - min(across))
    return min(spans)


def run(font_set: FontSet, check: Check) -> None:
    for style, built in font_set.weights.items():
        font, glyphset = built.font, built.glyphset
        stem = font_set.family.weights[style]["W"]
        cmap = font.getBestCmap()

        def name(ch: str) -> str:
            return name_of(font, ch)

        def box(ch: str) -> tuple[float, float, float, float]:
            return bounds(glyphset, name(ch))

        missing = [ch for ch in SUPERIORS + INFERIORS + SIGNS + FRACTIONS + "⁄∕№"
                   if ord(ch) not in cmap]
        check(f"{style} small figures, fractions and numero are mapped", not missing,
              "".join(missing))
        if missing:
            continue

        advances = {font["hmtx"][name(ch)][0] for ch in SUPERIORS + INFERIORS + SIGNS}
        check(f"{style} superiors and inferiors share one advance", len(advances) == 1,
              str(sorted(advances)))

        tops = [box(ch)[3] for ch in SUPERIORS]
        check(f"{style} superiors reach the capital height",
              all(CAP <= top <= CAP + OVC for top in tops), f"{min(tops):.0f}..{max(tops):.0f}")
        drops = [box(sup)[1] - box(inf)[1] for sup, inf in zip(SUPERIORS, INFERIORS)]
        under = [box(ch)[1] for ch in INFERIORS]
        check(f"{style} inferiors hang under the baseline by one amount",
              max(under) < 0 and max(drops) - min(drops) <= SNAP,
              f"{min(drops):.0f}..{max(drops):.0f} under their superiors")

        x0, y0, x1, y1 = box("¹")
        # under the flag, the one is its stem alone
        low, high = runs(glyphset, name("¹"), y0 + (y1 - y0) * 0.25)[-1]
        check(f"{style} a small figure's stem is at least {LEAST_PEN} of the stem",
              high - low >= stem * LEAST_PEN, f"{high - low:.0f} of {stem}")

        def counters(ch: str) -> int:
            return len(polylines(glyphset, name(ch))) - len(outer_contours(glyphset, name(ch)))

        def pieces(ch: str) -> int:
            return len(outer_contours(glyphset, name(ch)))

        closed = []
        for small in SUPERIORS + INFERIORS:
            full = unicodedata.normalize("NFKC", small)
            if (counters(small), pieces(small)) != (counters(full), pieces(full)):
                closed.append(f"{small} {counters(small)}/{pieces(small)}")
        check(f"{style} small figures keep the counters of the full ones", not closed,
              ", ".join(closed))

        openings = {}
        for ch in SUPERIORS + INFERIORS:
            outer = outer_contours(glyphset, name(ch))
            holes = [c for c in polylines(glyphset, name(ch)) if c not in outer]
            if holes:
                openings[ch] = min(map(_narrowest, holes))
        clogged = min(openings, key=openings.get)
        check(f"{style} small figures' counters are at least {LEAST_OPENING} units open",
              openings[clogged] >= LEAST_OPENING, f"least {clogged} {openings[clogged]:.0f}")

        bar = name("⁄")
        check(f"{style} the division slash is the fraction bar", name("∕") == bar)
        air, parts = {}, []
        for ch in FRACTIONS:
            top, _, bottom = unicodedata.normalize("NFKC", ch)
            want = [name(SUPERIORS[int(top)]), bar, name(SUPERIORS[int(bottom)])]
            glyph = font["glyf"][name(ch)]
            if [c.glyphName for c in getattr(glyph, "components", [])] != want:
                parts.append(ch)
                continue
            contours = polylines(glyphset, name(ch))
            # the bar is the one piece that runs from the baseline to the capital height
            slash = next(c for c in contours
                         if min(y for _, y in c) <= 0 and max(y for _, y in c) >= CAP)
            air[ch] = min(gap_between(slash, c) for c in contours if c is not slash)
        check(f"{style} fractions are built from the small figures and the bar", not parts,
              "".join(parts))
        tightest = min(air, key=air.get)
        check(f"{style} fractions keep {BAR_AIR} units of air beside the bar",
              air[tightest] >= BAR_AIR, f"least {tightest} {air[tightest]:.0f}")

        hb_font = hb.Font(hb.Face(hb.Blob.from_file_path(str(built.path))))
        beside = "0123456789" + SUPERIORS + INFERIORS
        profiles = {name(ch): ink_profile(glyphset, name(ch)) for ch in beside + "⁄"}
        pairs = [ch + "⁄" for ch in "0123456789" + SUPERIORS]
        pairs += ["⁄" + ch for ch in "0123456789" + INFERIORS]
        typed = {text: kerned_air(hb_font, profiles, (name(text[0]), name(text[1])), text)
                 for text in pairs}
        nearest = min(typed, key=typed.get)
        check(f"{style} figures typed around the fraction bar keep {BAR_AIR} units of air",
              typed[nearest] >= BAR_AIR, f"least {nearest} {typed[nearest]:.0f}")

        numero = [c.glyphName for c in getattr(font["glyf"][name("№")], "components", [])]
        check(f"{style} the numero is the family's N and raised o",
              numero == [name("N"), name("º")], ", ".join(numero))
