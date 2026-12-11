import { srgbChannels } from '../color.js';
import { contrastRatio } from '../contrast.js';
import { themeProfiles } from '../tokens.js';

// Materials (C37).
//
// 2.4.0 had one translucent surface, the header at 88% over a 12px blur, and a
// rule that there may be only one. That kept text legible, and it also kept the
// system flat: a floating capsule, a sheet over a map, a control over a photo
// all had to be opaque Hull, because there was no published way to be
// translucent and still prove the text on top passes.
//
// A material is that proof. It names the surface role it tints with, the alpha
// of the tint, the backdrop it processes and the text roles it carries, and its
// floor is computed, not asserted: the lowest tint alpha at which every carried
// role clears 4.5:1 against the tint composited over the darkest and the
// brightest backdrop the material can show. The backdrop is bounded by a tone
// clamp in the backdrop filter itself, contrast() then brightness(), so a white
// photo behind dark glass reaches the composite as a mid grey rather than as
// white. A material whose alpha is under its floor fails the gate.
//
// Astronomy red and watch ambient take no translucency: red mode must never let
// another colour through (C06) and an OLED face spends no pixels on a blur. Each
// material resolves to its opaque role there, and everywhere the platform lacks
// a backdrop filter, the person asks for reduced transparency, or the tier is
// Static.

export const MATERIAL_TEXT_MIN = 4.5;

const DARK_GLASS = { blur: 24, saturate: 1.8, contrast: 0.5, brightness: 0.7 };
const LIGHT_GLASS = { blur: 24, saturate: 1.6, contrast: 0.5, brightness: 1.3 };

export const materials = [
  {
    name: 'solid',
    job: 'Reading and work: records, forms, dialogs and anything with long copy. Opaque.',
    carries: ['text', 'muted', 'faint', 'accentText', 'social', 'identity', 'precision', 'live', 'outdoors', 'danger', 'success'],
    profiles: {
      deepSpace: { tint: 'surface', alpha: 1, backdrop: null },
      daylight: { tint: 'surface', alpha: 1, backdrop: null },
    },
    grain: 0,
    specular: 0,
    rim: null,
  },
  {
    name: 'frost',
    job: 'Chrome over scrolling content: the header and a contextual toolbar. Content passes beneath it.',
    carries: ['text', 'muted', 'accentText'],
    profiles: {
      deepSpace: { tint: 'highest', alpha: 0.88, backdrop: { blur: 12, saturate: 1.4, contrast: 0.75, brightness: 0.85 } },
      daylight: { tint: 'highest', alpha: 0.88, backdrop: { blur: 12, saturate: 1.3, contrast: 0.75, brightness: 1.1 } },
    },
    grain: 0,
    specular: 0,
    rim: 'horizon',
  },
  {
    name: 'glass',
    job: 'A floating object over the field or imagery: a capsule, a dock, a sheet over a map, a control over a photo.',
    carries: ['text', 'muted', 'accentText'],
    profiles: {
      deepSpace: { tint: 'raised', alpha: 0.66, backdrop: DARK_GLASS },
      daylight: { tint: 'surface', alpha: 0.8, backdrop: LIGHT_GLASS },
    },
    // Grain keeps a large translucent area from banding on 8-bit panels; the
    // specular is the top light a curved pane catches, drawn by opacity alone.
    grain: 0.035,
    specular: 0.14,
    rim: 'rim',
  },
  {
    name: 'veil',
    job: 'The scrim behind a modal layer. It carries no text; it says the layer below is out of reach.',
    carries: [],
    profiles: {
      deepSpace: { tint: 'background', alpha: 0.62, backdrop: null },
      daylight: { tint: 'text', alpha: 0.32, backdrop: null },
    },
    grain: 0,
    specular: 0,
    rim: null,
  },
];

/** The profiles that run translucency at all. Every other profile resolves each material to its opaque role. */
export const TRANSLUCENT_PROFILES = ['deepSpace', 'daylight'];

// The surfaces from the top of the stack to the bottom. A profile that publishes
// fewer of them (watch ambient has only the background and the surface) gives a
// material the nearest one beneath the role it asks for, so a material always
// resolves to a colour the profile has.
const SURFACE_STACK = ['highest', 'raised', 'surface', 'background'];

/** The opaque role a material falls back to in a profile, or under a fallback condition. */
export function opaqueRole(material, profile) {
  const own = material.profiles[profile];
  if (own) return own.tint === 'text' ? 'background' : own.tint;
  const wanted = material.name === 'veil' ? 'background' : material.name === 'frost' ? 'highest' : material.name === 'glass' ? 'raised' : 'surface';
  return SURFACE_STACK.slice(SURFACE_STACK.indexOf(wanted)).find((role) => themeProfiles[profile]?.[role] !== undefined) ?? 'background';
}

/** The darkest and brightest backdrop channel a clamp lets through, 0..1 in sRGB. */
export function backdropRange(backdrop) {
  if (backdrop === null) return [0, 1];
  return [0, 1].map((x) => Math.min(1, Math.max(0, ((x - 0.5) * backdrop.contrast + 0.5) * backdrop.brightness)));
}

const toHex = (channels) =>
  `#${channels.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
const composite = (tint, alpha, grey) => toHex(srgbChannels(tint).map((v) => v * alpha + grey * (1 - alpha)));

/**
 * The lowest tint alpha, in hundredths, at which every role the material
 * carries clears MATERIAL_TEXT_MIN over both ends of its backdrop range. A
 * material that carries no text has a floor of 0.
 */
export function materialFloor(material, profile) {
  const own = material.profiles[profile];
  if (!own || material.carries.length === 0) return 0;
  const roles = themeProfiles[profile];
  const tint = roles[opaqueRole(material, profile)];
  const ends = backdropRange(own.backdrop);
  for (let hundredths = 0; hundredths <= 100; hundredths++) {
    const alpha = hundredths / 100;
    const passes = material.carries.every((role) => ends.every((grey) => contrastRatio(roles[role], composite(tint, alpha, grey)) >= MATERIAL_TEXT_MIN));
    if (passes) return alpha;
  }
  return Infinity;
}

const backdropFilter = (b) => `blur(${b.blur}px) saturate(${b.saturate}) contrast(${b.contrast}) brightness(${b.brightness})`;

/** The custom properties one profile publishes for every material. */
export function materialDeclarations(profile, variable) {
  return materials.flatMap((material) => {
    const own = TRANSLUCENT_PROFILES.includes(profile) ? material.profiles[profile] : null;
    const solid = `var(${variable(opaqueRole(material, profile))})`;
    const fill = own && own.alpha < 1 ? `color-mix(in srgb, var(${variable(own.tint)}) ${Math.round(own.alpha * 100)}%, transparent)` : solid;
    return [
      `  --material-${material.name}: ${fill};`,
      `  --material-${material.name}-solid: ${solid};`,
      `  --material-${material.name}-backdrop: ${own?.backdrop ? backdropFilter(own.backdrop) : 'none'};`,
      `  --material-${material.name}-specular: ${own ? material.specular : 0};`,
      `  --material-${material.name}-grain: ${own ? material.grain : 0};`,
    ];
  });
}

/** The published record of each material, with its measured floor per translucent profile. */
export function materialRecords() {
  return materials.map((material) => ({
    name: material.name,
    job: material.job,
    carries: material.carries,
    rim: material.rim,
    grain: material.grain,
    specular: material.specular,
    profiles: Object.fromEntries(
      Object.keys(themeProfiles).map((profile) => {
        const own = TRANSLUCENT_PROFILES.includes(profile) ? material.profiles[profile] : null;
        return [
          profile,
          own
            ? { tint: own.tint, alpha: own.alpha, backdrop: own.backdrop, floor: materialFloor(material, profile) }
            : { tint: opaqueRole(material, profile), alpha: 1, backdrop: null, floor: 0 },
        ];
      }),
    ),
  }));
}
