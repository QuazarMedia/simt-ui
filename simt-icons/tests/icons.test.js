import assert from 'node:assert/strict';
import { test } from 'node:test';

import names from '../names.json' with { type: 'json' };
import { GRID, LINE, STATUS, icon, iconSvg, icons, undrawn } from '../src/index.js';
import { bounds, segments } from '../src/path.js';
import { resolve } from '../src/resolve.js';

const STATES = ['rest', 'selected', 'status', 'statusSelected'];
const SAFE = { from: 0.8, to: 23.2 };
const NAMES = { 'arrow-down': ['ArrowDown'], nfc: ['Nfc'], 'qr-code': ['QrCode'] };
const LINE_DRAWING = { lines: ['M4 4h4'] };

test('publishes the drawn names once each, sorted', () => {
  const drawn = icons.map((entry) => entry.name);
  assert.deepEqual(drawn, [...drawn].sort());
  assert.deepEqual([...drawn, ...undrawn].sort(), Object.keys(names).sort());
  assert.equal(icon('search').label, 'Search');
  assert.deepEqual(icon('search').aliases, names.search);
  assert.equal(icon('send').mirror, true);
  assert.equal(icon('search').mirror, false);
  assert.throws(() => icon('nope'), /"nope"/);
});

test('writes labels as sentences', () => {
  const { icons: made } = resolve(NAMES, { 'a-z': { 'arrow-down': LINE_DRAWING, nfc: LINE_DRAWING, 'qr-code': LINE_DRAWING } });
  assert.deepEqual(made.map((entry) => entry.label), ['Arrow down', 'NFC', 'QR code']);
});

test('keeps every drawing, its line included, inside the grid', () => {
  const half = LINE.small / 2;
  for (const entry of icons) {
    for (const state of ['rest', 'selected']) {
      const { paths, fills, dots } = entry[state];
      for (const d of [...paths, ...fills, ...dots]) {
        const { minX, minY, maxX, maxY } = bounds(d);
        assert.ok(Math.min(minX, minY) - half >= SAFE.from && Math.max(maxX, maxY) + half <= SAFE.to, `${entry.name} leaves the grid`);
      }
    }
  }
});

test('keeps the arrow a bearing turns upright and inside the grid at every angle', () => {
  // The room a full turn about the middle has: from there to the live area's edge, less half the line.
  const room = GRID / 2 - 1.5 - LINE.regular / 2;
  const [outline] = icon('heading').selected.paths;
  const { minX, maxX } = bounds(outline);
  assert.ok(Math.abs((minX + maxX) / 2 - GRID / 2) < 0.01, 'off the vertical centre line');
  // The blade's sides curve inward, so its corners reach furthest.
  for (const [[x, y]] of segments(outline)[0].segments) assert.ok(Math.hypot(x - GRID / 2, y - GRID / 2) <= room, 'turns out of the grid');
});

test('gives every state plain path data', () => {
  for (const entry of icons) {
    for (const state of STATES) {
      assert.deepEqual(Object.keys(entry[state]), ['paths', 'fills', 'dots']);
      for (const d of Object.values(entry[state]).flat()) assert.match(d, /^M[MmLlHhVvCcSsQqTtAaZz0-9eE.\s,+-]+$/, entry.name);
    }
  }
});

test('opens the orbit at rest and closes and tints it when selected', () => {
  const { rest, selected } = icon('bookmark');
  assert.ok(!rest.paths[0].endsWith('Z'));
  assert.ok(selected.paths[0].endsWith('Z'));
  assert.deepEqual(selected.fills, [selected.paths[0]]);
  assert.deepEqual(rest.fills, []);
});

test('draws the line at rest and adds its closing and tint when selected', () => {
  const drawing = { line: 'M4 12h16', closing: 'M4 12v4h16v-4', lines: ['M4 4h4'], fill: ['M4 12h16v4z'] };
  const [{ rest, selected }] = resolve(NAMES, { n: { nfc: drawing } }).icons;
  assert.deepEqual(rest, { paths: [drawing.line, ...drawing.lines], fills: [], dots: [] });
  assert.deepEqual(selected, { paths: [drawing.line, drawing.closing, ...drawing.lines], fills: drawing.fill, dots: [] });
});

test('takes a closing that reaches the line or another stroke', () => {
  const drawing = { line: 'M4 12h8', closing: 'M12 12.1 16 4M4 4v8', lines: ['M16 4h4', 'M4 4h4'] };
  assert.equal(resolve(NAMES, { n: { nfc: drawing } }).icons.length, 1);
});

test('keeps the strokes of a status state clear of the dot', () => {
  const room = STATUS.r + STATUS.clear;
  for (const entry of icons) {
    for (const d of [...entry.status.paths, ...entry.statusSelected.paths]) {
      const onPath = segments(d).flatMap((subpath) => subpath.segments.flatMap((segment) => [segment[0], segment.at(-1)]));
      for (const [x, y] of onPath) assert.ok(Math.hypot(x - STATUS.cx, y - STATUS.cy) > room - 0.02, entry.name);
    }
  }
});

test('fills what a drawing says, and drops a dot under the status dot', () => {
  const drawing = { lines: ['M4 4h4'], fill: ['M4 4h4v4z'], dots: ['M18 5h1v1z', 'M5 18h1v1z'] };
  const [made] = resolve(NAMES, { n: { nfc: drawing } }).icons;
  assert.deepEqual(made.selected.fills, drawing.fill);
  assert.deepEqual(made.rest.dots, drawing.dots);
  assert.deepEqual(made.status.dots, [drawing.dots[1]]);
});

for (const [fault, files, message, table = NAMES] of [
  ['a drawing with no name', { n: { nope: LINE_DRAWING } }, /"nope" is drawn in n\.js and is not in names\.json/],
  ['an alias two names claim', {}, /"Same" is claimed by both "a" and "b"/, { a: ['Same'], b: ['Same'] }],
  ['a drawing in the wrong file', { c: { nfc: LINE_DRAWING } }, /"nfc" does not belong in c\.js/],
  ['an unknown field', { n: { nfc: { ...LINE_DRAWING, strokes: [] } } }, /"nfc" has the unknown field "strokes"/],
  ['lines that are not a list', { n: { nfc: { lines: 'M0 0h1' } } }, /"nfc" has a bad value in "lines"/],
  ['no orbit, line or lines', { n: { nfc: { mirror: true } } }, /"nfc" needs an orbit, a line or lines/],
  ['a line beside an orbit', { n: { nfc: { line: 'M4 4h4', orbit: 'M4 4h4v4z' } } }, /"nfc" has both a line and an orbit/],
  ['a closing without a line', { n: { nfc: { ...LINE_DRAWING, closing: 'M4 4h4' } } }, /"nfc" has a closing without a line/],
  ['openAt without an orbit', { n: { nfc: { ...LINE_DRAWING, openAt: [4, 4] } } }, /"nfc" has openAt without an orbit/],
  ['a closing that ends off the drawing', { n: { nfc: { line: 'M4 4h4', closing: 'M8 4v4' } } }, /"nfc": the closing ends off the drawing at 8 8/],
  ['an orbit that is not closed', { n: { nfc: { orbit: 'M0 0h9' } } }, /"nfc": Only one closed contour/],
]) {
  test(`refuses ${fault}`, () => assert.throws(() => resolve(table, files), message));
}

test('writes an SVG with the line its size needs', () => {
  assert.match(iconSvg('search', { size: 16 }), new RegExp(`stroke-width="${LINE.small}"`));
  assert.match(iconSvg('search', { size: 20 }), new RegExp(`stroke-width="${LINE.regular}"`));
  assert.match(iconSvg('search'), new RegExp(`width="24".*stroke-width="${LINE.regular}"`));
});

test('hides an untitled SVG and names a titled one', () => {
  assert.match(iconSvg('search'), /aria-hidden="true"/);
  const titled = iconSvg('search', { title: 'Find <a> "thing"' });
  assert.match(titled, /role="img"><title>Find &lt;a&gt; &quot;thing&quot;<\/title>/);
  assert.doesNotMatch(titled, /aria-hidden/);
});

test('draws the status dot only when asked, in the colour given', () => {
  assert.doesNotMatch(iconSvg('search'), /<circle/);
  assert.match(iconSvg('search', { status: '#f00"' }), /<circle cx="18.36" cy="5.64" r="2.25" fill="#f00&quot;"/);
  assert.match(iconSvg('search', { selected: true }), /fill-opacity="0.18"/);
});
