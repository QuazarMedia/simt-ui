# Simt Font

Project release **0.8.1** · Font software version **2.301**

A Latin and Arabic typeface by Said Elimam on the theme of direction, compass and space.
Simt (سمت) means azimuth, the bearing a traveller holds.

![Simt Font Latin and Arabic specimen](documentation/previews/latin-arabic-matched.png)

![Regular character set](documentation/previews/SimtFont-Regular-overview.png)

![Arabic joining forms](documentation/previews/simt-arabic-forms.png)

## Author

- **Designer:** Said Elimam
- **Website:** <https://saidelimam.com>
- **Contact:** <contact@saidelimam.com>

## License

This Font Software is licensed under the **SIL Open Font License, Version 1.1**
(see `OFL.txt`, full text at <https://openfontlicense.org>).

Copyright (c) 2026 Said Elimam.

No Reserved Font Name is set, so modified versions may keep the name
"Simt Font" provided the OFL conditions are met (plainly declare the
derivation, ship the license, do not sell the fonts by themselves).

## What's included

- `fonts/ttf/` — SimtFont-Light.ttf, SimtFont-Regular.ttf, SimtFont-Medium.ttf, SimtFont-SemiBold.ttf and SimtFont-Bold.ttf (install these on desktop)
- `fonts/webfonts/` — SimtFont-Light.woff, SimtFont-Regular.woff, SimtFont-Medium.woff, SimtFont-SemiBold.woff and SimtFont-Bold.woff (for websites)
- `simt-specimen.html` — open it in a browser to type and test the font
- `documentation/previews/` — character-set overviews for each weight, the matched Latin and Arabic
  hero and the Arabic joining forms, all drawn from the built fonts by `scripts/preview_sheets.py`
- `sources/` — the Python build scripts and OpenType feature files
- `sources/ufo/` — editable UFO 3 masters and `SimtFont.designspace` for Light, Regular, Medium, SemiBold and Bold
- `sources/export_ufo.py` — writes the editable sources from the drawing's cubic outlines
- `sources/build.sh` — one-command reproducible build and source verification
- `requirements.txt` — pinned build dependencies (fontTools, skia-pathops, uharfbuzz)
- `scripts/check-integrity.py` — offline verification script (checksums, name table, cmap, license)
- `scripts/check_ufo_sources.py` — verifies that each TTF glyph is the build's conversion of its UFO master, and the metrics, Unicode mappings, metadata and features
- `scripts/check_outlines.py` — outline gate: merged contours, points at the extremes, no near misses of the vertical zones, no short, jaggy or collinear segments, no steps where strokes meet, no ripples in a curve
- `scripts/check_design.py` — design invariants: one nib, one set of heights, one spacing table, distinct I l 1 and O 0, Arabic joins, harakat that stack clear, hamzas and small tahs clear of their letter and open, accented letters kerned as their base, alef and lam as tall as l
- `scripts/check_shaping.py` — Arabic shaping through HarfBuzz: joining forms and lam-alef, and no collision between dots, marks and neighbouring letters
- `scripts/check_fontspector_report.py` — narrow QA gate for the documented U+0331 subset-data issue
- `scripts/package_google_fonts.py` — builds the exact `ofl/simtfont` contribution package
- `google-fonts/` — Google Fonts metadata and article templates
- `AUTHORS.txt`, `CONTRIBUTORS.txt` — author and contributor records
- `checksums.sha256` — SHA-256 manifest of the font binaries
- `OFL.txt`, `NOTICE` — license and provenance notices

## What's new in 0.8.1

Font software version `2.301` adds one weight, SemiBold. The drawings, widths and kerning of
Light, Regular, Medium and Bold are unchanged.

- **SemiBold.** A weight of 600, between Medium and Bold, with every character, joining form,
  mark and kerning pair of the family. Its nib, counters and spacing stand two thirds of the way
  from Regular to Bold. Applications that group fonts only as Regular and Bold list it as
  "Simt Font SemiBold".

## What's new in 0.8.0

Font software version `2.300` adds two weights, Light and Medium, and sets the dots of
punctuation level. No character of Regular or Bold changes width.

- **Light.** A weight of 300, lighter than Regular, for large and quiet lines. It has every
  character, joining form, mark and kerning pair of the family, a thinner nib and a little more
  space around each letter.
- **Medium.** A weight of 500, between Regular and Bold, with every character, joining form,
  mark and kerning pair of the family. Its nib, counters and spacing stand a third of the way
  from Regular to Bold. Applications that group fonts only as Regular and Bold list it as
  "Simt Font Medium", and Light as "Simt Font Light".
- **Calmer punctuation.** Every dot of punctuation, in both scripts and every weight, stands on a
  level foot, with only its top cut at the bearing: the period, colon, ellipsis, ! and ?, the
  commas and quotes, ·, • and ÷, and ٪ ؉ ﴿ ﴾. Their slanted feet met the line at one corner and
  looked unsettled in Bold headings. The turned marks ¡ ¿ ‘ “ ، ؛ keep their dots upright. No
  advance changes. The dots of letters keep the full slant; the comma accents, as in ţ and ď,
  follow the comma.

## What's new in 0.7.0

Font software version `2.200` completes Google Fonts' Arabic Core, adds the rupee sign, and
cleans the outlines a type reviewer would flag. The design is the same: apart from the new
characters, only waw and its hamza form change width, by at most 7 units.

- **Urdu, and the rest of Arabic Core.** 36 new characters bring the Arabic to all 224 of
  GF Arabic Core: the Urdu letters ٹ ڈ ڑ ں ھ ہ ے with their joining forms, alef wasla ٱ and its
  lam-alef, the dotless ٮ ٯ ڡ, the Moroccan ݣ, the Persian and Urdu digits ۰–۹, the signs
  ٪ ؉ ٫ ٬ ؍ ٭ ۔, the ornate parentheses ﴿ ﴾, four Quranic and Urdu marks, and the dotted circle
  that carries a mark shown on its own. The Latin gains ₹.
- **Smoother curves.** Curves that overshot their own turning point, and so rippled by a few
  units, now turn once: the bowls and arches of the Latin lowercase, the bowl of ain, and the
  tails of reh and waw. ß, ẞ and ع are each one continuous stroke, and the final ain's head,
  which stood open at its foot, is closed.
- **Small shapes stay open.** The hamza over or under a letter keeps an opening in its head in
  both weights, a joined ain keeps its counter in Bold, and the bars of the Bold yen no longer
  crowd each other.
- **Accented letters kern like their base.** Tā is set as tight as Ta, in every kerning class,
  and no accent comes closer than 30 units to its neighbour. In Bold, Yä used to touch.
- **Google Fonts rules.** The copyright line has the exact form Google Fonts asks for, the
  fonts carry the `prep` table of an unhinted font and state the code pages they cover, the
  package lists the source of each file, and the article is rewritten with an image.
- **Checks.** The outline check finds ripples; the design check measures the heads of small
  hamzas, the counters of the small tah and the wasla, and the kerning of accented letters;
  the shaping check covers Urdu, the new digits and the dotted circle; and the Google Fonts
  workflow now passes the article to Fontspector.

## What's new in 0.6.3

Font software version `2.103` spaces f, j, đ and ħ by their bodies instead of the strokes that
reach past them, with kerning that keeps those strokes clear of their neighbours.

- **An f with no hole after it.** The f was spaced from the tip of its hook, so the whole
  reach of the hook stood open beside its stem and every f (*office*, *stiff*, *left*) looked
  followed by a space. Its crossbar now ends as far from the advance as the t's, and three
  fifths of the hook hang over the next letter.
- **j, đ and ħ spaced by their bodies.** The same fault opened a hole before the j's column,
  after đ and before ħ. The j's tail now tucks under the letter before it, and the bars of đ
  and ħ hang over their neighbours above the x-height, so each letter sits as i, d and h do.
- **Clearance kerning.** The build measures every pair in which one of these strokes meets a
  tall or descending neighbour, such as a bracket, a quote, an accented i, a capital or a
  descender, and opens just that pair until the two inks are no closer than the round bearing.
- **Design checks.** `scripts/check_design.py` checks that each of these letters is spaced as
  t, d, i, ı and h are, that only these strokes cross their advance and on their own side, and
  that, as shaped with the kerning, they clear every neighbour.

## What's new in 0.6.2

Font software version `2.102` redraws the ten Arabic-Indic digits ٠–٩ and sets them on their
own tabular advance.

- **Digits that read as Arabic numerals.** ٢ and ٣ carry one and two real teeth, cups that
  open upward from the upright, where they had small flags. ١ is a plain upright with no dent
  at its head. ٤ is two bowls open to the right, the lower leaving the upper from a short
  tongue, with no nick at the waist. ٥ is a drop, round at the foot and pointed at the head,
  so it no longer reads as a Latin o; its counter stays open in Bold. ٦ hooks up from the left
  and runs flat into its upright, with no step. ٩'s loop stays open in Bold.
- **Their own tabular advance.** The digits share an advance of 520 units in Regular and 556
  in Bold, narrower than the Latin figures' 580, and each is centred on it, so a number such as
  ٢٠٢٦ sets as one word instead of ten loose marks.
- **Design checks.** `scripts/check_design.py` checks that the digits share that advance, sit
  centred with at least 24 units each side, that each tooth widens ٢ and ٣ by a full cup, and
  that ٥ and ٩ keep their counters.

## What's new in 0.6.1

Font software version `2.101` sharpens M, T and W, redraws G, keeps the Bold accents open,
closes the joins where strokes meet, and gives the Arabic hamzas room and alef and lam their
height.

- **Capitals M, T and W, sharper and closer.** M's middle vee thins as it falls, to a needle
  point that stops higher above the baseline. T's bar is the nuqta drawn long: both ends are
  cut on the 22° bearing, and it spans 520 units where it spanned 560, so T leaves less space
  either side. W's outer strokes stand steeper, and its inner strokes thin toward the short
  middle peak, as M's vee thins toward its point. W narrows from 1051 units to 941 in Regular
  and from 1164 to 1045 in Bold. Ŵ, Ẁ, Ẃ, Ẅ, Ť, Ţ and ™ follow.
- **Bold accents stay open.** Accents and other small shapes with a counter no longer take the
  stem's full weight gain: their pen grows about half as fast as the stem, and the shape
  widens a little. The Bold circumflex and caron keep an open notch, the ring keeps its
  counter, and the macron, breve, acute, grave and double acute match them in colour.
  Every Bold accented letter follows. Regular's accents are unchanged except for the tilde.
- **A smooth tilde.** The tilde's wave was tighter than the nib can follow, so its inside
  edge creased. It is redrawn with a gentler wave that the nib follows cleanly in both
  weights, and it is now as wide as the circumflex. Ã, Ñ, Õ, ã, ñ and õ follow.
- **Bold signs opened.** « and » set their two chevrons further apart, % and ° keep round
  counters, and the asterisk's arms no longer merge at the centre.
- **Arabic tanwin and semicolon.** In Bold, the two strokes of fathatan and kasratan stand
  further apart so they read as two. The Arabic semicolon (؛) is the Latin semicolon
  turned: the dot sits on the baseline under the turned comma, where it used to sit above
  the comma and touch its tail.
- **The 5's upright is one straight line.** The upright now runs straight up to the top, where
  it used to bend slightly at the bar.
- **Stacked marks, dotless i and j.** One GDEF table now classes the Latin accents as marks
  alongside the Arabic harakat. Before, a shaper read a combining accent as a letter, so a
  second mark never stacked on the first. A mark stacks over an accented letter (ė̃, ǘ) and
  over another mark. i, j and į drop their dot under a mark above them (ccmp), using a new
  dotless į. The lam-alef ligatures carry a caret.
- **Google Fonts metadata.** A STAT table names each font's weight and its upright style.
  fsSelection sets the WWS bit. The no-break space is named `uni00A0`, and U+2028 and U+2029
  are present as empty separators.
- **Strokes meet flush.** Where a slanted stroke runs into a stem or a bar, the two now share
  one edge, with no step or notch where they meet: the arms of K and k, the diagonals of Z, z
  and 7, the two arms of y, the flag of 1 and the diagonal of 4. Ź, Ż, Ž, ź, ż, ž, ý, ÿ, ŷ and
  ỳ follow.
- **A new G.** The bowl comes round and up the right side and stops where the bar sits on it,
  so the bar runs straight in from the curve. The spur that stood beside the curve is gone,
  and with it the ledge where the two met. Ğ, Ģ and Ġ follow.
- **Arabic hamza and madda stand clear.** The hamza over kaf, alef, waw and yeh, under alef,
  and in the lam-alef ligatures, and the madda over alef, stand about 80 units or more from
  their letter, where some sat within 30 units and one touched.
- **Taller alef and lam.** Alef and lam are the tallest strokes: they stand as high as the
  Latin l, in every form and in lam-alef. An alef carrying a hamza or madda keeps the
  capital height, so the mark does not climb.
- **Arabic feet and the lam-alef join.** A tooth that turns into a join, as in the final
  alef of ظا, كا and با and in the teeth of the medial letters, runs straight down to a flat
  foot with no notch where the join begins. In لا the alef stands on the baseline and the
  base runs into its foot.
- **Hah and ain.** The final hah, jeem, khah and tcheh rise from the join into the head with
  a round turn, as a tooth's foot does, where a square stub stood. Their initial and medial
  head is lower, its top level with the teeth. The medial ain and ghain are smaller than the
  final.

## What's new in 0.6.0

Font software version `2.100` makes the Arabic read at small sizes and refines three capitals.

- **Arabic at the Latin's size, short letters near the tall ones.** The Arabic letters are set
  larger: teeth rise from 360 units to 580, a little over the 520 x-height, so they stand at 0.83
  of alef (700) where they stood at 0.51, and the letters widen with them. Stroke weight, dots,
  harakat and digits keep their size, and descenders keep their depth. Per character, Arabic
  now runs at 1.02 of the Latin's width in Regular and 1.10 in Bold (0.69 and 0.77 before;
  El Messiri 1.05 and 1.06).
- **Every short letter rises to the teeth**, as in El Messiri, so words read at small sizes:
  seen, sad, reh, the tips of the bowls and the loop of tah and zah stand taller, and tah's
  upright shows less above its loop.
- **Round heads on the line.** Meem, feh, qaf and waw share one round head that stands on the
  baseline, its counter open at every weight. Medial meem no longer hangs below the line, and
  feh and qaf lose the small loop raised on a neck: feh's boat and qaf's bowl run on from the
  head's foot.
- **A round yeh at the end.** Final and isolated yeh, alef maksura and Farsi yeh drop into a
  round bowl whose left side rises to half the teeth, where a wide, shallow bowl ended in a
  wave and a low stub.
- **Dots and hamzas keep clear.** The dots of final and isolated teh and theh stand higher over
  the boat, so they stay apart from it at small sizes. The dots of initial teh and theh and the
  hamza of initial yeh stay over their tooth, and the madda over alef is narrower, so neither
  reaches into the other.
- **Capitals M, W and Æ.** M's middle vee stops short of the baseline, like the point of a
  needle, and W's middle peak stops short of the cap height, the same vee turned over. Æ is
  drawn as one letter: A's leg rises to a top bar that runs into E's stem, and one bar crosses
  both counters, where A and E were set side by side.

## What's new in 0.5.0

Font software version `2.000` answers the Google Fonts review of `1.100`, which declined the
outlines and the consistency of the proportions. Every glyph is redrawn.

- **A new outline engine.** Strokes are cubic offsets of one oval nib, merged into a single
  outline per glyph with skia-pathops, with on-curve points at the extremes and heights snapped
  to the vertical zones. The UFO masters hold those cubics and the TTFs derive from them by
  cu2qu, so the Regular master falls from 67,346 points to about 10,500 (`n` 156 → 20).
- **Latin on one system.** One nib, one set of heights (x-height 520, cap height 700,
  ascender 750) and one width and spacing table per weight. Horizontals run thinner than
  verticals, and arches thin as they leave a stem, so `rn`/`m`, `cl`/`d`, `1`/`l`/`I` and
  `O`/`0` read apart at text sizes.
- **Arabic redrawn on the same nib.** Teeth drop to 360 units, two-thirds of the x-height, so
  running text no longer reads as a picket fence; letters widen along one baseline stroke;
  joins meet flush with no steps.
- **Hah and ain set apart.** Joined hah, jeem, khah and tcheh take a Naskh head that comes to
  a point on the right, while initial and medial ain stay a round open c, so حـ and عـ never
  read alike. The isolated and final bowls open wide enough to hold their dots.
- **Dots that clear.** Three-dot letters (ث پ ژ ش چ) part all three dots, and every dot keeps
  at least 24 units from its letter in both weights.
- **New gates.** `scripts/check_outlines.py` rejects overlapping contours, missing extremes,
  near misses of the zones and steps where strokes meet; `scripts/check_shaping.py` shapes the
  Arabic proof strings through HarfBuzz and rejects any collision. Both run in `build.sh` and
  in the release and Google Fonts workflows.
- **New previews.** The character-set overviews, the matched hero and the joining-forms sheet
  are regenerated from the 2.000 fonts. The 1.100 decision sheets were removed with the drawing
  they measured.

## What's new in 0.4.0

- Set the project release to `0.4.0` and the font software version to `1.100`.
- Redraw the combining accents as `.wide` copies that keep the advance of the
  glyph they attach to, so composites stop growing their width; check the
  advance of all eight accents in both weights.
- Centre the ellipsis (`712 / 789`) and check that its three dots step evenly.
- Centre `<` and `>` in their advances and give the operator block one advance
  (`+ \u2212 = \u00d7 \u00f7 < >`, `560 / 599`), so arithmetic and comparisons tabulate.
- Give the square brackets and both guillemet pairs one air rule across the two
  weights: a nine-unit inside hug for `[ ]`, centred ink for `\u00ab \u00bb \u2039 \u203a`.
- Add the punctuation centring report and four specimen sheets under
  `documentation/previews/`: punctuation against advance, `\u00a7` in running text,
  the angle-bracket advance decision, and the bracket/guillemet before-and-after.
- Grow the design regression suite to 309 checks; every sheet above is generated
  from the sources by a script in `scripts/`.

## What's new in 0.3.0

- Set the project release to `0.3.0` and the font software version to `1.000`.
- Credit Said Elimam as the designer, manufacturer and author, with the public
  website and contact address in the font name table and contribution metadata.
- Add the Google Fonts package, article, checksum-pinned QA workflow and opt-in
  reviewed pull-request submission.
- Align the upstream project with `sources/`, `documentation/`, author and
  contributor records, and a one-command build script.
- Include editable UFO 3 masters and a two-weight designspace for Google Fonts
  design review, with an automated parity check against the released TTFs.
- Correct the SIL Open Font License name-table declarations and regenerate the
  committed TTF/WOFF binaries from the parametric sources.
- Cover all 319 official Google Fonts Latin Core codepoints, add Latin mark
  positioning, and declare the `latin-ext` subset.

## The design rules

1. **Bearing wedges.** Every stem and Arabic tooth starts with a cut at one fixed angle.
   It rises to the right in Latin and to the left in Arabic, the reading direction of each script.
2. **One nib.** An oval nib draws every stroke in both scripts, so horizontals run thinner
   than verticals and arches and bowls thin as they leave a stem. Latin and Arabic share its
   weight and the square, slanted dot. The dots of punctuation keep its cut top on a
   level foot.
3. **Horizon finals.** Arabic final forms sweep low and thin to a fine tip.
4. **Matched heights.** Alef, lam and kaf reach the Latin cap height and the teeth stand at
   580, a little over the x-height: every short letter rises near them, as in El Messiri, so
   short and tall letters sit close and a word keeps its shape at small sizes. A line of Arabic
   runs about as wide as the same number of Latin characters. Stroke weight and dots stay those
   of the Latin, so both scripts look the same size in a mixed line.

## Technical specifications

- 1000 units per em; x-height 520, cap height 700, ascender 750, descender −220
- 504 glyphs and 395 encoded characters per weight
- Latin: the complete 319-codepoint Google Fonts Latin Core glyphset, selected
  Extended-A letters, Œ œ æ, € and common symbols
- Arabic: full alphabet U+0621–U+064A, Persian letters پ چ ژ ک گ ی, lam-alef ligatures,
  harakat (fatha, kasra, damma, tanwin, sukun, shadda), hamza and madda marks, superscript alef,
  Arabic-Indic digits ٠–٩, Arabic comma, semicolon and question mark, tatweel
- OpenType: `init`, `medi`, `fina` (contextual forms), `rlig` (lam-alef), `mark` and `mkmk`
  (vowel placement, including stacked marks such as shadda + fatha), `kern` (Latin), GDEF classes
- Vertical metrics: typographic metrics with USE_TYPO_METRICS on, hhea matching them for equal
  line height on Mac and Windows; win metrics cover every glyph so nothing clips
- Outlines: one merged contour set per glyph, points at extremes, no overlaps; cubic in the UFO
  masters, quadratic in the TTFs
- `gasp` set for smooth rendering (the font is unhinted); `meta` table declares Latin and Arabic
- Tested with HarfBuzz shaping (the engine used by Chrome, Firefox, Android and LibreOffice)

## Using it on the web

Link the hosted stylesheet; the files are served from the SIMT Design site, always at the
current release, with cross-origin headers:

```html
<link rel="stylesheet" href="https://design.simt.app/font/simt-font/font.css">
```

Or self-host the WOFF files:

```css
@font-face { font-family: "Simt Font"; src: url("SimtFont-Light.woff") format("woff"); font-weight: 300; font-display: swap; }
@font-face { font-family: "Simt Font"; src: url("SimtFont-Regular.woff") format("woff"); font-weight: 400; font-display: swap; }
@font-face { font-family: "Simt Font"; src: url("SimtFont-Medium.woff") format("woff"); font-weight: 500; font-display: swap; }
@font-face { font-family: "Simt Font"; src: url("SimtFont-SemiBold.woff") format("woff"); font-weight: 600; font-display: swap; }
@font-face { font-family: "Simt Font"; src: url("SimtFont-Bold.woff") format("woff"); font-weight: 700; font-display: swap; }
body { font-family: "Simt Font", system-ui, sans-serif; line-height: 1.6; }
:lang(ar) { line-height: 1.8; }  /* Arabic marks and descenders need a little more room */
```

## Rebuilding

Requires Python 3.10+. From `simt-font/`:

```bash
./sources/build.sh
```

The script creates a local virtual environment, installs the pinned requirements, writes
TTF and WOFF files to `fonts/`, regenerates the UFO sources, and verifies source parity,
design regressions, outline quality and Arabic shaping.
All proportions live in the `sources/latin*.py` and `sources/arabic*.py` modules; stroke
weights are in `WEIGHTS` in `sources/build.py`.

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
319 Latin Core codepoints and U+0331 in each cmap, and verifies the license files
are present and intact. `./gradlew :simt-font:check` runs the same script through
the `checkFontIntegrity` task.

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

Version 2.301 builds on the 2.000 redraw: merged, extreme-pointed outlines, generated
parametrically from the design rules. These steps remain recommended:

- **Optical review by hand** in the included UFO sources: curve tension and spacing proofs at
  text sizes. Port approved changes back into the parametric generator before rebuilding.
- **Native-reader testing** of the hah, ain and kaf families with Arabic and Persian readers,
  and of the Urdu letters ھ ہ ے and the small tah with Urdu readers.
- **Spacing and kerning.** Latin has basic class kerning; Arabic needs its own kerning pass.
- **WOFF2.** Create with `fonttools ttLib.woff2 compress SimtFont-Regular.ttf` (needs `brotli`).
- **Hinting.** Run ttfautohint for crisper Windows rendering at small sizes.
- **Wider coverage.** The Urdu shapes of ۴ ۶ ۷ under the Urdu language tag, and Latin
  Extended-A characters beyond the Google Fonts Latin Core set.
- **Variable font.** Add the planned axes: weight, slit opening (SLIT) and horizon length (HRZN).
- **Google Fonts QA.** Fix every non-exempt failure reported by the `google-fonts`
  workflow and test in Word, InDesign, macOS and Windows.
