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
  const ADDED = ['C33', 'C34', 'C35', 'A16', 'C36', 'C37', 'C38', 'C39', 'C40', 'C41', 'P14', 'A17', 'M17', 'W15', 'C42', 'C43', 'C44', 'P15'];
  assert.deepEqual(
    [...after.keys()].filter((id) => !ADDED.includes(id)).toSorted(),
    kept.toSorted(),
    'only retired rules leave, and only the added rules arrive',
  );
  const moved = [...after]
    .filter(([id]) => !ADDED.includes(id))
    .filter(([id, rule]) => ['title', 'level', 'requirement', 'acceptance'].some((field) => rule[field] !== before.get(id)[field]))
    .map(([id]) => id);
  assert.deepEqual(moved.toSorted(), Object.keys(current.release.revisions).toSorted());
  assert.deepEqual(current.release.revisions, {
    C07: 'normative',
    C06: 'normative',
    C13: 'normative',
    C22: 'normative',
    C25: 'normative',
    C31: 'normative',
    P05: 'normative',
    M13: 'normative',
    C27: 'normative',
    C10: 'normative',
    C17: 'normative',
    C18: 'normative',
    P10: 'editorial',
    C32: 'editorial',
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
  assert.deepEqual(added.map((motif) => motif.id), [
    'contactPress',
    'profileShift',
    'glintSweep',
    'numberRoll',
    'magneticPull',
    'dragLift',
    'successBloom',
    'parallaxDrift',
    'originBloom',
    'auroraFlow',
    'liveRipple',
    'capsuleMorph',
    'surfaceLift',
    'focusLand',
    'thumbGlide',
    'expandReveal',
    'lanternFollow',
    'marqueeDrift',
    'apertureOpen',
  ]);
  const { springs } = current.living;
  const { LAYER_ONLY_PROPERTIES } = current.motion;
  for (const motif of added) {
    assert(motif.properties.every((property) => MOTION_PROPERTIES.includes(property)), motif.id);
    assert(MOTION_DURATIONS.includes(motif.duration), motif.id);
    assert(motif.easing.every((purpose) => purpose in EASING_PURPOSES), motif.id);
    assert.deepEqual(Object.keys(motif.tiers), ['full', 'reduced', 'static'], motif.id);
    assert.deepEqual(Object.keys(motif.platforms), ['css', 'compose', 'wear'], motif.id);
    // A spring is one the living layer publishes; a layer-only property is
    // said to be on a layer or a snapshot where the web port is written (C18).
    if (motif.spring) assert(springs.some((spring) => spring.name === motif.spring), `${motif.id} names spring ${motif.spring}`);
    for (const property of motif.properties.filter((p) => LAYER_ONLY_PROPERTIES.includes(p)))
      assert.match(motif.platforms.css, /isolated|snapshot/, `${motif.id} animates ${property} on a layer or snapshot`);
    // A spring and its overshoot belong to the Full tier alone: Reduced keeps
    // opacity or nothing (C17).
    assert.doesNotMatch(motif.tiers.reduced, /spring|overshoot|bounce|parallax/i, `${motif.id} Reduced runs no spring`);
  }
  // Two motifs are ambient, and the budget counts both (C40).
  assert.deepEqual(motionMotifs.filter((motif) => motif.ambient).map((motif) => motif.id), ['auroraFlow', 'marqueeDrift']);
  // One length moves, and only on a disclosure's own panel (C18).
  assert.deepEqual(motionMotifs.filter((motif) => motif.properties.some((p) => current.motion.REFLOW_PROPERTIES.includes(p))).map((m) => m.id), ['expandReveal']);
  assert.deepEqual(motionFixture().timing.map((row) => row.id), motionMotifs.map((motif) => motif.id));
  assert.deepEqual(motifTable(current).rows.map((row) => row[0]), motionMotifs.map((motif) => motif.id));
  assert.deepEqual(motifTable(current).rows.slice(0, 9), motifTable(previous).rows, 'published rows are kept');
});

test('the actions name contactPress, and every motif but the root’s and the field’s has a component', () => {
  const { componentRegistry, componentsForFamily, motionRolesFor } = current.components;
  const actions = ['primaryAction', 'secondaryAction', 'destructiveAction'];
  for (const id of actions) {
    const component = componentRegistry.find((entry) => entry.id === id);
    assert.deepEqual(motionRolesFor(component), { motif: 'contactPress', duration: 'feedback', easing: ['standard'] });
  }
  assert(componentsForFamily('actions').some((component) => component.motion === 'contactPress'));
  // profileShift belongs to the root: a profile is chosen for the whole surface,
  // so no component in the registry owns it. parallaxDrift, originBloom and
  // auroraFlow belong to a hero's field and focal object behind every
  // component, for the same reason.
  // A motif is reached from a component's own motion or from a state its craft
  // animates (C42): a hover is every control's, so surfaceLift has no one owner.
  const named = new Set(
    componentRegistry.flatMap((component) => [
      component.motion,
      ...Object.values(component.craft?.answers ?? {}).flatMap((changes) => changes.map((change) => change.motif)),
    ]),
  );
  assert.deepEqual(
    current.motion.motionMotifs.map((motif) => motif.id).filter((id) => !named.has(id)),
    ['profileShift', 'parallaxDrift', 'originBloom', 'auroraFlow'],
  );
  // Every living motif's sense pairing names a motif this release publishes.
  for (const id of Object.keys(current.living.motifSenses)) assert(current.motion.motionMotifs.some((motif) => motif.id === id), id);
});

test('the 2.5.0 record carries 2.4.0 into its history', () => {
  assert.equal(current.release.version, '2.5.0');
  assert.deepEqual(current.release.history.map((entry) => entry.version), ['2.3.0', '2.4.0']);
  assert.deepEqual(current.release.history.at(-1).notes, previous.release.notes);
  assert.equal(previous.release.revisions, undefined, '2.4.0 is not rewritten');
});

test('Words & pictures follows typography and holds the voice and chart rules (R02)', () => {
  const common = current.pages.find((page) => page.slug === 'common');
  const ids = common.sections.map((section) => section.id);
  assert.equal(ids[ids.indexOf('typography') + 1], 'words');
  const words = common.sections.find((section) => section.id === 'words');
  assert.deepEqual(words.rules.map((rule) => rule.id), ['C33', 'C25', 'C35']);
  assert.deepEqual(
    common.sections.find((section) => section.id === 'geometry').rules.map((rule) => rule.id),
    ['C09', 'C10', 'C26'],
  );
  // C25 moved section and is revised too: SIMT Icons is the one family.
  const [c25, c25Before] = [current, previous].map((edition) => rules(edition).get('C25'));
  assert.equal(current.release.revisions.C25, 'normative');
  assert.match(c25.requirement, /SIMT Icons/);
  assert.match(c25.requirement, /turns inward/);
  assert.doesNotMatch(c25.requirement, /Lucide/);
  assert.match(c25.requirement, /status dot appears only for unread, live or online/);
  assert(c25.requirement.endsWith(c25Before.requirement.slice(c25Before.requirement.indexOf('Images show '))), 'C25 keeps 2.4.0’s images clause');
  const [c33, c35] = ['C33', 'C35'].map((id) => rules(current).get(id));
  assert.equal(c33.level, 'must');
  assert.match(c33.requirement, /verb that names its result/);
  assert.match(c33.acceptance, /no celestial metaphor/);
  assert.match(c35.requirement, /position or length before hue/);
  assert.match(c35.acceptance, /With colour removed/);
  // Every rule a new rule cites is a rule this release publishes.
  for (const rule of [c33, c35])
    for (const [cited] of `${rule.requirement} ${rule.acceptance}`.matchAll(/\b[CPAMW]\d\d\b/g))
      assert(rules(current).has(cited), `${rule.id} cites ${cited}`);
});

test('A16 prefers Undo to a confirmation, and the editorial rewrites keep every duty (R03)', () => {
  const after = rules(current);
  const before = rules(previous);
  const webApp = current.pages.find((page) => page.slug === 'web-app');
  assert.deepEqual(webApp.sections.find((section) => section.id === 'participation').rules.map((rule) => rule.id), ['A06', 'A07', 'A16', 'A17']);
  assert.equal(after.get('A16').level, 'should');
  assert.match(after.get('A16').requirement, /at least 6 seconds/);
  // An editorial rewrite keeps every figure and every cited rule it had.
  for (const id of ['P10', 'C32']) {
    const tokens = (rule) => new Set(`${rule.requirement} ${rule.acceptance}`.match(/\d+(ms|Hz)?|\b[CPAMW]\d\d\b|content-visibility|contain-intrinsic-size|LazyColumn|drawWithCache|Save-Data|compositor|consent/g));
    for (const token of tokens(before.get(id))) assert(tokens(after.get(id)).has(token), `${id} lost ${token}`);
  }
  assert.match(after.get('P10').requirement, /\(C27\)/);
});

test('every profile keeps one hue per surface ramp, and Daylight passes on every surface (L01)', () => {
  const { srgbChannels, srgbOklchComponents } = current.color;
  const { contrastRatio } = current.contrast;
  const SURFACES = ['background', 'surface', 'raised', 'highest'];
  const ROLES = ['text', 'muted', 'faint', 'accentText', 'social', 'identity', 'precision', 'live', 'outdoors', 'danger', 'success'];
  const ramp = (profile) => {
    const tinted = SURFACES.filter((role) => profile[role])
      .map((role) => srgbOklchComponents(srgbChannels(profile[role])))
      .filter(([, chroma]) => chroma >= 0.005)
      .map(([, , hue]) => hue);
    let span = 0;
    for (const a of tinted) for (const b of tinted) span = Math.max(span, Math.min(Math.abs(a - b), 360 - Math.abs(a - b)));
    return span;
  };
  for (const [name, profile] of Object.entries(current.tokens.themeProfiles)) {
    assert(ramp(profile) <= 20, `${name} surface hues span ${ramp(profile).toFixed(1)}°`);
    if (profile.raised) {
      const [raised, surface] = ['raised', 'surface'].map((role) => srgbOklchComponents(srgbChannels(profile[role]))[0]);
      assert(Math.abs(raised - surface) >= 3, `${name} raised sits on surface`);
    }
    for (const role of ROLES.filter((key) => profile[key]))
      for (const surface of SURFACES.filter((key) => profile[key]))
        assert(contrastRatio(profile[role], profile[surface]) >= 4.5, `${name} ${role} on ${surface}`);
  }
  // The rule is the reason for the change: 2.4.0's Daylight put a lilac header on a peach page.
  assert(ramp(previous.tokens.themeProfiles.daylight) > 20);
  const daylight = current.tokens.themeProfiles.daylight;
  assert(contrastRatio(daylight.onAction, daylight.action) >= 5, 'the white label on the action fill');
  for (const surface of SURFACES) assert(contrastRatio(daylight.action, daylight[surface]) >= 3, `action fill on ${surface}`);
  const note = current.release.notes.find((entry) => entry.startsWith('Daylight migration (C24)'));
  for (const [role, value] of Object.entries(daylight))
    if (previous.tokens.themeProfiles.daylight[role] !== value) assert(note.includes(`${role} ${previous.tokens.themeProfiles.daylight[role]} → ${value}`), role);
});

test('the 2.5.0 token module differs from 2.4.0 only where its header says (L01)', async () => {
  const [before, after] = await Promise.all([import('../versions/2.4.0/tokens.js'), import('../versions/2.5.0/tokens.js')]);
  assert.deepEqual(Object.keys(after).toSorted(), Object.keys(before).toSorted());
  const without = (value, key) => Object.fromEntries(Object.entries(value).filter(([name]) => name !== key));
  // The nebula is the one 2.4.0 gradient whose profiles changed (L02); aurora
  // and glint are the living layer's additions (plan 0003). Every other
  // gradient, and every 2.4.0 profile's paint, is what 2.4.0 published.
  const ADDED_LIGHT = ['aurora', 'glint', 'sheen', 'lantern'];
  // The action is the one 2.4.0 gradient redrawn: a horizontal dawn with radial
  // overlays in place of a top-down ramp. It is held to that shape below, and
  // every other gradient to 2.4.0's.
  const REDRAWN = ['action'];
  // Component craft (plan 0004) adds the starlight anchor and two shadows a
  // light layer carries.
  const ADDED_SHADOWS = ['glow', 'lift'];
  const anchors = (list) => list.filter(([name]) => name !== 'starlight');
  const kept = (list) => list.filter((g) => !ADDED_LIGHT.includes(g.name));
  const plain = (g) => (g.name === 'nebula' ? { ...without(g, 'strength'), profiles: ['deepSpace'] } : g);
  for (const name of Object.keys(before)) {
    const [a, b] = [before[name], after[name]];
    if (name === 'gradientCSS')
      // Daylight's own colours changed in L01, so its paint is compared there.
      for (const g of before.gradients.filter((g) => !REDRAWN.includes(g.name)))
        for (const profile of g.profiles.filter((name) => name !== 'daylight'))
          assert.equal(b(after.gradients.find((candidate) => candidate.name === g.name), profile), a(g, profile), `${g.name} in ${profile}`);
    else if (typeof a === 'function') assert.equal(String(b), String(a), `${name} keeps its 2.4.0 code`);
    else if (name === 'gradients') {
      const redrawn = (list) => list.filter((g) => !REDRAWN.includes(g.name));
      assert.deepEqual(redrawn(kept(b)).map(plain), redrawn(a));
      const action = b.find((g) => g.name === 'action');
      assert.equal(action.geometry.kind, 'linear');
      assert.equal(action.geometry.angle, 90, 'the action base runs horizontally');
      assert(action.overlays.length && action.overlays.every((o) => o.geometry.kind === 'radial'), 'the action overlays are radial');
      assert.match(after.gradientCSS(action), /^radial-gradient\(.*, radial-gradient\(.*, linear-gradient\(90deg, /);
      assert.deepEqual(b.filter((g) => ADDED_LIGHT.includes(g.name)).map((g) => g.name), ADDED_LIGHT);
    } else if (name === 'partScope')
      assert.deepEqual(
        Object.fromEntries(Object.entries(b).map(([part, scope]) => [part, { ...scope, gradients: scope.gradients.filter((g) => !ADDED_LIGHT.includes(g)) }])),
        a,
      );
    else if (name === 'tokens') {
      const nebula = structuredClone(b.gradient.nebula);
      delete nebula.$extensions['app.simt.cosmos'].strength;
      nebula.$extensions['app.simt.cosmos'].profiles = ['deepSpace'];
      const gradient = [...ADDED_LIGHT, ...REDRAWN].reduce(without, { ...b.gradient, nebula });
      const shadow = ADDED_SHADOWS.reduce(without, b.shadow);
      assert.deepEqual(
        { ...without(b, 'font'), gradient, shadow, color: without(b.color, 'starlight') },
        { ...without(a, 'font'), gradient: REDRAWN.reduce(without, a.gradient) },
      );
      // Each font role takes its SIMT family and keeps 2.4.0's fallbacks (C07).
      const families = { display: 'Simt Display', body: 'Simt Text', arabic: 'Simt Text' };
      assert.deepEqual(
        b.font,
        Object.fromEntries(Object.entries(a.font).map(([role, token]) => [role, { ...token, $value: [families[role], ...token.$value.slice(1)] }])),
      );
      assert.deepEqual(Object.values(a.font).map((token) => token.$value[0]), ['Space Grotesk', 'Source Sans 3', 'El Messiri'], '2.4.0 is not rewritten');
    }
    else if (name === 'themeProfiles') {
      // Outside Daylight, the Deep Space action label is the one role that moves.
      const { onAction } = b.deepSpace;
      assert.notEqual(onAction, a.deepSpace.onAction);
      assert(current.release.notes.includes(`Deep Space migration (C24): onAction ${a.deepSpace.onAction} → ${onAction}. No other Deep Space role changes.`));
      assert.deepEqual(without(b, 'daylight'), { ...without(a, 'daylight'), deepSpace: { ...a.deepSpace, onAction } }, name);
    } else if (name === 'adapters') assert.deepEqual(without(b, 'daylight'), without(a, 'daylight'), name);
    else if (name === 'metrics') assert.deepEqual(without(b, 'delivery'), a);
    else if (name === 'colors') assert.deepEqual(anchors(b), a);
    else if (name === 'anchor') assert.deepEqual(without(b, 'starlight'), a);
    else if (name === 'shadows')
      assert.deepEqual(
        b.filter((shadow) => !ADDED_SHADOWS.includes(shadow.name)).map((shadow) => ({ ...shadow, profiles: without(shadow.profiles ?? {}, 'daylight') })),
        a.map((shadow) => ({ ...shadow, profiles: without(shadow.profiles ?? {}, 'daylight') })),
      );
    else assert.deepEqual(b, a, name);
  }
});

test('Daylight runs the nebula at a strength its text survives (L02)', () => {
  const { contrastRatio } = current.contrast;
  const { srgbChannels } = current.color;
  const { gradients, themeProfiles, cssRoleAliases, themeCSS, tokens } = current.tokens;
  const nebula = gradients.find((g) => g.name === 'nebula');
  assert.deepEqual(nebula.profiles, ['deepSpace', 'daylight']);
  const daylight = themeProfiles.daylight;
  const hex = (channels) => `#${channels.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
  const ROLES = ['text', 'muted', 'faint', 'accentText', 'social', 'identity', 'precision', 'live', 'outdoors', 'danger', 'success'];
  // The aurora (plan 0003) runs in Daylight on the nebula's terms, so it is held
  // to the same floor.
  for (const haze of ['nebula', 'aurora'].map((name) => gradients.find((g) => g.name === name))) {
    assert.deepEqual(haze.strength, { daylight: 0.5 }, haze.name);
    let floor = Infinity;
    for (const [anchor, alpha] of haze.stops) {
      const a = alpha * haze.strength.daylight;
      const [fg, bg] = [daylight[cssRoleAliases[anchor]], daylight.background].map(srgbChannels);
      const stop = hex(fg.map((v, i) => v * a + bg[i] * (1 - a)));
      for (const role of ROLES) floor = Math.min(floor, contrastRatio(daylight[role], stop));
    }
    assert(floor >= 5, `weakest text on a Daylight ${haze.name} stop is ${floor.toFixed(2)}:1`);
  }
  assert.match(themeCSS(), /data-cosmos-theme="daylight"\][^}]*--gradient-nebula: radial-gradient\([^;]*rgba\(110, 64, 176, 0\.13\) 0%/);
  assert.deepEqual(tokens.gradient.nebula.$extensions['app.simt.cosmos'].strength, { daylight: 0.5 });
  const c27 = rules(current).get('C27');
  assert.match(c27.requirement, /Daylight keeps horizon, spectrum, glint and sheen, and runs the nebula, the aurora and the lantern at half their stop alpha/);
  assert.doesNotMatch(c27.requirement, /Daylight keeps horizon and spectrum,/);
});
