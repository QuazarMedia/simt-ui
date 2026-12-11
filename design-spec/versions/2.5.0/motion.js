import { easingKeysFor, motionFixture as publishedFixture, motionMotifs as published } from '../2.4.0/motion.js';

// SIMT Design 2.5.0 motion: the nine 2.4.0 motifs, read from the frozen
// edition, plus two that C31 asked for by leaving the changes unanimated, plus
// the nine the living layer brings (plan 0003).
//
// A press and a profile change were the two state changes every surface makes
// and no motif named, so C31 kept them instant. That was conforming, and it was
// also the reason a product invented its own press: a product that wanted
// contact feedback had no published depth, curve or tier behaviour to spend,
// and two products pressing differently is exactly what motifs exist to stop.
// Each new motif has one job and resolves to the published roles, so nothing
// here adds a duration or a curve.
export * from '../2.4.0/motion.js';

// The living layer (plan 0003) adds nine motifs, and C18 adds two properties a
// motif may list: clip-path and filter, which a compositor carries only on an
// isolated layer or a view-transition snapshot. LAYER_ONLY_PROPERTIES names
// them so a port can refuse one on a plain element. A motif may also name the
// spring its Full tier runs on (C36), and an ambient motif says so, because the
// budget (C40) counts it.
export const MOTION_PROPERTIES = ['transform', 'opacity', 'clip-path', 'filter'];
export const LAYER_ONLY_PROPERTIES = ['clip-path', 'filter'];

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
      'When a control chose the profile, the surface in its new profile reveals in a circle that grows from that control until it covers the window.',
      'When the system changed it, the new profile resolves over the old one in opacity, from the root. Nothing travels; focus, selection and scroll stay where they were.',
    ],
    properties: ['opacity', 'clip-path'],
    duration: 'context',
    easing: ['standard', 'arrival'],
    tiers: {
      full: 'A chosen profile reveals in a circle from its control over the context duration on the arrival curve; a system change cross-resolves over the state duration.',
      reduced: 'The new profile cross-resolves in opacity within the feedback duration; nothing grows.',
      static: 'The new profile applies at once.',
    },
    platforms: {
      css: 'A same-document view transition around the profile attribute change. The new root snapshot animates clip-path: circle() from the control’s centre to the farthest corner, which C18 allows on a snapshot; with no control, only the snapshots’ opacity moves.',
      compose: 'The new theme’s root drawn as a layer whose graphicsLayer clip is an animated circle from the control’s centre, or a Crossfade at the root when the system changed it.',
      wear: 'Applies at once: an ambient switch never animates, and the watch follows the system scheme.',
    },
    settlesTo: 'Every surface in the new profile, with focus, selection and scroll where they were.',
  },
  {
    id: 'glintSweep',
    job: 'Acknowledge, once, that a focal or glass surface has the pointer, as light catches a pane.',
    trigger: 'A fine pointer enters a focal or glass surface (P14).',
    steps: [
      'A band of the glint gradient crosses the surface once on its own layer.',
      'The band leaves the far edge and fades; the surface is as it was.',
    ],
    properties: ['transform', 'opacity'],
    duration: 'context',
    easing: ['standard'],
    tiers: {
      full: 'The band crosses once over the context duration.',
      reduced: 'Nothing travels; the surface takes its hover tone within the feedback duration.',
      static: 'The hover tone applies at once.',
    },
    platforms: {
      css: 'A pseudo-element painted with --gradient-glint and clipped by the surface, moved across by translate when the pointer arrives. Never over text, never while the pointer rests.',
      compose: 'A cached glint brush on its own graphicsLayer, offset by an animated translationX on hover enter, on pointer devices only.',
      wear: 'Not used: a watch has no hover.',
    },
    settlesTo: 'The surface at rest with no band visible.',
  },
  {
    id: 'numberRoll',
    job: 'Show that a reading changed, and which of its digits moved.',
    trigger: 'A displayed numeral changes value: a count, a price, a pace, a heart rate.',
    steps: [
      'Each changed digit leaves along the block axis in the direction of the change while its successor arrives from the opposite side.',
      'Unchanged digits hold still, and the announced value is the final one from the first frame (C18).',
    ],
    properties: ['transform', 'opacity'],
    duration: 'state',
    easing: ['standard'],
    spring: 'smooth',
    tiers: {
      full: 'Changed digits travel one line on the smooth spring.',
      reduced: 'Changed digits cross-resolve in opacity within the feedback duration.',
      static: 'The new value applies at once.',
    },
    platforms: {
      css: 'Each digit is a clipped tabular cell whose glyph column moves by translate on --spring-smooth; a live region announces the final value once, never the roll.',
      compose: 'AnimatedContent per digit with vertical slide transitions on the published spring, keyed on the digit.',
      wear: 'The same on a tile or complication while interactive; ambient shows the settled value (W15).',
    },
    settlesTo: 'Every digit at the new value, with tabular widths unchanged.',
  },
  {
    id: 'magneticPull',
    job: 'Show which target a fine pointer is about to reach.',
    trigger: 'A fine pointer comes within reach of a dock item or the one primary action (P14).',
    steps: [
      'The target’s visual layer leans toward the pointer by at most 3px on the snap spring; its hit area does not move.',
      'When the pointer leaves, the layer returns to rest on the gentle spring.',
    ],
    properties: ['transform'],
    duration: 'feedback',
    easing: ['standard'],
    spring: 'snap',
    tiers: {
      full: 'The lean follows the pointer on the snap spring and returns on the gentle spring.',
      reduced: 'No lean; the target takes its hover tone.',
      static: 'No lean; the hover tone applies at once.',
    },
    platforms: {
      css: 'The pointer’s offset writes a translate on the target’s inner layer, at most once per frame; the control’s own box and hit area never move.',
      compose: 'pointerInput on desktop and ChromeOS drives graphicsLayer translation through animateFloatAsState on the published spring.',
      wear: 'Not used: a watch has no pointer.',
    },
    settlesTo: 'The target at rest, with its hit area where it always was.',
  },
  {
    id: 'dragLift',
    job: 'Show that an object is held, and where it will land.',
    trigger: 'A long press or a drag starts on a reorderable item (A17).',
    steps: [
      'The item lifts onto the float plane: it scales to 103% and its float shadow layer resolves in opacity.',
      'Neighbours make room on the smooth spring as the item passes them.',
      'On release the item lands in its slot on the lift spring and its shadow layer fades.',
    ],
    properties: ['transform', 'opacity'],
    duration: 'state',
    easing: ['standard', 'arrival'],
    spring: 'lift',
    tiers: {
      full: 'Lift, room and drop each travel on their spring.',
      reduced: 'The held item takes the focus outline and neighbours move at once.',
      static: 'The item and its neighbours take their new order at once.',
    },
    platforms: {
      css: 'translate follows the pointer; scale and the opacity of a shadow pseudo-element mark the lift; neighbours move by translate, and the document order changes once, on drop.',
      compose: 'draggable with graphicsLayer scale and a shadow layer’s alpha; neighbours animate placement with animateItem on the published spring.',
      wear: 'Not used: a watch list does not reorder.',
    },
    settlesTo: 'Every item in its new order at rest, with no shadow on any.',
  },
  {
    id: 'successBloom',
    job: 'Mark, once, the completion of a task the person worked toward.',
    trigger: 'A multi-step task commits: a route saved from the composer, a goal reached. Never a routine save.',
    steps: [
      'Up to the budget’s particles leave the control along the spectrum, each fading as it travels.',
      'The completion mark lands on the bouncy spring as the sparks fade.',
    ],
    properties: ['transform', 'opacity'],
    duration: 'context',
    easing: ['departure', 'arrival'],
    spring: 'bouncy',
    tiers: {
      full: 'Sparks travel at most one and a half times the control’s size; the mark lands on the bouncy spring.',
      reduced: 'No sparks; the mark resolves in opacity within the feedback duration.',
      static: 'The mark is present at once.',
    },
    platforms: {
      css: 'A fixed set of spark elements, at most the budget’s particles, each moved by translate and faded by opacity with a per-index delay, and removed once settled.',
      compose: 'One Canvas in drawWithCache reading one animated progress value, so drawing every spark allocates nothing per frame (M13).',
      wear: 'One ring scales out once with the confirm haptic, never particles (W15).',
    },
    settlesTo: 'The completion mark at rest and no spark on screen.',
  },
  {
    id: 'parallaxDrift',
    job: 'Give the field depth that follows the person, and never meaning.',
    trigger: 'A fine pointer moves over a hero, or the device tilts (M17).',
    steps: [
      'Each depth plane moves by its share of the budget’s travel toward the input, and the focal object tilts by at most its published angle.',
      'When input stops, every plane returns to rest on the gentle spring.',
    ],
    properties: ['transform'],
    duration: 'context',
    easing: ['standard'],
    spring: 'gentle',
    tiers: {
      full: 'Planes follow input on the gentle spring within the budget’s travel.',
      reduced: 'Planes hold still.',
      static: 'Planes hold still.',
    },
    platforms: {
      css: 'The pointer’s position sets two custom properties on the hero, and each plane’s translate multiplies them by its --depth factor; content and controls carry none.',
      compose: 'The rotation-vector sensor at the UI rate drives graphicsLayer translation per plane, registered only while the hero is visible.',
      wear: 'Not used: a watch spends no depth.',
    },
    settlesTo: 'Every plane at rest at its origin.',
  },
  {
    id: 'auroraFlow',
    job: 'Keep a hero’s atmosphere alive while its headline is read.',
    trigger: 'A hero with an aurora is visible in Full, and its form factor’s budget has an ambient motion to spend (C40).',
    steps: [
      'Two layers of the aurora drift and turn in opposite directions, each with a period of at least 40 seconds.',
      'Leaving the viewport or hiding the page pauses both where they are.',
    ],
    properties: ['transform'],
    duration: 'context',
    easing: ['standard'],
    ambient: true,
    tiers: {
      full: 'Both layers drift while the hero is visible.',
      reduced: 'The aurora holds still at its origin.',
      static: 'The aurora holds still at its origin.',
    },
    platforms: {
      css: 'Two pseudo-elements painted with --gradient-aurora, animated with rotate and translate; animation-play-state pauses when the hero leaves the viewport or the page is hidden.',
      compose: 'An infinite transition on graphicsLayer rotationZ for two cached gradient layers, collected only while the hero is visible (M13).',
      wear: 'Not used: a watch spends no ambient motion.',
    },
    settlesTo: 'The aurora’s static gradient at its origin, which is what Reduced and Static show.',
  },
  {
    id: 'liveRipple',
    job: 'Show that a live reading just arrived.',
    trigger: 'A live source delivers a new reading, at most once every two seconds.',
    steps: [
      'One ring leaves the live mark and fades as it grows.',
      'The mark itself holds still, and a second reading within two seconds plays nothing.',
    ],
    properties: ['transform', 'opacity'],
    duration: 'context',
    easing: ['departure'],
    tiers: {
      full: 'One ring scales out over the context duration and fades.',
      reduced: 'The mark brightens in opacity within the feedback duration.',
      static: 'Nothing moves; the reading’s time updates.',
    },
    platforms: {
      css: 'A ring pseudo-element scaled and faded once per reading by restarting its animation, throttled to one every two seconds.',
      compose: 'One Animatable progress per reading drives a cached ring’s scale and alpha.',
      wear: 'An interactive tile may show one ring; ambient never does (W08).',
    },
    settlesTo: 'The live mark at rest, no ring, and the new reading’s time shown.',
  },
  {
    id: 'capsuleMorph',
    job: 'Open a glanceable live status into its detail without leaving the place it lives.',
    trigger: 'The person presses a live capsule (M17), or closes its detail.',
    steps: [
      'The capsule’s glass layer opens its clip from the capsule’s shape to the detail’s on the bouncy spring.',
      'The capsule’s content fades out as the detail’s fades in, and nothing behind the capsule reflows.',
    ],
    properties: ['transform', 'opacity', 'clip-path'],
    duration: 'context',
    easing: ['arrival', 'departure'],
    spring: 'bouncy',
    tiers: {
      full: 'The clip opens on the bouncy spring while the content cross-resolves.',
      reduced: 'The detail cross-resolves in opacity within the feedback duration; nothing grows.',
      static: 'The detail replaces the capsule at once.',
    },
    platforms: {
      css: 'clip-path: inset() with a round radius on the capsule’s isolated glass layer, from the capsule’s inset to the detail’s, on --spring-bouncy; the layer is out of flow, so nothing reflows.',
      compose: 'graphicsLayer clip with an animated RoundedCornerShape and scale on the published spring; the detail is its own layer in an overlay.',
      wear: 'The capsule opens to a full-screen detail with the native transition.',
    },
    settlesTo: 'The capsule or its detail at rest, with focus on the surface that opened.',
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
    ...(motif.spring ? { spring: motif.spring } : {}),
    ...(motif.ambient ? { ambient: true } : {}),
    settlesTo: motif.settlesTo,
  }));
  return { ...fixture, timing: [...fixture.timing, ...timing] };
}
