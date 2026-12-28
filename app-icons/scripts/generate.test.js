import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { LINE, STATUS, TINT, icons } from '../../simt-icons/src/index.js';
import { bounds } from '../../simt-icons/src/path.js';
import { OUTPUTS, STATES, differences, generate, generateDrawables, propertyName, write } from './generate.js';

const names = Object.keys(JSON.parse(readFileSync(new URL('../../simt-icons/names.json', import.meta.url), 'utf8')));
const properties = (file) => Array.from(file.matchAll(/public val (\w+): ImageVector/g), ([, name]) => name);
const drawing = (paths, { fills = [], dots = [] } = {}) => ({ paths, fills, dots });
const entry = (name, states) => {
  const rest = drawing(['M4 4h4']);
  return { name, mirror: false, rest, selected: rest, status: rest, statusSelected: rest, ...states };
};

test('gives every listed name a property in every state, alphabetically', () => {
  const files = generate();
  const expected = names.map(propertyName);
  assert.equal(new Set(expected).size, names.length);
  for (const { holder } of STATES) assert.deepEqual(properties(files.get(`${holder}.kt`)), expected, holder);
});

test('keeps the icons out of the documentation, one page each', () => {
  const file = generate([entry('send'), entry('star')]).get('SimtIcons.kt');
  assert.equal(file.match(/@suppress \*\/\n    public val (Send|Star):/g).length, 2);
});

test('takes the numbers from the style of the set', () => {
  const style = generate().get('SimtIconStyle.kt');
  for (const line of [`LINE_REGULAR = ${LINE.regular}f`, `LINE_SMALL = ${LINE.small}f`, `STATUS_X = ${STATUS.cx}f`, `TINT = ${TINT}f`]) {
    assert.ok(style.includes(line), line);
  }
});

test('joins strokes and dots, and keeps tints apart', () => {
  const rest = drawing(['M1 1h2', 'M4 4h4'], { fills: ['M1 1Z', 'M2 2Z'], dots: ['M3 3Z', 'M5 5Z'] });
  const file = generate([entry('arrow-left', { rest, selected: rest })]).get('SimtIcons.kt');
  assert.match(file, /name = "SimtIcons.ArrowLeft",\n\s+strokes = "M1 1h2M4 4h4",\n\s+tints = listOf\("M1 1Z", "M2 2Z"\),\n\s+dots = "M3 3ZM5 5Z",/);
});

// Joined dots would cancel where they overlap with opposite windings.
test('draws no two dots over each other', () => {
  for (const { name, ...icon } of icons) {
    for (const { state } of STATES) {
      const boxes = icon[state].dots.map(bounds);
      boxes.forEach((a, i) =>
        boxes.slice(i + 1).forEach((b) => {
          assert.ok(a.maxX <= b.minX || b.maxX <= a.minX || a.maxY <= b.minY || b.maxY <= a.minY, `${name} ${state}`);
        }),
      );
    }
  }
});

test('shares the vector of an earlier state that draws the same', () => {
  const selected = drawing(['M4 4h4'], { fills: ['M1 1Z'] });
  const files = generate([entry('star', { selected, statusSelected: selected })]);
  assert.match(files.get('SimtStatusIcons.kt'), /get\(\) = SimtIcons\.Star\n/);
  assert.match(files.get('SimtStatusSelectedIcons.kt'), /get\(\) = SimtIcons\.Selected\.Star\n/);
  assert.doesNotMatch(files.get('SimtSelectedIcons.kt'), /get\(\) = SimtIcons/);
});

test('mirrors only the icons that point somewhere', () => {
  const file = generate([entry('send', { mirror: true }), entry('star')]).get('SimtIcons.kt');
  assert.equal(file.match(/mirror = true/g).length, 1);
  assert.match(file, /name = "SimtIcons.Send",\n\s+strokes = "M4 4h4",\n\s+mirror = true,/);
});

test('refuses what it cannot write', () => {
  const bad = (rest) => () => generate([entry('star', { rest })]);
  assert.throws(bad(drawing(['L4 4'])), /start with M/);
  assert.throws(bad(drawing(['M4 4"'])), /Not path data/);
  assert.throws(() => generate([entry('selected')]), /"selected"/);
});

test('names every file that is changed, missing or left over, and repairs them', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'app-icons-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const files = generate([entry('star')]);
  write(files, directory);
  assert.deepEqual(differences(files, directory), []);

  writeFileSync(join(directory, 'SimtIcons.kt'), 'changed');
  rmSync(join(directory, 'SimtIconStyle.kt'));
  writeFileSync(join(directory, 'Old.kt'), 'left over');
  assert.deepEqual(differences(files, directory), ['Old.kt', 'SimtIconStyle.kt', 'SimtIcons.kt']);

  write(files, directory);
  assert.deepEqual(differences(files, directory), []);
  assert.deepEqual(readdirSync(directory).sort(), [...files.keys()].sort());
});

test('gives every icon one drawable, named for it behind the prefix', () => {
  const files = generateDrawables();
  assert.deepEqual([...files.keys()], names.map((name) => `simt_${name.replaceAll('-', '_')}.xml`));
});

test('draws the icon at rest: black strokes in the regular line, dots as fills, a mirror', () => {
  const rest = drawing(['M1 1h2', 'M4 4h4'], { dots: ['M3 3Z', 'M5 5Z'] });
  const selected = drawing(['M9 9h1'], { fills: ['M1 1Z'] });
  const xml = generateDrawables([entry('arrow-left', { rest, selected, mirror: true })]).get('simt_arrow_left.xml');
  assert.match(xml, /android:width="24dp"\n\s+android:height="24dp"\n\s+android:autoMirrored="true"\n\s+android:viewportWidth="24"/);
  assert.match(
    xml,
    new RegExp(
      `pathData="M1 1h2M4 4h4"\\n\\s+android:strokeColor="#FF000000"\\n\\s+android:strokeLineCap="round"` +
        `\\n\\s+android:strokeLineJoin="round"\\n\\s+android:strokeWidth="${LINE.regular}" />`,
    ),
  );
  assert.match(xml, /android:fillColor="#FF000000"\n\s+android:pathData="M3 3ZM5 5Z" \/>/);
  assert.doesNotMatch(xml, /M9 9h1|\?attr/);
  assert.doesNotMatch(generateDrawables([entry('star')]).get('simt_star.xml'), /autoMirrored/);
});

test('refuses a drawable it cannot write', () => {
  assert.throws(() => generateDrawables([entry('Star')]), /resource name/);
  assert.throws(() => generateDrawables([entry('star.fill')]), /resource name/);
  assert.throws(() => generateDrawables([entry('star', { rest: drawing(['M4 4<']) })]), /Not path data/);
});

test('claims only the generated drawables of a folder that holds others', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'app-icons-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { owns } = OUTPUTS.find(({ generate: files }) => files === generateDrawables);
  const files = generateDrawables([entry('star')]);
  write(files, directory, owns);
  writeFileSync(join(directory, 'launcher.xml'), 'own');
  writeFileSync(join(directory, 'simt_old.xml'), 'left over');
  writeFileSync(join(directory, 'simt_star.xml'), 'changed');
  assert.deepEqual(differences(files, directory, owns), ['simt_old.xml', 'simt_star.xml']);

  write(files, directory, owns);
  assert.deepEqual(readdirSync(directory).sort(), ['launcher.xml', 'simt_star.xml']);
});
