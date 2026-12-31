"""The Arabic letters with three dots, the currency signs and the direction controls Simt
Display and Simt Text add.

A currency sign is made of the family's own letters. It is given with the
letters, as a letter that is only ever alone, so that the family's drawings
make it.
"""
from __future__ import annotations

from collections.abc import Mapping
from types import SimpleNamespace

from arabic import Forms, Params
from arabic_base import TAIL, A, overlap
from arabic_marks import DIGIT
from geom import bbox, poly, shift
from latin_base import B, Glyph, scaled

DIRECTION_CONTROLS = (*range(0x202A, 0x202F), *range(0x2066, 0x206A))


def _to_be_set_at(P: Params, k: float) -> Params:
    """The values for letters drawn to be set at k of their size: the pen and the
    dots then come out as large as the text's."""
    return {**P, "W": P["W"] / k, "dot": P["dot"] / k}


def _rial(P: Params, draw: SimpleNamespace) -> Glyph:
    """The word rial in the letters' own forms, its alef and lam as high as the figures."""
    k = DIGIT / (P["design"].ascender + 6)
    Q = _to_be_set_at(P, k)
    alef = draw.alef_family(Q)["fina"]
    yeh = draw.yeh_family(Q, "uni064A", 0x64A)["init"]
    h = A(Q).join_h
    overlap(alef, False, True, h)
    overlap(yeh, True, False, h)
    ink, x = [], 0
    # from the left: lam, alef, yeh, reh
    for g in (draw.lam_family(Q)["isol"], alef, yeh, draw.reh_family(Q, "uni0631", 0x631)["isol"]):
        ink += shift(g.contours, x)
        x += g.adv
    b = B(P)
    b.c = scaled(ink, k, k)
    return b.fit("uniFDFC", 0xFDFC, "T", "S")


def _afghani(P: Params, draw: SimpleNamespace) -> Glyph:
    """The initial feh, its dot at the figures' height, over an upright that hangs
    under the line from the right of its loop as deep as a tail."""
    def head(values: Params, dotted: bool = True) -> Glyph:
        return draw.feh_family(values, "uni0641", 0x641, dotted=dotted)["init"]

    def fitted(values: Params) -> float:
        return DIGIT / bbox(head(values).contours)[3]

    # the pen is set for one scale, and its heavier dots then ask for a little less
    Q = _to_be_set_at(P, fitted(P))
    k = fitted(Q)
    dotted, loop = (scaled(head(Q, d).contours, k, k) for d in (True, False))
    _, _, right, top = bbox(loop)
    # as wide as the loop's side and flat at its middle, where that side stands upright:
    # one edge runs on into the other
    a = A(Q)
    left, middle = right - a.v * a.s * k, top / 2
    b = B(P)
    b.c = dotted + poly((left, TAIL), (right, TAIL), (right, middle), (left, middle))
    return b.fit("uni060B", 0x60B, "S", "O")


def letters(P: Params, draw: SimpleNamespace) -> tuple[Forms, ...]:
    return (
        draw.feh_family(P, "uni06A4", 0x6A4, dots3=True),             # veh
        draw.feh_family(P, "uni06A8", 0x6A8, qaf=True, dots3=True),   # the Tunisian gaf
        draw.kaf_family(P, "uni06AD", 0x6AD, dots3=True),             # ng
        {"isol": _afghani(P, draw)},
        {"isol": _rial(P, draw)},
    )


def signs(P: Params, latin_by: Mapping[str, Glyph]) -> list[Glyph]:
    """The embeddings, overrides and isolates: empty, with no advance."""
    return [Glyph(f"uni{u:04X}", u, 0) for u in DIRECTION_CONTROLS]
