# Plan 0007 — SIMT icon set

Status: **in progress**. Opened 2026-12-28 at the owner's direction: replace the icons of Simt Space, Simt Social and Simt Work with one light set, shown on the design site in an **Icons** tab before **Lab**.

## 1. Scope

- **Goal.** One family of 283 light icons, drawn for SIMT, that covers every icon name the three apps and `app-ui` use on 2026-12-28, published on the design site as one alphabetical list.
- **Surface.** A new `simt-icons/` package, the Icons page of `design-site/`, and rule C25 of SIMT Design 2.5.0.
- **Out of scope.** Replacing the icons inside `simt-space`, `simt-social`, `simt-work` and `app-ui`. Each is its own change in its own repository or module, made against the published set. Launcher, notification and brand marks are not UI icons.

## 2. Decision basis

### Owner decisions

- **Open orbit, with a status dot (2026-12-28).** One light line that never quite closes. Selecting an icon closes its orbit and tints it. A dot appears only for unread, live or online.
- **One list.** The set is not classified by app or by topic. It is one alphabetical list and each app takes what it needs. The source files split it by first letter, for parallel work only.

### Constraints

- **C25** names Lucide or the native library as the icon family, so it is revised with the set (IC02). 2.5.0 has taken normative changes in place since it opened (`e9751f7`, `32515d4`), and C25 follows them.
- **Paths only.** Compose, the extension's `strokeIcon()` and React all draw plain path data, and none shares a mask or a dash with the others. So the opening and the room around the dot are cut into the geometry, and every state is a list of paths.
- **Budgets.** The core sheet has 660 bytes left, so the page has its own sheet. The list is drawn into the HTML at rest, and the other states load from `icons.json` when a reader asks for them.
- **ADR-002, ADR-003, ADR-006.** The zip writer of the font CDN gains a second use and is extracted; each slice names its own checks.

### Drawing rules

1. A 24 unit grid. The drawing, its line included, stays inside 1.5 to 22.5, and a circle that is the whole icon is r 9 on the centre.
2. A 1.25 unit line, 1.65 below 20 px, with round caps and joins. No filled shape at rest, except a dot of r 1 or less where a line cannot say it.
3. A closed main outline is the icon's **orbit**: one per icon. It opens by 3.6 units at the point nearest the status dot, or at a named point when that would cut the part that carries the meaning. An icon with no closed main outline has no orbit and no opening.
4. Strokes that do not touch stay 2 units apart, so the icon holds at 16 px. Five strokes are usually enough.
5. Corners are soft: r 2.5 to 3 on a box, about 0.7 on a point.
6. An `-off` icon is its base icon, simplified if needed, with one diagonal from upper left to lower right and the base cut clear of it.
7. A family (`place-*`, `cloud-*`, `user-*`, `calendar-*`) shares one base and puts its mark in one place.

## 3. Waves

| Wave | Slices |
| --- | --- |
| **0: foundation** | IC01, IC02 |
| **1: drawings and page** | IC03, IC04, IC05, IC06, IC07, IC08, IC09, IC10, IC11 |
| **2: complete** | IC12 |

Wave 1 waits for IC01 because every drawing is written in its helpers and the page reads its index. IC12 is last because it asserts that the set is complete, which is true only once every drawing has landed.

## 4. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IC01 | The `simt-icons` package: names, geometry, states, SVG and contact sheet | package | L | `simt-icons/` | — | Complete | 16c3e25fdeb1138b0c0f6fe520a0ccea1920f21c |
| IC02 | C25 names SIMT Icons as the icon family | spec | S | `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/scripts/site-features.test.js`, `design-site/scripts/spec-pages.test.js` | — | Complete | dbbbacabd27e66e2a8a87aca4bba37b8cd39f911 |
| IC03 | Draw the icons a-b (33) | draw-a-b | M | `simt-icons/src/drawings/a-b.js` | IC01 | Complete | 6b5aa74ecf584cec54b6bb2934eeda2dc6050850 |
| IC04 | Draw the icons c (41) | draw-c | M | `simt-icons/src/drawings/c.js` | IC01 | In progress | — |
| IC05 | Draw the icons d-f (28) | draw-d-f | M | `simt-icons/src/drawings/d-f.js` | IC01 | Complete | 7c2f064dd299c9d4847fbe0e57aa47cb1238c25c |
| IC06 | Draw the icons g-k (28) | draw-g-k | M | `simt-icons/src/drawings/g-k.js` | IC01 | In progress | — |
| IC07 | Draw the icons l-m (35) | draw-l-m | M | `simt-icons/src/drawings/l-m.js` | IC01 | Complete | fdce613eff33923ed2e2e9c1e6ef3e74d083ee9d |
| IC08 | Draw the icons n-p (32) | draw-n-p | M | `simt-icons/src/drawings/n-p.js` | IC01 | Complete | e5ed28a443a8b04bc2984c1800d1d512513c8a89 |
| IC09 | Draw the icons q-s (47) | draw-q-s | M | `simt-icons/src/drawings/q-s.js` | IC01 | In progress | — |
| IC10 | Draw the icons t-z (39) | draw-t-z | M | `simt-icons/src/drawings/t-z.js` | IC01 | In progress | — |
| IC11 | The Icons page and its tab before Lab | page | L | `design-site/` | IC01 | In progress | — |
| IC12 | Hold the set complete and document it | package | S | `simt-icons/tests/complete.test.js`, `simt-icons/README.md`, `README.md`, `CHANGELOG.md` | IC03, IC04, IC05, IC06, IC07, IC08, IC09, IC10, IC02, IC11 | Queued | — |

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

**Accept.** Every name above has a drawing in the file, the ones IC01 moved in included. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold. No drawing is traced from another icon family.

**Files.** `simt-icons/src/drawings/c.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range c` reports no missing name, and the sheet is looked at.

### IC05 — Draw the icons d-f (28)

`database`, `deselect`, `door`, `download`, `drafting`, `draw`, `drop`, `dumbbell`, `edit`, `enter`, `eraser`, `external`, `eye`, `eye-off`, `factory`, `fast-forward`, `file`, `file-check`, `file-down`, `filter`, `filter-off`, `finish`, `flag`, `flashlight`, `flashlight-off`, `focus`, `folder`, `food`.

**Accept.** Every name above has a drawing in the file, the ones IC01 moved in included. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold. No drawing is traced from another icon family.

**Files.** `simt-icons/src/drawings/d-f.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range d-f` reports no missing name, and the sheet is looked at.

### IC06 — Draw the icons g-k (28)

`galaxy`, `gamepad`, `gauge`, `gift`, `globe`, `globe-search`, `grid`, `hand`, `hand-heart`, `headland`, `headphones`, `heart`, `heart-pulse`, `height`, `help`, `hike`, `history`, `home`, `hourglass`, `image`, `image-add`, `image-off`, `images`, `inbox`, `info`, `iris`, `kaaba`, `key`.

**Accept.** Every name above has a drawing in the file, the ones IC01 moved in included. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold. No drawing is traced from another icon family.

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

**Accept.** Every name above has a drawing in the file, the ones IC01 moved in included. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold. No drawing is traced from another icon family.

**Files.** `simt-icons/src/drawings/q-s.js`

**Verify.** `npm --prefix simt-icons run check`, then `npm --prefix simt-icons run sheet -- --range q-s` reports no missing name, and the sheet is looked at.

### IC10 — Draw the icons t-z (39)

`tag`, `tag-off`, `tap`, `target`, `temple`, `terminal`, `text`, `text-rotate`, `thumbs-up`, `ticket`, `timer`, `trash`, `trash-all`, `trash-forever`, `trash-restore`, `treasure`, `tree`, `trophy`, `tune`, `undo`, `update`, `upload`, `user`, `user-add`, `user-block`, `user-check`, `user-circle`, `user-remove`, `volume`, `volume-off`, `walk`, `wall`, `warning`, `watch`, `waves`, `wifi`, `wrench`, `zoom-in`, `zoom-out`.

**Accept.** Every name above has a drawing in the file, the ones IC01 moved in included. Each reads as its name at 16 px and at 24 px, in the resting, selected and status states, on the contact sheet. The drawing rules of section 2 hold. No drawing is traced from another icon family.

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

**Files.** `simt-icons/tests/complete.test.js`, `simt-icons/README.md`, `README.md`, `CHANGELOG.md`

**Verify.** `npm --prefix simt-icons run check`, `npm --prefix design-site run build`, then `npm --prefix design-site run check`
