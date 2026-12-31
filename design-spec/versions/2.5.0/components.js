import {
  COMPONENT_FAMILIES as publishedFamilies,
  componentApplicability as publishedApplicability,
  componentRegistry as published,
} from '../2.4.0/components.js';
import { componentCraft } from './living/craft.js';
import { motionMotifs } from './motion.js';
import { currentRuleId } from './retired.js';

// SIMT Design 2.5.0 components: the 2.4.0 registry, read from the frozen
// edition, with the three actions moved to the motif whose job they have.
//
// An action named targetAcquired because it was the nearest motif, not because
// a button is a target the reader was tracking: the change an action makes on
// itself is a press, and 2.4.0 had no motif for one. Now contactPress names it.
// targetAcquired stays reachable from the target marker and the watch action
// capsule, which acquire a target the reader was tracking.
//
// A component that cited a rule this release retires cites its successor (R01),
// so no component names a rule the release no longer publishes.
//
// The two functions below are re-declared, not changed: the 2.4.0 copies close
// over the 2.4.0 registry and motif list, so re-exporting them would resolve a
// 2.5.0 component against a list that has no contactPress.
export * from '../2.4.0/components.js';
export { CRAFT, componentCraft } from './living/craft.js';

// Component craft (plan 0004) files the surfaces whose only rules are light and
// the budget under a family of their own: a feature card and a marquee are
// governed by C44 and C40, which no 2.4.0 family names, so the 2.4.0 lookup
// would leave them homeless. familyFor is re-declared for the same reason the
// two functions at the end are: the 2.4.0 copy closes over the 2.4.0 list.
export const COMPONENT_FAMILIES = [...publishedFamilies, { id: 'surfaces', label: 'Light and surfaces', rules: ['C44', 'C40'], order: 7 }];

/** The family a component is filed under: the first, in order, whose rules it cites. */
export function familyFor(component) {
  return COMPONENT_FAMILIES.find((family) => family.rules.some((rule) => component.rules.includes(rule))) ?? null;
}

const PRESSED_ACTIONS = new Set(['primaryAction', 'secondaryAction', 'destructiveAction']);

// The living layer's components (plan 0003). Each is the one surface its motif
// was written for, so every motif but the root's (profileShift) and the field's
// (parallaxDrift, auroraFlow) is reachable from a component (C31).
const LIVING = [
  {
    id: 'glassPanel',
    name: 'Glass panel',
    parts: ['webPage', 'webApp', 'android'],
    rules: ['C15', 'C10', 'C37', 'P14'],
    anatomy: ['tint', 'backdropClamp', 'rimLight', 'specular', 'content'],
    roles: ['raised', 'text', 'muted', 'accentText', 'boundary'],
    radius: 'overlay',
    motion: 'glintSweep',
    states: ['default', 'hover'],
    a11y: ['C05', 'C37'],
    native: { web: 'GlassPanel', android: 'SimtGlassSurface', wear: null },
  },
  {
    id: 'commandDock',
    name: 'Command dock',
    parts: ['webPage', 'webApp'],
    rules: ['C12', 'C37', 'P14', 'A14'],
    anatomy: ['glassTrack', 'items', 'labels', 'currentMark'],
    roles: ['raised', 'text', 'muted', 'action', 'focus', 'boundary'],
    radius: 'overlay',
    motion: 'magneticPull',
    states: ['default', 'hover', 'pressed', 'focus', 'disabled', 'selected'],
    a11y: ['C19', 'C12', 'A14'],
    native: { web: 'CommandDock', android: null, wear: null },
  },
  {
    id: 'reorderableRow',
    name: 'Reorderable row',
    parts: ['webApp', 'android'],
    rules: ['C14', 'A17', 'C19'],
    anatomy: ['grip', 'content', 'floatShadow', 'slot'],
    roles: ['surface', 'raised', 'text', 'muted', 'focus', 'line'],
    radius: 'record',
    motion: 'dragLift',
    states: ['default', 'hover', 'pressed', 'focus', 'pending', 'error', 'selected', 'stale'],
    a11y: ['C19', 'A17', 'A16'],
    native: { web: 'ReorderList', android: 'SimtReorderableColumn', wear: null },
  },
  {
    id: 'liveCapsule',
    name: 'Live capsule',
    parts: ['webApp', 'android'],
    rules: ['C15', 'C37', 'M17', 'C16'],
    anatomy: ['glassCapsule', 'status', 'progress', 'detail'],
    roles: ['raised', 'text', 'muted', 'live', 'focus'],
    radius: 'overlay',
    motion: 'capsuleMorph',
    states: ['default', 'hover', 'pressed', 'focus', 'selected', 'stale'],
    a11y: ['C19', 'C16', 'M17'],
    native: { web: 'LiveCapsule', android: 'SimtLiveCapsule', wear: 'WearOngoingActivity' },
  },
  {
    id: 'completionMark',
    name: 'Completion mark',
    parts: ['webApp', 'android', 'watch'],
    rules: ['C16', 'C38', 'W15'],
    anatomy: ['mark', 'sparks', 'label'],
    roles: ['success', 'text', 'surface'],
    radius: 'circle',
    motion: 'successBloom',
    states: ['default', 'confirmed'],
    a11y: ['C16', 'C38'],
    native: { web: 'CompletionMark', android: 'SimtCompletionMark', wear: 'WearConfirmation' },
  },
  {
    id: 'liveBadge',
    name: 'Live badge',
    parts: ['webPage', 'webApp', 'android'],
    rules: ['C16', 'C18', 'C04'],
    anatomy: ['liveMark', 'ripple', 'label', 'readingTime'],
    roles: ['live', 'text', 'muted', 'surface'],
    radius: 'control',
    motion: 'liveRipple',
    states: ['default', 'stale', 'offline'],
    a11y: ['C16', 'C18'],
    native: { web: 'LiveBadge', android: 'SimtLiveBadge', wear: null },
  },
  {
    id: 'readoutTicker',
    name: 'Readout ticker',
    parts: ['webApp', 'android', 'watch'],
    rules: ['C08', 'C18', 'W15'],
    anatomy: ['digitCells', 'unit', 'liveRegion'],
    roles: ['text', 'muted', 'precision', 'surface'],
    radius: null,
    motion: 'numberRoll',
    states: ['default', 'stale', 'offline'],
    a11y: ['C08', 'C18', 'C19'],
    native: { web: 'ReadoutTicker', android: 'SimtReadoutTicker', wear: 'WearReadout' },
  },
];

// Component craft's components (plan 0004): the controls and surfaces web-ui
// shipped ahead of the system, now with a contract, a motif and a craft each.
const CRAFTED = [
  {
    id: 'iconAction',
    name: 'Icon action',
    parts: ['webPage', 'webApp', 'android'],
    rules: ['C12', 'C19', 'C43'],
    anatomy: ['glyph', 'accessibleName', 'glow'],
    roles: ['raised', 'text', 'focus', 'boundary'],
    radius: 'circle',
    motion: 'contactPress',
    states: ['default', 'hover', 'pressed', 'focus', 'disabled', 'selected'],
    a11y: ['C19', 'C12'],
    native: { web: 'IconButton', android: 'SimtIconButton', wear: null },
  },
  {
    id: 'segmentedControl',
    name: 'Segmented control',
    parts: ['webPage', 'webApp', 'android'],
    rules: ['C12', 'C19', 'C43'],
    anatomy: ['track', 'thumb', 'options', 'labels'],
    roles: ['surface', 'raised', 'text', 'muted', 'focus', 'boundary'],
    radius: 'control',
    motion: 'thumbGlide',
    states: ['default', 'hover', 'pressed', 'focus', 'disabled', 'selected'],
    a11y: ['C19', 'C12'],
    native: { web: 'SegmentedControl', android: 'SimtSegmentedButton', wear: null },
  },
  {
    id: 'singleSelect',
    name: 'Select',
    parts: ['webPage', 'webApp', 'android'],
    rules: ['C13', 'C19', 'C20', 'C43'],
    anatomy: ['label', 'field', 'choiceStar', 'chevron', 'filter', 'list', 'optionStar', 'check'],
    roles: ['surface', 'raised', 'text', 'muted', 'danger', 'focus', 'boundary', 'line'],
    layers: ['modal'],
    radius: 'record',
    motion: 'targetAcquired',
    states: ['default', 'hover', 'pressed', 'focus', 'pending', 'disabled', 'error', 'selected'],
    a11y: ['C13', 'C19', 'C20'],
    native: { web: 'Select', android: null, wear: null },
  },
  {
    id: 'multiSelect',
    name: 'Multi-select',
    parts: ['webPage', 'webApp', 'android'],
    rules: ['C13', 'C19', 'C20', 'C43'],
    anatomy: ['label', 'field', 'chosenChips', 'sigil', 'filter', 'list', 'optionStar', 'check', 'count', 'clear'],
    roles: ['surface', 'raised', 'text', 'muted', 'action', 'danger', 'focus', 'boundary', 'line'],
    layers: ['modal'],
    radius: 'record',
    motion: 'targetAcquired',
    states: ['default', 'hover', 'pressed', 'focus', 'pending', 'disabled', 'error', 'selected'],
    a11y: ['C13', 'C19', 'C20'],
    native: { web: 'Select', android: 'AppMultiChoice', wear: null },
  },
  {
    id: 'switchControl',
    name: 'Switch',
    parts: ['webPage', 'webApp', 'android', 'watch'],
    rules: ['C13', 'C19', 'C43'],
    anatomy: ['track', 'light', 'thumb', 'shutter', 'label', 'stateText'],
    roles: ['highest', 'action', 'onAction', 'precision', 'text', 'focus', 'boundary'],
    radius: 'circle',
    motion: 'apertureOpen',
    states: ['default', 'hover', 'pressed', 'focus', 'disabled', 'selected'],
    a11y: ['C19', 'C13'],
    native: { web: 'Switch', android: 'SimtSwitch', wear: 'SwitchButton' },
  },
  {
    id: 'tabStrip',
    name: 'Tab strip',
    parts: ['webPage', 'webApp', 'android'],
    rules: ['C14', 'C19', 'C43'],
    anatomy: ['tabs', 'indicator', 'panel'],
    roles: ['surface', 'text', 'muted', 'action', 'focus', 'line'],
    radius: 'control',
    motion: 'thumbGlide',
    states: ['default', 'hover', 'pressed', 'focus', 'selected'],
    a11y: ['C19', 'C14'],
    native: { web: 'Tabs', android: 'SimtTabRow', wear: null },
  },
  {
    id: 'disclosure',
    name: 'Disclosure',
    parts: ['webPage', 'webApp', 'android'],
    rules: ['C14', 'C19', 'C43'],
    anatomy: ['summary', 'glyph', 'panel'],
    roles: ['surface', 'raised', 'text', 'muted', 'accentText', 'focus', 'line'],
    radius: 'record',
    motion: 'expandReveal',
    states: ['default', 'hover', 'pressed', 'focus', 'selected'],
    a11y: ['C19', 'C14'],
    native: { web: 'Disclosure', android: 'SimtExpandable', wear: null },
  },
  {
    id: 'featureCard',
    name: 'Feature card',
    parts: ['webPage', 'webApp'],
    rules: ['C44', 'C42', 'C27', 'C19'],
    anatomy: ['rim', 'lantern', 'eyebrow', 'title', 'body', 'link'],
    roles: ['raised', 'text', 'muted', 'accentText', 'focus', 'line'],
    radius: 'record',
    motion: 'lanternFollow',
    states: ['default', 'hover', 'pressed', 'focus'],
    a11y: ['C19', 'C44'],
    native: { web: 'FeatureCard', android: null, wear: null },
  },
  {
    id: 'signalMarquee',
    name: 'Signal marquee',
    parts: ['webPage'],
    rules: ['C40', 'C27', 'P15'],
    anatomy: ['viewport', 'rail', 'items', 'clone'],
    roles: ['surface', 'text', 'muted', 'line'],
    radius: null,
    motion: 'marqueeDrift',
    states: ['default'],
    a11y: ['C18', 'C40'],
    native: { web: 'SignalMarquee', android: null, wear: null },
  },
];

const withCraft = (component) => ({ ...component, craft: componentCraft[component.id] ?? null });
export const componentRegistry = [
  ...published.map((component) => ({
    ...component,
    rules: [...new Set(component.rules.map(currentRuleId))],
    ...(PRESSED_ACTIONS.has(component.id) ? { motion: 'contactPress' } : {}),
  })),
  ...LIVING,
  ...CRAFTED,
].map(withCraft);

// The states each living component opts out of, for the reasons the 2.4.0
// vocabulary defines; a component declares the rest.
export const componentApplicability = {
  ...publishedApplicability,
  glassPanel: {
    pressed: 'notInteractive',
    focus: 'notFocusable',
    pending: 'notAsync',
    disabled: 'alwaysAvailable',
    error: 'noFailureMode',
    confirmed: 'confirmedElsewhere',
    selected: 'notSelectable',
    stale: 'notFetched',
    offline: 'notNetworkBound',
  },
  commandDock: { pending: 'notAsync', error: 'noFailureMode', confirmed: 'confirmedElsewhere', stale: 'notFetched', offline: 'notNetworkBound' },
  reorderableRow: { disabled: 'alwaysAvailable', confirmed: 'confirmedElsewhere', offline: 'notNetworkBound' },
  liveCapsule: { pending: 'notAsync', disabled: 'alwaysAvailable', error: 'noFailureMode', confirmed: 'confirmedElsewhere', offline: 'notNetworkBound' },
  completionMark: {
    hover: 'notInteractive',
    pressed: 'notInteractive',
    focus: 'notFocusable',
    pending: 'notAsync',
    disabled: 'alwaysAvailable',
    error: 'noFailureMode',
    selected: 'notSelectable',
    stale: 'notFetched',
    offline: 'notNetworkBound',
  },
  liveBadge: {
    hover: 'notInteractive',
    pressed: 'notInteractive',
    focus: 'notFocusable',
    pending: 'notAsync',
    disabled: 'alwaysAvailable',
    error: 'noFailureMode',
    confirmed: 'confirmedElsewhere',
    selected: 'notSelectable',
  },
  readoutTicker: {
    hover: 'notInteractive',
    pressed: 'notInteractive',
    focus: 'notFocusable',
    pending: 'notAsync',
    disabled: 'alwaysAvailable',
    error: 'noFailureMode',
    confirmed: 'confirmedElsewhere',
    selected: 'notSelectable',
  },
  iconAction: { pending: 'notAsync', error: 'noFailureMode', confirmed: 'confirmedElsewhere', stale: 'notFetched', offline: 'notNetworkBound' },
  segmentedControl: { pending: 'notAsync', error: 'noFailureMode', confirmed: 'confirmedElsewhere', stale: 'notFetched', offline: 'notNetworkBound' },
  singleSelect: { confirmed: 'confirmedElsewhere', stale: 'notFetched', offline: 'notNetworkBound' },
  multiSelect: { confirmed: 'confirmedElsewhere', stale: 'notFetched', offline: 'notNetworkBound' },
  switchControl: { pending: 'notAsync', error: 'noFailureMode', confirmed: 'confirmedElsewhere', stale: 'notFetched', offline: 'notNetworkBound' },
  tabStrip: {
    pending: 'notAsync',
    disabled: 'alwaysAvailable',
    error: 'noFailureMode',
    confirmed: 'confirmedElsewhere',
    stale: 'notFetched',
    offline: 'notNetworkBound',
  },
  disclosure: {
    pending: 'notAsync',
    disabled: 'alwaysAvailable',
    error: 'noFailureMode',
    confirmed: 'confirmedElsewhere',
    stale: 'notFetched',
    offline: 'notNetworkBound',
  },
  featureCard: {
    pending: 'notAsync',
    disabled: 'alwaysAvailable',
    error: 'noFailureMode',
    confirmed: 'confirmedElsewhere',
    selected: 'notSelectable',
    stale: 'notFetched',
    offline: 'notNetworkBound',
  },
  // A marquee is ambient: nothing in it is a control, so the only state it is
  // ever in is its own, and hover and focus pause it rather than change it.
  signalMarquee: {
    hover: 'notInteractive',
    pressed: 'notInteractive',
    focus: 'notFocusable',
    pending: 'notAsync',
    disabled: 'alwaysAvailable',
    error: 'noFailureMode',
    confirmed: 'confirmedElsewhere',
    selected: 'notSelectable',
    stale: 'notFetched',
    offline: 'notNetworkBound',
  },
};

/** The components in one family, in registry order. */
export function componentsForFamily(family) {
  return componentRegistry.filter((component) => familyFor(component)?.id === family);
}

/** The timing a component may spend, derived from the motif it names (C31). */
export function motionRolesFor(component) {
  if (component.motion === null) return null;
  const motif = motionMotifs.find((candidate) => candidate.id === component.motion);
  if (motif === undefined) return null;
  return { motif: motif.id, duration: motif.duration, easing: motif.easing };
}
