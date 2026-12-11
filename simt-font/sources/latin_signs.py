"""Simt Sextant: Latin figures and punctuation."""
import math
from geom import Contour, bbox, disc, mirror_x, poly, shift
from latin_base import (B, CAP, Glyph, OPS_ADV, OV, X, _centered_scaled, _flipped_y,
                        _scaled_contours, centre, centre_ink, fit_advance, rescue_bleed)
from latin_lower import g_c, s_path
from latin_upper import g_C, g_M, g_R, g_T


# ---------------------------------------------------------------- figures

FIG = 680
FW = 590  # tabular figure width


def g_zero(P):
    b = B(P)
    cx = FW / 2
    b.ring(cx, FIG / 2, 235, FIG / 2 + OV)
    b.dot(cx, FIG / 2 - P["dot"] * 0.8)
    return b.glyph("zero", 0x30, FW)


def g_one(P):
    b = B(P)
    xc = 399  # design spine; the built ink is centred in the figure box below
    b.stem(xc, 0, FIG, "R")
    # flag: the arm's top edge is the stem's own shoulder line carried on to the
    # left, so tip, shoulder and peak make one straight shear with no step; the
    # arm is held to the same thickness and cut vertically at the tip
    Wd = b.W / b.sx
    kd = b.k / b.sx
    xl = xc - Wd / 2          # stem's left edge
    x_tip = 150
    y_top = FIG - kd * (1 + (xl - x_tip) / Wd)
    b.poly((x_tip, y_top), (x_tip, y_top - 75), (xl, FIG - kd - 75), (xl, FIG - kd))
    g = b.glyph("one", 0x31, FW)
    # The flag's shear reaches further left than the stem's right edge, so Bold's
    # ink sat 8.5 units right of centre (air 160/143). Centring the drawn ink in
    # the 631 box lands on 152/152 air and leaves Regular's 150/150 alone. The
    # shift rounds each point 8 or 9 units left, so the extremes sit half a unit
    # inside the ideal 151.5 / 479.5 and the row is 328 -> 327 units wide.
    g.contours = centre_ink(g.contours, g.adv)
    return g


def g_two(P):
    b = B(P)
    w = b.W * 0.9
    yt = FIG + OV - w / 2
    base = w / 2
    p = b.path((100, 520)).C((105, 600), (155, yt), (250, yt)).C((350, yt), (440, 650), (455, 545))
    p.C((470, 450), (445, 390), (415, 350)).L((350, 260))
    p.C((300, 180), (220, base), (430, base)).L((505, base))
    b.stroke(p, w)
    return b.glyph("two", 0x32, FW)


def g_three(P):
    b = B(P)
    w = b.W * 0.9
    top = FIG + OV - w / 2
    bottom = -OV + w / 2
    # A 3 is one stroke: the upper arc runs into the waist, the waist turns back
    # on itself to leave a bar between the counters, and the lower bowl carries
    # on round to a terminal at the lower left. The junction is where a 3 goes
    # wrong. Two passes meeting at a hairpin break the tangent, and the stroke's
    # offset miter grows a spur (the cusp that read as a Ʒ); a return that turns
    # tighter than half the stroke folds the offset inside out and leaves a
    # square ledge on the bar's end. So each turn off the bar is a quarter arc
    # of radius 0.8w, which puts the counter-side fillet at 0.3w and keeps the
    # bar's own two passes overlapping by a sliver of the stroke, so the bar is
    # one ribbon thick with a round tip instead of two passes with a hairline.
    # The one place the ink is not smooth is that tip: the passes' round caps meet
    # with a sub-unit loop that fills as a ~2-unit chamfer on the underside, which
    # is below a pixel at any display size and stays as the accepted cost of the
    # single-stroke construction.
    gap = w * 0.06
    waist, tip = 370, 279      # bar just above mid-height, tip near the middle
    ny, sy = waist + gap / 2, waist - gap / 2
    wall, r = 464, w * 0.8     # neck wall centreline; turn radius, in ink units
    rx, ry = r / b.sx, r       # same circle once x is scaled
    arc = 0.5523               # cubic control distance for a quarter circle
    p = b.path((100, 560))
    p.C((106, 634), (188, top), (292, top))
    p.C((392, top), (wall, 630), (wall, 548))
    p.L((wall, ny + ry))
    p.C((wall, ny + ry - arc * ry), (wall - rx + arc * rx, ny), (wall - rx, ny))
    p.C((tip, ny), (tip, sy), (wall - rx, sy))
    p.C((wall - rx + arc * rx, sy), (wall, sy - ry + arc * ry), (wall, sy - ry))
    p.C((wall, 190), (400, bottom), (292, bottom))
    p.C((200, bottom), (132, 70), (122, 150))
    b.stroke(p, w)
    return b.glyph("three", 0x33, FW, overlap=True)


def g_four(P):
    b = B(P)
    w = b.W * 0.9
    dx, dy = (120 - 395) * b.sx, 175 - (FIG + OV)
    cap = w / 2 * abs(dx) / math.hypot(dx, dy)
    p = b.path((395, FIG + OV - cap)).L((120, 175)).L((515, 175))
    b.stroke(p, w)
    b.stem(395, 0, 470, "R", w=w)
    return b.glyph("four", 0x34, FW)


def g_five(P):
    b = B(P)
    yb = -OV + b.W / 2
    b.hbar(150, 480, FIG - b.H / 2)
    b.poly((150 - b.W / 2 / b.sx, FIG), (150 + b.W / 2 / b.sx, FIG), (175 + b.W / 2 / b.sx, 380), (175 - b.W / 2 / b.sx, 380))
    p = b.path((175, 395)).C((210, 425), (250, 440), (300, 440)).C((420, 440), (500, 360), (500, 230))
    p.C((500, 95), (410, yb), (290, yb)).C((185, yb), (110, 60), (88, 150))
    b.stroke(p)
    return b.glyph("five", 0x35, FW)


def six_contours(P):
    b = B(P)
    b.ring(295, 222, 210, 222 + OV)
    yt = FIG + OV - b.W / 2
    p = b.path((85 + b.W / 2 / b.sx, 240)).C((85 + b.W / 2 / b.sx, 540), (180, yt), (310, yt)).C((380, yt), (430, 650), (470, 600))
    b.stroke(p)
    return b


def g_six(P):
    b = six_contours(P)
    return b.glyph("six", 0x36, FW)


def g_nine(P):
    b = six_contours(P)
    cx = FW * b.sx / 2
    b.c = [Contour([(2 * cx - x, FIG - y, on) for x, y, on in c.pts], c.hole) for c in b.c]
    return b.glyph("nine", 0x39, FW)


def g_seven(P):
    b = B(P)
    x_bar_end = 505
    b.hbar(85, x_bar_end, FIG - b.H / 2)
    # the diagonal's top cut is horizontal, so it has to stop exactly on the
    # bar's right end: land the cut flush instead of letting its corner poke
    # out past the bar
    sx = b.sx
    p0 = (x_bar_end * sx, FIG - b.H)
    p1 = (215 * sx, 0)
    dy = p1[1] - p0[1]
    hw = (b.W / 2) / (abs(dy) / math.hypot(p1[0] - p0[0], dy))
    top = ((p0[0] - hw) / sx, FIG - b.H)
    b.diag(top, (215, 0))
    return b.glyph("seven", 0x37, FW)


def g_eight(P):
    b = B(P)
    b.ring(295, 512, 180, 168 + OV / 2)
    b.ring(295, 196, 212, 196 + OV)
    return b.glyph("eight", 0x38, FW)


# ---------------------------------------------------------------- punctuation

def g_space(P):
    return Glyph("space", 0x20, round(240 * P["sx"]))


def g_nbsp(P):
    return Glyph("nbspace", 0xA0, round(240 * P["sx"]))


def g_period(P, name="period", uni=0x2E):
    b = B(P)
    d = P["dot"]
    b.dot(60 + d / 2 / b.sx, 0)
    return b.glyph(name, uni, 120 + d / b.sx)


def g_comma(P, name="comma", uni=0x2C, y=0):
    b = B(P)
    d = P["dot"]
    x = 60 + d / 2 / b.sx
    b.dot(x, y)
    xa = b.x(x) - d / 2
    b.c += poly((xa, y + d), (xa + d * 0.5, y + d), (xa - d * 0.15, y - 150), (xa - d * 0.55, y - 150))
    advance = rescue_bleed(b, (120 + d / b.sx) * b.sx, 6)
    return b.glyph(name, uni, advance / b.sx)


def g_colon(P):
    b = B(P)
    d = P["dot"]
    x = 60 + d / 2 / b.sx
    b.dot(x, 0)
    b.dot(x, X - d - d * 0.62)
    return b.glyph("colon", 0x3A, 120 + d / b.sx)


def g_semicolon(P):
    g = g_comma(P, "semicolon", 0x3B)
    b = B(P)
    d = P["dot"]
    b.dot(60 + d / 2 / b.sx, X - d - d * 0.62)
    g.contours += b.c
    return g


def g_exclam(P):
    b = B(P)
    d = P["dot"]
    x = 60 + d / 2 / b.sx
    b.dot(x, 0)
    b.stem(x, 210, CAP, "R")
    return b.glyph("exclam", 0x21, 120 + d / b.sx)


def g_question(P):
    b = B(P)
    d = P["dot"]
    yt = CAP + OV - b.W / 2
    p = b.path((60, 540)).C((80, 650), (160, yt), (250, yt)).C((360, yt), (430, 640), (430, 555))
    p.C((430, 470), (370, 430), (300, 395)).C((260, 375), (245, 340), (245, 300)).L((245, 215))
    b.stroke(p)
    b.dot(245, 0)
    return fit_advance(b, 20, 19, "question", 0x3F)


def g_quotesingle(P):
    b = B(P)
    b.stem(70, 510, CAP, "R", w=b.W * 0.78)
    return b.glyph("quotesingle", 0x27, 150)


def g_quotedbl(P):
    b = B(P)
    b.stem(70, 510, CAP, "R", w=b.W * 0.78)
    b.stem(180, 510, CAP, "R", w=b.W * 0.78)
    return b.glyph("quotedbl", 0x22, 270)


def _curly_quote(P, name, uni, double=False, left=False):
    b = B(P)
    p = b.path((105, CAP)).C((101, 655), (82, 625), (70, 600))
    p.C((60, 575), (45, 555), (45, 525)).L((45, 510))
    b.stroke(p, b.W * 0.72, w_end=b.W * 0.38, taper_from=0.35)
    if double:
        b.c += shift(b.c, round(110 * b.sx))
    g = b.glyph(name, uni, 305 if double else 190)
    if left:
        g.contours = mirror_x(g.contours, g.adv / 2)
    return g


def g_quoteright(P):
    return _curly_quote(P, "quoteright", 0x2019)


def g_apostrophemod(P):
    b = B(P)
    b.diag((130, 430), (50, 600), b.W * 0.85)
    return b.glyph("apostrophemod", 0x02BC, rescue_bleed(b, 200 * b.sx, 6) / b.sx)


def g_quoteleft(P):
    return _curly_quote(P, "quoteleft", 0x2018, left=True)


def g_hyphen(P, name="hyphen", uni=0x2D, w=280):
    b = B(P)
    b.hbar(50, 50 + w, 265)
    return b.glyph(name, uni, 100 + w)


def g_endash(P):
    return g_hyphen(P, "endash", 0x2013, 450)


def g_emdash(P):
    return g_hyphen(P, "emdash", 0x2014, 900)


def g_paren(P, name="parenleft", uni=0x28, flip=False):
    b = B(P)
    cx = 300
    b.sector(cx, 290, 210, 460, 112, 248, wx=b.W * 0.95, wy=b.W * 0.95)
    g = b.glyph(name, uni, 300)
    if flip:
        ax = g.adv / 2
        g.contours = mirror_x(g.contours, ax)
    # shift so left bearing is sensible
    bx = bbox(g.contours)
    g.contours = shift(g.contours, 60 - bx[0])
    g.adv = round(bx[2] - bx[0] + 120)
    return g


def g_parenright(P):
    return g_paren(P, "parenright", 0x29, True)


# The bracket hugs the text it encloses by nine units more than the air outside
# it: 49/40 in the Regular's 270 advance, 43.5/34.5 in the Bold's 289 (44/35
# once the outline is rounded to integer units). The hug
# belongs to the design, not to the stroke: drawn from a fixed stem, the Bold's
# thicker stroke pushed the whole mark 8.5 units left and swapped the hug to the
# outside. The air is set from the middle of the advance instead, and the mirror
# gives the right bracket the other sign.
BRACKET_HUG = 9


def g_bracket(P, name="bracketleft", uni=0x5B, flip=False):
    b = B(P)
    xs = 90
    b.stem(xs, -150, CAP + 30)
    b.hbar(xs, 230, CAP + 30 - b.H / 2)
    b.hbar(xs, 230, -150 + b.H / 2)
    g = b.glyph(name, uni, 270)
    g.contours = shift(centre_ink(g.contours, g.adv), BRACKET_HUG / 2)
    if flip:
        g.contours = mirror_x(g.contours, g.adv / 2)
    return g


def g_bracketright(P):
    return g_bracket(P, "bracketright", 0x5D, True)


def g_slash(P, name="slash", uni=0x2F, back=False):
    b = B(P)
    if back:
        b.diag((40, CAP + 40), (360, -150))
    else:
        b.diag((40, -150), (360, CAP + 40))
    return fit_advance(b, 6, 6, name, uni)


def g_backslash(P):
    return g_slash(P, "backslash", 0x5C, True)


def g_bar(P):
    b = B(P)
    b.stem(120, -180, CAP + 60)
    return b.glyph("bar", 0x7C, 240)


def g_underscore(P):
    b = B(P)
    b.hbar(0, 500, -120)
    return b.glyph("underscore", 0x5F, 500)


def g_plus(P):
    b = B(P)
    b.hbar(70, 490, 300)
    b.stem(280, 90, 510)
    return b.glyph("plus", 0x2B, OPS_ADV)


def g_minus(P):
    b = B(P)
    b.hbar(70, 490, 300)
    return b.glyph("minus", 0x2212, OPS_ADV)


def g_equal(P):
    b = B(P)
    b.hbar(70, 490, 390)
    b.hbar(70, 490, 210)
    return b.glyph("equal", 0x3D, OPS_ADV)


def g_multiply(P):
    b = B(P)
    b.diag((120, 130), (440, 470), b.W * 0.9)
    b.diag((440, 130), (120, 470), b.W * 0.9)
    return b.glyph("multiply", 0xD7, OPS_ADV)


def g_less(P, name="less", uni=0x3C, flip=False):
    b = B(P)
    p = b.path((470, 520)).L((100, 300)).L((470, 80))
    b.stroke(p)
    g = b.glyph(name, uni, OPS_ADV)
    # The apex reaches further past the spine than the horizontal end cuts do, so
    # the ink sat off centre. It moves and the advance does not, which leaves the
    # sidebearings equal and the tightest in the block: the ink is its widest.
    g.contours = centre_ink(g.contours, g.adv)
    if flip:
        g.contours = mirror_x(g.contours, g.adv / 2)
    return g


def g_greater(P):
    return g_less(P, "greater", 0x3E, True)


def g_guil(P, name="guillemotleft", uni=0xAB, flip=False):
    b = B(P)
    w = b.W * 0.9
    for x in (60, 260):
        p = b.path((x + 190, 430)).L((x + 30, 260)).L((x + 190, 90))
        b.stroke(p, w)
    g = b.glyph(name, uni, 500)
    # Drawn from a left margin, the chevrons carried 8 units of their air on one
    # side in the Regular and 1.5 in the Bold. The advance is fixed, so the ink is
    # centred in it and both weights put the same air on both sides.
    g.contours = centre_ink(g.contours, g.adv)
    if flip:
        g.contours = mirror_x(g.contours, g.adv / 2)
    return g


def g_guilright(P):
    return g_guil(P, "guillemotright", 0xBB, True)


def g_asterisk(P):
    b = B(P)
    cx, cy = 250, 540
    for a in (90, 210, 330):
        r = math.radians(a)
        p = b.path((cx, cy)).L((cx + 150 * math.cos(r), cy + 150 * math.sin(r)))
        b.stroke(p, b.W * 0.85)
    return b.glyph("asterisk", 0x2A, 500)


def g_bullet(P):
    b = B(P)
    b.dot(170, 260, size=P["dot"] * 1.35)
    return b.glyph("bullet", 0x2022, 340)


def g_periodcentered(P):
    b = B(P)
    d = P["dot"]
    b.dot(60 + d / 2 / b.sx, 260)
    return b.glyph("periodcentered", 0xB7, 120 + d / b.sx)


def g_ellipsis(P):
    b = B(P)
    d = P["dot"] / b.sx  # the font's dot, design units
    side, step = 80, 230  # air each side and dot to dot, design units
    advance = 2 * side + 2 * step + d   # 712 Regular, 789 Bold
    # The dots are centred in the advance, so both sidebearings come out equal.
    # The middle is taken from the rounded box, so an odd advance still centres.
    cx = round(advance * b.sx) / 2 / b.sx
    for i in (-1, 0, 1):
        b.dot(cx + i * step, 0)
    return b.glyph("ellipsis", 0x2026, advance)


def g_numbersign(P):
    b = B(P)
    b.diag((180, 0), (250, CAP), b.W * 0.85)
    b.diag((370, 0), (440, CAP), b.W * 0.85)
    b.hbar(70, 560, 460, b.H * 0.9)
    b.hbar(50, 540, 240, b.H * 0.9)
    return b.glyph("numbersign", 0x23, 610)


def g_percent(P):
    b = B(P)
    b.ring(170, 545, 120, 155)
    b.ring(560, 155, 120, 155)
    b.diag((160, 0), (570, CAP), b.W * 0.85)
    return b.glyph("percent", 0x25, 730)


def g_degree(P):
    b = B(P)
    b.ring(170, 560, 110, 110, b.W * 0.8, b.W * 0.8)
    return b.glyph("degree", 0xB0, 340)


def g_at(P):
    b = B(P)
    cx, cy = 450, 290
    b.sector(cx, cy, 400, 400, 330, 315, wx=b.W * 0.8, wy=b.W * 0.8)
    b.ring(cx - 20, cy, 150, 160)
    b.stem(cx + 130, cy - 150, cy + 160)
    p = b.path((cx + 130, cy - 120)).C((cx + 130, cy - 210), (cx + 190, cy - 230), (cx + 250, cy - 230))
    p.C((cx + 340, cy - 230), (cx + 400 - b.W * 0.4 / b.sx, cy - 150), (cx + 400 - b.W * 0.4 / b.sx, cy - 30))
    b.stroke(p, b.W * 0.8)
    return b.glyph("at", 0x40, cx + 450)


def g_ampersand(P):
    b = B(P)
    yt = CAP + OV - b.W / 2
    yb = -OV + b.W / 2
    # upper loop
    p = b.path((575, 0)).L((205, 420)).C((150, 480), (130, 525), (130, 570)).C((130, 650), (200, yt), (280, yt))
    p.C((360, yt), (420, 650), (420, 580)).C((420, 500), (350, 460), (260, 410))
    p.C((130, 340), (60, 280), (60, 190)).C((60, 80), (150, yb), (265, yb)).C((390, yb), (480, 90), (520, 290))
    b.stroke(p)
    return fit_advance(b, 19, 34, "ampersand", 0x26)


def g_dollar(P):
    b = B(P)
    b.stroke(s_path(b, 60, 490, 30, CAP - 30, ov=0))
    b.stem(275, -90, CAP + 90)
    return b.glyph("dollar", 0x24, 550)


def g_euro(P):
    b = B(P)
    rxo = 300
    cx = 60 + rxo + 60
    b.sector(cx, CAP / 2, rxo, CAP / 2 + OV, 40, 320)
    b.hbar(40, 420, 420, b.H * 0.85)
    b.hbar(40, 400, 270, b.H * 0.85)
    return b.glyph("Euro", 0x20AC, cx + rxo * 0.8 + 40)


def g_asciitilde(P, name="asciitilde", uni=0x7E, y=300):
    b = B(P)
    p = b.path((70, y - 30)).C((110, y + 60), (170, y + 60), (250, y)).C((330, y - 60), (390, y - 60), (430, y + 30))
    b.stroke(p, b.W * 0.85)
    return b.glyph(name, uni, 500)


def g_grave(P):
    b = B(P)
    b.diag((260, CAP - 160), (140, CAP), b.W * 0.85)
    return b.glyph("grave", 0x60, 400)


def g_brace(P, name="braceleft", uni=0x7B, flip=False):
    b = B(P)
    w = b.W * 0.9
    p = b.path((300, CAP + 30)).C((220, CAP + 30), (190, CAP), (190, CAP - 80)).L((190, 380))
    p.C((190, 310), (160, 275), (90, 275))
    b.stroke(p, w)
    p = b.path((90, 275)).C((160, 275), (190, 240), (190, 170)).L((190, -40))
    p.C((190, -120), (220, -150), (300, -150))
    b.stroke(p, w)
    g = b.glyph(name, uni, 360)
    if flip:
        g.contours = mirror_x(g.contours, g.adv / 2)
    return g


def g_braceright(P):
    return g_brace(P, "braceright", 0x7D, True)


def g_asciicircum(P):
    b = B(P)
    apex = CAP - 20 - max(0, b.W - 82) * 0.7
    p = b.path((90, 380)).L((250, apex)).L((410, 380))
    b.stroke(p, b.W * 0.85)
    return b.glyph("asciicircum", 0x5E, 500)


def g_quotedblleft(P):
    return _curly_quote(P, "quotedblleft", 0x201C, double=True, left=True)


def g_quotedblright(P):
    return _curly_quote(P, "quotedblright", 0x201D, double=True)


def g_quotesinglbase(P):
    g = g_comma(P, "quotesinglbase", 0x201A)
    return g


def g_quotedblbase(P):
    g1 = g_comma(P, "quotedblbase", 0x201E)
    g2 = g_comma(P)
    sh = g1.adv - 40
    g1.contours += shift(g2.contours, sh)
    g1.adv += sh
    return g1


def g_cent(P):
    g = g_c(P)
    b = B(P)
    b.c = g.contours
    b.hbar(80, 450, 270)
    b.stem(275, -80, CAP + 80)
    g.name, g.uni, g.contours = "cent", [0x00A2], b.c
    return g


def g_sterling(P):
    b = B(P)
    W = b.W / b.sx
    # stem up to where the arm leaves it
    b.stem(140, 0, 500)
    # open top arm: rises off the stem, turns over at the cap and stops in an
    # open terminal pointing down-right
    p = b.path((140, 500)).C((140, 640), (215, CAP - W / 2), (330, CAP - W / 2))
    p.C((412, CAP - W / 2), (432, 645), (432, 612))
    b.stroke(p)
    # one crossbar, crossing the stem on both sides
    b.hbar(60, 470, 410)
    # foot along the baseline
    b.hbar(110, 440, 40)
    return centre(b, 560, "sterling", 0x00A3)


def g_yen(P):
    b = B(P)
    b.diag((70, CAP), (300, 300))
    b.diag((530, CAP), (300, 300))
    b.stem(300, 0, 330)
    b.hbar(110, 490, 420)
    b.hbar(140, 460, 260)
    return fit_advance(b, 23, 23, "yen", 0x00A5)


def g_section(P):
    b = B(P)
    # A section sign is two bowls, not one thick s. The upper bowl opens on the
    # right, the lower one on the left, and their bands meet in the waist. Each
    # opening is the ring's radial cut, so the ends read as two distinct
    # terminals with a white notch beside each: a thickened s, whose ends run
    # out at the corners, has neither a notch nor a second bowl. The sign stands
    # from below the baseline to the cap height, because at x-height the two
    # counters close up and it reads as an s at text sizes. The mouths are 90°,
    # which keeps the terminals clear down to 14 px; at display sizes the two
    # bowls read as bowls rather than as the slits of a book face's section sign.
    W = b.W * 0.92 / b.sx      # a touch under the stem weight, to keep the counters open
    rox, roy = 195, 205
    xc = rox + 20
    b.sector(xc, CAP - roy, rox, roy, 45, 315, wx=W, wy=W)       # upper bowl, open right
    b.sector(xc, -60 + roy, rox, roy, 45 + 180, 315 + 180, wx=W, wy=W)  # lower bowl, open left
    return fit_advance(b, 20, 20, "section", 0x00A7)


def g_copyright(P):
    b = B(P)
    b.ring(300, 350, 270, 270, wx=b.W * 0.8, wy=b.H * 0.8)
    b.c += _centered_scaled(g_C(P).contours, 300, 350, 340, 340)
    return b.glyph("copyright", 0x00A9, 600)


def g_registered(P):
    b = B(P)
    b.ring(300, 350, 270, 270, wx=b.W * 0.8, wy=b.H * 0.8)
    b.c += _centered_scaled(g_R(P).contours, 300, 350, 340, 340)
    return b.glyph("registered", 0x00AE, 600)


def g_paragraph(P):
    b = B(P)
    W = b.W / b.sx
    # two stems from below the baseline to the cap
    b.stem(160, -20, CAP + 10)
    b.stem(380, -20, CAP + 10)
    # one solid bowl: round on the outside, flat where it meets the first stem
    b.c += disc(b.x(119), 530, W * b.sx, 180)
    b.poly((119, 350), (201, 350), (201, 710), (119, 710))
    # cap bar joining the bowl to the second stem
    b.hbar(160, 421, CAP + 10 - b.H / 2)
    # the same 43 units of air in both weights: the advance follows the ink, so
    # the heavier stroke widens the box instead of eating the side bearings
    return fit_advance(b, 43, 43, "paragraph", 0x00B6)


def g_divide(P):
    g = g_minus(P)
    b = B(P)
    b.c = g.contours
    b.dot(280, 445, size=P["dot"])
    b.dot(280, 55, size=P["dot"])
    g.name, g.uni, g.contours = "divide", [0x00F7], b.c
    return g


def g_trademark(P):
    t, m = g_T(P), g_M(P)
    tb, mb = bbox(t.contours), bbox(m.contours)
    scale = 0.32
    tw = (tb[2] - tb[0]) * scale
    mw = (mb[2] - mb[0]) * scale
    mdx = 40 + tw + 70
    contours = _scaled_contours(t.contours, scale, scale, 40, 180)
    contours += _scaled_contours(m.contours, scale, scale, mdx, 180)
    adv = round(mdx + mw + 40)
    return Glyph("trademark", 0x2122, adv, contours)


def g_exclamdown(P):
    g = g_exclam(P)
    g.name, g.uni, g.contours = "exclamdown", [0x00A1], _flipped_y(g.contours)
    return g


def g_questiondown(P):
    g = g_question(P)
    g.name, g.uni, g.contours = "questiondown", [0x00BF], _flipped_y(g.contours)
    return g


def g_guilsingl(P, name, uni, flip=False):
    b = B(P)
    p = b.path((350, 430)).L((100, 260)).L((350, 90))
    b.stroke(p, b.W * 0.9)
    g = b.glyph(name, uni, 400)
    g.contours = centre_ink(g.contours, g.adv)
    if flip:
        g.contours = mirror_x(g.contours, g.adv / 2)
    return g


def g_guilsinglleft(P):
    return g_guilsingl(P, "guilsinglleft", 0x2039)


def g_guilsinglright(P):
    return g_guilsingl(P, "guilsinglright", 0x203A, True)
