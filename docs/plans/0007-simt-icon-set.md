# Plan 0007 — SIMT icon set

Status: **complete** (IC01-IC17; the publication awaits the push). Opened 2026-12-28 at the owner's direction: replace the icons of Simt Space, Simt Social and Simt Work with one light set, shown on the design site in an **Icons** tab before **Lab**.

## 1. Scope

- **Goal.** One family of 283 light icons, drawn for SIMT, that covers every icon name the three apps and `app-ui` use on 2026-12-28, published on the design site as one alphabetical list.
- **Surface.** A new `simt-icons/` package, the Icons page of `design-site/`, and rule C25 of SIMT Design 2.5.0.
- **Out of scope.** Replacing the icons inside `simt-space`, `simt-social`, `simt-work` and `app-ui`. Each is its own change in its own repository or module, made against the published set. Launcher, notification and brand marks are not UI icons.

## 2. Decision basis

### Owner decisions

- **Open orbit, with a status dot (2026-12-28).** One light line that never quite closes. Selecting an icon closes its orbit and tints it. A dot appears only for unread, live or online.
- **Original drawings (2026-12-28).** "Don't copy designs from known designs, create better ones." The first drawings kept familiar outlines: 107 of 283 came out nearly the same as a Lucide icon when measured. The owner then approved the style in the drawing rules below on 27 samples, for the whole set. The first drawings of every range are replaced.
- **One list.** The set is not classified by app or by topic. It is one alphabetical list and each app takes what it needs. The source files split it by first letter, for parallel work only.

### Constraints

- **C25** names Lucide or the native library as the icon family, so it is revised with the set (IC02). 2.5.0 has taken normative changes in place since it opened (`e9751f7`, `32515d4`), and C25 follows them.
- **Paths only.** Compose, the extension's `strokeIcon()` and React all draw plain path data, and none shares a mask or a dash with the others. So the opening and the room around the dot are cut into the geometry, and every state is a list of paths.
- **Budgets.** The core sheet has 660 bytes left, so the page has its own sheet. The list is drawn into the HTML at rest, and the other states load from `icons.json` when a reader asks for them.
- **ADR-002, ADR-003, ADR-006.** The zip writer of the font CDN gains a second use and is extracted; each slice names its own checks.

### Drawing rules

1. A 24 unit grid. The drawing, its line included, stays inside 1.5 to 22.5, and a circle that is the whole icon is r 9 on the centre.
2. A 1.25 unit line, 1.65 below 20 px, with round caps and joins. No filled shape at rest, except a dot of r 1 or less where a line cannot say it.
3. **One line that turns inward.** The main line comes round without closing, and its loose end becomes a part that carries meaning: a door, a clapper, a clock hand, an iris. A curl that means nothing is left out, and an icon has one at most.
4. **Points like starlight.** A pointed thing (an arrowhead, a star, a roof, a peak, a needle) has sides that curve inward to a sharp tip.
5. Selecting an icon draws the short stroke that closes the line, and tints what it encloses. The drawing stays the same one in every state.
6. An icon whose line cannot turn inward keeps a closed outline, its **orbit**, that opens by 3.6 units at the point nearest the status dot or at a named point. An icon with no main outline has neither.
7. Strokes that do not touch stay 2 units apart, so the icon holds at 16 px. Five strokes are usually enough.
8. Corners are soft: r 2.5 to 3 on a box. Links between things are curves.
9. An `-off` icon is its base icon, simplified if needed, with one diagonal from upper left to lower right and the base cut clear of it.
10. A family (`place-*`, `cloud-*`, `user-*`, `calendar-*`) shares one base and puts its mark in one place.
11. No drawing is traced from, or lands on, an icon of another family. Each range is measured against Lucide, the largest set on hand, after both are scaled to one box. A match of 0.85 or more is redrawn, unless the icon is a bare sign with one possible form (a plus, a minus, a ring).

## 3. Waves

| Wave | Slices |
| --- | --- |
| **0: foundation** | IC01, IC02 |
| **1: first drawings, replaced** | IC03, IC05, IC07, IC08 |
| **2: the approved style** | IC13 |
| **3: drawings and page** | IC04, IC06, IC09, IC10, IC11, IC14, IC15, IC16, IC17 |
| **4: complete** | IC12 |

Wave 1 landed four ranges in the first style before the owner asked for original drawings. Wave 3 waits for IC13 because every drawing is written in its fields and helpers, and the page describes its rules. IC12 is last because it asserts that the set is complete, which is true only once every drawing has landed.

## 4. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IC01 | The `simt-icons` package: names, geometry, states, SVG and contact sheet | package | L | `simt-icons/` | — | Complete | 16c3e25fdeb1138b0c0f6fe520a0ccea1920f21c |
| IC02 | C25 names SIMT Icons as the icon family | spec | S | `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/scripts/site-features.test.js`, `design-site/scripts/spec-pages.test.js` | — | Complete | dbbbacabd27e66e2a8a87aca4bba37b8cd39f911 |
| IC03 | Draw the icons a-b (33) | draw-a-b | M | `simt-icons/src/drawings/a-b.js` | IC01 | Complete | 6b5aa74ecf584cec54b6bb2934eeda2dc6050850 |
| IC04 | Draw the icons c (41) | draw-c | M | `simt-icons/src/drawings/c.js` | IC01, IC13 | Complete | 524a46d378d9f9db540714e07ac6efe4e1cb7134 |
| IC05 | Draw the icons d-f (28) | draw-d-f | M | `simt-icons/src/drawings/d-f.js` | IC01 | Complete | 7c2f064dd299c9d4847fbe0e57aa47cb1238c25c |
| IC06 | Draw the icons g-k (28) | draw-g-k | M | `simt-icons/src/drawings/g-k.js` | IC01, IC13 | Complete | 1f382f86dd4b2c5e19a2aef4c90e1b60ccc7a649 |
| IC07 | Draw the icons l-m (35) | draw-l-m | M | `simt-icons/src/drawings/l-m.js` | IC01 | Complete | fdce613eff33923ed2e2e9c1e6ef3e74d083ee9d |
| IC08 | Draw the icons n-p (32) | draw-n-p | M | `simt-icons/src/drawings/n-p.js` | IC01 | Complete | e5ed28a443a8b04bc2984c1800d1d512513c8a89 |
| IC09 | Draw the icons q-s (47) | draw-q-s | M | `simt-icons/src/drawings/q-s.js` | IC01, IC13 | Complete | 4607af18ebca1826da22c4b92ad91d25e81ce6e7 |
| IC10 | Draw the icons t-z (39) | draw-t-z | M | `simt-icons/src/drawings/t-z.js` | IC01, IC13 | Complete | c0a8c53f131845818d6f4501033e0e94b66d903b |
| IC11 | The Icons page and its tab before Lab | page | L | `design-site/` | IC01, IC13 | Complete | e4fd19827c1f203231544dc651fca3773588c317 |
| IC12 | Hold the set complete and document it | package | S | `simt-icons/tests/complete.test.js`, `simt-icons/src/drawings/l-m.js`, `simt-icons/src/drawings/q-s.js`, `simt-icons/README.md`, `README.md`, `CHANGELOG.md` | IC02, IC04, IC06, IC09, IC10, IC11, IC13, IC14, IC15, IC16, IC17 | Complete | 7c4d354eaa713cf149675d757f857b2e431ef907 |
| IC13 | The approved style: a line that turns inward, starlight points, 27 samples and C25 | package | M | `simt-icons/`, `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js` | IC01, IC02, IC03, IC05, IC07, IC08 | Complete | 480b92391a30701cbbf42bbad22cb9269f396f68 |
| IC14 | Redraw the icons a-b (33) | draw-a-b | M | `simt-icons/src/drawings/a-b.js` | IC13 | Complete | 9353c16574961fcb8fe1d844a00a2b5b6ae42711 |
| IC15 | Redraw the icons d-f (28) | draw-d-f | M | `simt-icons/src/drawings/d-f.js` | IC13 | Complete | 215ca55bf2ac4ed97aabafeda2dfeb4bd5613ea4 |
| IC16 | Redraw the icons l-m (35) | draw-l-m | M | `simt-icons/src/drawings/l-m.js` | IC13 | Complete | d1ada4d9ed3e996aa9b7fdfb0b81264781f3189f |
| IC17 | Redraw the icons n-p (32) | draw-n-p | M | `simt-icons/src/drawings/n-p.js` | IC13 | Complete | 6d2a535487580b1491c86e54d942c9a40e25dccd |

### IC01 — The `simt-icons` package: names, geometry, states, SVG and contact sheet

`names.json` maps each of the 283 names to what the apps call that icon today. `src/geometry.js` holds the drawing helpers, `src/path.js` cuts and turns path data, `src/drawings/*.js` hold the drawings by first letter, `src/index.js` resolves each drawing into its states, and `src/svg.js` writes one as an SVG. The approved sample drawings move in under their new names.

**Accept.**

- `icons` is sorted by name; each entry has `name`, `label`, `aliases`, `mirror`, and `rest`, `selected`, `status` and `statusSelected` as `{ paths, fills }` of plain path data, with no dash, mask or transform.
- An orbit opens by 3.6 units at the point nearest the dot or at its named point; selected is the closed contour with an 18% tint; a status state is clear of the dot by its published distance.
- A drawing whose name is not in `names.json`, an alias two names claim, and a drawing in the wrong file are load errors.
- Tests hold path cutting on lines, curves and arcs, and every drawing to the bounds in the drawing rules.

**Files.** `simt-icons/`

**Verify.** `npm --prefix simt-icons run check`

### IC02 — C25 names SIMT Icons as the icon family

**Accept.** C25 names the set, its grid, its two line weights, the opening, the selected state, what the dot may mean and that a surface never mixes two families; it is declared normative, the release notes say so, and the note and comment that called it unchanged are corrected. The images and diagrams clauses keep their words.

**Files.** `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/scripts/site-features.test.js`, `design-site/scripts/spec-pages.test.js`

**Verify.** `npm --prefix design-spec run check`, `npm --prefix design-site run build`, then `npm --prefix design-site run check`

### IC03 — Draw the icons a-b (33)

`accessibility`, `activity`, `airplane`, `alert`, `antenna`, `archive`, `area`, `arrow-down`, `arrow-left`, `arrow-right`, `arrow-up`, `arrow-up-right`, `attach`, `automatic`, `baby`, `badge-check`, `ban`, `bed`, `bell`, `bell-off`, `bell-ring`, `bicycle`, `bluetooth`, `bluetooth-off`, `bluetooth-search`, `board`, `boat`, `bolt`, `book`, `bookmark`, `briefcase`, `building`, `bus`.

**Accept.** Every name above has a drawing in the file, the ones IC01 moved in included. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold. No drawing is traced from another icon family.

**Files.** `simt-icons/src/drawings/a-b.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range a-b` reports no missing name, and the sheet is looked at.

### IC04 — Draw the icons c (41)

`cairn`, `calendar`, `calendar-clock`, `calendar-edit`, `calendar-off`, `calibrate`, `camera`, `camera-add`, `car`, `card`, `carousel`, `chat`, `chat-off`, `chats`, `check`, `check-all`, `check-circle`, `chevron-down`, `chevron-left`, `chevron-right`, `chevron-up`, `church`, `circle`, `clock`, `close`, `cloud`, `cloud-check`, `cloud-download`, `cloud-off`, `cloud-sync`, `cloud-upload`, `cluster`, `coffee`, `coin`, `compass`, `compass-off`, `copy`, `create`, `crop`, `crosshair`, `crown`.

**Accept.** Every name above has a drawing in the approved style, and the approved samples in the file keep their geometry. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold, the measured limit of rule 11 included.

**Files.** `simt-icons/src/drawings/c.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range c` reports no missing name, and the sheet is looked at.

### IC05 — Draw the icons d-f (28)

`database`, `deselect`, `door`, `download`, `drafting`, `draw`, `drop`, `dumbbell`, `edit`, `enter`, `eraser`, `external`, `eye`, `eye-off`, `factory`, `fast-forward`, `file`, `file-check`, `file-down`, `filter`, `filter-off`, `finish`, `flag`, `flashlight`, `flashlight-off`, `focus`, `folder`, `food`.

**Accept.** Every name above has a drawing in the file, the ones IC01 moved in included. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold. No drawing is traced from another icon family.

**Files.** `simt-icons/src/drawings/d-f.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range d-f` reports no missing name, and the sheet is looked at.

### IC06 — Draw the icons g-k (28)

`galaxy`, `gamepad`, `gauge`, `gift`, `globe`, `globe-search`, `grid`, `hand`, `hand-heart`, `headland`, `headphones`, `heart`, `heart-pulse`, `height`, `help`, `hike`, `history`, `home`, `hourglass`, `image`, `image-add`, `image-off`, `images`, `inbox`, `info`, `iris`, `kaaba`, `key`.

**Accept.** Every name above has a drawing in the approved style, and the approved samples in the file keep their geometry. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold, the measured limit of rule 11 included.

**Files.** `simt-icons/src/drawings/g-k.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range g-k` reports no missing name, and the sheet is looked at.

### IC07 — Draw the icons l-m (35)

`landmark`, `languages`, `layers`, `lightbulb`, `lighthouse`, `link`, `link-add`, `link-off`, `list`, `list-check`, `loader`, `locate`, `locate-off`, `locate-search`, `lock`, `lock-open`, `login`, `logout`, `mail`, `map`, `map-place`, `measure`, `megaphone`, `menu`, `merge`, `mic`, `minus`, `monitor`, `monitor-up`, `moon`, `more`, `mosque`, `mountain`, `move`, `music`.

**Accept.** Every name above has a drawing in the file, the ones IC01 moved in included. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold. No drawing is traced from another icon family.

**Files.** `simt-icons/src/drawings/l-m.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range l-m` reports no missing name, and the sheet is looked at.

### IC08 — Draw the icons n-p (32)

`navigation`, `navigation-off`, `network`, `nfc`, `note`, `orbit`, `origin`, `palette`, `parking`, `paste`, `pause`, `paw`, `people`, `phone`, `phone-landscape`, `phone-ring`, `pin`, `pizza`, `place`, `place-add`, `place-edit`, `place-off`, `place-question`, `place-share`, `place-snap`, `place-wrong`, `planet`, `play`, `play-circle`, `plus`, `power`, `progress`.

**Accept.** Every name above has a drawing in the file, the ones IC01 moved in included. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold. No drawing is traced from another icon family.

**Files.** `simt-icons/src/drawings/n-p.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range n-p` reports no missing name, and the sheet is looked at.

### IC09 — Draw the icons q-s (47)

`qr-code`, `qr-scan`, `radar`, `redo`, `refresh`, `replay`, `rewind`, `rotate`, `route`, `ruler`, `run`, `satellite`, `save`, `scale`, `scan`, `scan-text`, `school`, `scroll`, `search`, `search-off`, `send`, `settings`, `shapes`, `share`, `shield`, `shield-alert`, `shield-check`, `shield-moon`, `shield-off`, `shuffle`, `signal`, `skip-back`, `skip-forward`, `smile-add`, `snowflake`, `sparkle`, `stairs`, `star`, `stone`, `stop`, `storm`, `sun`, `sunset`, `swap`, `swipe`, `swipe-up`, `sync-off`.

**Accept.** Every name above has a drawing in the approved style, and the approved samples in the file keep their geometry. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold, the measured limit of rule 11 included.

**Files.** `simt-icons/src/drawings/q-s.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range q-s` reports no missing name, and the sheet is looked at.

### IC10 — Draw the icons t-z (39)

`tag`, `tag-off`, `tap`, `target`, `temple`, `terminal`, `text`, `text-rotate`, `thumbs-up`, `ticket`, `timer`, `trash`, `trash-all`, `trash-forever`, `trash-restore`, `treasure`, `tree`, `trophy`, `tune`, `undo`, `update`, `upload`, `user`, `user-add`, `user-block`, `user-check`, `user-circle`, `user-remove`, `volume`, `volume-off`, `walk`, `wall`, `warning`, `watch`, `waves`, `wifi`, `wrench`, `zoom-in`, `zoom-out`.

**Accept.** Every name above has a drawing in the approved style, and the approved samples in the file keep their geometry. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold, the measured limit of rule 11 included.

**Files.** `simt-icons/src/drawings/t-z.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range t-z` reports no missing name, and the sheet is looked at.

### IC11 — The Icons page and its tab before Lab

**Accept.**

- `/icons` is published by the latest edition only, linked from its navigation between Font and Lab, in the sitemap and the catalog.
- The page shows one alphabetical list of every icon the package exports, with no grouping, and reads without script.
- With script: search by name or by what an app calls the icon today, the three states, a size control, and a panel for one icon that copies its SVG or path data and downloads it.
- `/icons/icons.json` and `/icons/simt-icons.zip` are published.
- Works by keyboard, at 375 px, in Daylight, right to left and in the reduced motion tier, inside the site's budgets.

**Files.** `design-site/`

**Verify.** `npm --prefix design-site run build`, then `npm --prefix design-site run check`

### IC12 — Hold the set complete and document it

**Accept.** A test fails when a name in `names.json` has no drawing or C25 and the package disagree on a line weight. The READMEs say what the package is and how a product takes an icon; the changelog names the set, the page and C25.

**Files.** `simt-icons/tests/complete.test.js`, `simt-icons/src/drawings/l-m.js` (`map-place` takes the pin body IC17 settled), `simt-icons/src/drawings/q-s.js` (`sun`, too close to `locate` once the set was seen whole), `simt-icons/README.md`, `README.md`, `CHANGELOG.md`

**Verify.** `npm --prefix simt-icons run check`, `npm --prefix design-site run build`, then `npm --prefix design-site run check`

### IC13 — The approved style: a line that turns inward, starlight points, 27 samples and C25

A drawing may give its main line open, with the stroke that closes it. The 27 approved samples replace the drawings of the same names.

**Accept.**

- A drawing takes `line`, the open main line, and `closing`, the stroke that closes it. At rest the icon shows `line`; selected it shows `line` and `closing`, and tints `fill`. A `closing` without a `line`, a `line` beside an `orbit`, and a `closing` whose ends are not on the drawing are load errors.
- `starlight`, `ripple`, `barbs` and `tick` are drawing helpers, and `SLASH` is the one stroke of every `-off` icon; each helper has a test.
- The 27 samples draw as approved, in every state.
- C25 describes the approved style and keeps its images and diagrams clauses. The release note and the README say the same.

**Files.** `simt-icons/`, `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`

**Verify.** `npm --prefix simt-icons run check`, `npm --prefix design-spec run check`

### IC14 — Redraw the icons a-b (33)

`accessibility`, `activity`, `airplane`, `alert`, `antenna`, `archive`, `area`, `arrow-down`, `arrow-left`, `arrow-right`, `arrow-up`, `arrow-up-right`, `attach`, `automatic`, `baby`, `badge-check`, `ban`, `bed`, `bell`, `bell-off`, `bell-ring`, `bicycle`, `bluetooth`, `bluetooth-off`, `bluetooth-search`, `board`, `boat`, `bolt`, `book`, `bookmark`, `briefcase`, `building`, `bus`.

**Accept.** Every name above has a drawing in the approved style, and the approved samples in the file keep their geometry. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold, the measured limit of rule 11 included.

**Files.** `simt-icons/src/drawings/a-b.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range a-b` reports no missing name, and the sheet is looked at.

### IC15 — Redraw the icons d-f (28)

`database`, `deselect`, `door`, `download`, `drafting`, `draw`, `drop`, `dumbbell`, `edit`, `enter`, `eraser`, `external`, `eye`, `eye-off`, `factory`, `fast-forward`, `file`, `file-check`, `file-down`, `filter`, `filter-off`, `finish`, `flag`, `flashlight`, `flashlight-off`, `focus`, `folder`, `food`.

**Accept.** Every name above has a drawing in the approved style, and the approved samples in the file keep their geometry. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold, the measured limit of rule 11 included.

**Files.** `simt-icons/src/drawings/d-f.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range d-f` reports no missing name, and the sheet is looked at.

### IC16 — Redraw the icons l-m (35)

`landmark`, `languages`, `layers`, `lightbulb`, `lighthouse`, `link`, `link-add`, `link-off`, `list`, `list-check`, `loader`, `locate`, `locate-off`, `locate-search`, `lock`, `lock-open`, `login`, `logout`, `mail`, `map`, `map-place`, `measure`, `megaphone`, `menu`, `merge`, `mic`, `minus`, `monitor`, `monitor-up`, `moon`, `more`, `mosque`, `mountain`, `move`, `music`.

**Accept.** Every name above has a drawing in the approved style, and the approved samples in the file keep their geometry. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold, the measured limit of rule 11 included.

**Files.** `simt-icons/src/drawings/l-m.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range l-m` reports no missing name, and the sheet is looked at.

### IC17 — Redraw the icons n-p (32)

`navigation`, `navigation-off`, `network`, `nfc`, `note`, `orbit`, `origin`, `palette`, `parking`, `paste`, `pause`, `paw`, `people`, `phone`, `phone-landscape`, `phone-ring`, `pin`, `pizza`, `place`, `place-add`, `place-edit`, `place-off`, `place-question`, `place-share`, `place-snap`, `place-wrong`, `planet`, `play`, `play-circle`, `plus`, `power`, `progress`.

**Accept.** Every name above has a drawing in the approved style, and the approved samples in the file keep their geometry. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold, the measured limit of rule 11 included.

**Files.** `simt-icons/src/drawings/n-p.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range n-p` reports no missing name, and the sheet is looked at.

## 5. Measured result

All 283 icons, at rest and selected, on the final drawings (2026-12-28):

- **Against Lucide 1.48.0**, 33 icons reach 0.85: bare signs (`circle`, `menu`, `minus`, `more`, `pause`, `plus`, `stop`), signs with one accepted form (`ban`, `bluetooth`, `bluetooth-off`, `power`), rings that hold a sign (`alert`, `create`, `help`, `info`, `play-circle`, `radar`), ten approved samples (`bell`, `bookmark`, `check-circle`, `clock`, `compass`, `eye`, `file`, `folder`, `heart`, `shield`), the shields built on that sample (`shield-alert`, `shield-check`, `shield-off`), and `note`, `phone` and `phone-landscape`, whose nearest match is a different thing (a cylinder, a rectangle). The first drawings had 107 that came out nearly the same.
- **Against the outlined Material icons in Compose 1.7.8**, 30 icons reach 0.85, 5 of them also in the list above. Material fills thick bars, so a thin line inside one scores high. The nearest pairs were compared side by side: arrows, chevrons and transport signs share the universal form with different heads and sides; `bicycle`, `carousel`, `height`, `monitor`, `navigation`, `place`, `star` and `sun` show the same subject drawn another way; others pair with something unrelated, such as `settings` with the copyright sign.
- **Not compared:** any other family.
