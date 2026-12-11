# Plan 0004 — SIMT Design 2.5.0: component craft

Status: **in progress**. Opened 2026-12-11 inside SIMT Design 2.5.0, at the owner's direction: the components must look and move at least as well as `@simt-dev/web-ui` (its button hover, its cards, its accordions, its marquee), and better, so that web-ui can follow the specification instead of its own rules.

## 1. Scope

- **Goal.** Give every component a published craft: a stack of light layers (glow, fill, bevel, sheen, rim, lantern) that each state moves by transform and opacity alone, a motif for every state change a person sees (hover, focus, a gliding thumb, an opening panel, a light that follows the pointer), and a reference stylesheet that renders all of it as real, interactive HTML.
- **Surface.** `design-spec/versions/2.5.0/` (tokens, motion, components, a new `living/craft.js`, rules) and `design-site/` (a craft stylesheet, a live gallery, the site's own controls).
- **Out of scope.** The frozen 2.4.0 and 2.3.0 editions. The published `@simt-dev/web-ui` and `app-ui` packages, which adopt the craft in their own releases.
- **Lane.** `craft`, one lane: the slices share `specification.js`, `release.test.js` and the site build.

## 2. Decision basis

### 2.1 Why the components looked flat

| Source | What it said | Effect |
| --- | --- | --- |
| `STATE_TREATMENTS` | Hover is a "tonal lift", pressed an "inset tone" | No state could rise, glow or catch light |
| C31 | A change with no motif does not animate | Hover, focus, a thumb, a panel and a pointer light had no motif, so none could move |
| C27 | Glint only on a focal or glass surface; rim only on the focal or selected one | The primary action could not catch light; cards could not answer a pointer |
| Gallery | Each state drawn as an SVG schematic, hover as `fill-opacity: .82` | Nothing on the site was a real component |

web-ui looked better because it ignored all four. It also breaks C18 to do it (it animates `box-shadow` and `background-position`) and C31 (its halo loops to hold attention).

### 2.2 What changes

- **Layers, not repaints (C42).** A component is a fill, its content and its essential boundary, plus light layers: glow, bevel, sheen, rim and lantern. A state changes a light layer only by its opacity or transform, so web-ui's look is reached with C18's compositor properties instead of by repainting shadows.
- **Depth and light answer a pointer (C43).** Hover lifts and lights, press compresses, focus lands, release springs back, and each change names a motif.
- **Light that follows the pointer (C44).** A record or glass surface may carry a lantern and a rim that follow a fine pointer.
- **Arrival on scroll (P15).** Sections arrive once, staggered, and their settled state is the static one.
- **Six motifs.** `surfaceLift`, `focusLand`, `thumbGlide`, `expandReveal`, `lanternFollow` and `marqueeDrift`, the second ambient motif after `auroraFlow`.
- **Seven components.** Icon action, segmented control, switch, tab strip, disclosure, feature card and signal marquee, in a new "Light and surfaces" family where no other family holds them.
- **Tokens.** Two light jobs (`sheen` for the primary action and `lantern` for a pointer-lit surface) and two shadows (`glow` and `lift`) that a light layer carries.

### 2.3 Governing records

- **ADR-002.** Frozen editions are not refactored; the 2.5.0 deltas name every rule they rewrite.
- **ADR-003, ADR-006.** `npm --prefix design-spec run check` and `npm --prefix design-site run check` run at each commit.
- **Budgets move with stated reasons** (review 0002 §2): each raise names the bytes the release measurably adds.

## 3. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| K01 | Craft in the spec: tokens, six motifs, seven components, craft recipes, C42–C44, P15, C18/C27 revised | craft | L | `design-spec/versions/2.5.0/`, `design-spec/tests/` | — | Complete | `design-spec` check 78/78 |
| K02 | Reference craft stylesheet and its C18 gate | craft | L | `design-site/styles/craft/`, `design-site/styles/sheets/`, `design-site/src/site/stylesheets.js`, `design-site/scripts/verify.js` | K01 | Complete | `design-site` check 79/79 and the verifier |
| K03 | Live gallery: every web component rendered for real, its states frozen side by side | craft | L | `design-site/src/design/gallery*.js`, `design-site/client/craft.js`, `design-site/styles/site/gallery.less` | K02 | Complete | `scripts/gallery.test.js` 3/3; checked in the browser |
| K04 | The site wears the craft: the hero actions of the overview and library pages are crafted actions | craft | S | `design-site/scripts/build.js`, `design-site/src/design/` | K02 | Queued | — |
| K05 | Header controls and overview cards wear the craft | craft | M | `design-site/styles/site/`, `design-site/src/` | K04 | Queued | — |

## 4. Slices

Every slice is accepted on `npm --prefix design-spec run check`, then `npm --prefix design-site run build` followed by `npm --prefix design-site run check`.

### K01 — Craft in the spec

`living/craft.js` publishes the layer stack, the changes a state may make, the limits (2 px rise, 98% press, 106% focus landing, 3° tilt, 24 px arrival, 40 px a second drift) and one craft per component, validated at load so a change names a motif that lists its property. C42–C44 and P15 are added; C18 admits one length, a disclosure panel's block size; C27 admits the sheen and the lantern. Accepted when `craft.test.js` holds every hover to light and depth, every press to a sink, every focus to a landing ring, the lantern to 4.5:1 under text, and the rule texts to the limits.

### K02 — Reference craft stylesheet

`styles/craft/` renders every craft as CSS: the glow and the ring are pseudo-elements, the sheen and the lantern are spans, and a state moves them by opacity and transform alone, with depth only in Full. Materials spend blur through two classes, glass and frost, only in the windows C40 allows. Accepted when the verifier finds no C18 violation (the reflow property only on `::details-content`), no undeclared variable, and every route within its aliveness budget.

### K03 — Live gallery

A 2.5.0 card opens on the live component, then shows the same markup frozen in each state it declares, then its craft table; the instruments keep their drawings. `client/craft.js` adds what CSS cannot: the lantern and tilt under a fine pointer, the dock's lean, tab keys, reordering, and the demos. Accepted when `gallery.test.js` finds every crafted web component live, every frozen state distinct by markup or by its own rule, and the craft table wherever the registry publishes a craft.

### K04 — The site wears the craft

The overview and library heroes use the crafted primary and secondary actions, so the first control a reader meets is the reference implementation. Accepted when the overview links the craft sheet within its route CSS budget.

### K05 — Header controls and overview cards

The header's pills and the overview's cards take the lift, the glow and the lantern. Accepted when the contactPress guard and the route budgets still hold.

