# Plan 0010 — More characters for Simt Display and Simt Text

Status: **closed** — 13 row(s): 13 Complete · 2026-12-31

## 1. Scope

- **Goal.** Simt Display and Simt Text gain the characters people reach for and do not find: arrows, `±`, `≤`, the foot and inch marks `′ ″`, and the other missing signs and letters a SIMT product can use. They go out as font release 0.10.0.
- **Surface.** `simt-font/`, its release files, and the Font page of `design-site/`.
- **Out of scope.**
  - Simt Font. It stays at 2.301, byte for byte (plan 0009, owner decision of 2026-12-30).
  - The products. None is migrated for this release (owner, 2026-12-31).
  - Redrawing: no character of 0.9.0 changes its shape or its advance.

### The characters

| Slice | Characters |
| --- | --- |
| MC02 | `← ↑ → ↓ ↔ ↕ ↖ ↗ ↘ ↙ ⇐ ⇑ ⇒ ⇓ ⇔ ↩ ↪ ↵` |
| MC03 | `± ≤ ≥ ≠ ≈ ≡ ¬ ∞ √ ∑ ∏ ∂ ∫ ∅ ∆ Δ Ω Ω µ μ π ‰ ‱ ′ ″ ‴` |
| MC04 | `⁰ ¹ ² ³ ⁴ ⁵ ⁶ ⁷ ⁸ ⁹ ⁺ ⁻ ₀ ₁ ₂ ₃ ₄ ₅ ₆ ₇ ₈ ₉ ₊ ₋ ½ ⅓ ⅔ ¼ ¾ ⅛ ⅜ ⅝ ⅞ ⁄ ∕ №` |
| MC05 | `† ‡ ¦ ¤ ℠ ℗ ‐ ‑ ‒ ―`, the soft hyphen, the spaces U+2002, 2003, 2007, 2009, 200A and 202F, and `ƒ ₺ ₽ ₿ ₪ ₩ ₦ ₫ ₴ ₱ ₸ ₼ ₾` with the Saudi riyal, U+20C1 |
| MC06 | the rest of Latin Extended-A (`Ō ō Ŝ ŝ Ŧ ŧ Ĳ ĳ ſ` …), and the letters that transliterate Arabic: `Ḥ ḥ Ṣ ṣ Ḍ ḍ Ṭ ṭ Ẓ ẓ Ḏ ḏ Ṯ ṯ ẖ ʾ ʿ` and U+0323 |
| MC07 | `ڤ ڨ ڭ` in every form, `﷼ ؋`, and the direction controls U+202A to 202E and 2066 to 2069 |
| MC10 | `● ○ ■ □ ▲ ▼ ◀ ▶ ◆ ◇ ★ ☆ ☐ ☑ ✓ ✗ ⌘ ⌥ ⌃ ⇧ ⌫ ⏎ ⇥ ⎋` |

Left out: `ﷺ`, which is a calligraphic phrase and deserves a drawing of its own, and the set and logic signs of mathematics, which belong to a math font.

## 2. Decision basis

- **The owner's request (2026-12-31):** "arrows, ±, ≤ and the foot and inch marks (′ ″) aren't in the fonts, add them with any other useful and missing characters, in a new release. No need to migrate all consumers again for this change."
- **Original drawings.** SIMT draws its own shapes. A new sign is built from the parts the fonts already have: the oval nib, the bearing cut of the family, the nuqta and the full point, the superellipse, the spacing table. No outline is taken from another font.
- **The arrow is the sign of this house.** Simt means direction, so the arrow gets the most care: one head for every arrow, joined like the strokes of the letters.
- **One design with the icons (the owner, 2026-12-31, after 0.10.0):** "There are some shapes that already exist in simt icons, like arrow or check mark...make sure they follow same design in fonts too to stay consistent". A sign that SIMT Icons also draws takes the icon's drawing: the geometry in `simt-icons/src/geometry.js` and `simt-icons/src/drawings/`, in the font's own pen and weights. The icon's rule is that points are like starlight, with sides that curve inward to a sharp tip.

  | Signs | Icon | What the font takes from it |
  | --- | --- | --- |
  | every arrowhead, and the heads of `⇥ ⎋` | `arrow-*` (`barbs`) | the inward curve of the two sides, which run into the shaft at the tip |
  | `↖ ↗ ↘ ↙` | `arrow-up-right` | the bow of the shaft |
  | `↵ ⏎` | `enter` | the sweep in place of the corner |
  | `✓ ☑` | `check` (`tick`) | both curves |
  | `✗` | `close` | two even strokes at 45 degrees |
  | `★ ☆` | `star` (`starlight`) | the inward sides |
  | `▶ ◀ ▲ ▼` | `play` | the inward sides |
  | `■ □` | `stop` | the round corners |
  | `⌃` | `chevron-up` | the inward sides |

  `● ○ × + −` already match. `↩ ↪` keep the hook their code points name and take the head. `⇧` has no icon; its point takes the same inward sides, so it belongs with the arrows. `⌘ ⌥ ⌫ ☐ ◆ ◇` have no icon and stay.
- **One mechanism.** `families.py` names the modules that add characters to a family, as it names the modules that replace drawings. Simt Font names none, which keeps it unchanged without a condition in any drawing.
- **Rules of drawing.**
  - Operators, comparisons and `±` share `OPS_ADV` and the math axis, like `+` and `<`.
  - Horizontal arrows are centred on the math axis, so `a → b` sits like `a − b`.
  - Inferior and superior figures share one tabular advance and are drawn, not shrunk: their pen is at least 0.62 of the weight's own stem, about 0.78 in Regular and lighter in Bold so the counters stay open.
  - A character that differs from another only by its code point (`Δ ∆`, `Ω Ω`, `µ μ`) is one glyph with two code points.
- **Size.** Every WOFF of the pair stays under 45 KB, so the three faces a page loads first stay under the 120 KiB budget with subsetting left as a choice, not a need.
- `limits.fileLines` warns at 800 lines, so each slice brings a module of its own.

## 3. Waves

| Wave | Slices |
| --- | --- |
| **0: foundation** | MC01 |
| **1: drawings** | MC02, MC03, MC04, MC05, MC06, MC07, MC10 |
| **2: built and released** | MC08 |
| **3: shown** | MC09 |
| **4: drawn as the icons** | MC11, MC12 |
| **5: rebuilt and released** | MC13 |

- **Wave 1 waits for MC01** because it creates the module each drawing slice fills and the check file beside it. After that no two slices share a file.
- **MC08 is alone** because one TTF holds every new character, so the binaries, UFO sources, checksums and previews are written once.
- **MC09 waits for MC08** because the Font page reads its characters from the committed fonts.
- **Wave 4 corrects drawings of 0.10.0**, so it waits for MC08. Its two slices share no file: `more_shapes.py` calls `arrow` and `corner` of `more_arrows.py`, whose signatures stay as they are.
- **MC13 is alone and last** for the reason MC08 was: one TTF holds every glyph.

## 4. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MC01 | A family names the modules that add characters | sources | M | `simt-font/sources/families.py`, `simt-font/sources/latin.py`, `simt-font/sources/arabic_build.py`, `simt-font/sources/build.py`, `simt-font/scripts/check_design.py`, `scripts/test_font_families.py`, `simt-font/sources/more_arrows.py`, `simt-font/sources/more_math.py`, `simt-font/sources/more_figures.py`, `simt-font/sources/more_signs.py`, `simt-font/sources/more_letters.py`, `simt-font/sources/more_arabic.py`, `simt-font/sources/more_shapes.py` | — | Complete | de8cc942ab3e77094d27fb6b3aafe84090d6c060 |
| MC02 | Arrows | arrows | M | `simt-font/sources/more_arrows.py`, `simt-font/scripts/family_checks/more_arrows.py` | MC01 | Complete | 476924feacb64f9442136d6d85710eb2e376384f |
| MC03 | Mathematics and primes | math | M | `simt-font/sources/more_math.py`, `simt-font/scripts/family_checks/more_math.py` | MC01 | Complete | caebf062bea8b892969ae0b47f8a503c528179bd |
| MC04 | Superiors, inferiors and fractions | figures | M | `simt-font/sources/more_figures.py`, `simt-font/scripts/family_checks/more_figures.py` | MC01 | Complete | 825a7b4f21fc39b883c2de56c30c2a66577b5389 |
| MC05 | Text signs, spaces and currencies | signs | M | `simt-font/sources/more_signs.py`, `simt-font/scripts/family_checks/more_signs.py` | MC01 | Complete | 340a4f669baa67c61f86a952275834363a3cc79f |
| MC06 | Latin letters | letters | M | `simt-font/sources/more_letters.py`, `simt-font/scripts/family_checks/more_letters.py` | MC01 | Complete | 1985531f31c6164c44bb21ec6927a85ddb31b6c0 |
| MC07 | Arabic letters and signs | arabic | M | `simt-font/sources/more_arabic.py`, `simt-font/sources/arabic.py`, `simt-font/scripts/family_checks/more_arabic.py` | MC01 | Complete | 3c123c85e50ef7ae7629c9835793a6628c499963 |
| MC10 | Shapes, marks and keys | shapes | M | `simt-font/sources/more_shapes.py`, `simt-font/scripts/family_checks/more_shapes.py` | MC01 | Complete | 283901060a2cf2b255139eeb2d5ed599a9211865 |
| MC08 | The pair built at 1.100, release 0.10.0 prepared | release | M | `simt-font/fonts/`, `simt-font/sources/ufo/`, `simt-font/checksums.sha256`, `simt-font/documentation/`, `simt-font/simt-specimen.html`, `simt-font/sources/families.py`, `simt-font/scripts/check-integrity.py`, `simt-font/scripts/preview_sheets.py`, `simt-font/NOTICE`, `simt-font/README.md`, `README.md`, `CHANGELOG.md`, `scripts/test_check_release.py`, `scripts/test_publish_workflow.py` | MC02, MC03, MC04, MC05, MC06, MC07, MC10 | Complete | 66254514d8f94615a326f5b7a67649afe51cd008 |
| MC09 | The Font page shows the new characters | page | S | `design-site/src/site/font-specimens.js`, `design-site/scripts/font-page.test.js` | MC08 | Complete | 64e6febe42011c08c3e812774b3a6f77a03b00f3 |
| MC11 | Arrows drawn as the SIMT icons | arrows | M | `simt-font/sources/more_arrows.py`, `simt-font/scripts/family_checks/more_arrows.py`, `simt-font/sources/more_shapes.py` | MC08 | Complete | 9f5a9a681a78bcc2073ec890e5b24ffa1b3e771b |
| MC12 | Shapes, marks and keys drawn as the SIMT icons | shapes | M | `simt-font/sources/more_shapes.py`, `simt-font/scripts/family_checks/more_shapes.py` | MC08 | Complete | 8721e83a0d11f6ded27ebcfa88b3187d3e6e04cb |
| MC13 | The pair rebuilt at 1.101, release 0.10.1 prepared | release | M | `simt-font/fonts/`, `simt-font/sources/ufo/`, `simt-font/checksums.sha256`, `simt-font/documentation/`, `simt-font/simt-specimen.html`, `simt-font/sources/families.py`, `simt-font/NOTICE`, `simt-font/README.md`, `README.md`, `CHANGELOG.md`, `scripts/test_check_release.py`, `scripts/test_publish_workflow.py`, `scripts/test_font_icons.py` | MC11,MC12 | Complete | 5b71ffab2ea2d795aa8e78905e45e870208af3cf |

### MC01 — A family names the modules that add characters

**Accept.**

- A family's record names, in order, the modules that add characters to it. Simt Display and Simt Text name the seven `more_*` modules; Simt Font names none.
- A Latin module gives glyphs from the weight's values and the Latin glyphs drawn so far. The Arabic one gives joining letters, which get their forms, joins, marks and features exactly as the existing letters do, and signs.
- The code in `latin.py` that composes an accented letter is a function a module can call for its own code points, with no second copy of it.
- Two glyphs with one name, or one code point drawn twice, stop the build with a message that names it.
- `check_design.py` runs `family_checks/<module>.py` for these modules too.
- The seven modules exist, each with its docstring and no glyphs yet.
- All 12 faces of the three families are rebuilt byte for byte as committed.

**Files.** Those of the tracker row.

**Verify.** `python -m unittest scripts/test_font_families.py`; `simt-font/sources/build.py --out <scratch>` compared with `simt-font/fonts` file by file; `simt-font/scripts/check_design.py`.

### MC02 — Arrows

**Accept.**

- The 18 arrows of section 1, in every weight of both families.
- One construction for the head. Opposite arrows are exact mirrors where the nib allows it, and the four horizontal and vertical arrows look equally heavy.
- Horizontal arrows and double arrows are centred on the math axis within 2 units; vertical ones stand between the baseline and the capital height.
- The double arrows keep two shafts apart in Bold, with at least 40 units of air.
- The check file proves the axis, the mirrors, the shared advance of the horizontal arrows and the air of the double ones.

**Files.** Those of the tracker row.

**Verify.** `simt-font/sources/build.py`, `simt-font/sources/export_ufo.py`, `simt-font/scripts/check_ufo_sources.py`, `simt-font/scripts/check_outlines.py`, `simt-font/scripts/check_design.py` and `simt-font/scripts/check_shaping.py`, for both families in a scratch folder.

### MC03 — Mathematics and primes

**Accept.**

- The signs of MC03 in section 1. `± ≤ ≥ ≠ ≈ ≡ ¬` share `OPS_ADV` with `+` and `<`, and `≤ ≥` keep the arms of `< >`.
- `±`, `≤` and `≥` keep at least 36 units of air over their lower bar in Bold.
- The primes slant, thin toward the foot and stand at the capital height. No one takes them for `'` or `’`: the check measures the slant and the shared area. `″` and `‴` are the prime repeated on one step.
- `∆ Δ`, `Ω Ω` and `µ μ` are one glyph each with two code points. `µ` is built from the family's `u`.

**Files.** Those of the tracker row.

**Verify.** The commands of MC02.

### MC04 — Superiors, inferiors and fractions

**Accept.**

- The characters of MC04 in section 1. `ⁿ` is not among them.
- Ten superiors on one advance and ten inferiors on the same one. Superiors reach the capital height; inferiors hang under the baseline by the same amount in every figure.
- Their stems are at least 0.62 of the weight's stem, and every counter stays open in Bold.
- The fractions are built from those same figures and `⁄`, with at least 24 units of air between bar and figures. `1⁄2` typed with U+2044 is not broken.

**Files.** Those of the tracker row.

**Verify.** The commands of MC02.

### MC05 — Text signs, spaces and currencies

**Accept.**

- The characters of MC05 in section 1. The currency signs share the tabular advance of the figures wherever their form allows it; the check lists the exceptions.
- `‐` and `‑` are the hyphen, U+00AD too. `‒` is as wide as a figure. U+2007 is as wide as a figure, U+202F and U+2009 are a fifth of an em, within the family's own word space.
- Letters inside signs are the family's own letters.
- U+20C1 follows the structure the Saudi Central Bank published, drawn with this nib.

**Files.** Those of the tracker row.

**Verify.** The commands of MC02.

### MC06 — Latin letters

**Accept.**

- Every assigned code point of U+0100 to U+017F is mapped, and the transliteration letters of section 1.
- An accented letter is composed by the function MC01 opened, so its mark sits where the existing letters have it. `Ţ ţ` carry a cedilla and `Ț ț` stay as they are.
- `ʿ` and `ʾ` are told apart from each other and from the quotes.
- New letters join the kerning classes of their base letters.
- The check proves the coverage, the marks' places and that U+0323 attaches under a letter.

**Files.** Those of the tracker row.

**Verify.** The commands of MC02.

### MC07 — Arabic letters and signs

**Accept.**

- `ڤ`, `ڨ` and `ڭ` have all four forms and join as `ف`, `ق` and `ك` do, with three dots set as in `ث`. The dots of `ڭ` stand clear of its bowl and its inner sign.
- `﷼` and `؋` are drawn from the family's own letters on the figures' height.
- The direction controls are empty and have no advance.
- Harakat stand on the new letters. HarfBuzz shapes `ڤيديو`, `ڨفصة` and `ڭادير` with no missing glyph.

**Files.** Those of the tracker row.

**Verify.** The commands of MC02.

### MC10 — Shapes, marks and keys

**Accept.**

- The characters of MC10 in section 1. The filled and the open form of a shape have the same outer edge.
- Square, circle, diamond and triangles look equally large. The check and cross share an advance, and `☑` holds the same check as `✓`.
- The key signs stand on the capital height and carry the stroke of the letters. `⌘` keeps its four loops and its middle open in Bold.
- `☐` and `□` can be told apart.

**Files.** Those of the tracker row.

**Verify.** The commands of MC02.

### MC08 — The pair built at 1.100, release 0.10.0 prepared

**Accept.**

- Simt Display and Simt Text carry version 1.100. Simt Font's files are unchanged.
- Every glyph of 0.9.0 in the pair has the same outline and advance. Every character of section 1 is mapped in all seven faces.
- No WOFF is over 45 KB.
- NOTICE, both READMEs and the changelog give release 0.10.0, the versions and the characters. The changelog says that nothing has to be migrated.
- `check-integrity.py` holds the pair to the new characters, so a later build cannot lose one unnoticed.
- A preview sheet shows the new characters in both families.

**Files.** Those of the tracker row.

**Verify.** `simt-font/scripts/check-integrity.py`, `simt-font/scripts/check_release.py --tag-version 0.10.0` with a rebuild, every gate of MC02 on the committed files, and `python -m unittest discover -s scripts`.

### MC09 — The Font page shows the new characters

**Accept.**

- The page shows the characters of the pair in one grid and Simt Font's in its own, with groups for arrows, mathematics, currencies, small figures and shapes.
- The test compares each family with its own fonts, and the pair with each other.
- Spaces and direction controls are counted and not drawn.

**Files.** Those of the tracker row.

**Verify.** `npm --prefix design-site run build` and `npm --prefix design-site run check`.

### MC11 — Arrows drawn as the SIMT icons

**Accept.**

- Every arrow has the head of `barbs`: the shape of its curve is the icon's, only its size is fitted to the line of text. The diagonals and `↵` take their shafts from the icons of section 2.
- Advances, the math axis, the capital height and the mirrored pairs hold as they do in 0.10.0. The signatures of `arrow` and `corner` do not change.
- In every weight the head reads as an arrowhead at 14 px, and its sides stay apart from the shaft except near the tip.
- `family_checks/more_arrows.py` has a check of the inward curve that fails on the arrows of 0.10.0.

**Files.** `simt-font/sources/more_arrows.py`, `simt-font/scripts/family_checks/more_arrows.py`, and after MC12 landed `_tab` of `simt-font/sources/more_shapes.py`, whose advance follows the arrow

**Verify.** The commands of MC02.

### MC12 — Shapes, marks and keys drawn as the SIMT icons

**Accept.**

- The signs of section 2 other than the arrows take the icons' drawings. A filled shape and its open form still share the outer edge, and `☑` holds `✓`.
- Advances and centring hold as they do in 0.10.0. `☐` is still told from `□`.
- `● ○ ◆ ◇ ☐ ⌘ ⌥ ⌫` keep their outlines.
- `family_checks/more_shapes.py` has checks of the new curves that fail on the shapes of 0.10.0.

**Files.** `simt-font/sources/more_shapes.py`, `simt-font/scripts/family_checks/more_shapes.py`

**Verify.** The commands of MC02.

### MC13 — The pair rebuilt at 1.101, release 0.10.1 prepared

**Accept.**

- Simt Display and Simt Text carry version 1.101. Simt Font's files are unchanged.
- Against 0.10.0 only the signs of section 2 change their outline. No advance and no mapped character changes.
- `scripts/test_font_icons.py` reads the icons and the committed fonts, and fails when a sign strays from its icon.
- NOTICE, both READMEs and the changelog give release 0.10.1. No WOFF is over 45 KB.

**Files.** `simt-font/fonts/`, `simt-font/sources/ufo/`, `simt-font/checksums.sha256`, `simt-font/documentation/`, `simt-font/simt-specimen.html`, `simt-font/sources/families.py`, `simt-font/NOTICE`, `simt-font/README.md`, `README.md`, `CHANGELOG.md`, `scripts/test_check_release.py`, `scripts/test_publish_workflow.py`, `scripts/test_font_icons.py`

**Verify.** `simt-font/scripts/check-integrity.py`, `simt-font/scripts/check_release.py --tag-version 0.10.1` with a rebuild, every gate of MC02 on the committed files, and `python -m unittest discover -s scripts`.

## 5. Open for the owner

- Publishing 0.10.0 (a tag) was asked for. The CDN at `design.simt.app` serves the new files only after the design site is deployed again, which is a step of its own.
- Publishing 0.10.1 (a tag) needs the owner's yes.
