"""Simt Sextant: Latin glyphs.

Accents, composed letters and the glyph list. The drawings live in latin_lower,
latin_upper and latin_signs; the frame they share lives in latin_base.
"""
from geom import bbox, shift
from latin_base import B, Glyph, LATIN_CORE_CODEPOINTS
from latin_lower import (g_a, g_b, g_c, g_d, g_dotless, g_e, g_f, g_g, g_h, g_i, g_j,
                         g_k, g_l, g_m, g_n, g_o, g_p, g_q, g_r, g_s, g_t, g_u, g_v,
                         g_w, g_x, g_y, g_z)
from latin_upper import (g_A, g_B, g_C, g_D, g_Dcroat, g_E, g_Eng, g_Eth, g_F, g_G,
                         g_Germandbls, g_H, g_Hbar, g_I, g_J, g_K, g_L, g_Lslash, g_M,
                         g_N, g_O, g_Oslash, g_P, g_Q, g_R, g_S, g_T, g_Thorn, g_U, g_V,
                         g_W, g_X, g_Y, g_Z, g_dcroat, g_eng, g_eth, g_germandbls,
                         g_hbar, g_jdotless, g_lslash, g_ordfeminine, g_ordmasculine,
                         g_oslash, g_thorn)
from latin_signs import (g_ampersand, g_apostrophemod, g_asciicircum, g_asciitilde,
                         g_asterisk, g_at, g_backslash, g_bar, g_brace, g_braceright,
                         g_bracket, g_bracketright, g_bullet, g_cent, g_colon, g_comma,
                         g_copyright, g_degree, g_divide, g_dollar, g_eight, g_ellipsis,
                         g_emdash, g_endash, g_equal, g_euro, g_exclam, g_exclamdown,
                         g_five, g_four, g_grave, g_greater, g_guil, g_guilright,
                         g_guilsinglleft, g_guilsinglright, g_hyphen, g_less, g_minus,
                         g_multiply, g_nbsp, g_nine, g_numbersign, g_one, g_paragraph,
                         g_paren, g_parenright, g_percent, g_period, g_periodcentered,
                         g_plus, g_question, g_questiondown, g_quotedbl, g_quotedblbase,
                         g_quotedblleft, g_quotedblright, g_quoteleft, g_quoteright,
                         g_quotesinglbase, g_quotesingle, g_registered, g_section,
                         g_semicolon, g_seven, g_six, g_slash, g_space, g_sterling,
                         g_three, g_trademark, g_two, g_underscore, g_yen, g_zero)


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
