# Review 0002 — SIMT Design 2.5.0: rules, Daylight and the spec pages

Status: **complete**: every row is closed, from `a7a717e` to `98f4493`, and `dba2540` moved E02's styles into a file of their own.

Verdict: **APPROVE WITH RESIDUAL RISK** (ADR-008).
- **The specification is stronger.** 2.5.0 retires three rules that restated others and adds four that cover gaps no rule covered: words, charts, one hue per surface ramp, and Undo before confirm. It publishes 91 rules against 90, so it is not smaller by count; each retirement keeps its address as a tombstone and no ID was reissued.
- **Daylight is a profile of its own.** It is one hue at four lightnesses, every text and accent role clears 5.66:1 on every surface, and it runs a half-strength nebula.
- **The pages are instruments.** Every citation is a link with a peek, the adapters compare in one table, and the acceptance line reads as a check.
- **Not reviewed:** see §6.

Reviewed baseline: `main` at `8f74a70`. That is SIMT Design 2.5.0 as opened in `0bce936`: the 2.4.0 rules plus four edits, two new motifs and the delivery numbers. It was served from a fresh `npm --prefix design-site run build`. Fixes land on `main` after `8f74a70`, and each row names its commit.

## 1. Scope

- **Surface.** All 90 rules of 2.5.0 across the five parts, read in full. The Daylight profile's roles and its measured contrast pairs. The specification pages of `design-site/`: the part routes, the rule anatomy, the reference tables and the generated document.
- **Out of scope.** The frozen 2.4.0 and 2.3.0 editions, which stay byte for byte. Astronomy red and watch ambient, except where a common rule touches them. The overview and gallery routes, except where a profile change shows there.
- **Question the verdict answers.** Is 2.5.0 a smaller, clearer and stronger specification than 2.4.0? Is Daylight a first-class profile rather than an inverted Deep Space? Do the pages make the rules easy to read, follow and cite?
- **Priority.** P1 is a rule that contradicts or duplicates another, or a profile that breaks a rule the release publishes. P2 is a missing rule, a gap in the reading experience, or a wording defect.
- **Lane.** Every row is in lane `2.5.0`, because the rows land in order on shared files. The ID prefix carries the kind of change: R for rules, L for the Daylight light, E for the reading experience of the pages.
- **Tier** is effort: S under an hour, M a few hours, L a day or more.

## 2. Decision basis

- **C22 is the constraint on restructuring.** Rule IDs and section URLs are public contracts. A rule can move between sections, because its address is its ID on its part page. A rule can be retired only if its address keeps resolving and its ID is never issued again. 2.3.0 merged C28 into C09 and declared the ID "free"; 2.4.0 then reissued C28 with a different meaning. 2.5.0 makes that impossible: R01 publishes retirement and C22 forbids reuse.
- **A rewrite declares its kind (S04).**
  - A rule whose requirement moves is `normative`.
  - A rule whose words move and whose requirement does not is `editorial`.
  - A clause that moves to another rule is editorial for the rule that loses it only when the receiving rule already said the same thing.
- **Every number is measured.**
  - Contrast is WCAG 2 relative luminance on opaque sRGB, the published method of `contrast-pairs.json`.
  - Hue and chroma are oklch from `color.js`.
  - Byte counts are raw HTML of the generated page, which `htmlBytesPerRoute` bounds: 81,920 at the baseline, 98,304 from R02.
- **Budgets may move when the measured need is stated (the user's decision, 2026-12-11).** The rows still slim the markup first, and a route budget rises only by what the release measurably adds, with the reason written beside the number.
- **ADR-002.** The frozen editions are not refactored. A 2.5.0 module that must change a value every export reads is a full copy, with a header that names its differences from 2.4.0. Otherwise it stays a delta that re-exports 2.4.0.
- **ADR-003 and ADR-006.** Each row names its focused command. `npm --prefix design-spec run check` and `npm --prefix design-site run check` run at each commit, because they are the release gates.

## 3. Tracker

| ID | Slice | Priority | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E01 | The theme adapters become one comparison table, and swatches cost no element | P2 | 2.5.0 | S | `design-site/scripts/build.js`, `design-site/src/site/render.js`, `design-site/styles/site/spec.less`, `design-site/scripts/spec-pages.test.js`, `design-site/package.json` | — | Fixed | `a7a717e` |
| R01 | Retire C28, P12 and M16 into the rules that already hold them, with tombstones | P1 | 2.5.0 | M | `design-spec/versions/2.5.0/specification.js`, `design-spec/versions/2.5.0/components.js`, `design-spec/tests/release.test.js`, `design-site/src/site/rule-changes.js`, `design-site/src/site/render.js`, `design-site/src/site/search-index.js`, `design-site/src/site/schemas.js`, `design-site/scripts/build.js`, `design-site/scripts/verify.js`, `design-site/client/spec-tools.js`, `design-site/styles/site/spec.less`, `design-site/styles/site/tools.less`, `design-site/styles/site/palette.less`, `design-site/scripts/site-features.test.js`, `design-site/scripts/spec-pages.test.js` | E01 | Fixed | `e92200a` |
| R02 | Words and pictures: a voice rule (C33) and a chart rule (C35) in a new section | P2 | 2.5.0 | M | `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/src/site/product.js`, `design-site/scripts/verify.js`, `design-site/scripts/design-schema.test.js`, `design-site/scripts/site-features.test.js`, `design-site/scripts/spec-pages.test.js` | R01 | Fixed | `df60a15` |
| R03 | Undo before confirm (A16), and two rules said once | P2 | 2.5.0 | S | `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/scripts/site-features.test.js` | R02 | Fixed | `1ec6a92` |
| L01 | Daylight rises toward white: one hue per surface ramp (C34) and the new roles | P1 | 2.5.0 | M | `design-spec/versions/2.5.0/tokens.js`, `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/styles/tokens.less`, `design-site/scripts/spec-pages.test.js` | R03 | Fixed | `5473920` |
| L02 | Daylight runs the nebula | P2 | 2.5.0 | S | `design-spec/versions/2.5.0/tokens.js`, `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/styles/tokens.less`, `design-site/scripts/site-features.test.js` | L01 | Fixed | `6e58efe` |
| E02 | Rule references become links, and code reads as code | P2 | 2.5.0 | M | `design-site/src/site/render.js`, `design-site/scripts/build.js`, `design-site/client/rule-peek.js`, `design-site/client/spec-tools.js`, `design-site/styles/site/spec.less`, `design-site/scripts/spec-pages.test.js` | L02 | Fixed | `97aae80` |
| E03 | The rule, the acceptance check and the section heading, redrawn | P2 | 2.5.0 | M | `design-site/src/site/render.js`, `design-site/styles/site/spec.less`, `design-site/styles/site/tools.less`, `design-site/styles/site/chrome.less`, `design-site/styles/site/modes.less`, `design-site/scripts/spec-pages.test.js` | E02, L01 | Fixed | `98f4493` |

### E01 — The theme adapters become one comparison table, and swatches cost no element

**Observed.** "Explicit theme adapters" prints three tables, one per profile, each listing the same twenty roles. The tables take 4,969 bytes of `/v/2.5.0/common`. A reader cannot compare Daylight's `accentText` with astronomy red's without scrolling between tables. Every colour cell carries an empty `<i>` whose only job is to hold a swatch, 64 of them on the page. The route has 1,323 bytes left of `htmlBytesPerRoute`, and R01–R03 add rules to it.

**Change.**
- One table: a role per row and a profile per column, Deep Space first. Every profile column is read from the published profile table, so the comparison includes the signature.
- A swatch is drawn by the cell itself, from the `--swatch` the cell carries. Cells without one draw nothing.

**Accept.** One adapter table with a column per profile and a row per role. A role a profile does not publish reads "—". Every colour cell shows a 16 px swatch, in every profile and in forced colours. `/v/2.5.0/common` gets smaller.

**Files.** `design-site/scripts/build.js`, `design-site/src/site/render.js`, `design-site/styles/site/spec.less`, `design-site/scripts/spec-pages.test.js`, `design-site/package.json`

**Verify.** `npm --prefix design-site run check`, which now also runs `scripts/spec-pages.test.js`, the review's own test file (`site-features.test.js` is past 400 lines). In the browser, count the swatches on `/common` and read their computed size.

### R01 — Retire C28, P12 and M16 into the rules that already hold them, with tombstones

**Observed.** Three rules restate others:

- **C28, Shared-element continuity**, specifies one motif, `apertureMorph`, as a rule. `motion.json` publishes that motif's properties, duration, curve and three tiers, and C31 binds every motif to exactly those. C28's two general clauses apply to every motif, not only this one: never block input, and going back mid-transition never traps focus.
- **P12, Interactive specimen contract**, restates P05 for specimens. Both require inline SVG, native controls, a complete figure without JavaScript and labelled illustrative data.
- **M16, GPU-cached drawing & shader discipline**, is the third statement on mobile of "cache static drawing; allocate nothing per frame", after M12's acceptance and M13's requirement.

C22 says IDs are stable but not what happens when a rule is retired. The C28 history shows the cost of that silence.

**Change.**
- **C31 (normative)** takes C28's two clauses as obligations of every motif.
- **P05 (normative)** becomes "Atlas and live figures" and holds P12's requirements.
- **M13 (normative)** becomes "Lifecycle, memory & drawing" and holds M16's.
- **C22 (normative)** adds: a retired rule keeps its address as a tombstone that names the rule now holding its requirement, and its ID is never issued again.
- **The release record** gains `retired`: each ID with the rule it went into and why.
- **The site**:
  - renders a tombstone at the old anchor, after the rule that absorbed it;
  - badges the absorbing rule;
  - lets the palette find a retired ID.
- **The component registry** points the components that cited a retired rule at its successor.
- **The change detector** refuses a release that drops a rule it does not retire.

**Accept.** `/common#c28`, `/web-page#p12` and `/mobile-app#m16` resolve to a tombstone that links its successor. No component cites a retired rule. Removing a rule from 2.5.0 without a `retired` entry fails the build. Nothing a retired rule required is lost: each clause is found in its successor.

**Files.** `design-spec/versions/2.5.0/specification.js`, `design-spec/versions/2.5.0/components.js`, `design-spec/tests/release.test.js`, `design-site/src/site/rule-changes.js`, `design-site/src/site/render.js`, `design-site/src/site/search-index.js`, `design-site/src/site/schemas.js`, `design-site/scripts/build.js`, `design-site/scripts/verify.js`, `design-site/client/spec-tools.js`, `design-site/styles/site/spec.less`, `design-site/styles/site/tools.less`, `design-site/styles/site/palette.less`, `design-site/scripts/site-features.test.js`, `design-site/scripts/spec-pages.test.js`

**Verify.** `npm --prefix design-spec run check` (`release.test.js`) and `npm --prefix design-site run check` (the tombstone and detector tests). In the browser, open each tombstone address and search the palette for C28.

**Built.**
- **The release record.** `release.retired` is cumulative and carries each rule's title, successor, release and reason. The 2.5.0 module refuses a retirement into another part, into a retired rule, or into a rule not revised as normative.
- **What the release rewrites around them.** The component registry and the generated component index map each retired ID to its successor. The one FAQ answer that cited C28 cites C31.
- **The site.**
  - The tombstone follows its successor in the page, the Markdown and the palette index.
  - Each part's summary counts it ("2 revised, 1 reworded, 1 retired since 2.4.0").
  - The rule filter shows it for its own ID, its words or the changed view, and otherwise steps it aside without counting it as a rule.
  - `verify.js` indexes retired IDs separately from the rule count.
- **The change detector** refuses a release that drops a rule it does not retire, and a retirement of a rule that never left.

### R02 — Words and pictures: a voice rule (C33) and a chart rule (C35) in a new section

**Observed.** The site's signature is "Clarity at the center. Atmosphere at the edge", but no rule says which words belong at the center. C01 asks for "literal operational copy" in one clause, and C16 shapes error copy. Nothing governs a control's label, a unit, a permission prompt, or where the celestial voice stops. Charts have no rule either, although C04 gives categories the spectrum and the overview ships a live chart. C25 (icons, imagery and diagrams) sits under geometry, beside corner radii.

**Change.**
- A new common section, **Words & pictures**, placed after typography, holding C33, C25 and C35. C25 moves without a word changed.
- **C33, Plain words at the center.** A control is a verb naming its result. A value carries its unit, and a time its zone when it can differ. No metaphor appears in an error, a permission prompt or a destructive confirmation.
- **C35, Charts read without colour.** Position and length come before hue, and series are labelled directly. Categories take the spectrum with labels; ordered values take one hue stepped in lightness. Every chart has a table equivalent.

**Accept.**
- Both rules publish in `rules.json` with their own anchors.
- C25 keeps its ID, URL and text, and only its section changes.
- The new section appears in the part's spine, its summary and the palette.

**Files.** `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/src/site/product.js`, `design-site/scripts/verify.js`, `design-site/scripts/design-schema.test.js`, `design-site/scripts/site-features.test.js`, `design-site/scripts/spec-pages.test.js`

**Verify.** `npm --prefix design-spec run check` and `npm --prefix design-site run check`.

**Built.**
- **Placement is declared.** A `placement` table lists the rule IDs of every section this release adds to, moves or reorders, and an `addedSections` list says where each new section goes. The module refuses a layout that loses, invents or repeats a rule, and it refuses a new ID that 2.4.0 published or this release retired.
- **One count became a guarantee.** `verify.js` pinned the union at 36 sections. It now requires the union to hold every section of every part, and a release to keep every section URL its predecessor published (C22). The schema test's exact pins move to 37 for the union and one more for each part scope, because each carries the common foundations.
- **The route budget rose.** The section pushed `/common` to 83,864 bytes, 24.4 KB gzip, past the 81,920 route budget even after E01. At the owner's direction `htmlBytesPerRoute` rises to 98,304 (96 KiB), with the reason written beside the number in `product.js`.

### R03 — Undo before confirm (A16), and two rules said once

**Observed.**
- C12 and A09 say how to confirm what cannot be undone, but nothing prefers Undo for what can. A dialog in front of a reversible action teaches people to click through dialogs.
- P10 restates C27's one ambient hero motion in its own words.
- C32 joins two unrelated obligations, paint isolation and prefetch, in a single run-on sentence.

**Change.**
- **A16 [should], Undo before confirm.** A reversible action completes at once and offers Undo for at least six seconds.
- **P10 (editorial)** cites C27 instead of restating it.
- **C32 (editorial)** is rewritten as three short obligations with the same content.

**Accept.** A16 publishes in the participation section, beside Saved and the inbox, where most reversible actions live. P10 and C32 carry `editorial` in `release.revisions`, and the site badges them Reworded.

**Files.** `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-spec run check` and `npm --prefix design-site run check`.

**Built.** P10 also resolves a small contradiction: it said "at most one optional" ambient motion where C27 said the hero "runs one". It now says C27's motion is optional and states where it may run. A release test holds both rewrites to editorial: every figure (50ms, 200ms, 120Hz), API and cited rule in the 2.4.0 text is still in the 2.5.0 text.

### L01 — Daylight rises toward white: one hue per surface ramp (C34) and the new roles

**Observed.** Measured on 2.5.0's Daylight:

| Role | Value | oklch L | Chroma | Hue |
| --- | --- | --- | --- | --- |
| background | `#FFF6EC` | 97.7 | 0.016 | 70° |
| surface | `#FFF9F2` | 98.5 | 0.011 | 72° |
| raised | `#F6E7DC` | 93.7 | 0.022 | 59° |
| highest | `#F3E0F7` | 92.9 | 0.037 | **320°** |

- **The header changes hue.** It is painted in `highest`, so it is lilac over a peach page. Deep Space's four surfaces sit within 6° of one hue.
- **Accent text barely clears AA.** On `highest`, every accent label is between 4.55:1 and 4.61:1.
- **The action label is near the floor.** It measures 4.64:1.
- **No rule constrains any of this.**

**Change.**
- **C34 [must], One hue per surface ramp.** A profile's four surfaces are one ramp in one hue. The tinted ones (oklch chroma 0.005 or more) span at most 20° of hue, a neutral surface joins any ramp, and raised sits at least 3 points of oklch lightness from surface, so elevation reads without a hue change.
- **New Daylight roles.** A near-white warm page, white reading surfaces and header, and a raised tint in the page's own hue. Every text and accent role is darkened to clear at least 5.6:1 on every surface. The action fill moves to `#E0560A`, whose dark label measures 5.10:1 and whose fill still clears 3:1 on every surface.
- **Release note.** The notes carry the migration from each old value to its new one (C24).

**Accept.**
- Every profile passes C34, checked in `release.test.js`.
- Every Daylight text and accent role clears 4.5:1 on all four surfaces in `contrast-pairs.json`, and the lowest accent pair rises from 4.55 to at least 5.6.
- The Daylight action shadow follows the new fill.
- The page, the header and the tables read as one light.

**Files.** `design-spec/versions/2.5.0/tokens.js`, `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/styles/tokens.less`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-spec run check` and `npm --prefix design-site run check`. Screenshots of `/`, `/common` and `/web-page` in Daylight, before and after.

**Built.**

| Role | 2.4.0 | 2.5.0 | Weakest pair on a surface |
| --- | --- | --- | --- |
| background | `#FFF6EC` | `#FBF8F4` | — |
| surface | `#FFF9F2` | `#FFFFFF` | — |
| raised | `#F6E7DC` | `#F4EFE9` | — |
| highest | `#F3E0F7` | `#FFFFFF` | — |
| accentText | `#B04300` | `#A33E00` | 5.66:1 on raised |
| boundary | `#52443C` | `#6E625A` | 5.16:1 on raised |
| action | `#D84E00` | `#E0560A` | fill 3.34:1; label 5.10:1 |

- **One full copy.** Every token export reads the profile table, so `versions/2.5.0/tokens.js` is a full copy of 2.4.0's with a header that names its three differences: the Daylight roles, the Daylight action shadow and `metrics.delivery`. A release test holds it to that header: every function keeps its 2.4.0 source, and every data export is equal once those three are set aside.
- **The rule measured.** The C34 test runs over every published profile. Deep Space spans 6.3° of hue, the new Daylight 2.8°, and Astronomy and Watch Ambient 0°. 2.4.0's Daylight spans 111.5°, and the test asserts that it fails, so the rule is shown to catch what it was written for. The same test requires every text and accent role, faint included, to clear 4.5:1 on every surface of its profile. The weakest pair is Deep Space faint on highest at 4.56:1.
- **The migration note is generated.** The 2.5.0 module builds the C24 note from the two token editions, so it names every changed role with both values and cannot drift from either. The module refuses a release that changes any other profile or the Daylight role set.
- **The boundary moved too.** It was the same value as muted text, which made input outlines as heavy as body copy. It now sits between faint and line at 5.2:1 or more.
- **What a reader sees.** The header and acceptance panels are white, the page is near-white warm paper, and the lilac band is gone. `styles/tokens.less` changes only in its two Daylight blocks.

### L02 — Daylight runs the nebula

**Observed.** C27 lets Daylight keep only the horizon and the spectrum, so the hero's focal object and every specimen field sit on a flat page. The nebula's stops are brand anchors at 26% alpha or less (violet, rose, ember). On a light page they read as a dawn haze, not a bruise. C27's only constraint is that the nebula is never behind reading text, and that holds on a light page as on a dark one.

**Change.** C27 (normative): Daylight keeps the horizon, the spectrum and the nebula, at half its stop alpha. The gradient registry adds Daylight to the nebula's profiles.

**Accept.** In Daylight, `--gradient-nebula` resolves to the published gradient, not `none`. The hero and specimens show it, and nothing it lies under is reading text.

**Files.** `design-spec/versions/2.5.0/tokens.js`, `design-spec/versions/2.5.0/specification.js`, `design-spec/tests/release.test.js`, `design-site/styles/tokens.less`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-spec run check` and `npm --prefix design-site run check`. A Daylight screenshot of `/`.

**Built.**
- **Measured first.** At full strength, the nebula's violet core composited on the Daylight page takes accent text to 4.07:1 and faint to 4.31:1, under C05. The site's hero nebula lies behind the hero copy, so that would have failed on the overview. At half strength the weakest text or accent role on any stop measures 5.03:1.
- **Strength is a token, not a stylesheet override.** A gradient may carry `strength` per profile, the same way a shadow carries a per-profile override. `gradientCSS` scales each stop's alpha by it, and the token document publishes it beside `profiles`, so a native consumer reads the same half strength. The 2.5.0 token header names this as its fourth difference, and the token-copy test checks that every gradient other than the nebula, and every profile other than Daylight, paints exactly as 2.4.0 did.
- **The tables follow.** The gradient registry's Profiles column and the atmosphere table's Daylight row were generated from 2.4.0's gradients. Both are now revised from 2.5.0's: "deepSpace, daylight (half strength)" and "Flat background; one half-strength nebula behind the focal object".
- **What a reader sees.** The overview hero and the native specimens sit in a faint violet-to-rose haze. The orbit art, the compass and every label stay legible, and the browser reported no console errors.

### E02 — Rule references become links, and code reads as code

**Observed.** The rules cite each other 96 times on `/common` alone: "Sky drift (C11)", "(C21)", "C05". None of these is a link. A reader who meets "C27" inside C10 has to find C27 by hand, even when it is on the same page or in another part. Backticks print as literal characters: "moves only \`rotate\`".

**Change.**
- Every rule ID in a rule's prose links to its rule: an in-page anchor on the same part, or the part URL with its anchor otherwise.
- A backticked span renders as `<code>`.
- On a part page, pointing at or focusing an in-page reference shows the cited rule's title. A reader can then decide whether to follow the link without leaving their place.

**Accept.** Every rule reference in prose is a link that resolves (`verify.js` already checks every in-site link). No backtick remains in rendered rule prose. The peek works by keyboard and pointer, and Escape dismisses it. With JavaScript off, the links still work.

**Files.** `design-site/src/site/render.js`, `design-site/scripts/build.js`, `design-site/client/rule-peek.js`, `design-site/client/spec-tools.js`, `design-site/styles/site/spec.less`, `design-site/scripts/spec-pages.test.js`

**Verify.** `npm --prefix design-site run check`. In the browser: hover and focus a reference, then press Escape.

**Built.**
- **The count was wrong.** The 96 above counted every rule ID in the page's HTML: markers, navigation and tables. The rule prose itself cites rules 12 times on `/common` and 15 times across the four platform parts, and two tombstone reasons cite their successors. Every one of those is now a link.
- **One resolver, one release.** `build.js` maps each ID to the part that publishes it, and a retired ID to its successor's part. A citation on its own part is an anchor. Anywhere else it is the part URL under the same version base, so `/v/2.4.0/web-page` cites `/v/2.4.0/common#c21`. An ID no rule holds stays text. `prose()` in `render.js` escapes the text first, turns backticked spans into `<code>`, and never links an ID inside code. The "What changed" diff stays plain text, because an ID can be split across its fragments.
- **The peek.**
  - `client/rule-peek.js` is a 1.4 KB gzip module that `spec-tools.js` imports, so the route budget counts it.
  - It shows the cited rule's ID, level, title and first sentence in a `role="tooltip"` beside the link, and sets `aria-describedby` on the link while it is open.
  - Pointing waits 300 ms, focus shows it at once, the pointer can move onto it, and Escape or leaving dismisses it.
  - A touch tap follows the link instead. It copies text with `textContent`, never markup.
- **What it cost.** `/common` gained about 270 bytes of links. Tested in both themes by pointer, by keyboard and with Escape. With JavaScript off, a cross-part citation on `/web-app` still navigates to `/common#c15`.

### E03 — The rule, the acceptance check and the section heading, redrawn

**Observed.**
- The rule body sits on the page without a surface.
- The acceptance panel is a faint tint that almost vanishes in Daylight.
- A section heading is a small orange numeral beside a title.
- Nothing in a rule's anatomy says "this is how you check it" except the word "Acceptance".

**Change.**
- The acceptance panel becomes a check. It gets a check mark, a boundary line in the success role, and a surface one step above the page.
- The section heading takes a large numeral, a horizon hairline and its rule count.
- A rule at its anchor carries the focal rim that C10 allows the selected surface.
- In Daylight the header is the white `highest` surface, separated by line and shadow (C34).

**Accept.**
- Every acceptance panel is distinguishable from the page at 3:1 by its boundary, in every profile.
- The heading and the rule hold their geometry at 320 px and at 200% text.
- Forced colours keep the boundaries.
- No transition outside the published motifs is added (C31).

**Files.** `design-site/src/site/render.js`, `design-site/styles/site/spec.less`, `design-site/styles/site/tools.less`, `design-site/styles/site/chrome.less`, `design-site/styles/site/modes.less`, `design-site/scripts/spec-pages.test.js`

**Verify.** `npm --prefix design-site run check`. Screenshots of `/common` in Deep Space, Daylight and forced colours, at 1366 px and 390 px.

**Built.**
- **The acceptance check.**
  - A drawn check mark sits beside "Acceptance".
  - A 3 px success edge is the panel's boundary. It measures 7.75:1 or more on the page and the surface in every profile that has a success role, and the test measures it.
  - A hairline in the success hue mixed with line closes the other three sides, on the surface one step above the page.
- **The section heading.**
  - A tabular numeral at up to 3 rem sits in a 64 px column, the rule marker's, so every title lines up with the rule bodies below it.
  - The hairline above is the horizon light over the line role, so a profile without the horizon keeps a plain rule.
  - A count line says what the section asks: "5 rules: all must", or "3 rules: 2 must, 1 should".
- **The header.** It is the white `highest` surface in Daylight since L01, and every profile now holds it apart from the page with line and the profile's float shadow.
- **The rim.** A rule at its anchor already carried the focal rim (`tools.less`, plan 0002), so this row added nothing there.
- **320 px at 200% text.** The check found three overflows that predate this row, and all three are fixed.
  - The change summary's `nowrap` set the status strip's minimum width and pushed `/common` 244 px sideways.
  - The filter input's intrinsic twenty characters were 381 px wide.
  - C32's API names were longer than its column.
  - The page now holds at 320 px. Forced colours keep the hairline, the edge and the mark as `CanvasText`. No transition was added (C31).

## 4. Findings narrative

### 4.1 The rules

2.5.0 inherits 90 rules. Read end to end, most of them earn their place. They are specific, they state an acceptance check that can fail, and they keep the person's task ahead of the atmosphere.

The weaknesses have a pattern: the **appendix rules**. P12, P13, A14, A15, M15, M16, W13, W14 and C32 were added in 2.4.0 to cover newer platform capabilities. They read differently from the rules around them:

- They are long noun phrases strung together with "via" and "plus".
- They name APIs before obligations.
- Their acceptance lines are lists of metrics.

Three of them restate older rules (R01). C32 joins two unrelated duties in one sentence (R03).

What the specification lacks is just as telling. It publishes a palette, a light grammar, a type ramp and eleven motifs, but no rule for:

- the words on a control;
- how a chart encodes a number;
- how a profile's surfaces relate to each other.

The last is why Daylight could ship a lilac header without breaking anything. R02 and L01 add those three rules. R03 adds the one interaction pattern most products get wrong: a confirmation dialog in front of an action that could simply be undone.

### 4.2 Daylight

Daylight is not broken: every pair passes AA. It is tired. The page is a saturated peach, the raised step is darker and redder than the page, and the header is lilac. Each surface was chosen on its own, so the profile reads as three colours rather than one light. Deep Space works because its four surfaces are one violet at four lightnesses. L01 gives Daylight the same discipline, and C34 makes that discipline normative for every profile.

### 4.3 The pages

The pages are good documents and weak instruments:

- **Citations are dead ends.** The rule prose cites other rules 29 times across the parts, and none of the references is a link.
- **Comparison is impossible.** The adapter tables make comparing profiles harder than reading the token file.
- **The acceptance line looks like a footnote,** when it is the part of a rule that someone has to run.

E01 to E03 fix these three in order of reader value. E01 slimmed the markup first. The rules the R rows add still exceeded the route budget, so it rose at the owner's direction in R02.

## 5. Evidence

| Command | Result on the closing tree (`dba2540`) |
| --- | --- |
| `npm --prefix design-spec run check` | Integrity check passed against the pinned 2.3.0 snapshots. 65 tests, 65 pass, 0 skipped. |
| `npm --prefix design-site run check` | `build.js --check`, `build-assets.js --check`, then `verify.js --built`: 55 routes (3 versioned), 91 rules, 181 deterministic outputs verified, every route inside its HTML, CSS and JavaScript budgets. `node --test`: 64 tests, 64 pass, 0 skipped. |
| `simt plan lint --doc 0002-simt-design-2-5-0-rules-daylight-and-spec-ui` | 0 errors, 0 warnings at every row's commit. |
| `simt check` | No `FILE-LINES` failure in a file this review touched. `spec.less` went back under 400 lines in `dba2540`. |
| Browser, headless Chromium from `playwright-core`, served from `dist/` | Each row's **Verify** line. Tombstone anchors, filter and palette (R01). Daylight before and after on `/` and `/common` (L01). The nebula on the hero and a specimen (L02). The peek by pointer, focus, Escape and Tab, and a cross-part link with JavaScript off (E02). `/common` in Deep Space, Daylight and forced colours at 1366, 390 and 320 px at 200% text (E03). No console errors on any of them. |

The screenshots are working files in the session scratchpad, not committed.

## 6. Residual risk and what was left alone

**Not verified**

- No screen-reader run of the peek's tooltip and its `aria-describedby`, or of the tombstones.
- Safari and Firefox were not tested, so the peek's placement and the horizon hairline were seen in Chromium only.
- Astronomy red and watch ambient were measured by the C34 and contrast tests, not looked at.
- The overview and gallery routes were looked at only in Daylight, for L01 and L02.

**Known and accepted**

- **The nebula's strength is a new token field.** It sits in the gradient's `$extensions` beside `profiles`. Nothing in this repository reads that document natively, but a native consumer that ignores the field would paint Daylight's nebula at full strength, which fails C05 at the core. The migration note and C27 state the half strength.
- **The nebula pairs are tested, not published.** `contrast-pairs.json` does not yet carry the Daylight composites over the nebula's stops, which C05 asks to be published once. The release test measures them, with a floor of 5.03:1.
- **One shadow kept its 2.4.0 tint.** Daylight's float shadow is still tinted with the 2.4.0 text colour `#241A14` at 16%, close to the new `#1E1611`. Only the action shadow was re-tuned.
- **Peek and diff limits.** The peek covers citations on the same page; a cross-part citation navigates without one. The "What changed" diff shows IDs as plain text.
- **`design-site/scripts/build.js` is at 998 lines**, two under the 1,000 ceiling. It was 987 at the baseline. The next change to it must extract first; the part page renderer is the natural unit.
- **The token copy is long by design.** `design-spec/versions/2.5.0/tokens.js` is 917 lines, over the 400-line review trigger, because it is a full copy of 2.4.0's module (§2, ADR-002). The release test that holds it to its header is the review that trigger asks for.
- **A long commit title.** `dba2540`'s title is 75 characters, over the 72-column wrap. It was not amended, because history is not rewritten without the owner's word.

**Left alone**

- Pre-existing `simt check` findings: the `design-site/AGENTS.md` drift, the `FILE-LINES` failures in the frozen `design-spec/snapshots/2.3.0` files, and the 400-line warnings on files this review did not grow past the trigger.
- The frozen 2.4.0 and 2.3.0 editions, byte for byte. The versioned 2.4.0 routes still render with the current site chrome, as before this review.
- `.claude/` is untracked and was not committed.
