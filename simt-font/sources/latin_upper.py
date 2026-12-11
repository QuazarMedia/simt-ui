"""Simt Sextant: Latin capitals, and the extended letters in both cases."""
import math
from geom import (TUCK, band_hidden, band_on_stem, bbox, diag_quad, ink_left_at,
                  inside_quad, poly, shift, stroke)
from latin_base import (ASC, B, CAP, DESC, Glyph, OV, X, _scaled_contours, fit_advance,
                        rescue_bleed)
from latin_lower import g_a, g_b, g_d, g_h, g_j, g_l, g_n, g_o, s_path


# ---------------------------------------------------------------- uppercase

def stem_diag(b, p, q):
    """Diagonal from p to q with its horizontal end cuts exactly stem-width.

    `diag` widens each cut for a steep stroke, so where a diagonal joins a stem
    its corner pokes out past the stem or leaves a sliver beside it. Capitals
    whose diagonal runs out of a stem take this cut instead, which sits flush
    inside the stem's width.
    """
    hw = b.W / b.sx / 2
    (x0, y0), (x1, y1) = p, q
    return [(x0 - hw, y0), (x0 + hw, y0), (x1 + hw, y1), (x1 - hw, y1)]


def g_H(P):
    b = B(P)
    W = b.W / b.sx
    xl, xr = 70 + W / 2, 70 + W / 2 + 440
    b.stem(xl, 0, CAP, "R")
    b.stem(xr, 0, CAP, "R")
    b.hbar(xl, xr, CAP * 0.5)
    return b.glyph("H", 0x48, xr + W / 2 + 70)


def g_I(P):
    b = B(P)
    W = b.W / b.sx
    xc = 70 + W / 2
    b.stem(xc, 0, CAP, "R")
    return b.glyph("I", 0x49, xc + W / 2 + 70)


def arms(b, xs, specs):
    sr = xs + b.W / 2 / b.sx
    for (y, x1) in specs:
        b.hbar(sr - 4 / b.sx, x1, y, slit_left=True)
        # slant start: bearing slit (thin wedge gap)


def g_E(P, name="E", uni=0x45, F=False):
    b = B(P)
    W = b.W / b.sx
    xs = 72 + W / 2
    b.stem(xs, 0, CAP)
    h = b.H
    specs = [(CAP - h / 2, 480), (CAP * 0.5 + 6, 430)]
    if not F:
        specs.append((h / 2, 492))
    arms(b, xs, specs)
    return b.glyph(name, uni, 492 + 40 if not F else 480 + 30)


def g_F(P):
    return g_E(P, "F", 0x46, True)


def g_L(P):
    b = B(P)
    W = b.W / b.sx
    xs = 72 + W / 2
    b.stem(xs, 0, CAP)
    arms(b, xs, [(b.H / 2, 470)])
    return b.glyph("L", 0x4C, 470 + 30)


def g_T(P):
    b = B(P)
    x0, x1 = 34, 554
    xm = (x0 + x1) / 2
    b.hbar(x0, x1, CAP - b.H / 2)
    b.stem(xm, 0, CAP - b.H - b.g)
    return b.glyph("T", 0x54, x1 + 34)


def g_O(P, name="O", uni=0x4F):
    b = B(P)
    rxo = 330
    cx = 44 + rxo
    b.ring(cx, CAP / 2, rxo, CAP / 2 + OV)
    return b.glyph(name, uni, cx + rxo + 44)


def g_Q(P):
    b = B(P)
    rxo = 330
    cx = 44 + rxo
    b.ring(cx, CAP / 2, rxo, CAP / 2 + OV)
    b.diag((cx + 110, 150), (cx + 300, -110))
    return fit_advance(b, 44, 23, "Q", 0x51)


def g_C(P):
    b = B(P)
    rxo = 318
    cx = 44 + rxo
    b.sector(cx, CAP / 2, rxo, CAP / 2 + OV, 38, 322)
    return b.glyph("C", 0x43, cx + rxo * 0.8 + 44)


def g_G(P):
    b = B(P)
    rxo = 326
    cx = 44 + rxo
    b.sector(cx, CAP / 2, rxo, CAP / 2 + OV, 36, 352)
    xr = cx + rxo - b.W / 2 / b.sx
    b.stem(xr, 110, CAP * 0.47)
    b.hbar(cx + 40, xr + b.W / 2 / b.sx, CAP * 0.47 - b.H / 2)
    return b.glyph("G", 0x47, cx + rxo + 44)


def bowl_cap(b, xs, y0, y1, xr, slit=True):
    """D/P/B style bowl from a stem at xs (centre), spanning y0..y1."""
    W = b.W
    sr = xs + W / 2 / b.sx
    x0 = sr + (b.g if slit else -4) / b.sx
    yt, yb = y1 - b.H / 2, y0 + b.H / 2
    r = (yt - yb) / 2
    xc = xr - r / b.sx * 1.0 - W / 2 / b.sx
    xc = max(xc, x0 + 30)
    xrc = xr - W / 2 / b.sx
    p = b.path((x0, yt)).L((xc, yt))
    k = 0.56
    p.C((xc + (xrc - xc) * k * 1.4, yt), (xrc, yt - r * (1 - k)), (xrc, (yt + yb) / 2))
    p.C((xrc, yb + r * (1 - k)), (xc + (xrc - xc) * k * 1.4, yb), (xc, yb))
    p.L((x0, yb))
    b.stroke(p, b.H)
    # thicken verticals of the bowl a little
    return


def g_D(P):
    b = B(P)
    W = b.W / b.sx
    xs = 72 + W / 2
    b.stem(xs, 0, CAP)
    xr = 600
    sr = xs + W / 2
    x0 = sr + 30
    yt, yb = CAP - b.W * 0.95 / 2, b.W * 0.95 / 2
    b.hbar(sr - 4 / b.sx, x0 + 10, yt, b.W * 0.95, slit_left=True)
    b.hbar(sr - 4 / b.sx, x0 + 10, yb, b.W * 0.95, slit_left=True)
    xrc = xr - b.W / 2 / b.sx
    p = b.path((x0, yt)).L((260, yt)).C((480, yt), (xrc, 580), (xrc, CAP / 2))
    p.C((xrc, 120), (480, yb), (260, yb)).L((x0, yb))
    b.stroke(p, b.W * 0.95)
    return b.glyph("D", 0x44, xr + 50)


def g_P(P, name="P", uni=0x50, R=False):
    b = B(P)
    W = b.W / b.sx
    xs = 72 + W / 2
    b.stem(xs, 0, CAP)
    sr = xs + W / 2
    x0 = sr + 30
    yt, yb = CAP - b.W * 0.95 / 2, 300
    junction = 280  # where both of the bowl's horizontal strokes end
    b.hbar(sr - 4 / b.sx, x0 + 10, yt, b.W * 0.95, slit_left=True)
    b.hbar(sr - 4 / b.sx, x0 + 10, yb, b.W * 0.95, slit_left=True)
    xrc = 500 - b.W / 2 / b.sx
    ymid = (yt + yb) / 2
    p = b.path((x0, yt)).L((junction, yt)).C((420, yt), (xrc, yt - 40), (xrc, ymid))
    p.C((xrc, yb + 40), (420, yb), (junction, yb)).L((x0, yb))
    b.stroke(p, b.W * 0.95)
    if R:
        # the leg springs from the bowl's bottom-right junction and slides along
        # its own line so its horizontal cut clears the bowl's ink
        bowl = b.c[-1]  # the outline the stroke above just appended
        q = diag_quad((b.x(junction), yb), (b.x(520), 0), b.W)
        dx = max(0, ink_left_at(bowl, yb) + TUCK - q[0][0])
        b.c += shift(poly(*q), dx)
        return fit_advance(b, 72, 40, name, uni)
    return b.glyph(name, uni, 500 + 50)


def g_R(P):
    return g_P(P, "R", 0x52, True)


def g_B(P):
    b = B(P)
    W = b.W / b.sx
    xs = 72 + W / 2
    b.stem(xs, 0, CAP)
    sr = xs + W / 2
    x0 = sr + 30
    # upper
    yt, ym = CAP - b.W * 0.95 / 2, 380
    for yy in (yt, ym, b.W * 0.95 / 2):
        b.hbar(sr - 4 / b.sx, x0 + 10, yy, b.W * 0.95, slit_left=True)
    xrc = 470 - b.W / 2 / b.sx
    p = b.path((x0, yt)).L((260, yt)).C((390, yt), (xrc, yt - 30), (xrc, (yt + ym) / 2))
    p.C((xrc, ym + 40), (390, ym), (260, ym)).L((x0, ym))
    b.stroke(p, b.W * 0.95)
    yb = b.W * 0.95 / 2
    xrc2 = 520 - b.W / 2 / b.sx
    p = b.path((260, ym)).C((430, ym), (xrc2, ym - 40), (xrc2, (ym + yb) / 2))
    p.C((xrc2, yb + 40), (430, yb), (270, yb)).L((x0, yb))
    b.stroke(p, b.W * 0.95)
    return b.glyph("B", 0x42, 520 + 50)


def g_J(P):
    b = B(P)
    xc = 400
    yb = -OV + b.W / 2
    # the hook stops 44 units in, matching I's left sidebearing
    dx = (44 + b.W / 2) / b.sx - 44
    p = b.path((xc, CAP)).L((xc, 230)).C((xc, 90), (330, yb), (230, yb))
    p.C((140, yb), (70 + dx, 40), (44 + dx, 140))
    b.stroke(p)
    return b.glyph("J", 0x4A, xc + b.W / 2 / b.sx + 70)


def g_U(P):
    b = B(P)
    W = b.W / b.sx
    xl, xr = 70 + W / 2, 70 + W / 2 + 460
    xm = (xl + xr) / 2
    yb = -OV + b.W / 2
    b.stem(xl, 240, CAP, "R")
    b.stem(xr, 240, CAP, "R")
    p = b.path((xl, 250)).C((xl, 90), (xm - 120, yb), (xm, yb))
    p.C((xm + 120, yb), (xr, 90), (xr, 250))
    b.stroke(p)
    return b.glyph("U", 0x55, xr + W / 2 + 70)


def g_S(P):
    b = B(P)
    b.c = stroke(s_path(b, 44, 534, 0, CAP), b.W)
    return fit_advance(b, 44, 47, "S", 0x53)


def g_A(P):
    b = B(P)
    x0, x1 = 30 + b.W * 0.55 / b.sx, 630
    xm = (x0 + x1) / 2
    b.diag((x0, 0), (xm - 20, CAP))
    b.diag((x1, 0), (xm + 20, CAP))
    b.poly((xm - 20 - b.W * 0.55 / b.sx, CAP - 1), (xm + 20 + b.W * 0.55 / b.sx, CAP - 1),
           (xm + 20, CAP - 60), (xm - 20, CAP - 60))
    b.hbar(x0 + 150, x1 - 150, 220)
    return b.glyph("A", 0x41, x1 + b.W * 0.55 / b.sx + 30)


def g_V(P):
    b = B(P)
    x0, x1 = 30 + b.W * 0.55 / b.sx, 630
    xm = (x0 + x1) / 2
    b.diag((x0, CAP), (xm - 20, 0))
    b.diag((x1, CAP), (xm + 20, 0))
    b.poly((xm - 20 - b.W * 0.55 / b.sx, 1), (xm + 20 + b.W * 0.55 / b.sx, 1),
           (xm + 20, 60), (xm - 20, 60))
    return b.glyph("V", 0x56, x1 + b.W * 0.55 / b.sx + 30)


def g_W(P):
    b = B(P)
    # outer terminals sit 30 units inside the advance at every weight: the
    # advance stays 960, the ink is pulled in to fit it
    side = (30 + b.W / 2) / b.sx
    xs = [side, 270, 480, 690, 960 - side]
    b.diag((xs[0], CAP), (xs[1], 0))
    b.diag((xs[2], CAP - 30), (xs[1], 0))
    b.diag((xs[2], CAP - 30), (xs[3], 0))
    b.diag((xs[4], CAP), (xs[3], 0))
    return fit_advance(b, 30, 30, "W", 0x57)


def g_X(P):
    b = B(P)
    side = 60 + max(0, b.W - 82) * 0.5
    x0, x1 = side, 620 - side
    b.diag((x0, CAP), (x1, 0))
    b.diag((x1, CAP), (x0, 0))
    return fit_advance(b, 31, 31, "X", 0x58)


def g_Y(P):
    b = B(P)
    side = 65 + max(0, b.W - 82) * 0.5
    x0, x1 = side, 620 - side
    xm = (x0 + x1) / 2
    b.diag((x0, CAP), (xm, 300))
    b.diag((x1, CAP), (xm, 300))
    b.stem(xm, 0, 320)
    return b.glyph("Y", 0x59, x1 + side)


def g_Z(P):
    b = B(P)
    x0, x1 = 50, 540
    b.hbar(x0 + 10, x1, CAP - b.H / 2)
    b.hbar(x0, x1 + 10, b.H / 2)
    # `diag` cuts its ends horizontally, so the cut is wider than the stroke looks
    # and stopped short of the bars, leaving their ends sticking out as stubs.
    # Solve the cut width so each corner lands exactly on a bar end.
    yt, yb = CAP - b.H, b.H
    hw = (b.W / 2) / 0.85
    for _ in range(4):
        dx, dy = (x1 - hw) - (x0 + hw), yt - yb
        hw = (b.W / 2) / (abs(dy) / math.hypot(dx, dy))
    b.diag((x1 - hw, yt), (x0 + hw, yb))
    return b.glyph("Z", 0x5A, x1 + 50)


def g_N(P):
    b = B(P)
    W = b.W / b.sx
    xl, xr = 72 + W / 2, 72 + W / 2 + 470
    # same shoulder rule as M: the left stem keeps its full wedge with the tall
    # corner on the outside and the diagonal joins its low inner corner, so N's
    # two stems match each other and the other caps' peaks
    low = CAP - b.k / b.sx
    b.stem(xl, 0, CAP, "L")
    b.stem(xr, 0, CAP, "R")
    b.poly(*stem_diag(b, (xl, low), (xr - 30, 0)))
    return b.glyph("N", 0x4E, xr + W / 2 + 72)


def g_Eng(P):
    g = g_N(P)
    b = B(P)
    b.c = g.contours
    bb = bbox(g.contours)
    xr = (bb[2] - b.W / 2) / b.sx
    yb = DESC + b.W / 2
    p = b.path((xr, 180)).C((xr, 30), (xr - 60, yb), (xr - 140, yb))
    b.stroke(p)
    g.name, g.uni, g.contours = "Eng", [0x014B], b.c
    return g


def g_eng(P):
    g = g_n(P)
    b = B(P)
    b.c = g.contours
    bb = bbox(g.contours)
    xr = (bb[2] - b.W / 2) / b.sx
    yb = DESC + b.W / 2
    p = b.path((xr, 160)).C((xr, 20), (xr - 60, yb), (xr - 140, yb))
    b.stroke(p)
    g.name, g.uni, g.contours = "eng", [0x014A], b.c
    return g


def g_M(P):
    b = B(P)
    W = b.W / b.sx
    xl, xr = 72 + W / 2, 72 + W / 2 + 600
    xm = (xl + xr) / 2
    # M is the one place where the two stems face each other, so each stem's
    # tall corner goes on the outside and its low corner meets the diagonal:
    # the shoulders then match, both peaks stand at CAP on the outer edges, and
    # neither join needs a trimmed peak or leaves a notch
    low = CAP - b.k / b.sx
    b.stem(xl, 0, CAP, "L")
    b.stem(xr, 0, CAP, "R")
    for x0 in (xl, xr):
        b.poly(*stem_diag(b, (x0, low), (xm, 120)))
    return b.glyph("M", 0x4D, xr + W / 2 + 72)


def g_K(P):
    b = B(P)
    W = b.W / b.sx
    xs = 72 + W / 2
    b.stem(xs, 0, CAP)
    xe = xs + W / 2
    sx = b.sx
    # same construction as k: both diagonals keep their own edges and angle, the
    # arm starts on the stem and the leg's cut hides inside the arm
    arm = diag_quad(((xe + 24 / sx) * sx, 220), (560 * sx, CAP), b.W)
    b.c += poly(*band_on_stem(arm, xe * sx - TUCK))
    leg = band_hidden(diag_quad(((xe + 150) * sx, 360), (580 * sx, 0), b.W), arm, TUCK)
    assert inside_quad(leg[0], arm) and inside_quad(leg[1], arm), "K leg cut escapes the arm"
    b.c += poly(*leg)
    return fit_advance(b, 72, 40, "K", 0x4B)


def g_Eth(P):
    g = g_O(P)
    b = B(P)
    b.c = g.contours
    b.hbar(70, 430, CAP * 0.5)
    g.name, g.uni, g.contours = "Eth", [0x00D0], b.c
    return g


def g_eth(P):
    g = g_o(P)
    b = B(P)
    b.c = g.contours
    b.hbar(55, 450, 300)
    g.name, g.uni, g.contours = "eth", [0x00F0], b.c
    return g


def g_Oslash(P):
    g = g_O(P)
    b = B(P)
    b.c = g.contours
    b.diag((80, -20), (690, CAP + 20), b.W * 0.9)
    return fit_advance(b, 32, 10, "Oslash", 0x00D8)


def g_oslash(P):
    g = g_o(P)
    b = B(P)
    b.c = g.contours
    b.diag((55, -20), (490, X + 20), b.W * 0.9)
    return fit_advance(b, 8, 15, "oslash", 0x00F8)


def g_Thorn(P):
    g = g_D(P)
    b = B(P)
    b.c = g.contours
    b.stem(390, 0, CAP)
    g.name, g.uni, g.contours = "Thorn", [0x00DE], b.c
    return g


def g_thorn(P):
    g = g_b(P)
    b = B(P)
    b.c = g.contours
    b.stem(360, DESC, X)
    g.name, g.uni, g.contours = "thorn", [0x00FE], b.c
    return g


def g_Dcroat(P):
    g = g_D(P)
    b = B(P)
    b.c = g.contours
    b.hbar(80, 590, CAP - 45)
    g.name, g.uni, g.contours = "Dcroat", [0x0110], b.c
    return g


def g_dcroat(P):
    g = g_d(P)
    b = B(P)
    b.c = g.contours
    b.hbar(60, 490, X - 45)
    g.name, g.uni, g.contours = "dcroat", [0x0111], b.c
    return g


def g_Hbar(P):
    g = g_H(P)
    b = B(P)
    b.c = g.contours
    b.hbar(50, 210, CAP + 50)
    b.hbar(510, 670, CAP + 50)
    return fit_advance(b, 50, 26, "Hbar", 0x0126)


def g_hbar(P):
    g = g_h(P)
    b = B(P)
    b.c = g.contours
    b.hbar(40, 210, ASC + 40)
    g.name, g.uni, g.contours = "hbar", [0x0127], b.c
    return g


def g_Lslash(P):
    g = g_L(P)
    b = B(P)
    b.c = g.contours
    b.diag((110, 230), (430, 0), b.W * 0.9)
    g.name, g.uni, g.contours = "Lslash", [0x0141], b.c
    g.adv = max(g.adv, round(bbox(b.c)[2] + 20))
    return g


def g_lslash(P):
    g = g_l(P)
    b = B(P)
    b.c = g.contours
    b.diag((80, 260), (260, 0), b.W * 0.9)
    g.name, g.uni, g.contours = "lslash", [0x0142], b.c
    g.adv = max(g.adv, round(bbox(b.c)[2] + 20))
    return g


def g_germandbls(P):
    b = B(P)
    # long-s: a straight stem with its bowl swinging right at the ascender,
    # closing onto the round s's top
    p = b.path((44 + b.W / 2, 0)).L((44 + b.W / 2, ASC - 190))
    p.C((44 + b.W / 2, ASC), (280, ASC), (280, 430))
    b.stroke(p, b.W)
    b.stroke(s_path(b, 250, 520, 0, 440))
    return fit_advance(b, 6, 32, "germandbls", 0x00DF)


def g_Germandbls(P):
    b = B(P)
    b.stroke(s_path(b, 44, 534, 0, CAP))
    b.stem(480, 0, 170)
    return b.glyph("Germandbls", 0x1E9E, rescue_bleed(b, 580 * b.sx, 6) / b.sx)


def g_jdotless(P):
    g = g_j(P)
    g.name, g.uni, g.contours = "jdotless", [0x0237], g.contours[:-1]
    return g


def g_ordfeminine(P):
    a = g_a(P)
    bb = bbox(a.contours)
    scale = 0.64
    dx = (a.adv - (bb[2] - bb[0]) * scale) / 2 - bb[0] * scale
    dy = CAP * 0.36 - bb[1] * scale
    return Glyph(
        "ordfeminine", 0x00AA, a.adv,
        _scaled_contours(a.contours, scale, scale, dx, dy),
    )


def g_ordmasculine(P):
    o = g_o(P)
    bb = bbox(o.contours)
    scale = 0.58
    dx = (o.adv - (bb[2] - bb[0]) * scale) / 2 - bb[0] * scale
    dy = CAP * 0.34 - bb[1] * scale
    return Glyph(
        "ordmasculine", 0x00BA, o.adv,
        _scaled_contours(o.contours, scale, scale, dx, dy),
    )
