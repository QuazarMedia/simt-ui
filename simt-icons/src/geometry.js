// The helpers drawings are written with. Each returns path data. Angles are in
// degrees, clockwise, with 0 to the right.
import { round, turn } from './path.js';

export { flip, scale, turn } from './path.js';

const radians = (degrees) => (degrees * Math.PI) / 180;

const onCircle = (cx, cy, r, degrees) => [round(cx + r * Math.cos(radians(degrees))), round(cy + r * Math.sin(radians(degrees)))];

const TOP = -90;

/** The one stroke of every `-off` icon. */
export const SLASH = 'M4 4l16 16';

/** The upper ray of a sun about the centre of the grid; turned for the others, all sweep the same way round. */
export const SUN_RAY = 'M12 5C11.9 3.8 12.4 2.7 13.6 2.15';

/** The arrow of `navigation` and `heading`, pointing up. */
export const BLADE = 'M12-.75Q13.1 9.75 19.25 17.5Q12 12 4.75 17.5Q10.9 9.75 12-.75Z';

// The box of the curve `tick` scales.
const TICK_WIDTH = 15.5;

/** An arc of an ellipse turned by `rotation`, from `from` on to `to` (less than a full turn). */
export function ellipseArc(cx, cy, rx, ry, rotation, from, to) {
  const cos = Math.cos(radians(rotation));
  const sin = Math.sin(radians(rotation));
  const at = (angle) => {
    const x = rx * Math.cos(radians(angle));
    const y = ry * Math.sin(radians(angle));
    return `${round(cx + x * cos - y * sin)} ${round(cy + x * sin + y * cos)}`;
  };
  return `M${at(from)}A${rx} ${ry} ${rotation} ${to - from > 180 ? 1 : 0} 1 ${at(to)}`;
}

export const arc = (cx, cy, r, from, to) => ellipseArc(cx, cy, r, r, 0, from, to);

export const ellipse = (cx, cy, rx, ry) =>
  `M${round(cx + rx)} ${cy}A${rx} ${ry} 0 1 1 ${round(cx - rx)} ${cy}A${rx} ${ry} 0 1 1 ${round(cx + rx)} ${cy}Z`;

export const circle = (cx, cy, r) => ellipse(cx, cy, r, r);

/**
 * An elliptical orbit with a planet of radius `r` on it, `at` degrees round it. Returns the orbit, which ends on
 * the planet's edge on both sides, and the planet.
 */
export function orbitWithPlanet(cx, cy, rx, ry, at, r) {
  const on = (angle) => [cx + rx * Math.cos(radians(angle)), cy + ry * Math.sin(radians(angle))];
  const [x, y] = on(at);
  // How far round the orbit, one way or the other, it leaves the planet.
  const reach = (way) => {
    let inside = 0;
    let outside = 90;
    for (let step = 0; step < 40; step++) {
      const middle = (inside + outside) / 2;
      const [px, py] = on(at + way * middle);
      if (Math.hypot(px - x, py - y) < r) inside = middle;
      else outside = middle;
    }
    return inside;
  };
  return [ellipseArc(cx, cy, rx, ry, 0, at + reach(1), at + 360 - reach(-1)), circle(round(x), round(y), r)];
}

/** A box with corners of radius `r`. */
export function box(x, y, w, h, r) {
  const corner = (dx, dy) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return (
    `M${round(x + r)} ${y}H${round(x + w - r)}${corner(r, r)}V${round(y + h - r)}${corner(-r, r)}` +
    `H${round(x + r)}${corner(-r, -r)}V${round(y + r)}${corner(r, -r)}Z`
  );
}

/** A polygon through `points` whose corners are softened over `r` units. */
export function polygon(points, r) {
  const toward = ([x, y], [tx, ty]) => {
    const length = Math.hypot(tx - x, ty - y);
    return `${round(x + ((tx - x) * r) / length)} ${round(y + ((ty - y) * r) / length)}`;
  };
  const [first, second] = points;
  // Starting mid-edge leaves every corner, the first one included, to the loop.
  let d = `M${round((first[0] + second[0]) / 2)} ${round((first[1] + second[1]) / 2)}`;
  for (let i = 1; i <= points.length; i++) {
    const point = points[i % points.length];
    const before = points[i - 1];
    const after = points[(i + 1) % points.length];
    d += `L${toward(point, before)}Q${round(point[0])} ${round(point[1])} ${toward(point, after)}`;
  }
  return `${d}Z`;
}

/** A star with sharp points, the first one up, whose sides curve inward, as light does. */
export function starlight(cx, cy, outer, inner, points) {
  const step = 360 / points;
  const tip = (i) => onCircle(cx, cy, outer, TOP + i * step).join(' ');
  const side = (i) => `Q${onCircle(cx, cy, inner, TOP + (i + 0.5) * step).join(' ')} ${tip(i + 1)}`;
  return `M${tip(0)}${Array.from({ length: points }, (_, i) => side(i)).join('')}Z`;
}

/** A ring that swings smoothly between two radii, `waves` times round. */
export function ripple(cx, cy, outer, inner, waves) {
  const turns = Array.from({ length: waves * 2 }, (_, i) => onCircle(cx, cy, i % 2 ? inner : outer, TOP + (i * 180) / waves));
  const between = (a, b) => `${round((a[0] + b[0]) / 2)} ${round((a[1] + b[1]) / 2)}`;
  return `M${between(turns.at(-1), turns[0])}${turns.map((p, i) => `Q${p.join(' ')} ${between(p, turns[(i + 1) % turns.length])}`).join('')}Z`;
}

/** An arrowhead with its tip at x,y, pointing along `heading`, whose two sides curve inward. */
export function barbs(x, y, heading, size = 6.25) {
  // Drawn pointing right, in units of `size` behind and beside the tip.
  const at = (behind, beside) => `${round(x - behind * size)} ${round(y + beside * size)}`;
  const d = `M${at(1.04, -1)}C${at(0.928, -0.408)} ${at(0.6, -0.088)} ${at(0, 0)}C${at(0.6, 0.088)} ${at(0.928, 0.408)} ${at(1.04, 1)}`;
  return turn(d, heading, x, y);
}

/** A curved check, `width` wide and centred on cx,cy. */
export function tick(cx, cy, width = TICK_WIDTH) {
  const scale = width / TICK_WIDTH;
  const at = (dx, dy) => `${round(cx + dx * scale)} ${round(cy + dy * scale)}`;
  return `M${at(-7.75, 1.35)}C${at(-5.45, 2.25)} ${at(-3.85, 3.85)} ${at(-2.75, 6.35)}C${at(-0.6, 0.55)} ${at(2.6, -3.45)} ${at(7.75, -6.35)}`;
}
