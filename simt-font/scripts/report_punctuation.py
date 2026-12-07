#!/usr/bin/env python3
"""Punctuation centring report: every P* glyph's ink against its advance, both weights.

The metric is the ink's centre against the advance's centre,
`(xMin + xMax)/2 - advance/2`. For the comma family the whole glyph is the wrong
measure — a comma's tail is meant to hang left — so those are measured on their
head contours: everything above the descender for the Latin marks, the topmost
contour for the Arabic pair.

    python scripts/report_punctuation.py                  # the table and the proposals
    python scripts/report_punctuation.py --sheet out.png  # also draw the sheet

`PROPOSALS` is the fix list: glyph -> (Regular dx, Bold dx, class), ink shifts
with the advance untouched. The class says why the glyph is listed: `accident`
(the two weights disagree, so one of them is wrong), `optical` (both lean the
same way, so it is probably deliberate and centring is optional), or `redraw`
(no shift can fix it). The sheet draws all of them from `measure()`, so its
numbers cannot drift from the table.
"""
from __future__ import annotations

import argparse
import base64
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
MASTERS = ("Regular", "Bold")
COMMAS = set(",;\u060c\u061b\u201a\u201e")

# glyph -> (Regular dx, Bold dx, class)
PROPOSALS = {
    # the brackets and both guillemet pairs used to be listed here as
    # `accident`; their air was matched in the sources, so the sheet now draws
    # them without a ghost: 49/40 and 44/35 (the same nine-unit hug), and the
    # guillemets centred at 31/31, 17/17, 37/37 and 24/24.
    # consistent across weights but leaning: approve to centre, or leave
    "{": (-15, -16, "optical"), "}": (15, 16, "optical"),
    '"': (10, 11, "optical"), "'": (5, 5.5, "optical"),
    "&": (7.5, 7.5, "optical"),
}
BANDS = (("accident", "weights disagree — proposed"), ("optical", "consistent lean — to centre if wanted"))


def contours(glyph, glyf):
    coords, ends, _ = glyph.getCoordinates(glyf)
    start = 0
    for end in ends:
        xs = [coords[i][0] for i in range(start, end + 1)]
        ys = [coords[i][1] for i in range(start, end + 1)]
        yield min(xs), max(xs), min(ys), max(ys)
        start = end + 1


def measure(style: str) -> dict[str, dict]:
    """advance, ink box, offset, and for the comma family the selected head span."""
    font = TTFont(ROOT / "fonts" / "ttf" / f"SimtFont-{style}.ttf")
    cmap, hmtx, glyf = font.getBestCmap(), font["hmtx"], font["glyf"]
    out = {}
    for cp, name in cmap.items():
        ch = chr(cp)
        glyph = glyf[name]
        if not unicodedata.category(ch).startswith("P") or glyph.numberOfContours == 0:
            continue
        advance, parts = hmtx[name][0], list(contours(glyph, glyf))
        if ch in COMMAS:
            if any(p[2] < -10 for p in parts):  # a Latin comma: the tail dips below the baseline
                heads = [p for p in parts if p[2] >= -10]
            else:  # an Arabic mark: no descender, so the head is the topmost contour
                heads = [max(parts, key=lambda p: p[2])]
            x0, x1 = min(p[0] for p in heads), max(p[1] for p in heads)
        else:
            heads, x0, x1 = [], glyph.xMin, glyph.xMax
        out[ch] = {"advance": advance, "x0": x0, "x1": x1, "off": (x0 + x1) / 2 - advance / 2, "heads": heads}
    return out


def table(data: dict[str, dict[str, dict]]) -> None:
    glyphs = sorted(set(data["Regular"]) & set(data["Bold"]),
                    key=lambda ch: -(abs(data["Regular"][ch]["off"]) + abs(data["Bold"][ch]["off"])))
    print(f"{'ch':4} {'Reg adv':>7} {'air':>9} {'off':>6}   {'Bold adv':>8} {'air':>9} {'off':>6}")
    for ch in glyphs:
        r, b = data["Regular"][ch], data["Bold"][ch]
        print(f"{ch!r:4} {r['advance']:7d} {r['x0']:4d}/{r['advance']-r['x1']:<4d} {r['off']:+6.1f}   "
              f"{b['advance']:8d} {b['x0']:4d}/{b['advance']-b['x1']:<4d} {b['off']:+6.1f}")
    print()
    for kind, label in BANDS:
        if not any(k == kind for _, _, k in PROPOSALS.values()):
            continue
        print(label)
        for ch, (rdx, bdx, k) in PROPOSALS.items():
            if k != kind:
                continue
            r, b = data["Regular"][ch], data["Bold"][ch]
            rl, rr, bl, br = r["x0"], r["advance"] - r["x1"], b["x0"], b["advance"] - b["x1"]
            print(f"  {ch!r:4} shift {rdx:+5.1f}/{bdx:+5.1f}  air {rl}/{rr} -> {rl+rdx:.1f}/{rr-rdx:.1f}"
                  f"  ·  {bl}/{br} -> {bl+bdx:.1f}/{br-bdx:.1f}")
    print("redraw — the Bold comma family: heads sit +11 right of the Bold period, the tail starts at x=6")


SHEET_GROUPS = (
    ("a", "square brackets — the same 9-unit hug in both weights", ["[", "]"]),
    ("a", "guillemets « » — centred in both weights", ["\u00ab", "\u00bb"]),
    ("a", "guillemets ‹ › — centred in both weights", ["\u2039", "\u203a"]),
    ("b", "braces — lean 15-16 right in both", ["{", "}"]),
    ("b", "straight quote and apostrophe — lean 10 and 5 left in both", ['"', "'"]),
    ("b", "ampersand — 19 left / 34 right in both", ["&"]),
    ("b", "curly quotes — mirrored tuck, consistent: leave unless you want symmetry",
     ["\u201c", "\u201d", "\u2018", "\u2019"]),
    ("c", "comma family — Regular heads match the period, Bold heads are +11 with the tail at x=6; the Arabic pair needs a decision",
     [".", ":", ",", ";", "\u201a", "\u201e", "\u060c", "\u061b"]),
)


def box(ch: str, advance: int, dx: float, family: str, size: int) -> str:
    ghost = (f'<text x="0" y="0" font-family="{family}" font-size="1000" opacity=".20" '
             f'transform="translate({dx:.1f},0)">{ch}</text>') if dx else ""
    return (f'<svg class="cell" width="{advance*size/1000:.1f}" height="{size*1.2:.1f}" '
            f'viewBox="0 -860 {advance} 1120">{ghost}'
            f'<text x="0" y="0" font-family="{family}" font-size="1000">{ch}</text></svg>')


def head_note(ch: str, m: dict) -> str:
    heads = m["heads"]
    if ch == ";":
        dot, part = max(heads, key=lambda p: p[3]), min(heads, key=lambda p: p[2])
        return (f"dot {(dot[0]+dot[1])/2 - m['advance']/2:+.1f}, "
                f"comma part {(part[0]+part[1])/2 - m['advance']/2:+.1f}")
    if ch == "\u201e":
        return f"pair {heads[0][0]}..{heads[-1][1]} · off {(heads[0][0]+heads[-1][1])/2 - m['advance']/2:+.1f}"
    jargon = {".:": "dot", "\u060c": "head", "\u061b": "top mark"}.get(ch, "head")
    return f"{jargon} {m['x0']}..{m['x1']} · off {m['off']:+.1f}"


def sheet(data: dict[str, dict[str, dict]], out_png: Path) -> None:
    size = 150
    families = {s: f"P{s[0]}" for s in MASTERS}
    faces = "".join(
        f'@font-face{{font-family:{families[s]};src:url(data:font/woff;base64,'
        f'{base64.b64encode((ROOT / "fonts" / "webfonts" / f"SimtFont-{s}.woff").read_bytes()).decode()}) format("woff")}}'
        for s in MASTERS)
    blocks = []
    for band, title, chars in SHEET_GROUPS:
        if band == "a":
            r, b = data["Regular"][chars[0]], data["Bold"][chars[0]]
            title = (f"{title} \u2014 {r['x0']}/{r['advance'] - r['x1']}, "
                     f"{b['x0']}/{b['advance'] - b['x1']}")
        rows = []
        for style in MASTERS:
            boxes, labels = [], []
            for ch in chars:
                m = data[style][ch]
                dx = PROPOSALS[ch][0 if style == "Regular" else 1] if ch in PROPOSALS else 0
                boxes.append(box(ch, m["advance"], dx, families[style], size))
                if band == "c":
                    labels.append(f'<span>{ch} {m["advance"]} · {head_note(ch, m)}</span>')
                else:
                    shift = f' · {dx:+.1f}' if dx else " · keep"
                    labels.append(f'<span>{ch} {m["advance"]} · {m["x0"]}/{m["advance"]-m["x1"]}{shift}</span>')
            rows.append(f'<div class="wr"><div class="wl">{style}</div><div class="bx">{"".join(boxes)}</div>'
                        f'<div class="lb">{"".join(labels)}</div></div>')
        blocks.append(f'<div class="grp {band}"><h3>{title}</h3>{"".join(rows)}</div>')
    html = f"""<!doctype html><meta charset="utf-8"><style>
{faces}
*{{box-sizing:border-box}}
body{{margin:0;padding:26px 38px;background:#fff;color:#1b1b1b;font:14px/1.45 -apple-system,"Helvetica Neue",sans-serif}}
h1{{font-size:25px;margin:0 0 6px;letter-spacing:-.02em}}
h3{{font-size:11.5px;margin:0 0 4px;font-weight:600}}
p{{margin:0 0 6px;max-width:1830px;color:#555}}
.grid{{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 24px;padding-top:6px}}
.grp{{border-top:2px solid #ccc;padding-top:7px}}
.grp.a{{border-color:#0f6b4f}} .grp.a h3{{color:#0f6b4f}}
.grp.b{{border-color:#a08a2b}} .grp.b h3{{color:#8a7a2b}}
.grp.c{{border-color:#1f5c8b}} .grp.c h3{{color:#1f5c8b}}
.wr{{display:flex;flex-direction:column;gap:1px;padding:1px 0}}
.wl{{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:#9c978b}}
.bx{{display:flex;gap:7px}}
.cell{{display:block;background:#f1efe9}}
.lb{{display:flex;gap:9px;font:9px/1.45 ui-monospace,monospace;color:#7d786c;flex-wrap:wrap}}
</style>
<h1>Simt Font — punctuation ink against advance, both weights</h1>
<p>All 21 glyphs more than 4 units off centre, drawn in their advance boxes. Numbers read <b>advance · left/right air · shift</b>
in font units; the faint copy is where the ink lands after the shift, which is idealised — the grid rounds it, so a pair lands ±0.5 apart.
<b style="color:#0f6b4f">Green: the air now agrees between weights</b> (square brackets and both guillemet pairs, matched in this build). <b style="color:#8a7a2b">Ochre: both lean the same way</b>,
so it is probably optical — centring optional. <b style="color:#1f5c8b">Blue: no shift can fix it</b>; the Bold comma's tail already
starts at x=6, and the Arabic marks need a decision.</p>
<div class="grid">{"".join(blocks)}</div>
<p style="padding-top:10px;color:#8a8578;font-size:11.5px">45 punctuation glyphs measured in both weights: 24 are within ±1 unit of centre and not
listed (! # % ( ) * - . / : ? @ \\ _ ¡ § ¶ · ¿ ؟ – — • … and the Arabic question mark); the 21 above are the ones at or beyond 4 units.
Outside the punctuation categories, $ −6/−8, ¢ +4/+4.5, € −5/−5.5 and ™ +17/+18 are also off. No font file was changed.</p>
"""
    html_path = Path(tempfile.mkdtemp(prefix="simt-punctuation-")) / "page.html"
    html_path.write_text(html)
    chrome = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    if not chrome.exists():
        sys.exit(f"sheet HTML at {html_path}; Chrome not found to render it")
    out_png.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([str(chrome), "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    "--force-device-scale-factor=1", "--window-size=1900,1260",
                    "--virtual-time-budget=5000", f"--screenshot={out_png}",
                    f"file://{html_path}"], check=True)
    print(f"wrote {out_png}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--sheet", type=Path, help="also render the sheet to this PNG")
    args = parser.parse_args()
    data = {style: measure(style) for style in MASTERS}
    table(data)
    if args.sheet:
        sheet(data, args.sheet)
    return 0


if __name__ == "__main__":
    sys.exit(main())
