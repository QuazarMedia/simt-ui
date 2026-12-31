"""The Latin letters Simt Display and Simt Text add: the rest of Latin Extended-A and the
letters that transliterate Arabic."""
from __future__ import annotations

from collections.abc import Mapping

from latin_base import Glyph


def glyphs(P: Mapping[str, object], by: Mapping[str, Glyph]) -> list[Glyph]:
    return []
