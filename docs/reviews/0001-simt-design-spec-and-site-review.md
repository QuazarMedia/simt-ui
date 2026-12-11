# Review 0001 — SIMT Design spec and site review

Status: **complete**: every row is closed. S02–S04 were fixed in SIMT Design 2.5.0 (`0bce936`).

Verdict: **APPROVE WITH RESIDUAL RISK** (ADR-008). The site now conforms to the rules it publishes, and every defect found is fixed or explicitly accepted (D21). Not reviewed: assistive-technology output, forced-colors rendering of the new highlight and badges, Safari and Firefox, hardware keyboard shortcuts, the palette's offline failure path, field performance, and the root cause of D21 (§6).

Reviewed baseline: `main` at `03317c6`, served from a fresh `npm --prefix design-site run build`. Fixes land on `main` from `557cfcb` onward. Each row names its commit.

## 1. Scope

- **Surface:** `design-spec/versions/2.4.0` (the authored SIMT Design 2.4.0 specification) and `design-site/` (the generator, Less styles, client runtime and generated `dist/`). Every route family was audited in the in-app Chromium: desktop and 375×812 mobile, the Deep Space, Daylight and Astronomy red profiles, the Full, Reduced and Static tiers, and keyboard-only use.
- **Out of scope:** `app-ui` Compose sources, `web-ui` runtime internals (read only where the site consumes them), `simt-font`, release automation, and Cloudflare deployment.
- **Question the verdict answers:** is the site a trustworthy, stable, conforming reference for the specification it publishes, and is that specification's description of itself accurate?
- **Priority:** P0 blocks adoption or trust, meaning the site breaks a rule it publishes or loses a reader's state. P1 blocks the release: wrong or confusing behaviour. P2 is cleanup or qualification: maintainability, budgets, specification wording.
- **Lanes:** `site` (behaviour and structure), `a11y`, `perf`, `spec` (generated specification surfaces), `spec-2.5.0` (normative wording that needs a release decision).
- **Tier** is effort: S under an hour, M a few hours, L a day or more.

## 2. Decision basis

- **ADR-002**, refactoring stays inside the change's blast radius. The style, client and generator splits were made only where this review needed to change code, and each split was proven byte-identical before any behaviour changed.
- **ADR-003 and ADR-006**, focused tests by default, with evidence for every claim. Each row names the command that proves it. The full `npm run check` runs at every commit, because the site's checks are its release gate.
- **ADR-008**, the three-value verdict vocabulary. The template's PASS/BLOCK placeholder is replaced by it.
- **The specification's own rules are the acceptance bar.** The site has to be the first conforming implementation of what it publishes: C06 (an explicit profile persists), C13 (Clear), C15 (native dialog), C17 (three tiers), C22 (stable addresses), C27 (light grammar), C31 (motifs), C32 (prefetch on intent), A14 (command palette), P09 (delivery budgets) and P13 (scroll-driven CSS).
- **Published normative text is not edited in a review.** Rewording a MUST in `design-spec/versions/2.4.0` changes a published edition, so S02–S04 were queued for the 2.5.0 release instead of being fixed in 2.4.0. That release opened on 2026-12-11 as a delta over 2.4.0, and all three are fixed there.

## 3. Tracker

| ID | Slice | Priority | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D01 | An explicit theme choice is discarded when it matches the system (C06) | P0 | site | S | `design-site/client/shared.js` | — | Fixed | `557cfcb` |
| D02 | The rule filter has no empty state, and reference sections stay visible | P1 | site | S | `design-site/client/spec-tools.js` | — | Fixed | `557cfcb` |
| D03 | Multi-word queries match only as a phrase, and C5 misses C05 | P1 | site | S | `design-site/client/find.js` | — | Fixed | `557cfcb` |
| D04 | Filter controls scroll away on long parts | P1 | site | S | `design-site/client/spec-tools.js`, `design-site/styles/site/tools.less` | D02 | Fixed | `557cfcb` |
| D05 | Filter state is not in the URL | P1 | site | S | `design-site/client/spec-tools.js` | — | Fixed | `557cfcb` |
| D06 | The filter field has no Clear button (C13) | P1 | a11y | S | `design-site/client/spec-tools.js` | — | Fixed | `557cfcb` |
| D07 | The toast's live region is hidden between messages | P1 | a11y | S | `design-site/client/shared.js`, `design-site/styles/site/tools.less` | — | Fixed | `557cfcb` |
| D08 | The mobile header takes 211 px and hides the current part | P1 | site | M | `design-site/client/site.js`, `design-site/styles/site/responsive.less` | — | Fixed | `557cfcb` |
| D09 | The JavaScript budget has 17 B of headroom | P2 | perf | L | `design-site/client/`, `design-site/src/site/product.js`, `design-site/scripts/verify.js` | — | Fixed | `557cfcb` |
| D10 | `site.less` is 3,491 lines, and its guard reads only that file | P2 | site | M | `design-site/styles/site.less`, `design-site/styles/site/`, `design-site/scripts/verify.js` | — | Fixed | `557cfcb` |
| D11 | `build.js` is 1,328 lines | P2 | site | M | `design-site/scripts/build.js`, `design-site/src/site/` | — | Fixed | `557cfcb` |
| D12 | Generated lockfiles count against the line limit | P2 | site | S | `simt.json` | — | Fixed | `557cfcb` |
| D13 | The page transition ignores the Static and Reduced tiers (C17) | P0 | a11y | S | `design-site/styles/site/modes.less`, `design-site/scripts/build.js` | — | Fixed | `557cfcb` |
| D14 | The version picker drops the reader's place (C22) | P1 | site | S | `design-site/client/site.js` | — | Fixed | `557cfcb` |
| D15 | The busy spinner keeps spinning under Static (C17) | P0 | a11y | S | `design-site/styles/site/modes.less` | — | Fixed | `557cfcb` |
| D16 | Two shadows read an undefined token and render as nothing | P1 | site | S | `design-site/styles/site/tools.less`, `design-site/styles/site/observatory.less`, `design-site/scripts/verify.js` | — | Fixed | `557cfcb` |
| D17 | The browser chrome colour ignores an explicit profile | P1 | site | S | `design-site/client/site.js` | D01 | Fixed | `557cfcb` |
| D18 | The filmstrip observer reads only the first entry of each batch | P1 | site | S | `design-site/client/filmstrip.js` | — | Fixed | `557cfcb` |
| D19 | The Light grammar chips cannot be operated from the keyboard | P0 | a11y | S | `design-site/src/design/specimens.js`, `design-site/styles/site/grammar.less` | — | Fixed | `557cfcb` |
| D20 | Three identical HTML escapers | P2 | site | S | `design-site/src/site/html.js` | — | Fixed | `557cfcb` |
| D21 | The cross-page view transition sometimes aborts with an uncaught error | P2 | site | M | `design-site/scripts/build.js` | D13 | Accepted | mitigated in `557cfcb`; root cause open (§6) |
| U01 | Site-wide search: the A14 command palette, with one index per version | P1 | site | L | `design-site/client/palette.js`, `design-site/styles/site/palette.less`, `design-site/src/site/search-index.js` | D03 | Complete | `557cfcb` |
| U02 | Release history on the page: badges, word diffs, a "changed since" filter | P1 | spec | M | `design-site/src/site/rule-changes.js`, `design-site/src/site/render.js` | — | Complete | `557cfcb` |
| U03 | Reviewer tools: citations, Copy checklist, empty-state handoff | P2 | site | M | `design-site/client/spec-tools.js` | U01 | Complete | `557cfcb` |
| U04 | Reading aids: arrival beacon and `j`/`k` rule stepping | P2 | a11y | S | `design-site/client/spec-tools.js`, `design-site/client/find.js` | — | Complete | `557cfcb` |
| U05 | One preference, two patterns: motion is radios in the gallery and pills elsewhere | P2 | site | S | `design-site/src/design/specimens.js`, `design-site/client/site.js`, `design-site/styles/site/workbench.less`, `design-site/styles/site/gallery.less` | — | Complete | `ef59fe5` |
| U06 | The `/common` hero repeats the overview's grammar specimen | P2 | site | M | `design-site/src/site/render.js`, `design-site/scripts/build.js`, `design-site/styles/site/hero.less` | U02 | Complete | `ef59fe5` |
| S01 | The agent brief cites the site's own budgets as product limits | P0 | spec | S | `design-site/src/design/skill.js` | — | Fixed | `557cfcb` |
| S02 | Delivery budgets exist only in prose | P2 | spec-2.5.0 | M | `design-spec/versions/2.5.0/tokens.js`, `design-spec/versions/2.5.0/specification.js`, `design-site/src/design/skill.js` | — | Fixed | `0bce936` |
| S03 | C02's acceptance line names the version number | P2 | spec-2.5.0 | S | `design-spec/versions/2.5.0/specification.js` | — | Fixed | `0bce936` |
| S04 | "Revised" does not distinguish editorial from normative changes | P2 | spec-2.5.0 | M | `design-spec/versions/2.5.0/specification.js`, `design-site/src/site/rule-changes.js`, `design-site/src/site/render.js`, `design-site/src/site/schemas.js` | U02 | Fixed | `0bce936` |

### D01 — An explicit theme choice is discarded when it matches the system (C06)

**Observed.** On a dark OS, choosing "Deep Space" stored nothing. After a reload the picker read "Follow system", and when the OS switched to light the page turned Daylight against the reader's explicit choice. The cause was in the old `client/site.js`: `store(next && next !== themeSystem() ? next : null)`, plus an initial-load branch that cleared a stored value equal to `themeSystem()`. Reproduced: after choosing `deepSpace`, `localStorage['simt:design-theme'] === null`.

**Change.** One `theme` store in `shared.js` saves every explicit choice. Only "Follow system" (`''`) removes the key.

**Accept.** An explicit profile equal to the system profile survives a reload and a system-scheme change. "Follow system" clears the key and tracks the OS live.

**Files.** `design-site/client/shared.js`, `design-site/client/site.js`

**Verify.** `npm --prefix design-site run check`. In the browser: choose Deep Space on a dark scheme, reload, and confirm `localStorage['simt:design-theme'] === 'deepSpace'` and that the picker shows Deep Space.

### D02 — The rule filter has no empty state, and reference sections stay visible

**Observed.** Filtering `zzzz` printed "0 of 32 rules" above the live study, starfield, theme adapters, references and conformance sections, none of which has a rule to match.

**Change.** Sections without rules step aside while any filter is active, and their navigation items dim. An empty state explains the miss and offers a reset.

**Accept.** With no match, only the toolbar and the empty state remain, and **Show every rule** restores the page and focuses the field.

**Files.** `design-site/client/spec-tools.js`, `design-site/styles/site/tools.less`

**Verify.** `npm --prefix design-site run check`. In the browser: `/common?q=zzzz` hides every section without rules and shows the empty state.

### D03 — Multi-word queries match only as a phrase, and C5 misses C05

**Observed.** `contrast   ratio` and `C5` each returned 0 of 32 on `/common`. "focus ring" ranked Layering first, because "ring" matched inside "layering".

**Change.** Queries split into words, and every word is required. Each word matches at a word start, with a Unicode-aware lookbehind: `wordStart()` in `find.js`. Rule IDs are normalized, so `c5`, `C5` and `C05` are one ID. The page filter and the palette share the same helpers.

**Accept.** `C5` gives exactly C05. Multi-word queries are AND, in any order. "ring" no longer matches inside "layering".

**Files.** `design-site/client/find.js`, `design-site/client/spec-tools.js`, `design-site/client/palette.js`

**Verify.** `npm --prefix design-site run check`. In the browser: `/common?q=c5` shows 1 of 32. ("contrast ratio" correctly shows 0: only C25 and A05 contain "ratio", and neither mentions contrast.)

### D04 — Filter controls scroll away on long parts

**Observed.** The toolbar is `position: static`. After scrolling a 32-rule part, a reader cannot see or clear the active filter. A sticky toolbar was considered and rejected: stacked under the 113 px sticky header, it takes about 21% of a 900 px viewport and risks hiding focused content under two bars (WCAG 2.4.11).

**Change.** The already-sticky "On this page" navigation shows "Filtered: n of m rules" and a 44 px **Show every rule** button while a filter is active. Clearing from there keeps the rule being read at the same screen position, and moves focus to the current navigation link.

**Accept.** Filtered and scrolled deep, the reader can see the filter and clear it without scrolling. After clearing, the anchored rule's `top` is unchanged.

**Files.** `design-site/client/spec-tools.js`, `design-site/styles/site/tools.less`

**Verify.** In the browser: `/common?q=motion`, scroll to C18, press the navigation button. Measured: C18 top 113 px before and after, 32 rules shown, focus on "Motion earns its place".

### D05 — Filter state is not in the URL

**Observed.** "Every MUST rule about motion" could not be shared or bookmarked.

**Change.** `?q=`, `?level=` and `?changed=1` stay in sync through `history.replaceState` and are restored on load. These values are not private (C21).

**Accept.** A copied URL reproduces the filter. A reset removes the parameters.

**Files.** `design-site/client/spec-tools.js`

**Verify.** In the browser: `/common?q=motion&level=must` loads filtered to 5 of 32. Resetting leaves `location.search` empty.

### D06 — The filter field has no Clear button (C13)

**Observed.** C13 requires a 44 px Clear button on a non-empty field that returns focus to the field. `.spec-search` had none, and the browser's own smaller cancel glyph was a second, non-conforming Clear.

**Change.** A 44 px Clear button appears only while the field has text, clears it, and returns focus. The WebKit cancel glyph is hidden.

**Accept.** One Clear control, 44 × 44 px, present only when the field is non-empty, with focus back in the field after use.

**Files.** `design-site/client/spec-tools.js`, `design-site/styles/site/tools.less`

**Verify.** `npm --prefix design-site run check`. In the browser: type, clear, and confirm `document.activeElement` is the field.

### D07 — The toast's live region is hidden between messages

**Observed.** `[data-design-toast]` toggled `hidden` and set its text in the same task. Some screen readers announce only changes to a region already in the accessibility tree, so the first message could be lost.

**Change.** The region stays in the tree for the life of the page. Between messages it is hidden visually through `data-state="idle"`, and its text is cleared after the timeout.

**Accept.** The toast element is never `hidden`. `data-state` toggles between `idle` and `shown`.

**Files.** `design-site/client/shared.js`, `design-site/styles/site/tools.less`

**Verify.** In the browser: pressing Enter on a gradient chip sets `data-state="shown"` with the copied value. No screen-reader run was made (§6).

### D08 — The mobile header takes 211 px and hides the current part

**Observed.** At 375×812 the header was 211 px (26% of the viewport), because "Plain text" wrapped onto its own row. On `/watch-app` the current part sat at `left: 563` in a 375 px strip.

**Change.** Below 640 px with scripts available, the header is a grid: the brand and the search icon share row one, and the version and theme pickers share row two. The label, the key hint and "Plain text" are hidden (the Markdown link remains in each part's local navigation). On load the current part is centred in its strip with `scrollBy`, which moves the strip only, never the page.

**Accept.** The header is at most 165 px at 375 px wide, the current part is fully visible, and there is no horizontal page overflow.

**Files.** `design-site/client/site.js`, `design-site/styles/site/responsive.less`

**Verify.** In the browser at 375×812: header 161 px; on `/web-app` the current tab spans x 140–234; `scrollWidth > innerWidth` is false.

### D09 — The JavaScript budget has 17 B of headroom

**Observed.** One `assets/site.js` of 6,127 B gzip loaded on all 42 routes, against `jsGzipBytes: 6144`, so any change broke the build.

**Change.** The client became a core (`site.js`, `shared.js`, the shared scroll-to-top) plus modules loaded per DOM hook from a `FEATURES` table, and `palette.js` loaded on intent. `verify.js` now holds the core, each lazy closure, and every route's real load set to separate budgets. It also fails on any published module that no route can reach.

**Accept.** The core is within `jsGzipBytes`. Every route is within `jsRouteGzipBytes`, which is half of P09's 30 KiB. Every lazy module is within `jsLazyModuleGzipBytes`, and there are no unreachable modules.

**Files.** `design-site/client/`, `design-site/scripts/build-assets.js`, `design-site/src/site/product.js`, `design-site/scripts/verify.js`

**Verify.** `npm --prefix design-site run verify`. Core 5,634 of 6,144 B; heaviest route `/common` 12,090 of 15,360 B (§4.3).

### D10 — `site.less` is 3,491 lines, and its guard reads only that file

**Observed.** `simt check` reported `FILE-LINES design-site/styles/site.less 3491`. The logical-property guard in `verify.js` read only that one file, so a naive split would have switched the guard off without any failure.

**Change.** `site.less` is now an import index over 15 partials in `styles/site/`, and the split compiled to byte-identical CSS (88,576 B) before any style changed. The guard reads every `.less` file under `styles/` through `stylesheetSources()`.

**Accept.** No stylesheet exceeds 1,000 lines, and the guard fails on a physical property in any partial.

**Files.** `design-site/styles/site.less`, `design-site/styles/site/`, `design-site/scripts/verify.js`

**Verify.** `simt check` (no `FILE-LINES` failure under `design-site/`). `npm --prefix design-site run test:site` includes a fixture that puts `margin-left` in a partial and expects the guard to fail.

### D11 — `build.js` is 1,328 lines

**Observed.** `simt check` reported `FILE-LINES design-site/scripts/build.js 1328`.

**Change.** Table and section rendering, the specification schemas and the structured-data graphs moved to `src/site/render.js`, `schemas.js` and `structured-data.js`. `build.js` keeps orchestration and is now 982 lines. `node scripts/build.js --check` reported all outputs identical after each extraction.

**Accept.** `build.js` is under 1,000 lines with byte-identical outputs.

**Files.** `design-site/scripts/build.js`, `design-site/src/site/render.js`, `design-site/src/site/schemas.js`, `design-site/src/site/structured-data.js`

**Verify.** `node design-site/scripts/build.js --check`, then `simt check`.

### D12 — Generated lockfiles count against the line limit

**Observed.** `simt check` reported `FILE-LINES design-site/package-lock.json 1972`. That is a generated file nobody edits by hand.

**Change.** `design-site/package-lock.json` and `design-spec/package-lock.json` are added to `limits.fileLines.exclude`.

**Accept.** Neither lockfile appears in `simt check`, and no authored file is excluded.

**Files.** `simt.json`

**Verify.** `simt check`.

### D13 — The page transition ignores the Static and Reduced tiers (C17)

**Observed.** The cross-document view transition was gated only on `prefers-reduced-motion`, so a reader who explicitly chose Static still saw a 300 ms crossfade on every navigation. C17 says Static applies the final state immediately.

**Change.** Under `html[data-motion='static'|'reduced']`, every `::view-transition-*` pseudo-element has `animation: none`. The inline head script also calls `skipTransition()` on `pageswap` and `pagereveal` whenever the tier is not System, before the first frame and before any module runs.

**Accept.** Under Static, a navigation is instant and logs no error. Under System with no OS preference, the crossfade still runs.

**Files.** `design-site/styles/site/modes.less`, `design-site/scripts/build.js`

**Verify.** `npm --prefix design-site run test:site` ("the page transition follows the site motion tier from the first frame", on all 42 document shells). In the browser under Static: the navigation from `/web-app` to `/mobile-app` was instant with no new console error.

### D14 — The version picker drops the reader's place (C22)

**Observed.** Switching version kept the path but dropped `#c05` and any filter, although rule IDs are stable across versions.

**Change.** The picker navigates to the version path plus `location.search` and `location.hash`.

**Accept.** `/common?q=motion#c17` switched to 2.3.0 lands on `/v/2.3.0/common?q=motion#c17`.

**Files.** `design-site/client/site.js`

**Verify.** Review of the `versionSelect` handler. Every version-picker target exists in the link audit.

### D15 — The busy spinner keeps spinning under Static (C17)

**Observed.** The tier blankets in the styles reset `animation` and `transition` on `*` only. The busy spinner is drawn by an `::after` pseudo-element, which `*` does not match.

**Change.** The blankets now cover `*`, `*::before` and `*::after`.

**Accept.** Under Static, no element or pseudo-element on any part reports a running animation.

**Files.** `design-site/styles/site/modes.less`

**Verify.** In the browser under Static: on `/mobile-app`, 0 elements and 0 `::after` pseudo-elements have a non-`none` animation of more than 10 ms.

### D16 — Two shadows read an undefined token and render as nothing

**Observed.** The toast and the observatory specimen card used `var(--shadow-ambient)`, which no stylesheet defines. The declaration was invalid at computed-value time, so the shadow vanished without any error.

**Change.** Both use the defined `--shadow-float`. A new guard, `undefinedCustomProperties()`, fails on any bare `var(--x)` that is defined nowhere, apart from the inline-only `--swatch` and `--progress`.

**Accept.** The guard returns no names for the tree, and it catches `--shadow-ambient` when fed the old declaration.

**Files.** `design-site/styles/site/tools.less`, `design-site/styles/site/observatory.less`, `design-site/scripts/verify.js`

**Verify.** `npm --prefix design-site run test:site` ("stylesheet guards catch an undefined token and a physical property").

### D17 — The browser chrome colour ignores an explicit profile

**Observed.** There are two media-scoped `theme-color` tags, and only the first (dark) one took the chosen profile's colour: the old `syncThemeColor()` wrote `themeMeta[0].content = color`. Choose Deep Space or Astronomy red on a light OS and the browser bar stays Daylight.

**Change.** An explicit choice writes its colour to both tags, and "Follow system" restores each tag's own `data-color`.

**Accept.** With an explicit profile, both tags carry that profile's colour.

**Files.** `design-site/client/site.js`

**Verify.** In the browser: choosing Daylight through the palette's `> daylight` action set both tags to `#FFF6EC`.

### D18 — The filmstrip observer reads only the first entry of each batch

**Observed.** `new IntersectionObserver(([entry]) => …)`. On a family page with several strips, one callback can report several of them. If the running strip was not first in the batch, its exit was never seen and its run continued off-screen.

**Change.** Every entry is iterated.

**Accept.** A running strip settles whenever it leaves the viewport, whatever its position in the batch.

**Files.** `design-site/client/filmstrip.js`

**Verify.** Code review of the observer callback. The family routes load without console errors.

### D19 — The Light grammar chips cannot be operated from the keyboard

**Observed.** Each chip was `<li tabindex="0" role="button">`, with copying wired to `click` only. A focused `li` fires no `click` on Enter or Space, so keyboard users reached a "button" that did nothing. The role also removed the list-item semantics.

**Change.** Each chip is a `<li>` holding a real `<button class="light-copy">` with phrasing content only. The focus ring is drawn inside the cell, because the grid clips its cells.

**Accept.** There is no `role="button"` on a list item anywhere, and every `[data-copy-token]` is a `<button type="button">`. Pressing Enter copies.

**Files.** `design-site/src/design/specimens.js`, `design-site/styles/site/grammar.less`, `design-site/styles/site/responsive.less`

**Verify.** `npm --prefix design-site run test:site` ("copy controls are real buttons"). In the browser: Enter on the first chip copied `var(--gradient-field)` and showed the toast.

### D20 — Three identical HTML escapers

**Observed.** `scripts/site.js`, `src/design/native-library.js` and `src/design/library-previews.js` each defined the same `esc`. Under the repository rules, a third copy is a defect.

**Change.** There is now one `esc` in `src/site/html.js`. `scripts/site.js` re-exports it, so existing importers are unchanged.

**Accept.** `grep -rn "const esc =" design-site/src design-site/scripts` finds one definition.

**Files.** `design-site/src/site/html.js`, `design-site/scripts/site.js`, `design-site/src/design/native-library.js`, `design-site/src/design/library-previews.js`

**Verify.** `node design-site/scripts/build.js --check` (outputs identical).

### D21 — The cross-page view transition sometimes aborts with an uncaught error

**Observed.** Ordinary in-page link clicks from `/common` to `/web-page` to `/web-app` in the in-app Chromium 156 logged `InvalidStateError: Transition was aborted because of invalid state` ("Page already revealed" and "ViewTransition opt-in disabled"). Two bare pages with the same `@view-transition` rule, even inside the same `@media`, never reproduced it. Copies of the real pages with one part of `site.js` removed at a time did not reproduce it either, and later runs of the unmodified pages were clean.

**Change.** Mitigation only. The inline head script attaches handlers to every promise of the `ViewTransition` it receives, and skips the transition under Static and Reduced (D13).

**Accept.** Accepted as a residual risk. No abort the page can observe reaches the console as unhandled, and navigation is never blocked.

**Files.** `design-site/scripts/build.js`

**Verify.** In the browser after the fix: one early run of part-to-part clicks still logged an "opt-in disabled" abort. Five later navigations, including one under Static, logged none. That is consistent with an intermittent trigger the handlers cannot always observe. The root-cause probe is described in §6.

### U01 — Site-wide search: the A14 command palette, with one index per version

**Observed.** With 90 rules across five parts, the only search was a substring filter scoped to one page. A reader looking for "everything about contrast" had to open five pages. The specification publishes A14 (command palette) and C32 (prefetch on intent), and the site demonstrated neither.

**Change.** "Search SIMT Design" is a native `<dialog>` (C15) that opens from <kbd>⌘K</kbd> or <kbd>Ctrl K</kbd>, from <kbd>/</kbd> outside a field, or from a header trigger, which becomes a 44 px icon on mobile. Each published version has its own compact index (`/search.json`, `/v/2.3.0/search.json`), built from the same sources as the pages: parts, sections, rules with their acceptance lines, components, tokens, downloads and actions.

- **Ranking:** word-start matching. An exact rule ID wins.
- **Empty query:** shows the parts, then "New and revised since 2.3.0", then actions.
- **Actions** behind `>`: theme profile, motion tier, direction, copy link, open as Markdown, back to top.
- **Preview pane:** shows the rule before the reader acts on it.
- **Keys:** <kbd>↵</kbd> opens, <kbd>⇧↵</kbd> copies the link, <kbd>⌘↵</kbd> opens in a new tab.
- **Same-page hits** scroll to the rule, focus it and fire its beacon.
- **Loading (C32):** the module and the index load on hover or focus of the trigger, never under Save-Data. A failed load is forgotten and retried on the next open.

**Accept.** Every document shell carries the trigger, pointing at its own version's index. The index contains every rule, and every URL and anchor in it resolves. Escape closes the palette and returns focus to its opener.

**Files.** `design-site/client/palette.js`, `design-site/client/site.js`, `design-site/styles/site/palette.less`, `design-site/src/site/search-index.js`, `design-site/scripts/verify.js`

**Verify.** `npm --prefix design-site run test:site` ("every page can open site-wide search over its own version"). `npm --prefix design-site run verify` checks index integrity and the gzip budget. In the browser: `c5` then Enter lands on C05, `> static` lists the Static action, and Escape returns focus to the trigger with `aria-expanded="false"`.

### U02 — Release history on the page: badges, word diffs, a "changed since" filter

**Observed.** Two versions are published and rule IDs are stable, yet nothing on a page said that C28 is new or that C22's wording changed. That list lived only in a Markdown changelog.

**Change.** At build time each rule is compared with the previous release by ID, ignoring the release's own version string. New rules get a "New" badge. Revised rules get a "Revised" badge and an inline `<del>`/`<ins>` word diff with four words of context. Each badge carries hidden "since 2.3.0" text for screen readers. Each part's status strip links to a "Changed since 2.3.0" filter.

**Accept.** For 2.4.0 against 2.3.0 the tool reports new: A14, A15, C28, C32, M15, M16, P12, P13, W13, W14; revised: C22, W03. C02 is not reported. The archived 2.3.0 pages carry no change marks.

**Files.** `design-site/src/site/rule-changes.js`, `design-site/src/site/render.js`, `design-site/scripts/build.js`, `design-site/client/spec-tools.js`

**Verify.** `npm --prefix design-site run test:site` covers three behaviours:

- "a release reports exactly the rules it added and revised, by stable ID"
- "the word diff puts a removal before its replacement…"
- "changed rules carry a badge, and a revision carries its diff"

### U03 — Reviewer tools: citations, Copy checklist, empty-state handoff

**Observed.** Rule IDs are the most-shared strings on the site, but copying one meant selecting text. Reviews restated rules by hand. A filter with no match was a dead end, even when the rule existed in another part.

**Change.**

- **Rule ID:** clicking copies the canonical link (the publication URL, even from a preview build). Shift-click copies `[C17 Title](…#c17) (SIMT Design Cosmos 2.4.0)`.
- **Copy checklist:** turns the visible rules into a Markdown task list, with each rule's acceptance line as its test.
- **Empty state:** gives a reason, such as "C03 is not part of this page.", and offers **Find C03 in every part**, which opens the palette with the query already typed.

**Accept.** A checklist names the page, the count and the active filter. The handoff button appears only when the palette exists and the query is non-empty.

**Files.** `design-site/client/spec-tools.js`, `design-site/client/site.js`, `design-site/client/palette.js`

**Verify.** In the browser, with the clipboard stubbed: `/common?q=motion&level=must` produces a 5-rule checklist in page order. On `/web-page?q=c3`, **Find C03 in every part** opens the palette with C03 first.

### U04 — Reading aids: arrival beacon and `j`/`k` rule stepping

**Observed.** A deep link to `#c22` scrolled to the card without marking it. A reviewer reading 32 rules had to Tab through every link inside each card.

**Change.** A single beacon pulse marks the arrival rule (C03: once, never a loop, skipped under Static). If the active filter hides the target, the filter is reset first. `j` and `k` step through the visible rules outside fields and dialogs, focus the rule's anchor, and report "C18 · 3 of 5".

**Accept.** One pulse per arrival and none under Static. The keys honour the filter.

**Files.** `design-site/client/find.js`, `design-site/client/spec-tools.js`, `design-site/styles/site/tools.less`

**Verify.** In the browser: `/common#c22` shows the beacon. Under Static, `beacon()` returns before adding the class.

### U05 — One preference, two patterns: motion is radios in the gallery and pills elsewhere

**Observed.** The motion tier is a large radio fieldset on the gallery and a pill group in the observatory and the palette. Both share one store and stay in sync, but a reader meets two controls for one setting.

**Change.** Use one pattern everywhere: the pill group with `aria-pressed`, which is the more compact and better-labelled of the two. The gallery keeps its explanation of each tier as the group's description.

**Accept.** Every motion control on the site is a `[data-set-motion]` pill group with the same three tiers, no `input[name="motion"]` remains, and choosing a tier in one control updates every other on the page.

**Files.** `design-site/src/design/specimens.js`, `design-site/client/site.js`, `design-site/styles/site/workbench.less`, `design-site/styles/site/gallery.less`

**Verify.** `npm --prefix design-site run test:site` ("the motion tier is one pill pattern wherever a reader can choose it"). In the browser on `/gallery/actions`: three enabled pills, System pressed, no `input[name="motion"]`.

### U06 — The `/common` hero repeats the overview's grammar specimen

**Observed.** The first figure on `/common`, the part every reader lands on, is the overview's "design grammar" specimen word for word. So the second page restates the first.

**Change.** Replace it with a part summary drawn from the build: the number of rules by level, what changed since the previous release (linking to the filter), and the part's sections as a horizon ribbon the reader can jump along. Each mark is a real link, so the figure is also navigation (C01: the ornament carries information).

**Accept.** The `/common` hero figure contains no text shared with the overview's grammar specimen. Its counts equal the rules on the page, and its links resolve.

**Files.** `design-site/src/site/render.js`, `design-site/scripts/build.js`, `design-site/styles/site/hero.less`

**Verify.** `npm --prefix design-site run test:site` ("the common part opens with its own summary, not the overview specimen": counts equal the page's rules, every spine link resolves). In the browser at 1366×900 and 375×812: no overflow, every spine stop 44 px tall. `/common` HTML is 81,159 of 81,920 B.

### S01 — The agent brief cites the site's own budgets as product limits

**Observed.** `simt-design-skill.md`, the one file an agent reads from start to finish, had a "Document budgets per route" row citing C23: HTML ≤ 81,920 B, CSS ≤ 20,480 B, **JS ≤ 6,144 B**. Those are this documentation site's own budgets. P09 (web page: ≤ 30 KiB JS, ≤ 35 KiB CSS) and A11 (web app: ≤ 180 KiB JS) are the product's. An agent would hold a web app to 6 KiB when A11 allows 180 KiB.

**Change.** The row quotes the first sentence of P09 and of A11 from the specification itself, so it cannot drift. This applies to both published briefs.

**Accept.** Both briefs cite P09 and A11, and neither contains `JS ≤ 6144 B`.

**Files.** `design-site/src/design/skill.js`, `design-site/scripts/build.js`

**Verify.** `npm --prefix design-site run test:site` ("the agent brief quotes each part its own delivery budget").

### S02 — Delivery budgets exist only in prose

**Observed.** P09 and A11 carry their numbers inside the requirement sentence, so a machine reader has to parse prose. `metrics.webVitals` already shows the structured shape.

**Change.** In 2.5.0, add `metrics.delivery.{webPage,webApp}` and interpolate it into P09, A11 and the agent brief, the way C23 interpolates `webVitals`. **Fixed** in `0bce936`: the keys carry their units (`initialJsGzipKiB` and so on), P09 and A11 render their first sentence from them word for word, and the 2.5.0 brief's row reads the numbers while older briefs still quote the rule.

**Accept.** `specification.json` publishes the delivery numbers. P09 and A11 render unchanged from them. The brief's row reads them rather than quoting prose.

**Files.** `design-spec/versions/2.5.0/tokens.js`, `design-spec/versions/2.5.0/specification.js`, `design-site/src/design/skill.js`

**Verify.** The `design-spec` tests and `npm --prefix design-site run check` on the 2.5.0 tree.

### S03 — C02's acceptance line names the version number

**Observed.** "Each implementation brief names version 2.4.0 …". So C02 is textually revised in every release although its meaning never changes. The change detector already ignores the release's own version string (U02).

**Change.** In 2.5.0, reword it as "names the specification version it targets". **Fixed** in `0bce936`, declared as an editorial revision, so the site badges C02 "Reworded".

**Accept.** C02 is identical between two releases that do not change its meaning.

**Files.** `design-spec/versions/2.5.0/specification.js`

**Verify.** The `design-spec` tests (`release.test.js`). U02's version-neutral comparison stays, because 2.4.0 against 2.3.0 still needs it.

### S04 — "Revised" does not distinguish editorial from normative changes

**Observed.** Both revisions in 2.4.0 are renames from the Cosmos migration (C22: `cosmos/.` becomes `design-spec/.`; W03: "Cosmos roles" becomes "Design roles"). A reviewer cannot tell a rename from a tightened MUST without opening the diff.

**Change.** In 2.5.0, add `change: editorial | normative` to the release record, and let the badge read "Revised" or "Reworded". **Fixed** in `0bce936` as `release.revisions`: the spec module refuses an edit without a kind and a kind without an edit, and the site's change detector refuses a release whose declared revisions differ from the rules it finds changed. A Reworded badge is dashed and labelled, so colour is never the only difference.

**Accept.** Each revised rule in a release declares its kind, and the site renders it.

**Files.** `design-spec/versions/2.5.0/specification.js`, `design-site/src/site/rule-changes.js`, `design-site/src/site/render.js`, `design-site/src/site/schemas.js`

**Verify.** `npm --prefix design-site run test:site`, extended for the change kind.

## 4. Findings narrative

The tracker records what was wrong and what closed it. This section keeps the context a row cannot carry.

### 4.1 First impressions

The site started from a strong position. It is a generated, deterministic, fully static publication with a coherent identity: a warm Deep Space field, a quasar aperture, a horizon line and one deterministic starfield.

- The baseline `npm run check` was green: 137 outputs, 145 assets, 42 routes, 90 rules, 29 of 29 tests.
- A link audit found 0 broken links or fragments across 1,807 internal links.
- On `/common`, only four interactive elements were under 44 px.

So this was never a rescue. The problems sat one level above "does it work":

- The site broke rules it publishes (D01, D06, D13, D15).
- Its budgets were cliffs rather than budgets (D09).
- Three files were over the repository's hard line limit (D10–D12).
- Finding anything was page-local (U01).

### 4.2 Information architecture

| Layer | Routes | Verdict |
| --- | --- | --- |
| Overview | `/` | A strong narrative: hero, observatory, grammar, light, four platforms, production contract, downloads, FAQ. It is long (about 14 screens at 1366×900), but each section earns its place. |
| Parts | `/common`, `/web-page`, `/web-app`, `/mobile-app`, `/watch-app` | Clear: a sticky local navigation, numbered sections, and rule cards with a level and an acceptance panel. The `/common` hero restated the overview (U06). |
| Gallery | `/gallery`, `/gallery/{family}` ×6 | A good idea: cards rendered from registry entries. Two patterns existed for one preference (U05). |
| Libraries | `/libraries`, `/libraries/web-ui`, `/libraries/app-ui`, preview | Solid and owned by each package. |
| Versions | `/v/2.3.0/*`, `/v/2.4.0/*` | Worked, but nothing on the page said what changed (U02), and switching dropped the reader's place (D14). |
| Machine surfaces | `*.json`, `*.md`, `llms*.txt`, `.well-known/*` | Excellent, well beyond most design systems. One brief cited the wrong budgets (S01). |

### 4.3 Performance

All sizes are gzip, measured as `verify.js` measures them (`zlib.gzipSync` at the default level).

| Module | Loads on | Bytes |
| --- | --- | --- |
| Core: `site.js`, `shared.js`, `scroll-to-top.mjs` | every page | 5,634 of 6,144 |
| `find.js` | parts, and the palette | 804 |
| `spec-tools.js` | the five parts and their versioned copies | 4,887 |
| `workbench.js` | `/common` | 765 |
| `observatory.js` | `/` | 2,192 |
| `filmstrip.js` | gallery families | 1,281 |
| `palette.js` | on intent only | 5,679 |

| Route | JavaScript on load | Budget |
| --- | --- | --- |
| `/common`, the heaviest | 12,090 | 15,360 |
| other parts | 11,325 | 15,360 |
| `/` | 7,826 | 15,360 |
| gallery family | 6,915 | 15,360 |

- **Route budget.** The route budget was first set at 12 KiB during this review. When Copy checklist brought `/common` to within 397 B of it, the cliff had returned, so the budget is anchored to the specification instead: half of P09's 30 KiB. The site is itself a public web page, so P09 applies to it.
- **CSS.** `site.css` grew from 15,526 to 17,641 B against 20,480 B. Rendering token swatches through a `--swatch` property saved about 1.9 KB of HTML on `/common`, which paid for the new badges and diffs: 80,613 B became 80,089 B, against 81,920 B.
- **Search does not re-render text.** Matches are painted with `CSS.highlights`, so typing never rewrites the DOM.

### 4.4 Accessibility

The new surfaces were built to the site's own rules:

- **The palette** is a `combobox` with `aria-controls`, `aria-autocomplete="list"`, `aria-expanded` and `aria-activedescendant`, over a `listbox` of option `group`s. A `status` region announces the count, and the close button is 44 px. A drag that starts inside the palette and ends on the backdrop does not close it. The trigger declares `aria-keyshortcuts`.
- **The filter** is a labelled `search` landmark. The field points to a polite live count through `aria-describedby`. The level pills use `aria-pressed`.
- **Change badges** carry hidden "since" text. Diffs use `<ins>` and `<del>`.
- **The observatory dial** gained `aria-valuetext`, for example "Heading 042°, turn 18 degrees clockwise".

### 4.5 Ideas not built, ranked by value for effort

1. **Pinned citations**, such as `/v/2.4.0/common#c17`, so an old PR keeps meaning what it meant.
2. **Compare any two versions**, at a path such as `/v/2.3.0…2.4.0/common`.
3. **A conformance tracker:** tick checklist items on the page, keep the state in the URL (never in storage, C21), and export the result.
4. **Per-rule history in the palette preview**, for example "added in 2.4.0, revised in 2.5.0".

The visual layer, which makes interaction feel alive within C17, C27 and C31, is planned separately in `docs/plans/0002-design-site-living-interface.md`.

## 5. Evidence

| Command | Result on the reviewed tree |
| --- | --- |
| `npm --prefix design-site run check` | `build.js --check`: 140 generated files verified. `build-assets.js --check`: 152 assets verified. `verify.js --built`: 42 routes (2 versioned), 90 rules, 140 deterministic outputs verified. `node --test` over five files: 37 tests, 37 pass, 0 fail, 0 skipped. |
| `npm --prefix design-site run test:site` | 8 tests, 8 pass at `557cfcb`; 10 of 10 at `ef59fe5`. |
| Internal link audit of `design-site/dist` (scratch script, not committed) | 44 HTML files, 1,820 internal links, no problems. This includes every `#anchor` and every `?changed=1` link. |
| `simt check` | 0 `FILE-LINES` failures under `design-site/`, against three before. |
| `simt plan lint --doc 0001-simt-design-spec-and-site-review` | 0 errors, 0 warnings. |
| Browser, in-app Chromium 156, served from `dist/` | Measurements and checks named in each row's **Verify** line. |

## 6. Residual risk and what was left alone

**Not verified**

- No screen-reader run (VoiceOver or NVDA) of the palette, the filter or the live regions.
- No Windows High Contrast run for `::highlight(spec-match)` or the badges.
- No real hardware <kbd>/</kbd> or <kbd>⌘K</kbd> press. The automation's key events did not trigger the shortcut. The trigger and site-event paths were exercised.
- The palette's offline failure path was reviewed, not exercised.
- Safari and Firefox were not tested.
- No field Core Web Vitals (C23): the site has no RUM.

**D21 root cause.** If the abort recurs in real browsers, the next step is a `pagereveal` probe that logs `document.visibilityState`, the `prefers-reduced-motion` match and the active stylesheet count at reveal time.

**Left alone deliberately**

- **Pre-existing `simt check` findings outside this review:**
  - `FILE-LINES` failures in `design-spec/snapshots/2.3.0/*`, `design-spec/upstream/…`, `design-spec/versions/2.4.0`, `scripts/` and `simt-font/sources`
  - `DRIFT` in `design-site/AGENTS.md`
  - `STALE-GENERATED-FIELD` on `simt.json` `$comment`
  - 11 malformed tracker rows in `docs/plans/0001-shared-ui-extraction.md`
- **The local preview configuration `.claude/launch.json`** is untracked and never committed.
