import { cssRolePrefix, kebab, themeSelectors } from './tokens.js';
import { materialDeclarations, materialRecords, materials } from './living/materials.js';
import { overshoot, settleMs, springFixture, springPlatforms, springs, stiffness } from './living/springs.js';
import {
  EARCON_MAX_MS,
  EARCON_PEAK_GAIN,
  EARCON_SCALE,
  HAPTIC_COOLDOWN_MS,
  earconLength,
  earcons,
  haptics,
  motifSenses,
} from './living/senses.js';
import { BUDGET_LIMITS, FLUID_RANGE_PX, FOCAL_TILT_DEG, depthPlanes, fluidScale, formFactors } from './living/form-factors.js';
import { SEED_TARGETS, SEMANTIC_HUES, themeFromSeed } from './living/seed.js';
import { craftDeclarations } from './living/craft.js';

// SIMT Design 2.5.0: the living layer (plan 0003).
//
// Five families of published values that make a surface answer the person
// physically, each in its own module under living/ and gathered here: springs
// (C36), materials and depth (C37), touch and sound (C38), form factors and the
// aliveness budget (C39, C40) and the seeded theme engine (C41). This module is
// what the registry loads; it renders the layer's CSS and its document,
// living.json, from the same values, so neither can say something the other
// does not.
export * from './living/springs.js';
export * from './living/materials.js';
export * from './living/senses.js';
export * from './living/form-factors.js';
export * from './living/seed.js';

// When to fetch living.json. Published by the document and by every token
// payload's pointer, written once so the gate can compare the two.
export const LIVING_FETCH_WHEN = [
  'choosing a spring, a material, a haptic or an earcon for a surface or a motif',
  'deciding how much ambient motion, blur and depth a screen on a given form factor may spend',
  'deriving a theme for a product that is not SIMT from its brand colour',
];

const variable = (role) => `${cssRolePrefix}${kebab(role)}`;

/** The custom properties every profile shares: springs, depth, fluid type and the craft's numbers. */
function rootDeclarations() {
  return [
    ...springs.flatMap((spring) => {
      const { css } = springPlatforms(spring);
      return [`  --spring-${spring.name}: ${css.easing};`, `  --spring-${spring.name}-duration: ${css.durationMs}ms;`];
    }),
    ...depthPlanes.map((plane) => `  --depth-${plane.name}: ${plane.parallax};`),
    `  --tilt-pointer: ${FOCAL_TILT_DEG.pointer}deg;`,
    `  --tilt-device: ${FOCAL_TILT_DEG.device}deg;`,
    ...Object.entries(fluidScale()).map(([role, value]) => `  --type-fluid-${role}: ${value};`),
    ...craftDeclarations(),
  ];
}

const opaqueOverrides = () =>
  materials.flatMap((material) => [`    --material-${material.name}: var(--material-${material.name}-solid);`, `    --material-${material.name}-backdrop: none;`]);

/**
 * The layer's stylesheet: shared values on :root, one block of materials per
 * profile selector the theme CSS publishes, and the two conditions under which
 * every material is opaque. It is appended after themeCSS(), so a material's
 * var() resolves against the profile that is active where it is used.
 */
export function livingCSS() {
  const blocks = themeSelectors().map(({ profile, media, selector }) => {
    const block = `${selector} {\n${materialDeclarations(profile, variable).join('\n')}\n}`;
    return media ? `@media ${media} {\n${block.replace(/^/gm, '  ')}\n}` : block;
  });
  const anyProfile = `:root, [data-cosmos-theme]`;
  return [
    `:root {\n${rootDeclarations().join('\n')}\n}`,
    ...blocks,
    `@media (prefers-reduced-transparency: reduce) {\n  ${anyProfile} {\n${opaqueOverrides().join('\n')}\n  }\n}`,
    `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {\n  ${anyProfile} {\n${opaqueOverrides().join('\n')}\n  }\n}`,
  ].join('\n\n') + '\n';
}

export const seedAlgorithm = [
  'Read the seed in oklch. A seed under 0.03 chroma is neutral: every derived role is achromatic except the semantic hues.',
  'Surfaces take the field hue (the seed’s, or a second field colour’s) at a chroma of a quarter of its own, between 0.012 and 0.05, at fixed lightness steps.',
  'Each text, accent and boundary role starts from a published lightness and steps by 0.004 away from its surfaces until it clears its target against every one of them.',
  'Out-of-gamut chroma is given up before a channel is clipped. Semantic hues move toward the seed by half the difference, capped per role.',
  'Astronomy red is the same for every seed. The ambient face is black with the field ramp and the seed as its bearing.',
];

/** living.json: everything a port needs to build the layer, generated from the modules. */
export const SEED_FIXTURE = ['#FF8C42', '#2F6FEB', '#1E9E6A', '#7A7A7A'];

export function livingDocument() {
  return {
    fetchWhen: LIVING_FETCH_WHEN,
    springs: springs.map((spring) => ({
      ...spring,
      stiffness: stiffness(spring),
      settleMs: settleMs(spring),
      overshoot: overshoot(spring),
      platforms: springPlatforms(spring),
    })),
    springFixture: springFixture(),
    materials: materialRecords(),
    depth: { planes: depthPlanes, focalTiltDeg: FOCAL_TILT_DEG },
    senses: {
      hapticCooldownMs: HAPTIC_COOLDOWN_MS,
      haptics,
      earconScale: EARCON_SCALE,
      earconPeakGain: EARCON_PEAK_GAIN,
      earconMaxMs: EARCON_MAX_MS,
      earcons: earcons.map((earcon) => ({ ...earcon, lengthMs: earconLength(earcon) })),
      motifs: motifSenses,
    },
    formFactors,
    budgetLimits: BUDGET_LIMITS,
    fluidType: { rangePx: FLUID_RANGE_PX, scale: fluidScale() },
    seed: {
      algorithm: seedAlgorithm,
      targets: SEED_TARGETS,
      semanticHues: SEMANTIC_HUES,
      // A port of the engine reproduces these exactly: one warm, one cool, one
      // green and one neutral seed, so every branch of the derivation is covered.
      fixture: SEED_FIXTURE.map((seed) => ({ seed, profiles: themeFromSeed(seed) })),
    },
  };
}
