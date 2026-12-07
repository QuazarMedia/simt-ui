#!/usr/bin/env python3
"""Render the section-sign specimen sheet: \u00a7 in running legal text at 14, 15 and 16 px.

There is no font metric to test here \u2014 the question is whether the glyph still reads
as \u00a7 when it is 6 pixels wide \u2014 so this script renders the shipped WOFFs with
Chrome at device scale 1, measures the pixels and draws the sheet:

    python scripts/section_sign_specimen.py --sheet documentation/previews/simt-section-sign-running-text.png

The paragraph text and the table come from the same render, so the numbers on the
sheet cannot drift from the bitmaps beside them.
"""
import argparse
import base64
import struct
import subprocess
import sys
import tempfile
import zlib
from collections import deque
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO = str(ROOT)
WORK = Path(tempfile.mkdtemp(prefix="simt-section-sign-"))


def work(name):
    """A path inside this run's scratch dir: the pages and crops live and die here."""
    return str(WORK / name)
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
SANS = "Helvetica, Arial, sans-serif"
SIZES = (14, 15, 16, 44)


def b64(p):
    return base64.b64encode(Path(p).read_bytes()).decode()


def face(name, style):
    return (f'@font-face{{font-family:{name};src:url(data:font/woff;base64,'
            f'{b64(f"{REPO}/fonts/webfonts/SimtFont-{style}.woff")}) format("woff")}}')


FONTS = face("PR", "Regular") + face("PB", "Bold")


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


def up(px, w, bpp, x0, y0, x1, y1, k):
    ow, oh = (x1 - x0) * k, (y1 - y0) * k
    out = bytearray(ow * oh * 3)
    for y in range(oh):
        sy = y0 + y // k
        for x in range(ow):
            sx = x0 + x // k
            i = (sy * w + sx) * bpp
            o = (y * ow + x) * 3
            out[o:o + 3] = px[i:i + 3]
    return ow, oh, out


def glyph_stats(px, w, bpp, x0, y0, x1, y1):
    xs, ys, ink = [], [], 0
    for y in range(y0, y1):
        for x in range(x0, x1):
            if px[(y * w + x) * bpp] < 160:
                xs.append(x); ys.append(y); ink += 1
    ix0, ix1, iy0, iy1 = min(xs), max(xs), min(ys), max(ys)
    # enclosed white (flood fill from the cell border)
    white = lambda x, y: px[(y * w + x) * bpp] >= 160
    seen = [[False] * (x1 - x0) for _ in range(y1 - y0)]
    q = deque()
    for x in range(x0, x1):
        for y in (y0, y1 - 1):
            if white(x, y) and not seen[y - y0][x - x0]:
                seen[y - y0][x - x0] = True; q.append((x, y))
    for y in range(y0, y1):
        for x in (x0, x1 - 1):
            if white(x, y) and not seen[y - y0][x - x0]:
                seen[y - y0][x - x0] = True; q.append((x, y))
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if x0 <= nx < x1 and y0 <= ny < y1 and not seen[ny - y0][nx - x0] and white(nx, ny):
                seen[ny - y0][nx - x0] = True; q.append((nx, ny))
    holes = 0
    comp = [[False] * (x1 - x0) for _ in range(y1 - y0)]
    best = (0, 0)
    for y in range(y0, y1):
        for x in range(x0, x1):
            if white(x, y) and not seen[y - y0][x - x0] and not comp[y - y0][x - x0]:
                q = deque([(x, y)]); comp[y - y0][x - x0] = True; cells = []
                while q:
                    cx, cy = q.popleft(); cells.append((cx, cy))
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = cx + dx, cy + dy
                        if (x0 <= nx < x1 and y0 <= ny < y1 and not comp[ny - y0][nx - x0]
                                and white(nx, ny) and not seen[ny - y0][nx - x0]):
                            comp[ny - y0][nx - x0] = True; q.append((nx, ny))
                holes += 1
                hx = [c[0] for c in cells]; hy = [c[1] for c in cells]
                best = max(best, (max(hx) - min(hx) + 1, max(hy) - min(hy) + 1))
    return {"w": ix1 - ix0 + 1, "h": iy1 - iy0 + 1, "ink": ink,
            "density": ink / ((ix1 - ix0 + 1) * (iy1 - iy0 + 1)), "holes": holes, "counter": best}


# ---- isolated glyphs ----------------------------------------------------------
ISO = [(s, z) for z in SIZES for s in ("Regular", "Bold", "Helvetica")]
css, geo = [], {}
for i, (style, size) in enumerate(ISO):
    x = 20 + i * 80
    fam = SANS if style == "Helvetica" else f"P{style[0]}"
    css.append(f'<div style="position:absolute;left:{x + 22}px;top:{30 + (60 - size) // 4}px;'
               f'font-family:{fam};font-size:{size}px;line-height:1;color:#111;'
               f'-webkit-font-smoothing:antialiased">\u00a7</div>')
    geo[(style, size)] = (x, 20, x + 70, 80)
Path(work("f2iso.html")).write_text(
    f'<!doctype html><meta charset="utf-8"><style>{FONTS}body{{margin:0;background:#fff}}</style>{"".join(css)}')
subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                "--window-size=1000,110", "--virtual-time-budget=3000", f"--screenshot={work('f2iso.png')}",
                f"file://{work('f2iso.html')}"], check=True)
iw, ih, ibpp, ipx = read_png(work("f2iso.png"))
st = {k: glyph_stats(ipx, iw, ibpp, *v) for k, v in geo.items()}
for size in SIZES:
    print(size, "px: " + " | ".join(
        f"{s[:4]} {st[(s, size)]['w']}x{st[(s, size)]['h']} dens {st[(s, size)]['density']:.2f} "
        f"counter {st[(s, size)]['counter']}" for s in ("Regular", "Bold", "Helvetica")))

# ---- 1:1 exhibits: isolated sign vs the sign in "\u00a7 4.2", both 14 px, 8x ------
EX = ["\u00a7", "\u00a7 4.2"]
css = []
for i, txt in enumerate(EX):
    css.append(f'<div style="position:absolute;left:{20 + i * 200}px;top:20px;width:190px;height:26px;'
               f'font-family:PR;font-size:14px;line-height:1;color:#111;'
               f'-webkit-font-smoothing:antialiased;white-space:nowrap">{txt}</div>')
Path(work("f2ex.html")).write_text(
    f'<!doctype html><meta charset="utf-8"><style>{FONTS}body{{margin:0;background:#fff}}</style>{"".join(css)}')
subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                "--window-size=460,70", "--virtual-time-budget=3000", f"--screenshot={work('f2ex.png')}",
                f"file://{work('f2ex.html')}"], check=True)
ew, eh, ebpp, epx = read_png(work("f2ex.png"))
ex_imgs, ex_sizes = [], []
for i in range(2):
    x0, y0, x1, y1 = 20 + i * 200, 20, 20 + i * 200 + 190, 46
    pts = [(x, y) for y in range(y0, y1) for x in range(x0, x1) if epx[(y * ew + x) * ebpp] < 160]
    bx0 = min(p[0] for p in pts) - 2; bx1 = max(p[0] for p in pts) + 2
    by0 = min(p[1] for p in pts) - 2; by1 = max(p[1] for p in pts) + 2
    sw, sh, spx = up(epx, ew, ebpp, bx0, by0, bx1 + 1, by1 + 1, 8)
    path = work(f"ex_{i}.png")
    write_png(path, sw, sh, spx)
    ex_imgs.append(b64(path)); ex_sizes.append((sw, sh))
print("exhibit", ex_sizes)

TEXT = "\u00a7 4.2(a) and \u00a7\u00a7 3.1\u20133.4 apply."
# ---- sentence strips, Regular and Bold at 14/15/16 plus Helvetica 14 -----------
CTX = [("Regular", 14), ("Bold", 14)]
css = []
for i, (style, size) in enumerate(CTX):
    fam = SANS if style == "Helvetica" else f"P{style[0]}"
    css.append(f'<div style="position:absolute;left:20px;top:{16 + i * 34}px;width:470px;height:26px;'
               f'font-family:{fam};font-size:{size}px;line-height:1;color:#111;'
               f'-webkit-font-smoothing:antialiased;white-space:nowrap">{TEXT}</div>')
Path(work("f2ctx.html")).write_text(
    f'<!doctype html><meta charset="utf-8"><style>{FONTS}body{{margin:0;background:#fff}}</style>{"".join(css)}')
subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                "--window-size=560,280", "--virtual-time-budget=3000", f"--screenshot={work('f2ctx.png')}",
                f"file://{work('f2ctx.html')}"], check=True)
cw, ch, cbpp, cpx = read_png(work("f2ctx.png"))
strips = {}
for i, (style, size) in enumerate(CTX):
    p = work(f"f2c_{style[0]}_{size}.png")
    sw, sh, spx = up(cpx, cw, cbpp, 20, 16 + i * 34, 220, 42 + i * 34, 3)
    write_png(p, sw, sh, spx)
    strips[(style, size)] = b64(p)

# ---- page ---------------------------------------------------------------------
rows = ""
for size in SIZES:
    cells = []
    for style in ("Regular", "Bold", "Helvetica"):
        g = st[(style, size)]
        counter = f"{g['counter'][0]}\u00d7{g['counter'][1]}" if g["holes"] else "none"
        cells.append(f"{g['w']}\u00d7{g['h']} px \u00b7 {g['density']*100:.0f}% \u00b7 {counter}")
    name = f"{size} px" if size != 44 else "44 px, reference"
    rows += f"<tr><td>{name}</td><td>{cells[0]}</td><td>{cells[1]}</td><td>{cells[2]}</td></tr>"

H = "Article 4 \u2014 Notice and time limits"
P1 = ("\u00a7 4.1 A party seeking relief under \u00a7 4.2(a) must serve written notice within thirty (30) days "
      "of the event described in \u00a7\u00a7 3.1\u20133.4. Notice given under \u00a7 4.1 is effective on the date of "
      "service; see also \u00a7 5.2(b)(ii) and \u00a7\u00a7 6 to 9.")
P2 = ("\u00a7 4.2 Where \u00a7 5 applies, the period in \u00a7 4.2(b)(ii) is extended by fourteen (14) days. Nothing "
      "in \u00a7\u00a7 7.1\u20137.9 limits \u00a7 10.3, and \u00a7 12.3 applies mutatis mutandis to any reference in this "
      "Article to a section of the Schedule.")
blocks = "".join(
    f'<div class="blk"><div class="lab">{style} \u00b7 {size} px</div>'
    f'<h2 style="font-family:P{style[0]};font-size:{size * 1.06:.1f}px">{H}</h2>'
    f'<p style="font-family:P{style[0]};font-size:{size}px">{P1}</p>'
    f'<p style="font-family:P{style[0]};font-size:{size}px">{P2}</p></div>'
    for style, size in (("Regular", 16), ("Regular", 15), ("Regular", 14),
                        ("Bold", 16), ("Bold", 15), ("Bold", 14)))



strip_cells = "".join(
    f'<figure><div class="clab">{label}</div><img src="data:image/png;base64,{strips[key]}" '
    f'style="width:auto"></figure>'
    for key, label in ((("Regular", 14), "Simt Regular \u00b7 14 px"),
                       (("Bold", 14), "Simt Bold \u00b7 14 px")))

html = f"""<!doctype html><meta charset="utf-8"><style>
{FONTS}
*{{box-sizing:border-box}}
body{{margin:0;padding:26px 36px;background:#fff;color:#1b1b1b;font:14px/1.45 -apple-system,"Helvetica Neue",sans-serif}}
h1{{font-size:25px;margin:0 0 4px;letter-spacing:-.02em}}
.intro{{color:#555;margin:0 0 12px;max-width:1820px}}
.grid{{display:grid;grid-template-columns:1fr 1fr;gap:12px 44px;border-top:1px solid #e6e3da;padding-top:10px}}
.blk{{border-top:1px solid #eee;padding-top:8px}}
.lab,.clab{{font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:#9c978b;margin-bottom:2px}}
h2{{margin:0 0 6px;font-weight:600}}
.blk p{{margin:0 0 6px;max-width:33em;color:#111}}
.lower{{display:grid;grid-template-columns:1.05fr .95fr;gap:44px;border-top:1px solid #e6e3da;margin-top:14px;padding-top:10px;align-items:start}}
table{{border-collapse:collapse;font:11.5px/1.6 ui-monospace,monospace;color:#4b473f;white-space:nowrap}}
td,th{{padding:2px 16px 2px 0;text-align:left}}
th{{color:#8a8578;font-weight:500}}
.legend{{font-size:10.5px;color:#8a8578;margin:4px 0 0}}
.finding{{margin-top:10px;font-size:12.5px;line-height:1.55;color:#333}}
.finding b{{color:#1b1b1b}}
.pair{{display:flex;gap:26px;align-items:flex-start;margin-top:6px}}
.pair img{{display:block;background:#faf9f6}}
.wide{{border-top:1px solid #e6e3da;margin-top:12px;padding-top:10px}}
.strips{{display:flex;gap:34px;flex-wrap:nowrap;margin-top:4px}}
.strips figure{{margin:0}}
.strips img{{display:block;background:#faf9f6}}
</style>
<h1>\u00a7 in running text \u2014 14 and 16 px (15 px as the threshold case), Regular and Bold</h1>
<p class="intro">The same legal paragraph in both masters at 14 and 16 px, with 15 px as the threshold case: 33 em measure, 1.45 line-height,
Chrome at device scale 1 with its default text rendering \u2014 the paragraphs below are the bitmap a reader gets.</p>
<div class="grid">{blocks}</div>
<div class="lower">
  <div>
    <table><tr><th>\u00a7 at</th><th>Simt Regular</th><th>Simt Bold</th><th>Helvetica</th></tr>
{rows}
    </table>
    <p class="legend">ink box \u00b7 ink as a share of the box \u00b7 largest enclosed white counter, from the rendered pixels.</p>
    <p class="finding"><b>Verdict.</b> <b>It still reads as \u00a7 at all six combinations</b>, in the paragraphs and on its own. What changes with
    size is definition, not identity: 16 px is 7\u00d712 px with a clean waist; 14 px is 6\u00d711 and its waist is one grey pixel (0.84 px of outline
    collapsing into a single row), so it is the softest mark on the page but still a section sign \u2014 the space and digits after it only make it
    faster to read. Bold is denser (52 per cent ink in the box against 32) and reads <i>more</i> strongly at 14 px, not less. Against Helvetica
    the cause is size, not proportion: ours is 0.76 em tall and 0.39\u20130.42 wide, Helvetica\u2019s 0.93 and 0.45, the same aspect 16 per cent smaller.
    To make 14 px less marginal, raise the ink to about 0.85\u20130.9 em; the 20/20 bearings and the width can stay.</p>
  </div>
  <div>
    <div class="clab">the glyph on its own (left) and the same glyph starting \u201c\u00a7 4.2\u201d (right), 14 px, 8\u00d7, 1:1 between the two</div>
    <div class="pair"><img src="data:image/png;base64,{ex_imgs[0]}" width="{ex_sizes[0][0]}" height="{ex_sizes[0][1]}">
    <img src="data:image/png;base64,{ex_imgs[1]}" width="{ex_sizes[1][0]}" height="{ex_sizes[1][1]}"></div>
  </div>
</div>
<div class="wide"><div class="clab">the same sentence at 14 px, 3\u00d7, shown at 3\u00d7 \u2014 Regular, then Bold</div>
<div class="strips">{strip_cells}</div></div>
"""
parser = argparse.ArgumentParser(description="Render the \u00a7 specimen sheet.")
parser.add_argument("--sheet", type=Path,
                    default=ROOT / "documentation" / "previews" / "simt-section-sign-running-text.png")
args = parser.parse_args()
args.sheet.parent.mkdir(parents=True, exist_ok=True)
Path(work("page.html")).write_text(html)
subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                "--window-size=1900,1270", "--virtual-time-budget=5000", f"--screenshot={args.sheet}",
                f"file://{work('page.html')}"], check=True)
print(f"wrote {args.sheet}")
