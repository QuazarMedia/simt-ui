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
from pathlib import Path

MODULE = Path(__file__).resolve().parents[1]
PAGE = MODULE / "simt-specimen.html"
FONTS = {
    300: MODULE / "fonts" / "webfonts" / "SimtFont-Light.woff",
    400: MODULE / "fonts" / "webfonts" / "SimtFont-Regular.woff",
    500: MODULE / "fonts" / "webfonts" / "SimtFont-Medium.woff",
    600: MODULE / "fonts" / "webfonts" / "SimtFont-SemiBold.woff",
    700: MODULE / "fonts" / "webfonts" / "SimtFont-Bold.woff",
}
BLOCK = re.compile(r"@font-face\{[^}]*\}")
PAYLOAD = re.compile(r"base64,[A-Za-z0-9+/=]+")


def embed(block):
    weight = int(re.search(r"font-weight:(\d+)", block).group(1))
    data = base64.b64encode(FONTS[weight].read_bytes()).decode()
    return PAYLOAD.sub(f"base64,{data}", block, count=1)


def main():
    page = PAGE.read_text()
    updated, count = re.subn(BLOCK, lambda m: embed(m.group(0)), page)
    if count != len(FONTS):
        sys.exit(f"{PAGE.name}: expected {len(FONTS)} @font-face blocks, found {count}")
    if updated != page:
        PAGE.write_text(updated)
        print(f"embedded {count} WOFFs in {PAGE.name}")
    else:
        print(f"{PAGE.name} already current")


if __name__ == "__main__":
    main()
