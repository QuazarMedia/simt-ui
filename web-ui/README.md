# @simt-dev/web-ui

Framework-agnostic motion, preference, pointer and static-site primitives for SIMT web products, including semantic static-site components. Consumed as plain ESM source and CSS with zero runtime dependencies — no framework, no build step required.

| | |
| --- | --- |
| Package | `@simt-dev/web-ui` on [npm](https://www.npmjs.com/package/@simt-dev/web-ui) |
| Current version | `0.6.0` |
| License | Apache-2.0 |
| Dependencies | None; React 19 is an optional peer of `icons/react` |
| Format | ES modules + standalone stylesheets, consumed as source |
| Node | `>= 22.20` (for the test runner only; the runtime is browser-only) |
| Repository | [`QuazarMedia/simt-ui`](https://github.com/QuazarMedia/simt-ui) (`web-ui/`) |

## What it does

- **Reveal and stagger motion** — `IntersectionObserver`-driven entrance reveals with a `.stagger` delay ladder; content is never hidden in Reduced mode.
- **Ambient pausing** — offscreen ambient sections (e.g. marquees) stop animating via `.is-offscreen`.
- **Header and section tracking** — scrolled-header state and `aria-current` sync for in-page nav links.
- **Performance tiering** — `detectPerformance` selects a `lite` tier for save-data, low-memory, low-core devices and slow renderers.
- **Pointer scene** — fine-pointer spotlight (`--lx`/`--ly`) and tilt (`--tilt-x`/`--tilt-y`) CSS variables, rAF-batched.
- **Preference controls** — theme (`dark`/`light`) and motion (`full`/`reduced`) toggles with system fallback and opt-in persistence.
- **Prepaint bootstrap** — an inline script snippet that applies saved or system preferences before first paint to avoid theme/motion flash.
- **Static footer** — `renderFooter` builds semantic brand, navigation, company, credit and note markup from localized caller data.
- **Scroll to top** — `renderScrollToTop` and `initScrollToTop` share accessible, motion-aware return navigation across static sites.
- **Selects** — `initSelect` draws a single or multiple select over the native one, which keeps the value.
- **SIMT Design components** — `initComponents` wires every web component the specification publishes.
- **SIMT Icons** — the [icon set](https://design.simt.app/icons) as data, markup, elements or a React component; see [Icons](#icons).
- **Stylesheets** — shared controls, site chrome and sections in `styles.css`; the standalone scroll-to-top control in `scroll-to-top.css`, all with reduced-motion, lite-mode, print and forced-colors behavior.

## Install

For Node 22.20+ projects (any bundler or static generator that passes ESM through, e.g. Vite):

```sh
npm install @simt-dev/web-ui
```

The package ships source only (`files: ["src"]`), so it is used directly without a build step.

## Quick start

Minimal static-site wiring with a prepaint script and a module entry point:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <!-- Inline the bootstrap snippet (see "Prepaint bootstrap" below) so
       data-theme and data-motion are set before first paint. -->
  <script>/* preferenceBootstrap() output, inlined at build time */</script>
</head>
<body>
  <header class="site-header" data-header>…</header>

  <script type="module">
    import {
      detectPerformance,
      initMotion,
      initTheme,
      observeReveals,
      pauseOffscreen,
      trackHeader,
      trackSections,
    } from "@simt-dev/web-ui";
    import "@simt-dev/web-ui/styles.css";

    detectPerformance();
    initTheme(document.querySelector("[data-theme-toggle]"));
    initMotion(document.querySelector("[data-motion-toggle]"));
    observeReveals(document.querySelectorAll("[data-reveal]"));
    pauseOffscreen(document.querySelectorAll("[data-ambient]"));
    trackHeader(document.querySelector("[data-header]"));
    trackSections(document.querySelectorAll("[data-nav-link]"));
  </script>
</body>
</html>
```

Every initializer accepts `null`/missing elements and returns a teardown function, so partial markup is safe.

## Icons

Each icon of [SIMT Icons](https://design.simt.app/icons) is a named export of `@simt-dev/web-ui/icons`, in camel case (`arrow-left` is `arrowLeft`). Import the ones you use: a bundler drops the rest. Each drawing is a module of its own, so an app that is split by route keeps each icon with the route that draws it.

To turn an arrow by a bearing, turn `heading`, which points straight up, not `navigation`, which points to the upper right.

In React 19, an optional peer dependency that only this entry loads:

```jsx
import { star, trash } from "@simt-dev/web-ui/icons";
import { SimtIcon } from "@simt-dev/web-ui/icons/react";
import "@simt-dev/web-ui/icons.css";

export const Actions = ({ starred }) => (
  <>
    <SimtIcon icon={star} selected={starred} title={starred ? "Favourite" : "Not a favourite"} />
    <SimtIcon icon={trash} size={16} />
  </>
);
```

For a static page, at build time:

```js
import { iconSvg, trash } from "@simt-dev/web-ui/icons";

const button = `<button type="button" aria-label="Delete">${iconSvg(trash)}</button>`;
```

In a page without a framework:

```js
import { iconElement, trash } from "@simt-dev/web-ui/icons";
import "@simt-dev/web-ui/icons.css";

document.querySelector("[data-delete]").append(iconElement(document, trash));
```

`iconSvg`, `iconElement` and `SimtIcon` take the same options. An icon draws in `currentColor` and is hidden from screen readers unless it has a `title` (or, in React, an `aria-label`). Name the control instead when the icon is all it shows.

| Option | Default | Effect |
| --- | --- | --- |
| `size` | `24` | Width and height in pixels. Below 20 the line is 1.65 instead of 1.25. Leave it out when a stylesheet sizes the icon. |
| `selected` | `false` | The drawing for something chosen or on. |
| `title` | none | Names the icon. |
| `className` | none | Class of the `svg`. |
| `statusColor` | from the stylesheet | Colour of the status dot. |

**`icons.css`** flips arrows and other pointing icons under `dir="rtl"`, following the nearest `dir="ltr"` or `dir="rtl"` attribute (not `dir="auto"` or the CSS `direction` property), colours the status dot and swaps the selected drawing. `components.css` brings it; `styles.css` does not, so import it there and beside [single component sheets](#one-components-styles). It defines:

- `--simt-icon-stroke`, the line of an icon drawn without `size`, for [icons sized by CSS](#icons-sized-by-css).
- `--simt-icon-line` and `--simt-icon-line-small`, the two lines of the family: its two usual values.
- `--simt-icon-status`, which you set to the colour of the dot.
- `.simt-icon--rest` and `.simt-icon--selected`: put both drawings in a control, and the selected one shows while the control has `aria-pressed="true"`, `aria-selected="true"` or `aria-current`.

```js
import { iconSvg, star } from "@simt-dev/web-ui/icons";

const toggle = `<button type="button" aria-pressed="false" aria-label="Favourite">
  ${iconSvg(star, { className: "simt-icon--rest" })}
  ${iconSvg(star, { selected: true, className: "simt-icon--selected" })}
</button>`;
```

### Icons sized by CSS

Leave out `size` when a stylesheet sizes the icon. The drawing is then marked `data-simt-icon`, and `icons.css` gives it the line in `--simt-icon-stroke`, the regular one unless you set it. Below 20 px use the small one. The property is inherited, so set it for an app, and again where icons are larger:

```css
.icon { width: 16px; height: 16px; }
:root { --simt-icon-stroke: var(--simt-icon-line-small); }
.hero { --simt-icon-stroke: var(--simt-icon-line); }
```

The rule has no specificity, so a `stroke-width` of your own wins; inside `@layer`, set the property instead. Without `icons.css` the regular line is drawn. With `size`, the line belongs to that size and the property is not read.

**Status dot.** A dot is only for unread, live or online. The same names in `@simt-dev/web-ui/icons/status` are the drawings with room for it, and carry the dot; say the same in text.

```js
import { iconSvg } from "@simt-dev/web-ui/icons";
import { bell } from "@simt-dev/web-ui/icons/status";

const unread = iconSvg(bell, { title: "Notifications, unread", statusColor: "#ff8c42" });
```

**A name kept in data.** List the icons the data may name, so that the bundle holds only those:

```js
import { iconSvg, map, user } from "@simt-dev/web-ui/icons";

const icons = { map, user };
const draw = ({ icon }) => iconSvg(icons[icon]);
```

A name that is not listed, or a misspelt export, throws an error that says no icon was given. `import * as set` and `set[name]` also works, but puts the whole set in the bundle.

## State contract

All runtime behavior hangs off these attributes on `<html>` (or the element passed as `root`):

| Attribute | Values | Effect |
| --- | --- | --- |
| `data-theme` | `light`, `dark`, *(absent = system)* | Theme; `initTheme` writes and removes it. |
| `data-motion` | `full`, `reduced` | Reduced disables animations, transitions and scroll smoothing globally. |
| `data-perf` | `lite`, *(absent = full)* | Lite disables halos, marquee rail, backdrop blur and the pointer scene. |
| `data-reveal` | — | Element enters hidden/offset until `.is-revealed` is added (full motion only). |
| `data-ambient` | — | Section whose animations pause while `.is-offscreen` is set. |
| `js` (class) | — | Added by the bootstrap snippet; without it, JS-only controls are hidden and fallback markup (locale links) is shown. |

Class hooks written by the runtime: `.is-revealed`, `.is-offscreen`, `.is-scrolled` (header), `.is-lit` (pointer spotlight).

## API reference

### `@simt-dev/web-ui` (main entry)

#### `renderFooter(options)`

Returns a complete `<footer>` string for a static-site generator. Required: `brand` (trusted caller-authored HTML), `tagline`, `navLabel`, `groups`, and `copyright`. `groups` is an array of `{ title, links }`; each link is `{ href, label, icon? }`. Optional: `company: { href, label }`, `credit: { text, author?: { href, label, rel? } }`, `notes: []`, `brandLayout: "inline" | "stacked"` (default `"inline"`), and `englishHref`.

`englishHref` is the address of the English version of the page. It adds "Wrong language? Read this page in English" to the bottom row, between the copyright and the credit. The words are English in every locale, because a visitor who needs the link cannot read the page's own language. Pass it only on pages that are not in English.

Text and attributes are HTML-escaped, company labels are wrapped in `<bdi>`, and link schemes are limited to HTTP(S), mail and telephone links. Only `brand` and link `icon` values are trusted HTML.

```js
import { renderFooter } from "@simt-dev/web-ui";

const footer = renderFooter({
  brand: '<a class="brand" href="/">…</a>',
  tagline: "Activities on a map.",
  navLabel: "Footer",
  groups: [
    { title: "Product", links: [{ href: "/app", label: "Open the app" }] },
    { title: "Legal", links: [{ href: "/privacy/", label: "Privacy" }] },
  ],
  copyright: "© 2026 Quazar Media",
  company: { href: "https://simtx.saidelimam.com", label: "SimtX" },
  notes: ["No cookies. No trackers."],
});
```

#### `renderScrollToTop({ label, placement })`

Returns a native `<button type="button">` with `data-scroll-to-top`, a localized `aria-label`, a decorative SVG and the `hidden` attribute. `label` is required and escaped; `placement` is `"start"` or `"end"` (default `"end"`) and uses logical inline positioning for RTL.

#### `initScrollToTop(button, options)`

Reveals the button after `threshold` (default `0.2`) of the document's scrollable height. Scroll and resize updates are passive and animation-frame batched; a `ResizeObserver` keeps dynamic content accurate. Activation focuses `focusTarget` with `preventScroll`, then scrolls to the top smoothly unless the system or `data-motion="reduced"` / `"static"` requests instant motion. Short documents stay hidden, missing buttons are safe, repeated initialization is idempotent, and the returned cleanup removes every listener, observer and pending frame.

```js
import { initScrollToTop, renderScrollToTop } from "@simt-dev/web-ui";
import "@simt-dev/web-ui/scroll-to-top.css";

document.body.insertAdjacentHTML(
  "beforeend",
  renderScrollToTop({ label: "Back to top", placement: "end" }),
);
initScrollToTop(document.querySelector("[data-scroll-to-top]"), {
  focusTarget: document.querySelector(".brand"),
});
```

Options: `focusTarget`, `threshold`, `root`, `view`, `document`, `requestFrame`, `cancelFrame`, `Observer` and `media`. Browser dependencies are injectable for tests. The component performs no storage, cookie, analytics or network operations.

#### `initTheme(button, options)`

Binds a theme toggle. Toggles between `dark` and `light`, writes `root.dataset.theme`, syncs every `<meta name="theme-color">` (media-scoped values are respected), and keeps `aria-label`, `aria-pressed` and `data-state` in sync.

Options (all optional):

| Option | Default | Meaning |
| --- | --- | --- |
| `root` | `document.documentElement` | Element receiving `data-theme`. |
| `document` | `globalThis.document` | Document for theme-color sync. |
| `media` | `matchMedia("(prefers-color-scheme: light)")` | System source. |
| `followSystem` | `true` | Fall back to the system scheme; an explicit choice is stored only when it differs from the system value. |
| `defaultTheme` | `"dark"` | Used when not following the system. |
| `key` | `null` | Storage key; `null` disables persistence. |
| `storage` | `null` | `{get, set, remove}` adapter, e.g. `createBrowserStorage()`. |
| `messages` | `{}` | `themeToLight` / `themeToDark` aria-label strings. |

Returns an unbind function.

The change runs through `shiftProfile` by default, so the new theme grows in a circle from the button.

#### `shiftProfile(commit, options)`

The SIMT Design theme change (`profileShift`), for a page with its own theme control. `commit` applies the theme; `from` is the control that chose it. In full motion the new theme grows in a circle from that control over 500 ms. Without `from` it cross-resolves over 300 ms, and under reduced motion over 150 ms. Static motion, and browsers without same-document view transitions, apply it at once. The module adopts its own rules, so it needs no stylesheet.

```js
import { shiftProfile } from "@simt-dev/web-ui";

select.addEventListener("change", () => {
  shiftProfile(() => { document.documentElement.dataset.theme = select.value; }, { from: select });
});
```

Options: `from`, `motion` (`"full"`, `"reduced"` or `"static"`; read from `data-motion` and the system by default), `root`, `document` and `view`.

#### `initMotion(button, options)`

Binds a motion toggle between `full` and `reduced`, writing `root.dataset.motion`. Same options shape as `initTheme` minus theme-specific fields; `media` defaults to `(prefers-reduced-motion: reduce)` and `messages` uses `motionPlay` / `motionPause`. Returns an unbind function.

#### `observeReveals(elements, { Observer })`

Adds `.is-revealed` to each element once it enters the viewport (threshold `0.1`, rootMargin `0px 0px -8% 0px`), then stops observing it. When `IntersectionObserver` is unavailable, every element is revealed immediately. Returns a disconnect function.

#### `pauseOffscreen(elements, { Observer })`

Toggles `.is-offscreen` on each element with a `120px` rootMargin, so ambient animation can be paused offscreen. Returns a disconnect function.

#### `trackHeader(header, { document, Observer })`

Prepends an `aria-hidden` sentinel to `<body>` and toggles `.is-scrolled` on the header when the sentinel leaves the viewport. The teardown removes the sentinel and disconnects. Returns a cleanup function.

#### `trackSections(links, { document, Observer })`

For each link whose `hash` matches a section id in the document, sets `aria-current="true"` while the section intersects the central band (rootMargin `-45% 0px -50% 0px`). Returns a disconnect function.

#### `detectPerformance(options)`

Selects the performance tier on `root` (`data-perf="lite"`):

- Immediately `lite` when `navigator.connection.saveData`, `deviceMemory <= 2` or `hardwareConcurrency <= 2`.
- Otherwise, after load (delayed 400 ms), runs a 1-second frame-rate probe while the page is visible and motion is `full`; fewer than 40 fps selects `lite`.

Injectable for tests: `root`, `document`, `navigator`, `requestFrame`, `setTimer`, `addListener`. Returns a dispose function.

#### `initPointerScene(options)`

Fine-pointer spotlight and tilt for a hero/scene area. On `pointermove` it writes normalized coordinates as CSS variables on the spotlight (`--lx`, `--ly` in percent) and an optional tilt target (`--tilt-x`, `--tilt-y` in degrees, default max 6°), adding `.is-lit`. Rendering is rAF-batched; `pointerleave` resets. Active only with a fine pointer, `data-motion="full"` and non-lite performance; a `MutationObserver` on the root resets the scene when those attributes change.

Options: `area` (required; receives the pointer listeners), `root`, `bounds` (measurement box, defaults to `area`), `spotlight` (variable target, defaults to `area`), `tilt`, `maxTilt`, plus injectable `finePointer`, `requestFrame`, `cancelFrame`, `MutationObserver`. Returns a cleanup function that also resets the scene.

#### `initLocaleSelect(control, { location })`

Binds a `<select>` whose values are locale paths; navigating on `change`. Returns an unbind function.

#### `initSelect(select, options)`

Draws a select over a native `<select>`, or a multi-select over a native `<select multiple>`. Import `@simt-dev/web-ui/select.css` with it.

```html
<label for="style">Map style</label>
<select id="style" name="style">
  <option value="topo" data-description="Contours and trails">Topographic</option>
  <option value="satellite">Satellite</option>
</select>

<label for="places">Places</label>
<select id="places" name="places" multiple data-placeholder="Search places">
  <optgroup label="Water">
    <option value="lakes" data-description="Swimming allowed" selected>Lakes</option>
    <option value="springs">Springs</option>
  </optgroup>
</select>
```

```js
import { initSelect } from "@simt-dev/web-ui";
import "@simt-dev/web-ui/select.css";

document.querySelectorAll("select").forEach((select) => initSelect(select));
```

The select keeps the value: form data, `reset`, `required` and your `change` listeners work unchanged, and without JavaScript the native control remains. Options, `disabled`, `required`, `aria-invalid` and `aria-busy` are followed when they change on the select. After setting a value from code, call `syncSelect(select)`.

| Attribute | Option | Effect |
| --- | --- | --- |
| `data-placeholder` | `messages.placeholder` | Text of an empty field; a first `<option value="" disabled hidden>` does the same for a single select |
| `data-search` | `search` | `true` or `false`; by default a list of 8 or more filters |
| `data-size="compact"` | `compact` | A smaller field for a toolbar or header, still a 44px target |
| `data-display="inline"` | `inline` | Keeps the list open in the page |
| `data-max` | `max` | Multiple: most options a person may choose |
| `data-visible` | `visible` | Multiple: chips shown before the rest fold into `+n` (4) |
| `data-description` on an option | | A second line under its label |

`messages` replaces every string for another language; see `defaults` in `select.mjs`. It returns a cleanup that gives the native select back.

A multi-select's constellation is also its open control: it turns half a circle as the list opens and back as it closes.

Keys: arrows move, Enter or Space chooses, Escape closes. In a multi-select, Backspace removes the last choice, and the arrow toward the chips reaches each one, where Delete removes it.

To match a brand, set `--select-surface`, `-raised`, `-text`, `-muted`, `-boundary`, `-line`, `-accent`, `-focus`, `-danger` or `-radius`. SIMT Design tokens are used when the page has them.

#### `renderSelect(state)`

Returns the same control as an HTML string, for a picture of one state. Pass `multiple: false` for a single select. Use a native select with `initSelect` for one that works.

#### `initComponents(root, { announce, messages })`

Wires every SIMT Design component inside `root` (the document by default) from its markup, and returns a cleanup. Listeners are delegated, so markup added later works too, apart from selects and bearing dials, which need another call. Import `components.css`, and `tokens.css` unless the page already loads the SIMT Design tokens.

```js
import { initComponents } from "@simt-dev/web-ui";
import "@simt-dev/web-ui/tokens.css";
import "@simt-dev/web-ui/select.css";
import "@simt-dev/web-ui/components.css";

initComponents();
```

| Markup | What it does |
| --- | --- |
| `.simt-action`, `.simt-icon-action` | Actions; `aria-pressed` makes a toggle |
| `.simt-chip`, `.simt-segmented`, `.simt-switch`, `.simt-field` | Choices and a clearable field |
| `.simt-list` with `.simt-row`, `.simt-row--reorder` | Records; a grip moves one by pointer or arrow keys and dispatches `simt:reorder` |
| `.simt-tablist`, `.simt-disclosure`, `.simt-dock` | Tabs, native `<details>`, and a dock of sections |
| `.simt-card`, `.simt-glass`, `.simt-capsule` | Surfaces that follow a fine pointer, and the live capsule |
| `dialog.simt-dialog`, `.simt-sheet`, `.simt-palette` | Native dialogs, opened by `data-simt-open="id"` and closed by `data-simt-close` |
| `.simt-banner`, `.simt-toast`, `.simt-empty`, `.simt-badge`, `.simt-ticker`, `.simt-complete` | Feedback and readings |
| `.simt-spine`, `.simt-ribbon`, `input[data-simt-bearing]` | Context spine, horizon ribbon and bearing dial |
| `select[data-simt-select]` | The select above |

The [playground](https://design.simt.app/libraries/web-ui) shows the complete markup of each one.

#### Switch

A native checkbox with `role="switch"`, so it works without JavaScript. The thumb is a shutter: closed when off, opened when on, with its light filling the track. Copy the markup as it is; the two paths are the same shutter, in the colours of off and of on. The words in `.simt-switch-state` are optional.

```html
<label class="simt-switch">
  <input type="checkbox" role="switch">
  <span class="simt-switch-track" aria-hidden="true">
    <span class="simt-switch-fill"></span>
    <span class="simt-thumb">
      <svg viewBox="-12 -12 24 24">
        <path class="simt-shutter" d="M7.8 0 3.9 6.75H-3.9L-7.8 0-3.9-6.75H3.9ZM3.9 6.75l-45 78M-3.9 6.75h-90M-7.8 0l-45-78M-3.9-6.75l45-78M3.9-6.75h90M7.8 0l45 78"/>
        <path class="simt-shutter" d="M7.8 0 3.9 6.75H-3.9L-7.8 0-3.9-6.75H3.9ZM3.9 6.75l-45 78M-3.9 6.75h-90M-7.8 0l-45-78M-3.9-6.75l45-78M3.9-6.75h90M7.8 0l45 78"/>
      </svg>
    </span>
  </span>
  <span>Offline maps</span>
  <span class="simt-switch-state" aria-hidden="true"><span data-off>Off</span><span data-on>On</span></span>
</label>
```

#### One component's styles

`components.css` brings every component. A page that uses a few can import only their sheets from `components/`: `layers.css` first, then the components, then `preferences.css` last, which holds the reduced-motion and forced-colors rules.

```js
import "@simt-dev/web-ui/tokens.css";
import "@simt-dev/web-ui/components/layers.css";
import "@simt-dev/web-ui/components/action.css";
import "@simt-dev/web-ui/components/card.css";
import "@simt-dev/web-ui/components/preferences.css";
```

| Sheet | Styles | Also import |
| --- | --- | --- |
| `layers.css` | The glow, sheen, lantern and focus ring, and the parts components share | Always, first |
| `action.css` | `.simt-action` | |
| `icon-action.css` | `.simt-icon-action` | |
| `chip.css` | `.simt-chip` | |
| `segmented.css` | `.simt-segmented` | |
| `switch.css` | `.simt-switch` | |
| `field.css` | `.simt-field`, `.simt-input`, `.simt-hint` | |
| `row.css` | `.simt-list`, `.simt-row`, `.simt-row--reorder` | |
| `tabs.css` | `.simt-tablist`, `.simt-tabpanel` | |
| `disclosure.css` | `.simt-disclosure` | |
| `palette.css` | `.simt-palette` | `field.css`, `material.css` |
| `material.css` | `.simt-material--glass`, `.simt-material--frost`, `.simt-scene` | |
| `card.css` | `.simt-card` | |
| `glass.css` | `.simt-glass` | `material.css` |
| `capsule.css` | `.simt-capsule` | `material.css` |
| `dock.css` | `.simt-dock` | `material.css` |
| `notice.css` | `.simt-toast`, `.simt-banner` | `material.css`; `action.css` and `icon-action.css` for `showToast` |
| `dialog.css` | `.simt-dialog`, `.simt-sheet` | `action.css` for `confirmAction` |
| `empty.css` | `.simt-empty` | |
| `badge.css` | `.simt-badge` | |
| `ticker.css` | `.simt-ticker` | |
| `complete.css` | `.simt-complete` | |
| `reading.css` | `.simt-reading` | |
| `spine.css` | `.simt-spine` | |
| `ribbon.css` | `.simt-ribbon` | |
| `bearing.css` | `.simt-bearing` | |
| `preferences.css` | Reduced and static motion, and forced colors | Always, last |

Add `icons.css` for a page that draws [SIMT icons](#icons). A sheet you leave out leaves its markup unstyled, so import the sheet of every component a page draws, including any inside another one, such as an action in a banner.

#### Component calls

| Export | Use |
| --- | --- |
| `runAction(button, task, { confirmed, failed })` | Shows a promise's pending, confirmed or failed state on its button |
| `confirmAction({ title, body, confirm, cancel })` | Asks in a dialog; resolves to `true` or `false` |
| `showToast({ message, tone, action, duration })` | One toast; an error stays until it is dismissed |
| `initCommandPalette(dialog)` | Filters and runs a palette's commands |
| `initBearing(input)`, `renderBearing(state)` | A dial over a range input, or a picture of one |
| `setProgress(element, value, words)` | Moves a ribbon or progress line, from 0 to 1 |
| `renderTicker(state)`, `updateTicker(element, value, words)` | A number whose changed digits roll |
| `pulseBadge(element)`, `completeMark(element, text, { done })` | A live reading arrived; a task finished |
| `selectTab(tab)` | Selects a tab from code |

### `@simt-dev/web-ui/bootstrap`

#### `preferenceBootstrap({ themeKey, motionKey })`

Returns a self-contained JavaScript snippet (a string) to inline in `<head>` before first paint. It adds the `js` class to `<html>` and sets `data-theme` / `data-motion` from `localStorage` when the corresponding key is provided, or from `prefers-color-scheme` / `prefers-reduced-motion` otherwise. With no keys the output references no storage API, so storage-averse products can inline it as-is. Escape-safe: `<` characters are encoded as `\u003c`.

### `@simt-dev/web-ui/storage`

#### `createBrowserStorage()`

Returns a `{get, set, remove}` adapter over `localStorage` that fails closed: reads return `null` and writes/removes are no-ops when storage is blocked (private mode, denied permissions). Pass it as the `storage` option to `initTheme` / `initMotion`; import this subpath only in products that allow storage.

## Stylesheet

Import `@simt-dev/web-ui/styles.css` once for the shared controls, chrome and sections. Import `select.css` for the selects, `components.css` for the SIMT Design components (or [only the sheets a page uses](#one-components-styles)) and `tokens.css` for their default values. Import `@simt-dev/web-ui/cards.css` for the standalone card variants and `@simt-dev/web-ui/scroll-to-top.css` when using the scroll-to-top control. They contain:

- **Controls** — `.button` with `--primary` (a dawn from `--action-primary-from` and `--action-primary-to`, or the page's own `--gradient-action`; set that to `none` for a flat fill, as under a light label), `--ghost`, `--outline` variants, `--small` / `--large` / `--xl` sizes and an animated `.button--halo`; `.icon-button`, with a selected look under `aria-pressed="true"`.
- **Site chrome** — `.site-header` (fixed, `.is-scrolled` glass state), `.brand`, `.site-nav` with `aria-current` styling, `.locale-switch` (progressive enhancement: the `<select>` is hidden without JS and a link list is shown instead), and `.site-footer` with responsive link groups and an optional stacked-brand layout.
- **Sections** — `.marquee` ambient track (loops only in full motion, pauses on hover), `.finale`, `.faq__grid` with animated native `<details>` where `interpolate-size` is supported.
- **Motion utilities** — `[data-reveal]` entrance transitions, `.stagger` children indexed 1–20 via `--i`, `[data-ambient]` pausing, a global reduced-motion kill switch, and print overrides that force revealed content visible.

`cards.css` adds semantic-neutral `.card` modifiers: `.card--rim` for a masked gradient edge, `.card--accent-top` for a full border with a centered colored top light and optional corner glow, and `.card--outline` for a simple configurable border. All variants keep caller-owned layout and content. Set `--card-radius`, `--card-border`, `--card-border-width`, `--card-surface`, `--card-shadow`, and `--card-hover-border` as needed; rim cards additionally accept `--card-rim-from`, `--card-rim-to`, `--card-rim-angle`, and `--card-rim-width`, while accent-top cards accept `--card-accent`, `--card-accent-inset`, `--card-glow`, and the `--card-glow-*` geometry properties.

Every design token is a CSS custom property with an in-rule fallback (`--space-*`, `--ease-*`, `--radius-*`, `--target-min`, …), so the stylesheet works standalone and can be themed by overriding variables — no token file is required.

Degradation behavior:

- `data-motion="reduced"` — all animation, transitions and smooth scrolling are disabled; reveals never hide content.
- `data-perf="lite"` — halos, the marquee rail, backdrop blur and the pointer scene are removed.
- `forced-colors: active` — borders and states fall back to system colors.

## Accessibility

- No-JS fallbacks: toggle buttons and the locale `<select>` are hidden until the `js` class exists; locale links and native `<details>` disclosure work without JavaScript.
- Toggle buttons maintain `aria-label`, `aria-pressed` and `data-state`; section tracking uses `aria-current`.
- Every control, `.button--small` and `.icon-button` included, is at least 44px (`--target-min`); icon buttons expose accessible names in markup.
- Pointer and ambient effects are decorative — they never gate content; Reduced and Lite modes keep all content available.

## Development

Tests run on Node's built-in test runner (`node --test`) with no dependencies; DOM-dependent globals are injected per test.

```sh
npm --prefix web-ui run check        # node --test over web-ui/test/*.test.mjs
./gradlew :web-ui:check              # Gradle task that invokes the npm check
```

The root `check` task includes the web-ui tests.

## License

Apache-2.0. See [LICENSE](../LICENSE), [LICENSE-DOCS](../LICENSE-DOCS) and [NOTICE](../NOTICE) at the repository root.
