# Plan 0002 — Design site living interface

Status: **complete**. All four waves are built (V01–V16). V15 and V16 shipped with SIMT Design 2.5.0, opened on 2026-12-11 as a delta over 2.4.0 (`0bce936`), which also closed review rows S02–S04.

## 1. Scope

- **Goal.** Make the SIMT Design site feel alive. Every press, keystroke, selection and navigation should be answered visibly, and the five profiles should read as five distinct atmospheres. All of it must hold to the specification the site publishes. The site is the first conforming implementation of SIMT Design, so every effect is one of the published motifs or light jobs, demonstrated where a reader can use it.
- **Surface.** `design-site/` only:
  - its Less styles and their compilation
  - the generated document shells
  - the client runtime
  - its verification guards and tests
- **Out of scope.** The published 2.4.0 specification. New choreography the specification does not yet name is proposed for 2.5.0 (lane `spec-2.5.0`), not shipped early.
- **Lanes.** `site` covers every implementation slice, ordered by wave because they share stylesheets. `spec-2.5.0` covers proposals for the next specification release.
- **Tier** is effort: S under an hour, M a few hours, L a day or more.
- **Files.** Each slice names the files it owns in the Files column and in its section. Leases and the overlap exclusion read them.

## 2. Decision basis

### 2.1 What "alive" means here

The specification answers this precisely, and that is what keeps the work from becoming decoration:

- **C31, one motif per state change.** "A change with no motif does not animate." There are nine published motifs, each with its own job, properties, duration and easing. Aliveness means every state change the reader causes is shown by the motif whose job it is. It does not mean more loops or more glow.
- **C18 and C17.** Only `transform` and `opacity` animate. Full, Reduced and Static reach the same final state: Reduced drops travel, and Static applies the result at once.
- **C27, the light grammar per profile.** Deep Space runs the whole grammar. Daylight keeps horizon and spectrum. Astronomy red and watch ambient run none. Only the hero's accretion disc moves; every other light is static. Light never carries status or selection.
- **C10, the surface budget.** At most one blur region per screen, at most 12px on the web. A header over imagery is at least 88% opaque and uses the highest surface role. Reading surfaces are opaque Hull.
- **C28 and P13.** Summary-to-detail morphs use view transitions. Scroll choreography is CSS on transform and opacity, and content stays visible without it.
- **P09.** A web page ships at most 30 KiB of JavaScript and 35 KiB of CSS gzip. The site is a web page.

### 2.2 What the audit found (2026-12-10, `main` at `ef59fe5`)

- **The site reaches no motif by name.** Two motion surfaces exist: the observatory's detent (close to `instrumentDetent`) and the 300 ms page crossfade (close to `routeChange`, but crossfade only, with no travel and the wrong duration). The other seven motifs appear nowhere, although C31 asks that every motif be reachable from at least one surface.
- **10 of the 15 transitions animate forbidden properties.** They animate `background`, `border-color`, `box-shadow` and `filter`. The observatory animates `padding` and `border-radius`, which are layout. The rule beacon animates `box-shadow`.
- **The header breaks C10 on three counts.** It blurs at 14px (the cap is 12px), it is 86% opaque (the floor is 88%), and it uses `--void` (the lowest surface) where C10 names the highest.
- **Interaction feedback is uneven.** The primary action dims on press through `filter`. Pills and links change colour with a 150 ms colour transition. Cards, chips and the palette's results do not respond to a press at all.
- **The styles sit at a cliff.** There is one `site.css` of 17,998 of 20,480 B gzip, loaded on every route. Any visual work would break it, although the home page uses only a fraction of the gallery's styles and the gallery none of the observatory's. Measured per rule: the observatory partial is fully used on `/` and nowhere else, the gallery partial only on gallery routes, and the palette partial only once the palette opens.

### 2.3 Governing records

- **ADR-002.** The style architecture (V01) is in this change's blast radius: the visual waves cannot land without it.
- **ADR-003 and ADR-006.** Each slice names its focused command. `npm --prefix design-site run check` runs at each commit, because it is the site's release gate.
- **ADR-010.** Commands go through the repository's own runner.
- **Specification changes are release decisions.** C31 says "a new choreography is added as a motif with its own job". So press feedback and theme-change choreography were proposed for 2.5.0 (V15, V16), and the site applied them instantly until that release opened.

## 3. Waves

| Wave | Slices |
| --- | --- |
| **0: foundation** | V01, V02, V03 |
| **1: motifs the site owes** | V04, V05, V06, V07, V08, V09, V10, V11 |
| **2: atmosphere and contact** | V12, V13, V14 |
| **3: specification proposals** | V15, V16 |

## 4. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V01 | Core and feature stylesheets in cascade layers, budgeted per route | site | L | `design-site/styles/site.less`, `design-site/styles/sheets/`, `design-site/styles/site/`, `design-site/src/site/stylesheets.js`, `design-site/scripts/build-assets.js`, `design-site/scripts/build.js`, `design-site/scripts/verify.js`, `design-site/src/site/product.js`, `design-site/client/palette.js` | — | Complete | `3c4e213` |
| V02 | Every transition spends only transform and opacity, guarded | site | M | `design-site/styles/site/`, `design-site/scripts/verify.js`, `design-site/scripts/site-features.test.js` | V01 | Complete | `b0bad99` |
| V03 | The header meets C10: 12px, at least 88% opaque, highest surface | site | S | `design-site/styles/site/chrome.less`, `design-site/styles/site/modes.less`, `design-site/scripts/site-features.test.js` | V01 | Complete | `b988714` |
| V04 | `routeChange`: pages depart and arrive, chrome holds still | site | M | `design-site/styles/site/motion.less`, `design-site/styles/site/modes.less`, `design-site/styles/site.less`, `design-site/styles/site/responsive/core.less`, `design-site/scripts/build.js`, `design-site/scripts/site-features.test.js` | V02 | Complete | `35526f8` |
| V05 | `spineAdvance`: the reading spine fills as the reader advances | site | M | `design-site/styles/site/spec.less`, `design-site/styles/site/chrome.less`, `design-site/styles/site/motion.less`, `design-site/styles/site/modes.less`, `design-site/styles/site/responsive/core.less`, `design-site/styles/site/responsive/part.less`, `design-site/client/spec-tools.js`, `design-site/scripts/verify.js`, `design-site/scripts/site-features.test.js` | V02 | Complete | `9bed047` |
| V06 | `listReveal`: filtered rules and palette results arrive in order | site | M | `design-site/styles/site/motion.less`, `design-site/client/find.js`, `design-site/client/spec-tools.js`, `design-site/client/palette.js`, `design-site/scripts/site-features.test.js` | V02 | Complete | `d00752c` |
| V07 | `targetAcquired`: selections and arrivals lock on | site | S | `design-site/styles/site/controls.less`, `design-site/styles/site/tools.less`, `design-site/styles/site/modes.less`, `design-site/client/shared.js`, `design-site/client/site.js`, `design-site/client/find.js`, `design-site/client/palette.js`, `design-site/client/spec-tools.js`, `design-site/scripts/site-features.test.js` | V02 | Complete | `f242aef` |
| V08 | `sheetRise`: the palette rises from its anchor and departs on its own curve | site | S | `design-site/styles/site/palette.less`, `design-site/styles/site/modes.less`, `design-site/scripts/site-features.test.js` | V01 | Complete | `7c015c5` |
| V09 | `apertureMorph`: a platform's specimen carries into its part | site | M | `design-site/styles/site/motion.less`, `design-site/src/design/gallery.js`, `design-site/scripts/site-features.test.js` | V04 | Complete | `b995421` |
| V10 | `horizonSweep`: the reading horizon, named and tier-correct | site | S | `design-site/styles/site/chrome.less`, `design-site/styles/site/modes.less`, `design-site/styles/site/spec.less`, `design-site/styles/site/controls.less`, `design-site/scripts/site-features.test.js` | V03 | Complete | `0f1f64a` |
| V11 | `dataStale` and `instrumentDetent`: the observatory reads honestly | site | S | `design-site/client/observatory.js`, `design-site/styles/site/observatory.less`, `design-site/styles/site/modes.less`, `design-site/scripts/site-features.test.js` | V02 | Complete | `6fb2d2a` |
| V12 | The root field and one nebula per screen, per profile | site | S | `design-site/styles/site/base.less`, `design-site/styles/site/modes.less`, `design-site/styles/site/observatory.less`, `design-site/scripts/site-features.test.js` | V01 | Complete | `a824900` |
| V13 | Contact: instant press depth on every control | site | M | `design-site/styles/site/controls.less`, `design-site/scripts/site-features.test.js` | V02 | Complete | `f6a8ad0` |
| V14 | Scroll-driven rule arrival (P13) | site | S | `design-site/styles/site/motion.less`, `design-site/scripts/site-features.test.js` | V06 | Complete | `691c269` |
| V15 | `contactPress`: a published motif for a press that lands | spec-2.5.0 | M | `design-spec/versions/2.5.0/motion.js`, `design-spec/versions/2.5.0/components.js`, `design-spec/tests/release.test.js`, `design-site/styles/site/controls.less`, `design-site/scripts/site-features.test.js` | V13 | Complete | `0bce936`, `e36eff3` |
| V16 | `profileShift`: a published motif for a profile change | spec-2.5.0 | M | `design-spec/versions/2.5.0/motion.js`, `design-site/client/shared.js`, `design-site/client/site.js`, `design-site/styles/site/motion.less`, `design-site/scripts/site-features.test.js`, `design-site/scripts/seo.test.js` | V04 | Complete | `0bce936`, `990296d`, `0935d7f` |

### V01 — Core and feature stylesheets in cascade layers, budgeted per route

The styles take the architecture the client already has: a small core every route loads, plus feature sheets that each route loads only when its document holds the feature. Measured per rule, the observatory's styles are used only on `/`, the gallery's only on gallery routes, and the palette's only once it opens. Yet every route downloads all of them. Each feature can now grow as rich as its own budget allows without taxing the routes that never show it.

**CSS Modules are not used.** They hash class names through a bundler, and this site has no bundler: it generates HTML from template strings. Its specimen class names are also documented markup that readers copy. The parts CSS Modules would give here, isolation and pay-for-what-you-use, come from three standard pieces instead:

- **Cascade layers.** Every sheet declares `@layer site, modes;` before any rule. Authored rules sit in `site`, and the tier blankets, forced colours, print and `:lang(ar)` overrides sit in `modes`, so the blankets win whatever combination of sheets a route loads. A layer per partial was rejected: a later layer beats a more specific rule in an earlier one, which would have changed rendering wherever a feature rule overrides a core rule by specificity. Within `site`, specificity and document order behave as they did in the one sheet.
- **A sheet table.** `src/site/stylesheets.js` names each sheet and the class hooks that pull it in; `styles/sheets/<name>.less` lists its partials. The generator links a sheet when a page's body holds one of its hooks as a class token. The verifier reads the same table, so a sheet nobody links, or a lazy sheet no client module fetches, fails the build.
- **Budgets at three levels.** The core keeps its published name, `cssGzipBytes`, at 10 KiB; each sheet is held to `cssSheetGzipBytes`, 8 KiB; each route's linked total to `cssRouteGzipBytes`, 20 KiB. The old 20 KiB ceiling on the one sheet now holds what a reader downloads per route, so no budget was raised.

Built sheets:

| Sheet | Loads on | Partials |
| --- | --- | --- |
| `site.css` (core) | every route | tokens, library, scroll-to-top, base, chrome (with the palette trigger), structure (breadcrumb, footer, tables, hero lede and actions), controls (pills, motion picker, toast), top light, modes, and the core's breakpoints |
| `stage.css` | the overview and the part heroes | hero, web and native specimens, payloads |
| `overview.css` | the overview | grammar, overview, observatory |
| `part.css` | the parts and their versions | spec, workbench, rule tools |
| `gallery.css` | the gallery and its families | gallery |
| `palette.css` | on intent, fetched by `palette.js` | palette |

`responsive.less` dissolved into `styles/site/responsive/<sheet>.less`, split per selector by the sheet that owns it, in the order the one sheet had them, so each sheet carries its own breakpoints.

**Accept.**

- **Layers.** The core declares the layer order before any rule, and no site sheet has an unlayered rule.
- **Links.** Every document links the core plus exactly the sheets whose hooks its body holds. No document links `palette.css`; `palette.js` fetches it with the module and opens the dialog once it has loaded.
- **No rendering change.** On `/`, `/common`, `/web-page`, `/web-app`, `/mobile-app`, `/watch-app`, `/gallery`, `/gallery/actions` and `/libraries`, the computed style of every element and of each `::before` and `::after` is identical before and after the split. This holds in Deep Space and Daylight, at 1366 px and 375 px.
- **Budgets.** The core is within `cssGzipBytes`, every sheet within `cssSheetGzipBytes`, and every route's linked total within `cssRouteGzipBytes`. There is no unreachable sheet.

**Files.** `design-site/styles/site.less`, `design-site/styles/sheets/`, `design-site/styles/site/`, `design-site/src/site/stylesheets.js`, `design-site/scripts/build-assets.js`, `design-site/scripts/build.js`, `design-site/scripts/verify.js`, `design-site/src/site/product.js`, `design-site/client/palette.js`

**Verify.** `npm --prefix design-site run check`, and `npm --prefix design-site run test:site` with a new test asserting that each route links only its sheets. For the computed-style comparison, the old `dist/` is served beside the new one and every element's computed style is hashed on both. That is a scratch harness, not a committed test.

### V02 — Every transition spends only transform and opacity, guarded

**Change.**

- **Colour changes snap.** Hover and selection colour changes on pills, links, chips and cards become instant. A state change with no motif does not animate (C31), and instant feedback is still feedback.
- **Fades use a layer.** Where a fade carries meaning, a pre-painted layer fades its `opacity` instead.
- **Observatory.** Its `padding` and `border-radius` transition is removed.
- **Rule beacon.** It becomes a ring drawn on a pseudo-element that scales and fades. That ring belongs to V07's `targetAcquired`.
- **The guard.** `motionPropertyViolations()` in `verify.js` reads every stylesheet and fails on any `transition`, `transition-property` or keyframe that spends a property other than `transform`, `translate`, `scale`, `rotate` or `opacity`. The only exceptions are the discrete `display` and `overlay` a dialog needs in order to animate out.

**Accept.** The guard returns nothing for the tree. A fixture with `transition: background-color 150ms` fails it.

**Left alone.** `web-ui/src/scroll-to-top.css`, which the core inlines, and `web-ui/src/styles.css` still transition colour. They are the published web library, outside this plan's site lane and outside the guard, which reads `design-site/styles/`. On the site, V03 overrides the scroll-to-top's blur and narrows its transition to `transform`; the library file itself is unchanged.

**Files.** `design-site/styles/site/`, `design-site/scripts/verify.js`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("stylesheet guards …", extended for motion properties), then `npm --prefix design-site run check`.

### V03 — The header meets C10: 12px, at least 88% opaque, highest surface

**Change.** The sticky header takes `--hull-highest` at 90% behind a 12px backdrop blur, falling back to `--hull` where a profile publishes no highest surface, as watch ambient does. It is the one blur region on any screen: the library's scroll-to-top, which blurred too, is given the opaque highest surface on the site. Where `backdrop-filter` is unsupported, under `prefers-reduced-transparency: reduce` and under forced colours, the header is opaque. The horizon line stays at the bottom edge.

**Built.** Reduced transparency replaced Save-Data as the opaque fallback. Save-Data is about bytes, and a blur costs none; the reader who asks for less transparency is the one the fallback protects.

**Accept.** On every route the header's computed `backdrop-filter` is at most `blur(12px)`, and its background alpha is at least 0.88 on the highest surface role. With `backdrop-filter` disabled, the header is opaque and every control stays legible. No other element on a page has a `backdrop-filter`.

**Files.** `design-site/styles/site/chrome.less`, `design-site/styles/site/modes.less`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("the header is the one blur region, at most 12px, over the highest surface (C10)"). In the browser, the header's computed styles in Deep Space, Daylight and Astronomy red, and a count of elements with a non-`none` `backdrop-filter` (one) on `/` with the palette open.

### V04 — `routeChange`: pages depart and arrive, chrome holds still

**Change.** The cross-document view transition becomes the published `routeChange` motif, replacing a 300 ms crossfade:

- **Full.** The outgoing page departs over the context duration (500 ms) on the departure curve, fading and lifting 12 px. The incoming page arrives on the arrival curve from 16 px below.
- **Chrome.** The header, which holds the part navigation, carries `view-transition-name: chrome`; its group and snapshots have no animation, so it holds still. The reader's frame never moves.
- **Back.** The head script adds the `back` type when the navigation returns to an earlier history entry, and the `-back` keyframes reverse the travel.
- **Reduced.** Opacity only, over 150 ms, with no travel. Before this slice Reduced skipped the transition entirely, which the motif does not ask for. System under the OS reduce setting does the same.
- **Static.** The head script skips the transition.

**Built.** The page is the `root` snapshot rather than a named `main`. A named `main` morphs its box between two pages of different heights, which is a size animation rather than a departure and an arrival. The head script also absorbs the transition's promise rejections and the `AbortError` Chromium raises when it skips a transition, so a skip never reaches the console.

**Accept.** Under Full, `::view-transition-old(root)` runs 500 ms on `--ease-exit` and `::view-transition-new(root)` runs 500 ms on the arrival curve. The header's group has no animation. Under Reduced, both run 150 ms on `opacity` only. Under Static, there is no transition and no console error.

**Residual.** Headless Chromium skips some cross-document transitions before `pagereveal`, in the build before this slice too. The page then arrives at once, with no error.

**Files.** `design-site/styles/site/motion.less`, `design-site/styles/site/modes.less`, `design-site/styles/site.less`, `design-site/styles/site/responsive/core.less`, `design-site/scripts/build.js`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("the page transition follows the site motion tier from the first frame"). Then a browser navigation under each tier, reading `document.getAnimations()` during `pagereveal`.

### V05 — `spineAdvance`: the reading spine fills as the reader advances

**Change.** Two spines show where the reader is, each advancing on the published motif:

- **Within a part.** The "On this page" list gets a rail with a stop per section. Its fill scales on `transform: scaleY()` to the current stop as the scroll-spy moves, and the stop's dot resolves in opacity. The fill ends on the stop's centre, read from the rail's own inset.
- **Across parts.** The current part in the platform navigation carries a 24 px marker with a `view-transition-name`. When the reader moves from Common to Web page, the marker travels from one tab to the next on transform, over the state duration, so the platform list reads as a spine with the reader on it.

**Built.** This slice set the Reduced tier model the later slices use. Reduced keeps `opacity`, `display` and `overlay` transitions at the feedback duration and drops every animation. A motif whose Reduced form is a keyframe names its own exception in `modes.less`. The filmstrip's exemption went with the old model. The motion guard strips `!important` before it reads a declaration. Below 900 px the rail is hidden. Below 640 px the marker carries no name, because the navigation scrolls there.

**Accept.**

- **Full.** The fill grows over 300 ms on `--ease-standard`, and the stop resolves.
- **Reduced.** The fill and the marker are placed at once, and the stop resolves in opacity over 150 ms.
- **Static.** The fill and the stop are set together.
- **Assistive technology.** The current link's `aria-current` is unchanged by the visual.

**Files.** `design-site/styles/site/spec.less`, `design-site/styles/site/chrome.less`, `design-site/styles/site/motion.less`, `design-site/styles/site/modes.less`, `design-site/styles/site/responsive/core.less`, `design-site/styles/site/responsive/part.less`, `design-site/client/spec-tools.js`, `design-site/scripts/verify.js`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("spineAdvance: …", "Reduced keeps opacity at the feedback duration and Static keeps nothing (C17)"). In the browser on `/common`, scroll to the fifth of 14 sections: the fill's computed transform is `scaleY(0.3077)` and ends 0 px from that stop's centre in every tier. No `scroll` listener is added (the existing `IntersectionObserver` and a `ResizeObserver` drive it). At 375 px no route overflows.

### V06 — `listReveal`: filtered rules and palette results arrive in order

**Change.** When a filter changes, the rules that come back into view arrive along a short arc. The inline offset (12 px, `translate`) runs on the arrival curve and the block offset (8 px, `transform`) on the standard curve, so the path bends. Each arrival starts 8.6 ms after the one above it and travels for 90 ms, so a set of eight lands within the 150 ms feedback budget. The palette's results do the same on each new query, for results not already listed since it opened. Only the first eight move.

The mechanism is `@starting-style` on items marked `data-reveal` by the code that just showed them. Nothing animates on page load, including the filter restored from the URL, and nothing runs after the last item.

**Built.** Arrivals count from the reading position: from the toolbar while it is on screen, otherwise from the first rule in view. The first build marked rules below the fold while nothing in view moved. The shared `reveal()` lives in `find.js`, which both the filter and the palette already load.

**Accept.**

- **Full.** Stagger × count ≤ 150 ms, and `transform`, `translate` and `opacity` only.
- **Reduced.** Opacity only, within 150 ms.
- **Static.** Present at once, in final order.
- **Find in page.** Find-in-page and keyboard focus reach an arriving item immediately.

**Files.** `design-site/styles/site/motion.less`, `design-site/client/find.js`, `design-site/client/spec-tools.js`, `design-site/client/palette.js`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("listReveal: …"). In the browser: open the palette and type a query (8 arrivals, last end at 150 ms); on `/common`, filter for "motion" and read every marked rule settle at opacity 1.

### V07 — `targetAcquired`: selections and arrivals lock on

**Change.**

- **Selection.** Pressing a profile, motion tier, rule level or direction pill that was not already pressed locks on. A 1 px gold ring scales from 0.9 past its resting size to 1.08 and settles while its opacity resolves, over 300 ms on the arrival curve. Selection is still carried by the pill's fill and `aria-pressed`, never by the ring alone (C27).
- **Arrival.** A deep-linked or searched-for rule is acquired the same way, from 0.97 to 1.012. The 1.2 s `box-shadow` beacon is gone. The rule keeps the rim border as the page's focal surface for as long as it is the `:target`. That is the rim's job in C27, and it is static.

Nothing is acquired at page load or on a re-press, because the motif's trigger is a change the reader caused.

**Built.** `acquire()` lives in `client/shared.js`, in the core, and replaces `find.js`'s `beacon`. Importing `find.js` into the core took the core client to 7,162 of 6,144 bytes. The rim is `.rule:target::before` in `tools.less`. Reduced resolves the ring in place in opacity over 150 ms (`modes.less`). Under Static `acquire()` returns before adding the class.

**Accept.**

- **Full.** 300 ms, `transform` and `opacity` only.
- **Reduced.** Opacity only, 150 ms, with the ring already at rest.
- **Static.** No ring.
- **Light per profile.** The resting rim resolves to the flat role colour in Daylight, Astronomy red and watch ambient (C27).

**Files.** `design-site/styles/site/controls.less`, `design-site/styles/site/tools.less`, `design-site/styles/site/modes.less`, `design-site/client/shared.js`, `design-site/client/site.js`, `design-site/client/find.js`, `design-site/client/palette.js`, `design-site/client/spec-tools.js`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("targetAcquired: …"). In the browser: press Astronomy in the observatory and read the ring's animation; open `/common#c22` and read the ring and the rim at rest.

### V08 — `sheetRise`: the palette rises from its anchor and departs on its own curve

**Change.** The palette is a sheet anchored to the top edge:

- **Open.** Its scrim and surface travel together over 300 ms on the arrival curve, the surface from 16 px above.
- **Close.** They leave on the departure curve. Before this slice both directions used the entrance curve, and the scrim popped.
- **Close control.** It sits inside the surface and resolves with it, never after it.

The exit animates through `transition-behavior: allow-discrete` on `display` and `overlay`, which is the one discrete exception V02's guard allows.

**Built.** Static still faded the scrim, because no tier blanket matched `::backdrop`; the Static and Reduced blankets now name it. The transition lists `opacity`, `display` and `overlay` first, in the order the Reduced blanket keeps them: a narrowed `transition-property` pairs with the declared timings by position, and in the other order the dialog closed at once under Reduced.

**Accept.**

- **Full.** Open uses the arrival curve, close uses `--ease-exit`, and both take 300 ms. The dialog stays displayed until it has left.
- **Reduced.** The scrim and the surface resolve in opacity over 150 ms in both directions, and the surface is at its resting offset.
- **Static.** It is presented at rest, still dismissible, and Escape returns focus to the opener.

**Files.** `design-site/styles/site/palette.less`, `design-site/styles/site/modes.less`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("sheetRise: …"). In the browser: open and close the palette under each tier, reading the running transitions of the `dialog` and its `::backdrop`.

### V09 — `apertureMorph`: a platform's specimen carries into its part

**Change.** The overview presents each platform with its specimen, and each part opens with the same specimen. Following a platform's link now carries that specimen into the part's hero as the single focal anchor (C28), while the rest of the page runs `routeChange` around it. A gallery family card's title carries into its family page's heading the same way. Going back reverses the morph on the departure curve.

**Built.** The names are static rather than set by the head script on `pageswap`. Each overview specimen has its own name (`aperture-web-page` and so on), and so does each family card, through an inline `--aperture` custom property. The part hero and the family heading carry the matching name. All of them share the `aperture` view-transition class. An anchor with no counterpart on the other page departs or arrives with the page. This costs the head script no bytes, which matters because `/v/2.4.0/common` had 33 bytes of HTML budget left, and it works in both directions without script. The names exist only in the Full tier.

**Accept.** Each page holds one anchor per name. Under Full the matched group runs 300 ms on the arrival curve, and on the departure curve going back. Under Reduced no anchor is named, and the page resolves in opacity with everything else. Under Static there is no transition. The specimen is interactive the moment the page is revealed.

**Files.** `design-site/styles/site/motion.less`, `design-site/src/design/gallery.js`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("apertureMorph: …"). In the browser: `/` → `/web-app` and back, and `/gallery` → `/gallery/actions` and back, reading the `aperture` groups during `pagereveal` in each tier.

### V10 — `horizonSweep`: the reading horizon, named and tier-correct

**Observed.** The header's reading-progress band was switched off under Reduced and Static. That removed information: the motif says Reduced and Static place the band at its final position. A scroll-linked band has no tween to remove, because it is always at the reading's position.

**Change.** The band shows in every tier, on the scroll timeline where supported; the tier blankets name it as their exception. Where scroll timelines are unsupported, it is absent rather than wrong. It carries the spectrum, the brand signature, in Deep Space and Daylight, and resolves to the flat accent elsewhere.

**Built.** Watch ambient publishes no ember, gold or accent, so the band, the reading spine, the part marker and the acquired ring were transparent there. Each now falls back to `--ink`.

**Accept.** Under Full, Reduced and Static, the band's `transform` equals the scroll fraction. No `scroll` listener exists. Removing the band changes no available task.

**Files.** `design-site/styles/site/chrome.less`, `design-site/styles/site/modes.less`, `design-site/styles/site/spec.less`, `design-site/styles/site/controls.less`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("horizonSweep: …"). In the browser: scroll `/common` partway under each tier and profile and compare the band's `scaleX` with the scroll fraction (both 0.315 in all four).

### V11 — `dataStale` and `instrumentDetent`: the observatory reads honestly

**Change.**

- **`dataStale`.** The observatory's heading reading is a simulated live reading. After 30 s without input, it dims over 150 ms and gains a "Stale · 30 s" label. The label is inserted, not faded in, and is the one new element. Any input refreshes it. That gives the last unreached motif a real surface.
- **`instrumentDetent`.** The detent keyframe uses the published pulse, 1.0 → 1.06 → 1.0 over the feedback duration, instead of 1.12. Under Reduced the lock resolves in opacity with no scale.

**Built.** The dim is 0.75, not 0.6. The reading stays essential text, and at 0.6 it fell to 3.46:1 over the dial in Astronomy red. At 0.75 its lowest contrast is 4.92:1, in Astronomy red; it is 10.46:1 in Deep Space, 7.23:1 in Daylight and 5.72:1 in watch ambient. The label, not the dim, says that the reading is stale.

**Accept.** `dataStale` animates `opacity` only and runs once, never on an interval. Under Static the reading is presented dimmed with its label. The heading's `aria-valuetext` gains "stale reading" while stale. The detent peaks at `scale(1.06)` and runs 150 ms.

**Files.** `design-site/client/observatory.js`, `design-site/styles/site/observatory.less`, `design-site/styles/site/modes.less`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("dataStale and instrumentDetent: …"). In the browser on `/` with a fake clock: fresh at 29 s, stale at 30 s with the label and value text, and refreshed by input, under each tier.

### V12 — The root field and one nebula per screen, per profile

**Observed.** The body painted `--gradient-field` over the first 1200 px of the document and flat `--void` below it, so long parts lost their depth after the first screen. On `/`, the hero's nebula and the observatory dial stage's nebula met in one viewport from 500 to 800 px of scroll, though C27 gives the nebula one atmospheric field.

**Change.** The field moves to one fixed layer behind the page (`html::before`), so every viewport keeps its depth and scrolling moves content over it without repainting it. The body is left unpainted so the layer shows. Deep Space gets its warm radial depth. Daylight, Astronomy red and watch ambient resolve the token to `none` and stay flat, which is what C27 asks. Print and forced colours drop the layer. The dial stage is the instrument's own screen, so it takes the field, as the studio stage beside it already did.

**Accept.** In Deep Space the root layer's computed `background-image` is the field gradient; in the other profiles it is `none`. At every 100 px scroll step of `/`, `/common` and `/web-app` at 1366×900, at most one site nebula intersects the viewport. Specimens and token swatches depict other surfaces and are not counted.

**Files.** `design-site/styles/site/base.less`, `design-site/styles/site/modes.less`, `design-site/styles/site/observatory.less`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("the root field is one fixed layer, …"). In the browser: a scripted scroll that counts nebula-painted elements intersecting the viewport at each step, in each profile.

### V13 — Contact: instant press depth on every control

**Change.** Every control answers contact within the frame it is touched:

- **Buttons, pills, header controls, gallery family cards and text links.** They sink 1 px and give 2% of their size on `:active`.
- **The primary action.** It also drops its action shadow on press.
- **Palette options.** They give 1% of their size and do not move, because their list arrives on `translate` (V06). Their hover is the pointer selection they already had.

These changes are instant, not animated. A press has no published motif (V15 proposes one), and C31 says a change with no motif does not animate. Instant contact is what native controls do, and it is the most responsive answer possible.

**Built.** The press is written in the individual `scale` and `translate` properties, never `transform`, so it never meets a transition another rule sets on `transform`. Depth also survives forced colours, which swap paint but not geometry. Gallery component cards (`.gallery-card`) and platform features are articles, not controls; the links and buttons inside them take the press. The library's scroll-to-top keeps the press its own stylesheet gives it.

**Accept.** Every `button`, `.pill`, family card link and `[role="option"]` has a distinct `:active` state. No stylesheet transitions `scale`, and only the arrivals, the toast and the palette sheet transition `translate`, none of them pressable. Forced colours keep a visible pressed state.

**Files.** `design-site/styles/site/controls.less`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("contact: …"). In the browser, with the mouse held on each control, its computed `scale` and `translate` and the transitions on them, under Full, Static and forced colours.

### V14 — Scroll-driven rule arrival (P13)

**Change.** In the Full tier, each rule card arrives as it enters the viewport, on `animation-timeline: view()`. It spends `listReveal`'s opacity and block travel (16 px) on the arrival curve, over the first 40% of its entry range. Without scroll timelines, in print, and under Reduced and Static, every rule is present at full opacity from the start. Find-in-page and anchors land on visible content.

**Built.** The inline travel is left out: a reader scrolling moves along the block axis, and the card arrives with them rather than across them. A rule a filter is revealing (`data-reveal`) arrives on V06's transition instead, so the two never meet. Every card is fully in view at the end of the page, so none can be left faint.

**Open question for 2.5.0.** P13 and C31 did not say how a motif's duration maps onto a scroll range. This slice maps `listReveal`'s feedback duration to the first 40% of the entry range. 2.5.0 publishes that mapping in P13 (`0bce936`).

**Accept.** With `animation-timeline` unsupported, or under Reduced or Static, no rule's computed opacity is below 1 at any scroll position. In Full the only animated properties are `transform` and `opacity`, and no rule with 45% or more of itself in view is below opacity 1.

**Files.** `design-site/styles/site/motion.less`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("rule arrival: …"). In the browser: scroll `/common` in 300 px steps under each tier, reading every rule's computed opacity and animated properties, then at `#c27` and under print.

### V15 — `contactPress`: a published motif for a press that lands

**Change.** SIMT Design 2.5.0 adds a tenth motif. Its job: "Confirm that a press landed before its result arrives."
- **Trigger.** A pointer, touch or key presses an enabled control.
- **Steps.** Contact sinks the control by the published depth (98% scale, 1 px or 1 dp along the block axis) in the frame the press lands. Release returns it to rest. When the press commits, the result's own motif takes over.
- **Timing and tiers.** `transform` only, over the feedback duration, on the standard curve. Full sinks at once and returns over feedback. Reduced and Static apply and clear the depth at once.
- **Platforms.** CSS `:active` with the individual transform properties; Compose `collectIsPressedAsState` driving `graphicsLayer`; Wear the same depth on a tap.

The primary, secondary and destructive actions name `contactPress` in the component registry instead of `targetAcquired`, which stays with the target marker and the watch action capsule.

**Built.** The site keeps V13's depth and adds the release: the resting rule transitions `scale` and `translate` over feedback, and `:active` zeroes the duration, so contact is instant and only the return travels. A sink that eased in would still be arriving after a quick tap had let go. Reduced keeps the depth without travel because its blanket keeps only opacity, which is the motif's Reduced form.

**Accept.** `motion.json` publishes `contactPress` with a timing row in the parity fixture, and the actions resolve to it. In Full every pressable control sinks to 0.98 on the next frame and returns over the feedback duration. Reduced, OS reduce and Static apply and clear the depth with no frame in between.

**Files.** `design-spec/versions/2.5.0/motion.js`, `design-spec/versions/2.5.0/components.js`, `design-spec/tests/release.test.js`, `design-site/styles/site/controls.less`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-spec run check` and `npm --prefix design-site run check` ("contactPress: …"). In the browser, hold and release the primary action, a pill, the header download, a family card and a text link in each tier and under forced colours, sampling `scale` every frame.

**Residual.** Hover still snaps: it is not a press, and no motif names it.

### V16 — `profileShift`: a published motif for a profile change

**Change.** SIMT Design 2.5.0 adds an eleventh motif. Its job: "Show that the whole surface changed profile as one decision."
- **Trigger.** The person chooses a theme profile, or the system scheme changes while they follow it.
- **Steps.** The surface in its new profile resolves over the old one in opacity, from the root, as one layer. Nothing travels; focus, selection and scroll stay put.
- **Timing and tiers.** `opacity` only, on the standard curve. Full cross-resolves over the state duration, Reduced within the feedback duration, Static at once.

On the web it is a same-document view transition around the profile attribute. A circular reveal from the pressed control was rejected (§5), because it needs `clip-path`.

**Built.** `theme.set` in `shared.js` runs the attribute change and its listeners inside the transition's update. The old snapshot is therefore the old profile, and no pill or select shows the new choice on the old surface. While a shift runs, every element and pseudo-element gives up its view-transition name, so the header and the part marker change with the page instead of ahead of it. The two root images blend additively, so the page never dips through a half-transparent frame. Reduced and System under OS reduce take the route's opacity resolve from the modes layer. Static, an unchanged effective profile and a browser without same-document transitions apply the change at once. A shift interrupted by the next choice is skipped, and its rejected `ready` promise is handled. The wiring cost the core client 435 bytes, and the core stood 17 bytes under its ceiling. The web library's scroll-to-top module, 1,347 bytes, was in that core although its control renders hidden until the reader scrolls a fifth of the page. It now loads on the first scroll, or at once on a page that opens scrolled (`990296d`).

**Accept.** The pills, the header select and the palette's profile commands run `profileShift`. In Full only the root animates, for 300 ms; in Reduced and under OS reduce, for 150 ms; in Static nothing does. A fast double change ends on the last choice with no console error.

**Files.** `design-spec/versions/2.5.0/motion.js`, `design-site/client/shared.js`, `design-site/client/site.js`, `design-site/styles/site/motion.less`, `design-site/scripts/site-features.test.js`, `design-site/scripts/seo.test.js`

**Verify.** `npm --prefix design-site run check` ("profileShift: …" and the scroll-to-top test in `seo.test.js`). In the browser, read every view-transition animation while switching profile from the pills and the select in each tier, then switch twice within one frame.

**Residual.** A change of the system scheme while the reader follows it still snaps. The browser applies the media query before any script hears of it, so there is no old snapshot to resolve from.

## 5. Rejected ideas

Each was considered for "more alive" and declined against a published rule, so the next reviewer does not re-propose it.

| Idea | Why not |
| --- | --- |
| Pointer-tracked rim or spotlight on cards | C27: only the hero's accretion disc moves; every other light is static. |
| Drifting nebula, aurora or animated haze | C10 forbids animated haze. C27 allows one ambient motion per hero. |
| Glass cards with backdrop blur | C10: reading surfaces are opaque Hull, with one blur region per screen. |
| Gradient-filled headlines | C27: text never takes a gradient fill. |
| Pointer or scroll parallax on the starfield | C11 allows one whole-layer drift every 90–160 s at most. C18 forbids parallax-dependent meaning. |
| Circular clip-path theme reveal | C18: transitional UI animates `transform` and `opacity` only. V16 is the conforming alternative. |
| A pulsing call to action | C18 forbids attention-pulsing CTAs. |
| Confetti or bursts on copy | C01: task before spectacle. The toast and the copied control's state already confirm. |
| Magnetic buttons that follow the cursor | Movement without a state change has no motif (C31). |
| Fading hover colours | C31: no motif. `contactPress` (V15) answers a press, not a hover, so hover stays instant. |

## 6. Budget ledger

Gzip bytes at level 9, against `cssGzipBytes` (core, 10,240), `cssSheetGzipBytes` (8,192) and `cssRouteGzipBytes` (20,480). Before V01 every route paid 17,998 for one sheet.

| After | Core | Stage | Overview | Part | Gallery | Palette | `/` | Parts | Gallery | Libraries |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| V02 `b0bad99` | 8,495 | 4,055 | 3,298 | 2,870 | 1,541 | 1,922 | 15,848 | 15,420 | 10,036 | 8,495 |
| V14 `691c269` | 9,674 | 4,055 | 3,333 | 3,090 | 1,541 | 1,966 | 17,062 | 16,819 | 11,215 | 9,674 |
| V16 `0935d7f` | 9,753 | 4,055 | 3,333 | 3,118 | 1,541 | 1,966 | 17,141 | 16,926 | 11,294 | 9,753 |

After V14 the client stands at 4,780 of `jsGzipBytes` 6,144 for the core (`site.js` 3,036, `shared.js` 1,744), 11,385 of `jsRouteGzipBytes` 15,360 on a part, and 6,081 of `jsLazyModuleGzipBytes` 8,192 for the palette. `/v/2.4.0/common` is 81,887 of `htmlBytesPerRoute` 81,920 bytes. V04's head script took that margin to 33 bytes, which is why V09 names its anchors in CSS rather than in that script.

After V16 the core client is 5,251 of 6,144 (`site.js` 3,212, `shared.js` 2,039). The scroll-to-top module (1,347) now loads on the first scroll and is held to the lazy-module budget. A part route carries 11,856 of 15,360 and the palette 6,082 of 8,192. **Correction:** the V14 core figure above, 4,780, left out that library module. Measured the way `verify.js` measures it, the V14 core was 6,127, again 17 bytes under the ceiling.

2.5.0 made `/` the 2.5.0 release, so `/common` is 80,334 of 81,920 bytes, `/v/2.5.0/common` 80,820 and `/v/2.4.0/common` 80,492. Table swatches find their style by position rather than by a class on each, which saved about 1.3 KB per common page (`0bce936`).
