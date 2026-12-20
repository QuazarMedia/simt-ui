"""Simt Latin: figures.

Lining figures at capital height on one tabular advance, so columns of
numbers align. They take the lowercase nib, the round letters' superellipse
and the shared terminals; the zero carries the nuqta so it never reads as O.
"""
import math

from geom import Nib, poly
from latin_base import B, FIG, FIGW, OVC, centre, rotated180


def _wd(b):
    return b.W / b.sx


def _fig(b, name, uni):
    """Centre the ink on the tabular advance (Bold widens with its design)."""
    return centre(b, FIGW * b.sx, name, uni)


def g_zero(P):
    b = B(P)
    b.oval(226, FIG / 2, 226, FIG / 2 + OVC, k=0.62)
    counter = 2 * b.x(226) - 2 * b.W
    b.dot(226, FIG / 2, min(b.P["dot"] * 0.9, counter * 0.42))
    return _fig(b, "zero", 0x30)


def g_one(P):
    b = B(P)
    xs = 330
    b.stem(xs, 0, FIG + 4, top="cut")
    # the flag falls from the stem's upper left to a square tip. Its upper
    # edge starts on the stem's top left corner, so the flag runs on from the
    # bearing cut in one corner, and its square start is buried in the stem.
    w = b.W * 0.92
    corner = (b.x(xs) - b.W / 2, FIG + 4 - b.drop)
    tip = b.pt((xs - 205, FIG - 200))
    nib, start = Nib(w, b.ratio), corner
    for _ in range(12):
        dx, dy = tip[0] - start[0], tip[1] - start[1]
        ln = math.hypot(dx, dy)
        ox, oy = nib.offset(-dy / ln, dx / ln)
        start = (corner[0] + ox, corner[1] + oy)
    p = b.path((start[0] / b.sx, start[1])).L((xs - 205, FIG - 200))
    b.stroke(p, w, end=("tilt", 0))
    return _fig(b, "one", 0x31)


def g_two(P):
    b = B(P)
    W, H = _wd(b), b.H
    yt = FIG + OVC - H / 2
    # the diagonal runs down to the baseline, cut level with the bar, so its
    # left edge is the figure's foot: xe puts that edge at x = 0
    xe = b.across(-124)
    p = b.spline([(W / 2 + 12, FIG - 150, 76), (230, yt, 0), (405, FIG - 190, -90),
                  (300, 330, -128, 0.95), (xe, 0, -124)], 1.04)
    b.stroke(p, start=("tilt", 10), end=("cut", 0))
    b.bar(xe + W / 4, 452, 0)
    return _fig(b, "two", 0x32)


def g_three(P):
    b = B(P)
    W, H = _wd(b), b.H
    yt = FIG + OVC - H / 2
    yb = -OVC + H / 2
    ym = FIG * 0.56
    up = b.spline([(W / 2 + 6, FIG - 140, 78), (220, yt, 0), (396, FIG - 170, -90),
                   (210, ym, 180)], 1.04)
    b.stroke(up, start=("tilt", 10))
    lo = b.spline([(200, ym, 0), (416, FIG * 0.27, -90), (215, yb, 180),
                   (W / 2 - 4, 132, 120)], 1.04)
    b.stroke(lo, end=("tilt", -8))
    return _fig(b, "three", 0x33)


def g_four(P):
    b = B(P)
    H = b.H
    xs = 360
    yb = 190
    b.stem(xs, 0, FIG)
    b.bar(0, 470, yb)
    # the diagonal's outer edge runs from the bar's top left corner to the
    # stem's top left corner, flush with both; where it is wider than the
    # stem at the top, the stem's right edge trims it
    sl, sr = b.x(xs) - b.W / 2, b.x(xs) + b.W / 2
    bl, br, tr, tl = b.slant((sl / b.sx, FIG), (0, yb + H), b.W * 0.92, top_edge=-1, bottom_edge=-1)
    if tr[0] > sr:
        t = (sr - br[0]) / (tr[0] - br[0])
        b.c += poly(bl, br, (sr, br[1] + t * (tr[1] - br[1])), (sr, FIG), tl)
    else:
        b.c += poly(bl, br, tr, tl)
    return _fig(b, "four", 0x34)


def g_five(P):
    b = B(P)
    W, H = _wd(b), b.H
    yb = -OVC + H / 2
    x0 = 70
    b.bar(x0, 420, FIG - H)
    # one stroke: down the upright from the top, a corner, then round the
    # bowl; the upright's own top end is the bar's left end, so its leaning
    # side runs straight up to the top
    lean = 12 / (FIG - H / 2 - 395)
    p = b.path((x0 + lean * H / 2, FIG)).L((x0 - 12, 395))
    bowl = b.spline([(x0 - 12, 395, 40), (235, 452, 0), (420, 232, -90), (215, yb, 180),
                     (W / 2 - 8, 125, 124)], 1.04)
    p.segs += bowl.segs
    p.cur = bowl.cur
    b.stroke(p, start=("cut", 0), end=("tilt", -8))
    return _fig(b, "five", 0x35)


def _six(b):
    W, H = _wd(b), b.H
    cx, ry = 226, 236
    b.oval(cx, ry - OVC, cx, ry)
    yt = FIG + OVC - H / 2
    p = b.spline([(W / 2, 230, 90), (250, yt, 0, 1.0), (420, FIG - 120, -42)], 1.0)
    b.stroke(p, end=("tilt", 8))


def g_six(P):
    b = B(P)
    _six(b)
    return _fig(b, "six", 0x36)


def g_nine(P):
    b = B(P)
    _six(b)
    b.c = rotated180(b.c, b.x(226), FIG / 2)
    return _fig(b, "nine", 0x39)


def g_seven(P):
    b = B(P)
    H = b.H
    b.bar(0, 452, FIG - H)
    # the diagonal's right edge runs down from the bar's lower right corner
    b.c += poly(*b.slant((452, FIG - H), (165, 0), b.W * 0.96, top_edge=1))
    return _fig(b, "seven", 0x37)


def g_eight(P):
    b = B(P)
    H = b.H
    cx = 226
    rt, rb = 190, 220
    top_ry = 176 + OVC
    bot_ry = 200 + OVC
    b.oval(cx, FIG + OVC - top_ry, rt, top_ry)
    b.oval(cx, bot_ry - OVC, rb, bot_ry)
    return _fig(b, "eight", 0x38)


FIGURES = [g_zero, g_one, g_two, g_three, g_four, g_five, g_six, g_seven, g_eight, g_nine]
