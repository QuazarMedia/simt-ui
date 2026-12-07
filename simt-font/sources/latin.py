"""Simt Sextant: Latin glyphs."""
import math
from geom import (Path, stroke, ring, poly, rect, diag, disc, Contour, shift,
                  mirror_x, bbox, diag_quad, band_on_stem, band_hidden, inside_quad,
                  ink_left_at, TUCK)

X, CAP, ASC, DESC, OV = 500, 700, 730, -210, 12
# One advance for the operator block (+ - = x / < >), so comparisons and
# arithmetic tabulate together. Bold's 599 is this times its scale.
OPS_ADV = 560

LATIN_CORE_CODEPOINTS = frozenset(range(0x20, 0x7F)) | frozenset((
    0x00A2, 0x00A3, 0x00A5, 0x00A7, 0x00A9, 0x00AE, 0x00B0, 0x00B6, 0x00D7, 0x00F7,
    0x20AC, 0x2122, 0x2212, 0x00A0, 0x00A1, 0x00AB, 0x00B7, 0x00BB, 0x00BF, 0x2013,
    0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E, 0x2022, 0x2026, 0x2039,
    0x203A, 0x00A8, 0x00AF, 0x00B4, 0x00B8, 0x02C6, 0x02C7, 0x02D8, 0x02D9, 0x02DA,
    0x02DB, 0x02DC, 0x02DD, 0x0300, 0x0301, 0x0302, 0x0303, 0x0304, 0x0306, 0x0307,
    0x0308, 0x030A, 0x030B, 0x030C, 0x0326, 0x0327, 0x0328, 0x00AA, 0x00BA, 0x00C0,
    0x00C1, 0x00C2, 0x00C3, 0x00C4, 0x00C5, 0x00C6, 0x00C7, 0x00C8, 0x00C9, 0x00CA,
    0x00CB, 0x00CC, 0x00CD, 0x00CE, 0x00CF, 0x00D0, 0x00D1, 0x00D2, 0x00D3, 0x00D4,
    0x00D5, 0x00D6, 0x00D8, 0x00D9, 0x00DA, 0x00DB, 0x00DC, 0x00DD, 0x00DE, 0x00DF,
    0x00E0, 0x00E1, 0x00E2, 0x00E3, 0x00E4, 0x00E5, 0x00E6, 0x00E7, 0x00E8, 0x00E9,
    0x00EA, 0x00EB, 0x00EC, 0x00ED, 0x00EE, 0x00EF, 0x00F0, 0x00F1, 0x00F2, 0x00F3,
    0x00F4, 0x00F5, 0x00F6, 0x00F8, 0x00F9, 0x00FA, 0x00FB, 0x00FC, 0x00FD, 0x00FE,
    0x00FF, 0x0100, 0x0101, 0x0102, 0x0103, 0x0104, 0x0105, 0x0106, 0x0107, 0x010A,
    0x010B, 0x010C, 0x010D, 0x010E, 0x010F, 0x0110, 0x0111, 0x0112, 0x0113, 0x0116,
    0x0117, 0x0118, 0x0119, 0x011A, 0x011B, 0x011E, 0x011F, 0x0120, 0x0121, 0x0122,
    0x0123, 0x0126, 0x0127, 0x012A, 0x012B, 0x012E, 0x012F, 0x0130, 0x0131, 0x0136,
    0x0137, 0x0139, 0x013A, 0x013B, 0x013C, 0x013D, 0x013E, 0x0141, 0x0142, 0x0143,
    0x0144, 0x0145, 0x0146, 0x0147, 0x0148, 0x0150, 0x0151, 0x0152, 0x0153, 0x0154,
    0x0155, 0x0158, 0x0159, 0x015A, 0x015B, 0x015E, 0x015F, 0x0160, 0x0161, 0x0164,
    0x0165, 0x016A, 0x016B, 0x016E, 0x016F, 0x0170, 0x0171, 0x0172, 0x0173, 0x0174,
    0x0175, 0x0176, 0x0177, 0x0178, 0x0179, 0x017A, 0x017B, 0x017C, 0x017D, 0x017E,
    0x0218, 0x0219, 0x021A, 0x021B, 0x0237, 0x1E80, 0x1E81, 0x1E82, 0x1E83, 0x1E84,
    0x1E85, 0x1E9E, 0x1EF2, 0x1EF3,
))


class Glyph:
    def __init__(self, name, uni=None, adv=0, contours=None, components=None,
                 kind="base", anchors=None, overlap=False):
        self.name = name
        self.uni = uni if isinstance(uni, (list, tuple)) else ([uni] if uni else [])
        self.adv = adv
        self.contours = contours or []
        # A contour that doubles back on itself must be hinted as overlapping.
        self.overlap = overlap
        self.components = components or []  # (name, dx, dy)
        self.kind = kind
        self.anchors = anchors or {}


class B:
    """Glyph builder in design space; scales horizontal positions by sx."""

    def __init__(self, P):
        self.P = P
        self.sx = P["sx"]
        self.W = P["W"]
        self.H = P["H"]
        self.g = P["g"]
        self.k = P["k"]
        self.c = []

    # --- coordinate helpers
    def x(self, v):
        return v * self.sx

    def pt(self, p):
        return (p[0] * self.sx, p[1])

    def path(self, start):
        sx = self.sx

        class SP(Path):
            def L(s, p):
                return Path.L(s, (p[0] * sx, p[1]))

            def C(s, c1, c2, p):
                return Path.C(s, (c1[0] * sx, c1[1]), (c2[0] * sx, c2[1]), (p[0] * sx, p[1]))
        return SP((start[0] * sx, start[1]))

    # --- primitives
    def stroke(self, path, w=None, **kw):
        self.c += stroke(path, w or self.W, **kw)

    def stem(self, xc, y0, y1, wedge=None, w=None):
        """Vertical stem centred on xc. wedge 'R': top rises to the right
        (Latin reading direction); 'L': rises to the left (Arabic)."""
        w = w or self.W
        xc = self.x(xc)
        a, b = xc - w / 2, xc + w / 2
        k = self.k * (w / self.W)
        if wedge == "R":
            self.c += poly((a, y0), (b, y0), (b, y1), (a, y1 - k))
        elif wedge == "L":
            self.c += poly((a, y0), (b, y0), (b, y1 - k), (a, y1))
        else:
            self.c += poly((a, y0), (b, y0), (b, y1), (a, y1))

    def hbar(self, x0, x1, yc, h=None, slit_left=False, slit_right=False):
        h = h or self.H
        x0, x1 = self.x(x0), self.x(x1)
        s = h * 0.55
        y0, y1 = yc - h / 2, yc + h / 2
        p0 = (x0, y0)
        p3 = (x0 + (s if slit_left else 0), y1)
        p1 = (x1, y0)
        p2 = (x1 - (s if slit_right else 0), y1)
        self.c += poly(p0, p1, p2, p3)

    def ring(self, cx, cy, rxo, ryo, wx=None, wy=None):
        wx, wy = wx or self.W, wy or self.H
        rxo_s = rxo * self.sx
        self.c += ring(self.x(cx), cy, rxo_s, ryo, rxo_s - wx, ryo - wy)

    def sector(self, cx, cy, rxo, ryo, a0, a1, wx=None, wy=None, n=None):
        """Part of an elliptical ring from angle a0 to a1 (degrees, CCW)."""
        wx, wy = wx or self.W, wy or self.H
        cx = self.x(cx)
        rxo = rxo * self.sx
        rxi, ryi = rxo - wx, ryo - wy
        if a1 < a0:
            a1 += 360
        n = n or max(8, int((a1 - a0) / 5))
        outer, inner = [], []
        for i in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * i / n)
            on = i in (0, n)
            outer.append((cx + rxo * math.cos(a), cy + ryo * math.sin(a), on))
            inner.append((cx + rxi * math.cos(a), cy + ryi * math.sin(a), on))
        self.c.append(Contour(outer + inner[::-1]))

    def diag(self, p0, p1, w=None):
        self.c += diag(self.pt(p0), self.pt(p1), w or self.W)

    def poly(self, *pts):
        self.c += poly(*[self.pt(p) for p in pts])

    def dot(self, xc, y0, side="R", size=None):
        """Parallelogram dot: the signature Sextant dot."""
        d = size or self.P["dot"]
        s = d * 0.62
        xc = self.x(xc)
        a, b = xc - d / 2, xc + d / 2
        if side == "R":
            self.c += poly((a, y0), (b, y0 + s), (b, y0 + s + d), (a, y0 + d))
        else:
            self.c += poly((a, y0 + s), (b, y0), (b, y0 + d), (a, y0 + s + d))

    def disc(self, cx, cy, r):
        self.c += disc(self.x(cx), cy, r)

    def glyph(self, name, uni, adv, **kw):
        return Glyph(name, uni, round(adv * self.sx), self.c, **kw)


def fit_advance(b, lsb, rsb, name, uni):
    """Put the ink at `lsb` and set the advance so the right bearing is `rsb`.

    Advances used to be taken from the path spine, which lost half a stroke on
    each side: the drawing was right but the box was narrow. Deriving the box
    from the drawn ink keeps both weights honest, because Bold thickens the
    stroke without moving the design coordinates.
    """
    x0, _, x1, _ = bbox(b.c)
    b.c = shift(b.c, lsb - x0)
    return b.glyph(name, uni, (lsb + (x1 - x0) + rsb) / b.sx)


def centre_ink(contours, advance):
    """Shift drawn ink so its box is centred in `advance`, which does not change.

    The box keeps its width and the ink moves inside it, which is what a symbol
    drawn off its own margins needs; `centre()` and the angle brackets both use
    this so the rule has one owner.
    """
    x0, _, x1, _ = bbox(contours)
    return shift(contours, (advance - (x1 - x0)) / 2 - x0)


def centre(b, advance, name, uni):
    """Centre the drawn ink in a fixed advance."""
    b.c = centre_ink(b.c, advance)
    return b.glyph(name, uni, advance / b.sx)


def rescue_bleed(b, advance, margin=0):
    """Pull ink that has escaped its advance back inside it.

    `advance` is in font units. Ink over the left edge is shifted in (the
    glyph moves, the box does not); ink over the right edge grows the advance.
    """
    x0, _, x1, _ = bbox(b.c)
    if x0 < margin:
        b.c = shift(b.c, margin - x0)
        x1 += margin - x0
    if x1 > advance - margin:
        advance = x1 + margin
    return advance


def _scaled_contours(contours, sx, sy, dx=0, dy=0):
    return [
        Contour([(x * sx + dx, y * sy + dy, on) for x, y, on in c.pts], c.hole)
        for c in contours
    ]


def _centered_scaled(contours, cx, cy, width, height):
    bb = bbox(contours)
    scale = min(width / (bb[2] - bb[0]), height / (bb[3] - bb[1]))
    dx = cx - (bb[0] + bb[2]) * scale / 2
    dy = cy - (bb[1] + bb[3]) * scale / 2
    return _scaled_contours(contours, scale, scale, dx, dy)


def _flipped_y(contours):
    bb = bbox(contours)
    axis = (bb[1] + bb[3]) / 2
    return [
        Contour([(x, 2 * axis - y, on) for x, y, on in c.pts], c.hole)
        for c in contours
    ]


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


# ---------------------------------------------------------------- accents
# Accents are drawn centred on x=0 with their base at y=0.

def acc(P, name, uni, fn):
    b = B(P)
    fn(b)
    g = Glyph(name, uni, 0, b.c, kind="accent")
    return g


# The marks are drawn to fit the narrowest base they sit on (i, 198 units in
# Regular): 176 wide, so the composer's 10 units of air each side leave the
# base's own advance, in precomposed forms and in attached (shaped) marks alike.
# The strokes keep their weight; only the span is narrowed.

def _acute(b):
    b.diag((-43, 0), (43, 150), b.W * 0.9)


def _grave(b):
    b.diag((43, 0), (-43, 150), b.W * 0.9)


def _circ(b):
    p = b.path((-56, 0)).L((0, 120)).L((56, 0))
    b.stroke(p, b.W * 0.85)


def _dier(b):
    d = 60
    for x in (-58, 58):
        b.poly((x - d / 2 / b.sx, 0), (x + d / 2 / b.sx, d * 0.62),
               (x + d / 2 / b.sx, d * 1.62), (x - d / 2 / b.sx, d))


def _ring(b):
    b.ring(0, 90, 95, 95, b.W * 0.75, b.W * 0.75)


def _tilde(b):
    p = b.path((-160, 20)).C((-120, 120), (-60, 120), (0, 70))
    p.C((60, 20), (120, 20), (160, 120))
    b.stroke(p, b.W * 0.8)


def _cedilla(b):
    p = b.path((0, 0)).L((0, -60)).C((60, -60), (110, -90), (110, -140))
    p.C((110, -200), (40, -220), (-70, -205))
    b.stroke(p, b.W * 0.7)


def _dot(b):
    d = b.P["dot"]
    b.poly((-d / 2 / b.sx, 0), (d / 2 / b.sx, d * 0.62),
           (d / 2 / b.sx, d * 1.62), (-d / 2 / b.sx, d))


def _macron(b):
    b.hbar(-88, 88, 90, b.W * 0.75)


def _macronbelow(b):
    b.hbar(-88, 88, -90, b.W * 0.75)


def _breve(b):
    p = b.path((-140, 0)).C((-100, 130), (-45, 150), (0, 150))
    p.C((45, 150), (100, 130), (140, 0))
    b.stroke(p, b.W * 0.8)


def _hungar(b):
    b.diag((-190, 0), (-60, 155), b.W * 0.85)
    b.diag((60, 0), (190, 155), b.W * 0.85)


def _caron(b):
    b.poly((-88, 0), (0, 170), (88, 0), (0, 90))


def _comma(b):
    b.poly((-60, 20), (50, 20), (50, -100), (-30, -170))


def _ogonek(b):
    # swept tail, drawn 7 units left of centre so its right edge (the edge that
    # faces the next letter) stays inside the narrow bases' advance
    p = b.path((55, 140)).C((61, 20), (24, -100), (-69, -170))
    b.stroke(p, b.W * 0.8)


ACCENTS = {
    "acutecomb": (0x301, _acute), "gravecomb": (0x300, _grave),
    "circumflexcomb": (0x302, _circ), "tildecomb": (0x303, _tilde),
    "macroncomb": (0x304, _macron), "brevecomb": (0x306, _breve),
    "dotaccentcomb": (0x307, _dot), "dieresiscomb": (0x308, _dier),
    "ringcomb": (0x30A, _ring), "hungarumlautcomb": (0x30B, _hungar),
    "caroncomb": (0x30C, _caron), "commaaccentcomb": (0x326, _comma),
    "cedillacomb": (0x327, _cedilla), "ogonekcomb": (0x328, _ogonek),
    "macronbelowcomb": (0x331, _macronbelow),
}

COMBINING_ACCENTS = {
    "\u0300": "gravecomb", "\u0301": "acutecomb", "\u0302": "circumflexcomb",
    "\u0303": "tildecomb", "\u0304": "macroncomb", "\u0306": "brevecomb",
    "\u0307": "dotaccentcomb", "\u0308": "dieresiscomb", "\u030A": "ringcomb",
    "\u030B": "hungarumlautcomb", "\u030C": "caroncomb", "\u0326": "commaaccentcomb",
    "\u0327": "cedillacomb", "\u0328": "ogonekcomb",
}

SPACING_ACCENTS = (
    ("dieresis", 0x00A8, _dier), ("macron", 0x00AF, _macron),
    ("acute", 0x00B4, _acute), ("cedilla", 0x00B8, _cedilla),
    ("circumflex", 0x02C6, _circ), ("caron", 0x02C7, _caron),
    ("breve", 0x02D8, _breve), ("dotaccent", 0x02D9, _dot),
    ("ring", 0x02DA, _ring), ("ogonek", 0x02DB, _ogonek),
    ("tilde", 0x02DC, _tilde), ("hungarumlaut", 0x02DD, _hungar),
)


def spacing_accent(P, name, uni, fn):
    g = acc(P, name, uni, fn)
    bb = bbox(g.contours)
    g.contours = shift(
        g.contours,
        60 - bb[0],
        430 - (bb[1] + bb[3]) / 2,
    )
    g.adv = round(bb[2] - bb[0] + 120)
    g.kind = "base"
    return g


def accent_for(ch):
    d = _ud.normalize("NFD", ch)
    mark = next((c for c in d[1:] if c in COMBINING_ACCENTS), None)
    if mark is None:
        raise ValueError(f"no supported accent in {ch!r}")
    return COMBINING_ACCENTS[mark]


import unicodedata as _ud


_NAME_OVERRIDES = {
    0x00A0: "nbspace", 0x00A2: "cent", 0x00A3: "sterling", 0x00A5: "yen",
    0x00A7: "section", 0x00A9: "copyright", 0x00AE: "registered",
    0x00B6: "paragraph", 0x00F7: "divide", 0x20AC: "Euro", 0x2122: "trademark",
    0x00A1: "exclamdown", 0x00BF: "questiondown", 0x2039: "guilsinglleft",
    0x203A: "guilsinglright", 0x00AA: "ordfeminine", 0x00BA: "ordmasculine",
    0x00C6: "AE", 0x00D0: "Eth", 0x00D8: "Oslash", 0x00DE: "Thorn",
    0x00DF: "germandbls", 0x00E6: "ae", 0x00F0: "eth", 0x00F8: "oslash",
    0x00FE: "thorn", 0x0110: "Dcroat", 0x0111: "dcroat", 0x0126: "Hbar",
    0x0127: "hbar", 0x0131: "dotlessi", 0x0141: "Lslash", 0x0142: "lslash",
    0x0152: "OE", 0x0153: "oe", 0x0237: "jdotless", 0x1E9E: "Germandbls",
}

_MARK_SUFFIXES = {
    "\u0300": "grave", "\u0301": "acute", "\u0302": "circumflex",
    "\u0303": "tilde", "\u0304": "macron", "\u0306": "breve",
    "\u0307": "dotaccent", "\u0308": "dieresis", "\u030A": "ring",
    "\u030B": "hungarumlaut", "\u030C": "caron", "\u0326": "commaaccent",
    "\u0327": "cedilla", "\u0328": "ogonek",
}


def _name_for(ch):
    if ord(ch) in _NAME_OVERRIDES:
        return _NAME_OVERRIDES[ord(ch)]
    decomposed = _ud.normalize("NFD", ch)
    if len(decomposed) == 2 and decomposed[1] in _MARK_SUFFIXES:
        base = decomposed[0]
        unicode_name = _ud.name(base)
        if unicode_name.startswith("LATIN SMALL LETTER "):
            base_name = unicode_name.removeprefix("LATIN SMALL LETTER ").lower()
        else:
            base_name = unicode_name.removeprefix("LATIN CAPITAL LETTER ")
        if base_name == "dotless i":
            base_name = "i"
        return base_name + _MARK_SUFFIXES[decomposed[1]]
    return "uni%04X" % ord(ch)


LATIN_FUNCS = [
    g_a, g_b, g_c, g_d, g_e, g_f, g_g, g_h, g_i, g_j, g_k, g_l, g_m, g_n, g_o, g_p, g_q, g_r,
    g_s, g_t, g_u, g_v, g_w, g_x, g_y, g_z, g_dotless,
    g_A, g_B, g_C, g_D, g_E, g_F, g_G, g_H, g_I, g_J, g_K, g_L, g_M, g_N, g_O, g_P, g_Q, g_R,
    g_S, g_T, g_U, g_V, g_W, g_X, g_Y, g_Z,
    g_zero, g_one, g_two, g_three, g_four, g_five, g_six, g_seven, g_eight, g_nine,
    g_space, g_nbsp, g_period, g_comma, g_colon, g_semicolon, g_exclam, g_question,
    g_quotesingle, g_quotedbl, g_quoteleft, g_quoteright, g_quotedblleft, g_quotedblright,
    g_quotesinglbase, g_quotedblbase,
    g_hyphen, g_endash, g_emdash, g_paren, g_parenright, g_bracket, g_bracketright,
    g_slash, g_backslash, g_bar, g_underscore, g_plus, g_minus, g_equal, g_multiply,
    g_less, g_greater, g_guil, g_guilright, g_asterisk, g_bullet, g_periodcentered,
    g_ellipsis, g_numbersign, g_percent, g_degree, g_at, g_ampersand, g_dollar, g_euro,
    g_asciitilde, g_asciicircum, g_grave, g_brace, g_braceright,
    g_Eth, g_eth, g_Oslash, g_oslash, g_Thorn, g_thorn, g_Dcroat, g_dcroat,
    g_Hbar, g_hbar, g_Lslash, g_lslash, g_germandbls, g_Germandbls, g_jdotless,
    g_Eng, g_eng, g_apostrophemod,
    g_ordfeminine, g_ordmasculine, g_cent, g_sterling, g_yen, g_section,
    g_copyright, g_registered, g_paragraph, g_divide, g_trademark,
    g_exclamdown, g_questiondown, g_guilsinglleft, g_guilsinglright,
]


# Air the composer leaves between an accent's ink and the advance on each side.
# The marks are 176 wide, so 10 units of air still fit the i's 198-unit box.
AIR = 10


def _accent_placement(bg, ag, base_char, base, W):
    """Where the composer puts a mark, as (x, mark bbox).

    Over the stem for I L l r f, 46% across a, the ink's middle otherwise, and
    never closer to the left edge than AIR.
    """
    bx, ax = bbox(bg.contours), bbox(ag.contours)
    cx = (bx[0] + bx[2]) / 2
    if base_char == "a":
        cx = bx[0] + (bx[2] - bx[0]) * 0.46
    elif base in ("I", "L", "l", "r", "f"):
        cx = bx[0] + W / 2
    return max(cx, AIR - ax[0]), ax


def build_latin(P):
    glyphs = [f(P) for f in LATIN_FUNCS]
    for name, (u, fn) in ACCENTS.items():
        glyphs.append(acc(P, name, u, fn))
    for name, u, fn in SPACING_ACCENTS:
        glyphs.append(spacing_accent(P, name, u, fn))
    glyphs.append(Glyph(
        "caroncomb.alt", None, 0,
        next(g.contours for g in glyphs if g.name == "caroncomb"),
        kind="accent",
    ))
    by = {g.name: g for g in glyphs}
    # Wide copies, for the bases that can carry them. The drawn marks are narrow
    # so that i can hold them inside its own advance; A E O and the other wide
    # letters keep the fuller accent, because the composer only takes a wide copy
    # when the advance still comes out as the base's own.
    wide_shapes = {
        "acutecomb": lambda b: b.diag((-60, 0), (60, 150), b.W * 0.9),
        "gravecomb": lambda b: b.diag((60, 0), (-60, 150), b.W * 0.9),
        "circumflexcomb": lambda b: b.stroke(
            b.path((-150, 0)).L((0, 140)).L((150, 0)), b.W * 0.85),
        "dieresiscomb": lambda b: [
            b.poly((x - b.P["dot"] / 2 / b.sx, 0), (x + b.P["dot"] / 2 / b.sx, b.P["dot"] * 0.62),
                   (x + b.P["dot"] / 2 / b.sx, b.P["dot"] * 1.62), (x - b.P["dot"] / 2 / b.sx, b.P["dot"]))
            for x in (-105, 105)
        ],
        "macroncomb": lambda b: b.hbar(-150, 150, 90, b.W * 0.75),
        "caroncomb": lambda b: b.poly((-160, 0), (0, 170), (160, 0), (0, 90)),
        "ogonekcomb": lambda b: b.stroke(
            b.path((100, 140)).C((110, 20), (50, -100), (-100, -170)), b.W * 0.8),
    }
    for name, fn in wide_shapes.items():
        w = acc(P, name + ".wide", None, fn)
        glyphs.append(w)
        by[w.name] = w
    glyphs.append(Glyph(
        "caroncomb.alt.wide", None, 0,
        by["caroncomb.wide"].contours,
        kind="accent",
    ))
    by["caroncomb.alt.wide"] = glyphs[-1]
    comps = []
    bottom_accents = {"cedillacomb", "commaaccentcomb", "ogonekcomb"}
    for cp in sorted(LATIN_CORE_CODEPOINTS):
        ch = chr(cp)
        decomposed = _ud.normalize("NFD", ch)
        if len(decomposed) != 2 or decomposed[1] not in COMBINING_ACCENTS:
            continue
        base_char, mark = decomposed
        if base_char not in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz":
            continue
        base = "dotlessi" if base_char == "i" else base_char
        accent = COMBINING_ACCENTS[mark]
        component_accent = accent
        if accent == "caroncomb" and base_char in "DdLlTt":
            component_accent = "caroncomb.alt"
        bg, ag = by[base], by[component_accent]
        cx, ax = _accent_placement(bg, ag, base_char, base, P["W"])
        adv = max(bg.adv, round(cx + ax[2] + AIR))
        wide = by.get(component_accent + ".wide")
        if wide is not None:
            wcx, wax = _accent_placement(bg, wide, base_char, base, P["W"])
            if max(bg.adv, round(wcx + wax[2] + AIR)) <= bg.adv:
                component_accent, ag, ax, cx = component_accent + ".wide", wide, wax, wcx
        bx = bbox(bg.contours)
        if accent in bottom_accents:
            dy = 10 if accent == "commaaccentcomb" else 0
        else:
            dy = round(bx[3] + 35)
        adv = max(bg.adv, round(cx + ax[2] + AIR))
        comps.append(Glyph(
            _name_for(ch), cp, adv,
            components=[(base, 0, 0), (component_accent, round(cx), dy)],
        ))

    o, e, A, E, a_ = by["o"], by["e"], by["A"], by["E"], by["a"]
    W = P["W"]
    ob, eb, Ob, Eb, ab = (bbox(g.contours) for g in (o, e, by["O"], E, a_))
    dx = round(ob[2] - W - eb[0] + 6)
    comps.append(Glyph("oe", 0x153, dx + e.adv, components=[("o", 0, 0), ("e", dx, 0)]))
    dx = round(Ob[2] - W - Eb[0] + 4)
    comps.append(Glyph("OE", 0x152, dx + E.adv, components=[("O", 0, 0), ("E", dx, 0)]))
    Ab = bbox(by["A"].contours)
    dx = round(Ab[2] - W - Eb[0] + 4)
    comps.append(Glyph("AE", 0x00C6, dx + E.adv, components=[("A", 0, 0), ("E", dx, 0)]))
    dx = round(ab[2] - W - eb[0] + 6)
    comps.append(Glyph("ae", 0xE6, dx + e.adv, components=[("a", 0, 0), ("e", dx, 0)]))
    glyphs += comps
    covered = {u for g in glyphs for u in g.uni}
    missing = LATIN_CORE_CODEPOINTS - covered
    if missing:
        raise ValueError(
            "GF_Latin_Core is missing: "
            + ", ".join(f"U+{cp:04X}" for cp in sorted(missing))
        )
    return glyphs
