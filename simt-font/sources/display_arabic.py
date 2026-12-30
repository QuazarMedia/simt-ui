"""Simt Display, Arabic: the shapes only this family has.

`GLYPHS` maps the name of a shared drawing (`arabic_build.DRAWINGS`) to the
one that stands in for it, with the same arguments and result.
"""
from __future__ import annotations

from collections.abc import Callable, Mapping

GLYPHS: Mapping[str, Callable[..., object]] = {}
