import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { loadSpec } from '../../design-spec/registry.js';
import { GRID, LINE, icons, undrawn } from '../src/index.js';

test('draws every listed name', () => {
  assert.deepEqual(undrawn, [], `no drawing for: ${undrawn.join(', ')}`);
});

test('lists every name once, alphabetically', () => {
  // Read as text: parsing keeps only the last of two equal keys.
  const text = readFileSync(new URL('../names.json', import.meta.url), 'utf8');
  const listed = Array.from(text.matchAll(/"([^"]+)"\s*:/g), ([, name]) => name);
  assert.deepEqual(listed, [...new Set(listed)].sort());
});

test('draws no two icons alike at rest', () => {
  const owners = new Map();
  for (const { name, rest } of icons) {
    const picture = JSON.stringify([rest.paths.toSorted(), rest.dots.toSorted()]);
    assert.ok(!owners.has(picture), `"${name}" draws the same as "${owners.get(picture)}"`);
    owners.set(picture, name);
  }
});

// An icon that encloses nothing has no tint, and looks the same selected.
test('tints every icon whose lines change when it is selected', () => {
  for (const { name, rest, selected } of icons) {
    if (!selected.fills.length) assert.deepEqual(selected.paths, rest.paths, `"${name}" closes without a tint`);
  }
});

test('draws with the grid and lines that rule C25 names', async () => {
  const spec = await loadSpec();
  const { requirement } = spec.pages.flatMap((page) => page.sections.flatMap((section) => section.rules)).find((rule) => rule.id === 'C25');
  for (const named of [`on a ${GRID} unit grid`, `with a ${LINE.regular} unit line, and ${LINE.small} below ${LINE.smallBelow};`]) {
    assert.ok(requirement.includes(named), `C25 does not say "${named}"`);
  }
});
