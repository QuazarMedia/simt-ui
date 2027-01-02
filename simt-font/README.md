# Simt Display, Simt Text and Simt Font

Project release **0.11.0**.

Latin and Arabic typefaces by Said Elimam on the theme of direction, compass and space.
Simt (سمت) means azimuth, the bearing a traveller holds.

| Family | Use it for | Version | Weights |
| --- | --- | --- | --- |
| **Simt Display** | headings, from about 24 px up | 1.103 | Regular 400, SemiBold 600, Bold 700 |
| **Simt Text** | body and interface text, below about 24 px | 1.103 | Regular 400, Medium 500, SemiBold 600, Bold 700 |
| **Simt Font** | the earlier single family | 2.303 | Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700 |

Simt Font is still supported: nothing that uses it needs to change.

## The pair

![Simt Display headings over Simt Text, Latin and Arabic](documentation/previews/SimtDisplay-SimtText-pair.png)

Simt Display and Simt Text share one skeleton: the letter proportions, one oval nib, the
slanted dot, the flat horizon endings, Arabic that mirrors the Latin, and the same character
set. They differ where size asks for it.

Beyond the characters of Simt Font, both have arrows, mathematics and the foot and inch marks
`′ ″`, small figures and fractions, more currencies, text signs and Latin and Arabic letters,
and shapes and key signs.

| | Simt Display | Simt Text |
| --- | --- | --- |
| Bearing cut | 30° | 9° |
| `o`, `O`, `Q` and Arabic meem | open | closed |
| x-height, ascender, descender | 520, 750, −220 | 540, 756, −224 |
| Zero | dotted | plain and narrow |
| Spacing and contrast | tighter, finer horizontals | looser, lower contrast |

![Simt Display Regular character set](documentation/previews/SimtDisplay-Regular-overview.png)

![Simt Text Regular character set](documentation/previews/SimtText-Regular-overview.png)

![The characters Simt Text adds to those of Simt Font](documentation/previews/SimtText-new-characters.png)

## Simt Font

Its bearing cut is 22°, its `o` and meem are closed, its x-height, ascender and descender are
520, 750 and −220, and its zero is dotted.

![Simt Font Latin and Arabic in its five weights](documentation/previews/latin-arabic-matched.png)

## Author

- **Designer:** Said Elimam
- **Website:** <https://saidelimam.com>
- **Contact:** <contact@saidelimam.com>

## License

This Font Software is licensed under the **SIL Open Font License, Version 1.1**
(see `OFL.txt`, full text at <https://openfontlicense.org>).

Copyright (c) 2026 Said Elimam.

No Reserved Font Name is set, so modified versions may keep the name
"Simt Font", "Simt Display" or "Simt Text" provided the OFL conditions are met
(plainly declare the derivation, ship the license, do not sell the fonts by themselves).

## What's included

- `fonts/ttf/` — one TTF for each family and weight, named `<Family>-<Weight>.ttf`, such as
  `SimtText-Medium.ttf` (install these on desktop)
- `fonts/webfonts/` — the same faces as WOFF2 and WOFF (for websites)
- `simt-specimen.html` — open it in a browser to type and test all three families
- `documentation/previews/` — for each family, character-set overviews for each weight, a matched
  Latin and Arabic sheet and the Arabic joining forms; for Simt Display and Simt Text the
  characters they add and running text beside Simt Font; and the pair sheet. All are drawn by
  `scripts/preview_sheets.py`
- `sources/` — the Python build scripts and OpenType feature files; `sources/families.py` holds
  one record for each family
- `sources/ufo/` — editable UFO 3 masters for every face and one designspace for each family
- `sources/export_ufo.py` — writes the editable sources from the drawing's cubic outlines
- `sources/build.sh` — one-command reproducible build and source verification
- `requirements.txt` — pinned build dependencies (fontTools, skia-pathops, uharfbuzz, brotli)
- `scripts/check-integrity.py` — offline verification script (checksums, name table, cmap, license)
- `scripts/check_release.py` — holds the release tag, `NOTICE` and the binaries to each other
- `scripts/check_ufo_sources.py` — verifies that each TTF glyph is the build's conversion of its UFO master, and the metrics, Unicode mappings, metadata and features
- `scripts/check_outlines.py` — outline gate: merged contours, points at the extremes, no near misses of the vertical zones, no short, jaggy or collinear segments, no steps where strokes meet, no ripples in a curve
- `scripts/check_design.py` — design invariants: one nib, one set of heights, one spacing table, distinct I l 1 and O 0, Arabic joins, harakat that stack clear, hamzas and small tahs clear of their letter and open, accented letters kerned as their base, alef and lam as tall as l
- `scripts/check_shaping.py` — Arabic shaping through HarfBuzz: joining forms and lam-alef, the same in Arabic, Persian and Urdu, and no collision between dots, marks and neighbouring letters
- `scripts/check_fontspector_report.py` — narrow QA gate for the documented U+0331 subset-data issue
- `scripts/package_google_fonts.py` — builds the exact `ofl/simtfont` contribution package (Simt Font only)
- `google-fonts/` — Google Fonts metadata and article templates
- `AUTHORS.txt`, `CONTRIBUTORS.txt` — author and contributor records
- `checksums.sha256` — SHA-256 manifest of the font binaries
- `OFL.txt`, `NOTICE` — license and provenance notices

Changes in each release are in the repository's [CHANGELOG](../CHANGELOG.md).

## The design rules

1. **Bearing wedges.** Every stem and Arabic tooth starts with a cut at one angle for each
   family. It rises to the right in Latin and to the left in Arabic, the reading direction of
   each script.
2. **One nib.** An oval nib draws every stroke in both scripts, so horizontals run thinner
   than verticals and arches and bowls thin as they leave a stem. Latin and Arabic share its
   weight and the square, slanted dot. The dots of punctuation keep its cut top on a
   level foot.
3. **Horizon finals.** Arabic final forms sweep low and thin to a fine tip.
4. **Matched heights.** Alef and lam stand as high as the Latin `l`. In Simt Font the Arabic
   teeth stand at 580 units, a little over the x-height, and every short letter rises near
   them, so a word keeps its shape at small sizes. In Simt Display and Simt Text the short
   uprights stand at about half the height of the alef, and the round heads and points a little
   higher, so dots sit lower and the letters that end a word run shorter.

## Technical specifications

- 1000 units per em; cap height 700; x-height, ascender and descender as in the tables above
- Every face of Simt Display and Simt Text has 781 glyphs and 638 encoded characters; every
  face of Simt Font has 574 glyphs and 434 encoded characters
- Latin: the complete 319-codepoint Google Fonts Latin Core glyphset, selected
  Extended-A letters, Œ œ æ, € and common symbols
- Simt Display and Simt Text add: all of Latin Extended-A, the letters that transliterate
  Arabic, arrows, mathematics and primes, superior and inferior figures and fractions, more
  currencies and text signs, spaces, shapes and key signs
- Arabic: all of GF Arabic Core, including the Persian and Urdu letters, lam-alef ligatures,
  harakat, hamza and madda marks, superscript alef, Arabic-Indic and Persian digits, Arabic
  punctuation and tatweel; Simt Display and Simt Text add ڤ ڨ ڭ, ﷼, ؋ and the direction
  controls
- OpenType: `init`, `medi`, `fina` (contextual forms), `rlig` (lam-alef), `mark` and `mkmk`
  (vowel placement, including stacked marks such as shadda + fatha), `kern` (Latin), GDEF classes
- Vertical metrics: typographic metrics with USE_TYPO_METRICS on, hhea matching them for equal
  line height on Mac and Windows; win metrics cover every glyph so nothing clips
- Outlines: one merged contour set per glyph, points at extremes, no overlaps; cubic in the UFO
  masters, quadratic in the TTFs
- `gasp` set for smooth rendering (the font is unhinted); `meta` table declares Latin and Arabic
- Tested with HarfBuzz shaping (the engine used by Chrome, Firefox, Android and LibreOffice)

## Using it on the web

Self-host the WOFF2 files; the WOFF files are there for browsers that cannot read WOFF2. For headings in Simt Display and everything else in Simt Text:

```css
@font-face { font-family: "Simt Display"; src: url("SimtDisplay-SemiBold.woff2") format("woff2"); font-weight: 600; font-display: swap; }
@font-face { font-family: "Simt Display"; src: url("SimtDisplay-Bold.woff2") format("woff2"); font-weight: 700; font-display: swap; }
@font-face { font-family: "Simt Text"; src: url("SimtText-Regular.woff2") format("woff2"); font-weight: 400; font-display: swap; }
@font-face { font-family: "Simt Text"; src: url("SimtText-Bold.woff2") format("woff2"); font-weight: 700; font-display: swap; }
body { font-family: "Simt Text", system-ui, sans-serif; line-height: 1.6; }
h1, h2 { font-family: "Simt Display", system-ui, sans-serif; }  /* for headings of 24 px and more */
:lang(ar) { line-height: 1.8; }  /* Arabic marks and descenders need a little more room */
```

The SIMT Design site serves each family by itself, with cross-origin headers, so a page links
only what it uses. Simt Display and Simt Text are there from the site deployment that follows
this release:

```html
<link rel="stylesheet" href="https://design.simt.app/font/simt-display/font.css">
<link rel="stylesheet" href="https://design.simt.app/font/simt-text/font.css">
```

For Simt Font, link `https://design.simt.app/font/simt-font/font.css`.

## Rebuilding

Requires Python 3.10+. From `simt-font/`:

```bash
./sources/build.sh                                  # every family, into the committed files
./sources/build.sh --family SimtText --out build    # one family, into build/
```

`--family` takes `SimtFont`, `SimtDisplay` or `SimtText` and may be repeated; the check scripts
take it too, and cover every family without it. With `--out`, nothing committed is touched.

The script creates a local virtual environment, installs the pinned requirements, writes
TTF, WOFF2 and WOFF files (to `fonts/` unless `--out` says otherwise), regenerates the UFO
sources, and verifies source parity, design regressions, outline quality and Arabic shaping.
All proportions live in the `sources/latin*.py` and `sources/arabic*.py` modules; stroke
weights and the values that set the families apart are in `sources/families.py`.

For Google Fonts design review, open `sources/ufo/SimtFont.designspace` in a UFO-compatible
editor. Each master contains editable cubic outlines, components, advances, Unicode
mappings, font metadata and `features.fea`. The parametric Python sources remain the
reproducible build authority; port direct UFO edits back into the generator before
rebuilding, because `sources/export_ufo.py` rewrites the UFO files from the generator's
cubic outlines (the TTFs are converted from the same outlines).

## Verification

The integrity script is offline and uses only the Python 3 standard library:

```bash
python3 scripts/check-integrity.py
```

It checks the SHA-256 manifest of every font binary, parses each font's name
table (family, style, PS name, license and license URL entries), verifies all
319 Latin Core codepoints and U+0331 in each TTF and WOFF cmap, holds Simt Display and Simt Text to the
characters they add (listed in `sources/families.py`), and verifies the license files
are present and intact. Of a WOFF2, which needs Brotli to decode, it checks the checksum and the
header. `./gradlew :simt-font:check` runs the same script through
the `checkFontIntegrity` task.

To check the release statement in `NOTICE` against the family records:

```bash
python3 scripts/check_release.py --tag-version 0.11.0
```

After a build, verify the editable sources with:

```bash
.venv/bin/python scripts/check_ufo_sources.py
```

This checks every UFO 3 master and the designspace, including every glyph's cubic
outline, components, advance, Unicode mapping, font metadata and OpenType feature
source. The Google Fonts workflow runs the same check against freshly built TTFs.

Run the focused punctuation, numeral, and spacing regression checks with:

```bash
.venv/bin/python scripts/check_design.py
```

## Google Fonts contribution CI

The Google Fonts package and submission cover Simt Font only.

The `google-fonts` GitHub Actions workflow builds the sources, verifies the released binaries,
packages `ofl/simtfont`, and runs Fontspector's stock `googlefonts` profile. It runs on every
pull request that touches `simt-font/`, and by hand, so Fontspector need not be installed
locally. Each run uploads the package and JSON/Markdown/HTML QA reports without credentials.
The gate rejects every FAIL/FATAL/ERROR except the five known U+0331 `missing-subsetted` results caused by the
[upstream subset-data issue](https://github.com/fonttools/fontspector/issues/946); those remain
visible as warnings in the run and are disclosed in the submitted PR. Setting `submit=true`
on a manual run opens or updates a pull request in `google/fonts` only after that gate passes.

Before the first submission:

The family was first submitted at version 1.000 in
[google/fonts issue 11525](https://github.com/google/fonts/issues/11525), which was closed on
2 December 2026 because the outlines did not meet the required quality. Show the redrawn
outlines there, or in a new issue that links to it, before opening a pull request.

1. [Open an Add Font issue](https://github.com/google/fonts/issues/new?assignees=&labels=I+New+Font%2C+II+Submission&template=1_add-font.md&title=Add+%5BFont+Name%5D)
   in `google/fonts`; Google Fonts requires an issue before a font PR.
2. [Sign the Google Contributor License Agreement](https://cla.developers.google.com/about)
   with the GitHub account and email used for the contribution.
3. Fork `google/fonts`. The workflow defaults to `<github-login>/fonts`; a differently named
   fork can be supplied in the `fork` input.
4. Register a
   [designer profile](https://docs.google.com/forms/d/e/1FAIpQLSeMwHN8J213ZaxHrr5lHCrX56HY_NjGrWB8o604g98YxuMrdA/viewform)
   for the exact credit `Said Elimam` with the email registered with the CLA.
5. Create a `google-fonts` GitHub environment, preferably with a required reviewer, and add
   `GOOGLE_FONTS_TOKEN`. Use a fine-grained PAT with Contents read/write on your fork and
   Pull requests read/write on `google/fonts`. Optionally add `GOOGLE_FONTS_EMAIL` with the
   email registered with the CLA.

Run the workflow from `main`, enter the issue number and fork, and enable `submit` only when
ready. The workflow creates a reviewed PR; Google Fonts staff decide when to merge and publish
the family. See the [official contribution guide](https://googlefonts.github.io/gf-guide/making-pr.html).

## Status and next steps

All three families are generated parametrically from the design rules. These steps remain
recommended:

- **Optical review by hand** in the included UFO sources: curve tension and spacing proofs at
  text sizes. Port approved changes back into the parametric generator before rebuilding.
- **Native-reader testing** of the hah, ain and kaf families with Arabic and Persian readers,
  and of the Urdu letters ھ ہ ے and the small tah with Urdu readers.
- **Spacing and kerning.** Latin has basic class kerning; Arabic needs its own kerning pass.
- **Hinting.** Run ttfautohint for crisper Windows rendering at small sizes.
- **Wider coverage.** The Urdu shapes of ۴ ۶ ۷ under the Urdu language tag, and in Simt Font
  the Latin Extended-A characters beyond the Google Fonts Latin Core set.
- **Variable font.** Add the planned axes: weight, slit opening (SLIT) and horizon length (HRZN).
- **Google Fonts QA.** Fix every non-exempt failure reported by the `google-fonts`
  workflow and test in Word, InDesign, macOS and Windows.
