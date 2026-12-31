# Plan 0009 — Simt Display and Simt Text

Status: **complete** (2026-12-31). Opened 2026-12-30 at the owner's direction: "Make the simt font 2 fonts, one for headings which is more creative and one for body text which is less complex and more simple for small text display. Both must keep the same soul of the Simt design." Extended the same day: "Add work for upgrading all simt products currently using simt font to use the new pair accordingly."

## 1. Scope

- **Goal.** Two families drawn from the skeleton of Simt Font, in Latin and in Arabic: **Simt Display** for headings from about 24 px up, and **Simt Text** for body and interface text below that.
- **Surface.** `simt-font/`, the font CDN and Font page of `design-site/`, the font tokens of SIMT Design 2.5.0, the type the design site itself is set in, and the release files of `simt-font`. Then every SIMT product that uses Simt Font today: the SIMT Work extension and website, the SIMT Space blog, and `/simt:font` of SIMT Dev, which installs the font in other repositories.
- **Out of scope.**
  - A push, a tag, a release or a site deployment. Each needs the owner's word.
  - Google Fonts: no package or submission for the two new families. The existing workflow keeps packaging Simt Font.
  - The products that do not use Simt Font: SIMT Echo, SIMT Social, the SIMT Space app and landing page, the fallback font names in the sheets of `web-ui`, and the SimtX landing page, which links to the font's repository but is not set in it. Each adopts the pair, if it does, in its own change.
  - The wordmark of SIMT Work. It is outlined from Simt Font and is a logo, not type.
  - A variable font, WOFF2, hinting, italics, a Light or Medium of Simt Display, a Light of Simt Text.

## 2. Decision basis

### Owner decisions

- **Two families, one skeleton (2026-12-30).** Letter proportions, the elliptical nib, the slanted dot, the flat horizon endings and Arabic mirroring the Latin are common to both. The owner approved the direction on working prototypes.
- **Open and closed (2026-12-30).** SIMT Icons rest open and close when selected (plan 0007). Simt Display leaves the orbit open; Simt Text closes it.
- **Few openings (2026-12-30).** In Latin only `o`, `O` and `Q` open. In Arabic only meem opens: with every round letter open, a word such as موقف had four gaps and lost its shape.
- **Weights (2026-12-30).** Simt Display has Regular, SemiBold and Bold. Simt Text has Regular, Medium, SemiBold and Bold.
- **Simt Font stays (2026-12-30).** Version 2.301 remains available and unchanged, so nothing that uses it breaks.
- **The products follow (2026-12-30).** Every SIMT product that uses Simt Font moves to the pair, each family where it belongs: Simt Display from about 24 px up, Simt Text below.
- **One rule of length for the Arabic (2026-12-30).** Seen in use, د and ذ stood too close to the next letter, الا and a final ي or ى ran too wide, ح ج خ alone and at the end were far from the letter people know, and the teeth of ن ت ث stood so high that their dots made them too tall. The owner asked for rules of length that hold for every letter, not for these alone. DT20 draws them.
- **Original drawings (2026-12-28).** "Don't copy designs from known designs, create better ones." It holds for type too, and is measured (*Numbers to hold*).

### Why one font cannot do both

- The 22° cut falls 35 units across a Regular stem, half a pixel at 14 px. It softens the top of the stem there and adds no character.
- In small text the initial heh (هو, هدفه) reads as a barred zero, the zero with its mark reads as θ, `g` leans towards `q`, and لا reads as two loose strokes.

### Starting values

The prototypes were built from these values. Rows marked † were not built and are placed between or beyond the built ones; their slices may move them.

| Value | Simt Font | Simt Display | Simt Text |
| --- | --- | --- | --- |
| Bearing cut, degrees | 22 | 30 | 9 |
| x-height, ascender, descender | 520, 750, −220 | 520, 750, −220 | 540, 756, −224 |
| Pen where an arch or bowl leaves its stem | 0.40 | 0.40 | 0.56 |
| Pen at the tip of the `g`, `j` and `y` tails | 0.42 | 0.16 | 0.86 |
| Pen at the end of the `l` and `t` feet | 0.78 | 0.42 | 0.78 |
| Reach and rise of the `g` tail | 300, 14 | 372, 14 | 318, 34 |
| Reach of the `l` and `t` feet | 175, 195 | 214, 236 | 175, 195 |
| Arabic vertical over the Latin stem | 0.86 | 0.80 | 0.86 |
| Arabic horizontal over vertical | 1.08 | 1.20 | 1.00 |
| Arabic dot over the Latin dot | 0.90 | 1.00 | 0.98 |
| Height of the Arabic teeth | 580 | 580 | 560 |
| Arabic width over height | 1.2 | 1.2 | 1.3 |

| Weight | W | H | dot | sx | S, O, V, T |
| --- | --- | --- | --- | --- | --- |
| Display Regular | 86 | 60 | 108 | 1.00 | 50, 30, 6, 22 |
| Display SemiBold † | 120 | 82 | 142 | 1.06 | 45, 26, 3, 18 |
| Display Bold | 140 | 94 | 160 | 1.09 | 42, 24, 2, 16 |
| Text Regular | 86 | 76 | 112 | 1.03 | 73, 52, 22, 38 |
| Text Medium † | 104 | 88 | 126 | 1.052 | 70, 50, 20, 36 |
| Text SemiBold | 120 | 101 | 140 | 1.075 | 67, 47, 18, 34 |
| Text Bold † | 140 | 114 | 156 | 1.10 | 64, 44, 17, 32 |

DT20 replaces the last two rows for the two new families, by the values under *Lengths of the Arabic letters*.

Shapes the values do not say, in the units and helpers of `simt-font/sources`:

- **The open orbit.** `oval_arc` round the oval's own centre line, its middle at 52°, both ends cut on the bearing. The gap between them is 30 units and a tenth of the stem. Each end stands a further 4° back. In Arabic it is mirrored, so meem opens at the upper left. A needle turned inside the counter was tried and looked like a drawing fault; a tapered start disagreed with the even `n` beside it.
- **Display `e`.** Its bar rises 20° to the right through the middle of the bowl, and the bowl starts at the bar's underside.
- **Display vees.** The arms of `v`, `w`, `y`, `A` and `V` thin to 0.6 of their width at the vertex, as those of `M` do.
- **Display capitals.** A stem that stands free at the top takes the cut: `H`, `I`, `K`, `L`, `U`.
- **Text zero.** No mark inside, 444 units wide with a handle of 0.68, against 692 for `O`.
- **Text initial heh.** One stroke: along the baseline, up the right side, over a dome 14 units under the teeth, down the left side, and round into a small loop inside the foot. As nodes of x, y and direction: `(0, h/2, 0)`, `(xr−74, h/2, 0)`, `(xr, 122, 90)`, `(xl+128, yt, 180)`, `(xl+6, 218, −96)`, `(xl+92, 96, −14)`, `(xl+172, 176, 96)`, `(xl+96, yt−4, 150)`, where `xl` is 34 and half the vertical, `xr` is 286 and half the vertical, and `yt` is 14 and half the horizontal under the teeth.

### Lengths of the Arabic letters

Measured 2026-12-30 against the height of the alef, in Regular. The last column is the lowest, the middle and the highest of nine system fonts (Geeza Pro, SF Arabic, Arial, Tahoma, Times New Roman, Al Nile, Damascus, Microsoft Sans Serif, Arial Unicode). They say what a reader expects of a length and nothing about a shape.

| Length over the alef | Display before, after | Text before, after | Nine system fonts |
| --- | --- | --- | --- |
| Tooth of ب ن ت | 0.77, 0.54 | 0.73, 0.53 | 0.40, 0.46, 0.62 |
| Joined ث with its dots | 1.29, 1.06 | 1.22, 1.02 | 0.80, 0.99, 1.02 |
| Head of ح | 0.79, 0.68 | 0.75, 0.67 | 0.42, 0.62, 0.70 |
| Head of د | 0.75, 0.66 | 0.72, 0.65 | 0.59, 0.62, 0.75 |
| Bowl of ن ل س ق under the line | 0.33, 0.28 | 0.33, 0.28 | 0.01 to 0.49 |
| White between د and ا | 0.08, 0.15 | 0.12, 0.16 | 0.12, 0.16, 0.24 |
| Width of لا | 0.85, 0.63 | 0.86, 0.67 | 0.55, 0.63, 0.83 |
| Width of لى | 1.47, 1.21 | 1.56, 1.32 | 0.99, 1.23, 1.54 |
| Width of ح alone | 1.16, 0.67 | 1.23, 0.72 | 0.65, 0.72, 1.06 |
| Width of ف alone | 1.42, 1.15 | 1.50, 1.24 | 0.95, 1.08, 1.22 |

One cause lay under most of it: the frame the short letters are drawn in was too tall for the alef beside it, so every letter stood too high and ran too wide by the same share. The frame goes from 580 and 560 to 508 in both families, and the short uprights to 0.8 of it. Only the letters the frame does not settle are changed one by one.

### Numbers to hold

Measured 2026-12-30 with `measure_shapes.py` (DT02) on Simt Font 2.301 and on the prototypes. Each glyph is scaled to one box and scored by the area two outlines share over the area they cover together. The score of a font is its mean over 59 letters and figures (28 letters in Arabic) against the closest face of `reference_fonts.json`: nine Latin and seven Arabic system families, and Space Grotesk, Source Sans 3 and El Messiri, which SIMT uses today.

| Closest face | Simt Font today | Simt Display | Simt Text |
| --- | --- | --- | --- |
| Latin, Regular | 0.807 (Source Sans 3) | 0.772 | 0.809 (Arial) |
| Latin, SemiBold | 0.825 (Source Sans 3) | not built | 0.823 |
| Latin, Bold | 0.818 (Avenir) | 0.797 | not built |
| Arabic, Regular | 0.492 (SF Arabic) | 0.489 | 0.482 |
| Arabic, SemiBold | 0.565 (SF Arabic) | not built | 0.552 |
| Arabic, Bold | 0.597 (SF Arabic) | 0.573 | not built |

In Light and Medium, Simt Font scores 0.751 and 0.820 in Latin, 0.409 and 0.537 in Arabic.

A letter alone proves little: a plain `L` or `T` scores over 0.9 against any sans serif. The mean is what counts, and it found a fault: **made simpler, the Text prototype did not move away from the fonts everyone knows, and in Regular it came closer to Arial.** So the limits are set against Simt Font 2.301, weight by weight, on the same list:

- **Simt Display, Latin:** at least 0.03 lower in Regular, at least 0.02 lower in SemiBold and Bold; `o`, `O`, `Q`, `e` and `g` each at most 0.90 in Regular.
- **Simt Text, Latin:** no higher than Simt Font in any weight. Its character comes from the endings, the `a`, the `g`, the `y` and the tail of `Q`, not from the cut.
- **Arabic, both families:** until DT20, no higher than Simt Font in any weight. From DT20 the limit is what known faces score against each other, because letters of the usual lengths share more area with every other font: 0.60 for SF Arabic against Geeza Pro, 0.61 for Arial against Damascus, 0.69 for Tahoma against SF Arabic, and in Bold 0.68 for Arial against Geeza Pro and 0.73 for Tahoma against SF Arabic. The pair stays under all of them: at most 0.59 in Regular, 0.62 in Medium, 0.64 in SemiBold and 0.66 in Bold (0.58, 0.61, 0.63 and 0.65 as drawn).
- **Look-alikes in Simt Text:** `g` against `q` at most 0.80 (0.83 today, 0.78 in the prototype); the initial heh against the zero at most 0.40 in Regular (0.51 today, 0.35 in the prototype) and 0.50 in the heavier weights (0.63 today in SemiBold, 0.44 in the prototype); the zero at most 0.68 of the width of `O`.
- **Length of a line of Simt Text:** at most 8% over Simt Font in either script (6.8% and 7.2% in the prototype).

### Constraints

- **One set of sources.** Three families are three records over one drawing, never three copies of it. A shape that only one family has lives in that family's module.
- **Simt Font is the regression test.** A rebuild on Python 3.12 gave today's ten binaries byte for byte on 2026-12-30, so every slice that touches `simt-font/sources` can be held to that.
- **Binaries are written once.** One TTF holds both scripts, so a drawing slice builds to the ignored `simt-font/build/` and commits no font. DT08 commits them.
- **Budget.** The design site may load 120 KiB of fonts at first (P09, A11). A WOFF of Simt Font is 29 KB, so three faces of the pair fit.
- **A product is changed in its own repository,** in a worktree that `simt slice start` makes there, under that repository's own rules and checks. The rows here say what and in which order; the paths that start with `../` are theirs.
- **ADR-001, ADR-003, ADR-006.** Commit locally, push on approval; each slice names its own checks and every one must pass.

## 3. Waves

| Wave | Slices |
| --- | --- |
| **0: foundation** | DT01, DT02, DT03 |
| **1: drawings** | DT04, DT05, DT07 |
| **1b: the last drawing** | DT06 |
| **1c: the owner's comments** | DT17, DT18 |
| **1d: one letter that misreads** | DT19 |
| **2: the pair** | DT08 |
| **3: release, page and rules** | DT09, DT10, DT11 |
| **4: in use** | DT12, DT13, DT20 |
| **5: the redrawn pair** | DT21 |
| **6: products** | DT14, DT15, DT16 |

- **Wave 1 waits for DT01 and DT02** because every drawing is written in the family record and accepted by the measurement. Each drawing has its own module and its own checks. Where a family needs a shared drawing with one value changed, the shared function takes that value as a parameter whose default leaves Simt Font as it is, so no family copies a function. DT04, DT05 and DT07 change different shared files.
- **DT06 lands after DT04** because it draws with the parameters that DT04 adds to `latin.py` and `latin_lower.py`, and adds its own to the same files.
- **Wave 1 ends with the owner.** The proof sheets of both families go to the owner before DT08 starts, because the drawings are a matter of taste that no gate settles.
- **Wave 1c is what the owner asked for on those sheets.** DT17 and DT18 share no file, so they run together. The Arabic score of a family counts the letters of both, so it is measured again once both have landed.
- **DT19 follows DT18** because both change `arabic.py`. It was found while DT08 was reviewed, and it lands before DT08 so that the font files are committed once.
- **DT08 is alone** because one TTF holds the Latin and the Arabic of a family, so the drawings meet in the same binaries. It waits for DT03 because the CDN would otherwise publish the new faces as part of Simt Font.
- **Wave 3 waits for DT08** because a release, a page and an edition must not name a font that has no files yet. Its three slices share no file.
- **DT12 is last** because it changes `design-site/scripts/build.js` and the style sheets after DT10 does, and it is set in the fonts DT11 names. DT13 shares its wave because it is in another repository and needs only the files and checksums of DT09. DT20 shares it because it changes the sources and gates of the Arabic, which DT12 does not touch, and commits no font.
- **DT21 waits for DT12 and DT20** because it commits the redrawn font files once, and with them what the design site measures from them: the heights on the Font page, the fallback faces and the picture DT12 draws. It carries the final checks of this repository.
- **DT14 waits for DT21** because the extension ships a copy of the font files. It was begun in wave 4 and takes the redrawn files before it lands.
- **DT15 and DT16 start when the owner has released 0.9.0 and deployed the design site.** The website loads its fonts from the CDN, and the blog installs them from the release with DT13, so before that both would ask for files that do not exist.

## 4. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DT01 | One family record drives the drawing, the build and the gates | sources | L | `simt-font/sources/families.py`, `simt-font/sources/geom.py`, `simt-font/sources/outline.py`, `scripts/test_font_families.py`, `simt-font/sources/latin_base.py`, `simt-font/sources/latin.py`, `simt-font/sources/latin_lower.py`, `simt-font/sources/latin_upper.py`, `simt-font/sources/latin_figures.py`, `simt-font/sources/latin_signs.py`, `simt-font/sources/latin_extended.py`, `simt-font/sources/arabic_base.py`, `simt-font/sources/arabic.py`, `simt-font/sources/arabic_build.py`, `simt-font/sources/arabic_extra.py`, `simt-font/sources/arabic_marks.py`, `simt-font/sources/display_latin.py`, `simt-font/sources/display_arabic.py`, `simt-font/sources/text_latin.py`, `simt-font/sources/text_arabic.py`, `simt-font/sources/build.py`, `simt-font/sources/build.sh`, `simt-font/sources/export_ufo.py`, `simt-font/scripts/check_design.py`, `simt-font/scripts/check_outlines.py`, `simt-font/scripts/check_shaping.py`, `simt-font/scripts/check_ufo_sources.py`, `simt-font/scripts/check-integrity.py`, `simt-font/scripts/check_release.py`, `simt-font/scripts/embed_specimen.py`, `simt-font/scripts/package_google_fonts.py`, `simt-font/scripts/preview_sheets.py`, `scripts/test_check_release.py`, `scripts/test_google_fonts_workflow.py` | — | Complete | 0f044d10f5c4c5b058806195b5a126dd973153fd |
| DT02 | Measure one font's shapes against another's | measure | S | `simt-font/scripts/measure_shapes.py`, `simt-font/scripts/reference_fonts.json`, `scripts/test_measure_shapes.py`, `simt-font/requirements.txt` | — | Complete | a2c5d95960baaa29bb791f61420c28435e0c8918 |
| DT03 | A CDN entry publishes one named family | cdn | S | `design-site/fonts.json`, `design-site/src/site/font-cdn.js`, `design-site/scripts/font-cdn.test.js` | — | Complete | a34b9b2d9994f92454421840d4472ac8a48d219b |
| DT04 | Simt Display, Latin | display-latin | L | `simt-font/sources/display_latin.py`, `simt-font/scripts/family_checks/display_latin.py`, `simt-font/sources/latin_base.py`, `simt-font/sources/latin.py`, `simt-font/sources/latin_lower.py`, `simt-font/sources/latin_upper.py`, `simt-font/sources/latin_extended.py`, `scripts/test_font_families.py` | DT01, DT02 | Complete | 2a8aa6eea96a7bc34f7182801153277a50619537 |
| DT05 | Simt Display, Arabic | display-arabic | M | `simt-font/sources/display_arabic.py`, `simt-font/scripts/family_checks/display_arabic.py`, `simt-font/sources/arabic.py`, `simt-font/sources/arabic_marks.py` | DT01, DT02 | Complete | b69094b49812237dea1491a0888e065db7ed050e |
| DT06 | Simt Text, Latin | text-latin | L | `simt-font/sources/text_latin.py`, `simt-font/scripts/family_checks/text_latin.py`, `simt-font/sources/latin.py`, `simt-font/sources/latin_lower.py`, `simt-font/sources/latin_signs.py`, `simt-font/sources/display_latin.py` | DT01, DT02, DT04 | Complete | 688f646387826674be3211aae6ba25ec1b0d25d6 |
| DT07 | Simt Text, Arabic | text-arabic | L | `simt-font/sources/text_arabic.py`, `simt-font/scripts/family_checks/text_arabic.py`, `simt-font/sources/arabic_base.py`, `simt-font/sources/families.py` | DT01, DT02 | Complete | 9e9cef5430bc12420a170c928f8c691261da8a19 |
| DT17 | Simt Display takes the winding initial heh | heh | S | `simt-font/sources/arabic_heh.py`, `simt-font/sources/display_arabic.py`, `simt-font/sources/text_arabic.py`, `simt-font/scripts/family_checks/arabic_heh.py`, `simt-font/scripts/family_checks/display_arabic.py`, `simt-font/scripts/family_checks/text_arabic.py` | DT05, DT07 | Complete | 204a74930a36ac9dda0e6838053a4a16221cc3fa |
| DT18 | The hamza on a letter at a size that reads | hamza | M | `simt-font/sources/families.py`, `simt-font/sources/arabic_base.py`, `simt-font/sources/arabic.py`, `simt-font/sources/arabic_marks.py`, `simt-font/scripts/check_design.py`, `scripts/test_font_families.py` | DT05, DT07 | Complete | 8c3f177e6b063279d59254c09e731f4b91232e39 |
| DT19 | The stem of zah stands clear of its dot | zah | M | `simt-font/sources/arabic_loops.py`, `simt-font/sources/arabic.py`, `simt-font/sources/arabic_build.py`, `simt-font/sources/display_arabic.py`, `simt-font/sources/text_arabic.py`, `simt-font/scripts/family_checks/arabic_zah.py`, `simt-font/scripts/family_checks/display_arabic.py`, `simt-font/scripts/family_checks/text_arabic.py` | DT17, DT18 | Complete | 08f6c55607239408562a75359e8edbfdaedd6029 |
| DT08 | The two families fitted together, built and committed | sources | L | `simt-font/sources/families.py`, `simt-font/sources/build.sh`, `simt-font/sources/ufo/`, `simt-font/fonts/`, `simt-font/checksums.sha256`, `simt-font/documentation/previews/`, `simt-font/simt-specimen.html`, `simt-font/scripts/embed_specimen.py`, `simt-font/scripts/preview_sheets.py`, `simt-font/scripts/check-integrity.py`, `simt-font/scripts/check_release.py`, `scripts/test_font_families.py` | DT03, DT04, DT05, DT06, DT07, DT17, DT18, DT19 | Complete | 0a2657adf27629e2546585cd7024dfbed893045b |
| DT09 | Release 0.9.0 prepared | release | M | `simt-font/README.md`, `simt-font/NOTICE`, `simt-font/scripts/check_release.py`, `scripts/test_check_release.py`, `.github/workflows/publish.yml`, `scripts/test_publish_workflow.py`, `CHANGELOG.md`, `README.md`, `CONTRIBUTING.md`, `NOTICE` | DT08 | Complete | 1867d903ec5e1357bf4f86c5839d54b434142d68 |
| DT10 | The Font page presents the pair | site | L | `design-site/fonts.json`, `design-site/src/site/font-page.js`, `design-site/src/site/font-families.js`, `design-site/src/site/font-specimens.js`, `design-site/src/site/font-use.js`, `design-site/src/site/structured-data.js`, `design-site/client/font.js`, `design-site/scripts/build.js`, `design-site/scripts/site.js`, `design-site/scripts/font-page.test.js`, `design-site/scripts/font-cdn.test.js`, `design-site/styles/sheets/font.less`, `design-site/styles/site/font.less`, `design-site/styles/site/responsive/font.less` | DT08 | Complete | 5fe9d136899fb729a4faea3d8af9f5821f89f73b |
| DT11 | SIMT Design names the pair | spec | S | `design-spec/versions/2.5.0/tokens.js`, `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/scripts/site-features.test.js`, `design-site/scripts/spec-pages.test.js` | DT08 | Complete | 71a5f7e8422a9099ec979794a94e68572224049b |
| DT12 | The design site is set in the pair | site | L | `design-site/styles/`, `design-site/scripts/build.js`, `design-site/scripts/verify.js`, `design-site/scripts/font-page.test.js`, `design-site/src/site/product.js`, `design-site/src/site/stylesheets.js`, `design-site/src/site/font-families.js`, `design-site/src/design/library-previews.js`, `design-site/static/images/simt-design-system.svg`, `design-site/static/images/simt-design-system.png`, `simt-font/scripts/measure_shapes.py`, `scripts/test_measure_shapes.py`, `scripts/test_google_fonts_workflow.py` | DT10, DT11 | Complete | 4d2965e206426b023b1692c9e065154779c728fd |
| DT13 | `/simt:font` of SIMT Dev installs the pair | installer | M | `../simt-dev/plugins/simt/scripts/font-addon.sh`, `../simt-dev/plugins/simt/skills/font/SKILL.md`, `../simt-dev/plugins/simt/skills/adopt/SKILL.md`, `../simt-dev/plugins/simt/README.md`, `../simt-dev/plugins/simt/.claude-plugin/plugin.json`, `../simt-dev/.claude-plugin/marketplace.json`, `../simt-dev/docs/getting-started.md`, `../simt-dev/test/claude-plugin.test.mjs`, `../simt-dev/CHANGELOG.md` | DT09 | Complete | ed4c7a9e71fcbb37c61274d3d57c074921d90185 |
| DT20 | One rule of length for the Arabic of the pair | arabic-lengths | L | `simt-font/sources/families.py`, `simt-font/sources/arabic_base.py`, `simt-font/sources/arabic.py`, `simt-font/sources/arabic_loops.py`, `simt-font/sources/arabic_extra.py`, `simt-font/sources/arabic_heh.py`, `simt-font/sources/arabic_pair.py`, `simt-font/sources/display_arabic.py`, `simt-font/sources/text_arabic.py`, `simt-font/scripts/family_checks/arabic_lengths.py`, `simt-font/scripts/family_checks/display_arabic.py`, `simt-font/scripts/family_checks/text_arabic.py`, `simt-font/README.md`, `scripts/test_font_families.py` | DT08 | Complete | 52ea64597a6e0a6bade51d8de5d4d257a1ab36ba |
| DT21 | The redrawn pair built, committed and shown | redrawn | M | `simt-font/fonts/`, `simt-font/sources/ufo/`, `simt-font/checksums.sha256`, `simt-font/documentation/previews/`, `simt-font/simt-specimen.html`, `CHANGELOG.md`, `design-site/src/site/font-families.js`, `design-site/static/images/simt-design-system.png`, `design-site/scripts/font-page.test.js` | DT12, DT20 | Complete | 185dc14f32ae5a48e80635064e7fb5be320b7afa |
| DT14 | The SIMT Work extension is set in Simt Text | work | M | `../simt-work/brands/simt/`, `../simt-work/docs/brand/simt-brand.md`, `../simt-work/scripts/tests/` | DT09, DT21 | Complete | 29f1b82e926761fd22e83415993ab95013cb4285 |
| DT15 | The SIMT Work website is set in the pair | work-site | M | `../simt-work/landing/` | DT10 | Complete | b38e7665876828acdf3c481c86bf37494618fb93 |
| DT16 | The SIMT Space blog is set in the pair | blog | M | `../simt-space/simt-space-blog/public/fonts/`, `../simt-space/simt-space-blog/.simt/addons.lock`, `../simt-space/simt-space-blog/styles/`, `../simt-space/simt-space-blog/scripts/` | DT13 | Complete | 36a4c8122951e167b1fbfaf010e2d7aabef4d28e |

### DT01 — One family record drives the drawing, the build and the gates

**Accept.**

- `families.py` holds one record per family: its id (`SimtFont`, `SimtDisplay`, `SimtText`), name, version, design values, weights, and the Latin and Arabic modules that hold its own shapes. It imports the standard library and drawing modules only, because `check-integrity.py` runs without fontTools.
- Every value in the first table of *Starting values* is read from the record a drawing is given. None is a module constant any more, and no drawing asks which family it is in.
- A family's module may replace a glyph function by glyph name. `SimtDisplay` and `SimtText` have their *Starting values* and replace nothing yet, and both build in every weight.
- `build.py`, `export_ufo.py`, `build.sh`, the gates and `preview_sheets.py` take `--family`, and the ones that read or write fonts take a directory. Without arguments they cover every released family, which is `SimtFont` alone until DT08.
- `check_design.py` reads its limits from the family's record and also runs `family_checks/<module>.py` for each module of the family that has one.
- `preview_sheets.py` gains a sheet of running text at 12, 14, 16 and 22 px in both scripts, Simt Font above the family.
- Simt Font does not change: a rebuild matches the ten committed binaries byte for byte, and `git diff --stat -- simt-font/fonts simt-font/sources/ufo simt-font/checksums.sha256` is empty.

**Files.** As in the tracker.

**Verify.** `bash simt-font/sources/build.sh`, `bash simt-font/sources/build.sh --family SimtDisplay --out simt-font/build`, `bash simt-font/sources/build.sh --family SimtText --out simt-font/build`, `python3 simt-font/scripts/check-integrity.py`, `simt-font/.venv/bin/python -B -m unittest scripts/test_check_release.py scripts/test_google_fonts_workflow.py scripts/test_font_families.py`

**Left for wave 1.** With the values alone and no shapes of their own, Simt Display fails 40 gate checks and Simt Text 9, all on single letters. DT04 to DT07 clear them. What came from code that all families share was fixed here: carons with a point that cut into their letter, accents set a unit or two off a metric line, and slivers left where two strokes merge.

### DT02 — Measure one font's shapes against another's

**Accept.**

- `measure_shapes.py FONT` with `--against` and any fonts or folders, or with `--references` and a list, prints the mean score of *Numbers to hold* against each upright reference, closest first, for `--glyphs latin` or `--glyphs arabic`, with the closest letters. `--max` and a score make a closer reference an error. `--pair g:q` scores two glyphs of the font itself.
- A score is never under 0 or over 1. The scratch version of this measurement gave 1.65 for the Bold `g`, because the library that joined two outlines lost a contour when their edges lay on each other.
- It reads TTF, OTF, TTC, WOFF and WOFF2, so the three families SIMT uses today (Space Grotesk, Source Sans 3, El Messiri) are references too. `brotli` is pinned for that.
- Tests cover a font against itself (1), two disjoint shapes (0), a glyph with overlapping parts, a glyph the reference lacks, and the exit status of `--max`.
- `reference_fonts.json` lists the references by family and file, and a listed file that this computer lacks is named, never passed over. The evidence gives Simt Font's score on the list in every weight. Wave 1 is held to those numbers.

**Files.** As in the tracker.

**Verify.** `simt-font/.venv/bin/python -B -m unittest scripts/test_measure_shapes.py`, `simt-font/.venv/bin/python simt-font/scripts/measure_shapes.py simt-font/fonts/ttf/SimtFont-Regular.ttf --glyphs latin --references simt-font/scripts/reference_fonts.json`

### DT03 — A CDN entry publishes one named family

**Accept.** An entry of `fonts.json` may carry `family`, and then publishes only the faces whose own name table gives that family: web fonts, desktop files, archive and manifest alike. An entry whose family no file carries fails the build and names both. The `simt-font` entry names `Simt Font`, and what the CDN publishes for it is unchanged to the byte. A test publishes two families from one folder as two entries, each with its own version.

**Files.** As in the tracker.

**Verify.** `npm --prefix design-site run build`, `npm --prefix design-site run check`

### DT04 — Simt Display, Latin

The opening of `o` and of meem is one shape, `B.orbit` in `latin_base.py`. It was committed first, on the branches of DT04 and DT05 alike, so neither slice draws a second one.

**Accept.**

- The *Starting values* and shapes of Simt Display are drawn in Regular, SemiBold and Bold, with every accented letter following its base.
- Only `o`, `O`, `Q` and their accented forms open. `ø`, `Ø`, `œ`, `Œ`, the figures, the bowls on stems, `%` and `°` stay closed. The zero keeps its mark, which now also parts it from an open `O`.
- The gap stays at least 28 units wide in every weight, and both of its sides lie on the 30° bearing.
- The feet of `l` and `t` are one smooth curve in every weight. In the Bold prototype they had a kink.
- `family_checks/display_latin.py` checks the openings, their angle and their width, the cut of the free capitals, and the bar of `e`.
- The Latin limits of Simt Display hold in every weight, and the overview, the matched sheet and headings at 24, 48 and 96 px have been looked at.

**Files.** As in the tracker.

**Verify.** `bash simt-font/sources/build.sh --family SimtDisplay --out simt-font/build`, then `simt-font/.venv/bin/python simt-font/scripts/measure_shapes.py simt-font/build/ttf/SimtDisplay-Regular.ttf --glyphs latin --references simt-font/scripts/reference_fonts.json` for each weight

### DT05 — Simt Display, Arabic

**Accept.**

- The Arabic of Simt Display is drawn from its *Starting values* in Regular, SemiBold and Bold: cuts at the mirrored 30°, and horizontals heavier than verticals.
- Only meem opens, in all four forms, at the upper left. Waw, feh, qaf, heh, sad and tah stay closed, and so do the forms of the Urdu and Persian letters built on them. DT17 gives the initial heh its later shape.
- The opening clears the join, the dots of its neighbours and the harakat over it, as shaped by HarfBuzz.
- `family_checks/display_arabic.py` checks which letters open, on which side, how wide, and that every other loop is closed.
- The Arabic limit holds in every weight, and سمت, موقف, القمر, محمد and مهمة have been looked at from 24 to 96 px.

**Files.** As in the tracker.

**Verify.** `bash simt-font/sources/build.sh --family SimtDisplay --out simt-font/build`, then `simt-font/.venv/bin/python simt-font/scripts/measure_shapes.py simt-font/build/ttf/SimtDisplay-Regular.ttf --glyphs arabic --references simt-font/scripts/reference_fonts.json` for each weight

### DT06 — Simt Text, Latin

**Accept.**

- The *Starting values* and shapes of Simt Text are drawn in Regular, Medium, SemiBold and Bold. Every round letter is closed and no terminal is thinner than 0.7 of its stem.
- `I`, `l` and `1`, `O` and `0`, `g` and `q`, `rn` and `m`, `cl` and `d` read apart at 12, 14 and 16 px, on a screen at one and at two pixels per point.
- The look-alike, width and line-length limits for Latin hold, and so does the limit of originality. The prototype missed that one by 0.002 in Regular, so this slice has to give the endings, `a`, `g`, `y` and `Q` more of their own shape while they stay plain at 12 px.
- `family_checks/text_latin.py` checks the look-alikes, the plain zero, the least pen of a terminal and the closed rounds.
- The size sheet has been looked at beside Simt Font.

**Files.** As in the tracker.

**Verify.** `bash simt-font/sources/build.sh --family SimtText --out simt-font/build`, then `simt-font/.venv/bin/python simt-font/scripts/measure_shapes.py simt-font/build/ttf/SimtText-Regular.ttf --glyphs latin --references simt-font/scripts/reference_fonts.json` for each weight, and the same script with `--pair g:q`

### DT07 — Simt Text, Arabic

**Accept.**

- The Arabic of Simt Text is drawn from its *Starting values* in Regular, Medium, SemiBold and Bold, with every loop closed and its counter open at 12 px.
- The initial heh is the one of *Starting values*. The two-eyed heh of Urdu (ھ) stays a different shape from it, in every form.
- Lam-alef reads as one letter, its two strokes meeting in a drawn turn and not only touching at the foot, in all its forms, with hamza, madda and wasla too. The prototype left this undone.
- Two and three dots stay separate at 14 px, and ٠ and ٥, and ٢ and ٣, read apart at 12 px.
- `family_checks/text_arabic.py` checks the initial heh against the zero and against ھ, the lam-alef, and the gaps between dots. The heh and line-length limits and the limit of originality for Arabic hold in every weight.
- The size sheet has been looked at beside Simt Font, with هو هدفه, الاتجاه, لا إله, بيتنا and ٢٠٢٦.

**Files.** As in the tracker.

**Verify.** `bash simt-font/sources/build.sh --family SimtText --out simt-font/build`, then `simt-font/.venv/bin/python simt-font/scripts/measure_shapes.py simt-font/build/ttf/SimtText-Regular.ttf --glyphs arabic --references simt-font/scripts/reference_fonts.json` for each weight, and the same script with `--pair uni0647.init:zero`

### DT17 — Simt Display takes the winding initial heh

The owner asked for this on the proof sheets: a heading with هو still showed the split ring that reads as a barred zero, over text with the new shape.

**Accept.**

- The initial heh of Simt Display is the one winding stroke of Simt Text, drawn by one shared function in the pen, contrast and cut of each family. Neither family module holds a copy.
- Simt Text does not change, and in Simt Display only the initial heh does.
- The heh limits against the zero and against ھ hold in both families and in every weight, checked by one shared check. The check that every loop but meem is closed, and the limit of originality for Arabic, still hold.
- هو, هدفه, هذه, الهدف and مهمة have been looked at from 24 to 96 px in every weight of Simt Display, over the same words in Simt Text.

**Files.** As in the tracker.

**Verify.** `bash simt-font/sources/build.sh --family SimtDisplay --out simt-font/build`, then `simt-font/.venv/bin/python simt-font/scripts/measure_shapes.py simt-font/build/ttf/SimtDisplay-Regular.ttf --glyphs arabic --references simt-font/scripts/reference_fonts.json` for each weight, and the same script with `--pair uni0647.init:zero`

### DT18 — The hamza on a letter at a size that reads

The owner found the hamza of letters such as ك and ئ far too small, and the measurement agrees. Height of the mark over the alef of its own font, in Regular:

| Letter | Simt Font | Simt Display | Simt Text | Geeza Pro, SF Arabic, Damascus, Baghdad |
| --- | --- | --- | --- | --- |
| ك | 17% | 18% | 16% | 31 to 38% |
| ئ alone and at the end | 20% | 20% | 19% | 27 to 32% |
| أ إ ؤ, and ئ joined on | 21% | 21 to 22% | 20% | 27 to 32% |

**Accept.**

- In both new families and every weight a hamza inside a letter, in ك and in ئ alone and at the end, is at least 28% of the alef. One over or under a letter is at least 25%: ئ joined on, ؤ, أ, إ, lam-alef and the combining hamzas. The other faces give the size only: the shape stays the hamza of Simt Font, or a better one of our own.
- The size comes from the family record. Simt Font's value leaves its ten binaries as they are.
- A larger hamza still clears its letter, keeps its head open, and stays off the letters, dots and harakat beside it. The ink of أ stays under the typographic ascender of 980.
- `check_design.py` holds every hamza on a letter to the size its family's record asks for.
- The limit of originality for Arabic and the line-length limit of Simt Text hold in every weight.
- كتابك, ملك, شاطئ, هادئ, بيئة, أسئلة, شؤون, لؤلؤ, إلى and الأمام have been looked at in Simt Text at 12, 14 and 16 px on a screen at one and at two pixels per point, and in Simt Display from 24 to 96 px.

**Files.** As in the tracker.

**Verify.** `bash simt-font/sources/build.sh --family SimtDisplay --out simt-font/build`, `bash simt-font/sources/build.sh --family SimtText --out simt-font/build`, `simt-font/.venv/bin/python -B -m unittest scripts/test_font_families.py`

### DT19 — The stem of zah stands clear of its dot

The dot of ظ stands right beside its stem. Where it reaches as high, the two look like the pair of ة, and احفظ reads as احفة. How far the stem ends above the dot, in units (the alef is 756 high):

| Font | Regular | Medium | SemiBold | Bold |
| --- | --- | --- | --- | --- |
| Simt Display | -14 | — | -70 | -102 |
| Simt Text | +60 | +47 | +34 | +19 |
| Simt Font | +38 | +19 | -4 | -23 |

In SF Arabic the stem ends 13% of the alef above the dot, which would be 98 units here.

**Accept.**

- In both new families, every weight and all four forms, the stem of ظ ends at least 60 units above its dot, and the stem of ط stands as high.
- The loop keeps its counter open and its colour, the dot keeps clear of the loop and the stem, and ط and ظ still belong to ص and ض.
- احفظ, حظ, لحظة and المحافظة are told from حفة and حة at a glance: at 14 and 16 px in Simt Text and at 24 and 48 px in Simt Display.
- A check of both families reads this from the built fonts, and fails on the fonts of wave 1c.
- The Arabic of both families keeps its originality limits. Simt Font does not change.

**Files.** As in the tracker. The loop letters move out of `arabic.py`, which is at 797 of 800 lines, into a module of their own.

**Verify.** `simt-font/sources/build.py`, `check_outlines.py`, `check_design.py`, `check_shaping.py` and `measure_shapes.py` for both families; a rebuild of Simt Font against the committed files.

### DT08 — The two families fitted together, built and committed

**Accept.**

- The owner has seen the proof sheets of wave 1, and what they asked for is in the drawings.
- In each family the Latin and the Arabic have one colour on a mixed line, and a heading in Simt Display over a paragraph in Simt Text looks like one voice, in both scripts, at 48 over 17 px and at 24 over 14 px.
- All three families are released and the list that held two of them back is gone. The TTF, WOFF and UFO files of the seven new faces are committed, `checksums.sha256` lists all 24 font files, and the ten files of Simt Font are unchanged.
- The two new families carry version 1.000, the same characters and features as Simt Font, and names that group correctly in applications that know only Regular and Bold.
- The previews show both families and the pair together, and the specimen lets a reader type in each of the three.

**Measured before the build.** Ink per unit of line, Arabic over Latin: 0.99, 1.03 and 1.05 in Simt Display (Regular, SemiBold, Bold), 0.91, 0.92, 0.93 and 0.95 in Simt Text, against 0.95 to 1.00 in Simt Font. The mixed lines look even and the pair reads as one voice, so the slice changes no drawing.

**Files.** As in the tracker.

**Verify.** `bash simt-font/sources/build.sh`, `python3 simt-font/scripts/check-integrity.py`, `npm --prefix design-site run build`, `npm --prefix design-site run check`

### DT09 — Release 0.9.0 prepared

**Accept.** The project release is 0.9.0. `simt-font/NOTICE` states it with the version of each family, and `check_release.py` holds every one to its record and compares every face with a rebuild. The release workflow attaches the files of all three families. The README says which family to use at which size, what the pair shares, and that Simt Font stays as it is; the changelog has a dated section that `release-notes.awk` finds. Nothing is tagged or pushed.

**Files.** As in the tracker.

**Verify.** `simt-font/.venv/bin/python simt-font/scripts/check_release.py --tag-version 0.9.0`, `simt-font/.venv/bin/python -B -m unittest scripts/test_check_release.py scripts/test_publish_workflow.py`, `./gradlew auditTests sourceAudit`

### DT10 — The Font page presents the pair

**Accept.** The CDN publishes `simt-display` and `simt-text` beside `simt-font`, each with its own stylesheet, manifest and archive, so a page that links one loads no other. The Font page opens on the pair, shows what they share and where they differ (the open and the closed orbit, 30° and 9°), lets a reader type a heading and a paragraph together, and says when to use which. The tester, waterfall, character set, anatomy, snippets and downloads work for each family from its own files, with no family, weight or metric typed into the page twice. Simt Font keeps its place there, named as the earlier single family. The page works with a keyboard, with JavaScript off, right to left and in both themes, and stays in the budget of its sheet.

**Files.** As in the tracker.

**Verify.** `npm --prefix design-site run build`, `npm --prefix design-site run check`

### DT11 — SIMT Design names the pair

**Accept.** In 2.5.0 `font.display` is Simt Display and `font.body` is Simt Text, each with its system fallback. `font.arabic` stays, so no reader of the tokens breaks, and is Simt Text, because both families carry their own Arabic. The release notes declare the change normative and say where the fonts load from and that a product keeps its fonts until it adopts them. `release.test.js` holds these as the only tokens that moved. Edition 2.4.0 still names the fonts it was released with.

**Files.** As in the tracker.

**Verify.** `npm --prefix design-spec run check`, `npm --prefix design-site run build`, `npm --prefix design-site run check`

### DT12 — The design site is set in the pair

**Accept.**

- Headings and figures shown large are set in Simt Display, everything else in Simt Text, Arabic included, through two custom properties and not by name in each sheet. No sheet names Space Grotesk, Source Sans 3 or El Messiri.
- Text under 24 px is never in Simt Display. The header and the footer, set in Simt Font today, are in Simt Text.
- A page loads at most three faces at first, from the site's own CDN, within the budget of 122,880 bytes that `verify.js` measures. Text shows at once in a fallback and does not jump when the font arrives.
- Longer lines wrap or clip nowhere: the home page, a rule page, the gallery, the Lab, the Icons page and the Font page have been looked at from 360 to 1440 px, in both themes, in English and in Arabic.
- The files under `design-site/static/fonts` stay at their public addresses with their licenses, because other pages may load them. Removing them is a separate decision.
- `./gradlew auditTests` passes with the Python 3.9 of macOS as well: a test that needs the font packages is skipped where they are missing, as the other font tests are, and `measure_shapes.py` can be imported there.

**Files.** As in the tracker.

**Verify.** `npm --prefix design-site run build`, `npm --prefix design-site run check`, `./gradlew auditTests`

### DT13 — `/simt:font` of SIMT Dev installs the pair

**Accept.**

- From a release that has the pair, `/simt:font` installs Simt Display and Simt Text as WOFF, with `OFL.txt` and one stylesheet that declares both and assigns neither. Every file is checked against `checksums.sha256` at the tag before anything is written.
- A release from before 0.9.0 installs Simt Font, as it does today.
- A repository that has Simt Font from this add-on is not broken by an update: its files stay until nothing names them, the preview says which they are, and `.simt/addons.lock` keeps a line for each.
- The skill says which family to use at which size.
- Fixture tests cover the pair, an older release, the update from Simt Font, and a file whose checksum is wrong. The version of SIMT Dev is not raised and nothing is published.

**Files.** As in the tracker.

**Verify.** `node --test test/claude-plugin.test.mjs` and `npm run lint`, both in `../simt-dev`

### DT20 — One rule of length for the Arabic of the pair

**Accept.**

- Both new families stand on the lengths of *Lengths of the Arabic letters* in every weight, from values in the family record: the height of the frame, the share of it the short uprights take, the depth of the bowls and the room beside an upright. No letter of the pair keeps a length of its own outside that rule.
- A tooth is at most 0.56 of the alef, a head or a point at most 0.72, and a joined tooth with three dots at most 1.10 up to Medium and 1.15 in SemiBold and Bold, where bold system fonts reach 1.12. د and ذ leave at least 0.14 before an alef up to Medium and 0.12 above it, and as much as an alef leaves.
- ح ج خ چ alone and at the end have the head they have when joined: it runs right to a point and falls back under itself into an open bowl. At the end of a word the join turns up into that point, so the bowl stays open and ج keeps a dot of full size inside it. ع and غ end in the same bowl.
- لا, a final ي or ى, ف and ق are drawn closer, and ط ظ ص ض have a wider loop.
- The dots of neighbouring teeth stand apart in both families, no dot or hamza is closer to its letter than the gates ask, and the bold initial heh keeps its eye.
- What both families draw alike is written once, in `arabic_pair.py`. A shared drawing takes a parameter whose default leaves Simt Font as it is, and the ten files of Simt Font do not change by a byte.
- A check of both families, `arabic_lengths.py`, reads these lengths from the built fonts in every weight and fails on the fonts of DT08.
- The Arabic limits of *Numbers to hold* are met, and a line of Simt Text is at most 8% longer than one of Simt Font.

**Files.** As in the tracker. It commits no font: DT21 does.

**Verify.** `sources/build.py`, `export_ufo.py`, `check_ufo_sources.py`, `check_outlines.py`, `check_design.py`, `check_shaping.py` and the shape measurement for both families in a folder outside the tree; a rebuild of Simt Font against the committed files; `simt-font/.venv/bin/python -B -m unittest scripts/test_font_families.py`

### DT21 — The redrawn pair built, committed and shown

**Accept.**

- The TTF, WOFF and UFO files of the seven faces of the pair, their checksums, the previews and the specimen are those the sources of DT20 build. The files of Simt Font are unchanged.
- The release is still 0.9.0 and both families are still 1.000, because neither has been published. The changelog says what the Arabic of the pair looks like, not that it was drawn twice.
- The heights the Font page names, the fallback faces of the design site and its picture for shared links are those of the redrawn files.
- The home page and the Font page have been looked at in Arabic from 360 to 1440 px.
- The final checks of the plan pass on this tree.

**Files.** As in the tracker.

**Verify.** `bash simt-font/sources/build.sh`, `simt-font/.venv/bin/python simt-font/scripts/check_release.py --tag-version 0.9.0`, `npm --prefix design-site run build`, `npm --prefix design-site run check`, `./gradlew check auditTests sourceAudit`

### DT14 — The SIMT Work extension is set in Simt Text

**Accept.**

- The brand pack ships Simt Text in Regular, Medium and Bold, the weights its theme asks for (400, 500 and 700), as WOFF2 converted from the TTFs whose checksums DT21 lists. Simt Font leaves the pack, and `LICENSE.txt` still travels with the fonts.
- The panel is set at 12, 14 and 16 px, with one figure at 24 px, so it takes Simt Text alone. The pack's `font` field keeps its one family, and no Simt Display file is added to the extension for one figure.
- Everything generated is regenerated, never edited by hand. The wordmark does not change, and the notes on how it was outlined still name the font and version it came from.
- The panel has been looked at in English and in Arabic, in both modes: no label is cut or wraps where it did not before. Two exceptions at 380 px in Arabic were accepted on 2026-12-31, because the cure is a change of the panel's layout for every brand: two long labels in the Model settings take a second line, and the last tab of the scrolling strip is cut 3 px sooner.

**Files.** As in the tracker.

**Verify.** `node scripts/build-brand.mjs --check --brand=simt` and the contract and panel suites that name the brand font, both in `../simt-work`

### DT15 — The SIMT Work website is set in the pair

**Accept.**

- The brand configuration names two families and their two stylesheets on the CDN. Titles from 24 px up are in Simt Display, everything else in Simt Text, and a white-label brand that names one family still works.
- The footer, the typography line of `llms.txt`, the answers and the license notes name both families in all four languages.
- Both stylesheets load from `https://design.simt.app`, no page asks for Simt Font, and the content security policy is not widened.
- Every page type has been looked at from 360 to 1440 px, in both modes, in English and in Arabic.

**Files.** As in the tracker.

**Verify.** `npm run check` in `../simt-work/landing`

### DT16 — The SIMT Space blog is set in the pair

**Accept.**

- `/simt:font` installs release 0.9.0. Titles, labels and the banner that are set in Simt Font today are in Simt Display from 24 px up and in Simt Text below. The reading text stays in Source Sans 3.
- Arabic titles and labels are set in the pair's own Arabic in place of El Messiri, which stays only where a figure or an image is drawn with it.
- The files of Simt Font, their preloads and their names in the asset checks are gone.
- The preloads name the faces a page shows first, and an article loads no more font bytes at first than today. Accepted on 2026-12-31: Latin pages and Arabic articles with figures load 1,080 bytes more, because the wordmark keeps its two weights and the figures keep El Messiri. Other Arabic pages load 24,242 fewer.
- The home page, an article with figures and a listing have been looked at from 360 to 1440 px, in English and in Arabic.

**Files.** As in the tracker.

**Verify.** `npm test`, `npm run lint`, `npm run verify:assets` and `npm run build`, all in `../simt-space/simt-space-blog`

## 5. Open for the owner

Every slice is on local `main` of its repository. What is left is publishing.

- **Google Fonts.** Issue 11525, where version 1.000 was declined, is about Simt Font. Once the pair exists it may be the better submission. Until the owner decides, nothing changes there.
- **Release and deployment.** Done on 2026-12-31 with the owner's word: `main` pushed, `simt-font-v0.9.0` released on GitHub, and the design site deployed, so the CDN serves both families.
- **Publishing the products.** After their slices: a release of SIMT Dev with DT13, a build of the SIMT Work extension for the stores, and a deployment each of the SIMT Work website and the blog.
- **The SIMT Work wordmark.** It could be drawn again from Simt Display Bold. That changes a logo in the stores, so it is not part of this plan.
