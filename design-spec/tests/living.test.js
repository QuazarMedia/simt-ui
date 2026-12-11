import assert from 'node:assert/strict';
import test from 'node:test';
import { loadSpec } from '../registry.js';

// The living layer (plan 0003, X01–X02): every published value is held to the
// claim its module makes about it, so a spring that settles late, a glass that
// sits under its floor or a seed that derives an unreadable role fails here.

const [current, previous] = await Promise.all([loadSpec('2.5.0'), loadSpec('2.4.0')]);
const living = current.living;
const { srgbChannels, srgbOklchComponents } = current.color;
const { contrastRatio } = current.contrast;

test('the living layer arrives in 2.5.0 and no earlier edition publishes one', () => {
  assert.equal(previous.living, null);
  assert.ok(living.livingDocument().springs.length > 0);
});

test('every spring settles within twice the duration role it stands in for (C36, C17)', () => {
  const durations = Object.fromEntries(
    Object.entries(current.tokens.tokens.motion).filter(([, v]) => v.$type === 'duration').map(([k, v]) => [k, v.$value.value]),
  );
  const names = new Set();
  for (const spring of living.springs) {
    assert(!names.has(spring.name), `${spring.name} is published once`);
    names.add(spring.name);
    assert(spring.role in durations, `${spring.name} stands in for a published role`);
    assert(spring.dampingRatio > 0 && spring.dampingRatio <= 1, `${spring.name} is not overdamped`);
    const settle = living.settleMs(spring);
    assert(settle <= durations[spring.role] * 2, `${spring.name} settles in ${settle}ms, over twice ${spring.role}`);
    // The closed-form overshoot matches the solved peak to a tenth of a percent.
    let peak = 0;
    for (let ms = 0; ms <= settle; ms++) peak = Math.max(peak, living.springPosition(spring, ms / 1000) - 1);
    assert(Math.abs(peak - living.overshoot(spring)) < 0.001, `${spring.name} overshoot`);
    const { css, compose, swiftUI } = living.springPlatforms(spring);
    const stops = css.easing.replace(/^linear\(|\)$/g, '').split(', ').map(Number);
    assert.equal(stops.length, living.LINEAR_STOPS + 1);
    assert.equal(stops[0], 0);
    assert.equal(stops.at(-1), 1);
    if (spring.dampingRatio === 1) assert(stops.every((v, i) => i === 0 || v >= stops[i - 1]), `${spring.name} never reverses`);
    assert.equal(css.durationMs, settle);
    assert.match(compose, new RegExp(`stiffness = ${living.stiffness(spring)}f`));
    assert.match(swiftUI, new RegExp(`response: ${spring.response}, dampingFraction: ${spring.dampingRatio}`));
  }
  const fixture = living.springFixture();
  for (const [name, entry] of Object.entries(fixture.springs)) {
    assert.equal(entry.samples.length, fixture.sampleCount, name);
    assert.deepEqual([entry.samples[0], entry.samples.at(-1)], [0, 1], name);
  }
});

test('every material clears its floor, and red and ambient take no translucency (C37)', () => {
  const profiles = current.tokens.themeProfiles;
  for (const record of living.materialRecords()) {
    const material = living.materials.find((m) => m.name === record.name);
    for (const role of material.carries) assert(profiles.deepSpace[role] && profiles.daylight[role], `${record.name} carries ${role}`);
    for (const [profile, entry] of Object.entries(record.profiles)) {
      assert(entry.alpha >= entry.floor, `${record.name} in ${profile}: ${entry.alpha} under its floor ${entry.floor}`);
      if (!living.TRANSLUCENT_PROFILES.includes(profile)) assert.deepEqual([entry.alpha, entry.backdrop], [1, null], `${record.name} is opaque in ${profile}`);
      else if (entry.backdrop) assert(entry.backdrop.blur <= 24, `${record.name} blurs at most 24px`);
    }
  }
  // The floor is a measurement: glass at its floor still passes over the clamped
  // backdrop, and one hundredth under it does not.
  const glass = living.materials.find((m) => m.name === 'glass');
  const floor = living.materialFloor(glass, 'deepSpace');
  assert(floor > 0.5 && floor <= glass.profiles.deepSpace.alpha);
  const [dark, bright] = living.backdropRange(glass.profiles.deepSpace.backdrop);
  assert(dark > 0 && bright < 1, 'the tone clamp bounds the backdrop at both ends');
});

test('the layer stylesheet gives every theme selector its materials and an opaque fallback', () => {
  const css = living.livingCSS();
  for (const { selector } of current.tokens.themeSelectors()) assert(new RegExp(`${selector.replace(/[[\]()*:"]/g, '\\$&')} \\{\\n\\s+--material-solid:`).test(css), selector);
  assert.match(css, /@media \(prefers-reduced-transparency: reduce\)[\s\S]*--material-glass: var\(--material-glass-solid\)/);
  assert.match(css, /@supports not \(\(backdrop-filter: blur\(1px\)\)/);
  for (const spring of living.springs) assert.match(css, new RegExp(`--spring-${spring.name}: linear\\(0, `));
  assert.match(css, /--type-fluid-display: clamp\(/);
  // Astronomy red resolves glass to its opaque role, never to a mix.
  const red = css.split('[data-cosmos-theme="astronomy"] {')[1].split('}')[0];
  assert.match(red, /--material-glass: var\(--cosmos-raised\);/);
  assert.match(red, /--material-glass-backdrop: none;/);
  // Every material resolves to a role its profile publishes. Watch ambient has
  // no raised or highest surface, so frost and glass sink to its surface there
  // instead of reading a role that resolves to nothing.
  for (const material of living.materials)
    for (const [profile, roles] of Object.entries(current.tokens.themeProfiles))
      assert(roles[living.opaqueRole(material, profile)] !== undefined, `${material.name} in ${profile}`);
  const ambient = css.split('[data-cosmos-theme="watchAmbient"] {')[1].split('}')[0];
  assert.match(ambient, /--material-frost: var\(--cosmos-surface\);/);
  assert.match(ambient, /--material-glass: var\(--cosmos-surface\);/);
});

test('touch and sound speak one published vocabulary (C38)', () => {
  const hapticNames = new Set(living.haptics.map((h) => h.name));
  const earconNames = new Set(living.earcons.map((e) => e.name));
  for (const haptic of living.haptics) {
    assert.ok(haptic.android && haptic.ios, haptic.name);
    assert(haptic.web.every((ms) => ms > 0 && ms <= 60), `${haptic.name} web pattern stays short`);
  }
  for (const earcon of living.earcons) {
    assert(living.earconLength(earcon) <= living.EARCON_MAX_MS, `${earcon.name} length`);
    for (const [degree, start, length, gain] of earcon.notes) {
      assert(degree in living.EARCON_SCALE, `${earcon.name} plays ${degree}, outside the scale`);
      assert(start >= 0 && length > 0 && gain > 0 && gain <= living.EARCON_PEAK_GAIN, `${earcon.name} ${degree}`);
    }
  }
  for (const [motif, { haptic, earcon }] of Object.entries(living.motifSenses)) {
    assert(haptic === null || hapticNames.has(haptic), `${motif} haptic`);
    assert(earcon === null || earconNames.has(earcon), `${motif} earcon`);
  }
});

test('form factors tile every width, keep M08’s edges and only lower a budget (C39, C40)', () => {
  const { formFactors, formFactorFor, budgetFor, BUDGET_LIMITS } = living;
  for (let i = 1; i < formFactors.length; i++) assert.equal(formFactors[i].width[0], formFactors[i - 1].width[1] + 1, formFactors[i].name);
  assert.equal(formFactors.at(-1).width[1], null);
  assert.equal(formFactorFor(599).name, 'compact');
  assert.equal(formFactorFor(600).name, 'medium');
  assert.equal(formFactorFor(840).name, 'expanded');
  // Wall is a width and a remote: a wide window with a mouse stays a desktop.
  assert.equal(formFactorFor(1920).name, 'wall');
  assert.equal(formFactorFor(1920, { finePointer: true }).name, 'large');
  assert.equal(formFactorFor(1400, { finePointer: true }).name, 'large');
  assert.equal(formFactorFor(200, { finePointer: true }).name, 'watch');
  const targets = current.tokens.metrics.targets;
  for (const entry of formFactors) {
    const floor = entry.target.unit === 'dp' ? targets.android.value : targets.web.value;
    assert(entry.target.value >= floor, `${entry.name} target`);
    for (const [role, [min, max]] of Object.entries(entry.type)) assert(min <= max, `${entry.name} ${role}`);
    for (const condition of Object.keys(BUDGET_LIMITS)) {
      const lowered = budgetFor(entry.name, [condition]);
      for (const [key, value] of Object.entries(lowered)) assert(value <= entry.budget[key], `${condition} raised ${entry.name} ${key}`);
    }
    assert.deepEqual(
      { ...budgetFor(entry.name, ['reduced']), blurRegions: 0 },
      { ambientMotions: 0, blurRegions: 0, particles: 0, parallaxPx: 0 },
      `${entry.name}: Reduced removes travel`,
    );
  }
  assert.deepEqual(budgetFor('watch'), { ambientMotions: 0, blurRegions: 0, particles: 0, parallaxPx: 0 }, 'a watch spends nothing ambient');
  // Nothing a person reads or presses moves with input.
  for (const plane of living.depthPlanes.filter((p) => ['content', 'float'].includes(p.name))) assert.equal(plane.parallax, 0, plane.name);
});

// A sweep wide enough to reach every hue family at three strengths, and greys.
const SEEDS = [
  ...Array.from({ length: 24 }, (_, i) => i * 15).flatMap((hue) =>
    [[0.62, 0.2], [0.72, 0.12], [0.5, 0.06]].map(([L, C]) => {
      const radians = (hue * Math.PI) / 180;
      return current.color.oklabToHex([L, C * Math.cos(radians), C * Math.sin(radians)]).toUpperCase();
    }),
  ),
  '#000000', '#FFFFFF', '#808080', '#FF8C42', '#00E5FF', '#FFFF00', '#0000FF',
];
const SURFACES = ['background', 'surface', 'raised', 'highest'];
const READ = ['text', 'muted', 'faint', 'accentText', 'social', 'identity', 'precision', 'live', 'outdoors', 'danger', 'success', 'bearing'];
const hueSpan = (profile) => {
  const hues = SURFACES.filter((r) => profile[r])
    .map((r) => srgbOklchComponents(srgbChannels(profile[r])))
    .filter(([, chroma]) => chroma >= 0.005)
    .map(([, , hue]) => hue);
  let span = 0;
  for (const a of hues) for (const b of hues) span = Math.max(span, Math.min(Math.abs(a - b), 360 - Math.abs(a - b)));
  return span;
};

test('any seed derives four readable profiles with the published role sets (C41, C05, C34)', () => {
  const published = current.tokens.themeProfiles;
  for (const seed of SEEDS) {
    const theme = living.themeFromSeed(seed);
    assert.deepEqual(Object.keys(theme), Object.keys(published), seed);
    for (const [name, profile] of Object.entries(theme)) {
      assert.deepEqual(Object.keys(profile).toSorted(), Object.keys(published[name]).toSorted(), `${seed} ${name} role set`);
      for (const [role, value] of Object.entries(profile))
        assert.match(value, role === 'line' ? /^rgb\(\d+ \d+ \d+ \/ 0\.\d+\)$/ : /^#[0-9A-F]{6}$/, `${seed} ${name} ${role}`);
      for (const role of READ.filter((r) => profile[r]))
        for (const surface of SURFACES.filter((r) => profile[r]))
          assert(contrastRatio(profile[role], profile[surface]) >= 4.5, `${seed} ${name} ${role} on ${surface}`);
      if (profile.boundary)
        for (const surface of SURFACES) assert(contrastRatio(profile.boundary, profile[surface]) >= 3, `${seed} ${name} boundary on ${surface}`);
      assert(hueSpan(profile) <= 20, `${seed} ${name} surface hues span ${hueSpan(profile).toFixed(1)}°`);
      if (profile.raised) {
        const [raised, surface] = ['raised', 'surface'].map((r) => srgbOklchComponents(srgbChannels(profile[r]))[0]);
        assert(Math.abs(raised - surface) >= 3, `${seed} ${name} raised sits on surface`);
      }
      if (profile.action) assert(contrastRatio(profile.onAction, profile.action) >= 5, `${seed} ${name} action label`);
    }
    for (const surface of SURFACES) assert(contrastRatio(theme.daylight.action, theme.daylight[surface]) >= 3, `${seed} light action fill on ${surface}`);
    // Astronomy keeps night vision: no role carries more green or blue than red.
    for (const [role, value] of Object.entries(theme.astronomy)) {
      if (role === 'line') continue;
      const [r, g, b] = srgbChannels(value);
      assert(g <= r && b <= r, `${seed} astronomy ${role} ${value}`);
    }
  }
});

test('the engine is deterministic and a neutral seed stays neutral', () => {
  assert.deepEqual(living.themeFromSeed('#2563EB'), living.themeFromSeed('#2563EB'));
  const grey = living.themeFromSeed('#808080');
  for (const role of ['background', 'surface', 'raised', 'highest', 'text', 'muted', 'action'])
    assert(srgbOklchComponents(srgbChannels(grey.deepSpace[role]))[1] < 0.005, `neutral ${role}`);
  // A second field colour moves the surfaces and leaves the action on the seed's hue.
  const fielded = living.themeFromSeed('#FF8C42', { field: '#7C3AED' });
  const hue = (hex) => srgbOklchComponents(srgbChannels(hex))[2];
  assert(Math.abs(hue(fielded.deepSpace.surface) - hue('#7C3AED')) < 25);
  assert(Math.abs(hue(fielded.deepSpace.action) - hue('#FF8C42')) < 15);
  const report = living.seedReport(fielded.deepSpace);
  assert(report.weakest.ratio >= 4.5 && report.actionLabel >= 5);
});
