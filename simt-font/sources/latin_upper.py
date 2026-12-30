"""Simt Latin: capitals.

Capitals are drawn with the lowercase nib a little heavier, and with square
tops: the bearing cut belongs to the lowercase entry stroke. Their bowls, arcs
and vees are the lowercase parts at capital size, so the two cases share one
construction.
"""
import math

from geom import poly
from latin_base import B, CAP, OVC, oval_arc_path, scaled
from latin_lower import s_path, vee

CW = 1.06          # capital stem over lowercase stem
CH = 1.05          # capital horizontal over lowercase horizontal


def _cb(P):
    """A builder whose nib is the capital nib."""
    b = B(P)
    b.W *= CW
    b.H *= CH
    b.ratio = b.H / b.W
    return b


def _wd(b):
    return b.W / b.sx


def _fit(b, name, uni, left, right):
    """Capitals take the lowercase spacing plus a little air."""
    sp = b.P["sp"]
    extra = {"S": 12, "O": 4, "V": 0, "T": 6}
    l = sp[left] + extra[left] if isinstance(left, str) else left
    r = sp[right] + extra[right] if isinstance(right, str) else right
    return b.fit(name, uni, l, r)


def g_H(P, name="H", uni=0x48, bar=True):
    b = _cb(P)
    W = _wd(b)
    xl, xr = W / 2, W / 2 + 520
    b.stem(xl, 0, CAP)
    b.stem(xr, 0, CAP)
    if bar:
        b.bar(xl, xr, CAP * 0.5 - b.H / 2 + 6)
    return _fit(b, name, uni, "S", "S")


def g_I(P):
    b = _cb(P)
    b.stem(_wd(b) / 2, 0, CAP)
    return _fit(b, "I", 0x49, "S", "S")


def g_E(P, name="E", uni=0x45, arms=(436, 400, 448)):
    b = _cb(P)
    W = _wd(b)
    xs = W / 2
    H = b.H
    b.stem(xs, 0, CAP)
    top, mid, bot = arms
    if top:
        b.bar(xs, top, CAP - H)
    if mid:
        b.bar(xs, mid, CAP * 0.5 - H / 2 + 6)
    if bot:
        b.bar(xs, bot, 0)
    return _fit(b, name, uni, "S", "T")


def g_F(P):
    return g_E(P, "F", 0x46, (430, 396, 0))


def g_L(P):
    return g_E(P, "L", 0x4C, (0, 0, 420))


def g_T(P):
    b = _cb(P)
    h = b.H
    # the bar is the nuqta drawn long: its ends lean on the bearing. It spans
    # 520, narrower than a square bar would, so T leaves less hole either side
    lean = h * math.tan(math.radians(b.design.cut)) / 2 / b.sx
    x0, x1 = 0, 520 - 2 * lean
    y0 = CAP - h
    b.poly((x0 - lean, y0), (x1 - lean, y0), (x1 + lean, CAP), (x0 + lean, CAP))
    b.stem((x0 + x1) / 2, 0, CAP - h / 2)
    return _fit(b, "T", 0x54, "T", "T")


# ---------------------------------------------------------------- round

O_RX = 346
O_RY = CAP / 2 + OVC


def g_O(P, name="O", uni=0x4F):
    b = _cb(P)
    b.oval(O_RX, CAP / 2, O_RX, O_RY, k=0.6)
    return _fit(b, name, uni, "O", "O")


def q_tail(b):
    """Q's tail, under a round capital's bowl."""
    # a horizon tail leaves the bowl's foot and runs out below the baseline
    yb = -OVC + b.H / 2
    p = b.spline([(O_RX - 34, yb - 2, -20), (O_RX + 150, -110, -22), (O_RX + 330, -150, -6)], 1.0)
    b.stroke(p, profile=[(0.0, 1.0), (0.45, 1.0), (1.0, 0.42)])


def g_Q(P):
    b = _cb(P)
    b.oval(O_RX, CAP / 2, O_RX, O_RY, k=0.6)
    q_tail(b)
    return _fit(b, "Q", 0x51, "O", "V")


def g_C(P):
    b = _cb(P)
    rx = O_RX - 22
    b.oval_arc(rx, CAP / 2, rx, O_RY, 44, 318, start=("tilt", 14), end=("tilt", -14), k=0.6)
    return _fit(b, "C", 0x43, "O", "T")


def g_G(P):
    b = _cb(P)
    W = _wd(b)
    rx = O_RX - 10
    # the bowl comes round and up the right side and stops level where the
    # bar sits on it, so the bar runs straight in from the bowl: no spur
    # stands beside the curve to leave a ledge where the two meet
    p = oval_arc_path(b.x(rx), CAP / 2, b.x(rx) - b.W / 2, O_RY - b.H / 2, 44, 356, 0.6)
    ybar = p.cur[1]
    b.stroke(p, start=("tilt", 14), end=("cut", 0))
    b.bar(rx + 40, 2 * rx - W / 2, ybar - b.H)
    return _fit(b, "G", 0x47, "O", "O")


def g_S(P):
    b = _cb(P)
    b.stroke(s_path(b, 0, 500, CAP, 0, OVC), start=("tilt", 12), end=("tilt", -12))
    return _fit(b, "S", 0x53, "O", "O")


def g_J(P):
    b = _cb(P)
    W = _wd(b)
    xs = 330
    yb = -OVC + b.H / 2
    p = b.path((xs, CAP)).L((xs, 230))
    tail = b.spline([(xs, 230, -90), (xs - 160, yb, 180), (xs - 300, 120, 120)], 1.05)
    p.segs += tail.segs
    p.cur = tail.cur
    b.stroke(p, end=("tilt", 8))
    return _fit(b, "J", 0x4A, "T", "S")


def g_U(P):
    b = _cb(P)
    W = _wd(b)
    xl, xr = W / 2, W / 2 + 500
    yb = -OVC + b.H / 2
    xm = (xl + xr) / 2
    p = b.path((xl, CAP)).L((xl, 260))
    bowl = b.spline([(xl, 260, -90), (xm, yb, 0), (xr, 260, 90)], 1.12)
    p.segs += bowl.segs
    p.cur = bowl.cur
    p.L((xr, CAP))
    b.stroke(p, start=("cut", 0), end=("cut", 0))
    return _fit(b, "U", 0x55, "S", "S")


# ---------------------------------------------------------------- bowls on stems

def cap_bowl(b, xs, y0, y1, reach, shoulder=None):
    """A D/P/B/R bowl: out of the stem along the top, round, back along the
    bottom. xs: stem centre; y0..y1: the bowl's outer heights; reach: the far
    side's outer edge, measured from the stem's centre."""
    W, H = _wd(b), b.H
    yt, yb = y1 - H / 2, y0 + H / 2
    xf = xs + reach - W / 2
    r = (yt - yb) / 2
    xc = xf - min(r * 1.05, (xf - xs) * 0.78) if shoulder is None else xs + shoulder
    cy = (yt + yb) / 2
    p = b.path((xs, yt)).L((xc, yt))
    k = 0.6
    p.C((xc + (xf - xc) * k, yt), (xf, cy + (yt - cy) * k), (xf, cy))
    p.C((xf, cy - (cy - yb) * k), (xc + (xf - xc) * k, yb), (xc, yb))
    p.L((xs, yb))
    b.stroke(p)


def g_D(P, name="D", uni=0x44, bar=False):
    b = _cb(P)
    W = _wd(b)
    xs = W / 2
    b.stem(xs, 0, CAP)
    cap_bowl(b, xs, 0, CAP, 588)
    if bar:
        b.bar(xs - 90, xs + 170, CAP * 0.5 - b.H / 2 + 4, b.H * 0.92)
    return _fit(b, name, uni, "S" if not bar else 20, "O")


def g_P(P):
    b = _cb(P)
    xs = _wd(b) / 2
    b.stem(xs, 0, CAP)
    cap_bowl(b, xs, CAP * 0.42, CAP, 470)
    return _fit(b, "P", 0x50, "S", "O")


def g_R(P):
    b = _cb(P)
    W = _wd(b)
    xs = W / 2
    b.stem(xs, 0, CAP)
    y0 = CAP * 0.44
    cap_bowl(b, xs, y0, CAP, 478)
    w = b.W * 0.96
    b.diag((xs + 250, y0 + b.H / 2), (xs + 500, 0), w)
    return _fit(b, "R", 0x52, "S", "V")


def g_B(P):
    b = _cb(P)
    W = _wd(b)
    xs = W / 2
    b.stem(xs, 0, CAP)
    ym = CAP * 0.53
    cap_bowl(b, xs, ym - b.H, CAP, 440)
    cap_bowl(b, xs, 0, ym, 492)
    return _fit(b, "B", 0x42, "S", "O")


def g_thorn_cap(P):
    b = _cb(P)
    xs = _wd(b) / 2
    b.stem(xs, 0, CAP)
    cap_bowl(b, xs, CAP * 0.2, CAP * 0.82, 470)
    return _fit(b, "Thorn", 0xDE, "S", "O")


# ---------------------------------------------------------------- diagonals

def g_A(P, *, share=0.96, flat=0.62, taper=(1.0, 1.0)):
    """share: the legs' pen against the stem; flat: the apex against that pen;
    taper: a leg's width at its foot and at the apex."""
    b = _cb(P)
    w = b.W * share
    span = 640
    t = B(P)
    t.W, t.H, t.ratio = b.W, b.H, b.ratio
    vee(t, 0, span, span / 2, CAP, 0, w, flat=w * flat, taper_l=taper, taper_r=taper)
    # the vee turned upside down is the A; the bar sits low, near a third
    b.c += [c for c in scaled(t.c, 1, -1, 0, CAP)]
    yb = CAP * 0.27
    # its ends are buried in the legs, further out under a thinner nib
    end = 0.2 + 0.15 * min(0.0, b.heft)
    b.bar(span * end, span * (1 - end), yb, b.H * 0.95)
    return _fit(b, "A", 0x41, "V", "V")


def g_V(P, *, share=0.96, flat=0.6, taper=(1.0, 1.0)):
    """share: the arms' pen against the stem; flat: the vertex against the
    stem; taper: an arm's width at its top and at the vertex."""
    b = _cb(P)
    vee(b, 0, 640, 320, CAP, 0, b.W * share, flat=b.W * flat, taper_l=taper, taper_r=taper)
    return _fit(b, "V", 0x56, "V", "V")


def g_W(P):
    b = _cb(P)
    w = b.W * 0.9
    # the middle peak stops short of the cap height: M's vee, turned over.
    # The outer strokes stand steeper and the inner ones lean more, so W
    # narrows and fits closer; the inner strokes thin toward the short peak,
    # as M's vee thins toward its point
    mid = CAP * 0.74
    vee(b, 44, 460, 236, CAP, 0, w, flat=w * 0.55, top_r=mid, taper_r=(0.62, 1.0))
    vee(b, 460, 876, 684, CAP, 0, w, flat=w * 0.55, top_l=mid, taper_l=(0.62, 1.0))
    return _fit(b, "W", 0x57, "V", "V")


def g_X(P):
    b = _cb(P)
    w = b.W * 0.94
    b.diag((0, CAP), (600, 0), w)
    b.diag((600, CAP), (0, 0), w)
    return _fit(b, "X", 0x58, "V", "V")


def g_Y(P):
    b = _cb(P)
    w = b.W * 0.96
    xm = 310
    ym = CAP * 0.42
    vee(b, 0, 620, xm, CAP, ym, w, flat=w * 1.0)
    b.stem(xm, 0, ym + 4)
    return _fit(b, "Y", 0x59, "V", "V")


def g_Z(P):
    b = _cb(P)
    H = b.H
    w = b.W * 1.02
    x0, x1 = 0, 540
    b.bar(x0 + 24, x1 - 6, CAP - H)
    b.bar(x0, x1, 0)
    # the diagonal's edges land on the bars' outer corners
    b.c += poly(*b.slant((x1 - 6, CAP - H), (x0, H), w, top_edge=1, bottom_edge=-1))
    return _fit(b, "Z", 0x5A, "T", "T")


def g_K(P):
    b = _cb(P)
    W = _wd(b)
    xs = W / 2
    b.stem(xs, 0, CAP)
    w = b.W * 0.94
    # the arm runs on along its line to the stem's centre, so its end is
    # buried in the stem and its lower edge meets the stem in a clean crotch
    run = (CAP - 250) / (470 - W * 0.3)
    arm = b.path((xs + 470, CAP)).L((xs, 250 - W * 0.3 * run))
    b.stroke(arm, w, start=("cut", 0))
    jx = xs + 470 - (470 - W * 0.3) * 0.46
    jy = CAP - (CAP - 250) * 0.46
    leg = b.path((jx, jy)).L((xs + 520, 0))
    b.stroke(leg, w, end=("cut", 0))
    return _fit(b, "K", 0x4B, "S", "V")


def g_N(P, name="N", uni=0x4E):
    b = _cb(P)
    ws = b.W * 0.9
    Wd = ws / b.sx
    xl, xr = Wd / 2, Wd / 2 + 520
    b.stem(xl, 0, CAP, w=ws)
    b.stem(xr, 0, CAP, w=ws)
    # the diagonal runs corner to corner, inside the stems at both ends
    w = b.W * 0.98
    hw = w / 2 / math.sin(math.atan2(CAP, b.x(xr - xl)))
    x0 = b.x(xl) - ws / 2 + hw / 1
    x1 = b.x(xr) + ws / 2 - hw
    b.c += poly((x0 - hw, CAP), (x0 + hw, CAP), (x1 + hw, 0), (x1 - hw, 0))
    return _fit(b, name, uni, "S", "S")


def g_M(P):
    b = _cb(P)
    ws = b.W * 0.92
    Wd = ws / b.sx
    xl, xr = Wd / 2, Wd / 2 + 690
    b.stem(xl, 0, CAP, w=ws)
    b.stem(xr, 0, CAP, w=ws)
    w = b.W * 0.92
    # the vee hangs from the stems' inner corners and thins as it falls to
    # the point of a needle, short of the baseline and clear of the line
    taper = (1.0, 0.62)
    vee(b, xl + 22 / b.sx, xr - 22 / b.sx, (xl + xr) / 2, CAP, CAP * 0.16, w, flat=w * 0.3,
        taper_l=taper, taper_r=taper)
    return _fit(b, "M", 0x4D, "S", "S")


def g_AE(P):
    """Æ: A's left leg rises to the top bar, which runs on into E's stem, and
    one bar crosses both counters."""
    b = _cb(P)
    W = _wd(b)
    H = b.H
    dx = 440                               # E, set this far right
    xs = dx + W / 2                        # its stem
    w = b.W * 0.96
    x0, x1 = w / 2 / b.sx + 10, xs - 200   # the leg's centre line, foot to top
    b.diag((x0, 0), (x1, CAP), w)
    b.stem(xs, 0, CAP)
    yb = CAP * 0.5 - H / 2 + 6
    b.bar(x1, dx + 436, CAP - H)
    b.bar(x0 + (x1 - x0) * yb / CAP, dx + 400, yb)
    b.bar(xs, dx + 448, 0)
    return _fit(b, "AE", 0xC6, "V", "T")


UPPER = [g_A, g_B, g_C, g_D, g_E, g_F, g_G, g_H, g_I, g_J, g_K, g_L, g_M, g_N, g_O,
         g_P, g_Q, g_R, g_S, g_T, g_U, g_V, g_W, g_X, g_Y, g_Z, g_AE]
