"""Simt Display, Latin: the shapes only this family has.

`GLYPHS` maps a glyph's name to its drawing, which takes the weight's values
and returns that glyph (`latin.Drawing`). A letter replaced here carries into
its accented forms and ligatures. Letters the shared code draws from another
letter's function (ø, đ, ħ, ł, ª, º and the like) keep the shared shape until
they are replaced by name too.
"""
from __future__ import annotations

from collections.abc import Mapping

from latin import Drawing

GLYPHS: Mapping[str, Drawing] = {}
