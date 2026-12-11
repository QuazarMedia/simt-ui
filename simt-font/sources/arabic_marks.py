"""Simt Sextant: Arabic marks, digits and punctuation.

Also the anchors and features that place marks and join forms.
"""
import math
from geom import Contour, Path, bbox, diag, mirror_x, poly, ring, shift, stroke
from latin_base import Glyph, X, centre_ink
from arabic_base import A, ARS


# ====================================================================== marks

def mark_glyphs(P):
    gl = []
    Wa = round(P["W"] * 0.97 / ARS)
    w = Wa * 0.72

    def mk(name, uni, cs, where, height):
        g = Glyph(name, uni, 0, cs, kind="mark")
        g.anchors["where"] = where
        g.anchors["height"] = height
        gl.append(g)

    fat = lambda dy=0: diag((-62, 0 + dy), (62, 72 + dy), w)
    mk("uni064E", 0x64E, fat(), "top", 72)                      # fatha
    mk("uni064B", 0x64B, fat() + fat(95), "top", 167)           # fathatan
    mk("uni0650", 0x650, diag((-62, -72), (62, 0), w), "bottom", 72)   # kasra
    mk("uni064D", 0x64D, diag((-62, -72), (62, 0), w) + diag((-62, -167), (62, -95), w), "bottom", 167)

    def damma(x0=0, s=1.0):
        cs = ring(x0 + 10 * s, 110 * s, 52 * s, 50 * s, 52 * s - w * 0.9, 50 * s - w * 0.9)
        p = Path((x0 + 62 * s - w * 0.45, 110 * s)).L((x0 + 62 * s - w * 0.45, 60 * s)).C((x0 + 62 * s - w * 0.45, 20 * s), (x0 + 10 * s, 0), (x0 - 60 * s, -4 * s))
        cs += stroke(p, w * 0.9, w_end=w * 0.35, taper_from=0.4)
        return cs
    mk("uni064F", 0x64F, shift(damma(), 0, 10), "top", 170)     # damma
    mk("uni064C", 0x64C, shift(damma(-60, 0.85) + damma(70, 0.85), 0, 10), "top", 160)  # dammatan

    sk = ring(0, 70, 62, 62, 62 - w * 0.85, 62 - w * 0.85)
    mk("uni0652", 0x652, sk, "top", 132)                        # sukun

    p1 = Path((-100, 110)).L((-100, 50)).C((-100, 15), (-78, 4), (-50, 4)).C((-22, 4), (0, 15), (0, 50)).L((0, 110))
    p2 = Path((0, 50)).C((0, 15), (22, 4), (50, 4)).C((78, 4), (100, 15), (100, 50)).L((100, 110))
    mk("uni0651", 0x651, stroke(p1, w * 0.85) + stroke(p2, w * 0.85), "top", 110)  # shadda

    a = A(P)
    a.hamza(0, 0, s=0.95)
    mk("uni0654", 0x654, a.c, "top", 165)
    a = A(P)
    a.hamza(0, -170, s=0.95)
    mk("uni0655", 0x655, a.c, "bottom", 170)
    a = A(P)
    a.madda(0, 0)
    mk("uni0653", 0x653, shift(a.c, 0, -10), "top", 95)
    mk("uni0670", 0x670, [Contour([(-w / 2, 0, True), (w / 2, 0, True), (w / 2, 150, True), (-w / 2, 175, True)])], "top", 175)
    return gl


# ====================================================================== digits, punctuation

def arabic_digits(P):
    gl = []
    FW = 590 / ARS
    H = 680 / ARS

    def g(name, uni, fn, center=False):
        a = A(P)
        fn(a)
        if center:
            a.c = centre_ink(a.c, FW)
        gl.append(a.glyph(name, FW, FW / 2, uni=uni))
    cx = FW / 2

    g("uni0660", 0x660, lambda a: a.dot(cx, 230))
    g("uni0661", 0x661, lambda a: a.wedge_stem(cx, 0, H))

    def two(a):
        w = a.Wa * 0.82
        y = H - w / 2
        p = Path((cx - 70, 0)).L((cx - 70, 430)).L((cx + 70, y)).L((cx + 160, y))
        a.st(p, w)
    g("uni0662", 0x662, two, center=True)

    def three(a):
        w = a.Wa * 0.82
        y = H - w / 2
        p = Path((cx - 110, 0)).L((cx - 110, 450)).L((cx - 10, y)).L((cx + 160, y))
        a.st(p, w)
        p = Path((cx + 45, H * 0.58)).L((cx + 160, H * 0.36))
        a.st(p, w)
    g("uni0663", 0x663, three, center=True)

    def four(a):
        w = a.Wa * 0.82
        y = H - w / 2
        base = w / 2
        p = Path((cx + 150, y)).L((cx - 110, y)).L((cx - 110, 470)).L((cx + 40, 360))
        p.L((cx - 160, 190)).L((cx - 160, base)).L((cx + 150, base))
        a.st(p, w)
    g("uni0664", 0x664, four, center=True)

    g("uni0665", 0x665, lambda a: a.ring(cx, 220, 70, 120))

    def six(a):
        # the stem sits right of centre and the arm runs left of it, so the built
        # ink sat 15 (Regular) / 5 (Bold) units left of the box and is centred:
        # air 136/136 and 126/126 in the 590 advance, which does not move
        a.wedge_stem(cx + 90, 0, H)
        a.c += poly((cx - 150, H - a.Wa), (cx + 90, H - a.Wa), (cx + 90, H), (cx - 150, H - a.k * 0.4))
    g("uni0666", 0x666, six, center=True)

    def seven(a):
        a.c += diag((cx - 170, H), (cx - 20, 0), a.Wa)
        a.c += diag((cx + 170, H), (cx + 20, 0), a.Wa)
        a.c += poly((cx - 20 - a.Wa * 0.55, 1), (cx + 20 + a.Wa * 0.55, 1), (cx + 20, 60), (cx - 20, 60))
    g("uni0667", 0x667, seven)

    def eight(a):
        a.c += diag((cx - 170, 0), (cx - 20, H), a.Wa)
        a.c += diag((cx + 170, 0), (cx + 20, H), a.Wa)
        a.c += poly((cx - 20 - a.Wa * 0.55, H - 1), (cx + 20 + a.Wa * 0.55, H - 1), (cx + 20, H - 60), (cx - 20, H - 60))
    g("uni0668", 0x668, eight)

    def nine(a):
        width = a.Wa * 0.58
        outer = 62 + width
        bx, by = cx - 15, H - outer
        tail = width * 0.72
        right = bx + outer
        left = right - tail
        angle = 2 * math.pi - math.acos((left - bx) / outer)
        arc = [
            (bx + outer * math.cos(angle * i / 56),
             by + outer * math.sin(angle * i / 56), False)
            for i in range(1, 56)
        ]
        join = (left, by + outer * math.sin(angle), True)
        inner = Contour(ring(bx, by, 62, 62, 0, 0)[0].pts, hole=True)
        outer_contour = Contour(
            [(right, by, True), *arc, join, (left, 0, True), (right, 0, True)]
        )
        a.c = [inner, outer_contour]
    g("uni0669", 0x669, nine, center=True)
    return gl


def arabic_punct(P, latin_by):
    """Arabic comma and semicolon use the comma turned 180 degrees;
    the Arabic question mark is the Latin one mirrored."""
    gl = []
    c = latin_by["comma"]
    bx = bbox(c.contours)
    cx, cy = (bx[0] + bx[2]) / 2, 140
    turn = lambda cs: [Contour([(2 * cx - x, 2 * cy - y, on) for x, y, on in k.pts]) for k in cs]
    gl.append(Glyph("uni060C", 0x60C, c.adv, turn(c.contours)))
    a = A(P)
    a.dot(cx, X - P["dot"] * 1.3)
    gl.append(Glyph("uni061B", 0x61B, c.adv, turn(c.contours) + a.c))
    q = latin_by["question"]
    gl.append(Glyph("uni061F", 0x61F, q.adv, mirror_x(q.contours, q.adv / 2)))
    return gl


def _anchor(g, where, window=115):
    pts = [(x, y) for c in g.contours for x, y, on in c.pts]
    ax = g.anchors.get("ax")
    if ax is None:
        bx = bbox(g.contours)
        ax = (bx[0] + bx[2]) / 2
    near = [y for x, y in pts if abs(x - ax) < window] or [y for x, y in pts]
    if where == "top":
        return round(ax), round(max(near) + 55)
    return round(ax), round(min(min(near), 0) - 50)


def arabic_features(glyphs, fam, ligs, marks):
    init, medi, fina = [], [], []
    for base, forms in fam.items():
        for f, lst in (("init", init), ("medi", medi), ("fina", fina)):
            if f in forms:
                lst.append((base, forms[f].name))
    out = []
    for tag, lst in (("init", init), ("medi", medi), ("fina", fina)):
        body = "\n".join(f"    sub {a} by {b};" for a, b in lst)
        out.append(f"feature {tag} {{\n  script arab;\n  lookup {tag}_arab {{\n{body}\n  }} {tag}_arab;\n}} {tag};\n")
    lig_rules = []
    for alef, la in ligs.items():
        lig_rules.append(f"    sub uni0644.init {alef}.fina by {la['isol'].name};")
        lig_rules.append(f"    sub uni0644.medi {alef}.fina by {la['fina'].name};")
    out.append("feature rlig {\n  script arab;\n  lookup rlig_lamalef {\n    lookupflag IgnoreMarks;\n"
               + "\n".join(lig_rules) + "\n  } rlig_lamalef;\n} rlig;\n")

    # mark positioning
    tops = [m for m in marks if m.anchors["where"] == "top"]
    bots = [m for m in marks if m.anchors["where"] == "bottom"]
    mc = []
    mc.append(f"markClass [{' '.join(m.name for m in tops)}] <anchor 0 0> @MC_top;")
    mc.append(f"markClass [{' '.join(m.name for m in bots)}] <anchor 0 0> @MC_bottom;")
    bases = [g for g in glyphs if g.kind in ("base", "lig") and g.name.startswith("uni06") or
             (g.kind in ("base", "lig") and g.name.startswith("uni064") and g.contours)]
    seen = set()
    base_rules = []
    for g in glyphs:
        if g.kind not in ("base", "lig") or not g.contours or g.name in seen:
            continue
        if not (g.name.startswith("uni06") or g.name.startswith("uni0644_")):
            continue
        if g.name.startswith("uni066") or g.name.startswith("uni060") or g.name.startswith("uni061"):
            continue
        seen.add(g.name)
        tx, ty = _anchor(g, "top")
        bx_, by_ = _anchor(g, "bottom")
        base_rules.append(f"    pos base {g.name} <anchor {tx} {ty}> mark @MC_top <anchor {bx_} {by_}> mark @MC_bottom;")
    out.append("\n".join(mc) + "\n")
    out.append("feature mark {\n  script arab;\n  lookup mark_arab {\n" + "\n".join(base_rules) + "\n  } mark_arab;\n} mark;\n")
    mk = []
    for m in tops:
        mk.append(f"    pos mark {m.name} <anchor 0 {m.anchors['height'] + 45}> mark @MC_top;")
    for m in bots:
        mk.append(f"    pos mark {m.name} <anchor 0 {-m.anchors['height'] - 45}> mark @MC_bottom;")
    out.append("feature mkmk {\n  script arab;\n  lookup mkmk_arab {\n" + "\n".join(mk) + "\n  } mkmk_arab;\n} mkmk;\n")

    # GDEF
    base_names = [g.name for g in glyphs if g.kind == "base" and g.contours]
    lig_names = [g.name for g in glyphs if g.kind == "lig"]
    mark_names = [m.name for m in marks]
    out.append("@GDEF_base = [" + " ".join(base_names) + "];\n@GDEF_lig = [" + " ".join(lig_names) + "];\n@GDEF_mark = [" + " ".join(mark_names) + "];\n")
    out.append("table GDEF {\n  GlyphClassDef @GDEF_base, @GDEF_lig, @GDEF_mark, ;\n} GDEF;\n")
    return "\n".join(out)
