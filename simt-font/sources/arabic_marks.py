"""Simt Arabic: marks, digits and punctuation.

Also the anchors and features that place the marks and join the forms.
"""
from __future__ import annotations

import math
from collections.abc import Mapping, Sequence

from arabic_base import A
from geom import Contour, bbox, mirror_x
from latin_base import CUT, Glyph, X, centre_ink, closed_stroke, oval_arc_path

Params = Mapping[str, object]
DIGIT = 620      # Arabic-Indic digits: shorter than the Latin figures, as alef is to cap
DIGITW = 520     # their tabular advance (Regular; Bold scales with the weight)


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
    # tanwin: a bolder weight sets the second stroke further off, so the two stay apart
    t = 92 + a.e * 0.8
    a, w = pen()
    slash(a, w, w / 2)
    slash(a, w, w / 2 + t)
    mk("uni064B", 0x64B, a, "top", 52 + t + w)                   # fathatan
    a, w = pen()
    slash(a, w, -52 - w / 2)
    mk("uni0650", 0x650, a, "bottom", 52 + w)                    # kasra
    a, w = pen()
    slash(a, w, -52 - w / 2)
    slash(a, w, -52 - t - w / 2)
    mk("uni064D", 0x64D, a, "bottom", 52 + t + w)                # kasratan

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
    """Arabic-Indic digits on one tabular advance of their own.

    They share an advance so columns of figures align, but it is narrower
    than the Latin figures': ١ is one upright and ٠ a nuqta, and on the
    Latin advance a year such as ٢٠٢٦ fell apart into four marks. Each digit
    is drawn with the Arabic nib, its uprights cut at the bearing like alef,
    and a bolder weight widens the teeth and counters rather than closing
    them."""
    gl = []
    adv = DIGITW * P["sx"]
    T = DIGIT

    def g(name: str, uni: int, draw) -> None:
        a = A(P, letters=False)
        draw(a)
        a.c = centre_ink(a.c, adv)
        gl.append(Glyph(name, uni, round(adv), a.c))

    def zero(a: A) -> None:
        # the nuqta, at the height of the counters it stands beside
        a.dot(0, T * 0.36, size=a.d * 1.1)

    def one(a: A) -> None:
        a.stem(0, 0, T)

    def teeth(a: A, n: int) -> None:
        """An upright whose top is the first of n+1 teeth: the stroke leaves
        it below its cut, dips into a cup and rises to the next tooth, each
        a little lower than the one before."""
        u = 150 + a.e * 0.7         # a cup's width, centre to centre
        dip = 196 + a.e * 0.9       # how far a cup falls below the top
        a.stem(0, 0, T)
        x = 0.0
        parts = []
        for i in range(n):
            tip = T - 30 * (i + 1)
            bottom = (x + u * 0.5, T - dip, 0)
            if i == 0:
                start = (x, T - dip * 0.42, -24)
            else:
                start = (x, a.top(T - 30 * i), -64)
            parts.append(a.spline([start, bottom, (x + u, a.top(tip), 64)]))
            x += u
        a.stroke(a.chain(*parts), end=a.rise)

    def two(a: A) -> None:
        teeth(a, 1)

    def three(a: A) -> None:
        teeth(a, 2)

    def four(a: A) -> None:
        # two bowls open to the right, the upper the smaller. The upper ends
        # in a short tongue pointing right, and the lower leaves from inside
        # it, so the waist is one prong and not a cusp the nib cannot turn.
        e = a.e * 0.6
        yw = T * 0.55
        a.nodes([(150 + e, T - a.h / 2, 180), (22, T - 112, 270), (72, yw, 0), (112 + e, yw, 0)])
        a.nodes([(78, yw, 180), (-12 - e * 0.4, T * 0.27, 270), (60, a.h / 2, 0), (168 + e, a.h / 2, 0)])

    def five(a: A) -> None:
        # a drop: round at the foot, drawn up to a point at the top. The
        # upper half is taller and tauter than the lower, so the shape is
        # not the Latin o, and the counter keeps its room in Bold.
        w = a.W
        rx = 118 + a.e * 1.2
        yb = a.h / 2                       # centre line of the foot
        cy = yb + 124 + a.e * 0.8          # the widest point
        yt = T * 0.62 - a.h / 2 + a.e * 1.2  # centre line of the tip
        lower = oval_arc_path(0, cy, rx - w / 2, cy - yb, 180, 360, k=0.6)
        upper = oval_arc_path(0, cy, rx - w / 2, yt - cy, 0, 180, k=0.44)
        lower.segs += upper.segs
        lower.cur = upper.cur
        a.c += closed_stroke(lower, w, a.ratio)

    def six(a: A) -> None:
        # one stroke: the flag hooks up from the left, runs level into the
        # top of the upright and turns straight down it. Rising steeply and
        # then flattening, it is a hook and not the Latin 1's straight flag.
        x = 120 + a.e * 0.5
        flag = a.spline([(-56, T - 150, 72), (10, T - a.h / 2 - 4, 8), (x, T - a.h / 2, 0)])
        down = a.path((x, T - a.h / 2)).L((x, 0))
        a.stroke(a.chain(flag, down), start=("cut", -CUT))

    def seven(a: A) -> None:
        s = 128 + a.e * 0.5
        a.line((-s, a.top(T)), (0, a.h / 2), (s, a.top(T)), start=a.rise, end=a.rise)

    def eight(a: A) -> None:
        s = 128 + a.e * 0.5
        a.line((-s, a.h / 2), (0, T - a.h / 2), (s, a.h / 2), start=("cut", 0),
               end=("cut", 0))

    def nine(a: A) -> None:
        # one stroke: up the stem and once round the loop it carries, whose
        # counter is fixed so a bolder weight grows the loop
        rx, ry = 52 + a.v, 44 + a.h
        cx, cy = 0.0, T - ry
        xs = cx + rx - a.v / 2
        loop = oval_arc_path(cx, cy, rx - a.v / 2, ry - a.h / 2, 0, 368)
        a.stroke(a.chain(a.path((xs, 0)).L((xs, cy)), loop))

    for i, fn in enumerate((zero, one, two, three, four, five, six, seven, eight, nine)):
        g(f"uni066{i}", 0x660 + i, fn)
    return gl


# ====================================================================== punctuation

def arabic_punct(latin_by: Mapping[str, Glyph]) -> list[Glyph]:
    """The Arabic comma and semicolon are the Latin ones turned 180 degrees:
    the semicolon's dot stands on the baseline under its turned comma. The
    Arabic question mark is the Latin one mirrored."""
    gl = []

    def turned(g: Glyph, cy: float) -> list[Contour]:
        bx = bbox(g.contours)
        cx = (bx[0] + bx[2]) / 2
        return [Contour([(2 * cx - x, 2 * cy - y, on) for x, y, on in k.pts]) for k in g.contours]
    c, s = latin_by["comma"], latin_by["semicolon"]
    gl.append(Glyph("uni060C", 0x60C, c.adv, turned(c, 140)))
    gl.append(Glyph("uni061B", 0x61B, s.adv, turned(s, X / 2)))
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
    """The joining, lam-alef and mark feature code for the Arabic (its glyph
    classes are in the one GDEF table build.gdef writes for both scripts)."""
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

    return "\n".join(out)
