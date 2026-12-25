#!/usr/bin/env python3
"""Draw the release preview images from the built fonts.

    python scripts/preview_sheets.py [--font-dir fonts/ttf] [--out documentation/previews]

Writes seven PNGs: a character-set overview for each weight, the matched
Latin and Arabic hero the README shows, and the Arabic joining-forms sheet.
Each is an HTML page that embeds the TTFs, shot by headless Chrome, so the
text is shaped by the browser exactly as a reader sees it.
"""

import argparse
import base64
import html
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
VERSION = re.search(r'^VERSION = "([^"]+)"', (ROOT / "sources" / "build.py").read_text(), re.M).group(1)
STYLES = {"Light": 300, "Regular": 400, "Medium": 500, "SemiBold": 600, "Bold": 700}

CSS = """
body{margin:0;background:#EEF1F5;color:#15233F;font-family:'Simt Font';width:1600px}
.page{padding:56px 64px}
.tag{font:500 20px -apple-system,'Helvetica Neue',sans-serif;color:#56657D;display:flex;justify-content:space-between;
     border-bottom:2px solid #C9D2DE;padding-bottom:14px;margin-bottom:28px}
.ar{direction:rtl;text-align:right}
.hero{font-size:150px;line-height:1.15;display:flex;justify-content:space-between;align-items:baseline}
.set{font-size:44px;line-height:1.55;margin:18px 0;overflow-wrap:anywhere}
.text{display:grid;grid-template-columns:1fr 1fr;gap:56px;font-size:24px;line-height:1.65;margin-top:26px}
.text .ar{font-size:26px;line-height:1.85}
.needle{color:#D7263D}
.forms{display:grid;grid-template-columns:repeat(4,1fr);direction:rtl;font-size:84px;line-height:1.55;text-align:center}
.forms .h{font:500 18px -apple-system,'Helvetica Neue',sans-serif;color:#56657D;direction:ltr}
.forms div{border-top:1px solid #C9D2DE}
.pairs{display:grid;grid-template-columns:1fr 1fr;gap:8px 56px;direction:rtl;margin-top:36px}
.pairs p{font-size:60px;line-height:1.5;margin:0;border-top:1px solid #C9D2DE;padding-top:10px}
.pairs p span{color:#56657D;font:500 18px -apple-system,'Helvetica Neue',sans-serif;display:block;direction:ltr;text-align:right}
"""

LATIN = ("ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>"
         "0123456789 .,:;!?¡¿&amp;@#%*/+−=×÷&lt;&gt;€$£¥₹°§¶<br>"
         "‘’“”«»‹›()[]{}–—… ÀÁÂÄÅÆÇÉÈÊËÍÎÏÑÓÔÖØŒÚÛÜŸ ßàáâäåæçéèêëíîïñóôöøœúûüÿ")
ARABIC = ("ا أ إ آ ء ب ت ث پ ج ح خ چ د ذ ر ز ژ س ش ص ض ط ظ ع غ ف ق ك ک گ ل م ن ه ة و ؤ ي ى ئ ی<br>"
          "ٹ ڈ ڑ ں ھ ہ ے ٱ ݣ ٮ ٯ ڡ · ۰۱۲۳۴۵۶۷۸۹ · ٪ ؉ ٫ ٬ ؍ ٭ ۔ ﴿ ﴾<br>"
          "لا لأ لإ لآ لٱ · بَ بِ بُ بّ بْ بً بٍ بٌ · ٠١٢٣٤٥٦٧٨٩ · ، ؛ ؟")
TEXT_LA = ("A bearing is the angle a traveller holds against north. Simt draws every terminal on one "
           "bearing, so Latin leans the way it is read, and its Arabic answers from the other side.")
TEXT_AR = "السمت هو الاتجاه الذي يسلكه المسافر نحو هدفه، كالبوصلة التي تشير دائماً إلى الشمال. والخط الذي يحفظ وجهته يبقى واضحاً مهما طال الطريق."

FORMS = "ب ج ح خ ع ك ه س".split()
PAIRS = [("نحن  نعن", "hah and ain, medial"), ("حب  عب", "hah and ain, initial"), ("جمل  عمل", "jeem and ain"),
         ("محمد شجرة خبز چای", "the hah family in words")]


def faces(font_dir: Path) -> str:
    out = []
    for style, weight in STYLES.items():
        data = base64.b64encode((font_dir / f"SimtFont-{style}.ttf").read_bytes()).decode()
        out.append(f"@font-face{{font-family:'Simt Font';font-weight:{weight};"
                   f"src:url(data:font/ttf;base64,{data}) format('truetype')}}")
    return "\n".join(out)


def tag(left: str) -> str:
    return f'<div class="tag"><span>{left}</span><span>Simt Font · version {VERSION}</span></div>'


def overview(style: str) -> tuple[str, int]:
    w = STYLES[style]
    body = (f'<div class="page" style="font-weight:{w}">{tag(style + " · Latin and Arabic")}'
            f'<div class="hero"><span>Simt<span class="needle">.</span></span><span lang="ar">سمت</span></div>'
            f'<p class="set">{LATIN}</p><p class="set ar" lang="ar">{ARABIC}</p>'
            f'<div class="text"><p>{html.escape(TEXT_LA)}</p><p class="ar" lang="ar">{TEXT_AR}</p></div></div>')
    return body, 1170


def matched() -> tuple[str, int]:
    rows = []
    for style, w in STYLES.items():
        rows.append(f'<div class="hero" style="font-weight:{w};font-size:120px">'
                    f'<span>Bearing</span><span lang="ar">سمت الطريق</span></div>')
    body = (f'<div class="page">{tag("Latin and Arabic on one baseline · Light, Regular, Medium, SemiBold and Bold")}{"".join(rows)}'
            f'<div class="text" style="font-size:30px"><p>Hold the bearing, keep the line.</p>'
            f'<p class="ar" lang="ar">احفظ السمت تحفظ الطريق.</p></div></div>')
    return body, 980


def forms() -> tuple[str, int]:
    cells = [f'<div class="h">{n}</div>' for n in ("isolated", "initial", "medial", "final")]
    for ch in FORMS:
        cells += [f"<div>{ch}</div>", f"<div>{ch}ـ</div>",
                  f"<div>ـ{ch}ـ</div>", f"<div>ـ{ch}</div>"]
    pairs = "".join(f'<p lang="ar">{t}<span>{html.escape(n)}</span></p>' for t, n in PAIRS)
    body = (f'<div class="page">{tag("Arabic joining forms · Regular")}'
            f'<div class="forms" lang="ar">{"".join(cells)}</div><div class="pairs">{pairs}</div></div>')
    return body, 1560


def shoot(body: str, height: int, out: Path, font_dir: Path) -> None:
    page = f"<!doctype html><meta charset=utf-8><style>{faces(font_dir)}{CSS}</style>{body}"
    work = Path(tempfile.mkdtemp())
    (work / "sheet.html").write_text(page)
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    f"--window-size=1600,{height}", "--force-device-scale-factor=1",
                    "--virtual-time-budget=5000", f"--screenshot={out.resolve()}",
                    f"file://{work}/sheet.html"], check=True, capture_output=True)
    print(f"wrote {out}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--font-dir", type=Path, default=ROOT / "fonts" / "ttf")
    parser.add_argument("--out", type=Path, default=ROOT / "documentation" / "previews")
    args = parser.parse_args()
    for style in STYLES:
        shoot(*overview(style), args.out / f"SimtFont-{style}-overview.png", args.font_dir)
    shoot(*matched(), args.out / "latin-arabic-matched.png", args.font_dir)
    shoot(*forms(), args.out / "simt-arabic-forms.png", args.font_dir)


if __name__ == "__main__":
    main()
