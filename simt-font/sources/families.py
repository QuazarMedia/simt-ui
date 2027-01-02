"""The Simt families: one record each, which the drawing, the build and the
gates all read.

Every family is drawn by the same code. A record says where it differs: the
values a drawing reads, the nib of each weight, the modules that hold the
shapes only that family has, and the modules that add characters to it. Only
the standard library is imported here, because check-integrity.py and
check_release.py run without fontTools.
"""
from __future__ import annotations

import argparse
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class Design:
    """What a drawing reads from the family it is drawing."""

    cut: float                  # bearing cut, degrees above horizontal
    x_height: int
    ascender: int
    descender: int
    join_pen: float             # pen where an arch or bowl leaves its stem
    tail_tip_pen: float         # pen at the tip of the g, j and y tails
    foot_tip_pen: float         # pen at the end of the l and t feet
    g_tail_reach: int           # from the g's stem to its tail's tip
    g_tail_rise: int            # how far that tip rises from the tail's floor
    l_foot_reach: int           # from the stem to the end of the foot
    t_foot_reach: int
    arabic_vertical: float      # Arabic vertical stroke, against the Latin stem
    arabic_horizontal: float    # Arabic horizontal stroke over its vertical
    arabic_dot: float           # Arabic nuqta, against the Latin dot
    arabic_dot_air: int         # least air between two nuqtas, in font units
    arabic_three_dots: float    # how much of the added weight each of three nuqtas gives up
    arabic_three_dots_room: int  # how much further a joined kaf's arm stands to clear three nuqtas
    arabic_hamza: float         # a hamza over or under a letter, against its first drawn size
    arabic_kaf_hamza: float     # the one inside kaf, against its own
    arabic_yeh_hamza: float     # the one inside yeh's bowl, against its own
    arabic_hamza_growth: float  # how much of the stem's growth every such size follows
    arabic_hamza_least: float   # least height over or under a letter, against the alef's
    arabic_inside_hamza_least: float  # least height inside a letter likewise
    arabic_body: int            # the frame's height: where `arabic_base.TOOTH` is set, font units
    arabic_teeth: float         # the share of the frame the short uprights and tips take
    arabic_bowl: int            # bottom of the noon, lam, seen, sad and qaf bowls, font units
    arabic_side: float          # room beside an Arabic upright, against the straight sidebearing
    arabic_width: float         # Arabic drawing's width against its height


Weights = Mapping[str, Mapping[str, object]]
Groups = tuple[tuple[str, str], ...]     # (kind, its characters)

# The web font formats of every face, in the order a page should offer them.
WEB_FLAVORS = ("woff2", "woff")


@dataclass(frozen=True)
class Family:
    id: str                     # PostScript family name and file stem
    name: str
    version: str
    design: Design
    weights: Weights            # style -> the values its drawings take
    latin: Optional[str]        # module of its own Latin drawings
    arabic: Optional[str]       # module of its own Arabic drawings
    more_latin: tuple[str, ...]  # modules that add Latin characters, in glyph order
    more_arabic: Optional[str]  # module that adds Arabic letters and signs
    added: Groups               # the characters those modules add, by kind
    marked_zero: bool           # whether the zero carries a dot the O lacks
    sheet_prefix: str           # begins the preview sheets every family has

    @property
    def styles(self) -> tuple[str, ...]:
        return tuple(self.weights)

    @property
    def modules(self) -> tuple[str, ...]:
        """The modules that hold this family's own drawings and added characters."""
        named = (self.latin, self.arabic, *self.more_latin, self.more_arabic)
        return tuple(m for m in named if m)

    @property
    def added_codepoints(self) -> frozenset[int]:
        """Every code point of `added`."""
        return frozenset(ord(ch) for _, characters in self.added for ch in characters)

    def params(self, style: str) -> dict[str, object]:
        """What the drawings of a weight are handed."""
        return {**self.weights[style], "design": self.design}


# One nib per weight: W is a vertical stem, H a horizontal stroke. sx widens
# a bolder design so its counters keep their room. sp is the spacing table:
# the sidebearing of a straight, round, diagonal or terminal side. Medium
# stands on the line from Regular to Bold, a third of the way as 500 is
# between 400 and 700, and SemiBold two thirds, rounded so that shared advances
# are whole units and the dot is an even number wider than the stem it is
# centred on: half a unit there rounds two ways and leaves a nick in the j.
# SemiBold's nib is a unit or two off its two thirds, W=122 and H=100, which
# leave slivers in the joins of the braces, ٢ and ٣ and a ripple in ª.
# Light goes the other way from Regular: a thinner nib in a slightly narrower
# design with more air around it.
SIMT_FONT = Family(
    id="SimtFont",
    name="Simt Font",
    version="2.303",
    design=Design(
        cut=22, x_height=520, ascender=750, descender=-220,
        join_pen=0.4, tail_tip_pen=0.42, foot_tip_pen=0.78,
        g_tail_reach=300, g_tail_rise=14, l_foot_reach=175, t_foot_reach=195,
        arabic_vertical=0.86, arabic_horizontal=1.08, arabic_dot=0.9, arabic_dot_air=0,
        arabic_three_dots=0.0, arabic_three_dots_room=40,
        arabic_hamza=1.0, arabic_kaf_hamza=1.0, arabic_yeh_hamza=1.0,
        arabic_hamza_growth=0.2, arabic_hamza_least=0.17, arabic_inside_hamza_least=0.15,
        arabic_body=580, arabic_teeth=1.0, arabic_bowl=-250, arabic_side=0.75, arabic_width=1.2,
    ),
    weights={
        "Light": dict(W=62, H=52, dot=78, sx=0.98, wght=300, g=20, k=50,
                      sp=dict(S=64, O=43, V=14, T=33)),
        "Regular": dict(W=86, H=72, dot=100, sx=1.0, wght=400, g=22, k=62,
                        sp=dict(S=60, O=40, V=12, T=30)),
        "Medium": dict(W=104, H=86, dot=116, sx=1.024, wght=500, g=23, k=71,
                       sp=dict(S=57, O=38, V=11, T=28)),
        "SemiBold": dict(W=120, H=101, dot=134, sx=1.047, wght=600, g=25, k=79,
                         sp=dict(S=55, O=36, V=9, T=26)),
        "Bold": dict(W=140, H=114, dot=150, sx=1.07, wght=700, g=26, k=88,
                     sp=dict(S=52, O=34, V=8, T=24)),
    },
    latin=None,
    arabic=None,
    more_latin=(),
    more_arabic=None,
    added=(),
    marked_zero=True,
    sheet_prefix="",
)

# The characters Simt Display and Simt Text have beyond Simt Font's.
PAIR_MORE_LATIN = ("more_arrows", "more_math", "more_figures", "more_signs", "more_letters",
                   "more_shapes")
PAIR_MORE_ARABIC = "more_arabic"
# What those modules draw, by kind. check-integrity.py holds the committed fonts to
# it, so that no build loses one unnoticed, and preview_sheets.py shows it.
PAIR_ADDED = (
    ("Arrows", "←↑→↓↔↕↖↗↘↙⇐⇑⇒⇓⇔↩↪↵"),
    ("Mathematics and primes", "±≤≥≠≈≡¬∞√∑∏∂∫∅∆ΔΩ\u2126µμπ‰‱′″‴"),
    ("Small figures and fractions", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻₀₁₂₃₄₅₆₇₈₉₊₋½⅓⅔¼¾⅛⅜⅝⅞⁄∕№"),
    ("Currencies and text signs",
     "ƒ₺₽₿₪₩₦₫₴₱₸₼₾\u20c1†‡¦¤℠℗‐‑‒―"
     # the soft hyphen and the spaces
     "\u00ad\u2002\u2003\u2007\u2009\u200a\u202f"),
    ("Letters, Latin and Arabic",
     # Latin Extended-A; Ŋ ŋ (U+014A, U+014B) were drawn already
     "".join(map(chr, (*range(0x100, 0x14A), *range(0x14C, 0x180))))
     + "ḤḥṢṣḌḍṬṭẒẓḎḏṮṯẖʾʿ\u0323ڤڨڭ﷼؋"
     # the direction controls
     + "\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069"),
    ("Shapes and keys", "●○■□▲▼◀▶◆◇★☆☐☑✓✗⌘⌥⌃⇧⌫⏎⇥⎋"),
)

# For headings: a steeper cut, fine tail tips and tighter spacing. Its Arabic,
# like Simt Text's, has a lower frame than Simt Font's and uprights under it.
SIMT_DISPLAY = Family(
    id="SimtDisplay",
    name="Simt Display",
    version="1.103",
    design=Design(
        cut=30, x_height=520, ascender=750, descender=-220,
        join_pen=0.4, tail_tip_pen=0.16, foot_tip_pen=0.42,
        g_tail_reach=372, g_tail_rise=14, l_foot_reach=214, t_foot_reach=236,
        arabic_vertical=0.8, arabic_horizontal=1.2, arabic_dot=1.0, arabic_dot_air=0,
        arabic_three_dots=0.8, arabic_three_dots_room=80,
        arabic_hamza=1.26, arabic_kaf_hamza=1.85, arabic_yeh_hamza=1.46,
        arabic_hamza_growth=0.0, arabic_hamza_least=0.25, arabic_inside_hamza_least=0.28,
        arabic_body=508, arabic_teeth=0.8, arabic_bowl=-212, arabic_side=1.1, arabic_width=1.2,
    ),
    weights={
        "Regular": dict(W=86, H=60, dot=108, sx=1.0, wght=400, g=22, k=62,
                        sp=dict(S=50, O=30, V=6, T=22)),
        "SemiBold": dict(W=120, H=82, dot=142, sx=1.06, wght=600, g=25, k=79,
                         sp=dict(S=45, O=26, V=3, T=18)),
        "Bold": dict(W=140, H=94, dot=160, sx=1.09, wght=700, g=26, k=88,
                     sp=dict(S=42, O=24, V=2, T=16)),
    },
    latin="display_latin",
    arabic="display_arabic",
    more_latin=PAIR_MORE_LATIN,
    more_arabic=PAIR_MORE_ARABIC,
    added=PAIR_ADDED,
    marked_zero=True,
    sheet_prefix="SimtDisplay-",
)

# For small text: a shallow cut, a taller x-height, low contrast and open air.
SIMT_TEXT = Family(
    id="SimtText",
    name="Simt Text",
    version="1.103",
    design=Design(
        cut=9, x_height=540, ascender=756, descender=-224,
        join_pen=0.56, tail_tip_pen=0.86, foot_tip_pen=0.78,
        g_tail_reach=318, g_tail_rise=34, l_foot_reach=175, t_foot_reach=195,
        arabic_vertical=0.86, arabic_horizontal=1.0, arabic_dot=0.98, arabic_dot_air=57,
        arabic_three_dots=0.2, arabic_three_dots_room=80,
        arabic_hamza=1.36, arabic_kaf_hamza=1.9, arabic_yeh_hamza=1.56,
        arabic_hamza_growth=0.0, arabic_hamza_least=0.25, arabic_inside_hamza_least=0.28,
        arabic_body=508, arabic_teeth=0.8, arabic_bowl=-212, arabic_side=0.85, arabic_width=1.3,
    ),
    weights={
        "Regular": dict(W=86, H=76, dot=112, sx=1.03, wght=400, g=22, k=62,
                        sp=dict(S=73, O=52, V=22, T=38)),
        "Medium": dict(W=104, H=88, dot=126, sx=1.052, wght=500, g=23, k=71,
                       sp=dict(S=70, O=50, V=20, T=36)),
        "SemiBold": dict(W=120, H=101, dot=140, sx=1.075, wght=600, g=25, k=79,
                         sp=dict(S=67, O=47, V=18, T=34)),
        "Bold": dict(W=140, H=114, dot=156, sx=1.1, wght=700, g=26, k=88,
                     sp=dict(S=64, O=44, V=17, T=32)),
    },
    latin="text_latin",
    arabic="text_arabic",
    more_latin=PAIR_MORE_LATIN,
    more_arabic=PAIR_MORE_ARABIC,
    added=PAIR_ADDED,
    marked_zero=False,
    sheet_prefix="SimtText-",
)

FAMILIES = {f.id: f for f in (SIMT_FONT, SIMT_DISPLAY, SIMT_TEXT)}


def family(family_id: str) -> Family:
    """The record of a family, by its id."""
    if family_id not in FAMILIES:
        raise ValueError(f"unknown family {family_id!r}; choose from {', '.join(FAMILIES)}")
    return FAMILIES[family_id]


def _family_argument(value: str) -> Family:
    try:
        return family(value)
    except ValueError as error:
        raise argparse.ArgumentTypeError(str(error)) from None


def add_family_option(parser: argparse.ArgumentParser) -> None:
    """The `--family` option every build and gate script takes."""
    parser.add_argument("--family", dest="families", action="append", type=_family_argument,
                        metavar="ID", help=f"one of {', '.join(FAMILIES)}; repeat for several "
                        "(default: every family)")


def chosen_families(args: argparse.Namespace) -> Sequence[Family]:
    """The families named by `--family`, or every one."""
    return args.families or tuple(FAMILIES.values())
