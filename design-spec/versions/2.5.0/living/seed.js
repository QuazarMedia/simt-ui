import { oklabToHex, oklchComponentsToOklab, srgbChannels, srgbOklchComponents } from '../color.js';

// The seeded theme engine (C41).
//
// SIMT's four profiles were tuned by hand for one brand: an ember action over a
// violet field. A product that is not SIMT could adopt every rule, motif and
// material and still not adopt the system, because it would have to hand-tune
// twenty roles in four profiles and prove C05 and C34 for each, which is the
// work the profiles exist to spare it.
//
// So a brand is a seed. One colour, and optionally a second for the field, and
// the engine derives the four profiles the system publishes (a dark signature,
// a light profile, astronomy red and an OLED ambient face) with the same role
// set. Every role is placed in Oklch: its hue comes from the seed or from the
// semantic hue it stands for, harmonised a little toward the seed; its chroma
// from the seed's, mapped into sRGB; and its lightness is solved, not chosen,
// by stepping until the role clears its contrast target against every surface
// of its profile. A product never hand-tunes a derived role: it changes the
// seed, or it files an exception (C24).
//
// This module imports only the colour conversions, so the same file runs in a
// build and in a browser.

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const decode = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (hex) => {
  const [r, g, b] = srgbChannels(hex).map(decode);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG 2 contrast between two opaque hex colours. */
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const toOklch = (hex) => {
  const [L, C, h] = srgbOklchComponents(srgbChannels(hex));
  return [L / 100, C, h];
};
const fromOklab = (lab) => oklabToHex(lab).toUpperCase();

/**
 * The hex for an oklch point, with chroma reduced until the colour is inside
 * sRGB. Clipping a channel would shift hue and lightness, which is the rounding
 * a contrast check is there to catch, so out-of-gamut chroma is given up first.
 */
export function oklchHex(L, C, h) {
  let low = 0;
  let high = C;
  // In gamut when the 8-bit round trip lands within quantisation of the target.
  const fits = (chroma) => {
    const lab = oklchComponentsToOklab([L * 100, chroma, h]);
    const [l2, c2, h2] = toOklch(fromOklab(lab));
    const back = oklchComponentsToOklab([l2 * 100, c2, h2]);
    return Math.abs(back[0] - lab[0]) < 0.006 && Math.hypot(back[1] - lab[1], back[2] - lab[2]) < 0.008;
  };
  if (fits(C)) return fromOklab(oklchComponentsToOklab([L * 100, C, h]));
  for (let step = 0; step < 18; step++) {
    const mid = (low + high) / 2;
    if (fits(mid)) low = mid;
    else high = mid;
  }
  return fromOklab(oklchComponentsToOklab([L * 100, low, h]));
}

/**
 * Step a role's lightness from `start` toward `direction` until it clears
 * `target` against every colour in `against`. Steps are fixed, so the answer is
 * the same in any language.
 */
export function solveLightness({ h, C, start, direction, against, target }) {
  const step = direction === 'up' ? 0.004 : -0.004;
  let L = start;
  for (let i = 0; i < 260; i++) {
    const hex = oklchHex(clamp01(L), C, h);
    if (against.every((bg) => contrast(hex, bg) >= target)) return hex;
    if (L <= 0 || L >= 1) return hex;
    L = clamp01(L + step);
  }
  return oklchHex(clamp01(L), C, h);
}

// The semantic hues, read from the Deep Space anchors that first gave them
// meaning: social is rose, identity violet, precision gold, live cyan,
// outdoors moss, danger red and success green. A seed moves them a little
// toward itself so a palette reads as one family, never so far that a danger
// stops reading as danger.
export const SEMANTIC_HUES = {
  social: { hue: 15.89, chroma: 0.157, pull: 12 },
  identity: { hue: 303.2, chroma: 0.138, pull: 15 },
  precision: { hue: 79.28, chroma: 0.13, pull: 12 },
  live: { hue: 209.29, chroma: 0.145, pull: 12 },
  outdoors: { hue: 153.51, chroma: 0.09, pull: 12 },
  danger: { hue: 22, chroma: 0.18, pull: 6 },
  success: { hue: 155, chroma: 0.12, pull: 6 },
};

/** Move a hue toward the seed by at most `pull` degrees, along the shorter arc. */
export function harmonize(hue, seedHue, pull) {
  const delta = ((seedHue - hue + 540) % 360) - 180;
  return (hue + Math.sign(delta) * Math.min(Math.abs(delta) * 0.5, pull) + 360) % 360;
}

// Contrast targets. Every text and accent role clears C05's 4.5:1 with margin
// so a rounding step in a port cannot take it under; boundaries clear the
// 3:1 of a non-text control edge.
export const SEED_TARGETS = { text: 7, muted: 5.2, faint: 4.6, accent: 5, boundary: 3.2, onAction: 5, actionFill: 3 };

const lineFrom = (hex, alpha) => {
  const [r, g, b] = srgbChannels(hex).map((v) => Math.round(v * 255));
  return `rgb(${r} ${g} ${b} / ${alpha})`;
};

function ramp(h, C, lightnesses) {
  return lightnesses.map((L) => (L >= 0.999 ? '#FFFFFF' : oklchHex(L, C, h)));
}

function darkProfile({ h, C, fieldHue, fieldChroma }) {
  const [background, surface, raised, highest] = ramp(fieldHue, fieldChroma, [0.155, 0.2, 0.245, 0.285]);
  const surfaces = [background, surface, raised, highest];
  const up = (hue, chroma, start, target) => solveLightness({ h: hue, C: chroma, start, direction: 'up', against: surfaces, target });
  const text = up(fieldHue, Math.min(0.012, fieldChroma), 0.95, SEED_TARGETS.text);
  const muted = up(fieldHue, Math.min(0.024, fieldChroma), 0.72, SEED_TARGETS.muted);
  const faint = up(fieldHue, Math.min(0.028, fieldChroma), 0.62, SEED_TARGETS.faint);
  const accentText = up(h, Math.min(C, 0.14), 0.78, SEED_TARGETS.accent);
  const semantic = Object.fromEntries(
    Object.entries(SEMANTIC_HUES).map(([role, s]) => [role, up(harmonize(s.hue, h, C < 0.03 ? 0 : s.pull), s.chroma, 0.72, SEED_TARGETS.accent)]),
  );
  // The action is a fill under a dark label: it rises until the background,
  // used as its label, clears the onAction target on it.
  const action = solveLightness({ h, C: C === 0 ? 0 : Math.min(Math.max(C, 0.02), 0.19), start: 0.62, direction: 'up', against: [background], target: SEED_TARGETS.onAction });
  const boundary = up(fieldHue, Math.min(0.028, fieldChroma), 0.5, SEED_TARGETS.boundary);
  return {
    background, surface, raised, highest, text, muted, faint,
    line: lineFrom(text, 0.12),
    action, accentText, onAction: background,
    ...semantic,
    focus: semantic.precision,
    boundary,
  };
}

function lightProfile({ h, C, fieldHue, fieldChroma }) {
  const tint = Math.min(fieldChroma, 0.014);
  const [background, surface, raised, highest] = [oklchHex(0.978, tint, fieldHue), '#FFFFFF', oklchHex(0.945, tint, fieldHue), '#FFFFFF'];
  const surfaces = [background, surface, raised, highest];
  const down = (hue, chroma, start, target) => solveLightness({ h: hue, C: chroma, start, direction: 'down', against: surfaces, target });
  const text = down(fieldHue, Math.min(0.02, fieldChroma), 0.26, SEED_TARGETS.text);
  const muted = down(fieldHue, Math.min(0.025, fieldChroma), 0.42, SEED_TARGETS.muted);
  const faint = down(fieldHue, Math.min(0.025, fieldChroma), 0.5, SEED_TARGETS.faint);
  const accentText = down(h, Math.min(C, 0.16), 0.5, SEED_TARGETS.accent);
  const semantic = Object.fromEntries(
    Object.entries(SEMANTIC_HUES).map(([role, s]) => [role, down(harmonize(s.hue, h, C < 0.03 ? 0 : s.pull), s.chroma, 0.5, SEED_TARGETS.accent)]),
  );
  const onAction = oklchHex(0.17, Math.min(0.03, fieldChroma), fieldHue);
  // A light action is a fill that holds 3:1 against every surface and still
  // carries the dark label at onAction's target. Step down from light until
  // the fill separates from the page, then confirm the label.
  const action = solveLightness({ h, C: C === 0 ? 0 : Math.min(Math.max(C, 0.02), 0.2), start: 0.8, direction: 'down', against: surfaces, target: SEED_TARGETS.actionFill });
  const boundary = down(fieldHue, Math.min(0.02, fieldChroma), 0.62, SEED_TARGETS.boundary);
  return {
    background, surface, raised, highest, text, muted, faint,
    line: lineFrom(text, 0.14),
    action, accentText, onAction,
    ...semantic,
    focus: semantic.precision,
    boundary,
  };
}

// Astronomy red keeps night vision, so it is the same for every brand: one red
// hue, the semantic roles folded into the text ramp the way the published
// profile folds them, and a deep-red action under a light-red label.
const RED_HUE = 27;
function astronomyProfile() {
  // The published red ramp: pure red channel, each step at least three points
  // of oklch lightness above the one below (C34).
  const [background, surface, raised, highest] = ['#0A0000', '#1A0000', '#2A0000', '#330000'];
  const surfaces = [background, surface, raised, highest];
  const up = (C, start, target) => solveLightness({ h: RED_HUE, C, start, direction: 'up', against: surfaces, target });
  const text = up(0.13, 0.6, SEED_TARGETS.muted);
  const muted = up(0.13, 0.56, SEED_TARGETS.faint + 0.2);
  const faint = up(0.12, 0.52, SEED_TARGETS.faint);
  const onAction = up(0.1, 0.8, 7);
  const action = '#8B0000';
  return {
    background, surface, raised, highest, text, muted, faint,
    line: lineFrom(text, 0.16),
    action, accentText: text, onAction,
    social: text, identity: text, precision: text, live: text, outdoors: text,
    danger: onAction, success: text, focus: text, boundary: muted,
  };
}

function ambientProfile({ h, C, fieldHue, fieldChroma }) {
  const black = '#000000';
  const up = (hue, chroma, start, target) => solveLightness({ h: hue, C: chroma, start, direction: 'up', against: [black], target });
  const text = up(fieldHue, Math.min(0.02, fieldChroma), 0.72, SEED_TARGETS.muted + 1.5);
  return {
    background: black,
    surface: black,
    text,
    faint: up(fieldHue, Math.min(0.025, fieldChroma), 0.6, SEED_TARGETS.muted),
    line: lineFrom(text, 0.16),
    bearing: up(h, Math.min(C, 0.13), 0.78, SEED_TARGETS.text),
  };
}

/**
 * Four profiles from one brand colour, keyed like the published profiles so a
 * product swaps them in without renaming a role. `field` is an optional second
 * colour whose hue the surfaces take; without it the surfaces take the seed's.
 */
export function themeFromSeed(seed, { field = null } = {}) {
  const [, C, h] = toOklch(seed);
  const [, fieldC, fieldH] = field ? toOklch(field) : [0, C, h];
  const neutral = C < 0.03 && (!field || fieldC < 0.03);
  const input = {
    h,
    C: neutral ? 0 : C,
    fieldHue: fieldH,
    fieldChroma: neutral ? 0 : Math.min(0.05, Math.max(0.012, fieldC * 0.25)),
  };
  return {
    deepSpace: darkProfile(input),
    daylight: lightProfile(input),
    astronomy: astronomyProfile(),
    watchAmbient: ambientProfile(input),
  };
}

const SURFACE_ROLES = ['background', 'surface', 'raised', 'highest'];
const TEXT_ROLES = ['text', 'muted', 'faint', 'accentText', 'social', 'identity', 'precision', 'live', 'outdoors', 'danger', 'success', 'bearing'];

/** The weakest measured pair in a profile: the number a lab shows beside a seed. */
export function seedReport(profile) {
  const surfaces = SURFACE_ROLES.filter((role) => profile[role]).map((role) => profile[role]);
  let weakest = { ratio: Infinity, role: null, surface: null };
  for (const role of TEXT_ROLES.filter((key) => profile[key]))
    for (const surface of surfaces) {
      const ratio = contrast(profile[role], surface);
      if (ratio < weakest.ratio) weakest = { ratio: Number(ratio.toFixed(2)), role, surface };
    }
  const label = profile.action && profile.onAction ? Number(contrast(profile.onAction, profile.action).toFixed(2)) : null;
  return { weakest, actionLabel: label };
}
