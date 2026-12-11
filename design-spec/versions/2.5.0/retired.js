import { pages } from '../2.4.0/specification.js';

// The rules SIMT Design 2.5.0 retires, in a module of their own because two
// modules read them: specification.js publishes the tombstones, and
// components.js names each retired rule's successor in the registry. Kept in
// specification.js, the record made the two import each other, so the
// specification could not read the registry it generates its tables from.
const before = new Map(pages.flatMap((page) => page.sections.flatMap((section) => section.rules.map((rule) => [rule.id, rule]))));

// Rules this release retires (R01). A retired rule leaves the rule set, keeps its
// address as a tombstone after the rule that now holds its requirement, and its
// ID is never issued again (C22). The record is cumulative: a later release
// carries these entries forward, so a tombstone outlives the release that made it.
// Each successor is in the same part, so the tombstone and its successor share
// a page.
export const retired = {
  C28: {
    title: before.get('C28').title,
    into: 'C31',
    retiredIn: '2.5.0',
    reason:
      'It specified one motif, apertureMorph, as a rule. motion.json publishes that motif with its properties, duration and tiers, and C31 now carries its two general clauses for every motif.',
  },
  P12: {
    title: before.get('P12').title,
    into: 'P05',
    retiredIn: '2.5.0',
    reason: 'It restated P05 for live specimens. P05 now covers the atlas and every live figure on a public page.',
  },
  M16: {
    title: before.get('M16').title,
    into: 'M13',
    retiredIn: '2.5.0',
    reason:
      'It was the third statement on mobile of caching static drawing and allocating nothing per frame. M13 now holds it once, with the shader fallback.',
  },
};


/** The rule that now holds a retired rule's requirement, or the rule itself. */
export const currentRuleId = (id) => retired[id]?.into ?? id;
