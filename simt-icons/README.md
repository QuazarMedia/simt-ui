# SIMT Icons

One family of light line icons, held as drawings and resolved into plain SVG path data for four states: `rest`, `selected`, `status` and `statusSelected`. No dependencies, no dashes, masks or transforms. `names.json` lists every icon the set must have and what the apps call it today.

```js
import { icon, iconSvg } from 'simt-icons';
```

## Drawing an icon

Add an entry to the file in `src/drawings/` whose letter range holds the name, in alphabetical order:

```js
'name': {
  orbit: circle(12, 12, 9),       // the one closed main outline: open at rest, closed when selected
  openAt: [12, 3],                // where it opens; by default its point nearest the status dot
  lines: ['M12 8.25v7.5'],        // every other stroke, drawn whole
  dots: [circle(12, 12, 0.75)],   // solid in every state, for what a line cannot say
  fill: [box(6, 6, 12, 12, 2)],   // what the selected tint fills, if not the orbit
  mirror: true,                   // flips in a right-to-left layout
}
```

An icon needs an `orbit` or `lines`. The helpers (`circle`, `ellipse`, `arc`, `ellipseArc`, `box`, `polygon`, `turn`) are in `src/geometry.js`; angles are in degrees, clockwise, with 0 to the right. Every mistake the loader can see is an error that names the icon.

## Drawing rules

The full rules are in section 2 of [plan 0007](../docs/plans/0007-simt-icon-set.md).

1. A 24 unit grid; the drawing, its line included, stays inside 1.5 to 22.5. A circle that is the whole icon is r 9 on the centre.
2. No filled shape at rest, except a dot of r 1 or less.
3. One orbit per icon, only where there is a closed main outline. Move `openAt` when the default would cut the part that carries the meaning.
4. Strokes that do not touch stay 2 units apart. Five strokes are usually enough.
5. Soft corners: r 2.5 to 3 on a box, about 0.7 on a point.
6. An `-off` icon is its base with one diagonal from upper left to lower right, the base cut clear of it.
7. A family shares one base and puts its mark in one place.
8. No drawing is traced from another icon family.

## Looking at it

```sh
npm --prefix simt-icons run check
npm --prefix simt-icons run sheet -- --range d-f --out /absolute/path/sheet.html
```

Without `--range` the sheet holds the whole set; without `--out` it is written to `simt-icons/build/sheet.html`. A relative path is read from `simt-icons/`. The script lists the names still undrawn and the page height, for sizing a screenshot.
