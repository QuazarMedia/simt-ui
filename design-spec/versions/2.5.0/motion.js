import { easingKeysFor, motionFixture as publishedFixture, motionMotifs as published } from '../2.4.0/motion.js';

// SIMT Design 2.5.0 motion: the nine 2.4.0 motifs, read from the frozen
// edition, plus two that C31 asked for by leaving the changes unanimated.
//
// A press and a profile change were the two state changes every surface makes
// and no motif named, so C31 kept them instant. That was conforming, and it was
// also the reason a product invented its own press: a product that wanted
// contact feedback had no published depth, curve or tier behaviour to spend,
// and two products pressing differently is exactly what motifs exist to stop.
// Each new motif has one job and resolves to the published roles, so nothing
// here adds a duration or a curve.
export * from '../2.4.0/motion.js';

const added = [
  {
    id: 'contactPress',
    job: 'Confirm that a press landed before its result arrives.',
    trigger: 'A pointer, touch or key presses an enabled control.',
    steps: [
      'Contact sinks the control by the published depth in the frame the press lands.',
      'Release returns it to rest; when the press commits, the result’s own motif takes over.',
    ],
    properties: ['transform'],
    duration: 'feedback',
    easing: ['standard'],
    tiers: {
      full: 'Contact sinks to 98% scale and 1 px (1 dp) along the block axis at once; release returns over the feedback duration.',
      reduced: 'The pressed depth applies and clears at once; nothing travels over time.',
      static: 'The pressed depth applies and clears at once.',
    },
    platforms: {
      css: ':active sets scale and translate with no transition, and the resting rule transitions both back, so contact is instant and only the release travels. Written in the individual transform properties, never transform, so a press never meets another transition.',
      compose:
        'collectIsPressedAsState on the control’s interactionSource drives graphicsLayer scale and translationY; only the return is animated, with a tween on the standard curve.',
      wear: 'The same depth on a tap. A rotary turn is not a press, so a bezel never runs it.',
    },
    settlesTo: 'The control at rest with its pressed tone cleared; the press’s result, if any, settled by its own motif.',
  },
  {
    id: 'profileShift',
    job: 'Show that the whole surface changed profile as one decision.',
    trigger: 'The person chooses a theme profile, or the system scheme changes while they follow it.',
    steps: [
      'The surface in its new profile resolves over the old one in opacity, from the root, as one layer.',
      'Nothing travels; focus, selection and scroll stay where they were.',
    ],
    properties: ['opacity'],
    duration: 'state',
    easing: ['standard'],
    tiers: {
      full: 'The new profile cross-resolves over the old one over the state duration.',
      reduced: 'The same cross-resolve, within the feedback duration.',
      static: 'The new profile applies at once.',
    },
    platforms: {
      css: 'A same-document view transition around the profile attribute change, animating only the root snapshots’ opacity. A reveal clipped from the pressed control is not this motif, because C18 rules out clip-path.',
      compose: 'Crossfade keyed on the active profile at the root of the theme, so every surface changes in the same frame.',
      wear: 'Applies at once: an ambient switch never animates, and the watch follows the system scheme.',
    },
    settlesTo: 'Every surface in the new profile, with focus, selection and scroll where they were.',
  },
];

export const motionMotifs = [...published, ...added];

/**
 * The 2.4.0 fixture with the added motifs' timing rows. The curves, durations and
 * sampling are unchanged, so they are read from the published fixture rather than
 * sampled a second time; only the timing list grows.
 */
export function motionFixture() {
  const fixture = publishedFixture();
  const timing = added.map((motif) => ({
    id: motif.id,
    duration: motif.duration,
    easing: { web: easingKeysFor('webPage', motif.easing), native: easingKeysFor('android', motif.easing) },
    properties: motif.properties,
    settlesTo: motif.settlesTo,
  }));
  return { ...fixture, timing: [...fixture.timing, ...timing] };
}
