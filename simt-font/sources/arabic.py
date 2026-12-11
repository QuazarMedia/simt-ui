"""Simt Sextant: Arabic glyphs.

Glyphs are drawn in the usual left-to-right coordinate frame. A joining glyph
connects to the previous letter on its right edge (x = advance) and to the
next letter on its left edge (x = 0), along the baseline connector.
Wedges rise to the LEFT (the Arabic reading direction), mirroring Latin.
"""
import math
from geom import Contour, Path, diag, poly
from arabic_base import A, ARS, CAPA, JOIN_OVL, SB, T, TS
from arabic_marks import arabic_digits, arabic_features, arabic_punct, mark_glyphs


# ====================================================================== letters
# Each builder returns {form: Glyph}. Forms: isol, init, medi, fina.

def beh_family(P, name, dots_n, below, uni):
    out = {}
    # init
    a = A(P)
    adv = SB + a.Wa + 140
    xt = adv - SB - a.Wa / 2
    a.tooth(xt, T)
    if dots_n:
        if below:
            a.dots(dots_n, xt - 10, -a.d - 75 - (a.d * 1.6 if dots_n == 3 else 0), below=True)
        else:
            a.dots(dots_n, xt - 10, T + a.k + 60)
    out["init"] = a.glyph(name + ".init", adv, xt)
    # medi
    a = A(P)
    adv = a.Wa + 150
    xt = adv / 2 + 10
    a.tooth(xt, T, joined_right=True)
    a.conn(xt, adv)
    if dots_n:
        if below:
            a.dots(dots_n, xt - 5, -a.d - 75 - (a.d * 1.6 if dots_n == 3 else 0), below=True)
        else:
            a.dots(dots_n, xt - 5, T + a.k + 60)
    out["medi"] = a.glyph(name + ".medi", adv, xt)
    # isol / fina: boat
    for form in ("isol", "fina"):
        a = A(P)
        xl = SB + 10
        if form == "isol":
            adv = 560 + a.e
            xr = adv - SB - a.Wa / 2
            a.boat(None, xl, right_start=(xr, 250))
        else:
            adv = 520 + a.e
            a.boat(adv, xl)
        xm = (xl + adv) / 2 - 10
        if dots_n:
            if below:
                a.dots(dots_n, xm, -a.d - 85 - (a.d * 1.6 if dots_n == 3 else 0), below=True)
            else:
                a.dots(dots_n, xm, a.Wa + 70)
        out[form] = a.glyph(name + ("" if form == "isol" else ".fina"), adv, xm, uni=uni if form == "isol" else None)
    return out


def noon(P):
    out = beh_family(P, "uni0646", 1, False, 0x646)
    for form in ("isol", "fina"):
        a = A(P)
        xl = SB + 8
        if form == "isol":
            adv = 400 + a.e
            xr = adv - SB - a.Wa / 2
            a.deep_bowl(xr, 300, xl)
            a.wedge_stem(xr, 230, 300 + a.k)
            xm = (xr + xl) / 2
            a.dot(xm, 150)
        else:
            adv = 430 + a.e
            xr = adv - 140
            a.deep_bowl(xr, None, xl, from_conn=adv)
            xm = (xr + xl) / 2
            a.dot(xm, 150)
        out[form] = a.glyph("uni0646" + ("" if form == "isol" else ".fina"), adv, xm, uni=0x646 if form == "isol" else None)
    return out


def yeh_family(P, name, uni, dots_below=True, hamza_above=False):
    out = {}
    if dots_below or hamza_above:
        base = beh_family(P, name, 2 if dots_below else 0, True, uni)
        out["init"], out["medi"] = base["init"], base["medi"]
        if hamza_above:
            for f in ("init", "medi"):
                a = A(P)
                ax = out[f].anchors["ax"]
                a.hamza(ax - 5, T + a.k + 50)
                out[f].contours += a.c
    else:
        base = beh_family(P, name, 0, True, uni)
        out["init"], out["medi"] = base["init"], base["medi"]
    for form in ("isol", "fina"):
        a = A(P)
        Wa, cy = a.Wa, a.cy
        yb = -205 + Wa / 2
        if form == "isol":
            adv = 560 + a.e
            xr = adv - SB - Wa / 2
            hx = xr - 150
            p = Path((hx, 300)).C((hx - 70, 300), (hx - 130, 262), (hx - 130, 205))
            p.C((hx - 130, 140), (hx - 40, 118), (hx + 50, 100)).C((xr - 20, 86), (xr, 40), (xr, -30))
            p.C((xr, -140), (xr - 110, yb), (xr - 230, yb)).C((xr - 340, yb), (SB + 20, -160), (SB, -90))
            p.C((SB - 4, -60), (SB - 2, -30), (SB + 6, 0))
            a.taper_tip(p, 0.3, 0.88)
            a.wedge_stem(hx, 240, 300 + a.k * 0.9)
            ax = xr - 220
        else:
            adv = 470 + a.e
            xr = adv - 150
            p = Path((adv, cy)).L((xr + 60, cy)).C((xr + 10, cy), (xr - 6, cy - 30), (xr - 8, cy - 80))
            xm = (xr + SB) / 2
            p.C((xr - 14, -150), (xm + (xr - xm) * 0.55, yb), (xm, yb))
            p.C((SB + (xm - SB) * 0.45, yb), (SB, -140), (SB, -40))
            p.C((SB, 10), (SB + 2, 50), (SB + 8, 100))
            a.taper_tip(p, 0.3, 0.85)
            ax = xm
        if dots_below:
            a.dots(2, ax, -205 - 60 - a.d * 1.62)
        if hamza_above:
            a.hamza(ax + 30, 390 if form == "isol" else 150, 0.9)
        out[form] = a.glyph(name + ("" if form == "isol" else ".fina"), adv, ax, uni=uni if form == "isol" else None)
    return out


def hah_family(P, name, uni, dot=None):
    """dot: None, 'below' (jeem), 'above' (khah), 'three' (tcheh)."""
    out = {}
    Tp = 400
    for form in ("init", "medi"):
        a = A(P)
        adv = 420 + a.e * 1.2 + (90 if form == "medi" else 0)
        bar_l, bar_r = SB + 20, 400 + a.e
        # top bar with mirrored bearing cut on its right end
        h = a.Wa
        a.c += poly((bar_l, Tp - h / 2), (bar_r - a.k * 0.6, Tp - h / 2), (bar_r, Tp + h / 2), (bar_l, Tp + h / 2))
        xb = 330 + a.e
        a.c += diag((bar_l + 40, Tp + h / 2), (xb, 0), a.Wa)
        a.conn(0, xb)
        if form == "medi":
            a.c += diag((adv, 0), (bar_r - 50, Tp + h / 2), a.Wa)
        if dot == "below":
            a.dot(xb - 140, -a.d - 80)
        elif dot == "three":
            a.dots(3, xb - 140, -a.d * 2.9 - 80, below=True)
        elif dot == "above":
            a.dot((bar_l + bar_r) / 2, Tp + h / 2 + 70)
        out[form] = a.glyph(name + "." + form, adv, (bar_l + bar_r) / 2)
    for form in ("isol", "fina"):
        a = A(P)
        h = a.Wa
        bar_l, bar_r = SB + 90, 400 + a.e
        adv = 470 + a.e + (80 if form == "fina" else 0)
        a.c += poly((bar_l, Tp - h / 2), (bar_r - a.k * 0.6, Tp - h / 2), (bar_r, Tp + h / 2), (bar_l, Tp + h / 2))
        a.hah_bowl(bar_l + 40, Tp, SB, adv - 30)
        if form == "fina":
            a.c += diag((adv, 0), (bar_r - 50, Tp + h / 2), a.Wa)
        if dot == "below":
            a.dot(240 + a.e / 2, 60)
        elif dot == "three":
            a.dots(3, 240 + a.e / 2, -80, below=True)
        elif dot == "above":
            a.dot((bar_l + bar_r) / 2, Tp + h / 2 + 70)
        out[form] = a.glyph(name + ("" if form == "isol" else ".fina"), adv, (bar_l + bar_r) / 2, uni=uni if form == "isol" else None)
    return out


def dal_family(P, name, uni, dot=False):
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        adv = 330 + a.e + (60 if form == "fina" else 0)
        cy = a.cy
        xc = 270 + a.e
        p = Path((120, 420)).C((175, 370), (xc, 260), (xc, 150)).C((xc, 70), (xc - 30, cy), (xc - 90, cy)).L((SB, cy))
        a.st(p)
        if form == "fina":
            a.conn(xc - 60, adv)
        if dot:
            a.dot(140, 500)
        out[form] = a.glyph(name + ("" if form == "isol" else ".fina"), adv, 180, uni=uni if form == "isol" else None)
    return out


def reh_family(P, name, uni, ndots=0):
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        cy = a.cy
        if form == "isol":
            adv = 290 + a.e
            xr = adv - SB - a.Wa / 2
            p = Path((xr, 240)).L((xr, 110)).C((xr, 10), (xr - 30, -70), (xr - 80, -120)).C((xr - 120, -160), (xr - 170, -190), (xr - 225, -200))
            a.wedge_stem(xr, 170, 240 + a.k)
            ax = xr
        else:
            adv = 300 + a.e
            xr = adv - 110
            p = Path((adv, cy)).L((xr + 50, cy)).C((xr + 5, cy), (xr - 10, -30), (xr - 40, -90)).C((xr - 75, -150), (xr - 130, -190), (xr - 195, -205))
            ax = xr + 20
        a.taper_tip(p, 0.3, 0.6)
        if ndots:
            a.dots(ndots, ax - 5, 330 if form == "isol" else 150)
        out[form] = a.glyph(name + ("" if form == "isol" else ".fina"), adv, ax, uni=uni if form == "isol" else None)
    return out


def seen_family(P, name, uni, dots3=False):
    out = {}
    for form in ("init", "medi", "isol", "fina"):
        a = A(P)
        sp = a.Wa + 72
        if form in ("init", "medi"):
            x1 = SB + 40
            exit_x = 0
        else:
            x1 = 330 + a.e
            exit_x = None
        xs = [x1, x1 + sp, x1 + 2 * sp]
        tops = [TS, TS, TS + 40]
        for i, xt in enumerate(xs):
            if i == 0 and exit_x is None:
                continue
            nxt = 0 if i == 0 else xs[i - 1]
            jr = i < 2 or form in ("medi", "fina")
            a.tooth(xt, tops[i], x_exit=nxt, joined_right=jr)
        if form in ("isol", "fina"):
            a.deep_bowl(x1, TS - 10, SB, tip_y=220)
            a.wedge_stem(x1, TS - 70, TS + a.k)
        right = xs[2] + a.Wa / 2
        if form in ("init", "isol"):
            adv = right + SB
        else:
            adv = right + 30
            a.conn(xs[2], adv)
        if dots3:
            a.dots(3, xs[1], TS + a.k + 60)
        nm = name if form == "isol" else name + "." + form
        out[form] = a.glyph(nm, adv, xs[1], uni=uni if form == "isol" else None)
    return out


def sad_family(P, name, uni, dot=False):
    out = {}
    for form in ("init", "medi", "isol", "fina"):
        a = A(P)
        Wa = a.Wa
        ri_x, ri_y = 92 + a.e * 0.2, 46
        rox, roy = ri_x + Wa, ri_y + Wa * 0.94
        lw = 2 * rox
        if form in ("init", "medi"):
            xt = SB + 40
        else:
            xt = 330 + a.e
        cx = xt + Wa / 2 + 10 + rox
        cyl = roy
        a.ring(cx, cyl, ri_x, ri_y)
        if form in ("init", "medi"):
            a.tooth(xt, 260, x_exit=0, joined_right=True)
        else:
            a.deep_bowl(xt, 250, SB, tip_y=220)
            a.wedge_stem(xt, 190, 250 + a.k)
        a.conn(xt, cx)
        right = cx + rox
        if form in ("init", "isol"):
            adv = right + SB
        else:
            adv = right + 20
            a.conn(cx, adv)
        if dot:
            a.dot(cx, 2 * roy + 60)
        nm = name if form == "isol" else name + "." + form
        out[form] = a.glyph(nm, adv, cx, uni=uni if form == "isol" else None)
    return out


def tah_family(P, name, uni, dot=False):
    out = {}
    for form in ("init", "medi", "isol", "fina"):
        a = A(P)
        Wa = a.Wa
        ri_x, ri_y = 100 + a.e * 0.2, 48
        rox, roy = ri_x + Wa, ri_y + Wa * 0.94
        x0 = SB + (0 if form in ("isol", "fina") else 10)
        cx = x0 + rox
        a.ring(cx, roy, ri_x, ri_y)
        xs = cx - ri_x * 0.55
        a.wedge_stem(xs, roy, CAPA)
        if form in ("init", "medi"):
            a.conn(0, cx)
        right = cx + rox
        if form in ("init", "isol"):
            adv = right + SB
        else:
            adv = right + 20
            a.conn(cx, adv)
        if dot:
            a.dot(cx + ri_x * 0.55, 2 * roy + 70)
        nm = name if form == "isol" else name + "." + form
        out[form] = a.glyph(nm, adv, cx + 30, uni=uni if form == "isol" else None)
    return out


def ain_family(P, name, uni, dot=False):
    out = {}
    # init: c on the baseline
    a = A(P)
    Wa = a.Wa
    rx, ry = 115 + a.e * 0.3, 140
    adv = SB + 2 * rx + 30
    cx = adv - SB - rx + 20
    cyc = ry + 4
    a.c += _arc_sector(cx, cyc, rx, ry, Wa, Wa * 0.9, 40, 292)
    a.conn(0, cx)
    if dot:
        a.dot(cx, 2 * ry + 80)
    out["init"] = a.glyph(name + ".init", adv, cx)
    # medi: inverted triangle
    for form in ("medi", "fina"):
        a = A(P)
        Wa = a.Wa
        top = 330
        xlt, xrt = SB + 10, 260 + a.e
        xlb, xrb = 115 + a.e * 0.4, 185 + a.e * 0.6
        if form == "fina":
            xlt += 60
            xrt += 60
            xlb += 60
            xrb += 60
        adv = xrt + 60
        a.c += diag((xrb, 0), (xrt, top + Wa / 2), Wa)
        a.c += diag((xlb, 0), (xlt, top + Wa / 2), Wa)
        a.c += poly((xlt - Wa * 0.4, top - Wa / 2), (xrt + Wa * 0.4, top - Wa / 2), (xrt + Wa * 0.55, top + Wa / 2), (xlt - Wa * 0.55, top + Wa / 2))
        a.conn(xrb, adv)
        if form == "medi":
            a.conn(0, xlb)
        else:
            w = Wa * 0.88
            yb = -250 + w / 2
            left_x = max(SB, w / 2 + 8)
            left = Path((xlb + 10, 30)).C((xlb - 60, -10), (left_x, -100), (left_x, yb))
            a.st(left, w)
            bottom = Path((left_x, yb)).C((left_x + 120, yb - 20), (adv - 150, yb), (adv - 90, yb + 10))
            bottom.C((adv - 55, yb + 20), (adv - 25, yb + 55), (adv - 10, yb + 100))
            a.st(bottom, w, w_end=w * 0.3, taper_from=0.45)
        if dot:
            a.dot((xlt + xrt) / 2, top + Wa / 2 + 70)
        out[form] = a.glyph(name + "." + form, adv, (xlt + xrt) / 2)
    # isol: c head + bowl
    a = A(P)
    Wa = a.Wa
    rx, ry = 110 + a.e * 0.3, 100
    adv = 470 + a.e
    cx = adv - SB - rx - 10
    cyc = 330
    a.c += _arc_sector(cx, cyc, rx, ry, Wa, Wa * 0.9, 40, 268)
    a.hah_bowl(cx - 10, cyc - ry + Wa * 0.45, SB, adv - 40)
    if dot:
        a.dot(cx, cyc + ry + 70)
    out["isol"] = a.glyph(name, adv, cx, uni=uni)
    return out


def _arc_sector(cx, cy, rxo, ryo, wx, wy, a0, a1):
    rxi, ryi = rxo - wx, ryo - wy
    n = max(8, int((a1 - a0) / 5))
    outer, inner = [], []
    for i in range(n + 1):
        t = math.radians(a0 + (a1 - a0) * i / n)
        on = i in (0, n)
        outer.append((cx + rxo * math.cos(t), cy + ryo * math.sin(t), on))
        inner.append((cx + rxi * math.cos(t), cy + ryi * math.sin(t), on))
    return [Contour(outer + inner[::-1])]


def feh_family(P, name, uni, qaf=False, dots_n=1):
    out = {}
    for form in ("init", "medi", "isol", "fina"):
        a = A(P)
        Wa = a.Wa
        ri = 46
        ro = ri + Wa
        cyl = 300
        if form in ("init", "medi"):
            adv = SB + 2 * ro + (10 if form == "init" else -10)
            cx = adv - (SB if form == "init" else 30) - ro
            neck = cx - ri - Wa / 2
            a.ring(cx, cyl, ri, ri)
            a.tooth(neck, cyl, x_exit=0, wedge=False, joined_right=True)
            if form == "medi":
                a.conn(neck, adv)
            ax = cx
        else:
            if qaf:
                adv = 470 + a.e + (40 if form == "fina" else 0)
                cx = adv - (SB if form == "isol" else 60) - ro
                neck = cx - ri - Wa / 2
                a.ring(cx, cyl, ri, ri)
                a.deep_bowl(neck, cyl, SB, tip_y=230)
            else:
                adv = 600 + a.e + (40 if form == "fina" else 0)
                cx = adv - (SB if form == "isol" else 60) - ro
                neck = cx - ri - Wa / 2
                a.ring(cx, cyl, ri, ri)
                a.tooth(neck, cyl, x_exit=SB + 120, wedge=False)
                a.boat(neck - a.r, SB + 10)
            if form == "fina":
                a.conn(neck, adv)
            ax = cx
        a.dots(2 if qaf else dots_n, cx, cyl + ro + 50)
        nm = name if form == "isol" else name + "." + form
        out[form] = a.glyph(nm, adv, ax, uni=uni if form == "isol" else None)
    return out


def kaf_family(P, name, uni, keheh=False, gaf=False):
    out = {}
    for form in ("init", "medi"):
        a = A(P)
        Wa = a.Wa
        adv = 400 + a.e + (40 if form == "medi" else 0)
        top = 620
        xr_top = adv - SB - 20 - (40 if form == "medi" else 0)
        xv = SB + 40
        a.c += diag((xv, 0), (xr_top - 60, top), Wa)
        a.conn(0, (adv if form == "medi" else xr_top + 20))
        if gaf:
            a.c += diag((xv + 150, 150 + 200), (xr_top + 40, top + 150), Wa * 0.8)
        nm = name + "." + form
        out[form] = a.glyph(nm, adv, (xv + xr_top) / 2)
    for form in ("isol", "fina"):
        a = A(P)
        Wa = a.Wa
        if keheh:
            adv = 560 + a.e + (20 if form == "fina" else 0)
            top = 620
            xv = SB + 40
            xr_top = adv - 200
            a.c += diag((xv, 0), (xr_top, top), Wa)
            if form == "isol":
                xr = adv - SB - Wa / 2
                p = Path((SB, a.cy)).L((xr - a.r, a.cy)).C((xr - a.r * 0.45, a.cy), (xr, a.cy + a.r * 0.45), (xr, a.cy + a.r)).L((xr, 200))
                a.st(p)
                a.wedge_stem(xr, 140, 200 + a.k)
            else:
                a.conn(SB, adv)
            if gaf:
                a.c += diag((xv + 150, 350), (xr_top + 40, top + 150), Wa * 0.8)
            ax = (xv + xr_top) / 2
        else:
            adv = 470 + a.e + (20 if form == "fina" else 0)
            xs = SB + Wa / 2
            a.wedge_stem(xs, 0, CAPA - 40)
            if form == "isol":
                xr = adv - SB - Wa / 2
                p = Path((xs, a.cy)).L((xr - a.r, a.cy)).C((xr - a.r * 0.45, a.cy), (xr, a.cy + a.r * 0.45), (xr, a.cy + a.r)).L((xr, 210))
                a.st(p)
                a.wedge_stem(xr, 150, 210 + a.k)
            else:
                a.conn(xs, adv)
            a.hamza(xs + 170 + a.e * 0.5, a.Wa + 70, s=0.85)
            ax = xs + 160
        nm = name if form == "isol" else name + ".fina"
        out[form] = a.glyph(nm, adv, ax, uni=uni if form == "isol" else None)
    return out


def lam_family(P):
    out = {}
    for form in ("init", "medi"):
        a = A(P)
        adv = SB + a.Wa + 100 + (0 if form == "init" else -10)
        xt = adv - (SB if form == "init" else 60) - a.Wa / 2
        a.tooth(xt, CAPA, joined_right=(form == "medi"))
        if form == "medi":
            a.conn(xt, adv)
        out[form] = a.glyph("uni0644." + form, adv, xt)
    for form in ("isol", "fina"):
        a = A(P)
        adv = 420 + a.e + (40 if form == "fina" else 0)
        xs = adv - (SB if form == "isol" else 80) - a.Wa / 2
        a.deep_bowl(xs, CAPA - 20, SB, depth=-215, tip_y=240)
        a.wedge_stem(xs, CAPA - 90, CAPA)
        if form == "fina":
            a.conn(xs, adv)
        out[form] = a.glyph("uni0644" + ("" if form == "isol" else ".fina"), adv, xs, uni=0x644 if form == "isol" else None)
    return out


def meem_family(P):
    out = {}
    for form in ("init", "medi", "isol", "fina"):
        a = A(P)
        Wa = a.Wa
        ri = 40
        ro = ri + Wa
        cyl = ri * 0.95 + Wa * 0.94
        if form == "init":
            adv = SB + 2 * ro + 30
            cx = adv - SB - ro
            a.ring(cx, cyl, ri, ri * 0.95)
            a.conn(0, cx)
        elif form == "medi":
            adv = 2 * ro + 50
            cx = adv / 2
            a.ring(cx, cyl + 10, ri, ri * 0.95)
            a.conn(0, adv)
        else:
            adv = SB + 2 * ro + (30 if form == "isol" else 70)
            cx = SB + ro + 10
            a.ring(cx, cyl, ri, ri * 0.95)
            xt = cx - ro + Wa / 2
            p = Path((xt, cyl)).L((xt, -40)).C((xt, -120), (xt - 4, -190), (xt + 8, -260))
            a.taper_tip(p, 0.32, 0.45)
            if form == "fina":
                a.conn(cx, adv)
        nm = "uni0645" if form == "isol" else "uni0645." + form
        out[form] = a.glyph(nm, adv, cx, uni=0x645 if form == "isol" else None)
    return out


def heh_family(P, name="uni0647", uni=0x647, marbuta=False):
    out = {}
    forms = ("isol", "fina") if marbuta else ("init", "medi", "isol", "fina")
    for form in forms:
        a = A(P)
        Wa = a.Wa
        if form == "isol":
            ri_x, ri_y = 70 + a.e * 0.2, 95
            ro = ri_x + Wa
            adv = SB + 2 * ro + SB
            cx = adv / 2
            a.ring(cx, ri_y + Wa * 0.94, ri_x, ri_y)
            top = 2 * (ri_y + Wa * 0.94)
        elif form == "init":
            ri_x, ri_y = 52, 175
            ro = ri_x + Wa
            adv = SB + 2 * ro + 30
            cx = adv - SB - ro
            a.ring(cx, ri_y + Wa * 0.94, ri_x, ri_y)
            a.conn(0, cx)
            top = 2 * (ri_y + Wa * 0.94)
        elif form == "medi":
            ri_x, ri_y = 55, 120
            ro = ri_x + Wa
            adv = 2 * ro + 60
            cx = adv / 2
            a.ring(cx, a.cy + 30, ri_x, ri_y)
            a.conn(0, adv)
            top = a.cy + 30 + ri_y + Wa
        else:
            ri_x, ri_y = 62 + a.e * 0.2, 80
            ro = ri_x + Wa
            adv = SB + 2 * ro + 80
            cx = SB + ro
            a.ring(cx, ri_y + Wa * 0.94, ri_x, ri_y)
            a.conn(cx, adv)
            top = 2 * (ri_y + Wa * 0.94)
        if marbuta:
            a.dots(2, cx, top + 60)
        nm = name if form == "isol" else name + "." + form
        out[form] = a.glyph(nm, adv, cx, uni=uni if form == "isol" else None)
    return out


def waw_family(P, name="uni0648", uni=0x648, hamza=False):
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        Wa = a.Wa
        ri = 44
        ro = ri + Wa
        cyl = 250
        adv = SB + 2 * ro + 120 + (40 if form == "fina" else 0)
        cx = adv - (SB if form == "isol" else 70) - ro
        a.ring(cx, cyl, ri, ri)
        xt = cx + ri + Wa / 2
        p = Path((xt, cyl)).L((xt, 110)).C((xt, -20), (xt - 60, -120), (xt - 150, -170)).C((xt - 200, -195), (xt - 250, -205), (SB - 10, -210))
        a.taper_tip(p, 0.3, 0.55)
        if form == "fina":
            a.conn(xt - 20, adv)
        if hamza:
            a.hamza(cx, cyl + ro + 40, 0.9)
        nm = name if form == "isol" else name + ".fina"
        out[form] = a.glyph(nm, adv, cx, uni=uni if form == "isol" else None)
    return out


def alef_family(P, name="uni0627", uni=0x627, mark=None):
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        Wa = a.Wa
        if form == "isol":
            adv = SB + Wa + SB + 20
            xs = adv / 2
        else:
            adv = SB + Wa + 110 + a.e * 0.5
            xs = SB + 10 + Wa / 2
            a.conn(xs, adv)
        a.wedge_stem(xs, 0, CAPA)
        if mark == "hamza_above":
            a.hamza(xs + 10, CAPA + 50)
        elif mark == "hamza_below":
            a.hamza(xs + 10, -230)
        elif mark == "madda":
            a.madda(xs, CAPA + 50)
        nm = name if form == "isol" else name + ".fina"
        out[form] = a.glyph(nm, adv, xs, uni=uni if form == "isol" else None)
    return out


def lam_alef(P, suffix, mark=None):
    out = {}
    for form in ("isol", "fina"):
        a = A(P)
        Wa = a.Wa
        adv = 470 + a.e + (50 if form == "fina" else 0)
        xs = adv - (SB if form == "isol" else 90) - Wa / 2
        xab, xat = 205 + a.e * 0.5, SB + 40
        cy = a.cy
        p = Path((xs, CAPA - 20)).L((xs, 150)).C((xs, 60), (xs - 40, cy), (xs - 100, cy)).L((xab, cy))
        a.st(p)
        a.wedge_stem(xs, CAPA - 90, CAPA)
        a.c += diag((xab, 0), (xat, CAPA), Wa)
        if form == "fina":
            a.conn(xs, adv)
        if mark == "hamza_above":
            a.hamza(xat - 10, CAPA + 50)
        elif mark == "hamza_below":
            a.hamza(xab - 30, -230)
        elif mark == "madda":
            a.madda(xat, CAPA + 50)
        nm = "uni0644_" + suffix + (".fina" if form == "fina" else "")
        out[form] = a.glyph(nm, adv, xs, kind="lig")
    return out


def hamza_glyph(P):
    a = A(P)
    a.hamza(170, 30, s=1.45, w=a.Wa * 0.9)
    return a.glyph("uni0621", 340, 170, uni=0x621)


def tatweel(P):
    a = A(P)
    a.conn(0, 220)
    return a.glyph("uni0640", 220, 110, uni=0x640)


# ====================================================================== assembly

DUAL = {}   # base glyph name -> dict of forms
RIGHT = {}


def build_arabic(P):
    import latin as L
    fam = {}

    def reg(forms, dual=True):
        base = forms["isol"].name
        (DUAL if dual else RIGHT)[base] = forms
        fam[base] = forms

    DUAL.clear(); RIGHT.clear()
    reg(beh_family(P, "uni0628", 1, True, 0x628))
    reg(beh_family(P, "uni062A", 2, False, 0x62A))
    reg(beh_family(P, "uni062B", 3, False, 0x62B))
    reg(beh_family(P, "uni067E", 3, True, 0x67E))
    reg(noon(P))
    reg(yeh_family(P, "uni064A", 0x64A, dots_below=True))
    reg(yeh_family(P, "uni0649", 0x649, dots_below=False))
    reg(yeh_family(P, "uni0626", 0x626, dots_below=False, hamza_above=True))
    # Farsi yeh: dotless in isol/fina, dotted in init/medi
    fy_iso = yeh_family(P, "uni06CC", 0x6CC, dots_below=False)
    fy_dot = yeh_family(P, "uni06CC", 0x6CC, dots_below=True)
    fy_iso["init"], fy_iso["medi"] = fy_dot["init"], fy_dot["medi"]
    reg(fy_iso)
    reg(hah_family(P, "uni062C", 0x62C, "below"))
    reg(hah_family(P, "uni062D", 0x62D, None))
    reg(hah_family(P, "uni062E", 0x62E, "above"))
    reg(hah_family(P, "uni0686", 0x686, "three"))
    reg(dal_family(P, "uni062F", 0x62F), dual=False)
    reg(dal_family(P, "uni0630", 0x630, dot=True), dual=False)
    reg(reh_family(P, "uni0631", 0x631), dual=False)
    reg(reh_family(P, "uni0632", 0x632, 1), dual=False)
    reg(reh_family(P, "uni0698", 0x698, 3), dual=False)
    reg(seen_family(P, "uni0633", 0x633))
    reg(seen_family(P, "uni0634", 0x634, dots3=True))
    reg(sad_family(P, "uni0635", 0x635))
    reg(sad_family(P, "uni0636", 0x636, dot=True))
    reg(tah_family(P, "uni0637", 0x637))
    reg(tah_family(P, "uni0638", 0x638, dot=True))
    reg(ain_family(P, "uni0639", 0x639))
    reg(ain_family(P, "uni063A", 0x63A, dot=True))
    reg(feh_family(P, "uni0641", 0x641))
    reg(feh_family(P, "uni0642", 0x642, qaf=True))
    reg(kaf_family(P, "uni0643", 0x643))
    reg(kaf_family(P, "uni06A9", 0x6A9, keheh=True))
    reg(kaf_family(P, "uni06AF", 0x6AF, keheh=True, gaf=True))
    reg(lam_family(P))
    reg(meem_family(P))
    reg(heh_family(P))
    reg(heh_family(P, "uni0629", 0x629, marbuta=True), dual=False)
    reg(waw_family(P), dual=False)
    reg(waw_family(P, "uni0624", 0x624, hamza=True), dual=False)
    reg(alef_family(P), dual=False)
    reg(alef_family(P, "uni0623", 0x623, "hamza_above"), dual=False)
    reg(alef_family(P, "uni0625", 0x625, "hamza_below"), dual=False)
    reg(alef_family(P, "uni0622", 0x622, "madda"), dual=False)

    glyphs = []
    Wa = round(P["W"] * 0.97 / ARS)

    def add_overlap(g, left, right):
        if left:
            g.contours += poly((-JOIN_OVL, 0), (8, 0), (8, Wa), (-JOIN_OVL, Wa))
        if right:
            g.contours += poly((g.adv - 8, 0), (g.adv + JOIN_OVL, 0), (g.adv + JOIN_OVL, Wa), (g.adv - 8, Wa))

    for base, forms in fam.items():
        for f in ("isol", "init", "medi", "fina"):
            if f in forms:
                add_overlap(forms[f], f in ("init", "medi"), f in ("medi", "fina"))
                glyphs.append(forms[f])
    ligs = {}
    for alef, suf, mark in (("uni0627", "uni0627", None), ("uni0623", "uni0623", "hamza_above"),
                            ("uni0625", "uni0625", "hamza_below"), ("uni0622", "uni0622", "madda")):
        la = lam_alef(P, suf, mark)
        ligs[alef] = la
        add_overlap(la["fina"], False, True)
        glyphs += [la["isol"], la["fina"]]
    glyphs.append(hamza_glyph(P))
    tw = tatweel(P)
    add_overlap(tw, True, True)
    glyphs.append(tw)
    marks = mark_glyphs(P)
    glyphs += marks
    glyphs += arabic_digits(P)
    for g in glyphs:
        g.contours = [Contour([(x * ARS, y * ARS, on) for x, y, on in c.pts], c.hole) for c in g.contours]
        g.adv = round(g.adv * ARS)
        if "ax" in g.anchors:
            g.anchors["ax"] *= ARS
        if "height" in g.anchors:
            g.anchors["height"] = round(g.anchors["height"] * ARS)
    latin_by = {g.name: g for g in L.build_latin(P)}
    glyphs += arabic_punct(P, latin_by)

    fea = arabic_features(glyphs, fam, ligs, marks)
    return glyphs, fea
