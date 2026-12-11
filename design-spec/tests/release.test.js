import assert from 'node:assert/strict';
import test from 'node:test';
import { loadSpec } from '../registry.js';

// 2.5.0 is written as a delta over the frozen 2.4.0 edition. These tests hold
// it to that: what it says it changed is all that changed, and what it added
// resolves against the published roles.

const [current, previous] = await Promise.all([loadSpec('2.5.0'), loadSpec('2.4.0')]);
const rules = (spec) =>
  new Map(spec.pages.flatMap((page) => page.sections.flatMap((section) => section.rules.map((rule) => [rule.id, rule]))));
const motifTable = (spec) =>
  spec.pages
    .flatMap((page) => page.sections)
    .flatMap((section) => (Array.isArray(section.table) ? section.table : [section.table]))
    .find((table) => table?.caption === 'Motion motifs');

test('2.5.0 changes only the rules its revisions record declares, and declares each kind', () => {
  const before = rules(previous);
  const after = rules(current);
  assert.deepEqual([...after.keys()], [...before.keys()], 'no rule is added, removed or reordered');
  const moved = [...after]
    .filter(([id, rule]) => ['title', 'level', 'requirement', 'acceptance'].some((field) => rule[field] !== before.get(id)[field]))
    .map(([id]) => id);
  assert.deepEqual(moved, Object.keys(current.release.revisions));
  assert.deepEqual(current.release.revisions, { C02: 'editorial', P13: 'normative' });
  assert.doesNotMatch(after.get('C02').acceptance, /\d+\.\d+\.\d+/, 'C02 names no release number (S03)');
  assert.match(after.get('P13').requirement, /40% of the element’s entry range/);
});

test('P09 and A11 render their budgets from metrics.delivery without rewording (S02)', () => {
  const { webPage, webApp } = current.tokens.metrics.delivery;
  const after = rules(current);
  const before = rules(previous);
  for (const id of ['P09', 'A11']) assert.equal(after.get(id).requirement, before.get(id).requirement);
  assert.match(after.get('P09').requirement, new RegExp(`^Target ≤${webPage.initialJsGzipKiB}KiB gzip initial JavaScript, ≤${webPage.cssGzipKiB}KiB gzip CSS`));
  assert.match(after.get('A11').requirement, new RegExp(`^Target ≤${webApp.initialJsGzipKiB}KiB gzip initial app JavaScript`));
  assert.deepEqual(previous.tokens.metrics.delivery, undefined, '2.4.0 publishes no structured budgets');
});

test('the added motifs spend only published properties, roles and purposes', () => {
  const { motionMotifs, MOTION_PROPERTIES, MOTION_DURATIONS, EASING_PURPOSES, motionFixture } = current.motion;
  assert.deepEqual(
    motionMotifs.slice(0, previous.motion.motionMotifs.length),
    previous.motion.motionMotifs,
    'the 2.4.0 motifs are unchanged and keep their order',
  );
  const added = motionMotifs.slice(previous.motion.motionMotifs.length);
  assert.deepEqual(added.map((motif) => motif.id), ['contactPress', 'profileShift']);
  for (const motif of added) {
    assert(motif.properties.every((property) => MOTION_PROPERTIES.includes(property)), motif.id);
    assert(MOTION_DURATIONS.includes(motif.duration), motif.id);
    assert(motif.easing.every((purpose) => purpose in EASING_PURPOSES), motif.id);
    assert.deepEqual(Object.keys(motif.tiers), ['full', 'reduced', 'static'], motif.id);
    assert.deepEqual(Object.keys(motif.platforms), ['css', 'compose', 'wear'], motif.id);
  }
  assert.deepEqual(motionFixture().timing.map((row) => row.id), motionMotifs.map((motif) => motif.id));
  assert.deepEqual(motifTable(current).rows.map((row) => row[0]), motionMotifs.map((motif) => motif.id));
  assert.deepEqual(motifTable(current).rows.slice(0, 9), motifTable(previous).rows, 'published rows are kept');
});

test('the actions name contactPress, and every motif but profileShift has a component', () => {
  const { componentRegistry, componentsForFamily, motionRolesFor } = current.components;
  const actions = ['primaryAction', 'secondaryAction', 'destructiveAction'];
  for (const id of actions) {
    const component = componentRegistry.find((entry) => entry.id === id);
    assert.deepEqual(motionRolesFor(component), { motif: 'contactPress', duration: 'feedback', easing: ['standard'] });
  }
  assert(componentsForFamily('actions').some((component) => component.motion === 'contactPress'));
  // profileShift belongs to the root: a profile is chosen for the whole surface,
  // so no component in the registry owns it.
  const named = new Set(componentRegistry.map((component) => component.motion));
  assert.deepEqual(
    current.motion.motionMotifs.map((motif) => motif.id).filter((id) => !named.has(id)),
    ['profileShift'],
  );
});

test('the 2.5.0 record carries 2.4.0 into its history', () => {
  assert.equal(current.release.version, '2.5.0');
  assert.deepEqual(current.release.history.map((entry) => entry.version), ['2.3.0', '2.4.0']);
  assert.deepEqual(current.release.history.at(-1).notes, previous.release.notes);
  assert.equal(previous.release.revisions, undefined, '2.4.0 is not rewritten');
});
