"""Simt Sextant: Latin lowercase letters."""
import math
from geom import (Contour, TUCK, band_hidden, band_on_stem, diag_quad, inside_quad,
                  poly, stroke)
from latin_base import ASC, B, DESC, OV, X, fit_advance


# ---------------------------------------------------------------- lowercase

def arch(b, x_left_center, x_right_center, ytop=X, end_down=True, end_x=None):
    """n-style arch leaving the left stem through a bearing slit."""
    W = b.W
    xe = x_left_center + W / 2 / b.sx  # stem right edge (design space)
    x0 = xe + (0.8 * W / 2 - 5) / b.sx
    y0 = ytop * 0.62
    yt = ytop + OV - W / 2
    xm = (x0 + x_right_center) / 2 + 8
    p = b.path((x0, y0)).C((x0 + 45, y0 + 60), (xm - 95, yt), (xm, yt))
    if end_down:
        p.C((xm + 100, yt), (x_right_center, yt - 34), (x_right_center, yt - 150))
        p.L((x_right_center, 0))
    else:
        ex = end_x
        p.C((xm + 55, yt), (ex - 20, yt - 6), (ex, yt - 34))
    b.stroke(p)


def g_n(P, name="n", uni=0x6E, asc=False):
    b = B(P)
    W = b.W / b.sx
    xl = 58 + W / 2
    xr = xl + 336
    b.stem(xl, 0, ASC if asc else X, "R")
    arch(b, xl, xr)
    return b.glyph(name, uni, xr + W / 2 + 58)


def g_h(P):
    return g_n(P, "h", 0x68, asc=True)


def g_m(P):
    b = B(P)
    W = b.W / b.sx
    xl = 58 + W / 2
    x2 = xl + 292
    x3 = x2 + 292
    b.stem(xl, 0, X, "R")
    arch(b, xl, x2)
    arch(b, x2, x3)
    return b.glyph("m", 0x6D, x3 + W / 2 + 58)


def g_r(P):
    b = B(P)
    W = b.W / b.sx
    xl = 58 + W / 2
    b.stem(xl, 0, X, "R")
    # short arch
    xe = xl + W / 2
    x0 = xe + (0.8 * b.W / 2 - 5) / b.sx
    y0 = X * 0.62
    yt = X + OV - b.W / 2
    p = b.path((x0, y0)).C((x0 + 45, y0 + 60), (x0 + 80, yt), (x0 + 140, yt)).L((x0 + 190, yt))
    b.stroke(p)
    return b.glyph("r", 0x72, x0 + 190 + 30)


def g_u(P):
    """u is the n arch rotated 180 degrees, so both share one curve."""
    b = B(P)
    W = b.W / b.sx
    xl = 58 + W / 2
    xr = xl + 336
    tmp = B(P)
    arch(tmp, xl, xr)
    cx = (xl + xr) / 2 * b.sx
    b.c += [Contour([(2 * cx - x, X - y, on) for x, y, on in c.pts], c.hole) for c in tmp.c]
    b.stem(xr, 0, X, "R")
    b.stem(xl, 250, X, "R")
    return b.glyph("u", 0x75, xr + W / 2 + 58)


def g_i(P, dotted=True, name="i", uni=0x69):
    b = B(P)
    W = b.W / b.sx
    xc = 58 + W / 2
    b.stem(xc, 0, X, "R")
    if dotted:
        b.dot(xc, X + 95)
    return b.glyph(name, uni, xc + W / 2 + 58)


def g_dotless(P):
    return g_i(P, False, "dotlessi", 0x131)


def g_j(P):
    b = B(P)
    W = b.W / b.sx
    xc = 150
    yb = DESC + b.W / 2
    p = b.path((xc, X - 60)).L((xc, DESC + 140)).C((xc, yb + 30), (xc - 30, yb), (xc - 90, yb)).L((xc - 150, yb))
    b.stroke(p)
    b.stem(xc, 0, X, "R")
    b.dot(xc, X + 95)
    return b.glyph("j", 0x6A, xc + W / 2 + 58)


def g_l(P):
    b = B(P)
    W = b.W / b.sx
    xc = 58 + W / 2
    yb = b.W / 2
    p = b.path((xc, ASC - 60)).L((xc, 150)).C((xc, yb + 40), (xc + 30, yb), (xc + 90, yb)).L((xc + 140, yb))
    b.stroke(p)
    b.stem(xc, 200, ASC, "R")
    return b.glyph("l", 0x6C, xc + 140 + 34)


def g_t(P):
    b = B(P)
    W = b.W / b.sx
    xc = 130
    yb = b.W / 2
    p = b.path((xc, 600)).L((xc, 150)).C((xc, yb + 40), (xc + 30, yb), (xc + 90, yb)).L((xc + 150, yb))
    b.stroke(p)
    b.stem(xc, 250, 650, "R")
    b.hbar(xc - 108, xc + 150, X - b.H / 2)
    return b.glyph("t", 0x74, xc + 150 + 30)


def g_f(P):
    b = B(P)
    xc = 140
    yt = ASC + OV - b.W / 2
    p = b.path((xc, 0)).L((xc, 520)).C((xc, 660), (xc + 40, yt), (xc + 120, yt)).L((xc + 185, yt))
    b.stroke(p)
    b.hbar(xc - 108, xc + 160, X - b.H / 2)
    return b.glyph("f", 0x66, xc + 185 + 20)


def bowl_side(b, stem_c, cx_side, ybot, ytop, rxo, toward="L"):
    """Bowl attached to a stem with bearing slits. toward: side the bowl
    extends to ('L' for d/q, 'R' for b/p)."""
    W = b.W
    cy = (ybot + ytop) / 2
    ryo = (ytop - ybot) / 2 + OV
    if toward == "L":
        sl = stem_c * b.sx - W / 2
        cx = (sl + W / 2 - rxo * b.sx) / b.sx
        cos_t = (rxo * b.sx - W / 2 + 10) / (rxo * b.sx)
        t = math.degrees(math.acos(max(-1, min(1, cos_t))))
        b.sector(cx, cy, rxo, ryo, t, 360 - t)
    else:
        sr = stem_c * b.sx + W / 2
        cx = (sr - W / 2 + rxo * b.sx) / b.sx
        cos_t = (rxo * b.sx - W / 2 + 10) / (rxo * b.sx)
        t = math.degrees(math.acos(max(-1, min(1, cos_t))))
        b.sector(cx, cy, rxo, ryo, 180 + t, 180 - t + 360)
    return cx


def g_d(P, name="d", uni=0x64, desc=False):
    b = B(P)
    W = b.W / b.sx
    rxo = 232
    xs = 40 + 2 * rxo - W / 2 - 10
    if desc:
        b.stem(xs, DESC, X)
    else:
        b.stem(xs, 0, ASC, "R")
    bowl_side(b, xs, None, 0, X, rxo, "L")
    return fit_advance(b, 40, 58, name, uni)


def g_q(P):
    return g_d(P, "q", 0x71, desc=True)


def g_b(P, name="b", uni=0x62, desc=False):
    b = B(P)
    W = b.W / b.sx
    xs = 58 + W / 2
    rxo = 232
    if desc:
        b.stem(xs, DESC, X, "R")
    else:
        b.stem(xs, 0, ASC, "R")
    cx = bowl_side(b, xs, None, 0, X, rxo, "R")
    return b.glyph(name, uni, cx + rxo + 40)


def g_p(P):
    return g_b(P, "p", 0x70, desc=True)


def g_g(P):
    b = B(P)
    W = b.W / b.sx
    rxo = 232
    xs = 40 + 2 * rxo - W / 2 - 10
    b.stem(xs, 120, X)
    cx = bowl_side(b, xs, None, 0, X, rxo, "L")
    yb = DESC + b.W / 2
    p = b.path((xs, 200)).L((xs, DESC + 150)).C((xs, yb + 40), (xs - 50, yb), (cx + 20, yb))
    # the tail stops level with the bowl's left side, so g keeps d's advance
    tail = (40 + b.W / 2) / b.sx
    p.C((cx - 120, yb), (tail + 8 / b.sx, yb + 30), (tail, yb + 80))
    b.stroke(p)
    return fit_advance(b, 40, 58, "g", 0x67)


def g_o(P):
    b = B(P)
    rxo = 236
    cx = 40 + rxo
    b.ring(cx, X / 2, rxo, X / 2 + OV)
    return b.glyph("o", 0x6F, cx + rxo + 40)


def g_c(P):
    b = B(P)
    rxo = 226
    cx = 40 + rxo
    b.sector(cx, X / 2, rxo, X / 2 + OV, 42, 318)
    return b.glyph("c", 0x63, cx + rxo * 0.78 + 40)


def g_e(P):
    b = B(P)
    rxo = 234
    cx = 40 + rxo
    cy = X / 2
    b.sector(cx, cy, rxo, X / 2 + OV, 0, 322)
    h = b.H * 0.92
    b.hbar(cx - rxo + b.W / b.sx - 4, cx + rxo, cy - 8, h)
    return b.glyph("e", 0x65, cx + rxo + 40)


def g_a(P):
    b = B(P)
    W = b.W / b.sx
    xs = 400
    yt = X + OV - b.W / 2
    p = b.path((70, 430)).C((95, 480), (160, yt), (240, yt)).C((340, yt), (xs, yt - 50), (xs, 330)).L((xs, 0))
    b.stroke(p)
    # bowl
    yb = -OV + b.W / 2
    ybar = 300
    x_end = xs - W / 2 + 6 / b.sx
    p2 = b.path((x_end, ybar)).L((210, ybar)).C((115, ybar), (55, 250), (55, 160))
    p2.C((55, 65), (120, yb), (210, yb)).C((290, yb), (330, yb + 10), (xs - W * 0.2, yb + 30))
    b.stroke(p2, b.W * 0.94)
    return fit_advance(b, 40, 40, "a", 0x61)


def s_path(b, x0, x1, y0, y1, ov=OV):
    """S-curve spine path from top-right terminal to bottom-left terminal."""
    w = x1 - x0
    h = y1 - y0
    W = b.W
    yt, yb = y1 + ov - W / 2, y0 - ov + W / 2
    ym = y0 + h * 0.52
    xm = (x0 + x1) / 2
    p = b.path((x1 - w * 0.02, y1 - h * 0.18))
    p.C((x1 - w * 0.12, yt - h * 0.02), (xm + w * 0.18, yt), (xm, yt))
    p.C((xm - w * 0.32, yt), (x0 + W / 2 / b.sx, yt - h * 0.1), (x0 + W / 2 / b.sx, y1 - h * 0.25))
    p.C((x0 + W / 2 / b.sx, ym + h * 0.06), (xm - w * 0.2, ym + h * 0.02), (xm, ym - h * 0.02))
    p.C((xm + w * 0.25, ym - h * 0.06), (x1 - W / 2 / b.sx, ym - h * 0.14), (x1 - W / 2 / b.sx, y0 + h * 0.24))
    p.C((x1 - W / 2 / b.sx, yb + h * 0.1), (xm + w * 0.32, yb), (xm, yb))
    p.C((xm - w * 0.22, yb), (x0 + w * 0.08, yb + h * 0.03), (x0, y0 + h * 0.2))
    return p


def g_s(P):
    b = B(P)
    b.c = stroke(s_path(b, 42, 412, 0, X), b.W)
    return fit_advance(b, 28, 30, "s", 0x73)


def g_v(P, name="v", uni=0x76, y_extend=False):
    b = B(P)
    x0, x1 = 30 + b.W * 0.6 / b.sx, 470
    xm = (x0 + x1) / 2
    b.diag((x0, X), (xm, 0))
    if y_extend:
        b.diag((x1, X), (xm - (x1 - xm) * (-DESC) / X, DESC))
    else:
        b.diag((x1, X), (xm, 0))
    return b.glyph(name, uni, x1 + b.W * 0.6 / b.sx + 30)


def g_y(P):
    return g_v(P, "y", 0x79, True)


def g_w(P):
    b = B(P)
    xs = [56, 225, 395, 565, 734]
    b.diag((xs[0], X), (xs[1], 0))
    b.diag((xs[2], X - 20), (xs[1], 0))
    b.diag((xs[2], X - 20), (xs[3], 0))
    b.diag((xs[4], X), (xs[3], 0))
    return fit_advance(b, 35, 35, "w", 0x77)


def g_x(P):
    b = B(P)
    x0, x1 = 60, 440
    b.diag((x0, X), (x1, 0))
    b.diag((x1, X), (x0, 0))
    return fit_advance(b, 35, 35, "x", 0x78)


def g_z(P):
    b = B(P)
    x0, x1 = 50, 420
    b.hbar(x0, x1, X - b.H / 2)
    b.hbar(x0, x1 + 10, b.H / 2)
    b.diag((x1 - 50, X - b.H), (x0 + 50, b.H))
    return b.glyph("z", 0x7A, x1 + 50)


def g_k(P):
    b = B(P)
    W = b.W / b.sx
    xs = 58 + W / 2
    b.stem(xs, 0, ASC, "R")
    xe = xs + W / 2
    sx = b.sx

    # arm: one continuous band on the diagonal's own two edges, started on the
    # stem instead of cut off flat at y=150, which left a stem-wide stub hanging
    # under the arm (its horizontal cut is wider than the stem, so a flat cut
    # could never hide inside it)
    arm = diag_quad(((xe + 20 / sx) * sx, 150), (430 * sx, X), b.W)
    b.c += poly(*band_on_stem(arm, xe * sx - TUCK))
    # leg: the same band and line, top cut moved up its own line to where it sits
    # inside the arm, so no corner leaks out under the arm
    leg = band_hidden(diag_quad(((xe + 120) * sx, 255), (450 * sx, 0), b.W), arm, TUCK)
    assert inside_quad(leg[0], arm) and inside_quad(leg[1], arm), "k leg cut escapes the arm"
    b.c += poly(*leg)
    return fit_advance(b, 58, 40, "k", 0x6B)
