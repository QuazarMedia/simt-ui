"""Simt Sextant: the Arabic frame.

Optical scale, tooth heights and the joining glyph builder.
"""
import math
from geom import Path, diag, poly, ring, stroke
from latin_base import CAP, Glyph


ARS = 1.16     # Arabic optical scale: drawn small, scaled up to match Latin
CAPA = CAP / ARS   # alef / lam land on the Latin cap height after scaling
T = 430        # tooth height (reaches the Latin x-height after scaling)
TS = 330       # seen/sad tooth height
SB = 48        # side bearing on non-joining sides
JOIN_OVL = 6


class A:
    def __init__(self, P):
        self.P = P
        self.Wa = round(P["W"] * 0.97 / ARS)
        self.e = self.Wa - 68          # extra width in bolder weights
        self.cy = self.Wa / 2          # baseline connector centre line
        self.r = self.Wa * 0.78        # tooth foot radius
        self.k = P["k"] * 0.95 / ARS
        self.d = P["dot"] * 0.9 / ARS  # Arabic dot size
        self.c = []

    # ---------------- primitives
    def st(self, path, w=None, **kw):
        self.c += stroke(path, w or self.Wa, **kw)

    def conn(self, x0, x1):
        if x1 > x0:
            self.st(Path((x0, self.cy)).L((x1, self.cy)))

    def join_diag(self, x_right, x_left, y_left):
        dy = abs(y_left)
        sin = dy / math.hypot(x_left - x_right, dy)
        cap = self.Wa / 2 / max(sin, 0.2)
        self.c += diag((x_right - cap + JOIN_OVL, 0), (x_left, y_left), self.Wa)

    def wedge_stem(self, xc, y0, y1, w=None):
        w = w or self.Wa
        a, b = xc - w / 2, xc + w / 2
        k = self.k * w / self.Wa
        self.c += poly((a, y0), (b, y0), (b, y1 - k), (a, y1))

    def stem(self, xc, y0, y1, w=None):
        w = w or self.Wa
        self.c += poly((xc - w / 2, y0), (xc + w / 2, y0), (xc + w / 2, y1), (xc - w / 2, y1))

    def tooth(self, xt, top, x_exit=0, wedge=True, joined_right=False):
        """A tooth: vertical stroke from top, rounded foot turning left to x_exit.
        joined_right: a connector arrives from the right, so square the foot."""
        r, cy = self.r, self.cy
        if joined_right:
            self.c += poly((xt - r, 0), (xt + self.Wa / 2, 0), (xt + self.Wa / 2, self.Wa), (xt - r, self.Wa))
        p = Path((xt, top - 12)).L((xt, cy + r)).C((xt, cy + r * 0.45), (xt - r * 0.45, cy), (xt - r, cy))
        if x_exit < xt - r:
            p.L((x_exit, cy))
        self.st(p)
        if wedge:
            self.wedge_stem(xt, top - 70, top + self.k * 0.0 + self.k)

    def dot(self, xc, y0):
        d = self.d
        s = d * 0.62
        a, b = xc - d / 2, xc + d / 2
        self.c += poly((a, y0 + s), (b, y0), (b, y0 + d), (a, y0 + s + d))

    def dots(self, n, xc, y0, below=False):
        d = self.d
        g = d * 0.34
        if n == 1:
            self.dot(xc, y0)
        elif n == 2:
            self.dot(xc - (d + g) / 2, y0)
            self.dot(xc + (d + g) / 2, y0)
        elif n == 3:
            if below:
                self.dot(xc - (d + g) / 2, y0 + d * 0.62 + d + g * 0.6)
                self.dot(xc + (d + g) / 2, y0 + d * 0.62 + d + g * 0.6)
                self.dot(xc, y0)
            else:
                self.dot(xc - (d + g) / 2, y0)
                self.dot(xc + (d + g) / 2, y0)
                self.dot(xc, y0 + d * 0.62 + d + g * 0.6)

    def ring(self, cx, cy, ri_x, ri_y, wx=None, wy=None):
        wx = wx or self.Wa
        wy = wy or self.Wa * 0.94
        self.c += ring(cx, cy, ri_x + wx, ri_y + wy, ri_x, ri_y)

    def taper_tip(self, path, w_end_frac=0.3, from_frac=0.7):
        self.c += stroke(path, self.Wa, w_end=self.Wa * w_end_frac, taper_from=from_frac)

    def glyph(self, name, adv, ax=None, kind="base", uni=None):
        g = Glyph(name, uni, round(adv), self.c, kind=kind)
        if ax is not None:
            g.anchors["ax"] = ax
        return g

    # ---------------- shared bodies
    def boat(self, x_right, xl, right_start=None):
        """Long flat bowl (beh): from right part along the baseline to a
        rising horizon tip on the left. right_start: (x, y) of a right upturn."""
        cy, r, Wa = self.cy, self.r, self.Wa
        R = 105 + self.e * 0.4
        if right_start:
            xr, yr = right_start
            p = Path((xr, yr - 12)).L((xr, cy + r)).C((xr, cy + r * 0.45), (xr - r * 0.45, cy), (xr - r, cy))
            p.L((xl + R, cy))
            self.wedge_stem(xr, yr - 70, yr + self.k)
        else:
            p = Path((x_right, cy)).L((xl + R, cy))
        p.C((xl + R * 0.45, cy), (xl, cy + R * 0.3), (xl, cy + R * 0.95))
        p.C((xl, cy + R * 1.5), (xl + 4, cy + R * 1.9), (xl + 14, cy + R * 2.25))
        self.taper_tip(p, 0.32, 0.8)

    def deep_bowl(self, xr, y_start, xl, depth=-200, tip_y=230, from_conn=None):
        """Noon-like deep bowl: from (xr, y_start) down below baseline and up
        to a tapered tip on the left. from_conn: x where an incoming baseline
        connector starts (final forms)."""
        Wa = self.Wa
        yb = depth + Wa / 2
        xm = (xr + xl) / 2
        if from_conn is not None:
            cy = self.cy
            p = Path((from_conn, cy)).L((xr + 60, cy)).C((xr + 10, cy), (xr - 6, cy - 30), (xr - 8, cy - 80))
            p.C((xr - 14, depth * 0.62), (xm + (xr - xm) * 0.55, yb), (xm, yb))
        else:
            p = Path((xr, y_start)).L((xr, 60)).C((xr, depth * 0.55), (xm + (xr - xm) * 0.55, yb), (xm, yb))
        p.C((xl + (xm - xl) * 0.45, yb), (xl, depth * 0.55), (xl, 40))
        p.C((xl, 110), (xl + 2, tip_y - 60), (xl + 8, tip_y))
        self.taper_tip(p, 0.3, 0.82)

    def hah_bowl(self, x0, y0, xl, xr_tip, depth=-230):
        """Jeem/hah/ain bowl: from (x0, y0) sweeping down-left and round to a
        tapered tip at the bottom right."""
        Wa = self.Wa
        yb = depth + Wa / 2
        xl = max(xl, Wa / 2 + 8)
        p = Path((x0, y0)).C((x0 - 70, y0 - 40), (xl, y0 - 130), (xl, y0 - 260))
        p.C((xl, depth + 70), (xl + 90, yb), (xl + 200, yb))
        p.C((xr_tip - 110, yb), (xr_tip - 40, yb + 20), (xr_tip, yb + 70))
        self.taper_tip(p, 0.3, 0.84)

    def yeh_tail(self, x_from, y_from, x_down, xr_tip, depth=-205, head=None):
        """Returned yeh tail: from (x_from, y_from) leftwards and down, then
        sweeping back right under the letter to a tapered tip."""
        Wa, cy = self.Wa, self.cy
        yb = depth + Wa / 2
        if head:
            hx, hy = head
            p = Path((hx, hy - 10)).C((hx - 70, hy - 10), (x_down + 10, hy - 50), (x_down, hy - 120))
            p.C((x_down - 6, hy - 200), (x_down - 40, 20), (x_down - 30, -70))
            self.wedge_stem(hx, hy - 60, hy + self.k * 0.8)
        else:
            p = Path((x_from, cy)).L((x_down + 70, cy)).C((x_down + 20, cy), (x_down - 30, cy - 30), (x_down - 30, -70))
        p.C((x_down - 25, depth + 60), (x_down + 40, yb), (x_down + 150, yb))
        p.C((xr_tip - 140, yb), (xr_tip - 50, yb + 15), (xr_tip, yb + 75))
        self.taper_tip(p, 0.3, 0.83)

    def meem_loop(self, cx, cyl=None):
        ri = 40
        Wa = self.Wa
        cyl = cyl if cyl is not None else ri * 0.95 + Wa * 0.94
        self.ring(cx, cyl, ri, ri * 0.95)
        return ri + Wa, cyl

    def hamza(self, x, y, s=1.0, w=None):
        """Hamza: small c-shaped head with a slanted base stroke."""
        w = w or self.Wa * 0.62
        sc = s
        c = Path((x + 52 * sc, y + 150 * sc)).C((x + 20 * sc, y + 175 * sc), (x - 50 * sc, y + 165 * sc), (x - 50 * sc, y + 115 * sc))
        c.C((x - 50 * sc, y + 70 * sc), (x - 5 * sc, y + 58 * sc), (x + 40 * sc, y + 62 * sc))
        self.c += stroke(c, w)
        self.c += diag((x + 60 * sc, y + 74 * sc), (x - 75 * sc, y + 2 * sc), w)

    def madda(self, x, y, w=None):
        w = w or self.Wa * 0.6
        p = Path((x - 120, y + 20)).C((x - 85, y + 95), (x - 35, y + 95), (x, y + 50)).C((x + 35, y + 5), (x + 85, y + 5), (x + 120, y + 80))
        self.c += stroke(p, w)
