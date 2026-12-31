// Springs (C36).
//
// A cubic-bezier is a promise about time: the change takes 300 ms whatever the
// person does. A spring is a promise about physics: the surface has a weight,
// it is pulled toward where it belongs, and if the person grabs it mid-flight it
// keeps the velocity it had. That is what makes a surface feel held rather than
// played back, and it is the one thing 2.4.0's three durations could not say.
//
// A spring is published in the two numbers a designer can reason about, the
// response (the period of the undamped oscillation, in seconds) and the damping
// ratio, and every platform's parameters are derived from them so no port picks
// its own stiffness:
//
// - Compose and Android SpringForce take stiffness = (2π / response)² for a unit
//   mass and the damping ratio unchanged.
// - SwiftUI takes .spring(response:dampingFraction:) unchanged.
// - CSS has no spring, so the web gets the solved curve as a linear() easing
//   over the spring's settle time, sampled from the closed form below.
//
// Each spring stands in for one duration role and must settle within twice it
// (C17), so a spring never makes a change slower than the system it joined.

const TAU = 2 * Math.PI;

// A spring is settled once it stays within a thousandth of its travel: half a
// pixel on a 500 px move, below what a 120 Hz frame can show.
export const SETTLE_EPSILON = 0.001;
// The settle scan steps a millisecond at a time up to a ceiling no published
// spring approaches, so the published settle time is the same in any language.
const SETTLE_SCAN_MS = 4000;
// The web curve: evenly spaced linear() stops across the settle time. Forty
// stops keep the largest gap under 1.5% of travel on the bounciest spring.
// Each stop is written to the thousandth of travel a spring settles within, so
// the stylesheet every page loads carries no finer digits than a screen shows.
export const LINEAR_STOPS = 40;
// The parity fixture samples the same way the easing fixture does.
const FIXTURE_SAMPLES = 21;

const six = (n) => Number(n.toFixed(6));
const three = (n) => Number(n.toFixed(3));

export const springs = [
  {
    name: 'snap',
    response: 0.2,
    dampingRatio: 0.86,
    role: 'feedback',
    job: 'Contact and toggles: a control returns to rest, a selection lands. No visible overshoot.',
  },
  {
    name: 'smooth',
    response: 0.3,
    dampingRatio: 1,
    role: 'state',
    job: 'In-place state on a surface: expand, select, neighbours making room. Critically damped.',
  },
  {
    name: 'lift',
    response: 0.35,
    dampingRatio: 0.75,
    role: 'state',
    job: 'A held object: the lift when it is grabbed and the drop when it lands, with an overshoot that reads as weight.',
  },
  {
    name: 'bouncy',
    response: 0.45,
    dampingRatio: 0.62,
    role: 'context',
    job: 'A celebrated arrival: a capsule opening, a completion. Visible overshoot, spent once per change.',
  },
  {
    name: 'aperture',
    response: 0.5,
    dampingRatio: 0.7,
    role: 'context',
    job: 'A shutter opening: a switch turns on, its blades swing past rest and settle. A small overshoot that moves no boundary.',
  },
  {
    name: 'gentle',
    response: 0.6,
    dampingRatio: 1,
    role: 'context',
    job: 'Following input: depth that tracks a pointer or a tilt, and the return when it stops.',
  },
  {
    name: 'crown',
    response: 0.18,
    dampingRatio: 0.8,
    role: 'feedback',
    job: 'A rotary or picker detent: the list snaps to the item the crown or the finger released on.',
  },
];

/** Position of a unit spring released from 0 toward 1 at rest, t in seconds. */
export function springPosition({ response, dampingRatio: z }, t) {
  const w0 = TAU / response;
  if (z >= 1) return 1 - (1 + w0 * t) * Math.exp(-w0 * t);
  const wd = w0 * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
}

/** The first millisecond after which the spring stays within SETTLE_EPSILON of rest. */
export function settleMs(spring) {
  let last = 0;
  for (let ms = 0; ms <= SETTLE_SCAN_MS; ms++)
    if (Math.abs(springPosition(spring, ms / 1000) - 1) >= SETTLE_EPSILON) last = ms;
  return last + 1;
}

/** The largest excursion past rest, as a fraction of travel (0 for a critically damped spring). */
export function overshoot(spring) {
  if (spring.dampingRatio >= 1) return 0;
  return six(Math.exp((-spring.dampingRatio * Math.PI) / Math.sqrt(1 - spring.dampingRatio ** 2)));
}

/** Compose / Android SpringForce stiffness for a unit mass. */
export const stiffness = (spring) => Number(((TAU / spring.response) ** 2).toFixed(2));

/** The CSS easing: the solved spring as linear() stops spaced evenly across its settle time. */
export function springLinear(spring) {
  const total = settleMs(spring) / 1000;
  const stops = Array.from({ length: LINEAR_STOPS + 1 }, (_, i) =>
    i === 0 ? 0 : i === LINEAR_STOPS ? 1 : three(springPosition(spring, (total * i) / LINEAR_STOPS)),
  );
  return `linear(${stops.join(', ')})`;
}

/** What each platform is handed, derived from the two published numbers. */
export function springPlatforms(spring) {
  return {
    css: { easing: springLinear(spring), durationMs: settleMs(spring) },
    compose: `spring(dampingRatio = ${spring.dampingRatio}f, stiffness = ${stiffness(spring)}f)`,
    swiftUI: `.spring(response: ${spring.response}, dampingFraction: ${spring.dampingRatio})`,
    wear: `spring(dampingRatio = ${spring.dampingRatio}f, stiffness = ${stiffness(spring)}f)`,
  };
}

export const springParityAlgorithm = [
  'ω0 = 2π / response. For a damping ratio ζ below 1, ωd = ω0·√(1 − ζ²) and x(t) = 1 − e^(−ζω0t)·(cos ωd·t + (ζω0 / ωd)·sin ωd·t); at ζ = 1, x(t) = 1 − (1 + ω0t)·e^(−ω0t).',
  `Settle time is the first whole millisecond after which |x(t) − 1| stays below ${SETTLE_EPSILON}, scanned a millisecond at a time from 0.`,
  `Sample x at ${FIXTURE_SAMPLES} evenly spaced times from 0 to the settle time, endpoints 0 and 1 exactly, to six decimal places.`,
];

/** The fixture a native port compares its spring against. */
export function springFixture() {
  return {
    algorithm: springParityAlgorithm,
    epsilon: SETTLE_EPSILON,
    sampleCount: FIXTURE_SAMPLES,
    springs: Object.fromEntries(
      springs.map((spring) => {
        const total = settleMs(spring);
        return [
          spring.name,
          {
            response: spring.response,
            dampingRatio: spring.dampingRatio,
            stiffness: stiffness(spring),
            settleMs: total,
            overshoot: overshoot(spring),
            samples: Array.from({ length: FIXTURE_SAMPLES }, (_, i) =>
              i === 0 ? 0 : i === FIXTURE_SAMPLES - 1 ? 1 : six(springPosition(spring, (total / 1000) * (i / (FIXTURE_SAMPLES - 1)))),
            ),
          },
        ];
      }),
    ),
  };
}
