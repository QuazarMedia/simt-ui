# Plan 0003 — SIMT Design 2.5.0: the living layer

Status: **complete**. Opened and closed 2026-12-11 inside SIMT Design 2.5.0, at the owner's direction: "make the design specs much more complex for much better, alive visuals … for any app on mobile, web and smartwatch … as part of 2.5.0, not a new version", with authority to review any rule or limit that holds the visuals back.

## 1. Scope

- **Goal.** Turn SIMT Design from a celestial product language with a strict motion diet into a cross-device system any product can adopt, whose surfaces feel physical and alive: springs instead of only curves, materials instead of one blur, depth, touch and sound paired with motion, form factors from the wrist to the wall, a seeded theme engine, and a budget that says how much life each screen may spend.
- **Surface.** `design-spec/versions/2.5.0/` (still a delta over 2.4.0, plus a new `living/` module family) and `design-site/`.
- **Out of scope.** The frozen 2.4.0 and 2.3.0 editions. The published `app-ui` and `@simt-dev/web-ui` packages: they adopt the living layer in their own releases.
- **Lane.** `living`, one lane because the slices share `specification.js`, `release.test.js` and the site build.

## 2. Decision basis

### 2.1 The rules that held the visuals back

| Rule | Limit in 2.5.0 as opened | What it becomes |
| --- | --- | --- |
| C10 | One backdrop blur per screen, 12px cap, header ≥88% opaque | Published materials (solid, frost, glass, veil) with a measured tint floor, and a per-form-factor blur budget (C40) |
| C17 | Three fixed durations and a curve | Adds published springs (C36) that settle within twice the role they replace |
| C18 | Transform and opacity only | Adds clip-path (circle, inset) and filter (brightness, saturate) on an isolated layer or a view-transition snapshot |
| C27 | One ambient motion, only the accretion disc moves | Ambient motions spend the C40 budget; adds the aurora and glint light jobs |
| C31 | Motifs carry curve and duration only | A motif may name a spring, a haptic and an earcon |

Each rule still says what may not happen. What changed is that "alive" now has published, checkable parts instead of one exception.

### 2.2 What makes it usable by any app

- **One seed, four profiles (C41).** `themeFromSeed` derives a dark, light, astronomy-red and ambient profile from one brand colour, solving every role's lightness until it clears C05 and C34. It is tested across a sweep of hues and chromas.
- **Form factors (C39).** Six window classes from watch to wall, each with its inputs, target size, type step and margin, matching M08's 600/840 breakpoints.
- **Senses (C38).** A haptic and an earcon vocabulary mapped to Android, iOS, Wear and the web, never the only signal, sound off until chosen.

### 2.3 Governing records

- **ADR-002.** Frozen editions are not refactored. New capability lives in new modules; the 2.5.0 deltas name every rule they rewrite.
- **ADR-003, ADR-006.** `npm --prefix design-spec run check` and `npm --prefix design-site run check` run at each commit.
- **Budgets move with stated reasons** (review 0002 §2): each raise names the bytes the release measurably adds.

## 3. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| X01 | Living modules: springs, materials, depth, senses, form factors, budget | living | L | `design-spec/versions/2.5.0/living.js`, `design-spec/versions/2.5.0/living/`, `design-spec/registry.js`, `design-spec/tests/living.test.js`, `design-spec/package.json` | — | Complete | `5f9bf4e` |
| X02 | Seeded theme engine (C41) | living | M | `design-spec/versions/2.5.0/living/seed.js`, `design-spec/tests/living.test.js` | X01 | Complete | `5f9bf4e` |
| X03 | Rules: C10, C17, C18, C27, C31 revised; C36–C41, P14, A17, M17, W15 added in a Living layer section | living | M | `design-spec/versions/2.5.0/specification.js`, `design-spec/versions/2.5.0/tokens.js`, `design-spec/tests/release.test.js` | X01 | Complete | `35c3bd8` |
| X04 | Nine motifs, profileShift reveal, seven components | living | M | `design-spec/versions/2.5.0/motion.js`, `design-spec/versions/2.5.0/components.js`, `design-spec/tests/release.test.js` | X03 | Complete | `35c3bd8` |
| X05 | Site publishes the layer: tokens, living.json, tables, gallery, guards, budgets | living | L | `design-site/scripts/`, `design-site/src/`, `design-site/styles/`, `design-site/client/` | X04 | Complete | `0fcc752` |
| X06 | The living lab: watch, phone and browser running one seeded theme | living | L | `design-site/src/design/lab.js`, `design-site/client/lab.js`, `design-site/styles/sheets/lab.less`, `design-site/styles/site/lab.less` | X05 | Complete | `ff0fec0`; `1a87388` keeps a wide desk out of the wall class |
| X07 | Site-wide: circular profile reveal and the aurora hero | living | S | `design-site/client/shared.js`, `design-site/styles/site/motion.less`, `design-site/styles/site/hero.less` | X05 | Complete | `f934065`; `784b24b` resolves frost and glass on the watch |

## 4. Slices

Every slice is accepted on `npm --prefix design-spec run check`, and from X05 on also on `npm --prefix design-site run build` followed by `npm --prefix design-site run check`.

### X01 — Living modules

`living/` publishes springs, the four materials, depth, senses and six form factors, each with its C40 budget (ambient motions, blur regions, particles, parallax). Accepted when `living.test.js` proves every spring settles within twice the role it stands in for, every material clears its floor, and the form factors tile every width.

### X02 — Seeded theme engine

`themeFromSeed` derives dark, light, astronomy-red and watch-ambient profiles from one colour, solving each role's lightness until it clears C05 and C34. Accepted when any seed in the tested sweep yields four readable profiles with the published role sets, deterministically.

### X03 — Rules

C10, C17, C18, C27 and C31 are rewritten and C36–C41, P14, A17, M17 and W15 are added in a Living layer section, each delta naming the 2.4.0 text it replaces. Accepted when `release.test.js` finds every added rule and the revised text of each rewritten one.

### X04 — Motifs and components

Nine motifs that may name a spring, a haptic and an earcon; the circular profileShift reveal; seven components that spend the budget. Accepted when `release.test.js` holds the added motifs to published properties, roles and purposes, and every motif but profileShift to a component.

### X05 — The site publishes the layer

Tokens, `living.json`, the rule and token tables, gallery entries, and per-route guards: the motion guard reads the layer-only properties from the spec and the aliveness check counts blur regions and ambient motions at both edges of every class. Accepted when every route passes its budget in all 36 windows.

### X06 — The living lab

`/lab` runs one seeded theme on a browser, a phone and a watch, with springs, materials, senses and a width ruler; a custom colour loads the seed engine on demand. Accepted when `lab.test.js` proves the no-JS content, preset parity with the engine, sound off by default, and the lab's budget in every window.

### X07 — Site-wide life

The profile change reveals from the control in a growing circle under Full motion, the header wears frost, and the overview hero gains a two-layer aurora where the class allows a second ambient motion. Accepted when the overview's ambient motions and blur regions match the C40 budget per window and the reveal rules sit in the view-transition snapshot only.
