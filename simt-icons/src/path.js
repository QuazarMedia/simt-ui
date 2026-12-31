// Path data as geometry: parsed into lines and cubics, so that it can be cut and
// turned exactly on the curve. A segment is its control points (two for a line,
// four for a cubic); a subpath is a run of segments that a pen draws unlifted.

const EPSILON = 1e-6;
// Leftovers of a cut shorter than this read as dirt, not as a stroke.
const SHORTEST_PIECE = 1;

const SEPARATORS = /[\s,]*/y;
const COMMAND = /[MmLlHhVvCcSsQqTtAaZz]/y;
const NUMBER = /[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y;
// A flag is one digit, and may run straight into what follows it.
const FLAG = /[01]/y;

export const round = (value) => Math.round(value * 100) / 100;

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const near = (a, b) => distance(a, b) < EPSILON;

function scanner(d) {
  let at = 0;
  const take = (pattern) => {
    SEPARATORS.lastIndex = at;
    SEPARATORS.exec(d);
    pattern.lastIndex = SEPARATORS.lastIndex;
    const match = pattern.exec(d);
    if (match) at = pattern.lastIndex;
    return match?.[0];
  };
  const need = (pattern, what) => {
    const token = take(pattern);
    if (token === undefined) throw new Error(`Bad path data, expected ${what} at ${at} in "${d}"`);
    return Number(token);
  };
  return {
    command: () => take(COMMAND),
    number: () => need(NUMBER, 'a number'),
    flag: () => need(FLAG, 'an arc flag'),
    done: () => {
      SEPARATORS.lastIndex = at;
      SEPARATORS.exec(d);
      return SEPARATORS.lastIndex === d.length;
    },
  };
}

// An elliptical arc in SVG's endpoint form, as cubics of at most a quarter turn
// (the conversion of the SVG specification, appendix B.2).
function arcCubics(from, [rx, ry, rotation, large, sweep], to) {
  if (near(from, to)) return [];
  if (!rx || !ry) return [[from, to]];
  const phi = (rotation * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (from[0] - to[0]) / 2;
  const dy = (from[1] - to[1]) / 2;
  const x = cos * dx + sin * dy;
  const y = cos * dy - sin * dx;
  let a = Math.abs(rx);
  let b = Math.abs(ry);
  // Radii too small to reach the endpoint are scaled up until they do.
  const scale = Math.max(1, Math.hypot(x / a, y / b));
  a *= scale;
  b *= scale;
  const under = (a * y) ** 2 + (b * x) ** 2;
  const factor = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (a * b) ** 2 - under) / under);
  const ux = (factor * a * y) / b;
  const uy = (-factor * b * x) / a;
  const centre = [cos * ux - sin * uy + (from[0] + to[0]) / 2, sin * ux + cos * uy + (from[1] + to[1]) / 2];
  const start = Math.atan2((y - uy) / b, (x - ux) / a);
  let turned = Math.atan2((-y - uy) / b, (-x - ux) / a) - start;
  if (sweep && turned < 0) turned += 2 * Math.PI;
  if (!sweep && turned > 0) turned -= 2 * Math.PI;

  const count = Math.max(1, Math.ceil(Math.abs(turned) / (Math.PI / 2) - EPSILON));
  const step = turned / count;
  const handle = (4 / 3) * Math.tan(step / 4);
  const place = (u, v) => [centre[0] + a * u * cos - b * v * sin, centre[1] + a * u * sin + b * v * cos];
  let previous = from;
  return Array.from({ length: count }, (_, i) => {
    const t0 = start + i * step;
    const t1 = t0 + step;
    const end = i === count - 1 ? to : place(Math.cos(t1), Math.sin(t1));
    const cubic = [
      previous,
      place(Math.cos(t0) - handle * Math.sin(t0), Math.sin(t0) + handle * Math.cos(t0)),
      place(Math.cos(t1) + handle * Math.sin(t1), Math.sin(t1) - handle * Math.cos(t1)),
      end,
    ];
    previous = end;
    return cubic;
  });
}

/** Every M L H V C S Q T A Z, absolute and relative, as `[{ segments, closed }]`. */
export function segments(d) {
  const scan = scanner(d);
  const subpaths = [];
  let subpath = null;
  let pen = [0, 0];
  let start = [0, 0];
  let command;
  // The last control point, which S and T mirror.
  let control = null;

  const draw = (...drawn) => {
    if (!subpath) {
      subpath = { segments: [], closed: false };
      subpaths.push(subpath);
    }
    subpath.segments.push(...drawn);
    if (drawn.length) pen = drawn.at(-1).at(-1);
  };

  let moved = false;
  while (!scan.done()) {
    const next = scan.command();
    if (next) command = next;
    else if (!command || /z/i.test(command)) throw new Error(`Bad path data, expected a command in "${d}"`);
    const kind = command.toUpperCase();
    if (!moved && kind !== 'M') throw new Error(`Bad path data, it must start with M: "${d}"`);
    const relative = command !== kind;
    const origin = pen;
    const x = () => scan.number() + (relative ? origin[0] : 0);
    const y = () => scan.number() + (relative ? origin[1] : 0);
    const point = () => [x(), y()];
    const mirrored = (after) => (after.includes(control?.kind) ? [2 * pen[0] - control.point[0], 2 * pen[1] - control.point[1]] : pen);
    let nextControl = null;

    if (kind === 'M') {
      pen = start = point();
      subpath = null;
      moved = true;
      // Further pairs after a move are lines.
      command = relative ? 'l' : 'L';
    } else if (kind === 'Z') {
      if (subpath) {
        if (near(pen, start)) subpath.segments.at(-1)[subpath.segments.at(-1).length - 1] = start;
        else draw([pen, start]);
        subpath.closed = true;
      }
      pen = start;
      subpath = null;
    } else if (kind === 'L') draw([pen, point()]);
    else if (kind === 'H') draw([pen, [x(), pen[1]]]);
    else if (kind === 'V') draw([pen, [pen[0], y()]]);
    else if (kind === 'C' || kind === 'S') {
      const first = kind === 'C' ? point() : mirrored(['C', 'S']);
      const second = point();
      nextControl = { kind, point: second };
      draw([pen, first, second, point()]);
    } else if (kind === 'Q' || kind === 'T') {
      const handle = kind === 'Q' ? point() : mirrored(['Q', 'T']);
      const end = point();
      nextControl = { kind, point: handle };
      draw([pen, lerp(pen, handle, 2 / 3), lerp(end, handle, 2 / 3), end]);
    } else {
      const shape = [scan.number(), scan.number(), scan.number(), scan.flag(), scan.flag()];
      draw(...arcCubics(pen, shape, point()));
    }
    control = nextControl;
  }
  return subpaths;
}

function serialize(subpaths) {
  const numbers = (points) =>
    points
      .flat()
      .map(round)
      .map((value, i) => (i && value >= 0 ? ` ${value}` : `${value}`))
      .join('');
  return subpaths
    .map(({ segments: drawn, closed }) => {
      // Z draws a closing line itself.
      const written = closed && drawn.at(-1).length === 2 ? drawn.slice(0, -1) : drawn;
      const body = written.map((segment) => `${segment.length === 2 ? 'L' : 'C'}${numbers(segment.slice(1))}`).join('');
      return `M${numbers([drawn[0][0]])}${body}${closed ? 'Z' : ''}`;
    })
    .join('');
}

// De Casteljau: the two halves of a segment at parameter t.
function split(segment, t) {
  const left = [];
  const right = [];
  let points = segment;
  while (points.length) {
    left.push(points[0]);
    right.unshift(points.at(-1));
    points = points.slice(1).map((point, i) => lerp(points[i], point, t));
  }
  return [left, right];
}

const pointAt = (segment, t) => split(segment, t)[0].at(-1);
const between = (segment, t0, t1) => split(split(segment, t1)[0], t0 / t1)[1];

function lengthOf(segment, until = 1) {
  if (segment.length === 2) return distance(...segment) * until;
  // Simpson's rule over the speed along the curve.
  const hodograph = segment.slice(1).map((point, i) => [3 * (point[0] - segment[i][0]), 3 * (point[1] - segment[i][1])]);
  const speed = (t) => Math.hypot(...pointAt(hodograph, t));
  const steps = 32;
  const h = until / steps;
  let sum = speed(0) + speed(until);
  for (let i = 1; i < steps; i++) sum += (i % 2 ? 4 : 2) * speed(i * h);
  return (sum * h) / 3;
}

const totalLength = (drawn) => drawn.reduce((sum, segment) => sum + lengthOf(segment), 0);

// A position on a run of segments is u: the segment's index plus its parameter.
function slice(drawn, u0, u1) {
  const pieces = [];
  for (let i = Math.floor(u0); i < Math.min(drawn.length, Math.ceil(u1)); i++) {
    const t0 = Math.max(0, u0 - i);
    const t1 = Math.min(1, u1 - i);
    if (t1 - t0 > EPSILON) pieces.push(between(drawn[i], t0, t1));
  }
  return pieces;
}

// The u at which `length` units have been drawn.
function positionAt(drawn, length) {
  let left = length;
  for (const [i, segment] of drawn.entries()) {
    const own = lengthOf(segment);
    if (left <= own && own > 0) {
      let low = 0;
      let high = 1;
      for (let step = 0; step < 40; step++) {
        const middle = (low + high) / 2;
        if (lengthOf(segment, middle) < left) low = middle;
        else high = middle;
      }
      return i + low;
    }
    left -= own;
  }
  return drawn.length;
}

// The segment and parameter of the point nearest `target`, and its distance.
function nearest(drawn, target) {
  const samples = 100;
  let best = { gap: Infinity };
  drawn.forEach((segment, i) => {
    for (let k = 0; k <= samples; k++) {
      const gap = distance(pointAt(segment, k / samples), target);
      if (gap < best.gap) best = { gap, i, t: k / samples };
    }
  });
  const segment = drawn[best.i];
  let low = Math.max(0, best.t - 1 / samples);
  let high = Math.min(1, best.t + 1 / samples);
  for (let step = 0; step < 40; step++) {
    const third = (high - low) / 3;
    if (distance(pointAt(segment, low + third), target) < distance(pointAt(segment, high - third), target)) high -= third;
    else low += third;
  }
  return { i: best.i, t: low, gap: distance(pointAt(segment, low), target) };
}

/** How far `point` is from the nearest point of the path's strokes. */
export const gapTo = (d, point) => Math.min(...segments(d).map((subpath) => nearest(subpath.segments, point).gap));

/** Where each subpath starts and ends. */
export const ends = (d) => segments(d).flatMap(({ segments: drawn }) => [drawn[0][0], drawn.at(-1).at(-1)]);

// How many units are drawn before the point nearest `target`.
function lengthToNearest(drawn, target) {
  const { i, t } = nearest(drawn, target);
  return totalLength(drawn.slice(0, i)) + lengthOf(drawn[i], t);
}

const returns = (drawn) => near(drawn[0][0], drawn.at(-1).at(-1));

/**
 * Leaves `length` units of a closed contour undrawn, centred on its point
 * nearest `target`, as one open subpath from one side of the opening to the
 * other.
 */
export function openAt(d, target, length) {
  const subpaths = segments(d);
  if (subpaths.length !== 1 || !returns(subpaths[0].segments))
    throw new Error(`Only one closed contour can be opened, not "${d}"`);
  const drawn = subpaths[0].segments;
  const total = totalLength(drawn);
  if (total <= length) throw new Error(`The contour is no longer than its opening: "${d}"`);
  const from = (lengthToNearest(drawn, target) + length / 2) % total;
  const to = from + total - length;
  const u0 = positionAt(drawn, from);
  const kept =
    to <= total
      ? slice(drawn, u0, positionAt(drawn, to))
      : [...slice(drawn, u0, drawn.length), ...slice(drawn, 0, positionAt(drawn, to - total))];
  return serialize([{ segments: kept, closed: false }]);
}

// The stretches of a run of segments that lie outside a circle, as [u0, u1].
function outside(drawn, centre, radius) {
  const clear = (u) => {
    const i = Math.min(Math.floor(u), drawn.length - 1);
    return distance(pointAt(drawn[i], u - i), centre) >= radius;
  };
  const crossing = (a, b) => {
    const wasClear = clear(a);
    for (let step = 0; step < 40; step++) {
      const middle = (a + b) / 2;
      if (clear(middle) === wasClear) a = middle;
      else b = middle;
    }
    return a;
  };
  const kept = [];
  let from = clear(0) ? 0 : null;
  let previous = 0;
  drawn.forEach((segment, i) => {
    // Fine enough that no stroke crosses the circle between two samples.
    const samples = Math.max(16, Math.ceil(lengthOf(segment) * 20));
    for (let k = 1; k <= samples; k++) {
      const u = i + k / samples;
      if (clear(u) !== (from !== null)) {
        const edge = crossing(previous, u);
        if (from === null) from = edge;
        else {
          kept.push([from, edge]);
          from = null;
        }
      }
      previous = u;
    }
  });
  if (from !== null) kept.push([from, drawn.length]);
  return kept;
}

/**
 * Removes every part of the strokes inside the circle. Data that the circle does
 * not touch comes back exactly as written; data wholly inside it comes back empty.
 */
export function clearOf(d, { cx, cy, r }) {
  let cut = false;
  const result = segments(d).flatMap((subpath) => {
    const drawn = subpath.segments;
    const kept = outside(drawn, [cx, cy], r);
    if (kept.length === 1 && kept[0][0] === 0 && kept[0][1] === drawn.length) return [subpath];
    cut = true;
    const pieces = kept.map(([u0, u1]) => slice(drawn, u0, u1));
    // A closed contour has no real start: the pieces that meet there are one.
    if (pieces.length > 1 && returns(drawn) && kept[0][0] === 0 && kept.at(-1)[1] === drawn.length)
      pieces[0] = [...pieces.pop(), ...pieces[0]];
    return pieces
      .filter((piece) => totalLength(piece) >= SHORTEST_PIECE)
      .map((piece) => ({ segments: piece, closed: false }));
  });
  return cut ? serialize(result) : d;
}

// Path data with every point moved by `move`, which must keep lines and cubics what they are.
const mapped = (d, move) =>
  serialize(segments(d).map(({ segments: drawn, closed }) => ({ segments: drawn.map((segment) => segment.map(move)), closed })));

/** Path data scaled from the origin and then moved, baked into its numbers. */
export const scale = (d, factor, dx = 0, dy = 0) => mapped(d, ([x, y]) => [x * factor + dx, y * factor + dy]);

/** Path data flipped left to right about the upright line at `cx`, baked into its numbers. */
export const flip = (d, cx = 12) => mapped(d, ([x, y]) => [2 * cx - x, y]);

/** Path data turned clockwise about a point, baked into its numbers. */
export function turn(d, degrees, cx = 12, cy = 12) {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return mapped(d, ([x, y]) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]);
}

// Where a coordinate of a cubic turns back: the roots of its derivative.
function turningPoints([p0, p1, p2, p3]) {
  const a = 3 * (p1 - p2) + p3 - p0;
  const b = 2 * (p0 - 2 * p1 + p2);
  const c = p1 - p0;
  if (Math.abs(a) < EPSILON) return b ? [-c / b] : [];
  const root = Math.sqrt(b * b - 4 * a * c);
  return Number.isNaN(root) ? [] : [(-b + root) / (2 * a), (-b - root) / (2 * a)];
}

/** The box the path's centre line stays in: `{ minX, minY, maxX, maxY }`. */
export function bounds(d) {
  const points = segments(d).flatMap((subpath) =>
    subpath.segments.flatMap((segment) => {
      const extremes =
        segment.length === 4
          ? [0, 1].flatMap((axis) => turningPoints(segment.map((point) => point[axis]))).filter((t) => t > 0 && t < 1)
          : [];
      return [segment[0], segment.at(-1), ...extremes.map((t) => pointAt(segment, t))];
    }),
  );
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}
