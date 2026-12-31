import { motionMotifs } from '../motion.js';
import { gradients, shadows, themeProfiles } from '../tokens.js';

// Component craft (plan 0004, C42-C44): how a component is built out of light,
// and what each state a person sees does to it.
//
// 2.4.0 described a hover as a "tonal lift" and a press as an "inset tone", and
// published no motif for either, so a conforming component could only change
// colour. Products that wanted their controls to feel physical went around the
// system: web-ui animates box-shadow and background-position (C18 forbids both)
// and loops a halo to hold attention (C31 forbids it). This module is what lets a
// port reach that feel inside the rules: a component is its essential surface
// under named light layers, every layer paints one published token, and a state
// moves a layer only by the properties the motif it names lists.

/**
 * The layer stack, back to front. `moves` is what a state may change on the
 * layer; `essential` marks the parts that are the component itself, which must
 * survive with every light removed (C42).
 */
export const craftLayers = [
  { name: 'glow', moves: ['opacity'], job: 'The light beneath a surface: shadow.glow under the primary action, shadow.lift under any other, or a raised wash under an option inside a track. It rests at zero and a hover resolves it.' },
  { name: 'surface', essential: true, moves: ['transform'], job: 'The fill, the label or glyph and the essential boundary, moved as one box.' },
  { name: 'fill', moves: ['transform', 'opacity'], job: 'The colour of a switch that is on: a disc behind the thumb that spreads from it until it fills the track.' },
  { name: 'thumb', moves: ['transform', 'opacity'], job: 'The selection of a segmented control or a tab strip: one fill that travels between options under labels that hold still. In a switch, the disc that carries its shutter; in a select, the star of the choice; in a multi-select, each chosen chip.' },
  { name: 'bevel', moves: [], job: 'A 1 px inner top light of starlight that gives a fill its edge. It holds still in every state.' },
  { name: 'sheen', moves: ['transform', 'opacity'], job: 'The specular band that crosses a surface once as a pointer arrives: gradient.sheen on the primary action, gradient.glint on a glass surface.' },
  { name: 'rim', moves: ['opacity'], job: 'The rim gradient beside the boundary of a focal, selected or pointer-lit surface; never the boundary itself.' },
  { name: 'lantern', moves: ['transform', 'opacity'], job: 'The lantern gradient following a fine pointer across a record or glass surface.' },
  { name: 'panel', moves: ['block-size', 'opacity', 'transform'], job: 'The content a disclosure opens, which makes room for itself (expandReveal).' },
  { name: 'glyph', moves: ['transform'], job: 'An icon inside the surface that may nudge toward where the action goes, turn as a panel opens or open as a switch’s shutter.' },
  { name: 'rail', moves: ['transform'], job: 'The track of a marquee, which drifts within the ambient budget.' },
  { name: 'ring', moves: ['transform'], job: 'The focus ring outside the surface, which lands and holds still (focusLand).' },
];

/** What a change does, and the one property it spends. */
export const craftChanges = {
  rise: { property: 'transform', does: 'Rises by the lift distance along the block axis.' },
  sink: { property: 'transform', does: 'Sinks to the press scale and depth in the frame contact lands.' },
  lean: { property: 'transform', does: 'Leans toward a pointer within reach by at most 3 px (P14).' },
  tilt: { property: 'transform', does: 'Tilts toward a fine pointer by at most the card tilt.' },
  nudge: { property: 'transform', does: 'Moves 3 px toward where the action goes, in the reading direction.' },
  turn: { property: 'transform', does: 'Turns a quarter as a panel opens.' },
  glide: { property: 'transform', does: 'Travels to the newly selected option.' },
  follow: { property: 'transform', does: 'Follows a fine pointer, at most once per frame.' },
  cross: { property: 'transform', does: 'Crosses the surface once and leaves.' },
  land: { property: 'transform', does: 'Contracts from the focus scale onto its outline.' },
  drift: { property: 'transform', does: 'Drifts at the marquee pace.' },
  resolve: { property: 'opacity', does: 'Rises from transparent to its full alpha.' },
  dim: { property: 'opacity', does: 'Falls to half its alpha.' },
  grow: { property: 'block-size', does: 'Grows from nothing to its content.' },
  open: { property: 'transform', does: 'Turns and parts its blades as a shutter opens.' },
  spread: { property: 'transform', does: 'Grows from the thumb until it fills the track.' },
};

/** The numbers the craft spends, written once for every port. */
export const craftLimits = {
  liftPx: 2,
  pressScale: 0.98,
  pressPx: 1,
  nudgePx: 3,
  leanPx: 3,
  focusScale: 1.06,
  cardTiltDeg: 3,
  arrivalPx: 24,
  staggerMs: [60, 90],
  staggerSteps: 8,
  marqueePxPerSecond: 40,
};

// One change is a layer, what it does and the motif that times it (C31).
const at = (layer, change, motif) => ({ layer, change, motif });
const RISE = at('surface', 'rise', 'surfaceLift');
const GLOW = at('glow', 'resolve', 'surfaceLift');
const NUDGE = at('glyph', 'nudge', 'surfaceLift');
const SHEEN = at('sheen', 'cross', 'glintSweep');
const SINK = at('surface', 'sink', 'contactPress');
const DIM = at('glow', 'dim', 'contactPress');
const LAND = at('ring', 'land', 'focusLand');
const RIM = at('rim', 'resolve', 'surfaceLift');
const LIT = at('lantern', 'resolve', 'lanternFollow');
const FOLLOW = at('lantern', 'follow', 'lanternFollow');
const TILT = at('surface', 'tilt', 'lanternFollow');
const GLIDE = at('thumb', 'glide', 'thumbGlide');
const PRESSED = [SINK, DIM];
const FOCUS = [LAND];

// What each layer paints, by token: `gradient.*`, `shadow.*` or a role name.
const ACTION_LAYERS = { glow: 'shadow.glow', surface: 'gradient.action', bevel: 'starlight', sheen: 'gradient.sheen', glyph: 'onAction', ring: 'focus' };
const CONTROL_LAYERS = { glow: 'shadow.lift', surface: 'raised', bevel: 'starlight', glyph: 'text', ring: 'focus' };
const RECORD_LAYERS = { glow: 'shadow.lift', surface: 'surface', lantern: 'gradient.lantern', ring: 'focus' };

/**
 * Each component's craft: the layers it is built from, what each one paints,
 * and what each state it animates does to them. A state not listed changes no
 * layer: it is a treatment the rules describe (STATE_TREATMENTS) and applies at
 * once. A component with no craft draws no light (an instrument, a reading).
 */
export const componentCraft = {
  primaryAction: { layers: ACTION_LAYERS, answers: { hover: [RISE, GLOW, SHEEN, NUDGE], pressed: PRESSED, focus: FOCUS } },
  secondaryAction: { layers: CONTROL_LAYERS, answers: { hover: [RISE, GLOW, NUDGE], pressed: PRESSED, focus: FOCUS } },
  destructiveAction: { layers: { ...CONTROL_LAYERS, surface: 'danger', glyph: 'onAction' }, answers: { hover: [RISE, GLOW], pressed: PRESSED, focus: FOCUS } },
  iconAction: { layers: CONTROL_LAYERS, answers: { hover: [RISE, GLOW], pressed: PRESSED, focus: FOCUS } },
  chipSelection: { layers: CONTROL_LAYERS, answers: { hover: [RISE, GLOW], pressed: PRESSED, focus: FOCUS } },
  segmentedControl: {
    layers: { surface: 'surface', thumb: 'raised', glow: 'raised', ring: 'focus' },
    answers: { hover: [GLOW], pressed: [at('thumb', 'sink', 'contactPress')], focus: FOCUS, selected: [GLIDE] },
  },
  // The field holds still, as a field does; its star sinks and lands.
  singleSelect: {
    layers: { glow: 'shadow.lift', surface: 'surface', thumb: 'raised', rim: 'gradient.rim', ring: 'focus' },
    answers: {
      hover: [GLOW],
      pressed: [at('thumb', 'sink', 'contactPress')],
      focus: FOCUS,
      selected: [at('thumb', 'resolve', 'targetAcquired'), at('rim', 'resolve', 'targetAcquired')],
    },
  },
  // The field holds still, as a field does; its chips sink and land. The rim is
  // the light of a field that holds a choice.
  multiSelect: {
    layers: { glow: 'shadow.lift', surface: 'surface', thumb: 'raised', rim: 'gradient.rim', ring: 'focus' },
    answers: {
      hover: [GLOW],
      pressed: [at('thumb', 'sink', 'contactPress')],
      focus: FOCUS,
      selected: [at('thumb', 'resolve', 'targetAcquired'), at('rim', 'resolve', 'targetAcquired')],
    },
  },
  switchControl: {
    layers: { surface: 'highest', fill: 'action', thumb: 'boundary', glyph: 'precision', glow: 'shadow.lift', ring: 'focus' },
    answers: {
      hover: [GLOW],
      pressed: [at('thumb', 'sink', 'contactPress')],
      focus: FOCUS,
      selected: [at('thumb', 'glide', 'apertureOpen'), at('glyph', 'open', 'apertureOpen'), at('fill', 'spread', 'apertureOpen')],
    },
  },
  clearableField: { layers: { surface: 'surface', glyph: 'muted', ring: 'focus' }, answers: { focus: FOCUS } },
  commandDock: {
    layers: { surface: 'material.glass', thumb: 'raised', glow: 'shadow.lift', ring: 'focus' },
    answers: { hover: [at('surface', 'lean', 'magneticPull'), GLOW], pressed: PRESSED, focus: FOCUS, selected: [GLIDE] },
  },
  // A row in an aligned list answers in light alone, so the list stays aligned (C14, C43).
  recordRow: { layers: RECORD_LAYERS, answers: { hover: [GLOW, LIT, FOLLOW], pressed: PRESSED, focus: FOCUS } },
  reorderableRow: {
    layers: { ...RECORD_LAYERS, glyph: 'muted' },
    answers: { hover: [GLOW, LIT, FOLLOW], pressed: [at('surface', 'rise', 'dragLift'), GLOW], focus: FOCUS },
  },
  tabStrip: {
    layers: { surface: 'surface', thumb: 'action', glow: 'raised', ring: 'focus' },
    answers: { hover: [GLOW], pressed: [SINK], focus: FOCUS, selected: [GLIDE] },
  },
  // A disclosure's open state is its selected state: aria-expanded is the
  // current state C12 lets a component expose in place of aria-selected.
  disclosure: {
    layers: { surface: 'surface', glow: 'shadow.lift', glyph: 'accentText', panel: 'text', ring: 'focus' },
    answers: {
      hover: [GLOW],
      pressed: [SINK],
      focus: FOCUS,
      selected: [at('panel', 'grow', 'expandReveal'), at('panel', 'resolve', 'expandReveal'), at('glyph', 'turn', 'expandReveal')],
    },
  },
  featureCard: {
    layers: { glow: 'shadow.lift', surface: 'raised', rim: 'gradient.rim', lantern: 'gradient.lantern', glyph: 'accentText', ring: 'focus' },
    answers: { hover: [RISE, GLOW, RIM, LIT, FOLLOW, TILT, NUDGE], pressed: [SINK], focus: FOCUS },
  },
  glassPanel: {
    layers: { surface: 'material.glass', rim: 'gradient.rim', sheen: 'gradient.glint', lantern: 'gradient.lantern' },
    answers: { hover: [at('sheen', 'cross', 'glintSweep'), RIM, LIT, FOLLOW] },
  },
  liveCapsule: { layers: { glow: 'shadow.lift', surface: 'material.glass', ring: 'focus' }, answers: { hover: [RISE, GLOW], pressed: PRESSED, focus: FOCUS } },
  signalMarquee: { layers: { surface: 'surface', rail: 'text' }, answers: { default: [at('rail', 'drift', 'marqueeDrift')] } },
  sheet: { layers: { surface: 'material.solid', bevel: 'starlight' }, answers: { pressed: [SINK] } },
  dialog: { layers: { surface: 'material.solid', bevel: 'starlight' }, answers: {} },
  commandPalette: { layers: { surface: 'material.frost', bevel: 'starlight', ring: 'focus' }, answers: { focus: FOCUS } },
  toast: { layers: { surface: 'material.glass', bevel: 'starlight' }, answers: {} },
  banner: { layers: { surface: 'raised', bevel: 'starlight' }, answers: {} },
  watchActionCapsule: { layers: { surface: 'action', ring: 'focus' }, answers: { pressed: [SINK], focus: FOCUS } },
  bearingScrubber: { layers: { surface: 'surface', glow: 'shadow.lift', thumb: 'precision', ring: 'focus' }, answers: { hover: [GLOW], pressed: [at('thumb', 'sink', 'contactPress')], focus: FOCUS } },
  compassDial: { layers: { surface: 'surface' }, answers: { pressed: [SINK] } },
  targetMarker: { layers: { surface: 'surface' }, answers: { pressed: [SINK] } },
  contextSpine: { layers: { surface: 'surface' }, answers: { pressed: [SINK] } },
};

// The light a layer may paint: a gradient or shadow this release publishes, a
// material, the starlight anchor or a role every profile defines.
const ROLES = new Set(Object.values(themeProfiles).flatMap((profile) => Object.keys(profile)));
const LAYER_NAMES = new Set(craftLayers.map((layer) => layer.name));
const paintable = (token) => {
  const [kind, name] = token.split('.');
  if (kind === 'gradient') return gradients.some((g) => g.name === name);
  if (kind === 'shadow') return shadows.some((s) => s.name === name);
  if (kind === 'material') return ['solid', 'frost', 'glass', 'veil'].includes(name);
  return token === 'starlight' || ROLES.has(token);
};

// The module refuses a craft that breaks the rules it implements, so a bad
// recipe fails while the release loads rather than in a port.
for (const [id, { layers, answers }] of Object.entries(componentCraft)) {
  if (!('surface' in layers)) throw new Error(`${id}'s craft has no surface: the essential layer is the component (C42).`);
  for (const [layer, token] of Object.entries(layers)) {
    if (!LAYER_NAMES.has(layer)) throw new Error(`${id} paints a ${layer} layer, which the stack does not publish.`);
    if (!paintable(token)) throw new Error(`${id}'s ${layer} paints ${token}, which this release does not publish (C27).`);
  }
  for (const [state, changes] of Object.entries(answers))
    for (const { layer, change, motif } of changes) {
      const where = `${id} ${state}: ${layer} ${change}`;
      if (!(layer in layers)) throw new Error(`${where} moves a layer the component does not have.`);
      const property = craftChanges[change]?.property;
      if (property === undefined) throw new Error(`${where} is not a published change.`);
      if (!craftLayers.find((entry) => entry.name === layer).moves.includes(property))
        throw new Error(`${where} spends ${property}, which the ${layer} layer may not move (C42).`);
      const named = motionMotifs.find((entry) => entry.id === motif);
      if (named === undefined || !named.properties.includes(property))
        throw new Error(`${where} names ${motif}, which does not list ${property} (C31).`);
    }
}

/**
 * The numbers as custom properties, appended to the living layer's :root block,
 * so a stylesheet spends --craft-lift rather than typing 2px a second time.
 */
export function craftDeclarations() {
  const { liftPx, pressScale, pressPx, nudgePx, leanPx, focusScale, cardTiltDeg, arrivalPx, staggerMs, staggerSteps, marqueePxPerSecond } = craftLimits;
  return [
    `  --craft-lift: ${liftPx}px;`,
    `  --craft-press-scale: ${pressScale};`,
    `  --craft-press-depth: ${pressPx}px;`,
    `  --craft-nudge: ${nudgePx}px;`,
    `  --craft-lean: ${leanPx}px;`,
    `  --craft-focus-scale: ${focusScale};`,
    `  --craft-card-tilt: ${cardTiltDeg}deg;`,
    `  --craft-arrival: ${arrivalPx}px;`,
    `  --craft-stagger: ${staggerMs[0]}ms;`,
    `  --craft-stagger-steps: ${staggerSteps};`,
    `  --craft-marquee-pace: ${marqueePxPerSecond};`,
  ];
}

/** The craft section of components.json: the stack, the changes and the numbers. */
export const CRAFT = { layers: craftLayers, changes: craftChanges, limits: craftLimits };
