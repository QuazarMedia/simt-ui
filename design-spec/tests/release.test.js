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
  const kept = [...before.keys()].filter((id) => !(id in current.release.retired));
  assert.deepEqual([...after.keys()], kept, 'no rule is added or reordered, and only retired rules leave');
  const moved = [...after]
    .filter(([id, rule]) => ['title', 'level', 'requirement', 'acceptance'].some((field) => rule[field] !== before.get(id)[field]))
    .map(([id]) => id);
  assert.deepEqual(moved.toSorted(), Object.keys(current.release.revisions).toSorted());
  assert.deepEqual(current.release.revisions, {
    C22: 'normative',
    C31: 'normative',
    P05: 'normative',
    M13: 'normative',
    C02: 'editorial',
    P13: 'normative',
  });
  assert.doesNotMatch(after.get('C02').acceptance, /\d+\.\d+\.\d+/, 'C02 names no release number (S03)');
  assert.match(after.get('P13').requirement, /40% of the element’s entry range/);
});

test('a retired rule leaves through the rule that now holds its requirement (R01)', () => {
  const before = rules(previous);
  const after = rules(current);
  const { retired } = current.release;
  assert.deepEqual(Object.keys(retired), ['C28', 'P12', 'M16']);
  for (const [id, entry] of Object.entries(retired)) {
    assert.equal(entry.title, before.get(id).title, id);
    assert.equal(entry.retiredIn, '2.5.0', id);
    assert(after.has(entry.into) && !after.has(id), `${id} leaves and ${entry.into} stays`);
    assert.equal(current.release.revisions[entry.into], 'normative', `${entry.into} absorbed ${id}`);
  }
  // Nothing a retired rule required is lost: its obligations are in the successor.
  const c31 = `${after.get('C31').requirement} ${after.get('C31').acceptance}`;
  for (const clause of [/No motif blocks input/, /without trapping focus/, /at most one focal anchor \(apertureMorph\)/]) assert.match(c31, clause);
  const p05 = `${after.get('P05').requirement} ${after.get('P05').acceptance}`;
  for (const clause of [/never with a canvas runtime/, /hydrated on interaction or visibility/, /custom properties/, /\(C21\)/, /44px targets/, /CLS = 0/, /With JavaScript disabled/])
    assert.match(p05, clause);
  const m13 = `${after.get('M13').requirement} ${after.get('M13').acceptance}`;
  for (const clause of [/drawWithCache/, /star layers \(C11\)/, /no per-frame Path or Paint allocation/, /rotationZ/, /static fallback/, /AGSL shader/]) assert.match(m13, clause);
  assert.match(after.get('C22').requirement, /its ID is never issued again/);
  // No published list names a retired rule.
  const ids = Object.keys(retired);
  for (const component of current.components.componentRegistry)
    assert(!component.rules.some((rule) => ids.includes(rule)), `${component.id} cites a retired rule`);
  const cited = JSON.stringify([current.faqs, current.pages.flatMap((page) => page.sections.map((section) => section.table))]);
  for (const id of ids) assert.doesNotMatch(cited, new RegExp(`\\b${id}\\b`), `${id} is still cited`);
  assert.deepEqual(
    current.components.componentRegistry.find((component) => component.id === 'bearingScrubber').rules,
    ['C08', 'P05', 'M15', 'W13', 'C19', 'C20'],
  );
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
