"""Simt Latin: punctuation and symbols.

Every dot of punctuation is the full point, the nuqta set on a level foot with
its top cut at the bearing: the period is one, the comma is one with a falling
tail, the quotes are commas raised to the cap height, the divide and the
bullet have theirs at the math axis. A turned mark turns its stroke or its
tail and keeps its point upright. Operators share one advance so they tabulate.
"""
import math

from geom import Contour, _arc_segs, bbox, contour_from_segments, mirror_x, shift
from latin_base import B, CAP, OPS_ADV, OV, OVC, Glyph, centre, refit, rotated180, scaled
from latin_lower import bowl, g_a, g_o, s_path, vee
from latin_upper import g_C, g_M, g_R, g_T

MATH = 300            # centre of the operators
DASH = 280            # centre of the hyphen and the dashes
FOOT = -150           # the foot of brackets, parentheses and braces; they top at the ascender
TAIL = 150            # how far a comma's tail falls below its dot


def _wd(b):
    return b.W / b.sx


def small(P, fn, scale, weight=0.82):
    """`fn` drawn at `scale`, its strokes `weight` of the full nib: the
    letters inside the ordinals, the trademark and the registered sign."""
    Q = dict(P)
    Q["W"] = P["W"] * weight / scale
    Q["H"] = P["H"] * weight / scale
    return scaled(fn(Q).contours, scale, scale)


# ---------------------------------------------------------------- spaces

def g_space(P):
    return Glyph("space", 0x20, round(232 * P["sx"]))


def g_nbsp(P):
    return Glyph("uni00A0", 0xA0, round(232 * P["sx"]))


# ---------------------------------------------------------------- dots

def g_period(P, name="period", uni=0x2E):
    b = B(P)
    b.point(0, 0)
    return b.fit(name, uni, "S", "S")


def comma_at(b, x, y_base, turned=False):
    """A full point standing on y_base with a tail that falls to the left;
    turned, the tail rises to the right instead, and the point's top falls
    away from it: rising, it would stand up beside the tail as a spike."""
    d = b.P["dot"]
    h = b.point_h(d)
    b.point(x, y_base, lean=-1 if turned else 1)
    xr = b.x(x) + d / 2
    yc = y_base + h / 2
    # the tail: the dot's right edge carried down into a falling point
    tail = [Contour([
        (xr, yc, True),
        (xr - d * 0.6, yc - d * 0.15, True),
        (xr - d * 0.66, y_base - TAIL, True),
        (xr - d * 0.44, y_base - TAIL, True),
        (xr, y_base, True),
    ])]
    b.c += rotated180(tail, b.x(x), yc) if turned else tail


def g_comma(P, name="comma", uni=0x2C, y=0):
    b = B(P)
    comma_at(b, 0, y)
    return b.fit(name, uni, "S", "S")


def g_colon(P):
    b = B(P)
    b.point(0, 0)
    b.point(0, b.design.x_height - b.point_h(P["dot"]))
    return b.fit("colon", 0x3A, "S", "S")


def g_semicolon(P):
    b = B(P)
    comma_at(b, 0, 0)
    b.point(0, b.design.x_height - b.point_h(P["dot"]))
    return b.fit("semicolon", 0x3B, "S", "S")


def g_ellipsis(P):
    b = B(P)
    d = P["dot"]
    gap = d / b.sx + 110
    for i in range(3):
        b.point(i * gap, 0)
    return b.fit("ellipsis", 0x2026, "S", "S")


def g_periodcentered(P):
    b = B(P)
    b.point(0, b.design.x_height / 2 + 20 - b.point_h(P["dot"]) / 2)
    return b.fit("periodcentered", 0xB7, "S", "S")


def g_bullet(P):
    b = B(P)
    d = P["dot"] * 1.55
    b.point(0, MATH - b.point_h(d) / 2, d)
    return b.fit("bullet", 0x2022, "S", "S")


def g_exclam(P):
    b = B(P)
    p = b.path((0, CAP)).L((0, 230))
    b.stroke(p, b.W * 1.04, profile=[(0.0, 1.0), (1.0, 0.7)])
    b.point(0, 0)
    return b.fit("exclam", 0x21, "S", "S")


def g_question(P):
    b = B(P)
    W = _wd(b)
    yt = CAP + OVC - b.H / 2
    p = b.spline([(W / 2, CAP - 150, 78), (190, yt, 0), (360, CAP - 175, -90),
                  (230, 365, -150, 0.95), (200, 250, -90)], 1.04)
    b.stroke(p, start=("tilt", 10), end="butt")
    b.point(200, 0)
    return b.fit("question", 0x3F, "T", "O")


def _turned(g, x_height, name, uni):
    """¡ and ¿: turned, so the dot stands at the x-height and the stroke falls
    below the baseline. The dot, drawn last, takes its place there upright."""
    x0, _, x1, _ = bbox(g.contours)
    point = g.contours[-1:]
    g.contours = shift(rotated180(g.contours, (x0 + x1) / 2, CAP / 2), 0, -(CAP - x_height))
    there, here = bbox(g.contours[-1:]), bbox(point)
    g.contours[-1:] = shift(point, there[0] - here[0], there[1] - here[1])
    g.name, g.uni = name, [uni]
    return refit(g, g.adv - x1, x0)


def g_exclamdown(P):
    return _turned(g_exclam(P), P["design"].x_height, "exclamdown", 0xA1)


def g_questiondown(P):
    return _turned(g_question(P), P["design"].x_height, "questiondown", 0xBF)


# ---------------------------------------------------------------- quotes

def _quotes(P, name, uni, n=1, turned=False, base=False):
    b = B(P)
    gap = P["dot"] / b.sx + 60
    # a comma whose dot, or whose rising tail, tops out at the cap height
    foot = CAP - b.point_h(P["dot"]) - (TAIL if turned else 0)
    for i in range(n):
        comma_at(b, i * gap, foot, turned)
    if base:
        y0 = bbox(b.c)[1]
        b.c = shift(b.c, 0, -150 - y0)
    return b.fit(name, uni, "S", "S")


def g_quoteright(P):
    return _quotes(P, "quoteright", 0x2019)


def g_quoteleft(P):
    return _quotes(P, "quoteleft", 0x2018, turned=True)


def g_quotedblright(P):
    return _quotes(P, "quotedblright", 0x201D, 2)


def g_quotedblleft(P):
    return _quotes(P, "quotedblleft", 0x201C, 2, turned=True)


def g_quotesinglbase(P):
    return _quotes(P, "quotesinglbase", 0x201A, base=True)


def g_quotedblbase(P):
    return _quotes(P, "quotedblbase", 0x201E, 2, base=True)


def g_apostrophemod(P):
    g = _quotes(P, "apostrophemod", 0x02BC)
    return g


def _tick(b, x):
    """The straight quote: a wedge narrowing downward."""
    p = b.path((x, CAP)).L((x, CAP - 210))
    b.stroke(p, b.W * 0.92, profile=[(0.0, 1.0), (1.0, 0.55)])


def g_quotesingle(P):
    b = B(P)
    _tick(b, 0)
    return b.fit("quotesingle", 0x27, "S", "S")


def g_quotedbl(P):
    b = B(P)
    _tick(b, 0)
    _tick(b, _wd(b) + 70)
    return b.fit("quotedbl", 0x22, "S", "S")


# ---------------------------------------------------------------- guillemets

def _chevron(b, x, w=None, span=150, rise=150, flip=False):
    """One chevron pointing left (right when flipped), on the dash height."""
    tip, arm = (x, DASH), (x + span, DASH + rise)
    low = (x + span, DASH - rise)
    if flip:
        tip, arm, low = (x + span, DASH), (x, DASH + rise), (x, DASH - rise)
    p = b.path(arm).L(tip).L(low)
    b.stroke(p, w or b.W * 0.92, start=("cut", 0), end=("cut", 0))


def g_guilsinglleft(P, name="guilsinglleft", uni=0x2039, flip=False):
    b = B(P)
    _chevron(b, 0, flip=flip)
    return b.fit(name, uni, "V", "V")


def g_guilsinglright(P):
    return g_guilsinglleft(P, "guilsinglright", 0x203A, True)


def g_guil(P, name="guillemotleft", uni=0xAB, flip=False):
    b = B(P)
    # a bolder weight sets the pair further apart, so they stay two
    _chevron(b, 0, flip=flip)
    _chevron(b, 150 + 68 * b.heft, flip=flip)
    return b.fit(name, uni, "V", "V")


def g_guilright(P):
    return g_guil(P, "guillemotright", 0xBB, True)


# ---------------------------------------------------------------- dashes

def g_hyphen(P, name="hyphen", uni=0x2D, w=270, sides=46):
    b = B(P)
    b.bar(0, w, DASH - b.H / 2)
    return b.fit(name, uni, sides, sides)


def g_endash(P):
    return g_hyphen(P, "endash", 0x2013, 500, 0)


def g_emdash(P):
    return g_hyphen(P, "emdash", 0x2014, 1000, 0)


def g_underscore(P):
    b = B(P)
    b.bar(0, 500, -120 - b.H)
    return b.fit("underscore", 0x5F, 0, 0)


# ---------------------------------------------------------------- brackets

def g_paren(P, name="parenleft", uni=0x28, flip=False):
    b = B(P)
    top = b.design.ascender
    mid = (top + FOOT) / 2
    p = b.spline([(130, top, -116), (0, mid, -90), (130, FOOT, -64)], 1.0)
    b.stroke(p, start=("cut", 0), end=("cut", 0),
             profile=[(0.0, 0.78), (0.5, 1.0), (1.0, 0.78)])
    if flip:
        b.c = mirror_x(b.c, 0)
    return b.fit(name, uni, 58 if not flip else 30, 30 if not flip else 58)


def g_parenright(P):
    return g_paren(P, "parenright", 0x29, True)


def g_bracket(P, name="bracketleft", uni=0x5B, flip=False):
    b = B(P)
    W, H = _wd(b), b.H
    top = b.design.ascender
    b.stem(W / 2, FOOT, top)
    b.bar(0, 200, top - H)
    b.bar(0, 200, FOOT)
    if flip:
        b.c = mirror_x(b.c, 0)
    return b.fit(name, uni, 64 if not flip else 30, 30 if not flip else 64)


def g_bracketright(P):
    return g_bracket(P, "bracketright", 0x5D, True)


def g_brace(P, name="braceleft", uni=0x7B, flip=False, r=70):
    """r: the radius of its corners, before the weight's width."""
    b = B(P)
    H = b.H
    mid = (b.design.ascender + FOOT) / 2
    xr, xm, xl = 230, 120, 0
    top, bot = b.design.ascender - H / 2, FOOT + H / 2
    for sgn, end in ((1, top), (-1, bot)):
        p = b.path((xr, end)).L((xm + r, end))
        p.C((xm + r * 0.45, end), (xm, end - sgn * r * 0.55), (xm, end - sgn * r))
        p.L((xm, mid + sgn * r))
        p.C((xm, mid + sgn * r * 0.45), (xm - r * 0.55, mid), (xm - r, mid))
        p.L((xl, mid))
        b.stroke(p, b.W * 0.94)
    if flip:
        b.c = mirror_x(b.c, 0)
    return b.fit(name, uni, 50 if not flip else 30, 30 if not flip else 50)


def g_braceright(P):
    return g_brace(P, "braceright", 0x7D, True)


def g_slash(P, name="slash", uni=0x2F, back=False):
    b = B(P)
    top = b.design.ascender - 20
    p0, p1 = (0, FOOT + 20), (330, top)
    if back:
        p0, p1 = (330, FOOT + 20), (0, top)
    b.diag(p0, p1, b.W * 0.92)
    return b.fit(name, uni, 10, 10)


def g_backslash(P):
    return g_slash(P, "backslash", 0x5C, True)


def g_bar(P):
    b = B(P)
    b.stem(0, -200, b.design.ascender, w=b.W * 0.9)
    return b.fit("bar", 0x7C, "S", "S")


# ---------------------------------------------------------------- operators

def _ops(b, name, uni):
    return centre(b, OPS_ADV * b.sx, name, uni)


def _hbar(b, y, x0=70, x1=510):
    b.bar(x0, x1, y - b.H / 2)


def g_plus(P):
    b = B(P)
    _hbar(b, MATH)
    b.stem(290, MATH - 220, MATH + 220)
    return _ops(b, "plus", 0x2B)


def g_minus(P):
    b = B(P)
    _hbar(b, MATH)
    return _ops(b, "minus", 0x2212)


def g_equal(P):
    b = B(P)
    _hbar(b, MATH + 92)
    _hbar(b, MATH - 92)
    return _ops(b, "equal", 0x3D)


def g_multiply(P):
    b = B(P)
    r = 160
    w = b.W * 0.9
    b.diag((290 - r, MATH - r), (290 + r, MATH + r), w, ends=(45 - 90, 45 - 90))
    b.diag((290 - r, MATH + r), (290 + r, MATH - r), w, ends=(-45 + 90, -45 + 90))
    return _ops(b, "multiply", 0xD7)


def g_divide(P):
    b = B(P)
    d = P["dot"]
    _hbar(b, MATH)
    gap = b.H / 2 + 50
    b.point(290, MATH + gap)
    b.point(290, MATH - gap - b.point_h(d))
    return _ops(b, "divide", 0xF7)


def g_less(P, name="less", uni=0x3C, flip=False):
    b = B(P)
    x0, x1, h = 90, 490, 210
    pts = [(x1, MATH + h), (x0, MATH), (x1, MATH - h)]
    if flip:
        pts = [(x0, MATH + h), (x1, MATH), (x0, MATH - h)]
    p = b.path(pts[0]).L(pts[1]).L(pts[2])
    b.stroke(p, b.W * 0.94, start=("cut", 90), end=("cut", 90))
    return _ops(b, name, uni)


def g_greater(P):
    return g_less(P, "greater", 0x3E, True)


def g_asciitilde(P):
    b = B(P)
    a = 52
    p = b.spline([(70, MATH - a * 0.55, 52), (200, MATH + a, 0), (380, MATH - a, 0),
                  (510, MATH + a * 0.55, 52)], 1.0)
    b.stroke(p, b.W * 0.94, start=("cut", 90), end=("cut", 90))
    return _ops(b, "asciitilde", 0x7E)


def g_asciicircum(P):
    b = B(P)
    p = b.path((110, CAP - 290)).L((290, CAP)).L((470, CAP - 290))
    b.stroke(p, b.W * 0.92, start=("cut", 0), end=("cut", 0))
    return _ops(b, "asciicircum", 0x5E)


def g_grave(P):
    b = B(P)
    b.diag((120, CAP - 30), (0, CAP + 40 - 30 + 120), b.W * 0.92)
    return b.fit("grave", 0x60, "V", "V")


# ---------------------------------------------------------------- signs

def g_asterisk(P):
    b = B(P)
    cy = CAP - 150
    r = 140 + 20 * b.heft
    w = b.light(0.86, 0.45)
    for k in range(5):
        a = math.radians(90 + k * 72)
        p = b.path((0, cy)).L((r * math.cos(a) / b.sx, cy + r * math.sin(a)))
        b.stroke(p, w, end="butt", profile=[(0.0, 0.7), (1.0, 1.0)])
    return b.fit("asterisk", 0x2A, "V", "V")


def g_numbersign(P):
    b = B(P)
    H = b.H
    w = b.W * 0.92
    y0, y1 = 0, CAP - 40
    lean = 70
    for x in (150, 360):
        b.diag((x - lean / 2, y0), (x + lean / 2, y1), w)
    b.bar(20, 520, 455 - H / 2)
    b.bar(0, 500, 220 - H / 2)
    return b.fit("numbersign", 0x23, "V", "V")


def g_percent(P):
    b = B(P)
    w = b.light(0.9)
    rx = 130 + 16 * b.heft
    b.oval(130, CAP - 160, rx, 160 + OV, w=w)
    b.oval(510, 160 - OV, rx, 160 + OV, w=w)
    b.diag((40, 0), (600, CAP), w)
    return b.fit("percent", 0x25, "O", "O")


def g_degree(P):
    b = B(P)
    b.oval(0, CAP - 130, 115 + 10 * b.heft, 130, w=b.light(0.82, 0.45))
    return b.fit("degree", 0xB0, "O", "O")


def g_at(P):
    b = B(P)
    W = _wd(b)
    w = b.W * 0.85
    cx, cy = 300, 250
    xs = cx + 100 - w / b.sx / 2
    yt = CAP - 20
    # the inner a is q's bowl: its top runs flat into the stem's top
    bowl(b, xs, "L", top=cy + 145 - OV, bottom=cy - 145 + OV, width=xs - 120,
         join_bot=cy - 145 + 80, flush_top=True, w=w)
    p = b.path((xs, cy + 145)).L((xs, cy - 70))
    tail = b.spline([(xs, cy - 70, -90), (xs + 90, cy - 150, 0), (cx + 340, cy + 60, 90),
                     (cx, yt, 180), (cx - 330, 200, -90), (cx, -150, 0),
                     (cx + 250, -110, 22)], 1.0)
    p.segs += tail.segs
    p.cur = tail.cur
    b.stroke(p, w, end=("tilt", -12))
    return b.fit("at", 0x40, "O", "O")


def g_ampersand(P):
    b = B(P)
    W, H = _wd(b), b.H
    yt = CAP + OVC - H / 2
    yb = -OVC + H / 2
    p = b.spline([(500, 0, 132), (175, 440, 120, 0.95), (180, 600, 62), (250, yt, 0),
                  (340, 600, -78), (290, 470, -130), (85, 225, -100, 0.95),
                  (225, yb, 0), (415, 140, 58), (465, 330, 82)], 1.04)
    b.stroke(p, start=("cut", 0), end=("tilt", 0))
    return b.fit("ampersand", 0x26, "O", "V")


def g_dollar(P):
    b = B(P)
    b.stroke(s_path(b, 0, 470, CAP - 40, 40, OV), start=("tilt", 12), end=("tilt", -12))
    b.stem(235, -60, CAP + 20, w=b.W * 0.82)
    return b.fit("dollar", 0x24, "O", "O")


def g_cent(P):
    b = B(P)
    rx = 228
    x = b.design.x_height
    b.oval_arc(rx, x / 2 + 60, rx, x / 2 + OV, 46, 316, start=("tilt", 14), end=("tilt", -14))
    b.stem(rx + 10, -40, x + 160, w=b.W * 0.82)
    return b.fit("cent", 0xA2, "O", "T")


def g_euro(P):
    b = B(P)
    rx = 300
    b.oval_arc(rx + 60, CAP / 2, rx, CAP / 2 + OVC, 44, 316, start=("tilt", 14),
               end=("tilt", -14), k=0.6)
    b.bar(0, 380, 400, b.H * 0.92)
    b.bar(0, 350, 245, b.H * 0.92)
    return b.fit("Euro", 0x20AC, "V", "T")


def g_sterling(P):
    b = B(P)
    W, H = _wd(b), b.H
    xs = 170
    yt = CAP + OVC - H / 2
    p = b.spline([(430, CAP - 130, 70), (300, yt, 180), (xs, CAP - 170, -90)], 1.05)
    p.L((xs, 150))
    tail = b.spline([(xs, 150, -90), (60, 0 + H / 2, -150)], 1.0)
    p.segs += tail.segs
    p.cur = tail.cur
    b.stroke(p, start=("tilt", 10), end="butt")
    b.bar(20, 470, 0)
    b.bar(30, 360, 340 - H / 2)
    return b.fit("sterling", 0xA3, "V", "T")


def g_yen(P):
    b = B(P)
    w = b.W * 0.94
    xm = 290
    ym = 330
    vee(b, 0, 580, xm, CAP, ym, w, flat=w)
    b.stem(xm, 0, ym + 4)
    h = b.light(1.0, 0.4) * b.ratio      # a bolder weight keeps the bars apart
    b.bar(110, 470, 290 - b.H, h)
    b.bar(110, 470, 150 - b.H, h)
    return b.fit("yen", 0xA5, "V", "V")


def g_rupee(P):
    """Two bars from the left, the upper the top of a bowl that turns back into
    the lower one's level, and a leg from there to the foot."""
    b = B(P)
    w = b.W * 0.94
    h = b.light(0.94, 0.5) * b.ratio     # a bolder weight keeps the bars apart
    yt, ym = CAP - h / 2, CAP * 0.42
    b.bar(0, 450, CAP - h, h)
    b.bar(0, 450, CAP * 0.71 - h / 2, h)
    xb = 330 + b.heft * 6
    p = b.spline([(120, yt, 0), (xb, (yt + ym) / 2, -90), (120, ym, 180)], 1.0)
    p.L((20, ym))
    # the bowl leaves the bar at the bar's own thickness
    b.stroke(p, w, profile=[(0.0, h / (w * b.ratio)), (0.3, 1.0), (1.0, 1.0)])
    b.diag((120, ym), (400, 0), w)
    return b.fit("uni20B9", 0x20B9, "T", "T")


def g_section(P):
    """Two s strokes, the upper's foot looping through the lower's head."""
    b = B(P)
    w = b.W * 0.92
    h = 540
    for top in (CAP, CAP - h + 230):
        t = B(P)
        t.stroke(s_path(t, 0, 420, top, top - h, OV), w, start=("tilt", 12), end=("tilt", -12))
        b.c += t.c
    return b.fit("section", 0xA7, "O", "O")


def _circled(P, name, uni, inner, scale):
    b = B(P)
    w = b.W * 0.82
    r = 350
    b.oval(r, CAP / 2, r, r, w=w)
    ink = small(P, inner, scale, 0.82)
    x0, y0, x1, y1 = bbox(ink)
    b.c += shift(ink, b.x(r) - (x0 + x1) / 2, CAP / 2 - (y0 + y1) / 2)
    return b.fit(name, uni, "O", "O")


def g_copyright(P):
    return _circled(P, "copyright", 0xA9, g_C, 0.5)


def g_registered(P):
    return _circled(P, "registered", 0xAE, g_R, 0.5)


def g_trademark(P):
    b = B(P)
    s = 0.42
    t = small(P, g_T, s, 0.8)
    m = small(P, g_M, s, 0.8)
    tb, mb = bbox(t), bbox(m)
    y = CAP - tb[3]
    b.c += shift(t, -tb[0], y)
    b.c += shift(m, tb[2] - tb[0] + 40 - mb[0], y)
    return b.fit("trademark", 0x2122, "T", "S")


def g_paragraph(P):
    b = B(P)
    W, H = _wd(b), b.H
    w = b.W * 0.9
    x1 = 250
    x2 = x1 + w / b.sx + 46       # the counter between the stems stays open in Bold
    b.stem(x1, FOOT + 40, CAP, w=w)
    b.stem(x2, FOOT + 40, CAP, w=w)
    b.bar(x1, x2 + w / b.sx / 2, CAP - H)
    # the filled bowl hangs from the top, its flat side on the first stem's
    # left edge, so the two meet in one straight line
    xs = b.x(x1) - w / 2
    cy, ry = CAP - 165, 165
    rx = b.x(175) - w / 2
    segs = [("L", (xs, cy - ry), (xs, cy + ry))]
    segs += _arc_segs(xs, cy, rx, ry, 90, 270)
    b.c.append(contour_from_segments(segs))
    return b.fit("paragraph", 0xB6, "O", "S")


def _ordinal(P, name, uni, fn):
    b = B(P)
    ink = small(P, fn, 0.64, 0.76)
    x0, y0, x1, y1 = bbox(ink)
    base = 330
    b.c += shift(ink, -x0, base - y0 + 4)
    b.c += [Contour([(0, base - 70 - b.H * 0.8, True), (x1 - x0, base - 70 - b.H * 0.8, True),
                     (x1 - x0, base - 70, True), (0, base - 70, True)])]
    return b.fit(name, uni, "O", "O")


def g_ordfeminine(P):
    return _ordinal(P, "ordfeminine", 0xAA, g_a)


def g_ordmasculine(P):
    return _ordinal(P, "ordmasculine", 0xBA, g_o)


SIGNS = [g_space, g_nbsp, g_period, g_comma, g_colon, g_semicolon, g_ellipsis,
         g_periodcentered, g_bullet, g_exclam, g_question, g_exclamdown, g_questiondown,
         g_quoteright, g_quoteleft, g_quotedblright, g_quotedblleft, g_quotesinglbase,
         g_quotedblbase, g_apostrophemod, g_quotesingle, g_quotedbl,
         g_guilsinglleft, g_guilsinglright, g_guil, g_guilright,
         g_hyphen, g_endash, g_emdash, g_underscore,
         g_paren, g_parenright, g_bracket, g_bracketright, g_brace, g_braceright,
         g_slash, g_backslash, g_bar,
         g_plus, g_minus, g_equal, g_multiply, g_divide, g_less, g_greater,
         g_asciitilde, g_asciicircum, g_grave,
         g_asterisk, g_numbersign, g_percent, g_degree, g_at, g_ampersand,
         g_dollar, g_cent, g_euro, g_sterling, g_yen, g_rupee, g_section,
         g_copyright, g_registered, g_trademark, g_paragraph,
         g_ordfeminine, g_ordmasculine]
