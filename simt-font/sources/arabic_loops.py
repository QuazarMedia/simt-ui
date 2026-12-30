"""Simt Arabic: the loop letters, sad and dad, tah and zah, on one flat loop."""
from __future__ import annotations

from arabic import FORMS, Forms, Params, form_name, form_uni
from arabic_base import SEEN, TIP, A

# Where Simt Display and Simt Text stand the upright of tah and zah, of the
# loop's width: nearer the middle than Simt Font's, a silhouette of their own,
# which keeps the letter apart from the known faces once the upright is tall.
STEM_AT = 0.38


def _lying_loop(a: A, x0: float, counter: float = 200) -> tuple[float, float, float]:
    """The flat loop of sad and tah on the baseline, its outer edge from x0 and
    its top near the teeth. counter: its clear width in Regular. Returns its
    centre x, outer width and height."""
    cw, ch = counter - a.e * 0.6, 196 - a.e * 2.2
    rx, ry = cw / 2 + a.v, ch / 2 + a.h
    a.loop(x0 + rx, ry, cw, ch, k=0.66)
    return x0 + rx, 2 * rx, 2 * ry


def sad_family(P: Params, name: str, uni: int, dot: bool = False, counter: float = 200) -> Forms:
    """sad and dad: a small tooth, then a flat loop. counter: the loop's clear
    width in Regular."""
    out = {}
    for form in FORMS:
        a = A(P)
        bowl = form in ("isol", "fina")
        xt = 300 + a.e if bowl else a.f + 40 + a.v / 2
        if bowl:
            a.bowl([(xt, a.top(a.short(SEEN - 70)), -90), (xt, 30, -90)], xt - 270 - a.e,
                   a.short(TIP), start=a.rise)
        else:
            a.tooth(xt, a.short(SEEN - 70), exit=0, back=True)
        cx, width, high = _lying_loop(a, xt + a.v / 2 + 34, counter)
        a.join(xt, cx)
        right: object = "O"
        if form in ("medi", "fina"):
            right = cx + width / 2 + 24
            a.join(cx, right)
        a.freeze()
        if dot:
            a.dots(1, cx, high, gap=70)
        a.ax = cx
        out[form] = a.finish(form_name(name, form), form_uni(uni, form), "T" if bowl else "join", right)
    return out


def tah_family(P: Params, name: str, uni: int, dot: bool = False, full_stem: bool = False,
               stem_at: float = 0.3, dot_at: float = 0.36, dot_size: float = 1.0,
               dot_gap: float = 60, counter: float = 200) -> Forms:
    """tah and zah: the flat loop with an upright rising from its left.

    full_stem: the upright stands as high as alef and lam, not the capitals;
    stem_at: where the upright stands, of the loop's width; dot_at: how far
    zah's dot stands from the upright, of the same; dot_size: the dot against
    the family's; dot_gap: font units the dot is set over the loop's crest,
    under it when negative, where the loop has fallen away; counter: the
    loop's clear width in Regular."""
    out = {}
    for form in FORMS:
        a = A(P)
        x0 = 24.0
        cx, width, high = _lying_loop(a, x0, counter)
        xs = x0 + width * stem_at
        a.stem(xs, high - a.h, a.tall if full_stem else a.alef)
        if form in ("init", "medi"):
            a.join(0, cx)
        right: object = "O"
        if form in ("medi", "fina"):
            right = x0 + width + 24
            a.join(cx, right)
        a.freeze()
        if dot:
            a.dots(1, xs + width * dot_at, high, size=a.d * dot_size, gap=dot_gap)
        a.ax = cx + 20
        left = "join" if form in ("init", "medi") else "O"
        out[form] = a.finish(form_name(name, form), form_uni(uni, form), left, right)
    return out
