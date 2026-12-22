"""Simt Arabic: the letters.

Each family returns {form: Glyph} for the forms it has (isol, init, medi,
fina). The shapes share a handful of parts drawn by `arabic_base.A`: the
tooth whose foot turns into the join, the bowl that rises to a cut tip, the
lying loop of sad and tah, the round head of meem, feh, qaf and waw, and the
nuqta. Heights are drawn in the frame's units (ALEF, TOOTH, SEEN, BOWL), each
short letter near the teeth; `A.finish` sets them at their size. Dots,
hamzas and madda keep off the letter by a gap in font units.
"""
from __future__ import annotations

import math
from collections.abc import Mapping
from typing import Optional

from arabic_base import ALEF, BOWL, HEAD, SEEN, TAIL, TALL, TIP, TOOTH, YEH, YEH_TIP, A, overlap
from arabic_marks import arabic_digits, arabic_features, arabic_punct, mark_glyphs
from geom import Cap
from latin_base import CUT, Glyph, oval_arc_path

Forms = dict[str, Glyph]
Params = Mapping[str, object]

FORMS = ("isol", "init", "medi", "fina")


def _name(base: str, form: str) -> str:
    return base if form == "isol" else f"{base}.{form}"


def _uni(uni: Optional[int], form: str) -> Optional[int]:
    return uni if form == "isol" else None


# ====================================================================== teeth

def tooth_forms(P: Params, name: str, n: int = 0, below: bool = False, top: float = TOOTH,
                hamza: bool = False) -> Forms:
    """Initial and medial beh, teh, theh, peh, noon and yeh: one tooth."""
    out = {}
    for form in ("init", "medi"):
        a = A(P)
        xc = a.f + 50 + a.v / 2
        a.tooth(xc, top, exit=0, back=form == "medi")
        right: object = "S"
        if form == "medi":
            right = xc + a.v / 2 + 30
            a.join(xc, right)
        a.freeze()
        if n:
            xd = xc - 8 if below else xc - 6
            if form == "init" and a.body:
                # the pair keeps over its tooth, off the letter before and its madda
                xd = min(xd, (a.body[2] - a.d * 1.15) / a.wx)
            if below:
                a.dots(n, xd, 0, below=True, gap=70)
            else:
                a.dots(n, xd, top, gap=70)
        if hamza:
            a.hamza(xc - 12 if form == "init" else xc + 4, top, s=0.78, gap=100)  # init: off a madda
        a.ax = xc
        out[form] = a.finish(_name(name, form), None, "join", right)
    return out


def _left_tip(a: A, xl: float) -> list[tuple[float, ...]]:
    """Nodes that end a baseline stroke in beh's tip: one quarter turn from
    the baseline up to a cut end over xl, as high in every weight."""
    return [(xl + 150 + a.e * 0.5, a.h / 2, 180), (xl - 6, a.top(TIP), 96)]


def beh_family(P: Params, name: str, n: int, below: bool, uni: int) -> Forms:
    """beh: a tooth joined on, a long flat boat alone or at the end."""
    out = tooth_forms(P, name, n, below)
    for form in ("isol", "fina"):
        a = A(P)
        h, f = a.h, a.f
        xl, xr = 0.0, 430 + a.e
        tail = _left_tip(a, xl)
        if form == "isol":
            head = [(xr, a.top(300), -90), (xr, h / 2 + f, -90), (xr - f, h / 2, 180)]
            a.nodes(head + tail, start=a.rise, end=a.rise)
            right: object = "S"
        else:
            right = xr + 30
            a.nodes([(right, h / 2, 180)] + tail, end=a.rise)
        a.freeze()
        xm = (xl + xr) / 2 - 10
        if n:
            if below:
                a.dots(n, xm, 0, below=True, gap=70)
            else:
                a.dots(n, xm, h, gap=150)   # clear of the boat at small sizes
        a.ax = xm
        out[form] = a.finish(_name(name, form), _uni(uni, form), "T", right)
    return out


def noon(P: Params) -> Forms:
    out = tooth_forms(P, "uni0646", 1)
    for form in ("isol", "fina"):
        a = A(P)
        h, f = a.h, a.f
        xr = 280 + a.e
        if form == "isol":
            entry = [(xr, a.top(340), -90), (xr, 30, -90)]
            right: object = "S"
            start = a.rise
        else:
            right = xr + f + 40
            entry = [(right, h / 2, 180), (xr + f * 0.8, h / 2, 180), (xr, h / 2 - f * 0.8, -90)]
            start = "butt"
        xm = a.bowl(entry, 0, TIP, start=start)
        a.freeze()
        a.dots(1, xm + 6, 180)
        a.ax = xm
        out[form] = a.finish(_name("uni0646", form), _uni(0x646, form), "T", right)
    return out


def yeh_family(P: Params, name: str, uni: int, n_joined: int = 2, n_alone: int = 2,
               hamza: bool = False) -> Forms:
    """yeh, alef maksura, yeh with hamza and the Farsi yeh: a tooth joined
    on, a wide shallow bowl alone or at the end, with dots under the bowl."""
    out = tooth_forms(P, name, n_joined, below=True, hamza=hamza)
    for form in ("isol", "fina"):
        a = A(P)
        h, f = a.h, a.f
        xr = 340 + a.e   # as round as noon's bowl, a little wider
        if form == "isol":
            entry = [(xr - 30, 300, 182), (xr - 135, 232, 270), (xr - 50, 156, -12),
                     (xr, 70, -90)]
            right: object = "O"
            start = ("tilt", 0)
        else:
            right = xr + f + 40
            entry = [(right, h / 2, 180), (xr + f * 0.8, h / 2, 180), (xr, h / 2 - f * 0.8, -90)]
            start = "butt"
        xm = a.bowl(entry, 0, YEH_TIP, depth=YEH, bottom=xr * 0.5, start=start)
        a.freeze()
        if n_alone:
            a.dots(n_alone, xm + 20, YEH, below=True, gap=60)
        if hamza:
            # alone, in the lap between the bowl's tip and the S head; over the bowl at the end
            if form == "isol":
                a.hamza(xr - 225 - a.e * 0.5, h, s=0.76, w=0.52, gap=90)
            else:
                a.hamza(xm - 16, h, s=0.76, w=0.52, gap=64)
        a.ax = xm + 20
        out[form] = a.finish(_name(name, form), _uni(uni, form), "T", right)
    return out


def seen_family(P: Params, name: str, uni: int, dots3: bool = False) -> Forms:
    """seen and sheen: three short teeth, a noon bowl alone or at the end."""
    out = {}
    for form in FORMS:
        a = A(P)
        pitch = a.v + 76 + a.e * 0.25
        bowl = form in ("isol", "fina")
        x1 = 300 + a.e if bowl else a.f + 40 + a.v / 2
        xs = [x1, x1 + pitch, x1 + 2 * pitch]
        joined_right = form in ("medi", "fina")
        if bowl:
            a.bowl([(x1, a.top(SEEN), -90), (x1, 30, -90)], x1 - 270 - a.e, TIP, start=a.rise)
        else:
            a.tooth(x1, SEEN, exit=0, back=True)
        for i in (1, 2):
            a.tooth(xs[i], SEEN, exit=xs[i - 1], back=i == 1 or joined_right)
        right: object = "S"
        if joined_right:
            right = xs[2] + a.v / 2 + 30
            a.join(xs[2], right)
        a.freeze()
        if dots3:
            a.dots(3, xs[1], SEEN, gap=70)
        a.ax = xs[1]
        out[form] = a.finish(_name(name, form), _uni(uni, form), "T" if bowl else "join", right)
    return out


def _lying_loop(a: A, x0: float) -> tuple[float, float, float]:
    """The flat loop of sad and tah on the baseline, its outer edge from x0 and
    its top near the teeth. Returns its centre x, outer width and height."""
    cw, ch = 200 - a.e * 0.6, 196 - a.e * 2.2
    rx, ry = cw / 2 + a.v, ch / 2 + a.h
    a.loop(x0 + rx, ry, cw, ch, k=0.66)
    return x0 + rx, 2 * rx, 2 * ry


def sad_family(P: Params, name: str, uni: int, dot: bool = False) -> Forms:
    """sad and dad: a small tooth, then a flat loop."""
    out = {}
    for form in FORMS:
        a = A(P)
        bowl = form in ("isol", "fina")
        xt = 300 + a.e if bowl else a.f + 40 + a.v / 2
        if bowl:
            a.bowl([(xt, a.top(SEEN - 70), -90), (xt, 30, -90)], xt - 270 - a.e, TIP, start=a.rise)
        else:
            a.tooth(xt, SEEN - 70, exit=0, back=True)
        cx, width, high = _lying_loop(a, xt + a.v / 2 + 34)
        a.join(xt, cx)
        right: object = "O"
        if form in ("medi", "fina"):
            right = cx + width / 2 + 24
            a.join(cx, right)
        a.freeze()
        if dot:
            a.dots(1, cx, high, gap=70)
        a.ax = cx
        out[form] = a.finish(_name(name, form), _uni(uni, form), "T" if bowl else "join", right)
    return out


def tah_family(P: Params, name: str, uni: int, dot: bool = False) -> Forms:
    """tah and zah: the flat loop with an upright rising from its left."""
    out = {}
    for form in FORMS:
        a = A(P)
        x0 = 24.0
        cx, width, high = _lying_loop(a, x0)
        xs = x0 + width * 0.3
        a.stem(xs, high - a.h, ALEF)
        if form in ("init", "medi"):
            a.join(0, cx)
        right: object = "O"
        if form in ("medi", "fina"):
            right = x0 + width + 24
            a.join(cx, right)
        a.freeze()
        if dot:
            a.dots(1, xs + width * 0.36, high, gap=60)
        a.ax = cx + 20
        left = "join" if form in ("init", "medi") else "O"
        out[form] = a.finish(_name(name, form), _uni(uni, form), left, right)
    return out


# ====================================================================== hah, ain

def _c_bowl_nodes(a: A, xl: float, xt: float, side: float = -40) -> list[tuple[float, ...]]:
    """The open bowl of hah and ain after its start: down the left side,
    along the bottom, and up to a tail on the right. side: the height at
    which the left side runs straight down."""
    yb = a.low(BOWL)
    return [(xl, side, 270), (xl + 210 + a.e * 0.4, yb, 0), (xt, yb + 70, 38)]


def _hat(a: A) -> float:
    """The centre line of the joined hah's hat at its free end: its top edge
    level with the teeth, under the head of the hah alone."""
    return TOOTH - a.h / 2


def _hah_joined(a: A, form: str) -> tuple[object, float, float, float]:
    """The joined hah: a '>' over the line. Its hat starts free and high on
    the left and runs right to a point; from the point the body comes back
    down and left onto the baseline, which carries the joins. The point on
    the right is what tells it from the initial ain, round and open to the
    right. Returns (right side, hat's free end x, point x, landing x)."""
    h = a.h
    xl = 34 + a.v / 2
    xv = xl + 232 + a.e * 0.9
    yl = _hat(a)
    yv = yl - 38
    xf = xl + 30 + a.e * 0.3
    hat = a.path((xl, yl)).L((xv, yv))
    body = a.spline([(xv, yv, 234), (xf, h / 2, 180), (0, h / 2, 180)])
    a.stroke(a.chain(hat, body), start=("cut", 90 + CUT))
    right: object = "S"
    if form == "medi":
        right = xv + a.v / 2 + 30
        a.join(xf, right)
    return right, xl, xv, xf


def hah_family(P: Params, name: str, uni: int, dot: Optional[str] = None) -> Forms:
    """hah, jeem, khah, tcheh. Alone and final: a flat head whose left end
    turns, in one stroke, into a round open bowl wide enough to hold its
    dots; at the end, the join rises into the head's point round, as a
    tooth's foot does. Joined on: the '>' of `_hah_joined`. dot: None, 'below' (jeem),
    'above' (khah), 'three' (tcheh)."""
    out = {}
    for form in FORMS:
        a = A(P)
        h = a.h
        if form in ("init", "medi"):
            right, xl, xv, xf = _hah_joined(a, form)
            a.freeze()
            if dot == "above":
                a.dots(1, (xl + xv) / 2 - 10, _hat(a) + h / 2, gap=60)
            elif dot in ("below", "three"):
                a.dots(1 if dot == "below" else 3, (xf + xv) / 2 + 10, 0, below=True, gap=70)
            a.ax = (xl + xv) / 2
            out[form] = a.finish(_name(name, form), _uni(uni, form), "join", right)
            continue
        xb = 200 + a.e * 1.1
        xr = xb + 214 + a.e * 1.8
        right = "S"
        if form == "fina":
            # the join turns up round, as a tooth's foot does, and leans in
            # to the head's point: no corner on the line
            f = a.f
            xk = xr + 40
            right = xk + f + 16
            ln = math.hypot(xr - xk, HEAD - h / 2)
            ux, uy = (xr - xk) / ln, (HEAD - h / 2) / ln
            head = a.path((right, h / 2)).L((xk + f, h / 2))
            head.C((xk + f * 0.45, h / 2), (xk + ux * f * 0.45, h / 2 + uy * f * 0.45),
                   (xk + ux * f, h / 2 + uy * f))
            head.L((xr, HEAD)).L((xb, HEAD))
        else:
            head = a.path((xr, HEAD)).L((xb, HEAD))
        body = a.spline([(xb, HEAD, 208)] + _c_bowl_nodes(a, a.v / 2, xr + 20))
        start: object = "butt" if form == "fina" else ("tilt", -CUT)
        a.stroke(a.chain(head, body), start=start, end=a.rise)
        a.freeze()
        if dot == "above":
            a.dots(1, (xb + xr) / 2, HEAD + h / 2, gap=70)
        elif dot in ("below", "three"):
            # centred on the counter's roomiest point; three give back part
            # of the weight's growth, as the bold counter grows less than
            # its dots do
            n = 1 if dot == "below" else 3
            d = a.d if n == 1 else a.d - a.e * 0.45
            cy = 20 + a.e * 1.1
            top = cy + d * (0.5 + math.tan(math.radians(CUT)) / 2) + (d * 0.725 if n == 3 else 0)
            a.dots(n, xr - 163 - a.e * 0.9, top, below=True, size=d)
        a.ax = (xb + xr) / 2
        out[form] = a.finish(_name(name, form), _uni(uni, form), "O", right)
    return out


def ain_family(P: Params, name: str, uni: int, dot: bool = False) -> Forms:
    """ain and ghain: an open head on the baseline (initial), a closed
    triangle on the join (medial), each over the hah bowl alone or final."""
    out = {}
    for form in FORMS:
        a = A(P)
        h = a.h
        right: object = "O"
        if form in ("init", "isol"):
            low = 0.0 if form == "init" else 100.0
            if form == "init":
                # a tall round c standing on the line, open to the right: the
                # curve on the left is what tells it from the joined hah's point
                rx, ry = 116 + a.e * 0.6, 180 + a.e * 0.2
                cx = 40 + rx
                a.oval_arc(cx, ry, rx, ry, 34, 270, start=("tilt", 0))
                a.join(0, cx)      # the foot ends square, level with the curve's
            else:
                rx, ry = 124 + a.e * 0.4, 130
                cx = 40 + rx
                arc = oval_arc_path(cx, low + ry, rx - a.v / 2, ry - a.h / 2, 42, 262)
                bowl = a.spline([(*arc.cur, 226)] + _c_bowl_nodes(a, a.v / 2, cx + rx + 40))
                # one path, so the waist's point is one straight cut
                a.stroke(a.chain(a.bend(arc), bowl), start=("tilt", 0), end=a.rise)
            top = low + 2 * ry
            xm = cx
        elif form == "medi":
            # a smaller head than the final's, under the teeth; its sides lean
            # a little more than the final's, so its top corners are cut as those are
            half, neck = 107 + a.e * 0.9, 38 + a.e * 0.6
            xm = 40 + a.v / 2 + half
            yt = TOOTH - 40 + a.e * 0.6 - h / 2
            head = a.path((xm + neck, h / 2)).L((xm + half, yt)).L((xm - half, yt)).L((xm - neck, h / 2))
            top = yt + h / 2
            right = xm + half + 56
            a.stroke(head, start=("cut", 0), end=("cut", 0))
            a.join(0, right)
        else:
            xa, xb2 = 40 + a.v / 2, 316 + a.e * 2.4
            xm = (xa + xb2) / 2
            yt = TOOTH - 10 + a.e * 0.6 - h / 2
            head = a.path((xm + 56, h / 2)).L((xb2, yt)).L((xa, yt)).L((xm - 56, h / 2))
            top = yt + h / 2
            right = xb2 + 56
            # the bowl leaves the head level and turns down low, so its inside
            # is one round curve and not a fold under the join
            bowl = a.spline([(xm - 56, h / 2, 184)]
                            + _c_bowl_nodes(a, a.v / 2 - 10, xb2 + 10, side=-78))
            a.stroke(a.chain(head, bowl), start=("cut", 0), end=a.rise)
            a.join(xm - 56, right)     # to the left leg, so the head is closed
        a.freeze()
        if dot:
            a.dots(1, xm, top, gap=70)
        a.ax = xm
        left = "join" if form in ("init", "medi") else "O"
        out[form] = a.finish(_name(name, form), _uni(uni, form), left, right)
    return out


# ====================================================================== dal, reh, waw

def dal_family(P: Params, name: str, uni: int, dot: bool = False) -> Forms:
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        h, f = a.h, a.f
        xl, xr = 0.0, 220 + a.e
        a.nodes([(xl + 70, 330, -34), (xr, 150, -90), (xr - f, h / 2, 180), (xl, h / 2, 180)],
                start=("tilt", 0))
        right: object = "S"
        if form == "fina":
            right = xr + 50
            a.join(xr - f, right)
        a.freeze()
        if dot:
            a.dots(1, xl + 80, 330 + h / 2, gap=38)
        a.ax = (xl + xr) / 2
        out[form] = a.finish(_name(name, form), _uni(uni, form), "T", right)
    return out


def _tail(a: A, nodes: list[tuple[float, ...]], start: Cap = "butt") -> None:
    """The reh and waw tail: down and away to the left under the line, thinning
    to its end. It ends at x = 0 with its lower edge, thinned, at TAIL's depth,
    so the underside never turns up again."""
    thin = 0.78
    end = a.low(TAIL) - a.h * a.s * (1 - thin) / 2
    a.nodes(nodes + [(0, end, 196)], start=start, end=("tilt", 0),
            profile=[(0.0, 1.0), (0.6, 1.0), (1.0, thin)])


def reh_family(P: Params, name: str, uni: int, n: int = 0) -> Forms:
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        h = a.h
        xr = 190 + a.e * 0.6
        if form == "isol":
            _tail(a, [(xr, a.top(290), -90), (xr, 60, -90), (xr - 70, a.low(TAIL) + 55, 228)],
                  start=a.rise)
            right: object = "S"
            dot_y, gap = 290.0, 70
        else:
            right = xr + 70
            _tail(a, [(right, h / 2, 180), (xr + 34, h / 2, 180), (xr - 60, a.low(TAIL) + 55, 228)])
            dot_y, gap = h, 80
        a.freeze()
        if n:
            a.dots(n, xr - 6, dot_y, gap=gap)
        a.ax = xr
        out[form] = a.finish(_name(name, form), _uni(uni, form), "T", right)
    return out


def waw_family(P: Params, name: str = "uni0648", uni: int = 0x648, hamza: bool = False) -> Forms:
    """waw: the round head, its right side running down into the reh tail."""
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        cx, rx, ry = _head(a, 60 + a.e * 0.5)
        xa = cx + rx - a.v / 2
        # the side leaves the head straight down and only leans in: at a flatter
        # angle it swung out past the head first; and the tail falls to its end
        _tail(a, [(xa, ry, -90), (xa - 26, a.low(TAIL) + 124 + 40 * a.heavier, 250)])
        right: object = "O"
        if form == "fina":
            right = xa + 70
            a.join(xa - 10, right)
        a.freeze()
        if hamza:
            a.hamza(cx, 2 * ry, s=0.8, gap=100)
        a.ax = cx
        out[form] = a.finish(_name(name, form), _uni(uni, form), "T", right)
    return out


# ====================================================================== loops

def _head(a: A, x0: float) -> tuple[float, float, float]:
    """The round head of meem, feh, qaf and waw: a loop on the baseline, its
    outer left edge at x0. Returns its centre x, outer half width and height."""
    cw, ch = 130 - a.e * 0.6, 196 - a.e * 0.6
    rx, ry = cw / 2 + a.v, ch / 2 + a.h
    a.loop(x0 + rx, ry, cw, ch)
    return x0 + rx, rx, ry


def feh_family(P: Params, name: str, uni: int, qaf: bool = False) -> Forms:
    """feh and qaf: the round head and its dots on the line; alone or at the
    end, feh's boat runs on to beh's tip and qaf's left side drops into a bowl."""
    out = {}
    for form in FORMS:
        a = A(P)
        joined = form in ("init", "medi")
        cx, rx, ry = _head(a, 30 if joined else 320 + a.e)
        right: object = "O"
        if joined:
            a.join(0, cx)
        elif qaf:
            xn = cx - rx + a.v / 2
            a.bowl([(xn, ry, -90), (xn, 30, -90)], xn - 290 - a.e, TIP)
        else:
            a.nodes([(cx, a.h / 2, 180)] + _left_tip(a, 0), end=a.rise)
        if form in ("medi", "fina"):
            right = cx + rx + 24
            a.join(cx, right)
        a.freeze()
        a.dots(2 if qaf else 1, cx, 2 * ry, gap=60)
        a.ax = cx
        out[form] = a.finish(_name(name, form), _uni(uni, form), "join" if joined else "T", right)
    return out


def meem_family(P: Params) -> Forms:
    """meem: the round head on the join, in the middle of a word too, with a
    tail straight down alone or at the end."""
    out = {}
    for form in FORMS:
        a = A(P)
        cx, rx, ry = _head(a, 30)
        right: object = "O"
        if form in ("init", "medi"):
            a.join(0, cx)
        if form in ("medi", "fina"):
            right = cx + rx + 24
            a.join(cx, right)
        if form in ("isol", "fina"):
            xt = cx - rx + a.v / 2
            a.nodes([(xt, ry, -90), (xt, -60, -90), (xt - 8, TAIL - 30, -96)], end=a.rise)
        a.freeze()
        a.ax = cx
        left = "join" if form in ("init", "medi") else "T"
        out[form] = a.finish(_name("uni0645", form), _uni(0x645, form), left, right)
    return out


def heh_family(P: Params, name: str = "uni0647", uni: int = 0x647, marbuta: bool = False) -> Forms:
    """heh and teh marbuta: a pointed loop alone, a tall split loop at the
    start, two counters across the join in the middle, a loop at the end."""
    out = {}
    forms = ("isol", "fina") if marbuta else FORMS
    for form in forms:
        a = A(P)
        h = a.h
        right: object = "O"
        if form == "isol":
            cw, ch = 100 - a.e * 0.4, 176 - a.e * 0.6
            rx, ry = cw / 2 + a.v, ch / 2 + h
            cx = rx
            a.loop(cx, ry, cw, ch, k=0.6)
            a.line((cx + rx * 0.1, 2 * ry - h / 2), (cx + rx * 0.42, 2 * ry + 46), end=a.rise)
            top = 2 * ry + 46
        elif form == "init":
            # a tall loop split by a light diagonal into two counters, each
            # kept open at every weight
            cw, ch = 124 + a.e * 0.8, 300 - a.e * 0.9
            rx, ry = cw / 2 + a.v, ch / 2 + h
            cx = rx + 20
            a.loop(cx, ry, cw, ch, k=0.62)
            # ends on the loop's centre line, so the butt corners stay in its stroke
            ex, ey = rx - a.v / 2, ry - h / 2
            a.line(*[(cx + ex * math.cos(math.radians(t)), ry + ey * math.sin(math.radians(t)))
                     for t in (214, 22)], w=a.v * 0.72)
            a.join(0, cx)
            top = 2 * ry
        elif form == "medi":
            cw, up, down = 92 - a.e * 0.4, 104 - a.e * 0.5, 112 - a.e * 0.5
            hi, lo = h + up + h, -(down + h)
            rx, ry = cw / 2 + a.v, (hi - lo) / 2
            cx = rx + 24
            a.loop(cx, (hi + lo) / 2, cw, hi - lo - 2 * h)
            right = cx + rx + 24
            a.join(0, right)
            top = hi
        else:
            cw, ch = 92 - a.e * 0.4, 150 - a.e * 0.6
            rx, ry = cw / 2 + a.v, ch / 2 + h
            cx = rx
            a.loop(cx, ry, cw, ch)
            right = cx + rx + 24
            a.join(cx, right)
            top = 2 * ry
        a.freeze()
        if marbuta:
            a.dots(2, cx - 10, top, gap=60)
        a.ax = cx
        left = "join" if form in ("init", "medi") else "O"
        out[form] = a.finish(_name(name, form), _uni(uni, form), left, right)
    return out


# ====================================================================== kaf, lam, alef

def _kaf_arms(a: A, xv: float, after: list[tuple[float, ...]], start_x: Optional[float] = None,
              gaf: bool = False) -> tuple[float, float]:
    """The kaf's '<': an arm from the alef height down to a vertex at xv,
    another down and right to a foot that turns left into the baseline and
    runs on through the `after` nodes. Returns (top x, foot x)."""
    h, f = a.h, a.f
    yv = 250 + a.e * 0.3
    xu = xv + 200 + a.e * 0.5
    xf = xv + 150 + a.e * 0.5
    dx, dy = xf - xv, yv - (h / 2 + f * 0.7)
    ln = (dx * dx + dy * dy) ** 0.5
    ang = -math.degrees(math.atan2(dy, dx))
    foot = a.spline([(xv, yv, ang), (xf, h / 2 + f * 0.7, ang), (xf - f * 0.8, h / 2, 180)]
                    + after)
    p = a.path((xu, a.top(ALEF))).L((xv, yv))
    p.segs += foot.segs
    p.cur = foot.cur
    a.stroke(p, start=a.rise, end=a.rise if after and after[-1][2] != 180 else "butt")
    if gaf:
        ux, uy = (xu - xv) / ln, (ALEF - yv) / ln
        n = (a.v + 56)
        ox, oy = -uy * n, ux * n
        a.line((xv + (xu - xv) * 0.45 + ox, yv + (ALEF - yv) * 0.45 + oy), (xu + ox + 12, ALEF + oy),
               w=a.v * 0.9, start=a.rise, end=a.rise)
    return xu, xf


def kaf_family(P: Params, name: str, uni: int, keheh: bool = False, gaf: bool = False) -> Forms:
    """kaf, keheh and gaf. Joined on, each is the '<' whose foot turns into
    the join. Alone or at the end, kaf stands on its own upright with the
    small mark inside its base, keheh and gaf keep the '<'; either way the
    base runs left to beh's tip."""
    out = {}
    for form in FORMS:
        a = A(P)
        h, f = a.h, a.f
        joined = form in ("init", "medi")
        right: object = "T"
        if joined or keheh:
            xv = 26 + a.v / 2 if joined else 300 + a.e
            after = [(0, h / 2, 180)] if joined else _left_tip(a, 0)
            xu, xf = _kaf_arms(a, xv, after, gaf=gaf)
            if form in ("medi", "fina"):
                right = xu + a.v / 2 + 30
                a.join(xf - f, right)
            a.ax = (xv + xu) / 2
        else:
            xs = 330 + a.e
            a.nodes([(xs, a.top(ALEF), -90), (xs, h / 2 + f, -90), (xs - f, h / 2, 180)]
                    + _left_tip(a, 0), start=a.rise, end=a.rise)
            right = "S"
            if form == "fina":
                right = xs + a.v / 2 + 30
                a.join(xs, right)
                a.square_foot(xs)
            xm = xs * 0.44
            a.hamza(xm, h, s=0.66, w=0.45, gap=92)
            a.ax = xm
        a.freeze()
        left = "join" if joined else "T"
        out[form] = a.finish(_name(name, form), _uni(uni, form), left, right)
    return out


def lam_family(P: Params) -> Forms:
    out = {}
    for form in FORMS:
        a = A(P)
        right: object = "S"
        if form in ("init", "medi"):
            xc = a.f + 30 + a.v / 2
            a.tooth(xc, TALL, exit=0, back=form == "medi")
            if form == "medi":
                right = xc + a.v / 2 + 30
                a.join(xc, right)
            left = "join"
        else:
            xs = 290 + a.e
            a.bowl([(xs, a.top(TALL), -90), (xs, 30, -90)], xs - 270 - a.e, TIP, start=a.rise)
            if form == "fina":
                right = xs + a.v / 2 + 40
                a.join(xs, right)
            left = "T"
            xc = xs
        a.freeze()
        a.ax = xc
        out[form] = a.finish(_name("uni0644", form), _uni(0x644, form), left, right)
    return out


def _alef_top(mark: Optional[str]) -> float:
    """Alef's height: the tallest stroke, but at the capital height under a
    hamza or madda, so the mark stands no higher than the letters' own."""
    return ALEF if mark in ("hamza_above", "madda") else TALL


def _alef_mark(a: A, x: float, mark: Optional[str]) -> None:
    if mark == "hamza_above":
        a.hamza(x + 8, ALEF, s=0.8, gap=88)
    elif mark == "hamza_below":
        a.hamza(x + 8, 0, s=0.8, gap=-118 - 140 * 0.8 - a.e * 0.6)
    elif mark == "madda":
        a.madda(x, ALEF, gap=90, s=0.84)   # narrower: off the dots of the teeth beside it


def alef_family(P: Params, name: str = "uni0627", uni: int = 0x627,
                mark: Optional[str] = None) -> Forms:
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        if form == "isol":
            a.stem(0, 0, _alef_top(mark))
            right: object = "S"
        else:
            right = a.f + 46
            a.tooth(0, _alef_top(mark), exit=right, toward=1, back=True)
        a.freeze()
        _alef_mark(a, 0, mark)
        a.ax = 0
        out[form] = a.finish(_name(name, form), _uni(uni, form), "S", right)
    return out


def lam_alef(P: Params, suffix: str, mark: Optional[str] = None) -> Forms:
    """Lam-alef: the lam's upright turns into a base that meets the alef
    slanting down to it. The alef stands on the baseline and the base runs
    into its foot, so the two meet in one flat bottom."""
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        xm = 170 + a.e * 0.5
        xr = xm + 140 + a.e * 0.5
        xa = a.v / 2
        top = a.top(_alef_top(mark))
        # half the foot's reach: the base ends inside the foot at any slant
        reach = a.across(math.degrees(math.atan2(top, (xm - xa) * a.wx))) / a.wx
        a.tooth(xr, TALL, exit=xm - reach / 2, back=form == "fina")
        a.line((xa, top), (xm, 0), start=a.rise, end=("cut", 0))
        right: object = "S"
        if form == "fina":
            right = xr + a.v / 2 + 40
            a.join(xr, right)
        a.freeze()
        _alef_mark(a, xa + 10, mark)
        a.ax = xr
        nm = "uni0644_" + suffix + (".fina" if form == "fina" else "")
        out[form] = a.finish(nm, None, "S", right, kind="lig")
    return out


def hamza_glyph(P: Params) -> Glyph:
    a = A(P)
    a.hamza(0, 0, s=1.4 * a.s, w=0.86, gap=20, letter=True)
    a.ax = 0
    return a.finish("uni0621", 0x621, "O", "O")


def tatweel(P: Params) -> Glyph:
    a = A(P)
    a.join(0, 220)
    a.ax = 110
    return a.finish("uni0640", 0x640, "join", 220)


# ====================================================================== assembly

DUAL: dict[str, Forms] = {}    # base glyph name -> its forms
RIGHT: dict[str, Forms] = {}


def build_arabic(P: Params) -> tuple[list[Glyph], str]:
    import latin as L
    fam: dict[str, Forms] = {}

    def reg(forms: Forms, dual: bool = True) -> None:
        base = forms["isol"].name
        (DUAL if dual else RIGHT)[base] = forms
        fam[base] = forms

    DUAL.clear()
    RIGHT.clear()
    reg(beh_family(P, "uni0628", 1, True, 0x628))
    reg(beh_family(P, "uni062A", 2, False, 0x62A))
    reg(beh_family(P, "uni062B", 3, False, 0x62B))
    reg(beh_family(P, "uni067E", 3, True, 0x67E))
    reg(noon(P))
    reg(yeh_family(P, "uni064A", 0x64A))
    reg(yeh_family(P, "uni0649", 0x649, n_joined=0, n_alone=0))
    reg(yeh_family(P, "uni0626", 0x626, n_joined=0, n_alone=0, hamza=True))
    reg(yeh_family(P, "uni06CC", 0x6CC, n_alone=0))     # Farsi yeh: dotted only when joined on
    reg(hah_family(P, "uni062C", 0x62C, "below"))
    reg(hah_family(P, "uni062D", 0x62D))
    reg(hah_family(P, "uni062E", 0x62E, "above"))
    reg(hah_family(P, "uni0686", 0x686, "three"))
    reg(dal_family(P, "uni062F", 0x62F), dual=False)
    reg(dal_family(P, "uni0630", 0x630, dot=True), dual=False)
    reg(reh_family(P, "uni0631", 0x631), dual=False)
    reg(reh_family(P, "uni0632", 0x632, 1), dual=False)
    reg(reh_family(P, "uni0698", 0x698, 3), dual=False)
    reg(seen_family(P, "uni0633", 0x633))
    reg(seen_family(P, "uni0634", 0x634, dots3=True))
    reg(sad_family(P, "uni0635", 0x635))
    reg(sad_family(P, "uni0636", 0x636, dot=True))
    reg(tah_family(P, "uni0637", 0x637))
    reg(tah_family(P, "uni0638", 0x638, dot=True))
    reg(ain_family(P, "uni0639", 0x639))
    reg(ain_family(P, "uni063A", 0x63A, dot=True))
    reg(feh_family(P, "uni0641", 0x641))
    reg(feh_family(P, "uni0642", 0x642, qaf=True))
    reg(kaf_family(P, "uni0643", 0x643))
    reg(kaf_family(P, "uni06A9", 0x6A9, keheh=True))
    reg(kaf_family(P, "uni06AF", 0x6AF, keheh=True, gaf=True))
    reg(lam_family(P))
    reg(meem_family(P))
    reg(heh_family(P))
    reg(heh_family(P, "uni0629", 0x629, marbuta=True), dual=False)
    reg(waw_family(P), dual=False)
    reg(waw_family(P, "uni0624", 0x624, hamza=True), dual=False)
    reg(alef_family(P), dual=False)
    reg(alef_family(P, "uni0623", 0x623, "hamza_above"), dual=False)
    reg(alef_family(P, "uni0625", 0x625, "hamza_below"), dual=False)
    reg(alef_family(P, "uni0622", 0x622, "madda"), dual=False)

    h = A(P).join_h
    glyphs: list[Glyph] = []
    for forms in fam.values():
        for f in FORMS:
            if f in forms:
                overlap(forms[f], f in ("init", "medi"), f in ("medi", "fina"), h)
                glyphs.append(forms[f])
    ligs = {}
    for alef, mark in (("uni0627", None), ("uni0623", "hamza_above"), ("uni0625", "hamza_below"),
                       ("uni0622", "madda")):
        la = lam_alef(P, alef, mark)
        ligs[alef] = la
        overlap(la["fina"], False, True, h)
        glyphs += [la["isol"], la["fina"]]
    glyphs.append(hamza_glyph(P))
    tw = tatweel(P)
    overlap(tw, True, True, h)
    glyphs.append(tw)
    marks = mark_glyphs(P)
    glyphs += marks
    glyphs += arabic_digits(P)
    latin_by = {g.name: g for g in L.build_latin(P)}
    glyphs += arabic_punct(latin_by)
    return glyphs, arabic_features(glyphs, fam, ligs, marks)
