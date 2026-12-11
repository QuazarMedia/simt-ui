// Form factors, depth and the aliveness budget (C39, C40).
//
// 2.4.0 had four parts and each part described its own screen. What it could
// not answer was the question a product that runs everywhere asks first: this
// window is 412 wide and touch-first, so how much life may it spend? The answer
// was a rule per effect (one blur, one ambient motion, no parallax), which is a
// floor of safety and a ceiling of expression at the same height.
//
// So the window decides. A form factor is a width class with the inputs it
// expects, its target size and its type steps, and every class carries a budget:
// how many ambient motions, blur regions and particles a screen may spend, and
// how far its depth may travel. A tier and a power state can only lower it. An
// effect the budget does not cover is not drawn, which is still the C31
// guarantee, now stated as an amount instead of a prohibition.

// Width classes in CSS px or dp of available window, never device model (M08).
// The phone/fold and fold/tablet edges are M08's 600 and 840.
export const formFactors = [
  {
    name: 'watch',
    label: 'Watch',
    width: [0, 239],
    inputs: ['touch', 'rotary', 'voice'],
    panes: 1,
    target: { value: 48, unit: 'dp' },
    type: { instrument: [32, 40], title: [18, 20], body: [14, 16] },
    budget: { ambientMotions: 0, blurRegions: 0, particles: 0, parallaxPx: 0 },
  },
  {
    name: 'compact',
    label: 'Phone',
    width: [240, 599],
    inputs: ['touch', 'voice', 'keyboard'],
    panes: 1,
    target: { value: 48, unit: 'dp' },
    type: { display: [40, 48], instrument: [48, 64], title: [28, 32], body: [16, 16] },
    budget: { ambientMotions: 1, blurRegions: 2, particles: 8, parallaxPx: 8 },
  },
  {
    name: 'medium',
    label: 'Foldable and small tablet',
    width: [600, 839],
    inputs: ['touch', 'stylus', 'pointer', 'keyboard'],
    panes: 2,
    target: { value: 48, unit: 'dp' },
    type: { display: [44, 64], instrument: [48, 64], title: [28, 32], body: [16, 17] },
    budget: { ambientMotions: 2, blurRegions: 2, particles: 12, parallaxPx: 10 },
  },
  {
    name: 'expanded',
    label: 'Tablet and laptop',
    width: [840, 1199],
    inputs: ['pointer', 'touch', 'keyboard'],
    panes: 2,
    target: { value: 44, unit: 'css-px' },
    type: { display: [56, 72], instrument: [48, 72], title: [28, 36], body: [16, 18] },
    budget: { ambientMotions: 2, blurRegions: 3, particles: 12, parallaxPx: 12 },
  },
  {
    name: 'large',
    label: 'Desktop',
    width: [1200, 1599],
    inputs: ['pointer', 'keyboard'],
    panes: 3,
    target: { value: 44, unit: 'css-px' },
    type: { display: [72, 88], instrument: [56, 72], title: [32, 36], body: [17, 18] },
    budget: { ambientMotions: 2, blurRegions: 3, particles: 16, parallaxPx: 12 },
  },
  {
    // Ten feet away, with a remote. Focus is the cursor, so it is drawn larger,
    // and depth does not follow a pointer nobody is holding. Width alone cannot
    // tell a wall from a wide desk, so the class also needs a window with no fine
    // pointer: a 1920 px window driven by a mouse is still a desktop.
    name: 'wall',
    label: 'TV and wall',
    width: [1600, null],
    pointer: 'coarse',
    inputs: ['remote', 'voice', 'pointer'],
    panes: 3,
    target: { value: 64, unit: 'css-px' },
    type: { display: [88, 120], instrument: [72, 96], title: [36, 48], body: [22, 26] },
    budget: { ambientMotions: 1, blurRegions: 1, particles: 16, parallaxPx: 0 },
  },
];

/**
 * The form factor a window of this width falls in. A class that names a pointer
 * is reached only without a fine one; a fine-pointer window that wide keeps the
 * class below it.
 */
export function formFactorFor(width, { finePointer = false } = {}) {
  // Classes tile the widths in order, so the last reachable one starting at or
  // under this width is the window's.
  return formFactors.filter(({ width: [min], pointer }) => min <= width && (pointer === undefined || !finePointer)).at(-1);
}

// What lowers a budget. A tier removes travel (C17), so Reduced and Static keep
// no ambient motion, particle or parallax; blur is not travel, so it stays
// until power or the person's transparency setting takes it.
export const BUDGET_LIMITS = {
  reduced: { ambientMotions: 0, particles: 0, parallaxPx: 0 },
  static: { ambientMotions: 0, particles: 0, parallaxPx: 0 },
  lowPower: { ambientMotions: 0, blurRegions: 0, particles: 0, parallaxPx: 0 },
  reducedTransparency: { blurRegions: 0 },
  hidden: { ambientMotions: 0, particles: 0, parallaxPx: 0 },
};

/** The budget a screen may spend after every condition that applies has lowered it. */
export function budgetFor(formFactor, conditions = []) {
  const base = formFactors.find((entry) => entry.name === formFactor)?.budget;
  if (base === undefined) throw new Error(`No form factor is named ${formFactor}.`);
  return conditions.reduce(
    (budget, condition) => {
      const limit = BUDGET_LIMITS[condition];
      if (limit === undefined) throw new Error(`No budget condition is named ${condition}.`);
      return Object.fromEntries(Object.entries(budget).map(([key, value]) => [key, Math.min(value, limit[key] ?? value)]));
    },
    { ...base },
  );
}

// Depth planes. A plane is how far back a layer sits and how much of the
// budget's travel it takes. Reading content and anything a person can press
// never move with input: a target that drifts under a finger is a miss, and
// C18 already says no meaning may depend on parallax.
export const depthPlanes = [
  { name: 'field', z: -3, parallax: 0.2, job: 'The root field and the star layer.' },
  { name: 'atmosphere', z: -2, parallax: 0.5, job: 'The nebula and the aurora.' },
  { name: 'content', z: 0, parallax: 0, job: 'Reading and work. Never moves with input.' },
  { name: 'float', z: 1, parallax: 0, job: 'Capsules, docks and floating controls: they cast the float shadow, and they hold still.' },
  { name: 'focal', z: 2, parallax: 1, job: 'The one focal object of a hero, which may also tilt.' },
];

/** The most the focal plane may tilt toward a fine pointer or the device, in degrees. */
export const FOCAL_TILT_DEG = { pointer: 6, device: 3 };

// Fluid type for the web. A role's range in the table above becomes one
// clamp() across the web widths, from the smallest phone to the desktop edge,
// so the display size grows with the window rather than jumping at a class edge.
export const FLUID_RANGE_PX = [360, 1600];
const rem = (px) => `${Number((px / 16).toFixed(4))}rem`;
export function fluidType(min, max, [from, to] = FLUID_RANGE_PX) {
  const slope = (max - min) / (to - from);
  const intercept = min - slope * from;
  return `clamp(${rem(min)}, ${rem(intercept)} + ${Number((slope * 100).toFixed(4))}vw, ${rem(max)})`;
}

/** The web's fluid steps, read from the compact and large classes' ranges. */
export function fluidScale() {
  const compact = formFactors.find((entry) => entry.name === 'compact').type;
  const large = formFactors.find((entry) => entry.name === 'large').type;
  return Object.fromEntries(['display', 'instrument', 'title', 'body'].map((role) => [role, fluidType(compact[role][0], large[role][1])]));
}
