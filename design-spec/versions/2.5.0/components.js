import { componentRegistry as published, familyFor } from '../2.4.0/components.js';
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

export const componentRegistry = published.map((component) => ({
  ...component,
  rules: [...new Set(component.rules.map(currentRuleId))],
  ...(PRESSED_ACTIONS.has(component.id) ? { motion: 'contactPress' } : {}),
}));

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
