import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SLASH, arc, barbs, box, circle, ellipse, ellipseArc, orbitWithPlanet, polygon, ripple, starlight, tick } from '../src/geometry.js';
import { bounds, clearOf, ends as subpathEnds, flip, gapTo, openAt, scale, segments, turn } from '../src/path.js';

const points = (d) => segments(d).map((subpath) => subpath.segments.map((segment) => segment.map((p) => p.map((v) => +v.toFixed(3)))));
const ends = (d) => {
  const [subpath] = segments(d);
  return [subpath.segments[0][0], subpath.segments.at(-1).at(-1)];
};
// Points along every stroke, for measuring what is where.
const sample = (d, count = 400) =>
  segments(d).flatMap((subpath) =>
    subpath.segments.flatMap((segment) =>
      Array.from({ length: count + 1 }, (_, k) => {
        let list = segment;
        while (list.length > 1) list = list.slice(1).map((p, i) => p.map((v, axis) => list[i][axis] + ((v - list[i][axis]) * k) / count));
        return list[0];
      }),
    ),
  );
const serialized = ([[x, y], ...rest]) => `M${x} ${y}${rest.length === 1 ? 'L' : 'C'}${rest.flat().join(' ')}`;
const polyline = (segment) => {
  const along = sample(serialized(segment));
  return along.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - along[i][0], p[1] - along[i][1]), 0);
};
// Measured independently of the module's own integration.
const length = (d) =>
  segments(d)
    .flatMap((subpath) => subpath.segments)
    .reduce((sum, segment) => sum + polyline(segment), 0);
const distanceTo = (d, [x, y]) => Math.min(...sample(d, 2000).map((p) => Math.hypot(p[0] - x, p[1] - y)));

test('reads lines, absolute and relative, with repeats', () => {
  assert.deepEqual(points('M1 2L3 4 5 6h1H8v-1V0'), [
    [
      [[1, 2], [3, 4]],
      [[3, 4], [5, 6]],
      [[5, 6], [6, 6]],
      [[6, 6], [8, 6]],
      [[8, 6], [8, 5]],
      [[8, 5], [8, 0]],
    ],
  ]);
  assert.deepEqual(points('m1 1 2 0m1 1l1 0'), [[[[1, 1], [3, 1]]], [[[4, 2], [5, 2]]]]);
});

test('reads curves, mirroring the handle for S and T', () => {
  const [[first, second]] = points('M0 0C0 1 1 2 2 2S4 1 4 0');
  assert.deepEqual(first, [[0, 0], [0, 1], [1, 2], [2, 2]]);
  assert.deepEqual(second, [[2, 2], [3, 2], [4, 1], [4, 0]]);
  assert.deepEqual(points('M0 0c0 1 1 2 2 2s2-1 2-2'), [[first, second]]);
  const [[quad, smooth]] = points('M0 0Q3 3 6 0T12 0');
  assert.deepEqual(quad, [[0, 0], [2, 2], [4, 2], [6, 0]]);
  assert.deepEqual(smooth, [[6, 0], [8, -2], [10, -2], [12, 0]]);
  assert.deepEqual(points('M0 0q3 3 6 0t6 0'), [[quad, smooth]]);
});

test('reads compact numbers and arc flags run together', () => {
  assert.deepEqual(points('M1.5.5L-1-2 1e1.5'), [[[[1.5, 0.5], [-1, -2]], [[-1, -2], [10, 0.5]]]]);
  assert.deepEqual(points('M0 0a1 1 0 01.5.5'), points('M0 0A1 1 0 0 1 0.5 0.5'));
  assert.deepEqual(points('M0 0a1 1 0 1 0 2 0'), points('M0 0a1 1 0 102 0'));
});

test('turns arcs into cubics that stay on the circle', () => {
  for (const [x, y] of sample(circle(12, 12, 9))) assert.ok(Math.abs(Math.hypot(x - 12, y - 12) - 9) < 0.005);
  assert.deepEqual(points('M0 0A0 1 0 0 1 2 0'), [[[[0, 0], [2, 0]]]]);
  // Radii too small to span the chord are scaled up.
  assert.ok(Math.abs(bounds('M0 0A1 1 0 0 1 4 0').minY + 2) < 0.01);
});

test('closes with Z and starts again from the start', () => {
  const [first, second] = segments('M0 0h4v4zl1 1');
  assert.equal(first.closed, true);
  assert.equal(first.segments.length, 3);
  assert.deepEqual(second.segments, [[[0, 0], [1, 1]]]);
});

test('names bad path data', () => {
  assert.throws(() => segments('L1 1'), /start with M/);
  assert.throws(() => segments('M1'), /a number/);
  assert.throws(() => segments('M0 0a1 1 0 2 1 1 1'), /arc flag/);
  assert.throws(() => segments('M0 0Z 1 1'), /a command/);
});

for (const [shape, contour, target] of [
  ['circle', circle(12, 12, 9), [18.36, 5.64]],
  ['circle at its start', circle(12, 12, 9), [21, 12]],
  ['rounded box', box(3, 4.5, 18, 15, 3), [17, 4.5]],
  ['cubic contour', 'M5 5C9 1 15 1 19 5S23 15 19 19 9 23 5 19 1 9 5 5Z', [19, 5]],
]) {
  test(`opens a ${shape} by the length asked, as one subpath`, () => {
    const opened = openAt(contour, target, 3.6);
    assert.equal(segments(opened).length, 1);
    assert.ok(!opened.endsWith('Z'));
    assert.ok(Math.abs(length(contour) - length(opened) - 3.6) < 0.05, `removed ${length(contour) - length(opened)}`);
    const [from, to] = ends(opened);
    for (const end of [from, to]) assert.ok(distanceTo(contour, end) < 0.02);
    // The opening is centred on the point nearest the target.
    assert.ok(Math.abs(Math.hypot(from[0] - target[0], from[1] - target[1]) - Math.hypot(to[0] - target[0], to[1] - target[1])) < 0.1);
  });
}

test('refuses to open what is not one closed contour', () => {
  assert.throws(() => openAt('M0 0h4', [0, 0], 1), /closed contour/);
  assert.throws(() => openAt(`${circle(5, 5, 2)}${circle(15, 15, 2)}`, [0, 0], 1), /closed contour/);
  assert.throws(() => openAt(circle(5, 5, 0.5), [0, 0], 3.6), /no longer than/);
});

test('clears a circle out of the strokes', () => {
  const hole = { cx: 18.36, cy: 5.64, r: 3.75 };
  const cleared = clearOf(`${circle(12, 12, 9)}M12 5.64h12`, hole);
  assert.ok(distanceTo(cleared, [hole.cx, hole.cy]) > hole.r - 0.02);
  // The circle's own start is not a seam: it stays one stroke.
  assert.equal(segments(clearOf(circle(12, 12, 9), hole)).length, 1);
  assert.equal(segments(cleared).length, 3);
});

test('drops the crumbs a cut leaves, and everything it covers', () => {
  const hole = { cx: 5, cy: 0, r: 2 };
  assert.equal(segments(clearOf('M2.5 0H12', hole)).length, 1);
  assert.equal(clearOf('M4 0h2', hole), '');
  // A dot the cut never reaches is not a crumb.
  assert.equal(segments(clearOf('M12 0h.01M0 0H10', hole)).length, 3);
});

test('returns untouched data verbatim', () => {
  const d = 'M1 20h4a2 2 0 011 1';
  assert.equal(clearOf(d, { cx: 18, cy: 5, r: 3 }), d);
});

test('turns path data about a point', () => {
  assert.equal(turn('M12 4h4', 90), 'M20 12L20 16');
  assert.equal(turn('M1 0H2', 180, 0, 0), 'M-1 0L-2 0');
  assert.ok(turn(box(2, 2, 4, 4, 1), 45).endsWith('Z'));
});

test('flips path data left to right', () => {
  assert.equal(flip('M1 2H4V6'), 'M23 2L20 2L20 6');
  assert.equal(flip('M1 0H2', 0), 'M-1 0L-2 0');
});

test('scales path data from the origin and then moves it', () => {
  assert.equal(scale('M2 4h4V8', 0.5, 1, 2), 'M2 4L4 4L4 6');
  assert.equal(scale('M1 2h2', 2), 'M2 4L6 4');
  assert.deepEqual(bounds(scale(circle(12, 12, 4), 0.5, 3, -1)), { minX: 7, minY: 3, maxX: 11, maxY: 7 });
});

test('bounds a curve by its extremes, not its handles', () => {
  assert.deepEqual(bounds('M0 0C0 4 4 4 4 0'), { minX: 0, minY: 0, maxX: 4, maxY: 3 });
});

test('draws the shapes the helpers name', () => {
  const near = (actual, expected) => Object.entries(expected).forEach(([key, value]) => assert.ok(Math.abs(actual[key] - value) < 0.02, key));
  near(bounds(circle(12, 12, 9)), { minX: 3, minY: 3, maxX: 21, maxY: 21 });
  near(bounds(ellipse(12, 12, 9, 4)), { minX: 3, minY: 8, maxX: 21, maxY: 16 });
  near(bounds(arc(12, 12, 9, 0, 90)), { minX: 12, minY: 12, maxX: 21, maxY: 21 });
  near(bounds(ellipseArc(12, 12, 9, 4, 90, 0, 180)), { minX: 8, minY: 3, maxX: 12, maxY: 21 });
  near(bounds(box(3, 4, 18, 15, 3)), { minX: 3, minY: 4, maxX: 21, maxY: 19 });
  const square = polygon([[2, 2], [10, 2], [10, 10], [2, 10]], 1);
  near(bounds(square), { minX: 2, minY: 2, maxX: 10, maxY: 10 });
  assert.ok(distanceTo(square, [2, 2]) > 0.3);
});

test('ends an orbit on the edge of its planet', () => {
  const [ring, planet] = orbitWithPlanet(12, 12, 10, 5, 135, 1.7);
  const { minX, minY, maxX, maxY } = bounds(planet);
  const centre = [(minX + maxX) / 2, (minY + maxY) / 2];
  for (const [x, y] of ends(ring)) assert.ok(Math.abs(Math.hypot(x - centre[0], y - centre[1]) - 1.7) < 0.02);
  assert.ok(gapTo(ellipse(12, 12, 10, 5), centre) < 0.01);
});

test('measures the gap from a point to the nearest stroke', () => {
  const d = 'M0 0h10M0 5h10';
  assert.ok(Math.abs(gapTo(d, [3, 1]) - 1) < 1e-6);
  assert.ok(Math.abs(gapTo(d, [13, 9]) - 5) < 1e-6);
  assert.ok(gapTo(circle(12, 12, 9), [12, 3]) < 0.01);
  assert.deepEqual(subpathEnds(d), [[0, 0], [10, 0], [0, 5], [10, 5]]);
});

test('puts the tips of a starlight at the outer radius and curves its sides inward', () => {
  const star = starlight(12, 12, 10, 2, 4);
  const [subpath] = segments(star);
  assert.equal(subpath.closed, true);
  assert.deepEqual(subpath.segments.map((segment) => segment[0]), [[12, 2], [22, 12], [12, 22], [2, 12]]);
  assert.ok(gapTo(star, [12, 12]) < 10 / Math.SQRT2 - 1);
});

test('swings a ripple between its radii', () => {
  const ring = ripple(12, 12, 10, 7, 8);
  const radii = sample(ring).map(([x, y]) => Math.hypot(x - 12, y - 12));
  assert.equal(segments(ring)[0].closed, true);
  assert.ok(Math.max(...radii) <= 10.01 && Math.min(...radii) >= 6.99);
  assert.ok(Math.max(...radii) - Math.min(...radii) > 1);
});

for (const heading of [0, 90, -45]) {
  test(`draws barbs symmetrical about a heading of ${heading}, through their tip`, () => {
    const d = barbs(20, 12, heading, 5);
    const level = turn(d, -heading, 20, 12);
    const [subpath] = segments(level);
    assert.equal(segments(level).length, 1);
    const tip = subpath.segments[0].at(-1);
    assert.ok(Math.hypot(tip[0] - 20, tip[1] - 12) < 0.02);
    for (const [x, y] of sample(level, 20)) assert.ok(distanceTo(level, [x, 24 - y]) < 0.03);
    assert.ok(bounds(level).maxX < 20.02);
  });
}

test('centres a tick in a box as wide as asked', () => {
  for (const [width, height, d] of [
    [15.5, 12.7, tick(12, 12)],
    [31, 25.4, tick(12, 12, 31)],
  ]) {
    const { minX, minY, maxX, maxY } = bounds(d);
    for (const [actual, expected] of [[maxX - minX, width], [maxY - minY, height], [(minX + maxX) / 2, 12], [(minY + maxY) / 2, 12]])
      assert.ok(Math.abs(actual - expected) < 0.05, `${actual} for ${expected}`);
  }
});

test('strikes an -off icon from the upper left to the lower right', () => {
  assert.deepEqual(subpathEnds(SLASH), [[4, 4], [20, 20]]);
});
