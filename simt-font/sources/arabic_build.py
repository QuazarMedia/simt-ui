"""Simt Arabic: every glyph and feature, put together.

`arabic` draws the letters, `arabic_extra` the rest of Google Fonts' Arabic
Core, `arabic_marks` the marks, digits and features.
"""
from __future__ import annotations

from collections.abc import Callable, Mapping
from types import ModuleType, SimpleNamespace
from typing import Optional

from arabic import (FORMS, Forms, Params, ain_family, alef_family, beh_family, dal_family, feh_family,
                    hah_family, hamza_glyph, heh_family, kaf_family, lam_alef, lam_family,
                    meem_family, noon_family, reh_family, seen_family, tatweel, waw_family,
                    yeh_family)
from arabic_base import A, overlap
from arabic_extra import (arabic_signs, dotted_circle, extra_marks, heh_goal, heh_two_eyed,
                          persian_digits, yeh_barree)
from arabic_loops import sad_family, tah_family
from arabic_marks import arabic_digits, arabic_features, arabic_punct, mark_glyphs
from latin_base import Glyph


# Every drawing a family's module may replace, by its name.
DRAWINGS = {fn.__name__: fn for fn in (
    ain_family, alef_family, beh_family, dal_family, feh_family, hah_family, heh_family,
    heh_goal, heh_two_eyed, kaf_family, lam_alef, lam_family, meem_family, noon_family,
    reh_family, sad_family, seen_family, tah_family, waw_family, yeh_barree, yeh_family,
    hamza_glyph, tatweel, dotted_circle, mark_glyphs, extra_marks, arabic_digits,
    persian_digits, arabic_punct, arabic_signs)}


def drawings(own: Mapping[str, Callable[..., object]]) -> SimpleNamespace:
    """The Arabic drawings, a family's own taken in place of the shared ones."""
    unknown = own.keys() - DRAWINGS.keys()
    if unknown:
        raise ValueError(f"no Arabic drawing named {', '.join(sorted(unknown))}")
    return SimpleNamespace(**{**DRAWINGS, **own})


def letter_families(P: Params, draw: SimpleNamespace) -> dict[str, Forms]:
    """Every joining letter's forms, by the name of its isolated glyph."""
    heh = draw.heh_family(P)
    families = (
        draw.beh_family(P, "uni0628", 1, True, 0x628),
        draw.beh_family(P, "uni062A", 2, False, 0x62A),
        draw.beh_family(P, "uni062B", 3, False, 0x62B),
        draw.beh_family(P, "uni067E", 3, True, 0x67E),
        draw.beh_family(P, "uni066E", 0, False, 0x66E),              # dotless beh
        draw.beh_family(P, "uni0679", 0, False, 0x679, tah=True),    # tteh
        draw.noon_family(P, "uni0646", 0x646),
        draw.noon_family(P, "uni06BA", 0x6BA, dot=False),            # noon ghunna
        draw.yeh_family(P, "uni064A", 0x64A),
        draw.yeh_family(P, "uni0649", 0x649, n_joined=0, n_alone=0),
        draw.yeh_family(P, "uni0626", 0x626, n_joined=0, n_alone=0, hamza=True),
        draw.yeh_family(P, "uni06CC", 0x6CC, n_alone=0),     # Farsi yeh: dotted only when joined on
        draw.yeh_barree(P),
        draw.hah_family(P, "uni062C", 0x62C, "below"),
        draw.hah_family(P, "uni062D", 0x62D),
        draw.hah_family(P, "uni062E", 0x62E, "above"),
        draw.hah_family(P, "uni0686", 0x686, "three"),
        draw.dal_family(P, "uni062F", 0x62F),
        draw.dal_family(P, "uni0630", 0x630, dot=True),
        draw.dal_family(P, "uni0688", 0x688, tah=True),              # ddal
        draw.reh_family(P, "uni0631", 0x631),
        draw.reh_family(P, "uni0632", 0x632, 1),
        draw.reh_family(P, "uni0698", 0x698, 3),
        draw.reh_family(P, "uni0691", 0x691, tah=True),              # rreh
        draw.seen_family(P, "uni0633", 0x633),
        draw.seen_family(P, "uni0634", 0x634, dots3=True),
        draw.sad_family(P, "uni0635", 0x635),
        draw.sad_family(P, "uni0636", 0x636, dot=True),
        draw.tah_family(P, "uni0637", 0x637),
        draw.tah_family(P, "uni0638", 0x638, dot=True),
        draw.ain_family(P, "uni0639", 0x639),
        draw.ain_family(P, "uni063A", 0x63A, dot=True),
        draw.feh_family(P, "uni0641", 0x641),
        draw.feh_family(P, "uni06A1", 0x6A1, dotted=False),          # dotless feh
        draw.feh_family(P, "uni0642", 0x642, qaf=True),
        draw.feh_family(P, "uni066F", 0x66F, qaf=True, dotted=False),    # dotless qaf
        draw.kaf_family(P, "uni0643", 0x643),
        draw.kaf_family(P, "uni06A9", 0x6A9, keheh=True),
        draw.kaf_family(P, "uni06AF", 0x6AF, keheh=True, gaf=True),
        draw.kaf_family(P, "uni0763", 0x763, keheh=True, dots3=True),    # the Moroccan gaf
        draw.lam_family(P),
        draw.meem_family(P),
        heh,
        draw.heh_family(P, "uni0629", 0x629, marbuta=True),
        draw.heh_goal(P, heh),
        draw.heh_two_eyed(P),
        draw.waw_family(P),
        draw.waw_family(P, "uni0624", 0x624, hamza=True),
        draw.alef_family(P),
        draw.alef_family(P, "uni0623", 0x623, "hamza_above"),
        draw.alef_family(P, "uni0625", 0x625, "hamza_below"),
        draw.alef_family(P, "uni0622", 0x622, "madda"),
        draw.alef_family(P, "uni0671", 0x671, "wasla"),
    )
    return {forms["isol"].name: forms for forms in families}


def build_arabic(P: Params, latin_by: Mapping[str, Glyph],
                 own: Mapping[str, Callable[..., object]] = {},
                 more: Optional[ModuleType] = None) -> tuple[list[Glyph], str]:
    """The Arabic glyphs in glyph order, and their feature code. latin_by: the
    Latin glyphs some signs are made from. own: a family's drawings by name.
    more: the module that adds a family's joining letters, `letters(P, draw)`,
    and signs, `signs(P, latin_by)`."""
    draw = drawings(own)
    joining = [*letter_families(P, draw).values(), *(more.letters(P, draw) if more else ())]
    fam = {forms["isol"].name: forms for forms in joining}
    h = A(P).join_h
    letters: list[Glyph] = []
    for forms in joining:
        for f in FORMS:
            if f in forms:
                overlap(forms[f], f in ("init", "medi"), f in ("medi", "fina"), h)
                letters.append(forms[f])
    ligs = {}
    for alef, mark in (("uni0627", None), ("uni0623", "hamza_above"), ("uni0625", "hamza_below"),
                       ("uni0622", "madda"), ("uni0671", "wasla")):
        la = draw.lam_alef(P, alef, mark)
        ligs[alef] = la
        overlap(la["fina"], False, True, h)
        letters += [la["isol"], la["fina"]]
    letters.append(draw.hamza_glyph(P))
    tw = draw.tatweel(P)
    overlap(tw, True, True, h)
    letters.append(tw)
    circle = draw.dotted_circle(P)
    marks = draw.mark_glyphs(P) + draw.extra_marks(P)
    digits = draw.arabic_digits(P)
    others = (digits + draw.persian_digits(P, {g.name: g for g in digits})
              + draw.arabic_punct(P, latin_by) + draw.arabic_signs(P, latin_by)
              + (more.signs(P, latin_by) if more else []))
    return (letters + marks + others + [circle],
            arabic_features(letters + [circle], fam, ligs, marks))
