"""Simt Latin: accents, composed letters and the glyph list.

The drawings live in latin_lower, latin_upper, latin_figures, latin_signs and
latin_extended; the frame they share lives in latin_base. Accents are drawn
with the same nib and the same nuqta: the dieresis and the dot accent are
nuqtas, the acute and grave are wedges that thin toward the letter.
"""
import string
import unicodedata as _ud

from collections.abc import Callable, Iterable, Mapping, Sequence
from typing import Optional

from families import Design
from geom import Contour, bbox, flatten, shift
from latin_base import LATIN_CORE_CODEPOINTS, ZONE_NEAR, B, Glyph, rotated180, zones
from outline import finalize
from latin_extended import EXTENDED
from latin_figures import FIGURES
from latin_lower import LOWER
from latin_signs import SIGNS, comma_at
from latin_upper import CW, UPPER

# Air between a mark's ink and its base's advance on each side, and the gap
# between a base's top and the mark above it.
AIR = 10
GAP = 56

# A glyph's drawing: what a family's module gives in place of the shared one.
Drawing = Callable[[Mapping[str, object]], Glyph]
# The glyphs a family's module adds, made from the weight's values and every
# Latin glyph drawn before them, by name.
Addition = Callable[[Mapping[str, object], Mapping[str, Glyph]], list[Glyph]]


# ---------------------------------------------------------------- accents
# Drawn centred on x=0 with their base at y=0 (above marks) or their top at
# y=0 (below marks).

def _wedge(b, x0, x1, top=150):
    """The acute: a stroke rising from x0 to x1 that thins toward its foot."""
    p = b.path((x0, 0)).L((x1, top))
    b.stroke(p, b.light(0.9), start=("tilt", 0), end=("tilt", 0),
             profile=[(0.0, 0.66), (1.0, 1.0)])


def _acute(b):
    _wedge(b, -34, 40)


def _grave(b):
    _wedge(b, 34, -40)


def _chevron(b, up=True):
    """The circumflex (the caron turned): a bolder weight spreads and raises
    it, so the notch between its arms stays open. Its corner is blunt: a point
    would reach the letter under a caron."""
    half, h = 80 + 24 * b.heft, 120 + 20 * b.heft
    y0, y1 = (0, h) if up else (h, 0)
    p = b.path((-half, y0)).L((0, y1)).L((half, y0))
    b.stroke(p, b.light(0.84), start=("cut", 0), end=("cut", 0), miter_limit=1.0)


def _circ(b):
    _chevron(b, True)


def _caron(b):
    _chevron(b, False)


def _caron_alt(b):
    """The vertical caron of ď ľ ť Ľ: a raised comma, its top at y=0."""
    d = b.P["dot"]
    comma_at(b, 0, -b.point_h(d))


def _dier(b):
    d = b.P["dot"] * 0.92
    gap = (d + 72) / 2 / b.sx
    for x in (-gap, gap):
        b.dot(x, b.dot_y(d), d)


def _dot(b):
    b.dot(0, b.dot_y(b.P["dot"]))


def _ring(b):
    """The ring: drawn lighter than the other accents and grown in a bolder
    weight, so its counter stays a counter."""
    ry = 92 + 12 * b.heft
    b.oval(0, ry, 88 + 8 * b.heft, ry, w=b.light(0.72, 0.35))


def _tilde(b):
    """A wave as wide as the circumflex, its crests broad enough that the
    nib rounds the inside of each (a tighter crest creases there). A bolder
    weight widens and deepens it."""
    u, v = 1 + 0.12 * b.heft, 1 + 0.25 * b.heft
    nodes = [(-104, 24, 62), (-46, 84, 0), (46, 32, 0), (104, 92, 62)]
    p = b.spline([(x * u, y * v, a) for x, y, a in nodes], 1.15)
    b.stroke(p, b.light(0.8), start=("tilt", 0), end=("tilt", 0))


def _macron(b):
    b.bar(-86, 86, 0, b.light(0.92) * b.ratio)


def _macronbelow(b):
    h = b.light(0.92) * b.ratio
    b.bar(-86, 86, -h, h)


def _breve(b):
    """A bowl whose foot stands on the anchor; a bolder weight widens and
    deepens it, so its inside stays open."""
    w = b.light(0.8)
    half, top = 82 + 16 * b.heft, 118 + 22 * b.heft
    p = b.spline([(-half, top, -76), (0, w * b.ratio * 0.5625, 0), (half, top, 76)], 1.0)
    b.stroke(p, w, start=("cut", 0), end=("cut", 0))


def _hungar(b):
    _wedge(b, -96, -22)
    _wedge(b, 28, 102)


def _cedilla(b):
    p = b.spline([(0, 14, -90), (68, -112, -90), (-62, -204, 180)], 1.0)
    b.stroke(p, b.W * 0.78, end=("tilt", 0), profile=[(0.0, 1.0), (0.7, 1.0), (1.0, 0.6)])


def _ogonek(b, heading=-104):
    """Hangs from the baseline: its top is cut level at y=0, so attached to a
    letter it continues the letter's foot with no step (see _placement).
    heading: the angle at which it leaves that foot."""
    p = b.spline([(9, 0, heading), (-34, -118, -86), (52, -206, 8)], 1.0)
    b.stroke(p, b.W * 0.8, start=("cut", 0), end=("tilt", 0),
             profile=[(0.0, 1.0), (0.55, 1.0), (1.0, 0.5)])


def _comma(b):
    """The comma below, its top at y=0 so it hangs from the baseline."""
    d = b.P["dot"] * 0.9
    Q = dict(b.P)
    Q["dot"] = d
    c = B(Q)
    # clear of the round letters' overshoot below the baseline
    comma_at(c, 0, -c.point_h(d) - 44)
    b.c += c.c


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

# The marks under a letter that are drawn where they hang from it. Any other
# below mark has its top at y=0 and drops under the letter (see drop_under),
# as does one a module draws with anchors={"where": "bottom"}.
HUNG = {"cedillacomb", "commaaccentcomb", "ogonekcomb"}
BELOW = HUNG | {"macronbelowcomb"}

SPACING_ACCENTS = (
    ("dieresis", 0x00A8, _dier), ("macron", 0x00AF, _macron),
    ("acute", 0x00B4, _acute), ("cedilla", 0x00B8, _cedilla),
    ("circumflex", 0x02C6, _circ), ("caron", 0x02C7, _caron),
    ("breve", 0x02D8, _breve), ("dotaccent", 0x02D9, _dot),
    ("ring", 0x02DA, _ring), ("ogonek", 0x02DB, _ogonek),
    ("tilde", 0x02DC, _tilde), ("hungarumlaut", 0x02DD, _hungar),
)


def acc(P, name, uni, fn):
    b = B(P)
    fn(b)
    return Glyph(name, uni, 0, b.c, kind="accent")


def spacing_accent(P, name, uni, fn):
    """A spacing copy of a mark, standing where it would over an x-height
    letter (or hanging from the baseline, for the cedilla and the ogonek)."""
    g = acc(P, name, uni, fn)
    bb = bbox(g.contours)
    below = name in ("cedilla", "ogonek")
    g.contours = shift(g.contours, 60 - bb[0], 0 if below else P["design"].x_height + GAP)
    g.adv = round(bb[2] - bb[0] + 120)
    g.kind = "base"
    return g


# ---------------------------------------------------------------- names

_NAME_OVERRIDES = {
    0x00A0: "uni00A0", 0x00A2: "cent", 0x00A3: "sterling", 0x00A5: "yen",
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
    "̀": "grave", "́": "acute", "̂": "circumflex",
    "̃": "tilde", "̄": "macron", "̆": "breve",
    "̇": "dotaccent", "̈": "dieresis", "̊": "ring",
    "̋": "hungarumlaut", "̌": "caron", "̦": "commaaccent",
    "̧": "cedilla", "̨": "ogonek",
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


LATIN_FUNCS = LOWER + UPPER + FIGURES + SIGNS + EXTENDED


# ---------------------------------------------------------------- composing

# The cedilla of the Latvian and Livonian letters is drawn as a comma below
# (as a turned comma above on g, whose descender leaves no room under it).
COMMA_CEDILLA = set("GKLNRgklnr")


def ink_right_at(contours: Sequence[Contour], y: float) -> float:
    """The rightmost x of the ink on the horizontal line at height y."""
    xs = []
    for c in contours:
        pts = flatten(c, 24)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
            if (y0 > y) != (y1 > y):
                xs.append(x0 + (y - y0) * (x1 - x0) / (y1 - y0))
    return max(xs)


# Letters whose marks centre on the stem rather than on the ink.
STEM_CENTRED = ("I", "L", "l", "r", "f", "i", "dotlessi")


def stem_half(base: str, W: float) -> float:
    """Half the stem the mark centres on: capitals carry the capital nib."""
    return W * (CW if base.isupper() else 1) / 2


def _is_below(mark: Glyph) -> bool:
    return mark.name in BELOW or mark.anchors.get("where") == "bottom"


def drop_under(contours: Sequence[Contour]) -> int:
    """How far a mark drawn with its top at y=0 drops to stand GAP under a
    letter: under its descender, if it has one."""
    return round(min(0, bbox(contours)[1]) - GAP)


def _placement(bg, ag, base_char, base, P, accent):
    """Where a mark goes over (or under) a base, as (dx, dy)."""
    bx, ax = bbox(bg.contours), bbox(ag.contours)
    cx = (bx[0] + bx[2]) / 2
    if accent == "ogonekcomb":
        # the ogonek's outer edge continues the letter's rightmost foot
        return round(ink_right_at(bg.contours, 0.5) - ink_right_at(ag.contours, -0.5)), 0
    if base_char == "a" and not _is_below(ag):
        cx = bx[0] + (bx[2] - bx[0]) * 0.46
    elif base in STEM_CENTRED:
        cx = bx[0] + stem_half(base, P["W"])
    if accent == "caroncomb.alt":
        x = bx[2] + 34 - ax[0]
        top = {"t": P["design"].x_height + 120}.get(base_char, bx[3])
        return round(x), round(top)
    if _is_below(ag):
        return round(cx), 0 if accent in HUNG else drop_under(bg.contours)
    return round(cx), round(bx[3] + GAP)


def _clear_of_zones(ink: Sequence[Contour], dy: int, design: Design) -> int:
    """A mark's height nudged by a few units so that none of its points lands
    just off a zone: on one, or clear of it."""
    ys = {y for c in ink for _, y, on in c.pts if on}
    heights = zones(design)
    for d in (0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7):
        if all(abs(y + dy + d - z) > ZONE_NEAR or y + dy + d == z for y in ys for z in heights):
            return dy + d
    return dy


def mark_room(bg: Glyph, ag: Glyph, dx: int) -> tuple[int, int]:
    """(how far the base moves right, the advance) for a mark placed dx over
    it: a mark wider than a narrow letter widens the letter on both sides. The
    base moves right, and the mark keeps its place on the base, the same place
    the mark feature gives it in decomposed text."""
    ax = bbox(ag.contours)
    lead = max(0, round(AIR - ax[0] - dx))
    return lead, max(bg.adv + lead, round(lead + dx + ax[2] + AIR))


def merged(bg: Glyph, ag: Glyph, lead: int, dx: int, dy: int) -> list[Contour]:
    """The outline of a letter and the mark attached to it, the letter moved
    right by `lead`."""
    return shift(bg.contours, lead) + shift(ag.contours, lead + dx, dy)


def ligature(first: Glyph, second: Glyph, name: str, uni: int, overlap: float) -> Glyph:
    """Two letters merged into one outline: the second's stem side sits on the
    first's right side, `overlap` units in."""
    dx = round(bbox(first.contours)[2] - overlap - bbox(second.contours)[0])
    return Glyph(name, uni, dx + second.adv, first.contours + shift(second.contours, dx))


def _marks(by: Mapping[str, Glyph]) -> dict[str, str]:
    """The name of each drawn mark, by its combining character."""
    return {chr(g.uni[0]): g.name for g in by.values() if g.kind == "accent" and g.uni}


def _parts(cp: int, marks: Mapping[str, str]) -> Optional[tuple[str, str]]:
    """The letter and the mark's name that compose a code point, if they do."""
    decomposed = _ud.normalize("NFD", chr(cp))
    if len(decomposed) != 2 or decomposed[0] not in string.ascii_letters:
        return None
    base_char, mark = decomposed
    return (base_char, marks[mark]) if mark in marks else None


def compose(P: Mapping[str, object], by: Mapping[str, Glyph],
            codepoints: Iterable[int]) -> list[Glyph]:
    """The letters of `codepoints`, in that order, each composed from a letter
    and a mark found in `by`, the glyphs drawn so far by name. A module that
    brings a mark of its own hands it over in `by`."""
    marks = _marks(by)
    comps = []
    W = P["W"]
    design = P["design"]
    for cp in codepoints:
        parts = _parts(cp, marks)
        if parts is None:
            raise ValueError(f"U+{cp:04X} is not a letter and a drawn mark")
        base_char, accent = parts
        ch = chr(cp)
        if accent == "cedillacomb" and base_char in COMMA_CEDILLA:
            accent = "commaaccentcomb"
        if accent == "caroncomb" and base_char in "dltL":
            accent = "caroncomb.alt"
        base = base_char
        if base_char == "i" and not _is_below(by[accent]):
            base = "dotlessi"
        bg, ag = by[base], by[accent]
        if base_char == "g" and accent == "commaaccentcomb":
            # a turned comma above the g
            ab = bbox(ag.contours)
            turned = rotated180(ag.contours, (ab[0] + ab[2]) / 2, (ab[1] + ab[3]) / 2)
            tb = bbox(turned)
            bx = bbox(bg.contours)
            cx = bx[0] + (bx[2] - bx[0]) * 0.5
            ink = bg.contours + shift(turned, cx - (tb[0] + tb[2]) / 2, bx[3] + GAP - tb[1])
            comps.append(Glyph(_name_for(ch), cp, bg.adv, ink))
            continue
        dx, dy = _placement(bg, ag, base_char, base, P, accent)
        attached = accent in ("cedillacomb", "ogonekcomb")
        # a mark that stays a piece of its own is put on the zones where it is
        # drawn, before it is moved: its points are read there as well
        built = [] if attached else finalize(ag.contours, zones(design))
        dy = _clear_of_zones([*ag.contours, *built], dy, design)
        lead, adv = mark_room(bg, ag, dx)
        if attached:
            # attached marks are merged into the letter's own outline
            comps.append(Glyph(_name_for(ch), cp, adv, merged(bg, ag, lead, dx, dy)))
            if base_char == "i":
                # the soft-dotted į loses its dot under a mark above (ccmp):
                # ı's own ink takes the ogonek on its own foot
                dl = by["dotlessi"]
                ddx, _ = _placement(dl, ag, base_char, "dotlessi", P, accent)
                comps.append(Glyph("iogonek.dotless", None, max(dl.adv + lead, adv),
                                   merged(dl, ag, lead, ddx, dy)))
        else:
            comps.append(Glyph(_name_for(ch), cp, adv,
                               components=[(base, lead, 0), (accent, lead + dx, dy)]))
    return comps


def build_latin(P: Mapping[str, object], own: Mapping[str, Drawing] = {},
                more: Sequence[Addition] = ()) -> list[Glyph]:
    """Every Latin glyph of a weight. own: a family's drawings by glyph name,
    taken in place of the shared ones before anything is composed from them,
    so a replaced letter carries into its accented forms. more: what a
    family's modules add, in order, after the shared glyphs."""
    unused = set(own)

    def drawn(g: Glyph) -> Glyph:
        if g.name not in own:
            return g
        unused.discard(g.name)
        replacement = own[g.name](P)
        if replacement.name != g.name:
            raise ValueError(f"the drawing for {g.name} made {replacement.name}")
        return replacement

    glyphs = [drawn(f(P)) for f in LATIN_FUNCS]
    marks = [acc(P, name, u, fn) for name, (u, fn) in ACCENTS.items()]
    marks.append(acc(P, "caroncomb.alt", None, _caron_alt))
    marks = [drawn(m) for m in marks]
    for m in marks:
        # placed from their final outline, so the offsets below are exact
        m.contours = finalize(m.contours, ())
    glyphs += marks
    for name, u, fn in SPACING_ACCENTS:
        glyphs.append(drawn(spacing_accent(P, name, u, fn)))
    by = {g.name: g for g in glyphs}

    W = P["W"]
    marks_by_char = _marks(by)
    comps = compose(P, by, [cp for cp in sorted(LATIN_CORE_CODEPOINTS)
                            if _parts(cp, marks_by_char)])
    # ligated vowels (Æ is drawn whole, in latin_upper)
    comps.append(ligature(by["o"], by["e"], "oe", 0x153, W))
    comps.append(ligature(by["a"], by["e"], "ae", 0xE6, W))
    comps.append(ligature(by["O"], by["E"], "OE", 0x152, W * 1.06))
    glyphs += [drawn(g) for g in comps]
    if unused:
        raise ValueError(f"no Latin glyph named {', '.join(sorted(unused))}")
    by = {g.name: g for g in glyphs}
    for add in more:
        added = add(P, by)
        glyphs += added
        by.update((g.name, g) for g in added)
    covered = {u for g in glyphs for u in g.uni}
    missing = LATIN_CORE_CODEPOINTS - covered
    if missing:
        raise ValueError(
            "GF_Latin_Core is missing: "
            + ", ".join(f"U+{cp:04X}" for cp in sorted(missing))
        )
    return glyphs
