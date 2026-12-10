# SIMT Design — spec and site review

- **Date:** 2026-12-10
- **Scope:** `design-spec/versions/2.4.0` (authored SIMT Design 2.4.0), `design-site/` (generator, styles, client runtime, generated `dist`), as served locally from a fresh `npm --prefix design-site run build`.
- **Out of scope:** `app-ui` Compose sources, `web-ui` runtime internals (read only where the site consumes them), `simt-font`, release automation, Cloudflare deployment.
- **Method:** read the generator and the authored spec, then audit every route family in a real browser (desktop, mobile, light/dark/astronomy themes, reduced motion, keyboard-only), then fix in place.
- **Verdict:** **APPROVE WITH RESIDUAL RISK**, see §11 for what was not reviewed.

> This document was filled batch by batch as the review proceeded. Where a later batch revised an earlier finding (D4, D17), the revision is stated in place.

## 1. First impressions

The site starts from a strong position. It is a generated, deterministic, fully static publication with a coherent visual identity: a warm Deep Space field, a quasar aperture, a horizon line, and one deterministic starfield. The baseline is unusually disciplined:

- `npm --prefix design-site run check` is green: 137 generated files, 145 assets, 42 routes, 90 rules, 29/29 tests.
- An independent link audit of the built `dist/` found **0 broken links and 0 missing fragments across 1,807 internal links in 44 HTML files**, and no duplicate ids.
- On `/common`, only four interactive elements are under 44 px tall: three radios inside larger labels and one inline link. `content-visibility: auto` is already used on 13 elements.
- No console errors from page scripts on any route visited. A browser-level view-transition abort was found later (D21).

So this is not a rescue job. Most of the problems are a level up from "does it work":

1. **The site does not always follow its own specification.** It already follows some of its newer rules well: the header's reading-progress line is a CSS scroll timeline (P13), and page changes use a cross-document view transition. But it publishes C06 (an explicit theme choice that is saved wins over the system), C13 (a non-empty field has a 44 px Clear button), C17 (Static applies the final state immediately) and A14 (a command palette), then breaks or skips each one on its own pages. The view transition runs even when the reader has chosen the Static tier. For a design-system site, being its own first conforming implementation is the most persuasive thing it can do.
2. **The budgets are cliffs, not budgets.** `assets/site.js` is **6,127 of 6,144 bytes gzip, 17 bytes of headroom**. `common/index.html` is **80,613 of 81,920 bytes**. Any honest improvement breaks the build, so these budgets freeze the site instead of guiding it. That is the stability problem `product.js` already warns about in its own comments ("a budget that must be raised on every change is not a budget, it is a snapshot").
3. **Three files are over the repository's own hard limit** (`simt check`): `styles/site.less` at **3,491 lines** (limit 1,000), `scripts/build.js` at **1,328**, and the generated `package-lock.json`, which should have been excluded. `client/site.js` at 550 is over the 400-line review trigger.
4. **Finding things is page-local.** With 90 rules across five parts, the only search is a substring filter scoped to one page.

## 2. Information architecture

| Layer | Routes | Verdict |
| --- | --- | --- |
| Overview | `/` | Strong narrative: hero, observatory, grammar, light, four platforms, production contract, downloads, FAQ. Long, about 14 screens at 1366×900, but each section earns its place. |
| Parts | `/common`, `/web-page`, `/web-app`, `/mobile-app`, `/watch-app` | Clear: sticky local nav, numbered sections, rule cards with MUST/SHOULD and an "Acceptance" panel. The `/common` hero repeats the overview's grammar specimen word for word. |
| Gallery | `/gallery`, `/gallery/{family}` ×6 | Good idea (cards rendered from registry entries). The motion preference appears as a large radio fieldset here but as pills in the observatory: two patterns for one preference. |
| Libraries | `/libraries`, `/libraries/web-ui`, `/libraries/app-ui`, preview | Solid, package-owned. |
| Versions | `/v/2.3.0/*`, `/v/2.4.0/*` | Works, but nothing tells a reader **what changed** between versions on the page itself. The changelog is a Markdown download. |
| Machine surfaces | `*.json`, `*.md`, `llms*.txt`, `.well-known/*` | Excellent, well beyond most design systems. |

**IA gaps**

- **No cross-part wayfinding.** A reader on `/mobile-app` who wants "everything about contrast" must open five pages and filter each one.
- **No "what changed" view.** Rules have stable IDs and two versions are published, so the site can work out which rules are new and which changed, but it never shows it.
- **Mobile wayfinding is broken.** At 375 px the active part in the horizontal nav is off-screen (on `/watch-app` the current tab sits at x=563 in a 375 px viewport), and the header is **211 px tall (26% of the viewport)** because the "Plain text" link wraps onto its own row.

## 3. Stability and correctness defects

Severity: **S1** breaks a published rule or loses user state · **S2** wrong or confusing behavior · **S3** maintainability or fragility.

| # | Sev | Defect | Evidence | Fix |
| --- | --- | --- | --- | --- |
| D1 | S1 | **An explicit theme choice is discarded when it matches the current system theme**, which breaks the site's own C06. Choose "Deep Space" on a dark OS and the site stores nothing; reload and the picker says "Follow system"; switch the OS to light and the page turns Daylight against the user's explicit choice. | `client/site.js` `store(next && next !== themeSystem() ? next : null)` and the initial-load branch that clears a stored value equal to `themeSystem()`. Reproduced in the browser: after choosing `deepSpace`, `localStorage['simt:design-theme'] === null`. | Store every explicit choice. Only "Follow system" removes the key. |
| D2 | S2 | **The rule filter has no empty state**, and non-rule sections (live study, starfield, adapters, references, conformance) stay visible while filtering. "0 of 32 rules" sits above unrelated content. | `zzzz` leaves `workbench, starfield, theme-adapters, references, part-release` visible. | Hide the non-rule sections while a filter is active and render an empty state with a reset action. |
| D3 | S2 | **Multi-word queries match only as an exact phrase.** "contrast ratio" returns 0, and "C5" does not find C05. | Measured: `contrast   ratio` gives 0 of 32, `C5` gives 0 of 32. | Split the query into terms and require all of them. Normalize rule ids by dropping leading zeros. |
| D4 | S2 | **The filter toolbar scrolls away** (`position: static`), so after scrolling a long part a reader cannot change the filter without scrolling back. | Computed style on `/common`. | ~~Make it sticky under the header.~~ **Revised during the pass:** a second sticky bar under the 113 px header takes about 21% of a 900 px viewport and puts focused content at risk of sitting under two stacked bars (WCAG 2.4.11). Instead, the already-sticky "On this page" nav shows "Filtered: 5 of 32 rules" and a **Show every rule** button whenever a filter is active. Clearing from there keeps the rule being read at the same position on screen. |
| D5 | S2 | **The filter state is not in the URL**, so "every MUST rule about motion" cannot be shared or bookmarked. | — | Sync `?q=` and `?level=` with `history.replaceState`. These are not private (C21). |
| D6 | S2 | **The search field has no Clear button.** C13 requires one: 44 px on web, returning focus to the field. | Spec C13 against `.spec-search`. | Add the same clearable pattern the workbench demonstrates. |
| D7 | S2 | **The toast's live region is hidden between messages.** Setting `hidden=false` and the text in the same tick is announced unreliably, because some screen readers only announce changes to a region that was already in the accessibility tree. | `[data-design-toast]` toggles `hidden`. | Keep the region in the tree. Hide it visually with a class and clear its text after the timeout. |
| D8 | S2 | **On mobile, the active nav item is off-screen** and the header takes 211 px. | `/watch-app` at 375×812: current tab `left: 563`. | Scroll the current tab into view on load. Collapse the version, theme and plain-text controls into one compact row. |
| D9 | S3 | **The JS budget has 17 bytes of headroom.** Every page downloads all the code for the observatory, filmstrip, workbench and spec filter, whether or not the page has any of them. | 6,127 / 6,144 B gzip. | Split the client into a small core plus feature modules that load only when their DOM hook exists. Budget the core and each module separately. |
| D10 | S3 | **`site.less` is 3,491 lines** in one file, over the 1,000-line hard limit. The logical-property guard in `verify.js` reads only that one file, so splitting it naively would silently switch the guard off. | `simt check`: `FILE-LINES design-site/styles/site.less 3491`. | Split it into partials, and make the guard read every `.less` file under `styles/`. |
| D11 | S3 | **`build.js` is 1,328 lines**, over the hard limit. | `simt check`. | Extract the page renderers, so `build.js` keeps orchestration only. |
| D12 | S3 | **The generated `package-lock.json` files count against the line limit.** | `simt check`: `design-site/package-lock.json 1972`. | Add them to `limits.fileLines.exclude`. |
| D13 | S1 | **The cross-document view transition ignores the site's Static and Reduced tiers.** It is gated only on `prefers-reduced-motion`, so a reader who explicitly chose Static still sees a 300 ms crossfade on every navigation. That breaks C17: Static applies the final state immediately. | `styles/site.less` (now `site/responsive.less`): `@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto } }`. | Under `html[data-motion='static'|'reduced']`, set the animation of every `::view-transition-*` pseudo-element to `none`. Those pseudo-elements live on the root, so the root attribute selects them. |
| D14 | S2 | **The version picker loses your place.** On `/gallery/actions` and in the libraries it links to the versioned page, but a deep link to a rule (`#c05`) is dropped when switching versions. | `versionHref()` builds `path` only. | Keep `location.hash` when switching, since rule ids are stable across versions (C22). |
| D15 | S1 | **The busy spinner keeps spinning under Static.** The tier blankets in `modes.less` reset `animation` and `transition` on `*` only, and the spinner is drawn by an `::after` pseudo-element, which `*` does not match. | Under `data-motion="static"`, the `::after` on the busy button still reports an `animationName`. | The blankets now cover `*`, `*::before` and `*::after`. Verified: under Static, 0 elements and 0 pseudo-elements animate on any part. |
| D16 | S2 | **Two shadows silently render as nothing.** The toast and the observatory specimen card use `var(--shadow-ambient)`, which no stylesheet defines, so the declaration is invalid at computed-value time and the shadow disappears without any error. | Defined custom properties against `var()` uses across every `.less` file. | Use the defined `--shadow-float`. New `verify.js` guard: every bare `var(--x)` must be defined somewhere, apart from an allowlist of inline-only properties (`--swatch`, `--progress`). Run against the old tree, the guard catches both uses. |
| D17 | S2 | **The browser chrome colour ignores an explicit profile under the other system scheme.** There are two media-scoped `theme-color` tags, one for dark and one for light, and only the first (dark) tag took the chosen profile's colour. Choose Deep Space or Astronomy red on a light OS and the browser bar stays Daylight. | Old `syncThemeColor()`: `themeMeta[0].content = color` only. | An explicit choice writes its colour to both tags. "Follow system" restores each tag's own `data-color`. Verified: Daylight sets both to `#FFF6EC`. |
| D18 | S2 | **The filmstrip observer reads only the first entry of each batch** (`([entry]) =>`). On a family page with several strips, one callback can report several strips at once. If the running strip is not first in that batch, its exit is never seen and its run continues off-screen, which defeats the "settle when out of view" rule. | Old `client/site.js`, `onScreen` observer. | Iterate every entry. |
| D19 | S1 | **The Light grammar chips cannot be operated from the keyboard.** Each chip is an `<li tabindex="0" role="button">`. Copying is wired to `click` only, and a focused `li` does not fire `click` on Enter or Space, so keyboard users can reach a "button" that does nothing. The role also removes the list item semantics, so the list no longer announces "8 items". | Pressing Enter on a focused chip did nothing, and no toast appeared. | Each chip is now a `<li>` holding a real `<button class="light-copy">`, with phrasing content only. The focus ring is drawn inside the cell because the grid clips its cells. Verified: Enter copies `var(--gradient-field)` and shows the toast. |
| D20 | S3 | **There were three copies of the HTML escaper** (`scripts/site.js`, `src/design/native-library.js`, `src/design/library-previews.js`), all identical. Per the repository rules, a third copy is a defect. | `grep -n "function esc"`. | Moved into one `src/site/html.js`. `scripts/site.js` re-exports it so existing importers are unchanged. |
| D21 | S2 | **The cross-page view transition sometimes aborts with an uncaught `InvalidStateError`** ("Page already revealed" or "ViewTransition opt-in disabled") on ordinary in-page link clicks. | Reproduced on `/common` → `/web-page` → `/web-app` in the in-app Chromium (Chrome 156). Two bare pages with the same `@view-transition` rule, even wrapped in the same `@media`, never reproduced it. Copies of the real pages with parts of `site.js` removed one at a time did not reproduce it either, and later runs of the unmodified page were clean, so the trigger is intermittent. | **Mitigated, not root-caused.** The inline head script now handles `pageswap` and `pagereveal`. It skips the transition outright when the site tier is Static or Reduced (C17), and attaches handlers to every promise of the `ViewTransition` it is given, so an abort it can see no longer reaches the console as unhandled. Verified: under Static the navigation is instant and no rejection is logged. Root cause: see §11. |

## 4. UI/UX findings

The visual language is the site's strongest asset, and this pass leaves it alone. The findings are about **flow**: how a reader finds, narrows, compares and comes back.

| # | Finding | Outcome |
| --- | --- | --- |
| U1 | **No way to reach a rule from anywhere.** A reader who knows "the one about contrast" must guess the part, open it, then filter. | **Fixed:** command palette on every page (§8.1). |
| U2 | **Versions are published but differences are invisible.** A reader of 2.4.0 cannot tell that C28 is new or that C22's wording changed. | **Fixed:** "New" and "Revised" badges, an inline word diff and a "Changed since 2.3.0" filter (§8.2). |
| U3 | **The filter is a dead end.** It has no empty state, no Clear button, an exact-phrase match, no URL state, and it scrolls away (D2–D6). | **Fixed:** each item, plus match highlighting and a filter status in the sticky nav. |
| U4 | **The mobile header takes a quarter of the screen** (211 px at 375×812) and hides the current part (D8). | **Fixed:** 161 px. The brand and search share the first row, the version and theme pickers the second, and the current part is centred in the part strip on load. Measured on `/web-app` at 375×812: the current tab sits at x 140–234, with no horizontal overflow. |
| U5 | **A rule ID has no copy affordance.** Readers cite rules in reviews and tickets, so the stable ID is the most-shared string on the site. | **Fixed:** clicking the ID copies its canonical link, and Shift-click copies a Markdown citation: `[C05 Title](url) (SIMT Design 2.4.0)`. The toast teaches the Shift variant: "Copied C05 link · Shift-click copies a citation". |
| U6 | **Arrivals are invisible.** A deep link to `#c22` scrolls there, and the reader then has to find which card is meant. | **Fixed:** one beacon pulse on the target rule (C03: once, never a loop, skipped under Static). If the active filter hides the target, the filter resets first. |
| U7 | **The toast has no elevation.** Its shadow token was undefined (D16), so it read as a flat chip floating over content. | **Fixed.** |
| U8 | **One preference, two patterns.** Motion is a radio fieldset in the gallery and a pill group in the observatory. Both now share one store (`shared.js` `motion`), so they stay in sync, but the two visual patterns remain. | **Open.** Recommend the pill group everywhere; it is the smaller and better-labelled of the two. |
| U9 | **The `/common` hero repeats the overview's grammar specimen word for word.** On the part every reader lands on, the second screen restates the first page. | **Open.** Recommend using that slot for the part's own summary: its rule count, what changed and its strongest MUST. |
| U10 | **Keyboard reading is linear.** A reviewer who reads 32 rules has to Tab through every link inside each card. | **Fixed:** `j` and `k` step through the visible rules, honouring the filter. The toast reports position as "C18 · 3 of 5". |

## 5. Accessibility

Accessibility is a hard gate in this repository. Every new interactive surface was built to the site's own rules, and two existing defects were S1 (D15, D19).

**New surfaces**

- **Command palette.** A native `<dialog>` (C15) with a visible title. The input is a `combobox` (`aria-controls`, `aria-autocomplete="list"`, `aria-expanded`, `aria-activedescendant`), results are a `listbox` of `group`s of `option`s, and a `status` region carries the result count. The palette has a 44 px close button. Escape closes it, and focus returns to the control that opened it. A press that starts inside the dialog and ends on the backdrop (a text-selection drag) does not close it. The trigger states its shortcuts with `aria-keyshortcuts`. The palette has `forced-colors` rules.
- **Filter toolbar.** A labelled `search` landmark. The field has `aria-describedby` pointing at a polite live count ("5 of 32 rules"). The Clear button (C13) is 44 px and returns focus to the field. The level pills use `aria-pressed`. The empty state offers a real reset button.
- **Match highlighting** uses the CSS Custom Highlight API. No `<mark>` elements are inserted into rule text, so assistive technology does not re-read changed DOM on every keystroke. The live count is the one announcement.
- **Change badges** carry visually hidden "since 2.3.0" text, so "New" is never announced without its reference point. The word diff uses `<ins>` and `<del>`, which screen readers can announce as insertions and deletions.
- **Filter status in the navigation:** the button is 44 px. After clearing, focus moves to the current navigation link rather than being dropped on `<body>` when the button hides.

**Existing surfaces fixed**

- D7: the toast is now a persistent live region.
- D19: the gradient chips are real buttons.
- D15 and D13: the Static tier now covers pseudo-elements and page transitions.
- The observatory dial now sets `aria-valuetext`, for example "Heading 042°, turn 18 degrees clockwise", rather than a bare number.

**Not verified in this pass:** a screen-reader run (VoiceOver or NVDA) of the palette and filter, and Windows High Contrast rendering of `::highlight(spec-match)`. Both are listed in §11.

## 6. Performance

The goal was to turn the JavaScript budget from a cliff back into a budget, without moving its number.

**Before:** one `assets/site.js` of 6,127 B gzip, loaded and parsed on all 42 routes, with 17 B of headroom against `jsGzipBytes: 6144`.

**After:** a small core plus feature modules, each imported only when its DOM hook exists. Sizes are gzip, measured the way `verify.js` measures them (`zlib.gzipSync`, default level).

| Module | Loads on | Bytes |
| --- | --- | --- |
| `site.js` + `shared.js` + `scroll-to-top.mjs` (core) | every page | **5,634** of 6,144 |
| `find.js` (word-start matching, rule IDs, beacon) | parts, and the palette | 804 |
| `spec-tools.js` | the five parts and their versioned copies | 4,887 |
| `workbench.js` | `/common` | 765 |
| `observatory.js` | `/` | 2,192 |
| `filmstrip.js` | gallery families | 1,281 |
| `palette.js` | on intent only (hover, focus or shortcut on the trigger) | 5,679 |

| Route | JS on load | Budget |
| --- | --- | --- |
| `/common` (heaviest) | 12,090 | 15,360 |
| other parts | 11,325 | 15,360 |
| `/` | 7,826 | 15,360 |
| gallery family | 6,915 | 15,360 |

- **Four budgets replace one, all enforced by `verify.js` from the generated files alone:** the core and its static imports (`jsGzipBytes`, unchanged at 6,144), each lazy module with its own imports, less anything the core already loads (`jsLazyModuleGzipBytes` 8,192), every route's real load set (`jsRouteGzipBytes` 15,360), and the search index (`searchIndexGzipBytes` 32,768; the latest index is 27,162). The check reads the `FEATURES` table in the built `site.js`, follows static imports, and fails on any published module that no route can reach.
- **Headroom is now 510 B in the core and 3,270 B on the heaviest route**, against 17 B before. The route budget was first set at 12 KiB during this pass. When the checklist feature brought `/common` to within 397 B of it, that was the same cliff again, so the budget is now anchored to the specification instead of to today's heaviest page: **half of P09's 30 KiB**. The site is a public web page, so P09 applies to it, and it stays a conforming example by a clear margin. The palette, the largest new feature, never counts against a route because it loads on intent (C32): hovering or focusing the trigger prefetches it unless Save-Data is on.
- **CSS:** `site.css` went from 15,526 to 17,641 B gzip for the palette, the filter, the change badges and the diff, against a 20,480 B budget. The colour swatches in token tables now set a `--swatch` custom property instead of a long inline `background` declaration. That saved about 1.9 KB of raw HTML on `/common`, enough to pay for the new badges and diffs: the page went from 80,613 to 80,089 B against a budget of 81,920.
- **No layout cost from search:** matches are painted with `CSS.highlights`, so typing never re-renders rule text, and the palette builds its DOM once and re-renders only the result list.
- **Not measured:** field Core Web Vitals, and lab INP while typing in the palette. The site has no RUM, and a local lab run would not be evidence for C23.

## 7. Spec content review

The authored 2.4.0 specification is strong: normative language is consistent, nearly every rule has a testable acceptance line, and rule IDs are treated as public contracts. The findings below concern how the specification describes itself and how changes are recorded.

| # | Finding | Severity | Action |
| --- | --- | --- | --- |
| S1 | **The agent skill gave the wrong delivery budgets.** `simt-design-skill.md`, the one file an agent reads start to finish, had a "Document budgets per route" row citing C23 with HTML ≤ 81,920 B, CSS ≤ 20,480 B and **JS ≤ 6,144 B**. Those are this documentation site's own budgets. The product budgets are P09 (web page: ≤ 30 KiB JS, ≤ 35 KiB CSS) and A11 (web app: ≤ 180 KiB JS, ≤ 50 KiB CSS). An agent following the skill would hold a web app to 6 KiB of JavaScript when A11 allows 180 KiB, a factor of 30. | S1 | **Fixed in the generator:** the row now quotes the first sentence of P09 and A11 from the specification itself, so it cannot drift. Applies to both published briefs (2.4.0 and 2.3.0). |
| S2 | **Delivery budgets exist only in prose.** P09 and A11 carry their numbers inside the requirement sentence, so a machine reader has to parse prose. `metrics.webVitals` already shows the right shape. | S2 | **Recommend for 2.5.0:** add `metrics.delivery.{webPage,webApp}` and interpolate it into P09, A11 and the skill, the way C23 interpolates `webVitals`. |
| S3 | **C02's acceptance line names the version number**: "Each implementation brief names version 2.4.0 …". So C02 is textually "revised" in every release although its meaning never changes. | S3 | The change detector ignores the release's own version string when comparing rules (verified: C02 is not reported). **Recommend:** reword it as "names the specification version it targets". |
| S4 | **"Revised" mixes editorial and normative changes.** The two revisions in 2.4.0 are both renames from the Cosmos migration: C22 `cosmos/.` → `design-spec/.` and W03 "Cosmos roles" → "Design roles". A reviewer cannot tell a rename from a tightened MUST without reading the diff. | S2 | The site now shows the word diff inline (§8.2), which makes this visible. **Recommend:** add `change: editorial \| normative` to the release record, so badges can distinguish them. |
| S5 | **What 2.4.0 adds is never stated on the page.** It adds ten rules (C28, C32, P12, P13, A14, A15, M15, M16, W13, W14), but that list lived only in the Markdown changelog. | S2 | **Fixed:** worked out at build time from stable IDs, and shown as badges, a status-strip summary ("2 new, 1 revised since 2.3.0") and a filter. |
| S6 | **The site broke its own rules** C06, C13 and C17 on its own pages (D1, D6, D13, D15), and published A14 (command palette) without ever demonstrating it. | S1 | **Fixed** (§3, §8.1). The site now conforms to each of these rules on its own pages. |
| S7 | **C32 (speculative readiness) had no worked example on the site.** | S3 | **Fixed:** the palette module and its index prefetch on hover or focus, skip prefetch under Save-Data, and load on first use. This is the pattern C32 describes. |

No normative rule text in `design-spec/versions/2.4.0` was changed in this pass. Rewording a published MUST is a release decision with its own record, so S2–S4 are recommendations for 2.5.0, not edits.

## 8. Creative and innovative enhancements

The idea behind this batch: **a specification site should behave like the reviewer's instrument, not like a brochure.** Everything below is built, verified in the browser and covered by `npm run check`.

### 8.1 "Search SIMT Design": a command palette that is also the A14 reference

A14 tells SIMT web apps to offer a command palette, so the site now has one built to the specification's own rules.

- **Open it from anywhere:** <kbd>⌘K</kbd> or <kbd>Ctrl K</kbd>, <kbd>/</kbd> outside a text field, or the header trigger. On mobile the trigger shrinks to a 44 px icon on the brand's row.
- **One index per published version** (`/search.json`, `/v/2.3.0/search.json`), generated from the same sources as the pages. It holds pages, sections, every rule with its acceptance line, components, tokens, downloads and actions. `verify.js` checks that every rule is present and that every URL and every `#anchor` it contains exists.
- **Ranking that follows how people type:** word-start matching ("ring" finds "focus ring" but not "layering"), title over meta over body, and an exact rule ID beats everything. `c5`, `C5` and `C05` all mean C05.
- **The empty query is a launchpad, not an empty box:** the parts, then "New and revised since 2.3.0", then actions.
- **Actions** sit behind `>`: switch the theme profile or motion tier, flip the direction, copy the page link, open the page as Markdown, go back to the top. The site's preferences become verbs.
- **A preview pane** shows the rule's requirement and acceptance before you commit (hidden below 900 px).
- **Keys:** <kbd>↵</kbd> opens, <kbd>⇧↵</kbd> copies the link, <kbd>⌘↵</kbd> opens in a new tab, and <kbd>↵</kbd> on a token copies `var(--token)`. A hit on the current page scrolls there, focuses the rule and fires its beacon without a reload.
- **Speculative readiness (C32) done right:** the module and index load on hover or focus of the trigger, never under Save-Data. A failed load is retried on the next open rather than cached as a failure (C16).

### 8.2 The specification shows its own history

Rules have stable IDs (C22) and two versions are published, so the build compares each rule with its previous release by ID, ignoring the release's own version string.

- **Badges:** "New" (cyan) and "Revised" (violet) sit beside the MUST/SHOULD level. Each carries hidden "since 2.3.0" text for screen readers.
- **Word-level diff:** "What changed since 2.3.0" opens an inline `<del>`/`<ins>` diff of the requirement and acceptance. It is an LCS over words, with context trimmed to four words on each side. For C22 it shows exactly `cosmos/.` → `design-spec/.`.
- **Changed since 2.3.0** is a filter pill with a count. The part's status strip links to it ("2 new, 1 revised since 2.3.0"), and the palette's default view lists the changed rules first.
- **The version picker keeps your place:** query, filter and `#rule` survive a version switch, because the IDs are stable.

### 8.3 A filter that behaves like a search engine and remembers

- Any number of words, all required, each matched at a word start. Rule IDs are normalized.
- Matches are painted with the **CSS Custom Highlight API**: no DOM is rewritten, nothing reflows, and assistive technology hears only the count.
- **Every filter is a URL** (`?q=motion&level=must&changed=1`), so "every MUST about motion" can be pasted into a ticket.
- **A dead end becomes a doorway.** No match gives a reason ("C03 is not part of this page") and one button: **Find C03 in every part** opens the palette with the query already typed, C03 first and previewed.
- **The sticky page nav follows the filter.** It dims sections with no matches, shows "Filtered: 5 of 32 rules", and offers **Show every rule**, which restores the page without losing the rule you were reading.

### 8.4 Review tooling: from a reading to a checklist in one click

- **Copy checklist** turns whatever the filter shows into a Markdown task list, ready for a pull request or design review:

  ```markdown
  Common foundations | SIMT Design Cosmos 2.4.0: 5 of 32 rules (“motion”, MUST only)

  - [ ] [C27 Gradient & glow grammar](https://design.simt.app/common#c27) · MUST — Every gradient and shadow in code resolves to a token name …
  - [ ] [C17 Three effective tiers](https://design.simt.app/common#c17) · MUST — Preference changes apply during the session. …
  ```

  The filter the reviewer built becomes the scope of the review, and each rule's acceptance line becomes its test. This is the bridge between "the spec says" and "the PR proves".
- **Rule IDs are citation buttons.** Click copies the canonical link (the publication URL, even from a preview build). <kbd>⇧</kbd>-click copies a citation: `[C17 Three effective tiers](…#c17) (SIMT Design Cosmos 2.4.0)`.
- **<kbd>j</kbd> and <kbd>k</kbd>** step through the visible rules, focusing each one and reporting "C18 · 3 of 5". The keys are ignored in fields and dialogs.
- **Arrival beacon:** a deep link pulses its rule once (C03), and never under Static.

### 8.5 The site as the first conforming implementation

- C06 theme choice, C13 Clear button, C15 native dialog, C17 tiers on pseudo-elements and page transitions, C20 logical properties in every partial, C32 prefetch on intent, A14 palette, P09 per-route JavaScript. Each one that was broken or missing is now demonstrated on the site's own pages.
- The motion tier now reaches **cross-document view transitions**: an inline head script skips them under Static and Reduced before the first frame.

### 8.6 Guards that keep it that way

New `verify.js` checks, each one able to catch a regression found in this review:

| Guard | Catches |
| --- | --- |
| Undefined custom property (bare `var(--x)` with no definition anywhere) | D16, a shadow that silently renders as nothing |
| Logical properties across every `.less` partial, not only the old monolith | D10, a guard silently switched off by a file split |
| Core, lazy-module and per-route JavaScript budgets, computed from the generated HTML | D9, the 17 B cliff |
| Unreachable client modules | Code that ships but that no route can run |
| Search index: version, every rule present, every URL and anchor resolvable, gzip budget | A palette result that leads to a 404 or a missing fragment |

### 8.7 Ideas not built, ranked by value for effort

1. **Pinned citations.** Copy `/v/2.4.0/common#c17` rather than `/common#c17`, so a citation in an old PR keeps meaning what it meant. Needs the versioned path for the latest edition in the page data.
2. **Compare any two versions** at `/v/2.3.0…2.4.0/common`: the same badges and diffs, between any pair of published versions.
3. **Conformance tracker:** tick checklist items on the page, keep the state in the URL (not storage, C21), and export the result with evidence links.
4. **Per-rule history** in the palette preview, for example "added in 2.4.0, revised in 2.5.0", built from the same diff.
5. **A `metrics.delivery` block** (S2), so budgets render as numbers in tables and the skill brief rather than as quoted prose.

## 9. What changed in this pass

All changes are in `design-site/`, plus two exclusions in `simt.json` and this document. No authored specification file in `design-spec/` was edited.

**Structure (no behaviour change, verified byte-identical at each step)**

- `styles/site.less` (3,491 lines) became an import index over 15 partials in `styles/site/`. Before any style was changed, the split compiled to CSS byte-identical to the original (88,576 B).
- `scripts/build.js` went from 1,328 to 982 lines. Rendering, schemas and structured data moved to `src/site/render.js`, `schemas.js` and `structured-data.js`. `node scripts/build.js --check` reported all 137 outputs identical after each extraction.
- One HTML escaper in `src/site/html.js` replaced three copies (D20).
- `client/site.js` (550 lines, one bundle) became a core (`site.js`, `shared.js`) plus `find.js`, `spec-tools.js`, `palette.js`, `observatory.js`, `filmstrip.js` and `workbench.js`, loaded per page hook (D9).

**Fixes:** D1–D3 and D5–D21 as described in §3. D4 is resolved by the navigation filter status instead of a sticky toolbar.

**Features:** the command palette and per-version search index, change badges and word diffs, the "Changed since" filter and status-strip summary, word-start AND matching with ID normalization, Custom Highlight painting, URL filter state, an empty state that hands its query to site-wide search, the navigation filter status with place-keeping Clear, Copy checklist, rule-ID link and citation copy using the canonical address, `j`/`k` rule stepping, the arrival beacon, and transitions that follow the motion tier.

**Specification surfaces:** the agent brief's delivery-budget row now quotes P09 and A11 (S1).

**Guards and budgets:** `verify.js` now checks undefined custom properties, logical properties across every partial, core, lazy and per-route JavaScript budgets, unreachable modules, and search index integrity. `product.js` adds `jsRouteGzipBytes` (15,360 B, half of P09), `jsLazyModuleGzipBytes` (8,192 B) and `searchIndexGzipBytes` (32,768 B). `jsGzipBytes` keeps its 6,144 B and now means the core.

**Tests:** new `scripts/site-features.test.js` (8 tests), wired into `npm run check` and runnable alone as `npm run test:site`. The tests cover:

- change detection, including that C02 is not reported
- the word diff's order and context trimming
- badges and the diff in the generated HTML
- the palette trigger and its per-version index on all 42 document shells
- that copy controls are real buttons (D19)
- the head script's transition handling (D13, D21)
- the agent brief's budget row (S1)
- both stylesheet guards, including a fixture that reproduces D16.

## 10. Evidence

Every command below ran against the final tree of this pass, after the last code change.

| Command | Result |
| --- | --- |
| `npm --prefix design-site run check` | `build.js --check`: 140 generated files verified. `build-assets.js --check`: 152 assets verified. `verify.js --built`: 42 routes (2 versioned), 90 rules, 140 deterministic outputs verified. `node --test` over five files: **37 tests, 37 pass, 0 fail, 0 skipped**. |
| `npm --prefix design-site run test:site` | 8 tests, 8 pass. |
| Internal link audit of `design-site/dist` (scratch script, not committed) | 44 HTML files, 1,820 internal links, **no problems**. This includes every `#anchor` and the new `?changed=1` links. |
| `simt check` | **0 `FILE-LINES` failures under `design-site/`**, against three before. The warnings that remain are listed in §11. |
| Browser, in-app Chromium 156, served from `dist/` | Palette: opens from the trigger and from site events, with ID lookup (`c5` → C05), actions (`> static`), prefilled queries and focus return. Filter: multi-word, IDs, empty state, cross-part handoff, URL restore, changed filter, nav Clear keeping the rule at the same screen position (113 px before and after). Copy checklist and citation output were captured by stubbing the clipboard. Light chip: Enter copies. Mobile 375×812: header 161 px, current part centred, no horizontal overflow. Daylight renders correctly. Static tier: 0 animating elements or pseudo-elements, page transition skipped without an error. Theme C06: explicit choices persist. |

Gzip sizes are measured as `verify.js` measures them (`zlib.gzipSync`, default level), and are listed in §6.

## 11. Residual risk and what was left alone

**Not verified**

- No screen-reader run (VoiceOver or NVDA) of the palette, the filter or the live regions. Their ARIA structure was checked by reading the DOM, not by listening.
- Windows High Contrast rendering of `::highlight(spec-match)` and the change badges.
- A real <kbd>/</kbd> or <kbd>⌘K</kbd> keypress. The automation's key events did not trigger the shortcut. The handler was reviewed and the trigger and site-event paths were exercised.
- The palette's failure path, an `import()` that fails offline. It is reviewed, not exercised: the failed import is forgotten and a toast explains it.
- Safari and Firefox were not tested. The Custom Highlight API and cross-document view transitions degrade to "no highlight" and "no transition", and both are feature-detected or CSS-only.
- Field Core Web Vitals (C23): the site has no RUM.

**Known residual issue**

- **D21 root cause.** The intermittent `ViewTransition opt-in disabled` abort was mitigated, not explained. If it comes back in real browsers, the next step is a `pagereveal` probe that logs `document.visibilityState`, `matchMedia('(prefers-reduced-motion)')` and the active stylesheet count at reveal time.

**Left alone deliberately**

- **Specification text.** S2–S4 are recommendations for 2.5.0. No rule in `design-spec/versions/2.4.0` was reworded.
- **U8 and U9**, the two motion-preference patterns and the repeated `/common` hero. These are design decisions for the owner, recorded with a recommendation.
- **Pre-existing `simt check` findings outside this change:**
  - `FILE-LINES` failures in `design-spec/snapshots/2.3.0/*`, `design-spec/upstream/…`, `design-spec/versions/2.4.0`, `scripts/` and `simt-font/sources`
  - `DRIFT` in `design-site/AGENTS.md`
  - `STALE-GENERATED-FIELD` on `simt.json` `$comment`
  - 11 `PLAN-MALFORMED-ROW` entries in `docs/plans/0001-shared-ui-extraction.md`
- **400-line review warnings** on files this pass touched or created: `client/palette.js` (414), `scripts/build.js` (982), `scripts/verify.js` (446), `src/site/product.js` (554), `styles/site/responsive.less` (470). Each is under the 1,000-line ceiling.
- **`.claude/launch.json`**, a local preview configuration, is untracked and not part of the commit.

**Verdict:** **APPROVE WITH RESIDUAL RISK.** The site is now stable against its own published rules, with C06, C13, C15, C17, A14 and C32 demonstrated, and with budgets that leave room to work. Every defect found is fixed or explicitly mitigated, and `npm run check` is green with 8 new behavioural tests. Not reviewed: assistive-technology output, forced-colors rendering of the new highlight and badges, Safari and Firefox, real hardware keyboard shortcuts, the palette's offline failure path, field performance, and the root cause of D21.
