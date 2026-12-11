"""Simt Sextant: the Latin frame.

Metrics, the core codepoints, the glyph builder and its fitting helpers.
"""
import math
from geom import Contour, Path, bbox, diag, disc, poly, ring, shift, stroke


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
