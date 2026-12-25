import assert from 'node:assert/strict';
import test from 'node:test';
import { loadSpec } from '../registry.js';

// Component craft (plan 0004, C42-C44, P15). These tests hold the recipes to the
// rules they implement: every state a person sees moves a layer by a motif that
// lists the property, the light a layer paints keeps text readable, and the
// numbers the rules state are the numbers components.json publishes.

const spec = await loadSpec('2.5.0');
const { componentRegistry, componentApplicability, COMPONENT_STATES, CRAFT, familyFor } = spec.components;
const { motionMotifs } = spec.motion;
const rules = new Map(spec.pages.flatMap((page) => page.sections.flatMap((section) => section.rules.map((rule) => [rule.id, rule]))));
const LIGHT = new Set(['glow', 'bevel', 'sheen', 'rim', 'lantern']);
const changesOf = (component, state) => component.craft?.answers[state] ?? [];

test('every hover, press and focus a component declares moves a layer (C42, C43)', () => {
  // These answer a hover in light alone: they sit in a row, a track or a glass
  // layer, where rising would break the alignment the person reads by (C14).
  const LIGHT_ONLY = ['singleSelect', 'multiSelect', 'recordRow', 'reorderableRow', 'segmentedControl', 'switchControl', 'tabStrip', 'disclosure', 'glassPanel', 'commandDock', 'bearingScrubber'];
  for (const component of componentRegistry) {
    const { id, states } = component;
    if (states.includes('hover')) {
      const hover = changesOf(component, 'hover');
      assert(hover.some(({ layer }) => LIGHT.has(layer)), `${id} answers hover in light`);
      assert(hover.some(({ change }) => change === 'rise') || LIGHT_ONLY.includes(id), `${id} answers hover in depth`);
    }
    if (states.includes('pressed'))
      assert(changesOf(component, 'pressed').some(({ change, motif }) => change === 'sink' || motif === 'dragLift'), `${id} sinks when pressed`);
    if (states.includes('focus'))
      assert.deepEqual(changesOf(component, 'focus'), [{ layer: 'ring', change: 'land', motif: 'focusLand' }], `${id} focus lands`);
  }
});

test('a craft change spends only what its layer and its motif allow (C18, C31)', () => {
  const layers = new Map(CRAFT.layers.map((layer) => [layer.name, layer]));
  for (const component of componentRegistry.filter((entry) => entry.craft !== null))
    for (const [state, changes] of Object.entries(component.craft.answers)) {
      assert(state === 'default' || component.states.includes(state), `${component.id} animates ${state}, which it does not declare`);
      for (const { layer, change, motif } of changes) {
        const property = CRAFT.changes[change].property;
        assert(layers.get(layer).moves.includes(property), `${component.id} ${layer} ${change}`);
        const named = motionMotifs.find((entry) => entry.id === motif);
        assert(named.properties.includes(property), `${component.id} ${state} names ${motif} for ${property}`);
        // Only an ambient motif may run with nothing having happened.
        if (state === 'default') assert(named.ambient, `${component.id} animates at rest with ${motif}`);
      }
    }
  // The one primary action owns the sheen and the glow (C27).
  const painting = (token) => componentRegistry.filter((c) => Object.values(c.craft?.layers ?? {}).includes(token)).map((c) => c.id);
  assert.deepEqual(painting('gradient.sheen'), ['primaryAction']);
  assert.deepEqual(painting('shadow.glow'), ['primaryAction']);
  // Every layer C42 names is in the stack, and the essential one is the surface.
  for (const layer of ['glow', 'bevel', 'sheen', 'rim', 'lantern']) assert.match(rules.get('C42').requirement, new RegExp(layer));
  assert.deepEqual(CRAFT.layers.filter((layer) => layer.essential).map((layer) => layer.name), ['surface']);
});

test('the sheen and the lantern keep every label and text role readable (C05, C44)', () => {
  const { contrastRatio } = spec.contrast;
  const { srgbChannels } = spec.color;
  const { gradients, themeProfiles, cssRoleAliases, anchor } = spec.tokens;
  const hex = (channels) => `#${channels.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
  const over = (top, alpha, bottom) => {
    const [fg, bg] = [top, bottom].map(srgbChannels);
    return hex(fg.map((v, i) => v * alpha + bg[i] * (1 - alpha)));
  };
  const colourOf = (profile, name) => themeProfiles[profile][cssRoleAliases[name]] ?? anchor[name];
  const lantern = gradients.find((g) => g.name === 'lantern');
  const TEXT = ['text', 'muted', 'accentText'];
  for (const profile of lantern.profiles) {
    const roles = themeProfiles[profile];
    const strength = lantern.strength?.[profile] ?? 1;
    for (const surface of ['surface', 'raised'])
      for (const [name, alpha] of lantern.stops) {
        const lit = over(colourOf(profile, name), alpha * strength, roles[surface]);
        for (const role of TEXT) {
          const ratio = contrastRatio(roles[role], lit);
          assert(ratio >= 4.5, `${profile} ${role} on a lantern-lit ${surface}: ${ratio.toFixed(2)}:1`);
        }
      }
  }
  // The sheen brightens the action fill under a dark label, so the label only
  // gains: check the brightest moment of the band on every action stop. A
  // profile with a light label must not run it.
  const sheen = gradients.find((g) => g.name === 'sheen');
  const peak = Math.max(...sheen.stops.map(([, alpha]) => alpha));
  assert.deepEqual(sheen.profiles, ['deepSpace']);
  for (const profile of sheen.profiles) {
    const { action, onAction } = themeProfiles[profile];
    const fill = gradients.find((g) => g.name === 'action');
    const layers = [fill, ...(fill.overlays ?? [])];
    const fills = profile === 'deepSpace' ? layers.flatMap((layer) => layer.stops.map(([name]) => anchor[name])) : [action];
    for (const fill of fills) {
      const lit = over(anchor.starlight, peak, fill);
      assert(contrastRatio(onAction, lit) >= contrastRatio(onAction, fill), `${profile} sheen dims the label`);
      assert(contrastRatio(onAction, lit) >= 4.5, `${profile} label under the sheen`);
      assert(contrastRatio(onAction, fill) >= 7, `${profile} label on the action stop ${fill}`);
    }
  }
});

test('the rules state the numbers components.json publishes (C43, C44, P15)', () => {
  const { limits } = CRAFT;
  const c43 = rules.get('C43').requirement;
  assert.match(c43, new RegExp(`rises ${limits.liftPx}px`));
  const press = motionMotifs.find((motif) => motif.id === 'contactPress');
  assert.match(press.tiers.full, new RegExp(`${limits.pressScale * 100}% scale and ${limits.pressPx} px`));
  assert.match(spec.STATE_TREATMENTS.focus[0], new RegExp(`from ${Math.round(limits.focusScale * 100)}%`));
  assert.match(motionMotifs.find((motif) => motif.id === 'focusLand').tiers.full, new RegExp(`from ${Math.round(limits.focusScale * 100)}%`));
  assert.match(rules.get('C44').requirement, new RegExp(`at most ${limits.cardTiltDeg}°`));
  const p15 = rules.get('P15').requirement;
  assert.match(p15, new RegExp(`at most ${limits.arrivalPx}px`));
  assert.match(p15, new RegExp(`${limits.staggerMs[0]} to ${limits.staggerMs[1]}ms over at most eight steps`));
  assert.equal(limits.staggerSteps, 8);
  assert.match(motionMotifs.find((motif) => motif.id === 'marqueeDrift').steps[0], new RegExp(`at most ${limits.marqueePxPerSecond} px a second`));
  assert.match(rules.get('P14').requirement, new RegExp(`at most ${limits.leanPx}px`));
});

test('the crafted components are complete registry entries (plan 0004)', () => {
  const CRAFTED = ['iconAction', 'segmentedControl', 'singleSelect', 'multiSelect', 'switchControl', 'tabStrip', 'disclosure', 'featureCard', 'signalMarquee'];
  const states = Object.keys(COMPONENT_STATES);
  for (const id of CRAFTED) {
    const component = componentRegistry.find((entry) => entry.id === id);
    assert(component, id);
    assert.notEqual(component.craft, null, `${id} has a craft`);
    const declared = new Set([...component.states, ...Object.keys(componentApplicability[id])]);
    assert.deepEqual([...declared].toSorted(), states.toSorted(), `${id} answers for every state`);
    assert(motionMotifs.some((motif) => motif.id === component.motion), `${id} names a published motif`);
  }
  assert.deepEqual(
    componentRegistry.filter((component) => familyFor(component)?.id === 'surfaces').map((component) => component.id),
    ['featureCard', 'signalMarquee'],
  );
  // Every component a person can hover, press or focus has a craft.
  for (const component of componentRegistry)
    if (component.states.some((state) => ['hover', 'pressed', 'focus'].includes(state))) assert.notEqual(component.craft, null, component.id);
  // The tables the page publishes are generated from the registry it ships with.
  const tables = spec.pages[0].sections.flatMap((section) => (Array.isArray(section.table) ? section.table : [section.table])).filter(Boolean);
  const index = tables.find((table) => table.caption === 'Component index');
  assert.deepEqual(index.rows.map(([name]) => name), componentRegistry.map((component) => component.name));
  const craftTable = tables.find((table) => table.caption === 'Component craft');
  assert.deepEqual(craftTable.rows.map(([name]) => name), componentRegistry.filter((c) => c.craft !== null).map((c) => c.name));
});
