#!/usr/bin/env python3
"""Refresh the WOFF copies embedded in simt-specimen.html.

The specimen page inlines the web fonts as data URIs so it can be opened from
disk or dropped on a host with no other files. Nothing else regenerates those
copies, so they drift after a rebuild and the page ends up proofing an older
font; run this from the build and the page always shows what ships.
"""

import base64
import re
import sys
from collections import Counter
from pathlib import Path

MODULE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(MODULE / "sources"))

from families import FAMILIES  # noqa: E402

PAGE = MODULE / "simt-specimen.html"
# The specimen proofs every family: each web font by family name and weight number.
FONTS = {
    (family.name, family.weights[style]["wght"]): MODULE / "fonts" / "webfonts" / f"{family.id}-{style}.woff"
    for family in FAMILIES.values()
    for style in family.styles
}
BLOCK = re.compile(r"@font-face\{[^}]*\}")
PAYLOAD = re.compile(r"base64,[A-Za-z0-9+/=]+")


def face(block):
    """The family name and weight number an @font-face block declares."""
    name = re.search(r'font-family:"([^"]*)"', block)
    weight = re.search(r"font-weight:(\d+)", block)
    return (name.group(1) if name else "?", int(weight.group(1)) if weight else 0)


def named(faces):
    return ", ".join(f"{name} {weight}" for name, weight in sorted(faces.elements())) or "none"


def embed(block):
    data = base64.b64encode(FONTS[face(block)].read_bytes()).decode()
    return PAYLOAD.sub(f"base64,{data}", block, count=1)


def main():
    page = PAGE.read_text()
    found = Counter(face(block) for block in BLOCK.findall(page))
    missing, extra = Counter(FONTS.keys()) - found, found - Counter(FONTS.keys())
    if missing or extra:
        sys.exit(f"{PAGE.name}: @font-face blocks missing: {named(missing)}; left over: {named(extra)}")
    updated = BLOCK.sub(lambda m: embed(m.group(0)), page)
    if updated != page:
        PAGE.write_text(updated)
        print(f"embedded {len(FONTS)} WOFFs in {PAGE.name}")
    else:
        print(f"{PAGE.name} already current")


if __name__ == "__main__":
    main()
