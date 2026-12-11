#!/usr/bin/env python3
"""Render the angle-bracket advance decision sheet.

The sheet is the record of the decision to keep `<` and `>` at 560/599 rather
than widen them: three candidate advances for the two glyphs, each measured and
shown in its own box at 190 px, in running text at 44 px, and at 16 px where a
reader actually meets them.

The variants are built from this repo's sources, not from scratch copies: each
one is a copy of `sources/` with a single line of `g_less` changed, built in a
temporary directory, so the sheet can be regenerated after any source change.
The `now` row is the fonts checked in under `fonts/`, so run
`bash sources/build.sh` first if you have changed the sources, or the baseline
will lag the two variants::

    python scripts/bracket_advance_sheet.py

`--cache DIR` keeps the two built variants so a re-render does not rebuild them.
The default output is documentation/previews/simt-bracket-advance.png.
"""
import argparse
import base64
import hashlib
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT = ROOT / "documentation" / "previews" / "simt-bracket-advance.png"
SIZE = 190
STYLES = ("Regular", "Bold")

# key, words, what g_less passes instead of OPS_ADV (None = as shipped).
# The advances in each heading are measured, not typed: 592 is a design advance
# the Bold scales by 1.07 to 633, and 623.4 is the design advance whose Bold
# result is 667. 667 puts the Bold's air five units past the Regular's, not at
# parity \u2014 the footer works out that a 657 Bold advance would be.
VARIANTS = (
    ("now", "what the font ships (kept)", None),
    ("592", "the proposal: one design advance, so Bold scales it", "592"),
    ("667", "the Bold given its own, wider advance", "592 if b.sx == 1.0 else 623.4"),
)
LESS_ADV = "g = b.glyph(name, uni, OPS_ADV)"


def b64(path):
    return base64.b64encode(Path(path).read_bytes()).decode()


def source_stamp(expr):
    """A hash of the sources a variant is built from, plus the patched expression."""
    digest = hashlib.sha256(expr.encode())
    for path in sorted((ROOT / "sources").glob("*.py")):
        digest.update(path.name.encode())
        digest.update(path.read_bytes())
    return digest.hexdigest()


def variant_root(key, expr, cache):
    """A directory holding fonts/ for this variant; ROOT when it ships as-is."""
    if expr is None:
        return ROOT
    target = (cache or Path(tempfile.mkdtemp(prefix="simt-bracket-"))) / key
    stamp = source_stamp(expr)
    marker = target / ".source-stamp"
    fresh = (marker.is_file() and marker.read_text() == stamp
             and (target / "fonts" / "webfonts" / "SimtFont-Regular.woff").is_file())
    if fresh:
        return target
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(ROOT / "sources", target / "sources",
                    ignore=shutil.ignore_patterns("ufo", "__pycache__"))
    latin = target / "sources" / "latin_signs.py"
    text = latin.read_text()
    if LESS_ADV not in text:
        raise SystemExit(f"g_less no longer reads {LESS_ADV!r}; update {Path(__file__).name}")
    latin.write_text(text.replace(LESS_ADV, f"g = b.glyph(name, uni, {expr})"))
    built = subprocess.run([sys.executable, str(target / "sources" / "build.py")],
                           cwd=target, capture_output=True, text=True)
    if built.returncode:
        raise SystemExit(f"variant {key} failed to build:\n{built.stderr[-2000:]}")
    marker.write_text(stamp)
    return target


def measure(root, style, ch):
    """Advance and ink box of one character, from the outline."""
    font = TTFont(root / "fonts" / "ttf" / f"SimtFont-{style}.ttf")
    name = font.getBestCmap()[ord(ch)]
    glyph = font["glyf"][name]
    glyph.recalcBounds(font["glyf"])
    return font["hmtx"][name][0], glyph.xMin, glyph.xMax


def air(box):
    return box[1], box[0] - box[2]


def box_svg(ch, adv, family):
    return (f'<svg class="cell" width="{adv * SIZE / 1000:.1f}" height="{SIZE * 1.15:.1f}" '
            f'viewBox="0 -840 {adv} 1080"><text x="0" y="0" font-family="{family}" '
            f'font-size="1000">{ch}</text></svg>')


def sections(args):
    """The three variant blocks, and every measurement they draw."""
    out, data = [], {}
    for key, words, expr in VARIANTS:
        root = variant_root(key, expr, args.cache)
        faces = {s: f"F{key}{s[0]}" for s in STYLES}
        css = "".join(
            f'@font-face{{font-family:{faces[s]};src:url(data:font/woff;base64,'
            f'{b64(root / "fonts" / "webfonts" / f"SimtFont-{s}.woff")}) format("woff")}}'
            for s in STYLES)
        data[key] = {}
        inner = []
        for style in STYLES:
            cells, labels = [], []
            data[key][style] = {}
            for ch in "<>=":
                data[key][style][ch] = measure(root, style, ch)
                adv = data[key][style][ch][0]
                left, right = air(data[key][style][ch])
                cells.append(box_svg(ch, adv, faces[style]))
                labels.append(f"<span>{ch} {adv} \u00b7 air {left}/{right}</span>")
            inner.append(
                f'<div class="w"><div class="wl">{style}</div>'
                f'<div class="boxes">{"".join(cells)}</div>'
                f'<div class="nums">{"".join(labels)}</div>'
                f'<div class="txt" style="font-family:{faces[style]}">a &lt; b &nbsp; a = b &nbsp; a &gt; b</div>'
                f'<div class="small" style="font-family:{faces[style]}">a &lt; b &nbsp; a = b &nbsp; a &gt; b</div>'
                f'</div>')
        label = (f'{data[key]["Regular"]["<"][0]} / {data[key]["Bold"]["<"][0]} '
                 f'\u2014 {words}')
        out.append(f'<style>{css}</style><section><h2>{label}</h2>'
                   f'<div class="pair">{"".join(inner)}</div></section>')
    return "".join(out), data


def footer(data):
    """The closing paragraph; every number is read from the same measurements."""
    now_r, now_b = data["now"]["Regular"]["<"], data["now"]["Bold"]["<"]
    p_r, p_b = data["592"]["Regular"]["<"], data["592"]["Bold"]["<"]
    q_b, q_r = data["667"]["Bold"]["<"], data["667"]["Regular"]["<"]
    ink_b = q_b[2] - q_b[1]
    parity = 2 * air(q_r)[0] + ink_b
    return (f'Kept: {now_r[0]}/{now_b[0]} at {air(now_r)[0]}/{air(now_r)[1]} and '
            f'{air(now_b)[0]}/{air(now_b)[1]} air. The 592 proposal does reach '
            f'{air(p_r)[0]}/{air(p_r)[1]} in the Regular, but the Bold lands at {p_b[0]} with '
            f'{air(p_b)[0]}/{air(p_b)[1]}, so the weights still differ by '
            f'{abs(air(p_r)[0] - air(p_b)[0])} units of air. At {q_b[0]} the Bold carries '
            f'{air(q_b)[0]}/{air(q_b)[1]} against the Regular\u2019s {air(q_r)[0]}/{air(q_r)[1]} '
            f'\u2014 {air(q_b)[0] - air(q_r)[0]} units past it, because the Bold ink is '
            f'{ink_b - (q_r[2] - q_r[1])} units wider; exact parity would want a {parity} Bold '
            f'advance, and any widening costs its own units in every tabulated run of '
            f'&lt; and &gt;. The rows are built from this repo\u2019s sources '
            f'(<code>python scripts/bracket_advance_sheet.py</code>), not from scratch copies.')


def intro(data):
    """The opening paragraph, with the control glyph's numbers measured too."""
    eq_r, eq_b = data["now"]["Regular"]["="], data["now"]["Bold"]["="]
    same = len({(d["Regular"]["="][0], d["Bold"]["="][0]) for d in data.values()}) == 1
    rows = "in all three rows" if same else "as it ships"
    return (f'The <b>=</b> box is the comparison: it keeps {eq_r[0]}/{eq_b[0]} {rows}, with '
            f'{air(eq_r)[0]}/{air(eq_r)[1]} and {air(eq_b)[0]}/{air(eq_b)[1]} air, because '
            f'nothing about it changes. The 44 px lines show the operators in running text, the '
            f'smaller forms show them where text is read: at 16 px a '
            f'{abs(air(data["592"]["Regular"]["<"])[0] - air(data["now"]["Regular"]["<"])[0])}-unit '
            f'air difference is a fraction of a pixel, which is why the rows look alike there.')


HTML = """<!doctype html><meta charset="utf-8"><style>
*{{box-sizing:border-box}}
body{{margin:0;padding:30px 44px;background:#fff;color:#1b1b1b;
  font:14.5px/1.5 -apple-system,"Helvetica Neue",sans-serif}}
h1{{font-size:26px;margin:0 0 8px;letter-spacing:-.02em}}
h2{{font-size:13px;margin:0 0 10px;color:#c0392b;font-weight:600}}
p{{margin:0 0 8px;max-width:1810px;color:#555}}
section{{border-top:1px solid #e6e3da;padding:14px 0 4px}}
.pair{{display:flex;gap:64px;align-items:flex-start}}
.w{{display:flex;flex-direction:column;gap:5px}}
.wl{{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#9c978b}}
.boxes{{display:flex;gap:14px}}
.cell{{display:block;background:#f1efe9}}
.nums{{display:flex;gap:18px;font:11px/1.6 ui-monospace,monospace;color:#7d786c}}
.txt{{font-size:44px;padding-top:5px;white-space:nowrap}}
.small{{font-size:16px;padding-top:1px;color:#333;white-space:nowrap}}
</style>
<h1>Simt Font \u2014 should &lt; and &gt; get a wider advance?</h1>
<pre id="h" hidden></pre>
<p>{intro}</p>
{sections}
<p style="padding-top:10px;color:#8a8578;font-size:12.5px">{footer}</p>
<script>document.getElementById("h").textContent = String(document.documentElement.scrollHeight + 24)</script>
"""


def main():
    parser = argparse.ArgumentParser(description="Render the angle-bracket advance sheet.")
    parser.add_argument("--out", type=Path, default=OUT)
    parser.add_argument("--cache", type=Path, default=None,
                        help="keep the built variants here instead of a temp dir")
    args = parser.parse_args()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    blocks, data = sections(args)
    tmp = Path(tempfile.mkdtemp(prefix="simt-bracket-page-"))
    page, shot = tmp / "page.html", tmp / "page.png"
    page.write_text(HTML.format(intro=intro(data), sections=blocks, footer=footer(data)))
    # Two passes: ask the page how tall its content is, then screenshot that tall.
    # A fixed window is how the footer came out clipped once already.
    dumped = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--window-size=1900,1000",
                             "--virtual-time-budget=3000", "--dump-dom", f"file://{page}"],
                            capture_output=True, text=True).stdout
    match = re.search(r'<pre id="h" hidden="">(\d+)</pre>', dumped) or re.search(r'id="h"[^>]*>(\d+)<', dumped)
    if not match:
        raise SystemExit("could not read the page height from the rendered DOM")
    height = int(match.group(1))
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    "--force-device-scale-factor=1", f"--window-size=1900,{height}",
                    "--virtual-time-budget=5000", f"--screenshot={shot}", f"file://{page}"],
                   check=True)
    shutil.copyfile(shot, args.out)
    print("wrote", args.out)


if __name__ == "__main__":
    main()
