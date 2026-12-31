#!/usr/bin/env python3
"""Design invariants of the Simt families, read from the built fonts.

These are the rules the drawing is made by, so a change that breaks one is a
change to the design, not a detail:

- one nib: stems and bars measure the same wherever they are drawn;
- one set of heights: round letters overshoot by the same amount;
- one spacing table: straight and round sides take their class's bearing;
- figures and operators each share one advance, and the ink is centred in it;
- the letters that are easiest to confuse stay apart (I l 1, O 0);
- the quotes are the comma, raised;
- marks attach where the precomposed letters have them, and stack on the mark
  below; harakat stack clear of the haraka below;
- every spacing glyph draws inside its advance, but for the strokes that
  hang over a neighbour (the f's hook, the j's tail, the bars of đ and ħ),
  whose letters are spaced by their bodies and kept clear of every neighbour;
- every joining Arabic form reaches the edge it joins on;
- a hamza or madda stands clear of the letter it sits on, and a hamza keeps
  its head open;
- a joined ain's head closes on a counter;
- alef and lam stand as tall as l, and under a hamza or madda at the capital
  height.

The values a family draws differently are read from its record in
`sources/families.py`. Rules of shape that every family keeps are in the
`family_checks` files named by `SHARED_CHECKS`. What only one family draws is
checked by the module's own file, `family_checks/<module>.py`, run for each of
the family's modules, of its own drawings or of added characters, that has one.
Each such file defines

    def run(font_set: FontSet, check: Check) -> None

where `font_set` holds the family's record and its built weights, and
`check(label, ok, detail="")` reports one result. It may import this module's
readers of the outlines (`runs`, `bounds`, `name_of`, `polylines` ...).
"""

from __future__ import annotations

import argparse
import importlib
import math
import sys
import unicodedata
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from pathlib import Path

import uharfbuzz as hb

from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.ttGlyphSet import _TTGlyphSet as GlyphSet

MODULE = Path(__file__).resolve().parent.parent
FAMILY_CHECKS = Path(__file__).resolve().parent / "family_checks"
sys.path.insert(0, str(MODULE / "sources"))

import build as font_build  # noqa: E402
from clearance import spaced  # noqa: E402
from families import Family, add_family_option, chosen_families  # noqa: E402
from latin_base import CAP, FIG, FIGW, OPS_ADV, OV, OVC  # noqa: E402
from arabic_marks import DIGITW  # noqa: E402
from latin_upper import CH, CW  # noqa: E402

Point = tuple[float, float]
NIB_TOLERANCE = 3      # units a measured stem or bar may differ from the nib
HAMZA_CLEARANCE = 75   # least gap between an Arabic hamza or madda and its letter
HAMZA_OPENING = 10     # least opening of a small hamza's head
KERNED_BESIDE = "TVWYALFPaeov"   # one letter or more of every kerning class with accents
RING_OPENING = 34      # least height of the counter in a small tah or a wasla
ANCHOR_ROUNDING = 1    # a letter is centred before and after its outline is merged: two roundings
TOP_TOLERANCE = 8      # units a slanted alef's cut may rise past the height it is drawn to
SHARED_CHECKS = ("shared_shapes",)   # the files of family_checks run for every family
failures = []


def check(label: str, ok: bool, detail: str = "") -> None:
    status = "ok" if ok else "FAIL"
    print(f"  [{status}] {label}" + (f" — {detail}" if detail else ""))
    if not ok:
        failures.append(label)


Check = Callable[..., None]


@dataclass(frozen=True)
class BuiltWeight:
    path: Path
    font: TTFont
    glyphset: GlyphSet


@dataclass(frozen=True)
class FontSet:
    """A family as built: what a family's own checks are handed."""

    family: Family
    weights: Mapping[str, BuiltWeight]   # by style; a missing font has none


class ContourPen(BasePen):
    """Flattens a glyph into closed polylines."""

    def __init__(self, glyphset):
        super().__init__(glyphset)
        self.contours = []
        self.contour = []

    def _moveTo(self, point):
        self.contour = [point]

    def _lineTo(self, point):
        self.contour.append(point)

    def _qCurveToOne(self, control, endpoint):
        previous = self.contour[-1]
        for step in range(1, 17):
            t = step / 16
            u = 1 - t
            self.contour.append((
                u * u * previous[0] + 2 * u * t * control[0] + t * t * endpoint[0],
                u * u * previous[1] + 2 * u * t * control[1] + t * t * endpoint[1],
            ))

    def _closePath(self):
        if self.contour and self.contour[-1] != self.contour[0]:
            self.contour.append(self.contour[0])
        self.contours.append(self.contour)
        self.contour = []

    _endPath = _closePath


def polylines(glyphset: GlyphSet, name: str) -> list[list[Point]]:
    pen = ContourPen(glyphset)
    glyphset[name].draw(pen)
    return pen.contours


def runs(glyphset: GlyphSet, name: str, value: float, axis: str = "y") -> list[Point]:
    """Ink intervals along a horizontal (axis y=value) or vertical (x=value)
    line through a glyph. The outlines are merged, so even-odd is exact."""
    a, b = (1, 0) if axis == "y" else (0, 1)
    hits = []
    for contour in polylines(glyphset, name):
        for p, q in zip(contour, contour[1:]):
            if (p[a] <= value < q[a]) or (q[a] <= value < p[a]):
                t = (value - p[a]) / (q[a] - p[a])
                hits.append(p[b] + t * (q[b] - p[b]))
    hits.sort()
    return [(hits[i], hits[i + 1]) for i in range(0, len(hits) - 1, 2)]


def bounds(glyphset: GlyphSet, name: str) -> tuple[float, float, float, float]:
    pen = BoundsPen(glyphset)
    glyphset[name].draw(pen)
    return pen.bounds


def name_of(font: TTFont, ch: str) -> str:
    return font.getBestCmap()[ord(ch)]


# ---------------------------------------------------------------- the nib

def check_nib(font: TTFont, glyphset: GlyphSet, style: str, family: Family) -> None:
    P = family.weights[style]
    W, H = P["W"], P["H"]

    def measure(ch, value, axis, index):
        r = runs(glyphset, name_of(font, ch), value, axis)
        if not -len(r) <= index < len(r):
            return None
        return r[index][1] - r[index][0]

    def width(ch, y, index):
        return measure(ch, y, "y", index)

    def height(ch, x, index):
        return measure(ch, x, "x", index)

    stems = {
        "n left": (width("n", 200, 0), W), "n right": (width("n", 200, -1), W),
        "h": (width("h", 600, 0), W), "l": (width("l", 450, 0), W),
        "d": (width("d", 600, 0), W), "b": (width("b", 600, 0), W),
        "i": (width("i", 200, 0), W), "m": (width("m", 200, 0), W),
        "H left": (width("H", 200, 0), W * CW), "H right": (width("H", 200, -1), W * CW),
        "I": (width("I", 350, 0), W * CW), "E": (width("E", 200, 0), W * CW),
    }
    off = {k: f"{v if v is None else round(v)} not {want:.0f}" for k, (v, want) in stems.items()
           if v is None or abs(v - want) > NIB_TOLERANCE}
    check(f"{style} stems are one nib wide", not off,
          ", ".join(f"{k} {v}" for k, v in off.items()) or f"{W} lowercase, {W * CW:.0f} capitals")

    def mid(ch):
        x0, _, x1, _ = bounds(glyphset, name_of(font, ch))
        return (x0 + x1) / 2

    bars = {
        "H bar": (height("H", mid("H"), 0), H * CH),
        "E top": (height("E", mid("E") + 20, -1), H * CH),
        "T bar": (height("T", mid("T") + 150, 0), H * CH),
        "o top": (height("o", mid("o"), -1), H), "o foot": (height("o", mid("o"), 0), H),
        "O top": (height("O", mid("O"), -1), H * CH), "n crest": (height("n", mid("n") + 20, -1), H),
    }
    off = {k: f"{v if v is None else round(v)} not {want:.0f}" for k, (v, want) in bars.items()
           if v is None or abs(v - want) > NIB_TOLERANCE}
    check(f"{style} horizontals are one nib high", not off,
          ", ".join(f"{k} {v}" for k, v in off.items()) or f"{H} lowercase, {H * CH:.0f} capitals")
    o_side = width("o", family.design.x_height / 2, 0)
    check(f"{style} round sides are one nib wide", abs(o_side - W) <= NIB_TOLERANCE,
          f"o side {o_side:.0f}, stem {W}")


# ---------------------------------------------------------------- heights

def check_heights(font: TTFont, glyphset: GlyphSet, style: str, family: Family) -> None:
    x_height = family.design.x_height

    def ys(chars):
        out = {}
        for ch in chars:
            _, y0, _, y1 = bounds(glyphset, name_of(font, ch))
            out[ch] = (round(y0), round(y1))
        return out

    low = ys("ocesa")
    bad = [f"{c} {v}" for c, v in low.items() if v[0] != -OV or (c != "a" and v[1] != x_height + OV)]
    check(f"{style} round lowercase overshoot by {OV}", not bad, ", ".join(bad))
    caps = ys("OCGSQ")
    bad = [f"{c} {v}" for c, v in caps.items() if v[1] != CAP + OVC or (c != "Q" and v[0] != -OVC)]
    check(f"{style} round capitals overshoot by {OVC}", not bad, ", ".join(bad))
    flat = ys("xzvwHEIT")
    bad = [f"{c} {v}" for c, v in flat.items()
           if v[0] != 0 or v[1] != (x_height if c in "xzvw" else CAP)]
    check(f"{style} flat letters stand on the baseline and the zone", not bad, ", ".join(bad))
    figs = ys("0123456789")
    bad = [f"{c} {v}" for c, v in figs.items() if not (FIG <= v[1] <= FIG + OVC and -OVC <= v[0] <= 0)]
    check(f"{style} figures stand at the figure height", not bad, ", ".join(bad))


# ---------------------------------------------------------------- spacing

def check_spacing(font: TTFont, glyphset: GlyphSet, style: str, family: Family) -> None:
    sp = family.weights[style]["sp"]
    hmtx = font["hmtx"]

    def bearings(ch):
        name = name_of(font, ch)
        x0, _, x1, _ = bounds(glyphset, name)
        return round(x0), round(hmtx[name][0] - x1)

    straight_left = "bhiklmnprHBDEFHIKLMNPR"
    straight_right = "hmnHIMN"
    round_sides = "oO"
    bad = [f"{c} {bearings(c)[0]}" for c in straight_left if abs(bearings(c)[0] - sp["S"]) > 1
           and c.islower()]
    bad += [f"{c} {bearings(c)[1]}" for c in straight_right if abs(bearings(c)[1] - sp["S"]) > 1
            and c.islower()]
    check(f"{style} straight lowercase sides take {sp['S']}", not bad, ", ".join(bad))
    bad = [f"{c} {bearings(c)}" for c in round_sides
           if c.islower() and (abs(bearings(c)[0] - sp["O"]) > 1 or abs(bearings(c)[1] - sp["O"]) > 1)]
    check(f"{style} round lowercase sides take {sp['O']}", not bad, ", ".join(bad))
    s_cap, o_cap = sp["S"] + 12, sp["O"] + 4
    bad = [f"{c} {bearings(c)}" for c in "HIMNU" if abs(bearings(c)[0] - s_cap) > 1]
    bad += [f"{c} {bearings(c)}" for c in "O" if abs(bearings(c)[0] - o_cap) > 1]
    check(f"{style} capital sides take the capital bearings", not bad, ", ".join(bad))


def check_tabular(font: TTFont, glyphset: GlyphSet, style: str, family: Family) -> None:
    sx = family.weights[style]["sx"]
    hmtx = font["hmtx"]
    want = round(FIGW * sx)
    figs = {c: hmtx[name_of(font, c)][0] for c in "0123456789"}
    check(f"{style} figures share one advance", set(figs.values()) == {want},
          ", ".join(f"{c} {v}" for c, v in figs.items() if v != want) or f"{want}")
    ops_want = round(OPS_ADV * sx)
    ops = {c: hmtx[name_of(font, c)][0] for c in "+−=×÷<>"}
    check(f"{style} operators share one advance", set(ops.values()) == {ops_want},
          ", ".join(f"{c} {v}" for c, v in ops.items() if v != ops_want) or f"{ops_want}")
    off = []
    for c in "0123456789+−=×÷<>":
        name = name_of(font, c)
        x0, _, x1, _ = bounds(glyphset, name)
        if abs(x0 - (hmtx[name][0] - x1)) > 2:
            off.append(f"{c} {x0:.0f}/{hmtx[name][0] - x1:.0f}")
    check(f"{style} figures and operators are centred", not off, ", ".join(off))


# ---------------------------------------------------------------- legibility

def check_distinct(font: TTFont, glyphset: GlyphSet, style: str, family: Family) -> None:
    glyf = font["glyf"]

    def ink_width(ch):
        x0, _, x1, _ = bounds(glyphset, name_of(font, ch))
        return x1 - x0

    W = family.weights[style]["W"]
    I_w, l_w, one_w = ink_width("I"), ink_width("l"), ink_width("1")
    check(f"{style} l has a foot I lacks", l_w > I_w + W / 2, f"l {l_w:.0f}, I {I_w:.0f}")
    check(f"{style} 1 has a flag I lacks", one_w > I_w + W, f"1 {one_w:.0f}, I {I_w:.0f}")
    if family.marked_zero:
        zero = glyf[name_of(font, "0")].numberOfContours
        check(f"{style} zero carries the dot O lacks", zero == 3, f"{zero} contours")
    check(f"{style} zero is narrower than O", ink_width("0") < ink_width("O") * 0.8,
          f"0 {ink_width('0'):.0f}, O {ink_width('O'):.0f}")
    hmtx = font["hmtx"]
    m_w = hmtx[name_of(font, "m")][0]
    rn_w = hmtx[name_of(font, "r")][0] + hmtx[name_of(font, "n")][0]
    check(f"{style} rn sets at least 15% wider than m", rn_w >= m_w * 1.15,
          f"m {m_w}, r+n {rn_w}")


def check_quotes(font: TTFont, glyphset: GlyphSet, style: str) -> None:
    def box(ch):
        x0, y0, x1, y1 = bounds(glyphset, name_of(font, ch))
        return round(x1 - x0), round(y1 - y0), round(y1)

    comma, right, left = box(","), box("’"), box("‘")
    check(f"{style} the right quote is the comma raised", right[:2] == comma[:2] and right[2] == CAP,
          f"comma {comma}, quote {right}")
    check(f"{style} the left quote is the right quote turned", left[:2] == right[:2] and left[2] == CAP,
          f"left {left}, right {right}")


def check_points(font: TTFont, glyphset: GlyphSet, style: str, family: Family) -> None:
    """Every dot of punctuation stands on a level foot, its top cut at the
    bearing: rising to the right, and to the left in an Arabic mark. A mark
    that is turned keeps its dot upright, and the dot of a comma, which its
    tail runs into, shows its foot beside or under the tail."""
    d = family.weights[style]["dot"]
    slope = math.tan(math.radians(family.design.cut))
    count = {".": 1, ":": 2, "…": 3, ";": 1, "!": 1, "?": 1, "¡": 1, "¿": 1, "·": 1, "•": 1, "÷": 2,
             "؛": 1, "؟": 1, "٪": 2, "؉": 3}
    feet = {",": 1, ";": 1, "’": 1, "‘": 1, "”": 2, "“": 2, "‚": 1, "„": 2, "،": 1, "؛": 1, "٫": 1, "٬": 1}
    turned = "‘“،؛"
    off = []
    for ch in sorted(set(count) | set(feet)):
        pen = RecordingPen()
        glyphset[name_of(font, ch)].draw(pen)
        points, soles, corners = 0, 0, []
        for op, args in pen.value:
            if op in ("moveTo", "lineTo"):
                corners.append(args[0])
            elif op == "closePath":
                x0, x1 = min(x for x, _ in corners), max(x for x, _ in corners)
                (l0, l1), (r0, r1) = [(min(ys), max(ys)) for ys in
                                      ([y for x, y in corners if x == at] for at in (x0, x1))]
                rise = (x1 - x0) * slope * (-1 if ch in "؛؟٪؉" else 1)
                points += len(corners) == 4 and l0 == r0 and abs(r1 - l1 - rise) <= 2
                level = [abs(b[0] - a[0]) for a, b in zip(corners, corners[1:] + corners[:1]) if a[1] == b[1]]
                soles += len(corners) > 4 and any(w >= d * (0.95 if ch in turned else 0.3) for w in level)
                corners = []
            else:
                corners.append(args[-1])
        if points != count.get(ch, 0) or soles < feet.get(ch, 0):
            off.append(f"{ch} {points} points, {soles} feet")
    check(f"{style} the dots of punctuation stand on a level foot under a cut top", not off, ", ".join(off))


# ---------------------------------------------------------------- marks

def check_attached_anchors(font: TTFont, glyphset: GlyphSet, style: str) -> None:
    """An attached mark lands where the precomposed letter has it, a stacked
    Latin accent attaches by its foot STACK_GAP over the accent below, and a stacked
    haraka is drawn up from its anchor and attaches clear of the one below."""
    cmap, glyf = font.getBestCmap(), font["glyf"]
    anchors, tops, holds = {}, {}, {}
    for lookup in font["GPOS"].table.LookupList.Lookup:
        if lookup.LookupType == 4:
            for sub in lookup.SubTable:
                for i, name in enumerate(sub.BaseCoverage.glyphs):
                    anchors[name] = sub.BaseArray.BaseRecord[i].BaseAnchor[0].XCoordinate
        elif lookup.LookupType == 6:
            for sub in lookup.SubTable:
                for i, record in enumerate(sub.Mark1Array.MarkRecord):
                    tops[sub.Mark1Coverage.glyphs[i]] = record.MarkAnchor.YCoordinate
                for i, record in enumerate(sub.Mark2Array.Mark2Record):
                    holds[sub.Mark2Coverage.glyphs[i]] = [a.YCoordinate for a in record.Mark2Anchor if a]
    latin = set(font_build.LATIN_MARK_ANCHORS)
    differ = []
    for base, accented in (("I", "Î"), ("i", "î"), ("A", "Á"), ("o", "ó")):
        glyph = glyf[cmap[ord(accented)]]
        origin = next(c.x for c in glyph.components if not c.glyphName.endswith("comb"))
        placed = [c.x - origin for c in glyph.components if c.glyphName.endswith("comb")]
        anchor = anchors.get(cmap[ord(base)])
        if placed and (anchor is None or abs(anchor - placed[0]) > ANCHOR_ROUNDING):
            differ.append(f"{base} anchor {anchor} not {placed[0]}")
    check(f"{style} attached marks land where the composite has them", not differ, ", ".join(differ))
    gap = font_build.STACK_GAP
    floating = [f"{n} attaches at {y}, not its foot" for n, y in sorted(tops.items()) if n in latin and y != 0]
    floating += [f"{n} holds the next at {y}, not {bounds(glyphset, n)[3] + gap:.0f}"
                 for n, ys in sorted(holds.items()) if n in latin
                 for y in ys if abs(y - bounds(glyphset, n)[3] - gap) > 1]
    check(f"{style} stacked marks stand {gap} over the mark below", not floating, ", ".join(floating))
    clash = [f"{n} attaches at {y}" for n, y in sorted(tops.items()) if n not in latin and y != 0]
    for n, ys in sorted(holds.items()):
        if n in latin:
            continue
        _, y0, _, y1 = bounds(glyphset, n)
        clash += [f"{n} holds the next at {y} inside {y0:.0f}..{y1:.0f}" for y in ys
                  if (y > 0 and y <= y1) or (y < 0 and y >= y0)]
    check(f"{style} stacked harakat clear the haraka below", not clash, ", ".join(clash))


# ---------------------------------------------------------------- advances

# The strokes that hang past their letter's advance, and on which side.
HANGING = {"f": "right", "đ": "right", "j": "left", "ȷ": "left", "ħ": "left"}
# A hanging stroke's body is spaced as the letter it is built like.
HANGING_BODY = {"f": "t", "đ": "d", "j": "i", "ȷ": "ı", "ħ": "h"}


def check_advance_box(font: TTFont, glyphset: GlyphSet, style: str) -> None:
    glyf, hmtx = font["glyf"], font["hmtx"]
    bad = []
    for cp, name in sorted(font.getBestCmap().items()):
        if not spaced(cp) or glyf[name].numberOfContours == 0:
            continue
        glyph = glyf[name]
        glyph.recalcBounds(glyf)
        left = glyph.xMin < 0 and HANGING.get(chr(cp)) != "left"
        right = glyph.xMax > hmtx[name][0] and HANGING.get(chr(cp)) != "right"
        if left or right:
            bad.append(f"{chr(cp)} {glyph.xMin}..{glyph.xMax}/{hmtx[name][0]}")
    check(f"{style} ink stays inside its advance, but for the hanging strokes",
          not bad, ", ".join(bad))


def side_air(font: TTFont, glyphset: GlyphSet, ch: str, side: str, x_height: int) -> float:
    """The air between a letter's body and its advance, at the height where
    a hanging stroke's letter has only its body: just under the f's and t's
    crossbar, mid x-height for the rest."""
    name = name_of(font, ch)
    y = x_height - 40 if ch in "ft" else x_height / 2
    ink = runs(glyphset, name, y)
    return ink[0][0] if side == "left" else font["hmtx"][name][0] - ink[-1][1]


def ink_profile(glyphset: GlyphSet, name: str) -> dict[int, Point]:
    """The ink's leftmost and rightmost x at every tenth unit of height."""
    out: dict[int, Point] = {}
    for contour in polylines(glyphset, name):
        for p, q in zip(contour, contour[1:]):
            lo, hi = sorted((p[1], q[1]))
            for y in range(-(-int(lo) // 10) * 10, int(hi) + 1, 10):
                if lo <= y < hi:
                    x = p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])
                    left, right = out.get(y, (x, x))
                    out[y] = (min(left, x), max(right, x))
    return out


def kerned_air(hb_font: hb.Font, profiles: dict[str, dict[int, Point]], pair: tuple[str, str],
               text: str) -> float:
    """The least room between two glyphs' ink as the kerning sets them."""
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hb_font, buf, {"kern": True})
    pos = buf.glyph_positions
    shift_x = pos[0].x_advance + pos[1].x_offset - pos[0].x_offset
    first, second = profiles[pair[0]], profiles[pair[1]]
    return min((second[y][0] + shift_x - first[y][1] for y in first.keys() & second.keys()),
               default=float("inf"))


def check_kerning(font: TTFont, glyphset: GlyphSet, style: str, path: Path) -> None:
    """An accented letter is kerned as its base letter is, unless that would
    bring its accent closer to the neighbour than KERN_CLEAR."""
    hb_font = hb.Font(hb.Face(hb.Blob.from_file_path(str(path))))
    cmap = font.getBestCmap()
    letters = [chr(cp) for cp in cmap if chr(cp).isalpha() and cp < 0x2000 and not 0x590 < cp < 0x900]
    accented = [c for c in letters if len(unicodedata.normalize("NFD", c)) == 2]
    profiles = {cmap[ord(c)]: ink_profile(glyphset, cmap[ord(c)]) for c in letters}
    hmtx = font["hmtx"]

    def kern(text: str) -> int:
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(hb_font, buf, {"kern": True})
        return buf.glyph_positions[0].x_advance - hmtx[cmap[ord(text[0])]][0]

    loose, close = [], []
    for plain in KERNED_BESIDE:
        for c in accented:
            base = unicodedata.normalize("NFD", c)[0]
            for text, model in ((plain + c, plain + base), (c + plain, base + plain)):
                want = kern(model)
                if want >= 0:
                    continue
                got = kern(text)
                air = kerned_air(hb_font, profiles, (cmap[ord(text[0])], cmap[ord(text[1])]), text)
                if air < font_build.KERN_CLEAR - 2:
                    close.append(f"{text} {air:.0f}")
                elif got != want and air + want - got > font_build.KERN_CLEAR + 8:
                    loose.append(f"{text} {got} / {model} {want}")
    check(f"{style} an accented letter is kerned as its base letter is", not loose, ", ".join(loose[:12]))
    check(f"{style} no kerned accent comes closer than {font_build.KERN_CLEAR}", not close,
          ", ".join(close[:12]))


def check_hanging(font: TTFont, glyphset: GlyphSet, style: str, path: Path, family: Family) -> None:
    """A hanging stroke opens no hole beside its letter's body, and as the
    kerning sets it, comes no closer to any neighbour than the round bearing."""
    bad = []
    for ch, body in HANGING_BODY.items():
        side = HANGING[ch]
        hung, built = (side_air(font, glyphset, c, side, family.design.x_height) for c in (ch, body))
        if abs(hung - built) > 3:
            bad.append(f"{ch} {hung:.0f} / {body} {built:.0f}")
    check(f"{style} a hanging stroke's letter is spaced by its body", not bad, ", ".join(bad))

    clear = family.weights[style]["sp"]["O"] - 4
    hb_font = hb.Font(hb.Face(hb.Blob.from_file_path(str(path))))
    cmap = font.getBestCmap()
    neighbours = sorted({name for cp, name in cmap.items() if spaced(cp)
                     and font["glyf"][name].numberOfContours != 0})
    profiles = {name: ink_profile(glyphset, name) for name in neighbours}
    worst: dict[str, tuple[float, str]] = {}
    for ch, side in HANGING.items():
        for other in neighbours:
            pair = (name_of(font, ch), other) if side == "right" else (other, name_of(font, ch))
            text = "".join(chr(next(cp for cp, n in cmap.items() if n == g)) for g in pair)
            air = kerned_air(hb_font, profiles, pair, text)
            if air < worst.get(ch, (float("inf"), ""))[0]:
                worst[ch] = (air, text)
    bad = [f"{text} {air:.0f}" for air, text in worst.values() if air < clear]
    check(f"{style} hanging strokes clear every neighbour by {clear}", not bad,
          ", ".join(bad) or ", ".join(f"{t} {a:.0f}" for a, t in worst.values()))


# ---------------------------------------------------------------- Arabic

ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹"


def check_arabic_digits(font: TTFont, glyphset: GlyphSet, style: str, family: Family) -> None:
    """The Arabic-Indic and Persian digits share their own tabular advance, sit centred
    on it with room to spare on both sides, and stay apart from one another:
    ٢ and ٣ are told apart by their teeth, ٥, ٩ and ۵ keep a counter."""
    sx = family.weights[style]["sx"]
    hmtx, glyf = font["hmtx"], font["glyf"]
    want = round(DIGITW * sx)
    advances = {c: hmtx[name_of(font, c)][0] for c in ARABIC_DIGITS}
    check(f"{style} Arabic digits share one advance", set(advances.values()) == {want},
          ", ".join(f"{c} {v}" for c, v in advances.items() if v != want) or f"{want}")
    off, tight = [], []
    for c in ARABIC_DIGITS:
        name = name_of(font, c)
        x0, _, x1, _ = bounds(glyphset, name)
        right = hmtx[name][0] - x1
        if abs(x0 - right) > 2:
            off.append(f"{c} {x0:.0f}/{right:.0f}")
        if min(x0, right) < 24:
            tight.append(f"{c} {x0:.0f}/{right:.0f}")
    check(f"{style} Arabic digits are centred", not off, ", ".join(off))
    check(f"{style} Arabic digits keep 24 units each side", not tight, ", ".join(tight))
    widths = [bounds(glyphset, name_of(font, c))[2] - bounds(glyphset, name_of(font, c))[0] for c in "١٢٣"]
    check(f"{style} each tooth widens ٢ and ٣ by a cup of 100 or more",
          widths[1] - widths[0] >= 100 and widths[2] - widths[1] >= 100,
          ", ".join(f"{c} {w:.0f}" for c, w in zip("١٢٣", widths)))
    open_ = [c for c in "٥٩۵" if glyf[name_of(font, c)].numberOfContours != 2]
    check(f"{style} ٥, ٩ and ۵ keep their counters", not open_, ", ".join(open_))


def check_arabic_joins(font: TTFont, glyphset: GlyphSet, style: str) -> None:
    """A joining form has ink at the edge it joins on, in the baseline band:
    .init on its left, .fina on its right, .medi on both."""
    hmtx = font["hmtx"]
    band = (-30, 220)
    broken = []
    names = [n for n in font.getGlyphOrder() if n.startswith(("uni06", "uni07")) and
             n.endswith((".init", ".medi", ".fina"))]
    for name in names:
        adv = hmtx[name][0]
        sides = {".init": (1,), ".fina": (adv - 1,), ".medi": (1, adv - 1)}[name[name.rindex("."):]]
        for x in sides:
            ink = [r for r in runs(glyphset, name, x, "x") if r[0] < band[1] and r[1] > band[0]]
            if not ink:
                broken.append(f"{name}@{x}")
    check(f"{style} joining Arabic forms reach their joins", not broken,
          ", ".join(broken[:12]) or f"{len(names)} forms")


HAMZA_CARRIERS = ("uni0622", "uni0623", "uni0624", "uni0625", "uni0626", "uni0643",
                  "uni0644_uni0622", "uni0644_uni0623", "uni0644_uni0625",
                  "uni0671", "uni0644_uni0671", "uni0679", "uni0688", "uni0691")
RINGED = ("uni0671", "uni0679", "uni0688", "uni0691")   # letters under a wasla or a small tah
TALL_STROKES = ("uni0627", "uni0644", "uni0644_uni0627")
CAPPED_STROKES = ("uni0622", "uni0623", "uni0671")  # in the ligatures the lam stands taller beside them


def signed_area(contour: list[Point]) -> float:
    return sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(contour, contour[1:])) / 2


def outer_contours(glyphset: GlyphSet, name: str) -> list[list[Point]]:
    """The glyph's separate pieces of ink, largest first: its counters, which
    wind the other way, left out."""
    contours = sorted(polylines(glyphset, name), key=lambda c: -abs(signed_area(c)))
    if not contours:
        return []
    sign = signed_area(contours[0]) > 0
    return [c for c in contours if (signed_area(c) > 0) == sign]


def to_segment(p: Point, a: Point, b: Point) -> float:
    dx, dy = b[0] - a[0], b[1] - a[1]
    span = dx * dx + dy * dy
    t = 0.0 if span == 0 else max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / span))
    return ((p[0] - a[0] - t * dx) ** 2 + (p[1] - a[1] - t * dy) ** 2) ** 0.5


def gap_between(one: list[Point], other: list[Point]) -> float:
    """The least distance between two closed polylines that do not cross."""
    best = float("inf")
    for points, edges in ((one, other), (other, one)):
        for p in points:
            for a, b in zip(edges, edges[1:]):
                best = min(best, to_segment(p, a, b))
    return best


def forms_of(glyphset: GlyphSet, names: tuple[str, ...]) -> list[str]:
    return [n + suffix for n in names for suffix in ("", ".init", ".medi", ".fina")
            if n + suffix in glyphset]


def head_opening(piece: list[Point]) -> float:
    """How far a hamza's head stands open, two thirds of the way across it:
    the room between the crest and the stroke that turns back under it, 0
    where the head has filled."""
    x0, x1 = min(p[0] for p in piece), max(p[0] for p in piece)
    x = x0 + (x1 - x0) * 2 / 3
    ys = sorted(p[1] + (x - p[0]) / (q[0] - p[0]) * (q[1] - p[1])
                for p, q in zip(piece, piece[1:]) if (p[0] <= x < q[0]) or (q[0] <= x < p[0]))
    return max((b - a for a, b in zip(ys[1::2], ys[2::2])), default=0.0)


def smallest_piece(glyphset: GlyphSet, name: str) -> list[Point]:
    """The smallest separate piece of ink: the hamza of a letter or a mark."""
    return min(outer_contours(glyphset, name), key=lambda c: abs(signed_area(c)))


def hamza_names(glyphset: GlyphSet) -> tuple[list[str], list[str]]:
    """The glyphs with a small hamza over or under a letter, and those with one
    inside: kaf, and yeh where it is a bowl."""
    carriers = ("uni0623", "uni0624", "uni0625", "uni0644_uni0623", "uni0644_uni0625")
    return (["uni0654", "uni0655", "uni0626.init", "uni0626.medi", *forms_of(glyphset, carriers)],
            ["uni0643", "uni0643.fina", "uni0626", "uni0626.fina"])


def check_hamza_size(glyphset: GlyphSet, style: str, family: Family) -> None:
    """Every small hamza is as tall, against the alef, as the family's record
    asks of one over or under a letter, or inside one."""
    over, inside = hamza_names(glyphset)
    _, y0, _, y1 = bounds(glyphset, "uni0627")
    small = []
    for names, share in ((over, family.design.arabic_hamza_least),
                         (inside, family.design.arabic_inside_hamza_least)):
        least = share * (y1 - y0)
        for name in names:
            ys = [y for _, y in smallest_piece(glyphset, name)]
            if max(ys) - min(ys) < least:
                small.append(f"{name} {max(ys) - min(ys):.0f}/{least:.0f}")
    check(f"{style} hamzas on letters have the family's size", not small, ", ".join(small))


def check_open_heads(glyphset: GlyphSet, style: str) -> None:
    """The small shapes that fill first: the hamza on a letter keeps an
    opening in its head, and the head of a joined ain or ghain a counter."""
    shut = []
    for name in [n for names in hamza_names(glyphset) for n in names]:
        opening = head_opening(smallest_piece(glyphset, name))
        if opening < HAMZA_OPENING:
            shut.append(f"{name} {opening:.0f}")
    check(f"{style} small hamzas keep their heads open by {HAMZA_OPENING}", not shut, ", ".join(shut))
    shut = [name for name in ("uni0639.medi", "uni0639.fina", "uni063A.medi", "uni063A.fina")
            if len(polylines(glyphset, name)) == len(outer_contours(glyphset, name))]
    check(f"{style} a joined ain's head keeps its counter", not shut, ", ".join(shut))
    shut = []
    for name in ("uni0615", *forms_of(glyphset, RINGED)):
        ink = outer_contours(glyphset, name)
        holes = [c for c in polylines(glyphset, name) if c not in ink]
        height = max((max(y for _, y in c) - min(y for _, y in c) for c in holes), default=0)
        if height < RING_OPENING:
            shut.append(f"{name} {height:.0f}")
    check(f"{style} small tahs and waslas keep a counter {RING_OPENING} high", not shut, ", ".join(shut))


def check_arabic_marks(font: TTFont, glyphset: GlyphSet, style: str) -> None:
    """A hamza, madda, wasla or small tah drawn into a letter is a piece of its own, at least
    HAMZA_CLEARANCE from the letter; alef and lam reach the top of l, and an
    alef under one of them stops at the capital height."""
    close = []
    for name in forms_of(glyphset, HAMZA_CARRIERS):
        if name.startswith("uni0643") and not name.endswith(("uni0643", ".fina")):
            continue  # kaf carries its mark alone and at the end only
        pieces = outer_contours(glyphset, name)
        if len(pieces) < 2:
            close.append(f"{name} mark touches")
            continue
        gap = min(gap_between(mark, pieces[0]) for mark in pieces[1:])
        if gap < HAMZA_CLEARANCE:
            close.append(f"{name} {gap:.0f}")
    check(f"{style} hamza, madda, wasla and small tah clear their letter by {HAMZA_CLEARANCE}", not close,
          ", ".join(close))
    tall = bounds(glyphset, "l")[3]
    off = []
    for name in forms_of(glyphset, TALL_STROKES):
        top = bounds(glyphset, name)[3]
        if not tall <= top <= tall + TOP_TOLERANCE:
            off.append(f"{name} {top:.0f}")
    for name in forms_of(glyphset, CAPPED_STROKES):
        top = max(y for _, y in outer_contours(glyphset, name)[0])
        if not CAP <= top <= CAP + TOP_TOLERANCE:
            off.append(f"{name} {top:.0f} under its mark")
    check(f"{style} alef and lam stand at l's height, at the capitals' under a mark", not off,
          ", ".join(off) or f"{tall:.0f}, {CAP}")


def check_weight(built: BuiltWeight, style: str, family: Family) -> None:
    font, glyphset, path = built.font, built.glyphset, built.path
    check_nib(font, glyphset, style, family)
    check_heights(font, glyphset, style, family)
    check_spacing(font, glyphset, style, family)
    check_tabular(font, glyphset, style, family)
    check_distinct(font, glyphset, style, family)
    check_quotes(font, glyphset, style)
    check_points(font, glyphset, style, family)
    check_attached_anchors(font, glyphset, style)
    check_advance_box(font, glyphset, style)
    check_hanging(font, glyphset, style, path, family)
    check_kerning(font, glyphset, style, path)
    check_arabic_joins(font, glyphset, style)
    check_arabic_marks(font, glyphset, style)
    check_hamza_size(glyphset, style, family)
    check_open_heads(glyphset, style)
    check_arabic_digits(font, glyphset, style, family)


def check_family(family: Family, font_dir: Path) -> None:
    print(f"{family.name} design check")
    weights = {}
    for style in family.styles:
        path = font_dir / f"{family.id}-{style}.ttf"
        if not path.is_file():
            check(f"{style} font present", False, str(path))
            continue
        font = TTFont(path)
        weights[style] = BuiltWeight(path, font, font.getGlyphSet())
        check_weight(weights[style], style, family)
    for module in (*SHARED_CHECKS, *family.modules):
        if (FAMILY_CHECKS / f"{module}.py").is_file():
            importlib.import_module(f"family_checks.{module}").run(FontSet(family, weights), check)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    add_family_option(parser)
    parser.add_argument("--font-dir", type=Path, default=MODULE / "fonts" / "ttf",
                        help="directory containing a <family>-<style>.ttf for every weight")
    args = parser.parse_args()
    for family in chosen_families(args):
        check_family(family, args.font_dir)
    if failures:
        raise SystemExit(f"{len(failures)} design check(s) failed")
    print("All design checks passed.")


if __name__ == "__main__":
    main()
