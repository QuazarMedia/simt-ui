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
