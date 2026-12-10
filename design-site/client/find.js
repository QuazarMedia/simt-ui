import { motion } from './shared.js';

// Finding a rule and landing on it, shared by the page filter and the command
// palette. Only a specification part or an opened palette needs them, so they
// stay out of the core that every page loads.

// Search matches the start of a word, the way people type: "ring" finds "ring"
// and "ring-fenced" but not "layering" or "bearings".
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const wordStart = (word, flags = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(word)}`, flags);

// Rule IDs are stable public contracts (C22). Readers type them loosely, so
// "c5", "C5" and "C05" all name the same rule.
export function normalizeRuleId(text) {
  const match = /^\s*([cpamw])0*(\d{1,2})\s*$/i.exec(text);
  return match ? `${match[1].toUpperCase()}${match[2].padStart(2, '0')}` : null;
}

// A deep-linked or searched-for rule is the reader's focal object, so it gets a
// brief aperture beacon (C03) — once, never looping, and not at all under the
// Static tier (C17).
export function beacon(element) {
  if (!element) return;
  element.classList.remove('is-beacon');
  if (motion.effective === 'static') return;
  void element.offsetWidth;
  element.classList.add('is-beacon');
  element.addEventListener('animationend', () => element.classList.remove('is-beacon'), { once: true });
}

// listReveal (C31): the items a filter or a search has just brought back arrive
// in order. The first eight are marked with their place in the stagger, and the
// stylesheet (motion.less) gives the marked ones their arc; anything later is
// present at once, because nothing below the fold needs to move. Marks left from
// an earlier arrival in the same list are cleared first, so only this one moves.
// A mark must land in the same task as the change that shows the item, before
// anything reads layout, or the browser has no starting style to travel from.
export const REVEAL_LIMIT = 8;
export function reveal(arrivals, scope) {
  for (const element of scope.querySelectorAll('[data-reveal]')) {
    element.removeAttribute('data-reveal');
    element.style.removeProperty('--reveal-index');
  }
  arrivals.slice(0, REVEAL_LIMIT).forEach((element, index) => {
    element.setAttribute('data-reveal', '');
    element.style.setProperty('--reveal-index', String(index));
  });
}
