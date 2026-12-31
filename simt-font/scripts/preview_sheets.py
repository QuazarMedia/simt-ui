#!/usr/bin/env python3
"""Draw the release preview images from the built fonts.

    python scripts/preview_sheets.py [--family ID] [--font-dir fonts/ttf] [--out documentation/previews]

Writes for each family a character-set overview for each weight, the matched
Latin and Arabic hero the README shows and the Arabic joining-forms sheet,
for each family that adds characters a sheet of those, and for each family but
Simt Font a sheet of running text set in both, Simt Font above. It also writes one
sheet of the pair, Simt Display over Simt Text.
The pair sheet needs both of them chosen, as they are without --family.
Each is an HTML page that embeds the TTFs, shot by headless Chrome, so the
text is shaped by the browser exactly as a reader sees it.
"""

import argparse
import base64
import html
import subprocess
import sys
import tempfile
import unicodedata
from collections.abc import Sequence
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "sources"))

from families import Family, add_family_option, chosen_families, family as family_record  # noqa: E402
from latin_base import LATIN_CORE_CODEPOINTS  # noqa: E402

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
# What running text is compared with, from the committed fonts.
REFERENCE = family_record("SimtFont")
REFERENCE_DIR = ROOT / "fonts" / "ttf"
RUNNING_SIZES = (12, 14, 16, 22)
# The families made to be set together, and the sizes their sheet shows them at.
HEADING, BODY = family_record("SimtDisplay"), family_record("SimtText")
PAIR_SIZES = ((48, 17), (24, 14))
# Format characters and spaces: nothing to show on a sheet.
NO_INK = ("Cf", "Zs")

CSS = """
body{margin:0;background:#EEF1F5;color:#15233F;width:1600px}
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
.run{display:grid;grid-template-columns:1fr 1fr;column-gap:56px;line-height:1.5;border-top:1px solid #C9D2DE}
.run .h{grid-column:1/-1;font:500 15px -apple-system,'Helvetica Neue',sans-serif;color:#56657D;margin-top:10px}
.run p{margin:6px 0 10px}
.run h2{margin:6px 0 0;line-height:1.3}
.run .wide{grid-column:1/-1;font-size:34px}
.new h3{font:500 18px -apple-system,'Helvetica Neue',sans-serif;color:#56657D;margin:22px 0 4px;
        border-top:1px solid #C9D2DE;padding-top:8px}
.new p{font-size:25px;line-height:40px;margin:0;word-spacing:2px}
"""

LATIN = ("ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>"
         "0123456789 .,:;!?¡¿&amp;@#%*/+−=×÷&lt;&gt;€$£¥₹°§¶<br>"
         "‘’“”«»‹›()[]{}–—… ÀÁÂÄÅÆÇÉÈÊËÍÎÏÑÓÔÖØŒÚÛÜŸ ßàáâäåæçéèêëíîïñóôöøœúûüÿ")
ARABIC = ("ا أ إ آ ء ب ت ث پ ج ح خ چ د ذ ر ز ژ س ش ص ض ط ظ ع غ ف ق ك ک گ ل م ن ه ة و ؤ ي ى ئ ی<br>"
          "ٹ ڈ ڑ ں ھ ہ ے ٱ ݣ ٮ ٯ ڡ · ۰۱۲۳۴۵۶۷۸۹ · ٪ ؉ ٫ ٬ ؍ ٭ ۔ ﴿ ﴾<br>"
          "لا لأ لإ لآ لٱ · بَ بِ بُ بّ بْ بً بٍ بٌ · ٠١٢٣٤٥٦٧٨٩ · ، ؛ ؟")
TEXT_LA = ("A bearing is the angle a traveller holds against north. Simt draws every terminal on one "
           "bearing, so Latin leans the way it is read, and its Arabic answers from the other side.")
HEADING_LA, HEADING_AR = "Hold the bearing", "احفظ السمت"
TEXT_AR = "السمت هو الاتجاه الذي يسلكه المسافر نحو هدفه، كالبوصلة التي تشير دائماً إلى الشمال. والخط الذي يحفظ وجهته يبقى واضحاً مهما طال الطريق."
MIXED = ((f"{HEADING.name} and {BODY.name} ", "سمت الطريق"), (" hold one bearing, 2026 ", "٢٠٢٦"))

FORMS = "ب ج ح خ ع ك ه س".split()
PAIRS = [("نحن  نعن", "hah and ain, medial"), ("حب  عب", "hah and ain, initial"), ("جمل  عمل", "jeem and ain"),
         ("محمد شجرة خبز چای", "the hah family in words")]


def faces(family: Family, font_dir: Path) -> str:
    out = []
    for style in family.styles:
        data = base64.b64encode((font_dir / f"{family.id}-{style}.ttf").read_bytes()).decode()
        out.append(f"@font-face{{font-family:'{family.name}';font-weight:{family.weights[style]['wght']};"
                   f"src:url(data:font/ttf;base64,{data}) format('truetype')}}")
    return "\n".join(out)


def tag(family: Family, left: str) -> str:
    return f'<div class="tag"><span>{left}</span><span>{family.name} · version {family.version}</span></div>'


def overview(family: Family, style: str) -> tuple[str, int]:
    w = family.weights[style]["wght"]
    body = (f'<div class="page" style="font-weight:{w}">{tag(family, style + " · Latin and Arabic")}'
            f'<div class="hero"><span>Simt<span class="needle">.</span></span><span lang="ar">سمت</span></div>'
            f'<p class="set">{LATIN}</p><p class="set ar" lang="ar">{ARABIC}</p>'
            f'<div class="text"><p>{html.escape(TEXT_LA)}</p><p class="ar" lang="ar">{TEXT_AR}</p></div></div>')
    return body, 1170


def matched(family: Family) -> tuple[str, int]:
    rows = []
    for style in family.styles:
        rows.append(f'<div class="hero" style="font-weight:{family.weights[style]["wght"]};font-size:120px">'
                    f'<span>Bearing</span><span lang="ar">سمت الطريق</span></div>')
    names = f'{", ".join(family.styles[:-1])} and {family.styles[-1]}'
    body = (f'<div class="page">{tag(family, "Latin and Arabic on one baseline · " + names)}{"".join(rows)}'
            f'<div class="text" style="font-size:30px"><p>Hold the bearing, keep the line.</p>'
            f'<p class="ar" lang="ar">احفظ السمت تحفظ الطريق.</p></div></div>')
    return body, 980


def forms(family: Family) -> tuple[str, int]:
    cells = [f'<div class="h">{n}</div>' for n in ("isolated", "initial", "medial", "final")]
    for ch in FORMS:
        cells += [f"<div>{ch}</div>", f"<div>{ch}ـ</div>",
                  f"<div>ـ{ch}ـ</div>", f"<div>ـ{ch}</div>"]
    pairs = "".join(f'<p lang="ar">{t}<span>{html.escape(n)}</span></p>' for t, n in PAIRS)
    body = (f'<div class="page">{tag(family, "Arabic joining forms · Regular")}'
            f'<div class="forms" lang="ar">{"".join(cells)}</div><div class="pairs">{pairs}</div></div>')
    return body, 1560


def added(family: Family) -> tuple[str, int]:
    """The characters the family adds that show ink, in every weight; a mark stands
    on the dotted circle."""
    rows = []
    for kind, characters in family.added:
        shown = " ".join(("◌" if unicodedata.combining(ch) else "") + ch for ch in characters
                         if unicodedata.category(ch) not in NO_INK
                         and ord(ch) not in LATIN_CORE_CODEPOINTS)
        lines = "".join(f'<p style="font-weight:{family.weights[style]["wght"]}">{html.escape(shown)}</p>'
                        for style in family.styles)
        rows.append(f"<h3>{kind}</h3>{lines}")
    title = f'New characters · {", ".join(family.styles)}'
    height = 210 + len(family.added) * (62 + 40 * len(family.styles))
    return f'<div class="page new">{tag(family, title)}{"".join(rows)}</div>', height


def running(family: Family) -> tuple[str, int]:
    rows = []
    for size in RUNNING_SIZES:
        for shown in (REFERENCE, family):
            rows.append(f'<div class="run" style="font-family:\'{shown.name}\';font-size:{size}px">'
                        f'<div class="h">{shown.name} · {size} px</div><p>{html.escape(TEXT_LA)}</p>'
                        f'<p class="ar" lang="ar">{TEXT_AR}</p></div>')
    body = f'<div class="page">{tag(family, "Running text beside " + REFERENCE.name)}{"".join(rows)}</div>'
    return body, 1160


def pair() -> tuple[str, int]:
    rows = []
    for heading_size, body_size in PAIR_SIZES:
        heading = f"font-family:'{HEADING.name}';font-size:{heading_size}px"
        rows.append(f'<div class="run" style="font-size:{body_size}px">'
                    f'<div class="h">{heading_size} px over {body_size} px</div>'
                    f'<h2 style="{heading}">{HEADING_LA}</h2><h2 class="ar" lang="ar" style="{heading}">{HEADING_AR}</h2>'
                    f'<p>{html.escape(TEXT_LA)}</p><p class="ar" lang="ar">{TEXT_AR}</p></div>')
    mixed = "".join(f'{latin}<span lang="ar">{arabic}</span>' for latin, arabic in MIXED)
    for shown in (HEADING, BODY):
        for style in shown.styles:
            rows.append(f'<div class="run" style="font-family:\'{shown.name}\';font-weight:{shown.weights[style]["wght"]}">'
                        f'<div class="h">{shown.name} · {style}</div><p class="wide">{mixed}</p></div>')
    title = f"Headings, over text in {BODY.name} {BODY.version}"
    return f'<div class="page">{tag(HEADING, title)}{"".join(rows)}</div>', 1130


def shoot(sheet: tuple[str, int], out: Path, shown: Sequence[tuple[Family, Path]]) -> None:
    """Shoot a sheet set in the first of the `shown` families; each comes with
    the directory of its TTFs."""
    body, height = sheet
    fonts = "\n".join(faces(family, font_dir) for family, font_dir in shown)
    page = (f"<!doctype html><meta charset=utf-8><style>{fonts}{CSS}"
            f"body{{font-family:'{shown[0][0].name}'}}</style>{body}")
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
    add_family_option(parser)
    parser.add_argument("--font-dir", type=Path, default=ROOT / "fonts" / "ttf")
    parser.add_argument("--out", type=Path, default=ROOT / "documentation" / "previews")
    args = parser.parse_args()
    chosen = chosen_families(args)
    for family in chosen:
        own = [(family, args.font_dir)]
        for style in family.styles:
            shoot(overview(family, style), args.out / f"{family.id}-{style}-overview.png", own)
        shoot(matched(family), args.out / f"{family.sheet_prefix}latin-arabic-matched.png", own)
        shoot(forms(family), args.out / f"{family.sheet_prefix}simt-arabic-forms.png", own)
        if family.added:
            shoot(added(family), args.out / f"{family.id}-new-characters.png", own)
        if family != REFERENCE:
            shoot(running(family), args.out / f"{family.id}-running-text.png",
                  [*own, (REFERENCE, REFERENCE_DIR)])
    if HEADING in chosen and BODY in chosen:
        shoot(pair(), args.out / f"{HEADING.id}-{BODY.id}-pair.png",
              [(HEADING, args.font_dir), (BODY, args.font_dir)])


if __name__ == "__main__":
    main()
