# SIMT Icons

One family of light line icons, drawn for SIMT: one line that comes round without closing and turns inward to become a part of the icon. Each icon is held as a drawing and resolved into plain SVG path data, with no dashes, masks or transforms. The set is one alphabetical list, without groups. `names.json` lists every icon of it and what the apps called it when the set was drawn. All of them are shown at https://design.simt.app/icons.

## Taking an icon

An app or a site takes an icon from the library for its platform, generated from this package: [`app.simt:app-icons`](../app-icons/Module.md) for Compose and Android resources, or [`@simt-dev/web-ui/icons`](../web-ui/README.md#icons) for the web. This package itself is private and is not on npm. Where neither library fits, take the drawing:

- On [the Icons page](https://design.simt.app/icons), open an icon to copy its SVG or paths, or to download its SVG.
- Download all icons from the same page: a ZIP with the SVGs at rest and selected, the JSON and the license.
- Read https://design.simt.app/icons/icons.json, which holds every state of every icon and can be read from any origin.
- Inside this repository, import the package by its path:

```js
import { icon, iconSvg } from '../simt-icons/src/index.js';

icon('bell').selected; // { paths, fills, dots }
iconSvg('bell', { size: 20, selected: true, title: 'Notifications, on' });
```

`iconSvg` draws in `currentColor` and picks the line for the size. A product that draws the path data itself uses a 1.25 unit line, 1.65 below 20 px, with round caps and joins.

## States

| State | When | In the data |
| --- | --- | --- |
| Default | The icon at rest: the line is open. | `rest` |
| Selected | The thing the icon stands for is chosen or on: the line closes and what it encloses is tinted, in the action colour. | `selected` |
| Status | A dot, only for unread, live or online, in the colour of that meaning. | `status`, `statusSelected` |

The dot is never shown alone: say the same in text, and expose selection as state or text too. In `iconSvg`, `status` is the colour of the dot.

## Right to left

An icon with `mirror` set points somewhere, so a right-to-left layout flips it horizontally. Every other icon stays as drawn. `iconSvg` does not flip; the product does.

## Adding an icon

A product that lacks an icon adds it here; it does not borrow one.

1. Draw it, as [below](#drawing-an-icon).
2. Add its name, and what the apps call it, to `names.json`.
3. Regenerate the libraries: `node web-ui/scripts/generate-icons.mjs` and `node app-icons/scripts/generate.js`.
4. Look at it in [the sheet](#looking-at-it), then run `npm --prefix simt-icons run check`, `npm --prefix web-ui run check` and `./gradlew :app-icons:check`. A new or changed public property also needs `./gradlew :app-icons:updateKotlinAbi`.

The drawing has to be original: the family's own, never copied or traced, and no closer to the Lucide or Material icon of the same meaning than the limit of 0.85 in [plan 0007](../docs/plans/0007-simt-icon-set.md), bare signs such as a plus aside.

## Drawing an icon

Add an entry to the file in `src/drawings/` whose letter range holds the name, in alphabetical order:

```js
'name': {
  line: 'M20 9a9 9 0 1 1-8-6',     // the one main line, drawn open
  closing: 'M12 3a9 9 0 0 1 8 6',  // the short stroke that closes it when selected
  lines: ['M12 8.25v7.5'],        // every other stroke, drawn whole
  dots: [circle(12, 12, 0.75)],   // solid in every state, for what a line cannot say
  fill: [circle(12, 12, 9)],      // what the selected tint fills
  mirror: true,                   // flips in a right-to-left layout
}
```

A drawing whose line cannot turn inward has, in place of `line` and `closing`, an `orbit`: a closed main outline, open at rest and closed when selected, which also is its tint unless `fill` says otherwise. `openAt: [x, y]` says where it opens; by default at its point nearest the status dot.

An icon needs an `orbit`, a `line` or `lines`. Each end of each subpath of `closing` must be on `line` or `lines`. The helpers (`circle`, `ellipse`, `orbitWithPlanet`, `arc`, `ellipseArc`, `box`, `polygon`, `turn`, `scale`, `starlight`, `ripple`, `barbs`, `tick`), `BLADE`, `SUN_RAY` and `SLASH` are in `src/geometry.js`; angles are in degrees, clockwise, with 0 to the right. Every mistake the loader can see is an error that names the icon.

## Drawing rules

The full rules are in section 2 of [plan 0007](../docs/plans/0007-simt-icon-set.md).

1. A 24 unit grid; the drawing, its line included, stays inside 1.5 to 22.5. A circle that is the whole icon is r 9 on the centre.
2. A 1.25 unit line, 1.65 below 20 px, round caps and joins. No filled shape at rest, except a dot of r 1 or less.
3. One line that turns inward: the main line comes round without closing, and its loose end becomes a part that carries meaning. A curl that means nothing is left out; an icon has one at most.
4. Points like starlight: an arrowhead, star, roof, peak or needle has sides that curve inward to a sharp tip.
5. Selecting draws the short stroke that closes the line and tints what it encloses.
6. A line that cannot turn inward is a closed orbit, opened at the point nearest the status dot or at a named point. An icon with no main outline has neither.
7. Strokes that do not touch stay 2 units apart. Five strokes are usually enough.
8. Soft corners: r 2.5 to 3 on a box. Links between things are curves.
9. An `-off` icon is its base with `SLASH`, the base cut clear of it.
10. A family shares one base and puts its mark in one place.
11. No drawing is traced from, or lands on, an icon of another family.

## Looking at it

```sh
npm --prefix simt-icons run check
npm --prefix simt-icons run sheet -- --range d-f --out /absolute/path/sheet.html
```

Without `--range` the sheet holds the whole set; without `--out` it is written to `simt-icons/build/sheet.html`. A relative path is read from `simt-icons/`. The script lists any name still undrawn and the page height, for sizing a screenshot.
