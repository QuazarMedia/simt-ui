import { easingKeysFor, motionFixture as publishedFixture, motionMotifs as published } from '../2.4.0/motion.js';

// SIMT Design 2.5.0 motion: the nine 2.4.0 motifs, read from the frozen
// edition, plus two that C31 asked for by leaving the changes unanimated, plus
// the nine the living layer brings (plan 0003), originBloom, the entrance of a
// hero's focal object, the six component craft brings (plan 0004) and
// apertureOpen, the switch's own change (plan 0011).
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
export const MOTION_PROPERTIES = ['transform', 'opacity', 'clip-path', 'filter', 'block-size'];
export const LAYER_ONLY_PROPERTIES = ['clip-path', 'filter'];
// Component craft (plan 0004) adds the one length a motif may move: the block
// size of a disclosure's own panel, which expandReveal alone lists (C18). Every
// other length still reflows the page around a transition, and this one reflows
// it on purpose: the content below the panel makes room instead of jumping.
export const REFLOW_PROPERTIES = ['block-size'];

const added = [
  {
    id: 'contactPress',
    job: 'Confirm that a press landed before its result arrives.',
    trigger: 'A pointer, touch or key presses an enabled control.',
    steps: [
      'Contact sinks the control by the published depth in the frame the press lands, and a glow beneath it falls to half (C43).',
      'Release returns it to rest; when the press commits, the result’s own motif takes over.',
    ],
    properties: ['transform', 'opacity'],
    duration: 'feedback',
    easing: ['standard'],
    tiers: {
      full: 'Contact sinks to 98% scale and 1 px (1 dp) along the block axis at once and halves the glow; release returns over the feedback duration.',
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
    id: 'originBloom',
    job: 'Bring a hero’s focal object into being once, from its core outward, as its page arrives.',
    trigger: 'A hero with a focal object is first painted in Full. It never replays until the page is loaded again.',
    steps: [
      'The core lands first, from a third of its size on the bouncy spring, while its opacity resolves.',
      'The field rings and the disc open from the core one after another, a short stagger apart.',
      'Each expression’s node travels in along its own orbit and lands where it rests, and one ring flares from it and fades.',
      'The labels resolve last; the disc’s revolution and the aurora carry on from the settled art (C27).',
    ],
    properties: ['transform', 'opacity'],
    duration: 'context',
    easing: ['arrival', 'departure'],
    spring: 'bouncy',
    tiers: {
      full: 'Each part arrives over the context duration or its spring, staggered, and the whole settles within two seconds.',
      reduced: 'The art is painted complete and at rest; nothing enters.',
      static: 'The art is painted complete and at rest.',
    },
    platforms: {
      css: 'One keyframe per part, set on its group with its own delay and a backwards fill, so a page that never runs them, under Reduced or Static or before the stylesheet applies, shows the art complete. Nothing waits on an observer or a script (P10).',
      compose:
        'One Animatable progress started in LaunchedEffect(Unit) on first composition and read in graphicsLayer per part with its own delay; rememberSaveable keeps a configuration change from replaying it.',
      wear: 'Not used: a watch face is already present when the wrist rises.',
    },
    settlesTo: 'Every part of the focal object at rest and fully opaque, and no flare on screen.',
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
  // Component craft (plan 0004). Each is a state change every component made
  // and no motif named, so C31 kept it instant: a hover, a focus arriving, a
  // selection moving between options, a panel opening, a light following the
  // pointer and a row of names drifting past.
  {
    id: 'surfaceLift',
    job: 'Answer a pointer arriving on an enabled control or record in depth and light (C43).',
    trigger: 'A fine pointer that can hover enters an enabled control or record that lists the hover state.',
    steps: [
      'The surface rises 2 px (2 dp) along the block axis on its own layer while its glow or lift layer resolves in opacity; the label rises with it and nothing around it moves.',
      'When the pointer leaves, the surface settles back and its light layer fades.',
    ],
    properties: ['transform', 'opacity'],
    duration: 'feedback',
    easing: ['standard'],
    tiers: {
      full: 'The surface rises over the feedback duration on the standard curve while its light layer resolves; leaving reverses it.',
      reduced: 'Nothing travels; the light layer resolves in opacity within the feedback duration.',
      static: 'The hovered light applies and clears at once; nothing rises.',
    },
    platforms: {
      css: 'translate on the surface and opacity on its ::before light layer, painted once with --shadow-glow or --shadow-lift, under (hover: hover) and (pointer: fine) only, so no state repaints a shadow (C18).',
      compose: 'collectIsHoveredAsState on the interactionSource drives graphicsLayer translationY and the alpha of a cached drawBehind shadow, on pointer devices only.',
      wear: 'Not used: a watch has no hover.',
    },
    settlesTo: 'The surface at rest, or risen with its light resolved while the pointer stays.',
  },
  {
    id: 'focusLand',
    job: 'Show where keyboard focus arrived, so the eye lands with it.',
    trigger: 'Focus moves to a control by keyboard or by the interface, and the platform shows a focus indicator.',
    steps: [
      'The Gold ring appears at full strength 6% larger than its resting outline and contracts onto it, so focus is visible from the first frame.',
      'The ring then holds still for as long as focus stays.',
    ],
    properties: ['transform'],
    duration: 'feedback',
    easing: ['arrival'],
    tiers: {
      full: 'The ring contracts from 106% to its outline over the feedback duration on the arrival curve.',
      reduced: 'The ring appears at its outline at once.',
      static: 'The ring appears at its outline at once.',
    },
    platforms: {
      css: 'A ::after ring at the 3 px offset, run once from scale 1.06 to 1 on :focus-visible; the native outline stays beneath it, so forced colours and an unsupported pseudo-element still show focus.',
      compose: 'onFocusChanged starts one Animatable on the focus indicator’s graphicsLayer scale.',
      wear: 'A rotary focus lands the same way on the item it reaches.',
    },
    settlesTo: 'The ring still, at its outline.',
  },
  {
    id: 'thumbGlide',
    job: 'Carry a selection from one option to the next, so the person sees where it went.',
    trigger: 'The selected option of a segmented control or a tab strip changes.',
    steps: [
      'The thumb or indicator travels from the old option to the new one on its own layer on the snap spring, under labels that never move.',
      'The new option’s label takes the selected role as the thumb arrives, and the selection is announced once.',
    ],
    properties: ['transform'],
    duration: 'state',
    easing: ['standard'],
    spring: 'snap',
    tiers: {
      full: 'The thumb travels on the snap spring and may spend its published overshoot, which moves no label.',
      reduced: 'The thumb resolves at the new option in opacity within the feedback duration; nothing travels.',
      static: 'The thumb is at the new option at once.',
    },
    platforms: {
      css: 'translate on an absolutely positioned thumb sized to the selected option, set from the option’s offset, on --spring-snap; the labels sit above it in their own boxes.',
      compose: 'animateDpAsState on the indicator offset with spring(dampingRatio, stiffness) read from the published snap spring.',
      wear: 'Not used: a watch has no segmented control or tab strip.',
    },
    settlesTo: 'The thumb under the selected option, still.',
  },
  {
    id: 'expandReveal',
    job: 'Open a disclosure’s panel in place, so the content below makes room instead of jumping.',
    trigger: 'The person opens or closes a disclosure.',
    steps: [
      'The panel’s block size grows from nothing to its content on the smooth spring while the content resolves in opacity and rises 4 px; the content below moves with the panel’s edge.',
      'The glyph turns a quarter on the same timing. Closing reverses both.',
    ],
    properties: ['block-size', 'opacity', 'transform'],
    duration: 'state',
    easing: ['standard'],
    spring: 'smooth',
    tiers: {
      full: 'The panel grows on the smooth spring while its content resolves; the glyph turns with it.',
      reduced: 'The panel opens at once and its content resolves in opacity within the feedback duration.',
      static: 'The panel opens and closes at once.',
    },
    platforms: {
      css: 'The native details element: ::details-content transitions block-size and content-visibility (allow-discrete) under interpolate-size: allow-keywords on --spring-smooth. A browser without them opens at once, which is the Static outcome.',
      compose: 'AnimatedVisibility with expandVertically and fadeIn on spring(dampingRatio, stiffness) from the published smooth spring.',
      wear: 'An expandable list item runs the platform expand transition.',
    },
    settlesTo: 'The panel open at its content’s size, or closed.',
  },
  {
    id: 'lanternFollow',
    job: 'Let a record or glass surface show where a fine pointer is on it, as a lantern lights a wall.',
    trigger: 'A fine pointer moves over a surface that carries a lantern (C44).',
    steps: [
      'The lantern layer resolves in opacity as the pointer enters and follows it, moved by transform at most once per frame; a feature card may tilt toward it by at most the pointer tilt.',
      'When the pointer leaves, the lantern fades where it was and the card returns level; nothing drifts on its own.',
    ],
    properties: ['transform', 'opacity'],
    duration: 'feedback',
    easing: ['standard'],
    tiers: {
      full: 'The lantern follows the pointer each frame and fades in and out over the feedback duration; the card tilts by at most the published pointer tilt.',
      reduced: 'No lantern and no tilt; the surface takes its hover light within the feedback duration.',
      static: 'The surface takes its hover light at once.',
    },
    platforms: {
      css: 'A ::after layer painted with --gradient-lantern and translated by two custom properties a pointermove handler sets once per animation frame; the tilt is rotate on the card under perspective. Fine pointers only.',
      compose: 'pointerInput tracks the position, and a cached radial brush is translated on its own graphicsLayer; pointer devices only.',
      wear: 'Not used: a watch has no pointer.',
    },
    settlesTo: 'The surface at rest, level, with no lantern.',
  },
  {
    id: 'marqueeDrift',
    job: 'Carry a row of names past the reader as an ambient signal that never asks for attention.',
    trigger: 'A signal marquee is visible in Full, and its form factor’s budget has an ambient motion to spend (C40).',
    steps: [
      'The rail translates by one copy’s width along the reading direction at a constant pace of at most 40 px a second, then continues seamlessly into its duplicate.',
      'A hovering pointer, focus inside it, leaving the viewport or hiding the page pauses it where it is.',
    ],
    properties: ['transform'],
    duration: 'context',
    easing: ['standard'],
    ambient: true,
    tiers: {
      full: 'The rail drifts at its constant pace within the ambient budget.',
      reduced: 'Nothing moves; the items wrap as one static list.',
      static: 'Nothing moves; the items wrap as one static list.',
    },
    platforms: {
      css: 'A linear, infinite animation on the rail’s translate, mirrored for right-to-left; animation-play-state pauses it under :hover, :focus-within and an off-screen observer. The duplicate is aria-hidden and inert.',
      compose: 'Modifier.basicMarquee on the row, disabled under Reduced, battery saver and when the screen is not visible.',
      wear: 'Not used: a watch spends no ambient motion.',
    },
    settlesTo: 'A static list of every item, wrapped, which is what Reduced and Static show.',
  },
  {
    id: 'apertureOpen',
    job: 'Show a switch turning on or off as a shutter opening or closing.',
    trigger: 'A switch changes between off and on.',
    steps: [
      'The thumb travels to the other side on the smooth spring. Turning on, its shutter opens on the aperture spring as the action colour spreads from it to fill the track.',
      'Turning off closes the shutter and draws the colour back on the smooth spring.',
    ],
    properties: ['transform', 'opacity'],
    duration: 'context',
    easing: ['standard'],
    spring: 'aperture',
    tiers: {
      full: 'The thumb travels on the smooth spring; the shutter opens on the aperture spring, may spend its published overshoot, and closes on the smooth one.',
      reduced: 'Nothing travels or turns: the new state resolves in opacity within the feedback duration.',
      static: 'The new state applies at once.',
    },
    platforms: {
      css: 'translate on the thumb on --spring-smooth; transform and opacity on the shutter and on the disc behind it, on --spring-aperture opening and --spring-smooth closing.',
      compose: 'One Animatable for the travel on the smooth spring and one for the opening, on the aperture spring up and the smooth spring down, both read while drawing.',
      wear: 'A switch on the wrist runs the platform toggle transition.',
    },
    settlesTo: 'The thumb on the side of its state, its shutter open when on and closed when off.',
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
