"""The Arabic letters with three dots, the currency signs and the direction controls Simt
Display and Simt Text add."""
from __future__ import annotations

from collections.abc import Mapping
from types import SimpleNamespace

from arabic import Forms, Params
from latin_base import Glyph


def letters(P: Params, draw: SimpleNamespace) -> tuple[Forms, ...]:
    return ()


def signs(P: Params, latin_by: Mapping[str, Glyph]) -> list[Glyph]:
    return []
