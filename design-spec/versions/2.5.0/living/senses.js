// Senses (C38): touch and sound, published as one vocabulary beside motion.
//
// 2.4.0 asked for a haptic at an instrument threshold (M15, W13) and named the
// motif, but not the haptic, so each port picked its own buzz. A press that
// sinks on screen and a press that ticks in the hand are one event, and a
// person feels the mismatch when they disagree. So a haptic is published the
// way a motif is: a name with one job and the primitive each platform plays.
//
// Sound is the same idea with a stricter default. An earcon is off until the
// person turns sound on, never autoplays, follows the device's silent mode and
// is never the only signal (C18 already forbids autoplay sound). Earcons are
// synthesised from a recipe rather than shipped as files: a recipe is a few
// numbers, it is the same on every platform, and it costs no download. Every
// pitch is a note of one A-major pentatonic, so any two earcons that overlap are
// consonant, and every earcon stays under a published peak level and length.

export const HAPTIC_COOLDOWN_MS = 50;

export const haptics = [
  {
    name: 'tick',
    job: 'A selection step: a picker item, a segment, a slider detent, a crown step.',
    android: 'HapticFeedbackConstants.SEGMENT_TICK (API 34), else CLOCK_TICK',
    ios: 'UISelectionFeedbackGenerator.selectionChanged()',
    wear: 'HapticFeedbackConstants.SEGMENT_TICK on each rotary detent',
    web: [6],
  },
  {
    name: 'press',
    job: 'A held or primary press lands: a long press, the one primary action on touch.',
    android: 'HapticFeedbackConstants.VIRTUAL_KEY',
    ios: 'UIImpactFeedbackGenerator(style: .light).impactOccurred()',
    wear: 'HapticFeedbackConstants.VIRTUAL_KEY',
    web: [8],
  },
  {
    name: 'detent',
    job: 'An instrument threshold is crossed: north, target lock, a sheet detent, a geofence edge.',
    android: 'HapticFeedbackConstants.GESTURE_THRESHOLD_ACTIVATE (API 34), else CONTEXT_CLICK',
    ios: 'UIImpactFeedbackGenerator(style: .rigid).impactOccurred(intensity: 0.7)',
    wear: 'HapticFeedbackConstants.CONTEXT_CLICK',
    web: [12],
  },
  {
    name: 'lift',
    job: 'An object is picked up to be moved.',
    android: 'HapticFeedbackConstants.DRAG_START (API 34), else LONG_PRESS',
    ios: 'UIImpactFeedbackGenerator(style: .medium).impactOccurred()',
    wear: null,
    web: [14],
  },
  {
    name: 'drop',
    job: 'A moved object lands in its slot.',
    android: 'HapticFeedbackConstants.GESTURE_END',
    ios: 'UIImpactFeedbackGenerator(style: .soft).impactOccurred()',
    wear: null,
    web: [10],
  },
  {
    name: 'confirm',
    job: 'A commitment succeeded: a target acquired, a task completed.',
    android: 'HapticFeedbackConstants.CONFIRM (API 30)',
    ios: 'UINotificationFeedbackGenerator().notificationOccurred(.success)',
    wear: 'HapticFeedbackConstants.CONFIRM',
    web: [10, 60, 14],
  },
  {
    name: 'reject',
    job: 'A commitment failed or an input was refused.',
    android: 'HapticFeedbackConstants.REJECT (API 30)',
    ios: 'UINotificationFeedbackGenerator().notificationOccurred(.error)',
    wear: 'HapticFeedbackConstants.REJECT',
    web: [18, 40, 18, 40, 18],
  },
];

// A-major pentatonic, A4 to E6. An earcon names notes by degree so a recipe
// cannot introduce a pitch outside the scale.
export const EARCON_SCALE = { A4: 440, B4: 493.88, 'C#5': 554.37, E5: 659.26, 'F#5': 739.99, A5: 880, B5: 987.77, 'C#6': 1108.73, E6: 1318.51 };
export const EARCON_PEAK_GAIN = 0.08;
export const EARCON_MAX_MS = 400;

// A note is [degree, start ms, length ms, peak gain]. The envelope is a 4 ms
// linear attack and an exponential decay to silence over the note's length, so
// there is never a click at either end.
export const earcons = [
  { name: 'tick', job: 'A selection step.', wave: 'sine', notes: [['E6', 0, 24, 0.03]] },
  { name: 'press', job: 'A primary press lands.', wave: 'triangle', notes: [['A4', 0, 40, 0.05]] },
  { name: 'arrive', job: 'A layer or a capsule opens toward the person.', wave: 'sine', notes: [['C#5', 0, 90, 0.04], ['F#5', 50, 110, 0.04]] },
  { name: 'confirm', job: 'A commitment succeeded.', wave: 'sine', notes: [['E5', 0, 140, 0.06], ['A5', 80, 180, 0.06]] },
  { name: 'reject', job: 'A commitment failed.', wave: 'triangle', notes: [['B4', 0, 120, 0.06], ['A4', 110, 160, 0.06]] },
  { name: 'bloom', job: 'A task the person worked toward is complete.', wave: 'sine', notes: [['C#5', 0, 160, 0.05], ['E5', 60, 160, 0.05], ['A5', 120, 180, 0.05], ['E6', 180, 200, 0.04]] },
];

/** The length of an earcon in milliseconds, from its first note's start to its last note's end. */
export const earconLength = (earcon) => Math.max(...earcon.notes.map(([, start, length]) => start + length));

/**
 * Which sense pairs with which motif. A motif plays its haptic and earcon with
 * its Full and Reduced tiers alike, because touch and sound are not travel:
 * Reduced removes movement, not acknowledgement. Static keeps them too; only the
 * person's own haptic and sound settings silence them.
 */
export const motifSenses = {
  contactPress: { haptic: 'press', earcon: 'press', when: 'The one primary or destructive action on touch, and a long press anywhere. Never every tap.' },
  instrumentDetent: { haptic: 'detent', earcon: 'tick', when: 'Each threshold crossing, under the M15 deadband and cooldown.' },
  targetAcquired: { haptic: 'confirm', earcon: 'confirm', when: 'When the target the person was tracking resolves.' },
  dragLift: { haptic: 'lift', earcon: null, when: 'On lift; the drop plays drop as the object lands.' },
  successBloom: { haptic: 'confirm', earcon: 'bloom', when: 'Once, when the task completes.' },
  capsuleMorph: { haptic: null, earcon: 'arrive', when: 'When the capsule opens at the person’s request; never when it opens on its own.' },
  sheetRise: { haptic: null, earcon: 'arrive', when: 'When a sheet opens at the person’s request.' },
  numberRoll: { haptic: 'tick', earcon: null, when: 'Only when the person is turning the value with a crown, a stepper or a scrubber, once per step.' },
  thumbGlide: { haptic: 'tick', earcon: null, when: 'When the person moves the selection by touch, once per option; never when it changes on its own.' },
};
