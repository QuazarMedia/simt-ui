// The helpers drawings are written with. Each returns path data. Angles are in
// degrees, clockwise, with 0 to the right.
import { round } from './path.js';

export { turn } from './path.js';

const radians = (degrees) => (degrees * Math.PI) / 180;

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
