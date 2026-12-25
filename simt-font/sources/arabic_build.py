"""Simt Arabic: every glyph and feature, put together.

`arabic` draws the letters, `arabic_extra` the rest of Google Fonts' Arabic
Core, `arabic_marks` the marks, digits and features.
"""
from __future__ import annotations

import latin
from arabic import (FORMS, Forms, Params, ain_family, alef_family, beh_family, dal_family, feh_family,
                    hah_family, hamza_glyph, heh_family, kaf_family, lam_alef, lam_family,
                    meem_family, noon_family, reh_family, sad_family, seen_family, tah_family,
                    tatweel, waw_family, yeh_family)
from arabic_base import A, overlap
from arabic_extra import (arabic_signs, dotted_circle, extra_marks, heh_goal, heh_two_eyed,
                          persian_digits, yeh_barree)
from arabic_marks import arabic_digits, arabic_features, arabic_punct, mark_glyphs
from latin_base import Glyph


def letter_families(P: Params) -> dict[str, Forms]:
    """Every joining letter's forms, by the name of its isolated glyph."""
    heh = heh_family(P)
    families = (
        beh_family(P, "uni0628", 1, True, 0x628),
        beh_family(P, "uni062A", 2, False, 0x62A),
        beh_family(P, "uni062B", 3, False, 0x62B),
        beh_family(P, "uni067E", 3, True, 0x67E),
        beh_family(P, "uni066E", 0, False, 0x66E),              # dotless beh
        beh_family(P, "uni0679", 0, False, 0x679, tah=True),    # tteh
        noon_family(P, "uni0646", 0x646),
        noon_family(P, "uni06BA", 0x6BA, dot=False),            # noon ghunna
        yeh_family(P, "uni064A", 0x64A),
        yeh_family(P, "uni0649", 0x649, n_joined=0, n_alone=0),
        yeh_family(P, "uni0626", 0x626, n_joined=0, n_alone=0, hamza=True),
        yeh_family(P, "uni06CC", 0x6CC, n_alone=0),     # Farsi yeh: dotted only when joined on
        yeh_barree(P),
        hah_family(P, "uni062C", 0x62C, "below"),
        hah_family(P, "uni062D", 0x62D),
        hah_family(P, "uni062E", 0x62E, "above"),
        hah_family(P, "uni0686", 0x686, "three"),
        dal_family(P, "uni062F", 0x62F),
        dal_family(P, "uni0630", 0x630, dot=True),
        dal_family(P, "uni0688", 0x688, tah=True),              # ddal
        reh_family(P, "uni0631", 0x631),
        reh_family(P, "uni0632", 0x632, 1),
        reh_family(P, "uni0698", 0x698, 3),
        reh_family(P, "uni0691", 0x691, tah=True),              # rreh
        seen_family(P, "uni0633", 0x633),
        seen_family(P, "uni0634", 0x634, dots3=True),
        sad_family(P, "uni0635", 0x635),
        sad_family(P, "uni0636", 0x636, dot=True),
        tah_family(P, "uni0637", 0x637),
        tah_family(P, "uni0638", 0x638, dot=True),
        ain_family(P, "uni0639", 0x639),
        ain_family(P, "uni063A", 0x63A, dot=True),
        feh_family(P, "uni0641", 0x641),
        feh_family(P, "uni06A1", 0x6A1, dotted=False),          # dotless feh
        feh_family(P, "uni0642", 0x642, qaf=True),
        feh_family(P, "uni066F", 0x66F, qaf=True, dotted=False),    # dotless qaf
        kaf_family(P, "uni0643", 0x643),
        kaf_family(P, "uni06A9", 0x6A9, keheh=True),
        kaf_family(P, "uni06AF", 0x6AF, keheh=True, gaf=True),
        kaf_family(P, "uni0763", 0x763, keheh=True, dots3=True),    # the Moroccan gaf
        lam_family(P),
        meem_family(P),
        heh,
        heh_family(P, "uni0629", 0x629, marbuta=True),
        heh_goal(P, heh),
        heh_two_eyed(P),
        waw_family(P),
        waw_family(P, "uni0624", 0x624, hamza=True),
        alef_family(P),
        alef_family(P, "uni0623", 0x623, "hamza_above"),
        alef_family(P, "uni0625", 0x625, "hamza_below"),
        alef_family(P, "uni0622", 0x622, "madda"),
        alef_family(P, "uni0671", 0x671, "wasla"),
    )
    return {forms["isol"].name: forms for forms in families}


def build_arabic(P: Params) -> tuple[list[Glyph], str]:
    """The Arabic glyphs in glyph order, and their feature code."""
    fam = letter_families(P)
    h = A(P).join_h
    letters: list[Glyph] = []
    for forms in fam.values():
        for f in FORMS:
            if f in forms:
                overlap(forms[f], f in ("init", "medi"), f in ("medi", "fina"), h)
                letters.append(forms[f])
    ligs = {}
    for alef, mark in (("uni0627", None), ("uni0623", "hamza_above"), ("uni0625", "hamza_below"),
                       ("uni0622", "madda"), ("uni0671", "wasla")):
        la = lam_alef(P, alef, mark)
        ligs[alef] = la
        overlap(la["fina"], False, True, h)
        letters += [la["isol"], la["fina"]]
    letters.append(hamza_glyph(P))
    tw = tatweel(P)
    overlap(tw, True, True, h)
    letters.append(tw)
    circle = dotted_circle(P)
    marks = mark_glyphs(P) + extra_marks(P)
    digits = arabic_digits(P)
    latin_by = {g.name: g for g in latin.build_latin(P)}
    others = (digits + persian_digits(P, {g.name: g for g in digits}) + arabic_punct(P, latin_by)
              + arabic_signs(P, latin_by))
    return (letters + marks + others + [circle],
            arabic_features(letters + [circle], fam, ligs, marks))
