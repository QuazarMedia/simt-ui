import { componentApplicability as publishedApplicability, componentRegistry as published, familyFor } from '../2.4.0/components.js';
import { motionMotifs } from './motion.js';
import { currentRuleId } from './specification.js';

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

export const componentRegistry = [
  ...published.map((component) => ({
    ...component,
    rules: [...new Set(component.rules.map(currentRuleId))],
    ...(PRESSED_ACTIONS.has(component.id) ? { motion: 'contactPress' } : {}),
  })),
  ...LIVING,
];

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
