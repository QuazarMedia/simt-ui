#!/usr/bin/env python3
"""Before/after sheet for the bracket and guillemet air fix.

Advance, stroke and shapes are unchanged, so the only difference between the two
columns is where each mark's ink sits inside its own advance: any changed pixel
belongs to the fix. The before faces come from an earlier build, which has to be
kept for the comparison::

    cp <old checkout>/fonts/ttf/*.ttf <old checkout>/fonts/webfonts/*.woff /tmp/simt-before/
    python scripts/bracket_air_sheet.py --before-dir /tmp/simt-before

The default output is documentation/previews/simt-brackets-guillemets-air.png.
"""
import argparse
import base64
import struct
import subprocess
import tempfile
import zlib
from pathlib import Path

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
BEFORE = Path("/tmp/simt-before")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT = ROOT / "documentation" / "previews" / "simt-brackets-guillemets-air.png"
PAGE = Path(tempfile.gettempdir()) / "simt-bracket-air.html"
SHOT = Path(tempfile.gettempdir()) / "simt-bracket-air.png"

TEXT = ("Clause 7 [Schedule 2] applies \u00ab the fee in \u00a7 4.2 \u00bb and "
        "\u2039 as amended \u203a to every [sic] reference.")
SHORT = "[Schedule 2] \u00ab the fee \u00bb"
ROWS = (("Regular", 14, 150), ("Bold", 14, 310), ("Regular", 16, 470), ("Bold", 16, 630))
BIG = 880

GLYPHS = {"[": "bracketleft", "]": "bracketright", "\u00ab": "guillemotleft",
          "\u00bb": "guillemotright", "\u2039": "guilsinglleft", "\u203a": "guilsinglright"}


def box(path, name):
    """Ink box and advance in font units, recomputed from the outline."""
    font = TTFont(path)
    glyph = font["glyf"][name]
    glyph.recalcBounds(font["glyf"])
    return glyph.xMin, glyph.xMax, font["hmtx"][name][0]


def airs():
    """ch -> (Reg before, Reg after, Bold before, Bold after), each "L/R" in units."""
    out = {}
    for ch, name in GLYPHS.items():
        vals = []
        for style in ("Regular", "Bold"):
            for path in (BEFORE / f"SimtFont-{style}.ttf", ROOT / "fonts" / "ttf" / f"SimtFont-{style}.ttf"):
                x0, x1, adv = box(path, name)
                vals.append(f"{x0}/{adv - x1}")
        out[ch] = tuple(vals)
    return out


def largest_shift():
    """The biggest move of an ink midpoint between the two builds, in font units."""
    best = 0.0
    for name in GLYPHS.values():
        for style in ("Regular", "Bold"):
            mids = []
            for path in (BEFORE / f"SimtFont-{style}.ttf", ROOT / "fonts" / "ttf" / f"SimtFont-{style}.ttf"):
                x0, x1, adv = box(path, name)
                mids.append((x0 + x1) / 2 - adv / 2)
            best = max(best, abs(mids[1] - mids[0]))
    return best


def b64(p):
    return base64.b64encode(Path(p).read_bytes()).decode()


def face(name, path):
    return (f'@font-face{{font-family:{name};src:url(data:font/woff;base64,{b64(path)}) '
            f'format("woff")}}')


def faces():
    """The four embedded faces; read after `main` has resolved --before-dir."""
    return (face("BR", BEFORE / "SimtFont-Regular.woff") + face("BB", BEFORE / "SimtFont-Bold.woff")
            + face("AR", ROOT / "fonts" / "webfonts" / "SimtFont-Regular.woff")
            + face("AB", ROOT / "fonts" / "webfonts" / "SimtFont-Bold.woff"))


def read_png(path):
    data = Path(path).read_bytes()
    pos, idat, w, h, ct = 8, b"", None, None, None
    while pos < len(data):
        ln, typ = struct.unpack(">I4s", data[pos:pos + 8])
        chunk = data[pos + 8:pos + 8 + ln]
        pos += 12 + ln
        if typ == b"IHDR":
            w, h, bd, ct, _, _, _ = struct.unpack(">IIBBBBB", chunk)
        elif typ == b"IDAT":
            idat += chunk
    bpp = {2: 3, 6: 4}[ct]
    raw, stride = zlib.decompress(idat), w * bpp
    out, prev, p = bytearray(h * stride), bytearray(stride), 0
    for y in range(h):
        f = raw[p]; p += 1
        line = bytearray(raw[p:p + stride]); p += stride
        if f == 1:
            for i in range(bpp, stride):
                line[i] = (line[i] + line[i - bpp]) & 255
        elif f == 2:
            for i in range(stride):
                line[i] = (line[i] + prev[i]) & 255
        elif f == 3:
            for i in range(stride):
                a = line[i - bpp] if i >= bpp else 0
                line[i] = (line[i] + ((a + prev[i]) >> 1)) & 255
        elif f == 4:
            for i in range(stride):
                a = line[i - bpp] if i >= bpp else 0
                b, c = prev[i], prev[i - bpp] if i >= bpp else 0
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[i] = (line[i] + pr) & 255
        out[y * stride:(y + 1) * stride] = line
        prev = line
    return w, h, bpp, out


def write_png(path, w, h, px):
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    raw = b"".join(b"\x00" + bytes(px[y * w * 3:(y + 1) * w * 3]) for y in range(h))
    Path(path).write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
                           + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def html(counts):
    rows = []
    for style, size, top in ROWS:
        tag = "R" if style == "Regular" else "B"
        for side, x, fam in (("before", 20, "B"), ("after", 680, "A")):
            rows.append(f'<div class="lab" style="left:{x}px;top:{top - 18}px">{side} \u00b7 '
                        f'simet {size} px {style.lower()}</div>'
                        f'<div class="para" style="left:{x}px;top:{top}px;font:{size}px {fam}{tag}">{TEXT}</div>')
    for side, x, fam in (("before", 20, "B"), ("after", 680, "A")):
        rows.append(f'<div class="lab" style="left:{x}px;top:{BIG - 22}px">{side} \u00b7 44 px bold '
                    f'(reference \u2014 the same shift at 0.37 px)</div>'
                    f'<div class="big" style="left:{x}px;top:{BIG}px;font:44px {fam}B">{SHORT}</div>')
    table = "".join(
        f"<tr><td>{g}</td><td>{a[0]}</td><td class='n'>{a[1]}</td><td>{a[2]}</td><td class='n'>{a[3]}</td></tr>"
        for g, a in airs().items())
    tally = "".join(
        f"<tr><td>{size} px {style.lower()}</td><td>{counts[size, style][0]} px</td>"
        f"<td>{counts[size, style][1]}</td></tr>"
        for style, size, _ in ROWS)
    tally += (f"<tr><td>44 px bold</td><td>{counts[44, 'Bold'][0]} px</td>"
              f"<td>{counts[44, 'Bold'][1]}</td></tr>")
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
{faces()}
*{{box-sizing:border-box}}
body{{margin:0;width:1900px;height:1080px;background:#fff;color:#16150f;
  font:14px/1.45 Helvetica,Arial,sans-serif;-webkit-font-smoothing:auto}}
.h1{{position:absolute;left:20px;top:18px;font:600 26px/1.2 Helvetica,Arial,sans-serif;letter-spacing:-.01em}}
.sub{{position:absolute;left:20px;top:56px;width:1260px;color:#4a463b;font-size:14px}}
.rule{{position:absolute;left:20px;right:20px;top:112px;height:1px;background:#e6e3da}}
.lab{{position:absolute;color:#8a8578;font:11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase}}
.para{{position:absolute;width:620px;line-height:1.45}}
.big{{position:absolute;width:620px;line-height:1.1}}
table{{border-collapse:collapse;font:12px/1.5 Helvetica,Arial,sans-serif;color:#16150f}}
th{{font-weight:600;text-align:left;color:#6b6659;padding:0 12px 4px 0;border-bottom:1px solid #d9d5c9;font-size:10px;letter-spacing:.04em;text-transform:uppercase}}
td{{padding:3px 12px 3px 0;border-bottom:1px solid #f0eee6}}
td.n{{color:#0f6b4f}}
.cap{{position:absolute;left:1320px;color:#8a8578;font:11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase}}
.note{{position:absolute;left:1320px;width:540px;color:#4a463b;font-size:12px;line-height:1.55}}
.note b{{color:#16150f}}
</style></head><body>
<div class="h1">Square brackets and guillemets \u2014 before and after the air fix</div>
<div class="sub">The advance, the stroke and the shapes are unchanged (to half a unit of integer rounding). Each mark now sits where one rule puts it in both weights \u2014 a nine-unit hug for the brackets, centred ink for the guillemets \u2014 so the ink moved only where the old rule differed (the Regular's bracket was already right, and the table shows it). The absolute air still scales with the Bold's wider advance. Both paragraphs are the same string in the same column, so every changed pixel belongs to the shift. Before = the build at 3951b17. Table: air left/right in font units.</div>
<div class="rule"></div>
{''.join(rows)}
<div class="cap" style="top:150px">air in font units</div>
<div style="position:absolute;left:1320px;top:172px"><table>
<tr><th>glyph</th><th>Reg before</th><th>Reg after</th><th>Bold before</th><th>Bold after</th></tr>{table}</table></div>
<div class="cap" style="top:400px">pixels that differ, before vs after</div>
<div style="position:absolute;left:1320px;top:422px"><table>
<tr><th>row</th><th>changed</th><th>max \u0394</th></tr>{tally}</table></div>
<div class="cap" style="top:946px;left:20px">diff, before vs after (top of the line) \u2014 pink is a changed pixel</div>
<div class="note" style="top:600px"><b>At running size nothing moves to the eye.</b> The largest shift is {largest_shift():g} units \u2014 {largest_shift() * 14 / 1000:.2f} px at 14 px, {largest_shift() * 16 / 1000:.2f} px at 16 px \u2014 which lands inside one antialiased edge (max \u0394 {max(c[1] for (size, _), c in counts.items() if size in (14, 16))}/255). The 44 px reference shows the same shift as a {largest_shift() * 44 / 1000:.2f} px lean. <b>What changed is the rule:</b> the bracket now keeps one hug in both weights ({airs()["["][0]} and {airs()["["][3]}, instead of the Bold's {airs()["["][2]}), and both guillemet pairs are centred in their advances ({airs()["\u00ab"][1]}, {airs()["\u00ab"][3]}, {airs()["\u2039"][1]}, {airs()["\u2039"][3]}). The absolute air still differs because the Bold advance is wider by design.</div>
</body></html>"""


def crop(px, w, bpp, x0, y0, x1, y1):
    out = bytearray()
    for y in range(y0, y1):
        for x in range(x0, x1):
            i = (y * w + x) * bpp
            out += bytes(px[i:i + 3])
    return bytes(out)


def diff(a, b):
    n = worst = 0
    for i in range(0, len(a), 3):
        d = max(abs(a[i] - b[i]), abs(a[i + 1] - b[i + 1]), abs(a[i + 2] - b[i + 2]))
        if d:
            n += 1
            worst = max(worst, d)
    return n, worst


def mask(a, b, w, h):
    out = bytearray(w * h * 3)
    for p in range(0, len(a), 3):
        d = max(abs(a[p] - b[p]), abs(a[p + 1] - b[p + 1]), abs(a[p + 2] - b[p + 2]))
        o = (p // 3) * 3
        if d:
            out[o:o + 3] = bytes((214, 51, 108))
        else:
            out[o:o + 3] = bytes((255, 255, 255))
    return out


def page(counts):
    PAGE.write_text(html(counts))
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    "--force-device-scale-factor=1", "--window-size=1900,1080",
                    "--virtual-time-budget=5000", f"--screenshot={SHOT}", f"file://{PAGE}"],
                   check=True)


def measure(px, w, bpp):
    counts, big = {}, None
    for style, size, top in ROWS:
        a = crop(px, w, bpp, 20, top, 640, top + 88)
        b = crop(px, w, bpp, 680, top, 1300, top + 88)
        counts[size, style] = diff(a, b)
    a = crop(px, w, bpp, 20, BIG - 8, 640, BIG + 62)
    b = crop(px, w, bpp, 680, BIG - 8, 1300, BIG + 62)
    counts[44, "Bold"] = diff(a, b)
    big = (a, b)
    return counts, big


def main():
    global BEFORE, OUT, PAGE, SHOT
    parser = argparse.ArgumentParser(description="Render the bracket/guillemet air sheet.")
    parser.add_argument("--before-dir", type=Path, default=BEFORE,
                        help="directory holding the earlier build's SimtFont-{Regular,Bold}.woff")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    BEFORE, OUT = args.before_dir, args.out
    tmp = Path(tempfile.mkdtemp(prefix="simt-bracket-air-"))
    PAGE, SHOT = tmp / "page.html", tmp / "page.png"
    if not (BEFORE / "SimtFont-Regular.woff").is_file():
        raise SystemExit(f"{BEFORE} has no SimtFont-Regular.woff: point --before-dir at an earlier build")
    PAGE.parent.mkdir(parents=True, exist_ok=True)
    zero = {(size, style): (0, 0) for style, size, _ in ROWS} | {(44, "Bold"): (0, 0)}
    page(zero)
    w, h, bpp, px = read_png(SHOT)
    counts, _ = measure(px, w, bpp)
    page(counts)
    w, h, bpp, px = read_png(SHOT)
    counts, (a, b) = measure(px, w, bpp)
    out = bytearray(px[:w * h * 3])
    m = mask(a, b, 620, 70)
    for y in range(70):
        for x in range(620):
            o = ((BIG + 84 + y) * w + 20 + x) * 3
            i = (y * 620 + x) * 3
            if o + 3 <= len(out):
                out[o:o + 3] = m[i:i + 3]
    write_png(OUT, w, h, out)
    for k, v in counts.items():
        print(k, v)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
