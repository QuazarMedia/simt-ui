"""Kerning that keeps a stroke hanging past its letter's advance (the f's
hook, the j's tail, the bars of đ and ħ) clear of the letter beside it.

Those strokes hang over the neighbour's space, so the letter's body is
spaced like any other; against the few neighbours that reach into the same
height (a bracket, a quote, an accented i, a capital, a descender) the pair
opens just enough to keep the two inks apart. The gaps are measured on each
weight's own outlines, so a bolder weight gets its own values."""

from __future__ import annotations

import math
import unicodedata
from collections.abc import Callable, Sequence

from geom import Contour, flatten, shift
from latin_base import Glyph

Profile = dict[int, tuple[float, float]]

# Heights sampled for the gap between two inks, every STEP units.
STEP = 10
LOW, HIGH = -400, 1100
UNSPACED = ("Mn", "Mc", "Me", "Zs", "Zl", "Zp", "Cc", "Cf")
ARABIC_BLOCKS = ((0x0600, 0x06FF), (0x0750, 0x077F), (0x08A0, 0x08FF), (0xFB50, 0xFDFF),
                 (0xFE70, 0xFEFF))


def spaced(codepoint: int) -> bool:
    """A glyph set beside its neighbours: any letter but an Arabic one,
    which joins, and any figure, punctuation or symbol."""
    if unicodedata.category(chr(codepoint)) in UNSPACED:
        return False
    return not any(lo <= codepoint <= hi for lo, hi in ARABIC_BLOCKS)


def profile(contours: Sequence[Contour]) -> Profile:
    """The ink's leftmost and rightmost x at each sampled height."""
    out: Profile = {}
    for contour in contours:
        pts = flatten(contour)
        for p, q in zip(pts, pts[1:] + pts[:1]):
            lo, hi = sorted((p[1], q[1]))
            for y in range(math.ceil(lo / STEP) * STEP, math.floor(hi / STEP) * STEP + 1, STEP):
                if y < LOW or y > HIGH or hi == lo:
                    continue
                x = p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])
                left, right = out.get(y, (x, x))
                out[y] = (min(left, x), max(right, x))
    return out


def gap(first: Profile, advance: float, second: Profile) -> float:
    """The least horizontal air between two inks set side by side."""
    rows = first.keys() & second.keys()
    return min((second[y][0] + advance - first[y][1] for y in rows), default=math.inf)


def clearance_pairs(glyphs: Sequence[Glyph], clear: float) -> list[tuple[str, str, int]]:
    """A positive kern, in steps of 5, for each pair in which a glyph's
    hanging stroke comes closer than `clear` to its neighbour's ink."""
    by = {g.name: g for g in glyphs}

    def ink(g: Glyph) -> list[Contour]:
        if g.contours:
            return g.contours
        return [c for name, dx, dy in g.components for c in shift(ink(by[name]), dx, dy)]

    shapes: dict[str, tuple[Profile, float]] = {}
    for g in glyphs:
        if g.kind == "base" and any(spaced(u) for u in g.uni):
            p = profile(ink(g))
            if p:
                shapes[g.name] = (p, g.adv)

    def hangs(test: Callable[[float, float, float], bool]) -> list[str]:
        return [name for name, (p, adv) in shapes.items()
                if test(min(lo for lo, _ in p.values()), max(hi for _, hi in p.values()), adv)]

    right = hangs(lambda lo, hi, adv: hi > adv)
    left = hangs(lambda lo, hi, adv: lo < 0)
    candidates = dict.fromkeys([(a, b) for a in right for b in shapes]
                               + [(a, b) for b in left for a in shapes])
    pairs = []
    for a, b in candidates:
        (pa, adv), (pb, _) = shapes[a], shapes[b]
        short = clear - gap(pa, adv, pb)
        if short > 0:
            pairs.append((a, b, 5 * math.ceil(short / 5)))
    return pairs
