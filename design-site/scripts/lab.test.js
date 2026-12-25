import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generatedOutputs } from './build.js';
import { aliveAt, alivenessViolations, cssRules, mediaMatches } from './aliveness.js';
import { classesIn } from '../src/site/stylesheets.js';
import { latest, products } from '../src/site/product.js';

// The living lab (plan 0003, X06): one page where the living layer runs.
const outputs = generatedOutputs();
const lab = outputs.get('lab/index.html');
const living = products.find((p) => p.version === latest).spec.living;
const labData = JSON.parse(/<script type="application\/json" data-lab-data>([\s\S]*?)<\/script>/.exec(lab)[1]);
const dist = (path) => readFileSync(new URL(`../dist/${path}`, import.meta.url), 'utf8');

test('the lab is a page of the edition with a living layer, and only of it', () => {
  assert(outputs.has('lab/index.html') && outputs.has('v/2.5.0/lab/index.html'));
  for (const archived of ['v/2.4.0', 'v/2.3.0']) {
    assert(![...outputs.keys()].some((path) => path.startsWith(`${archived}/lab`)), `${archived} has no lab`);
    assert.doesNotMatch(outputs.get(`${archived}/index.html`), />Lab</, `${archived} links no lab`);
  }
  assert.match(outputs.get('sitemap.xml'), /<loc>https:\/\/design\.simt\.app\/lab<\/loc>/);
  // An archived edition has no lab, so the picker sends a reader to its overview.
  assert.match(lab, /<option value="\/v\/2\.4\.0">Cosmos 2\.4\.0<\/option>/);
  assert.equal(lab.match(/<h1\b/g).length, 1);
});

test('the lab reads whole without scripting: the stage is themed and every number is in a table', () => {
  // The stage is drawn in the first preset's theme by the build.
  const stage = /<[^>]*\bdata-lab-stage\b[^>]*>/.exec(lab)[0];
  const stageStyle = /style="([^"]+)"/.exec(stage)[1];
  const first = living.themeFromSeed(Object.keys(labData.presets)[0]);
  assert(stageStyle.includes(`--l-action:${first.deepSpace.action}`), 'the stage carries the derived action role');
  for (const spring of living.springs) assert(lab.includes(`<b>${spring.name}</b>`), `spring ${spring.name}`);
  for (const material of living.materials) assert(lab.includes(`data-lab-material="${material.name}"`), `material ${material.name}`);
  for (const form of living.formFactors) assert(lab.includes(`data-lab-form-row="${form.name}"`), `form factor ${form.name}`);
  for (const motif of Object.keys(living.motifSenses)) assert(lab.includes(`<code>${motif}</code>`), `sense pairing ${motif}`);
});

test('every preset seed is the engine’s own theme, so the lab never hand-tunes a role (C41)', () => {
  // A preset carries the roles the device frames paint, each exactly as the engine derives it.
  for (const [seed, theme] of Object.entries(labData.presets)) {
    const derived = living.themeFromSeed(seed);
    for (const profile of ['deepSpace', 'daylight', 'watchAmbient']) {
      assert(Object.keys(theme[profile]).length >= 5, `${seed} ${profile} carries its roles`);
      for (const [role, value] of Object.entries(theme[profile])) assert.equal(value, derived[profile][role], `${seed} ${profile} ${role}`);
    }
  }
});

test('the seed engine the lab loads is the specification’s own, re-pointed and complete', async () => {
  const seed = dist('assets/engine/seed.js');
  assert.deepEqual([...seed.matchAll(/^import .* from '([^']+)';$/gm)].map(([, from]) => from), ['./color.js']);
  assert.doesNotMatch(dist('assets/engine/color.js'), /^(?:import|export \* from)/m);
  const engine = await import(new URL('../dist/assets/engine/seed.js', import.meta.url));
  for (const fixture of living.SEED_FIXTURE) assert.deepEqual(engine.themeFromSeed(fixture), living.themeFromSeed(fixture), fixture);
  assert.equal(labData.engine, '/assets/engine/seed.js');
});

test('sound is off until the reader turns it on, and nothing plays by itself (C38)', () => {
  assert.match(lab, /<button type="button" class="pill" data-lab-sound aria-pressed="false">Sound off<\/button>/);
  for (const [, attributes] of lab.matchAll(/<button([^>]*data-lab-earcon[^>]*)>/g)) assert.match(attributes, /aria-disabled="true"/);
  assert.doesNotMatch(lab, /<audio|<video|autoplay/);
  const client = readFileSync(new URL('../client/lab.js', import.meta.url), 'utf8');
  // The audio context is created only by the sound toggle, and every earcon is held under the published peak.
  assert.equal(client.match(/new AudioContext\(\)/g).length, 1);
  assert.match(client, /Math\.min\(gain, senses\.peak\)/);
  assert.equal(labData.senses.peak, living.EARCON_PEAK_GAIN);
});

test('the lab spends its aliveness budget class by class (C10, C40)', () => {
  const sheets = [...lab.matchAll(/<link rel="stylesheet" href="\/styles\/([\w-]+)\.css">/g)].map(([, name]) => name);
  assert.deepEqual(sheets, ['site', 'lab']);
  const rules = sheets.flatMap((name) => cssRules(dist(`styles/${name}.css`)));
  const at = (width, pointer) => aliveAt(rules, classesIn(lab), { width, pointer });
  assert.deepEqual(at(1400, 'fine'), { blurRegions: ['.design-header', '.lab-dock', '.lab-pane'], ambientMotions: ['.lab-aurora'] });
  assert.deepEqual(at(1920, 'fine'), at(1400, 'fine'), 'a wide desk is still a desk');
  assert.deepEqual(at(1920, 'coarse'), { blurRegions: ['.design-header'], ambientMotions: ['.lab-aurora'] });
  assert.deepEqual(at(400, 'coarse'), { blurRegions: ['.design-header', '.lab-pane'], ambientMotions: ['.lab-aurora'] });
  assert.deepEqual(at(200, 'coarse'), { blurRegions: [], ambientMotions: [] });
  assert.deepEqual(alivenessViolations('lab/index.html', rules, lab), []);
});

test('the aliveness guard counts what a page would run and refuses what it cannot read', () => {
  const page = '<div class="a"></div><div class="b"></div><div class="c"></div>';
  const rules = cssRules(
    '@layer site, modes; @layer site { .a, .b, .c { backdrop-filter: blur(8px); } .spin { animation: busy 0.8s linear infinite; } .a { animation: drift 40s linear infinite; } @media (max-width: 839px) { .c { backdrop-filter: none; } } }',
  );
  const violations = alivenessViolations('x.html', rules, page);
  // Three regions on a wide coarse screen (a wall allows one) and at the watch edge.
  assert(violations.some((line) => line.startsWith('x.html: 3 blurRegions at 1600px with a coarse pointer, where wall allows 1')));
  assert(violations.some((line) => line.startsWith('x.html: 2 blurRegions at 0px')));
  assert(!violations.some((line) => /at 400px/.test(line)), 'two regions fit a phone once .c turns opaque');
  // A short loop is a busy indicator, and a class not on the page spends nothing.
  assert.deepEqual(aliveAt(rules, classesIn(page), { width: 1000, pointer: 'fine' }).ambientMotions, ['.a']);
  assert.equal(mediaMatches('(min-width: 1600px) and (pointer: coarse), (max-width: 239px)', { width: 200, pointer: 'fine' }), true);
  assert.throws(() => mediaMatches('(orientation: portrait)', { width: 400, pointer: 'coarse' }), /cannot read the media query/);
  assert.deepEqual(cssRules('@container (width < 26rem) { .a { position: absolute; } }'), []);
  assert.throws(() => cssRules('@container (width < 26rem) { .a { animation: drift 40s infinite; } }'), /cannot read @container/);
  assert.throws(() => cssRules('@scope (.a) { .b { color: red; } }'), /cannot read @scope/);
});
