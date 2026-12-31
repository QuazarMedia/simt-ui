import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { generatedOutputs } from './build.js';
import { aliveAt, cssRules } from './aliveness.js';
import { classesIn } from '../src/site/stylesheets.js';

const outputs = generatedOutputs();
const doc = (path) => JSON.parse(outputs.get(path));

// The living layer is a 2.5.0 document. An archived edition never had one, so
// it must not publish one or link to one (plan 0003, X05).
test('living.json is published by the edition that has a living layer, and only there', () => {
  const living = doc('living.json');
  assert.equal(living.version, '2.5.0');
  assert.deepEqual(
    living.springs.map((spring) => spring.name),
    ['snap', 'smooth', 'lift', 'bouncy', 'aperture', 'gentle', 'crown'],
  );
  for (const spring of living.springs) assert(spring.settleMs > 0 && spring.platforms.css.easing.startsWith('linear('), spring.name);
  assert.deepEqual(living.materials.map((material) => material.name), ['solid', 'frost', 'glass', 'veil']);
  assert.deepEqual(living.formFactors.map((form) => form.name), ['watch', 'compact', 'medium', 'expanded', 'large', 'wall']);
  assert.equal(living.seed.fixture.length, 4);
  for (const { seed, profiles } of living.seed.fixture)
    assert.deepEqual(Object.keys(profiles), ['deepSpace', 'daylight', 'astronomy', 'watchAmbient'], seed);
  assert.equal(outputs.get('v/2.5.0/living.json'), outputs.get('living.json'));
  for (const archived of ['v/2.4.0', 'v/2.3.0']) {
    assert(!outputs.has(`${archived}/living.json`), archived);
    assert.doesNotMatch(outputs.get(`${archived}/index.html`), /living\.json/, archived);
    assert.doesNotMatch(outputs.get(`${archived}/tokens.css`), /--material-|--spring-/, archived);
  }
});

test('every 2.5.0 token payload points at living.json, and the page head links it', () => {
  for (const path of ['tokens.json', 'web-page/tokens.json', 'web-app/tokens.json', 'mobile-app/tokens.json', 'watch-app/tokens.json']) {
    const pointer = doc(path).living ?? doc(path).$extensions?.['app.simt.cosmos']?.living;
    assert.equal(pointer?.$ref, 'https://design.simt.app/living.json', path);
    assert(pointer.fetchWhen.length > 0, path);
  }
  assert.match(outputs.get('common/index.html'), /<link rel="describedby" type="application\/json" href="https:\/\/design\.simt\.app\/living\.json" title="The living layer">/);
  assert.match(outputs.get('index.html'), /<a href="\/living\.json">The living layer /);
  assert.equal(doc('manifest.json').resources.living, 'https://design.simt.app/living.json');
});

// A material is a colour-mix over its tint role with a backdrop clamp, and it
// collapses to its opaque role where translucency cannot be trusted (C37).
test('tokens.css carries the springs, the materials and their opaque fallbacks', () => {
  const css = outputs.get('tokens.css');
  assert.match(css, /--spring-bouncy: linear\(0, [^)]+\);/);
  assert.match(css, /--material-glass: color-mix\(in srgb, var\(--cosmos-raised\) 66%, transparent\);/);
  assert.match(css, /--material-glass-backdrop: blur\(24px\) saturate\(1\.8\) contrast\(0\.5\) brightness\(0\.7\);/);
  for (const guard of ['@media (prefers-reduced-transparency: reduce)', '@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))']) {
    const block = css.slice(css.indexOf(guard), css.indexOf('}\n}', css.indexOf(guard)));
    assert.match(block, /--material-glass: var\(--material-glass-solid\);/, guard);
    assert.match(block, /--material-glass-backdrop: none;/, guard);
  }
});

test('the agent skill names the living failures and numbers for 2.5.0 only', () => {
  const skill = outputs.get('simt-design-skill.md');
  assert.match(skill, /### Glass that loses its text — C37/);
  assert.match(skill, /\| Springs, settle ms \| snap \d+, smooth \d+/);
  assert.match(skill, /\[The living layer\]\(https:\/\/design\.simt\.app\/living\.json\)/);
  assert.doesNotMatch(outputs.get('v/2.4.0/simt-design-skill.md'), /C37|living\.json/);
  const entry = JSON.parse(outputs.get('.well-known/ard.json')).entries.find((candidate) => candidate.identifier.endsWith(':design-skill'));
  assert.match(entry.description, /the 19 Design rules/);
});

// The overview's hero turns its disc and, from 2.5.0, an aurora behind the focal
// object (auroraFlow). Two ambient motions fit a fold, a tablet and a desk; a
// phone and a wall with a remote keep the disc alone, and a watch neither (C40).
test('the overview spends the aurora only where its form factor allows a second ambient motion', () => {
  const home = outputs.get('index.html');
  const sheets = [...home.matchAll(/<link rel="stylesheet" href="\/styles\/([\w-]+)\.css">/g)].map(([, name]) => name);
  const rules = sheets.flatMap((name) => cssRules(readFileSync(new URL(`../dist/styles/${name}.css`, import.meta.url), 'utf8')));
  const motions = (width, pointer) => aliveAt(rules, classesIn(home), { width, pointer }).ambientMotions;
  assert.deepEqual(motions(1400, 'fine'), ['.orbit-disc', '.quasar']);
  assert.deepEqual(motions(700, 'coarse'), ['.orbit-disc', '.quasar']);
  assert.deepEqual(motions(400, 'coarse'), ['.orbit-disc']);
  assert.deepEqual(motions(1920, 'coarse'), ['.orbit-disc']);
  assert.deepEqual(motions(1920, 'fine'), ['.orbit-disc', '.quasar']);
  assert.deepEqual(motions(200, 'coarse'), []);
  assert.deepEqual(aliveAt(rules, classesIn(home), { width: 1400, pointer: 'fine' }).blurRegions, ['.design-header']);
});

// originBloom and parallaxDrift on the overview hero (C27, C31, P10). The
// entrance plays once, so it spends no ambient budget, and every part starts
// from a backwards-filled keyframe rather than a hidden resting style: a page
// that never runs it still shows the art complete. The drift travels no further
// than each form factor's published budget.
test('the overview hero blooms once from rest and drifts within the form budgets', () => {
  const home = outputs.get('index.html');
  assert.match(home, /class="quasar quasar--bloom"/);
  const travel = JSON.parse(home.match(/data-parallax-travel="([^"]+)"/)[1].replaceAll('&quot;', '"'));
  const forms = doc('living.json').formFactors.filter((form) => !form.pointer);
  assert.deepEqual(travel, forms.map((form) => [form.width[0], form.budget.parallaxPx]));
  const css = readFileSync(new URL('../dist/styles/stage.css', import.meta.url), 'utf8');
  const bloom = [...css.matchAll(/animation:\s*(origin-[\w-]+)[^;]*;/g)];
  assert(bloom.length >= 6, 'every part of the hero has its entrance');
  for (const [use, name] of bloom) assert(name === 'origin-flare' || /backwards/.test(use), `${name} fills backwards`);
  for (const name of new Set(bloom.map(([, name]) => name)))
    assert(!/infinite/.test(css.match(new RegExp(`animation:\\s*${name}[^;]*;`))[0]), `${name} plays once`);
});
