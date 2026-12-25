"""Simt Latin: lowercase.

Every letter is built from a few shared parts so its proportions follow the
others: the arch (n m h r, turned for u), the bowl that meets a stem (b d p q
g a), the oval (o c e), the vee (v w y) and the horizon tail that ends every
descender flat and fine (g j y).
"""
import math

from geom import bbox, meet, poly
from latin_base import ASC, B, DESC, OV, ROUND_K, X, oval_arc_path, rotated180


# Centre-to-centre distance between the stems of n, and of each m arch.
N_SPAN = 334
M_SPAN = 296
# Where an arch or a bowl leaves its stem, and how thin it is there.
JOIN_SCALE = 0.4
ARCH_FROM = X - 205


def _wd(b):
    """Stem width in design (unscaled) units."""
    return b.W / b.sx


def arch(b, xl, xr, leg=True, end=None, end_cap="butt"):
    """The n arch: leaves the stem centred on xl thinly, crests just right of
    the middle, and runs down the stem at xr (or stops at `end`)."""
    W = _wd(b)
    yA = X + OV - b.H / 2
    s = (xl + W * 0.12, ARCH_FROM)
    xm = xl + (xr - xl) * 0.5 + 10

    def line(leg, end):
        p = b.path(s).C((s[0] + 6, s[1] + 105), (xm - (xm - s[0]) * 0.62, yA), (xm, yA))
        if end is None:
            yR = X - 215
            p.C((xm + (xr - xm) * 0.6, yA), (xr, yR + (yA - yR) * 0.6), (xr, yR))
            return p.L((xr, 0)) if leg else p
        ex, ey = end
        return p.C((xm + (ex - xm) * 0.55, yA), (ex - 12, ey + 18), (ex, ey))
    p = line(leg, end)
    # the pen reaches its full width as far from the stem as in n, however
    # short the arch: any sooner and the crotch under it bulges
    full = 0.24 * line(True, None).length() / p.length()
    b.stroke(p, start="butt", end=end_cap, profile=[(0.0, JOIN_SCALE), (full, 1.0)])


def g_n(P, name="n", uni=0x6E, asc=False):
    b = B(P)
    xl = _wd(b) / 2
    b.stem(xl, 0, (ASC if asc else X) + 6, top="cut")
    arch(b, xl, xl + N_SPAN)
    return b.fit(name, uni, "S", "S")


def g_h(P):
    return g_n(P, "h", 0x68, asc=True)


def g_m(P):
    b = B(P)
    xl = _wd(b) / 2
    b.stem(xl, 0, X + 6, top="cut")
    arch(b, xl, xl + M_SPAN)
    arch(b, xl + M_SPAN, xl + 2 * M_SPAN)
    return b.fit("m", 0x6D, "S", "S")


def g_r(P):
    b = B(P)
    xl = _wd(b) / 2
    b.stem(xl, 0, X + 6, top="cut")
    # n's shoulder, cut short: the same crest and the same notch at the stem
    arch(b, xl, xl + N_SPAN, end=(xl + 260, X - 70), end_cap=("tilt", -12))
    return b.fit("r", 0x72, "S", "T")


def g_u(P):
    b = B(P)
    W = _wd(b)
    xl = W / 2
    xr = xl + N_SPAN
    t = B(P)
    arch(t, xl, xr, leg=False)
    b.c += _turned(t.c, b.x((xl + xr) / 2), X / 2)
    b.stem(xr, 0, X + 6, top="cut")
    b.stem(xl, X - ARCH_FROM - 30, X + 6, top="cut")
    return b.fit("u", 0x75, "S", "S")


def _turned(contours, cx, cy):
    return rotated180(contours, cx, cy)


def g_i(P, dotted=True, name="i", uni=0x69):
    b = B(P)
    xl = _wd(b) / 2
    b.stem(xl, 0, X + 6, top="cut")
    if dotted:
        b.dot(xl, X + 160)
    return b.fit(name, uni, "S", "S")


def g_dotless(P):
    return g_i(P, False, "dotlessi", 0x131)


def horizon_tail(b, x, y_from, x_tip, depth=DESC, rise=10, w=None):
    """A descender: down the stem at x, round into a flat run that tapers to
    a fine tip at x_tip. The same ending as an Arabic final. w: the stem's
    width, when it is not the nib's."""
    yb = depth + b.H / 2
    r = min(150, abs(x - x_tip) * 0.55)
    p = b.path((x, y_from)).L((x, yb + r))
    sgn = -1 if x_tip < x else 1
    p.C((x, yb + r * 0.45), (x + sgn * r * 0.45, yb), (x + sgn * r, yb))
    p.C((x + sgn * (r + (abs(x_tip - x) - r) * 0.5), yb), (x_tip - sgn * 20, yb + rise * 0.4), (x_tip, yb + rise))
    # a light pen thins only past the straight, whose edge would bow a unit
    thins = max(0.6, (y_from - yb - r) / p.length()) if b.heft < 0 else 0.6
    b.stroke(p, w, profile=[(0.0, 1.0), (thins, 1.0), (1.0, 0.42)])


def g_j(P, dotted=True, name="j", uni=0x6A):
    b = B(P)
    W = _wd(b)
    xl = 170
    b.stem(xl, X - 60, X + 6, top="cut")
    horizon_tail(b, xl, X - 40, xl - 190)
    if dotted:
        b.dot(xl, X + 160)
    # The column (stem and dot) is spaced like the i, not from the tail's
    # tip: fitted to the tip, the j left the tail's whole reach open before
    # its stem. The tail tucks under the letter before it instead, below the
    # baseline, where the clearance kerning keeps it off a descender.
    tail = bbox(b.c)[0]
    column = min(bbox([c])[0] for c in b.c if bbox([c])[1] > 0)
    return b.fit(name, uni, b.P["sp"]["S"] - (column - tail), "S")


def g_jdotless(P):
    return g_j(P, False, "jdotless", 0x237)


def foot(b, x, y_top, x_end, y_end=None, top="cut"):
    """A stem that turns right at the baseline into a short tapered foot (l t)."""
    yb = b.H / 2
    y_end = yb + 8 if y_end is None else y_end
    r = 105
    p = b.path((x, y_top)).L((x, yb + r))
    p.C((x, yb + r * 0.4), (x + r * 0.42, yb), (x + r, yb))
    p.C((x_end - 40, yb), (x_end - 12, y_end - 3), (x_end, y_end))
    b.stroke(p, end=("tilt", 10), profile=[(0.0, 1.0), (0.75, 1.0), (1.0, 0.78)])


def g_l(P):
    b = B(P)
    xl = _wd(b) / 2
    b.stem(xl, 200, ASC + 6, top="cut")
    foot(b, xl, 260, xl + 175)
    return b.fit("l", 0x6C, "S", "T")


def g_t(P):
    b = B(P)
    xl = 120
    b.stem(xl, 200, 660, top="cut")
    foot(b, xl, 260, xl + 195)
    b.bar(xl - 118, xl + 172, X - b.H)
    return b.fit("t", 0x74, "T", "T")


def g_f(P):
    b = B(P)
    xl = 122
    yt = ASC + OV - b.H / 2
    p = b.path((xl, 0)).L((xl, ASC - 190))
    p.C((xl, ASC - 70), (xl + 50, yt), (xl + 130, yt))
    p.C((xl + 175, yt), (xl + 205, yt - 8), (xl + 226, yt - 26))
    b.stroke(p, end=("tilt", -12))
    b.bar(xl - 120, xl + 172, X - b.H)
    # The crossbar spaces the f, not the hook: fitted to the hook, the f left
    # the hook's whole reach open beside its stem, a hole after every f.
    # Three fifths of the hook hang over the next letter instead, which ends
    # the crossbar as far from the advance as the t's (the design check holds
    # the two together) and keeps the hook off an l, b, h or k; the clearance
    # kerning opens the pair against a bracket, a quote or an accented i.
    hook = bbox(b.c)[2] - b.x(xl + 172)
    return b.fit("f", 0x66, "T", b.P["sp"]["T"] - 0.6 * hook)


# ---------------------------------------------------------------- bowls

def bowl(b, xs, toward, top=X, bottom=0, width=338, join_top=None, join_bot=None,
         thin_top=True, thin_bot=True, flush_top=False, w=None):
    """A bowl that leaves the stem centred on xs and returns to it.

    toward: 'L' (d q g) or 'R' (b p). The bowl's far side is `width` from the
    stem's centre; it meets the stem thinly unless thin_top/thin_bot is off.
    flush_top: the bowl's top runs flat from the stem's far edge into a stem
    that stops at the overshoot (flat, or cut so the cut runs on into the
    bowl), one corner instead of a join a few units under the stem's top.
    w: the nib width (font units), when it is not the weight's.
    """
    W = (w or b.W) / b.sx
    sgn = -1 if toward == "L" else 1
    h = (w or b.W) * b.ratio
    yt = top + OV - h / 2
    yb = bottom - OV + h / 2
    xf = xs + sgn * (width - W / 2)          # far side, centre line
    # crest and trough: a bolder weight turns sooner, or the turn is tighter
    # than half its pen and the counter gets corners
    xm = xs + sgn * width * (0.47 - 0.16 * max(0.0, b.heft))
    cy = (top + bottom) / 2
    jt = top - 150 if join_top is None else join_top
    jb = bottom + 140 if join_bot is None else join_bot
    s0 = (xs - sgn * W * 0.12, jt)
    s1 = (xs - sgn * W * 0.12, jb)
    k = 0.6
    if flush_top:
        p = b.path((xs + sgn * W / 2, yt)).L((xm, yt))
        thin_top = False
    else:
        p = b.path(s0)
        p.C((s0[0] + sgn * 8, s0[1] + 90), (xm + (s0[0] - xm) * 0.55, yt), (xm, yt))
    p.C((xm + (xf - xm) * k, yt), (xf, cy + (yt - cy) * k), (xf, cy))
    p.C((xf, cy + (yb - cy) * k), (xm + (xf - xm) * k, yb), (xm, yb))
    p.C((xm + (s1[0] - xm) * 0.55, yb), (s1[0] + sgn * 8, s1[1] - 90), s1)
    # a flush top starts without its join, so the rest of the line is shorter:
    # the pen still thins over the same length at the foot
    foot = 0.79 if flush_top else 0.83
    prof = [(0.0, JOIN_SCALE if thin_top else 1.0), (0.17, 1.0), (foot, 1.0),
            (1.0, JOIN_SCALE if thin_bot else 1.0)]
    b.stroke(p, w, profile=prof)


def g_d(P, name="d", uni=0x64, desc=False):
    b = B(P)
    W = _wd(b)
    xs = 338
    if desc:
        b.stem(xs, DESC, X + OV)
    else:
        b.stem(xs, 0, ASC + 6, top="cut")
    bowl(b, xs, "L", flush_top=desc)
    return b.fit(name, uni, "O", "S")


def g_q(P):
    return g_d(P, "q", 0x71, desc=True)


def g_b(P, name="b", uni=0x62, desc=False):
    b = B(P)
    xs = _wd(b) / 2
    if desc:
        b.stem(xs, DESC, X + OV, top="cut")
    else:
        b.stem(xs, 0, ASC + 6, top="cut")
    bowl(b, xs, "R", flush_top=desc)
    return b.fit(name, uni, "S", "O")


def g_p(P):
    return g_b(P, "p", 0x70, desc=True)


def g_g(P):
    b = B(P)
    W = _wd(b)
    xs = 338
    bowl(b, xs, "L", join_bot=120, flush_top=True)
    horizon_tail(b, xs, X + OV, xs - 300, rise=14)
    return b.fit("g", 0x67, "O", "S")


def g_a(P):
    b = B(P)
    W = _wd(b)
    H = b.H
    xs = 342                        # stem centre
    xl = W / 2                      # bowl's left side, centre line
    yA = X + OV - H / 2
    yb = -OV + H / 2
    # the top arch: a terminal at the upper left, over the crest, down the stem
    yt = X * 0.56 - (H - 72) * 0.6          # bowl top, lower as the weight grows
    yterm = X - 120 + (H - 72) * 0.3        # terminal, clear of the bowl in every weight
    p = b.spline([(xl + 26, yterm, 58), (xl + 150, yA, 0), (xs, X - 175, -90)], 1.05)
    p.L((xs, 0))
    b.stroke(p, start=("tilt", 10))
    # the bowl: out of the stem along its top, round the left, back up thinly
    p = b.spline([(xs, yt, 180), (xl + 150, yt, 180, 0.9), (xl, 145, -90), (xl + 150, yb, 0),
                  (xs - W * 0.14, 125, 72)], 1.08)
    # a heavy pen thins only once it rises to the stem, or the counter's floor dips
    thins = 0.92 if b.heft > 0.4 else 0.8
    b.stroke(p, profile=[(0.0, 0.92), (0.2, 1.0), (thins, 1.0), (1.0, JOIN_SCALE)])
    return b.fit("a", 0x61, "O", "S")


# ---------------------------------------------------------------- ovals

O_RX = 241          # half the o's ink width (Regular design units)
O_RY = X / 2 + OV


def g_o(P):
    b = B(P)
    b.oval(O_RX, X / 2, O_RX, O_RY)
    return b.fit("o", 0x6F, "O", "O")


def g_c(P):
    b = B(P)
    rx = O_RX - 12
    b.oval_arc(rx, X / 2, rx, O_RY, 46, 316, start=("tilt", 14), end=("tilt", -14))
    return b.fit("c", 0x63, "O", "T")


def _angle_at_y(b, rx, ry, y):
    """The angle (below the east point) at which the centre line of a bowl
    `oval_arc(rx, X/2, rx, ry, ...)` passes through height y."""
    w, h = b.W, b.H
    lo, hi = -60.0, 0.0
    for _ in range(60):
        mid = (lo + hi) / 2
        p = oval_arc_path(b.x(rx), X / 2, b.x(rx) - w / 2, ry - h / 2, mid, mid + 1, ROUND_K)
        lo, hi = (mid, hi) if p.start[1] < y else (lo, mid)
    return (lo + hi) / 2


def g_e(P):
    b = B(P)
    rx = O_RX - 4
    H = b.H * 0.94
    yb = X / 2 + 12 - H / 2
    # the bowl starts cut level with the bar's underside, so the right side
    # is one curve down to one corner, and the bar ends inside the stroke
    a0 = _angle_at_y(b, rx, O_RY, yb)
    b.oval_arc(rx, X / 2, rx, O_RY, a0, 318, start=("cut", 0), end=("tilt", -14))
    b.bar(_wd(b) / 2, 2 * rx - _wd(b) / 2, yb, H)
    return b.fit("e", 0x65, "O", "T")


def s_path(b, x0, x1, top, bottom, ov=OV):
    """The s spine from the upper terminal to the lower one. x0..x1 is the
    ink's span (design units), top/bottom its heights; s, S and the dollar."""
    W = _wd(b)
    H = b.H
    yt, yb = top + ov - H / 2, bottom - ov + H / 2
    l, r = x0 + W / 2, x1 - W / 2
    h = top - bottom
    xm = (x0 + x1) / 2
    return b.spline([
        (r - 6, top - h * 0.17, 126),
        (xm + 6, yt, 180),
        (l + 2, top - h * 0.25, -90),
        (xm, bottom + h * 0.515, -24, 0.92),
        (r - 2, bottom + h * 0.245, -90),
        (xm - 6, yb, 180),
        (l + 4, bottom + h * 0.13, 148),
    ], 1.06)


def g_s(P):
    b = B(P)
    b.stroke(s_path(b, 0, 392, X, 0), start=("tilt", 12), end=("tilt", -12))
    return b.fit("s", 0x73, "O", "O")


# ---------------------------------------------------------------- diagonals

def vee(b, xl, xr, xv, y_top, y_bot, w=None, flat=None, top_l=None, top_r=None,
        taper_l=(1.0, 1.0), taper_r=(1.0, 1.0)):
    """A vee: two arms from the tops at xl and xr (centre lines) meeting at xv
    on y_bot, cut flat at both heights. `flat` is the width of the vertex;
    top_l and top_r, if given, end one arm lower than y_top. taper_l and
    taper_r scale an arm's width at its top and at the vertex, so it can thin
    as it falls or as it rises."""
    w = w or b.W * 0.94
    flat = w * 0.55 if flat is None else flat
    yl = y_top if top_l is None else top_l
    yr = y_top if top_r is None else top_r
    xl, xr, xv = b.x(xl), b.x(xr), b.x(xv)

    def hw(x_top, x_bot, y, scale):
        h = y - y_bot
        s = h / math.hypot(x_bot - x_top, h)
        return w * scale / 2 / s
    hl, hr = hw(xl, xv, yl, taper_l[0]), hw(xr, xv, yr, taper_r[0])
    hl_bot, hr_bot = hw(xl, xv, yl, taper_l[1]), hw(xr, xv, yr, taper_r[1])
    # outer edges reach the vertex flat; inner edges meet in the crotch
    ol_top, ol_bot = (xl - hl, yl), (xv - flat / 2, y_bot)
    or_top, or_bot = (xr + hr, yr), (xv + flat / 2, y_bot)
    il_top = (xl + hl, yl)
    ir_top = (xr - hr, yr)
    # inner edges run a horizontal 2*hw inside the outer ones: parallel to
    # them unless the arm tapers
    il_bot = (ol_bot[0] + 2 * hl_bot, y_bot)
    ir_bot = (or_bot[0] - 2 * hr_bot, y_bot)
    crotch = meet(il_top, il_bot, ir_top, ir_bot)
    if crotch[1] <= y_bot:
        b.c += poly(ol_bot, or_bot, or_top, ir_top, ir_bot, il_bot, il_top, ol_top)
    else:
        b.c += poly(ol_bot, or_bot, or_top, ir_top, crotch, il_top, ol_top)


def g_v(P):
    b = B(P)
    vee(b, 0, 452, 226, X, 0)
    return b.fit("v", 0x76, "V", "V")


def g_w(P):
    b = B(P)
    w = b.W * 0.9
    vee(b, 0, 352, 176, X, 0, w=w)
    vee(b, 352, 704, 528, X, 0, w=w)
    return b.fit("w", 0x77, "V", "V")


def g_y(P):
    b = B(P)
    w = b.W * 0.94
    xl, xr, xv = 0, 456, 228
    # left arm down to the right arm's outer edge on the baseline: the two
    # meet in a crotch, with no ledge of the left arm's foot showing
    edge = xv - b.across(math.degrees(math.atan2(X, b.x(xr - xv))), w)
    b.c += poly(*b.slant((xl, X), (edge, 0), w, bottom_edge=-1))
    # right arm straight on past the baseline, rounding into a horizon tail
    dx = (xv - xr) / X                 # x per unit of drop along the arm
    yb = DESC + b.H / 2
    yk = -95                           # where the arm starts to round off
    xk = xr + dx * (X - yk) + 0
    ang = math.degrees(math.atan2(-1, dx * b.sx))
    p = b.path((xr, X)).L((xk, yk))
    tail = b.spline([(xk, yk, ang), (xk - 120, yb, 180), (xk - 230, yb + 12, 174)], 1.0)
    p.segs += tail.segs
    p.cur = tail.cur
    b.stroke(p, w, start=("cut", 0), profile=[(0.0, 1.0), (0.7, 1.0), (1.0, 0.42)])
    return b.fit("y", 0x79, "V", "V")


def g_x(P):
    b = B(P)
    w = b.W * 0.92
    b.diag((0, X), (430, 0), w)
    b.diag((430, X), (0, 0), w)
    return b.fit("x", 0x78, "V", "V")


def g_z(P):
    b = B(P)
    H = b.H
    w = b.W * 0.98
    x0, x1 = 0, 400
    b.bar(x0 + 18, x1, X - H)
    b.bar(x0, x1, 0)
    # the diagonal's edges land on the bars' outer corners
    b.c += poly(*b.slant((x1, X - H), (x0, H), w, top_edge=1, bottom_edge=-1))
    return b.fit("z", 0x7A, "T", "T")


def g_k(P):
    b = B(P)
    W = _wd(b)
    xs = W / 2
    b.stem(xs, 0, ASC + 6, top="cut")
    w = b.W * 0.92
    # arm from the x-height to the stem, leg from the arm to the baseline
    # the arm runs on along its line to the stem's centre, so its end is
    # buried in the stem and its lower edge meets the stem in a clean crotch
    run = (X - 175) / (330 - W * 0.25)
    arm = b.path((xs + 330, X)).L((xs, 175 - W * 0.25 * run))
    b.stroke(arm, w, start=("cut", 0))
    jx, jy = xs + 330 - (330 - W * 0.25) * 0.48, X - (X - 175) * 0.48
    leg = b.path((jx, jy)).L((xs + 372, 0))
    b.stroke(leg, w, end=("cut", 0))
    return b.fit("k", 0x6B, "S", "V")


LOWER = [g_a, g_b, g_c, g_d, g_e, g_f, g_g, g_h, g_i, g_j, g_k, g_l, g_m, g_n, g_o,
         g_p, g_q, g_r, g_s, g_t, g_u, g_v, g_w, g_x, g_y, g_z, g_dotless, g_jdotless]
