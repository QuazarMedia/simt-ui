"""Simt Arabic: marks, digits and punctuation.

Also the anchors and features that place the marks and join the forms.
"""
from __future__ import annotations

import math
from collections.abc import Mapping, Sequence

from arabic_base import A
from geom import Contour, bbox, mirror_x
from latin_base import CUT, FIGW, Glyph, X, centre_ink, oval_arc_path

Params = Mapping[str, object]
DIGIT = 620      # Arabic-Indic digits: shorter than the Latin figures, as alef is to cap


# ====================================================================== marks

def mark_glyphs(P: Params) -> list[Glyph]:
    """The harakat, the hamzas, madda and the dagger alef. Each is drawn on
    its anchor at (0, 0): above it for marks above, under it for marks below."""
    gl = []

    def mk(name: str, uni: int, a: A, where: str, height: float) -> None:
        g = Glyph(name, uni, 0, a.c, kind="mark")
        g.anchors["where"] = where
        g.anchors["height"] = round(height)
        gl.append(g)

    def pen() -> tuple[A, float]:
        a = A(P, letters=False)
        return a, a.v * 0.66

    def slash(a: A, w: float, y: float) -> None:
        a.line((-56, y), (56, y + 52), w=w, start=("cut", -CUT), end=("cut", -CUT))

    a, w = pen()
    slash(a, w, w / 2)
    mk("uni064E", 0x64E, a, "top", 52 + w)                       # fatha
    a, w = pen()
    slash(a, w, w / 2)
    slash(a, w, w / 2 + 92)
    mk("uni064B", 0x64B, a, "top", 144 + w)                      # fathatan
    a, w = pen()
    slash(a, w, -52 - w / 2)
    mk("uni0650", 0x650, a, "bottom", 52 + w)                    # kasra
    a, w = pen()
    slash(a, w, -52 - w / 2)
    slash(a, w, -144 - w / 2)
    mk("uni064D", 0x64D, a, "bottom", 144 + w)                   # kasratan

    def damma(a: A, w: float, x: float, s: float) -> float:
        """A small waw: its loop's counter fixed, so a heavier pen grows it.
        Returns its height."""
        r = 22 * s + w
        cx, cy = x + 14 * s, r + w + 12 * s
        a.oval(cx, cy, r, r, w=w)
        xa = cx + r - w / 2
        a.nodes([(xa, cy, -90), (xa - 16 * s, cy - r, 236), (x - 56 * s - w * 0.4, w / 2, 196)],
                w=w, end=("tilt", 0))
        return cy + r
    a, w = pen()
    mk("uni064F", 0x64F, a, "top", damma(a, w, 0, 1.0))         # damma
    a, w = pen()
    damma(a, w, -40 - w, 0.84)
    mk("uni064C", 0x64C, a, "top", damma(a, w, 40 + w, 0.84))  # dammatan

    a, w = pen()
    r = 46 + w / 2
    a.oval(0, r, r, r, w=w * 0.86)
    mk("uni0652", 0x652, a, "top", 2 * r)                        # sukun

    a, w = pen()
    w *= 0.85
    u = 16 + w * 0.6
    for x0 in (-2 * u, 0):
        a.nodes([(x0, a.top(60 + w), -90), (x0 + u, w / 2, 0), (x0 + 2 * u, a.top(60 + w), 90)],
                w=w, start=("cut", -CUT), end=("cut", -CUT))
    mk("uni0651", 0x651, a, "top", 60 + w)                       # shadda

    a, w = pen()
    a.hamza(0, 0, s=0.8)
    mk("uni0654", 0x654, a, "top", 0.8 * 140 + w / 2)            # hamza above
    a, w = pen()
    a.hamza(0, -0.8 * 140 - w / 2, s=0.8)
    mk("uni0655", 0x655, a, "bottom", 0.8 * 140 + w / 2)         # hamza below
    a, w = pen()
    a.madda(0, w / 2)
    mk("uni0653", 0x653, a, "top", 60 + w)                       # madda
    a, w = pen()
    a.v = w
    a.stem(0, 0, 170)
    mk("uni0670", 0x670, a, "top", 170)                          # dagger alef
    return gl


# ====================================================================== digits

def arabic_digits(P: Params) -> list[Glyph]:
    """Arabic-Indic digits, centred on the Latin figures' tabular advance."""
    gl = []
    adv = FIGW * P["sx"]
    T = DIGIT

    def g(name: str, uni: int, draw) -> None:
        a = A(P, letters=False)
        draw(a)
        a.c = centre_ink(a.c, adv)
        gl.append(Glyph(name, uni, round(adv), a.c))

    def zero(a: A) -> None:
        a.dot(0, T * 0.4, size=a.d * 1.05)

    def one(a: A) -> None:
        a.nodes([(-6, a.top(T), -84), (0, T * 0.5, -90), (0, 0, -90)], start=a.rise)

    def two(a: A) -> None:
        a.nodes([(0, 0, 90), (0, T * 0.62, 90), (60, T - a.h / 2 - 18, 22), (150, a.top(T) + 4, 40)],
                end=a.rise)

    def three(a: A) -> None:
        a.nodes([(0, 0, 90), (0, T * 0.62, 90), (40, T - a.h / 2 - 22, 30), (82, a.top(T - 70), 70)],
                end=a.rise)
        a.nodes([(78, T * 0.74, 30), (120, T - a.h / 2 - 22, 30), (170, a.top(T) + 4, 70)],
                end=a.rise)

    def four(a: A) -> None:
        # two bowls open to the right, meeting at one cusp
        waist = (70, T * 0.56)
        upper = a.spline([(150, T - a.h / 2 - 10, 160), (20, T - 120, 270), (waist[0], waist[1], -20)])
        lower = a.spline([(waist[0], waist[1], 205), (-20, T * 0.26, 270), (50, a.h / 2, 0),
                          (160, a.h / 2, 0)])
        a.stroke(a.chain(upper, lower), start=("tilt", 0))

    def five(a: A) -> None:
        ch = 200 - a.e * 0.6
        a.loop(0, ch / 2 + a.h, 118 - a.e * 0.6, ch, k=0.62)

    def six(a: A) -> None:
        a.stem(120, 0, T)
        a.nodes([(120, T - a.h / 2, 180), (0, T - a.h / 2 - 12, 200), (-30, T - 70, 220)],
                end=("tilt", 0))

    def seven(a: A) -> None:
        a.line((-150, a.top(T)), (0, a.h / 2), (150, a.top(T)), start=a.rise, end=a.rise)

    def eight(a: A) -> None:
        a.line((-150, a.h / 2), (0, T - a.h / 2), (150, a.h / 2), start=("cut", 0),
               end=("cut", 0))

    def nine(a: A) -> None:
        # one stroke: up the stem and once round the loop it carries
        rx, ry = 60 + a.v / 2, 52 + a.h / 2
        cx, cy = 0.0, T - ry - a.h / 2
        xs = cx + rx
        loop = oval_arc_path(cx, cy, rx, ry, 0, 368)
        a.stroke(a.chain(a.path((xs, 0)).L((xs, cy)), loop))

    for i, fn in enumerate((zero, one, two, three, four, five, six, seven, eight, nine)):
        g(f"uni066{i}", 0x660 + i, fn)
    return gl


# ====================================================================== punctuation

def arabic_punct(P: Params, latin_by: Mapping[str, Glyph]) -> list[Glyph]:
    """Arabic comma and semicolon use the comma turned 180 degrees;
    the Arabic question mark is the Latin one mirrored."""
    gl = []
    c = latin_by["comma"]
    bx = bbox(c.contours)
    cx, cy = (bx[0] + bx[2]) / 2, 140
    turn = lambda cs: [Contour([(2 * cx - x, 2 * cy - y, on) for x, y, on in k.pts]) for k in cs]
    gl.append(Glyph("uni060C", 0x60C, c.adv, turn(c.contours)))
    a = A(P, letters=False)
    a.dot(cx, X - P["dot"] * 0.8)
    gl.append(Glyph("uni061B", 0x61B, c.adv, turn(c.contours) + a.c))
    q = latin_by["question"]
    gl.append(Glyph("uni061F", 0x61F, q.adv, mirror_x(q.contours, q.adv / 2)))
    return gl


def _samples(g: Glyph) -> list[tuple[float, float]]:
    """Points along every segment of a glyph's outline, so a long line or a
    flat curve is seen along its length, not only at its ends."""
    out = []
    for c in g.contours:
        for seg in c.segments():
            pts = seg[1:]
            for i in range(12):
                t = i / 12
                if seg[0] == "L":
                    (x0, y0), (x1, y1) = pts
                    out.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
                else:
                    mt = 1 - t
                    k = (mt ** 3, 3 * mt * mt * t, 3 * mt * t * t, t ** 3)
                    out.append((sum(w * p[0] for w, p in zip(k, pts)),
                                sum(w * p[1] for w, p in zip(k, pts))))
    return out


def _anchor(g: Glyph, where: str, window: float = 115) -> tuple[int, int]:
    """Where a mark above or below sits on a base: clear of the ink found
    within `window` of the base's mark axis."""
    pts = _samples(g)
    ax = g.anchors.get("ax")
    if ax is None:
        bx = bbox(g.contours)
        ax = (bx[0] + bx[2]) / 2
    near = [y for x, y in pts if abs(x - ax) < window] or [y for x, y in pts]
    if where == "top":
        return round(ax), round(max(near) + 55)
    return round(ax), round(min(min(near), 0) - 50)


TAILS = ("uni0631", "uni0632", "uni0698", "uni0648", "uni0624")   # reh, zain, jeh, waw, waw hamza
TAIL_CLEAR = 40      # least room between a tail and the ink below the line after it


def _tail_kerning(fam: Mapping[str, Mapping[str, Glyph]],
                  ligs: Mapping[str, Mapping[str, Glyph]]) -> str:
    """Reh, zain, jeh and waw end in a tail under the line, and join nothing
    on the left: the letter after them starts a new word part, whose dots and
    bowls below would meet the tail. Open the pair just enough to clear it."""
    def below(g: Glyph) -> list[float]:
        return [x for x, y in _samples(g) if y < -40]

    after = [f[k] for f in fam.values() for k in ("isol", "init") if k in f]
    after += [la["isol"] for la in ligs.values()]
    rules = []
    for base in TAILS:
        for tail in (fam[base]["isol"], fam[base]["fina"]):
            xs = below(tail)
            if not xs:
                continue
            for g in after:
                ys = below(g)
                if not ys:
                    continue
                room = min(xs) - (max(ys) - g.adv)
                if room < TAIL_CLEAR:
                    # right to left: widen the tail's advance and move it into
                    # the new room, so the space opens on its left
                    k = math.ceil(TAIL_CLEAR - room)
                    rules.append(f"    pos {tail.name} {g.name} <{k} 0 {k} 0>;")
    if not rules:
        return ""
    return ("feature kern {\n  script arab;\n  lookup kern_arab {\n    lookupflag IgnoreMarks;\n"
            + "\n".join(rules) + "\n  } kern_arab;\n} kern;\n")


def arabic_features(glyphs: Sequence[Glyph], fam: Mapping[str, Mapping[str, Glyph]],
                    ligs: Mapping[str, Mapping[str, Glyph]], marks: Sequence[Glyph]) -> str:
    """The joining, lam-alef, mark and GDEF feature code for the Arabic."""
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
    mc.append(f"markClass [{' '.join(m.name for m in tops)}] <anchor 0 0> @MC_arab_top;")
    mc.append(f"markClass [{' '.join(m.name for m in bots)}] <anchor 0 0> @MC_arab_bottom;")
    bases = [g for g in glyphs if g.kind in ("base", "lig") and g.name.startswith("uni06") or
             (g.kind in ("base", "lig") and g.name.startswith("uni064") and g.contours)]
    # a base's top anchor clears its ink as far out as the widest mark above reaches
    reach = max((x1 - x0) / 2 for x0, _, x1, _ in (bbox(m.contours) for m in tops)) + 10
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
        tx, ty = _anchor(g, "top", max(115, reach))
        bx_, by_ = _anchor(g, "bottom")
        base_rules.append(f"    pos base {g.name} <anchor {tx} {ty}> mark @MC_arab_top <anchor {bx_} {by_}> mark @MC_arab_bottom;")
    out.append("\n".join(mc) + "\n")
    out.append(_tail_kerning(fam, ligs))
    out.append("feature mark {\n  script arab;\n  lookup mark_arab {\n" + "\n".join(base_rules) + "\n  } mark_arab;\n} mark;\n")
    mk = []
    for m in tops:
        mk.append(f"    pos mark {m.name} <anchor 0 {m.anchors['height'] + 45}> mark @MC_arab_top;")
    for m in bots:
        mk.append(f"    pos mark {m.name} <anchor 0 {-m.anchors['height'] - 45}> mark @MC_arab_bottom;")
    out.append("feature mkmk {\n  script arab;\n  lookup mkmk_arab {\n" + "\n".join(mk) + "\n  } mkmk_arab;\n} mkmk;\n")

    # GDEF
    base_names = [g.name for g in glyphs if g.kind == "base" and g.contours]
    lig_names = [g.name for g in glyphs if g.kind == "lig"]
    mark_names = [m.name for m in marks]
    out.append("@GDEF_base = [" + " ".join(base_names) + "];\n@GDEF_lig = [" + " ".join(lig_names) + "];\n@GDEF_mark = [" + " ".join(mark_names) + "];\n")
    out.append("table GDEF {\n  GlyphClassDef @GDEF_base, @GDEF_lig, @GDEF_mark, ;\n} GDEF;\n")
    return "\n".join(out)
