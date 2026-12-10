# Plan 0002 — Design site living interface

Status: **in progress**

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
- **Specification changes are release decisions.** C31 says "a new choreography is added as a motif with its own job". So press feedback and theme-change choreography are proposed for 2.5.0 (V15, V16). Until then the site applies them instantly, which is conforming.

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
| V03 | The header meets C10: 12px, at least 88% opaque, highest surface | site | S | `design-site/styles/site/chrome.less` | V01 | Queued | — |
| V04 | `routeChange`: pages depart and arrive, chrome holds still | site | M | `design-site/styles/site/motion.less`, `design-site/scripts/build.js` | V02 | Queued | — |
| V05 | `spineAdvance`: the reading spine fills as the reader advances | site | M | `design-site/styles/site/spec.less`, `design-site/styles/site/chrome.less`, `design-site/client/spec-tools.js`, `design-site/scripts/build.js` | V02 | Queued | — |
| V06 | `listReveal`: filtered rules and palette results arrive in order | site | M | `design-site/styles/site/tools.less`, `design-site/styles/site/palette.less`, `design-site/client/spec-tools.js`, `design-site/client/palette.js` | V02 | Queued | — |
| V07 | `targetAcquired`: selections and arrivals lock on | site | S | `design-site/styles/site/controls.less`, `design-site/styles/site/tools.less`, `design-site/client/site.js`, `design-site/client/find.js` | V02 | Queued | — |
| V08 | `sheetRise`: the palette rises from its anchor and departs on its own curve | site | S | `design-site/styles/site/palette.less` | V01 | Queued | — |
| V09 | `apertureMorph`: a platform's specimen carries into its part | site | M | `design-site/styles/site/motion.less`, `design-site/scripts/build.js` | V04 | Queued | — |
| V10 | `horizonSweep`: the reading horizon, named and tier-correct | site | S | `design-site/styles/site/chrome.less` | V03 | Queued | — |
| V11 | `dataStale` and `instrumentDetent`: the observatory reads honestly | site | S | `design-site/client/observatory.js`, `design-site/styles/site/observatory.less` | V02 | Queued | — |
| V12 | The root field and one nebula per screen, per profile | site | S | `design-site/styles/site/base.less` | V01 | Queued | — |
| V13 | Contact: instant press depth and opacity light layers | site | M | `design-site/styles/site/controls.less`, `design-site/styles/site/base.less` | V02 | Queued | — |
| V14 | Scroll-driven rule arrival (P13) | site | S | `design-site/styles/site/motion.less` | V06 | Queued | — |
| V15 | Propose `contactPress`: a motif for a press that lands | spec-2.5.0 | M | `design-spec/versions/2.4.0/specification.js` | — | Queued | — |
| V16 | Propose `profileShift`: a motif for a profile change | spec-2.5.0 | M | `design-spec/versions/2.4.0/specification.js` | — | Queued | — |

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

**Left alone.** `web-ui/src/scroll-to-top.css`, which the core inlines, and `web-ui/src/styles.css` still transition colour. They are the published web library, outside this plan's site lane and outside the guard, which reads `design-site/styles/`.

**Files.** `design-site/styles/site/`, `design-site/scripts/verify.js`, `design-site/scripts/site-features.test.js`

**Verify.** `npm --prefix design-site run test:site` ("stylesheet guards …", extended for motion properties), then `npm --prefix design-site run check`.

### V03 — The header meets C10: 12px, at least 88% opaque, highest surface

**Change.** The sticky header takes `--hull-highest` at 90%, behind a 12px backdrop blur. It is the one blur region on any screen. Where `backdrop-filter` is unsupported, under forced colours, and under Save-Data, it falls back to the opaque surface. The horizon line stays at the bottom edge.

**Accept.** On every route the header's computed `backdrop-filter` is at most `blur(12px)`, and its background alpha is at least 0.88 on the highest surface role. With `backdrop-filter` disabled, the header is opaque and every control stays legible. No other element on a page has a `backdrop-filter`.

**Files.** `design-site/styles/site/chrome.less`

**Verify.** `npm --prefix design-site run check`. In the browser, the header's computed styles in Deep Space, Daylight and Astronomy red, and a count of elements with a non-`none` `backdrop-filter` (one) on `/` with the palette open.

### V04 — `routeChange`: pages depart and arrive, chrome holds still

**Change.** The cross-document view transition becomes the published `routeChange` motif, replacing a 300 ms crossfade:

- **Full.** The outgoing `main` departs over the context duration (500 ms) on the departure curve, fading and lifting 12 px. The incoming `main` arrives on the arrival curve from 16 px below.
- **Chrome.** The header and the part navigation carry a `view-transition-name`, so they hold still instead of crossfading. The reader's frame never moves.
- **Reduced.** Opacity only, over 150 ms, with no travel. Today Reduced skips the transition entirely, which the motif does not ask for.
- **Static.** The head script skips the transition, as it does today.

**Accept.** Under Full, `::view-transition-old(main)` runs 500 ms on `--ease-exit` and `::view-transition-new(main)` runs 500 ms on an arrival curve. The header's group has no animation. Under Reduced, both run at most 150 ms on `opacity` only. Under Static, there is no transition and no console error.

**Files.** `design-site/styles/site/motion.less`, `design-site/scripts/build.js`

**Verify.** `npm --prefix design-site run test:site` ("the page transition follows the site motion tier…", extended so Reduced keeps the transition and Static skips it). Then a browser navigation under each tier, reading `document.getAnimations()` during `pagereveal`.

### V05 — `spineAdvance`: the reading spine fills as the reader advances

**Change.** Two spines show where the reader is, each advancing on the published motif:

- **Within a part.** The "On this page" list gets a connector line. Its fill scales on `transform: scaleY()` to the current section as the scroll-spy moves, and the outgoing and incoming items cross-resolve in opacity.
- **Across parts.** The current part in the platform navigation carries a marker with a `view-transition-name`. When the reader moves from Common to Web page, the marker travels from one tab to the next, so the platform list reads as a spine with the reader on it.

**Accept.**

- **Full.** The connector grows over 300 ms on `--ease-standard`, and the steps cross-resolve.
- **Reduced.** The connector is placed at its final length, and the steps cross-resolve in opacity over 150 ms.
- **Static.** The connector and the step are set together.
- **Assistive technology.** The current link's `aria-current` is unchanged by the visual.

**Files.** `design-site/styles/site/spec.less`, `design-site/styles/site/chrome.less`, `design-site/client/spec-tools.js`, `design-site/scripts/build.js`

**Verify.** `npm --prefix design-site run test:site`. In the browser on `/common`, scroll from section 1 to section 5: the connector's computed transform reaches `scaleY(0.5)` for 5 of 10, the motion tier is respected, and no `scroll` listener is added (the existing `IntersectionObserver` drives it).

### V06 — `listReveal`: filtered rules and palette results arrive in order

**Change.** When a filter changes, the rules that come back into view arrive along a short arc. The vertical offset and the horizontal offset use different curves, so the path bends. Each arrival is offset from the one above it, and the whole set lands within the 150 ms feedback budget. The palette's results do the same on each new query. Only the first eight in view move, because nothing below the fold needs to.

The mechanism is `@starting-style` on items marked `data-reveal` by the code that just showed them. Nothing animates on page load, and nothing runs after the last item.

**Accept.**

- **Full.** Stagger × count ≤ 150 ms, and `transform` and `opacity` only.
- **Reduced.** Opacity only, staggered, within 150 ms.
- **Static.** Present at once, in final order.
- **Find in page.** Find-in-page and keyboard focus reach an arriving item immediately.

**Files.** `design-site/styles/site/tools.less`, `design-site/styles/site/palette.less`, `design-site/client/spec-tools.js`, `design-site/client/palette.js`

**Verify.** `npm --prefix design-site run test:site`. In the browser: `/common`, type "motion", and read `getAnimations()` on the visible rules (≤ 8 transitions, last end ≤ 150 ms).

### V07 — `targetAcquired`: selections and arrivals lock on

**Change.**

- **Selection.** Selecting a profile, a motion tier, a rule level or a direction pill locks on. A ring scales past its resting size and settles while its opacity resolves, over 300 ms on the arrival curve. Selection is still carried by the pill's fill and `aria-pressed`, never by the ring alone (C27).
- **Arrival.** A deep-linked or searched-for rule is acquired the same way. The 1.2 s `box-shadow` beacon becomes the motif's ring on a pseudo-element. The rule then keeps the rim border as the page's focal surface for as long as it is the `:target`. That is the rim's job in C27, and it is static.

Nothing is acquired at page load, because the motif's trigger is a change the reader caused.

**Accept.**

- **Full.** 300 ms, `transform` and `opacity` only.
- **Reduced.** Opacity only, 150 ms, with the ring already at rest.
- **Static.** The ring settles at once.
- **Light per profile.** The resting rim resolves to the flat role colour in Daylight, Astronomy red and watch ambient (C27).

**Files.** `design-site/styles/site/controls.less`, `design-site/styles/site/tools.less`, `design-site/client/site.js`, `design-site/client/find.js`

**Verify.** `npm --prefix design-site run test:site`. In the browser: choose Daylight from the observatory pills and read the ring's animation; open `/common#c22` and read the beacon's animation and the rim at rest.

### V08 — `sheetRise`: the palette rises from its anchor and departs on its own curve

**Change.** The palette is a sheet anchored to the top edge:

- **Open.** Its scrim and surface travel together over 300 ms on the arrival curve.
- **Close.** They leave on the departure curve. Today both directions use the entrance curve.
- **Close control.** It resolves with the surface, never after it.

The exit animates through `transition-behavior: allow-discrete` on `display` and `overlay`, which is the one discrete exception V02's guard allows.

**Accept.**

- **Full.** Open uses the arrival curve, close uses `--ease-exit`, and both take 300 ms.
- **Reduced.** The scrim resolves over 150 ms, and the surface is at its resting offset.
- **Static.** It is presented at rest, still dismissible, and Escape returns focus to the opener.

**Files.** `design-site/styles/site/palette.less`

**Verify.** In the browser: open and close the palette under each tier, reading the computed `transition` of `dialog` and `::backdrop`.

### V09 — `apertureMorph`: a platform's specimen carries into its part

**Change.** The overview presents each platform with its specimen, and each part opens with the same specimen. Following "Open web app specification" now carries that specimen into the part's hero as the single focal anchor (C28), while the rest of the page runs `routeChange` around it.

- **Naming.** The head script names the anchor on `pageswap` only for the figure whose link was followed, so exactly one element per page carries the name.
- **Return.** Going back reverses the morph on the departure curve.
- **Gallery.** A gallery family card does the same with its family's hero.

**Accept.** One `aperture` name per document at swap time. Under Full the group runs 300 ms; under Reduced, an opacity cross-resolve over 150 ms; under Static, nothing. The specimen is interactive the moment the page is revealed.

**Files.** `design-site/styles/site/motion.less`, `design-site/scripts/build.js`

**Verify.** `npm --prefix design-site run test:site` (the head script names at most one anchor). In the browser: `/` → `/web-app` and back, reading `::view-transition-group(aperture)`.

### V10 — `horizonSweep`: the reading horizon, named and tier-correct

**Observed.** The header's reading-progress band is switched off under Reduced and Static. That removes information: the motif says Reduced and Static place the band at its final position. A scroll-linked band has no tween to remove, because it is always at the reading's position.

**Change.** The band shows in every tier, on the scroll timeline where supported. Where scroll timelines are unsupported, it is hidden rather than wrong. Its head carries the spectrum, the brand signature, in Deep Space and Daylight, and resolves to the flat accent elsewhere.

**Accept.** Under Full, Reduced and Static, the band's `transform` equals the scroll fraction. No `scroll` listener exists. Removing the band changes no available task.

**Files.** `design-site/styles/site/chrome.less`

**Verify.** In the browser: scroll `/common` to 50% under each tier and read the band's computed transform.

### V11 — `dataStale` and `instrumentDetent`: the observatory reads honestly

**Change.**

- **`dataStale`.** The observatory's heading reading is a simulated live reading. After 30 s without input, it dims over 150 ms and gains a "Stale · 30 s" label, the one new element. Any input refreshes it. That gives the last unreached motif a real surface.
- **`instrumentDetent`.** The detent keyframe uses the published curve, 1.0 → 1.06 → 1.0 over the feedback duration, instead of today's 1.12.

**Accept.** `dataStale` animates `opacity` only and runs once. Under Static the reading is presented dimmed with its label. The dial's `aria-valuetext` gains "stale" while stale. The detent peaks at `scale(1.06)` and runs 150 ms.

**Files.** `design-site/client/observatory.js`, `design-site/styles/site/observatory.less`

**Verify.** `npm --prefix design-site run test:site`. In the browser on `/`, leave the dial idle and read the label and the opacity.

### V12 — The root field and one nebula per screen, per profile

**Observed.** The root paints a flat `--void`. Yet the profile publishes `--gradient-field`, whose one job is root depth. The five profiles differ in colour but not in atmosphere.

**Change.** The root takes `--gradient-field` over `--void` on a fixed layer, so scrolling never repaints it. Deep Space gets its warm radial depth. Daylight, Astronomy red and watch ambient resolve the token to none and stay flat, which is what C27 asks. The overview's nebulae are audited so that no viewport position shows two.

**Accept.** In Deep Space the root's computed `background-image` is the field gradient; in the other profiles it is `none`. At every 100 px scroll step of `/` and `/common` at 1366×900, at most one nebula intersects the viewport.

**Files.** `design-site/styles/site/base.less`

**Verify.** In the browser: a scripted scroll that counts nebula-painted elements intersecting the viewport at each step.

### V13 — Contact: instant press depth and static light per state

**Change.** Every control answers contact within the frame it is touched:

- **Buttons and pills.** They sink 1 px and scale to 0.98 on `:active`.
- **The primary action.** It drops its action shadow on press.
- **Cards and links.** Gallery cards, platform features and palette options gain a hover and press state they lack today.

These changes are instant, not animated. A press has no published motif (V15 proposes one), and C31 says a change with no motif does not animate. Instant contact is what native controls do, and it is the most responsive answer possible.

**Accept.** Every `button`, `.pill`, `.gallery-card` and `[role="option"]` has a distinct `:active` state. None has a `transition` on the property its press changes. Forced colours keep a visible pressed state.

**Files.** `design-site/styles/site/controls.less`, `design-site/styles/site/base.less`

**Verify.** `npm --prefix design-site run test:site` (V02's guard). In the browser, the computed `:active` transform per control.

### V14 — Scroll-driven rule arrival (P13)

**Change.** In Full tier, each rule card arrives as it enters the viewport, on `animation-timeline: view()`. It uses `listReveal`'s properties and arrival curve, over the first 40% of its entry range. Without scroll timelines, and under Reduced, Static and print, every rule is present at full opacity from the start. Find-in-page and anchors land on visible content.

**Open question for 2.5.0.** P13 and C31 do not say how a motif's duration maps onto a scroll range. This slice maps `listReveal`'s feedback duration to the entry range and records that choice for V15's release.

**Accept.** With `animation-timeline` disabled, or under Reduced or Static, no rule's computed opacity is below 1 at any scroll position. In Full the only animated properties are `transform` and `opacity`.

**Files.** `design-site/styles/site/motion.less`

**Verify.** In the browser: toggle tiers and read every rule's computed opacity at the top of `/common`.

### V15 — Propose `contactPress`: a motif for a press that lands

**Change.** Add a tenth motif in 2.5.0:

- **Job.** "Confirm that a press landed before its result arrives."
- **Trigger.** A control is pressed by pointer, touch or key.
- **Steps.** The control sinks by a published depth as contact begins. It returns on release. If the press commits, the result's own motif takes over.
- **Properties.** `transform` and `opacity`, over the feedback duration, on the standard curve.
- **Tiers.** Full sinks and returns. Reduced dips opacity only. Static changes the state instantly.
- **Platforms.** CSS `:active`, Compose `interactionSource`, Wear.

The P13 duration-to-range question goes in the same release.

**Accept.** `motion.json` 2.5.0 publishes `contactPress` with a parity sample, and the site animates V13's release on it.

**Files.** `design-spec/versions/2.4.0/specification.js` (the 2.5.0 copy, once that version opens)

**Verify.** The `design-spec` tests, then `npm --prefix design-site run check` against 2.5.0.

### V16 — Propose `profileShift`: a motif for a profile change

**Change.** Add an eleventh motif in 2.5.0:

- **Job.** "Show that the whole surface changed profile as one decision."
- **Trigger.** The person chooses a profile, or the system scheme changes while they follow it.
- **Steps.** The new profile resolves over the old one in opacity, from the root.
- **Properties.** `opacity` only, over the state duration.
- **Tiers.** Full cross-resolves. Reduced cross-resolves within the feedback duration. Static is immediate.

On the web this is a same-document view transition around the theme change. A circular reveal from the pressed control was considered and is rejected in §5, because it needs `clip-path`.

**Accept.** `motion.json` 2.5.0 publishes `profileShift`. The site's theme pills and select run it, and Static switches at once.

**Files.** `design-spec/versions/2.4.0/specification.js` (the 2.5.0 copy, once that version opens)

**Verify.** The `design-spec` tests, then `npm --prefix design-site run check` against 2.5.0.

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
| Fading hover colours | C31: no motif. Hover is instant until V15 publishes contact feedback. |

## 6. Budget ledger

Gzip bytes at level 9, against `cssGzipBytes` (core, 10,240), `cssSheetGzipBytes` (8,192) and `cssRouteGzipBytes` (20,480). Before V01 every route paid 17,998 for one sheet.

| After | Core | Stage | Overview | Part | Gallery | Palette | `/` | Parts | Gallery | Libraries |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| V02 `b0bad99` | 8,495 | 4,055 | 3,298 | 2,870 | 1,541 | 1,922 | 15,848 | 15,420 | 10,036 | 8,495 |
