// The aliveness budget, read from what a route ships (C10, C40).
//
// C40 gives every form factor a budget of blur regions and ambient motions, and
// a budget is only kept if something counts what a screen spends. This reads a
// route's built stylesheets the way a browser would at a given window: it walks
// every style rule with the @media and @supports conditions it sits under,
// keeps the ones that apply at that width and pointer and that select something
// on the page, and counts what is left running. It counts conservatively: a
// rule that switches a blur or a loop off cancels only the same selector, so a
// mode or a state that lowers the budget is never credited, only a window is.

import { latest, products } from '../src/site/product.js';
import { classesIn } from '../src/site/stylesheets.js';

// The site is held to the budget of the edition it publishes as latest.
const { formFactors, formFactorFor } = products.find((p) => p.version === latest).spec.living;

const splitTop = (value, separator) => {
  const parts = [];
  let depth = 0;
  let part = '';
  for (const ch of value) {
    if (ch === '(' || ch === '[') depth += 1;
    if (ch === ')' || ch === ']') depth -= 1;
    if (ch === separator && depth === 0) {
      parts.push(part);
      part = '';
    } else part += ch;
  }
  return [...parts, part].map((item) => item.trim()).filter(Boolean);
};

// At-rules that hold no style rule the page renders from: their blocks are skipped.
const INERT = /^@(?:-webkit-)?(?:keyframes|font-face|property|page|counter-style|view-transition|starting-style)\b/;

/** Every style rule of compiled CSS, in cascade order, with its conditions. */
export function cssRules(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  let layers = [];
  const rank = (layer) => (layer === null ? layers.length : layers.indexOf(layer));
  const walk = (from, to, context) => {
    let at = from;
    while (at < to) {
      const open = source.indexOf('{', at);
      const end = source.indexOf(';', at);
      if (open === -1 || open >= to) return;
      if (end !== -1 && end < open) {
        const statement = source.slice(at, end).trim();
        if (statement.startsWith('@layer')) layers = [...new Set([...layers, ...splitTop(statement.slice(6), ',')])];
        at = end + 1;
        continue;
      }
      let depth = 1;
      let close = open + 1;
      for (; close < to && depth > 0; close += 1) {
        if (source[close] === '{') depth += 1;
        else if (source[close] === '}') depth -= 1;
      }
      const prelude = source.slice(at, open).trim();
      const body = source.slice(open + 1, close - 1);
      if (prelude.startsWith('@media')) walk(open + 1, close - 1, { ...context, media: [...context.media, prelude.slice(6).trim()] });
      else if (prelude.startsWith('@supports')) walk(open + 1, close - 1, { ...context, supports: [...context.supports, prelude.slice(9).trim()] });
      else if (prelude.startsWith('@layer')) walk(open + 1, close - 1, { ...context, layer: prelude.slice(6).trim() });
      else if (INERT.test(prelude)) {
        // Nothing here selects an element.
      } else if (prelude.startsWith('@container') && !/animation|backdrop-filter/.test(body)) {
        // A container's size is not known here, and layout alone spends nothing.
      } else if (prelude.startsWith('@')) throw new Error(`The aliveness guard cannot read ${prelude}`);
      else {
        const declarations = splitTop(body, ';').map((line) => {
          const colon = line.indexOf(':');
          return [line.slice(0, colon).trim().toLowerCase(), line.slice(colon + 1).replace(/\s*!important\s*$/, '').trim()];
        });
        for (const selector of splitTop(prelude, ',')) rules.push({ selector: selector.replace(/\s+/g, ' '), declarations, ...context });
      }
      at = close;
    }
  };
  walk(0, source.length, { media: [], supports: [], layer: null });
  return rules.map((rule, order) => ({ ...rule, order })).sort((a, b) => rank(a.layer) - rank(b.layer) || a.order - b.order);
}

const length = (value) => {
  const match = /^([\d.]+)(px|r?em)$/.exec(value);
  if (!match) throw new Error(`The aliveness guard cannot read the length ${value}`);
  return Number(match[1]) * (match[2] === 'px' ? 1 : 16);
};
// The window a budget is checked at: its width and its primary pointer. Every
// preference is at its default, because a preference only lowers a budget.
const FEATURES = {
  'max-width': (value, w) => w.width <= length(value),
  'min-width': (value, w) => w.width >= length(value),
  pointer: (value, w) => w.pointer === value,
  'any-pointer': (value, w) => w.pointer === value,
  hover: (value, w) => (value === 'hover') === (w.pointer === 'fine'),
  'any-hover': (value, w) => (value === 'hover') === (w.pointer === 'fine'),
  'prefers-reduced-motion': (value) => value === 'no-preference',
  'prefers-reduced-transparency': (value) => value === 'no-preference',
  'prefers-reduced-data': (value) => value === 'no-preference',
  'prefers-contrast': (value) => value === 'no-preference',
  'forced-colors': (value) => value === 'none',
  // Both schemes apply: a theme changes colour, never what is alive.
  'prefers-color-scheme': () => true,
};
export function mediaMatches(list, window) {
  return splitTop(list, ',').some((query) => {
    const negated = /^not\s/i.test(query);
    const terms = query.replace(/^(?:not|only)\s+/i, '').split(/\s+and\s+/i);
    const matched = terms.every((term) => {
      if (/^(?:screen|all)$/i.test(term)) return true;
      if (/^print$/i.test(term)) return false;
      const [, feature, value] = /^\(\s*([a-z-]+)\s*:\s*([^)]+?)\s*\)$/i.exec(term) ?? [];
      if (!FEATURES[feature]) throw new Error(`The aliveness guard cannot read the media query ${query}`);
      return FEATURES[feature](value, window);
    });
    return negated ? !matched : matched;
  });
}
const applies = (rule, window) =>
  rule.media.every((list) => mediaMatches(list, window)) && rule.supports.every((condition) => !/^not\s/i.test(condition));

// A selector is on the page when every class it needs is. Functional pseudo-
// classes are dropped first: :not(.x) does not need .x, and dropping :is() only
// widens the match.
const present = (selector, classes) =>
  [...selector.replace(/:[a-z-]+\((?:[^()]|\([^()]*\))*\)/g, '').matchAll(/\.([\w-]+)/g)].every(([, name]) => classes.has(name));
// An element and its pseudo-elements are one region and one motion.
const elementOf = (selector) => selector.replace(/::?(?:before|after)$/, '');

const blurs = (value) => value !== 'none';
// A loop that runs for good is ambient once its period passes two seconds; a
// shorter one is a busy indicator, which runs only while work is pending (C31).
const periodSeconds = (value) => {
  const [, amount, unit] = /(?:^|\s)([\d.]+)(m?s)\b/.exec(value) ?? [];
  return amount === undefined ? 0 : Number(amount) / (unit === 'ms' ? 1000 : 1);
};
const loops = (value) => /\binfinite\b/.test(value) && periodSeconds(value) >= 2;

/** What a page spends at one window: the selectors of its blur regions and of its ambient motions. */
export function aliveAt(rules, classes, window) {
  const final = new Map();
  for (const rule of rules) {
    if (!applies(rule, window)) continue;
    for (const [property, value] of rule.declarations) {
      if (property === 'backdrop-filter' || property === 'animation') final.set(`${property} ${rule.selector}`, [property, rule.selector, value]);
    }
  }
  const spent = { blurRegions: new Set(), ambientMotions: new Set() };
  for (const [property, selector, value] of final.values()) {
    if (!present(selector, classes)) continue;
    if (property === 'backdrop-filter' && blurs(value)) spent.blurRegions.add(elementOf(selector));
    if (property === 'animation' && loops(value)) spent.ambientMotions.add(elementOf(selector));
  }
  return { blurRegions: [...spent.blurRegions].sort(), ambientMotions: [...spent.ambientMotions].sort() };
}

// Each class is checked at both of its edges, with every kind of pointer, so a
// media query one pixel off an edge is caught.
export const BUDGET_WINDOWS = formFactors.flatMap(({ width: [min, max] }) =>
  [min, max ?? min + 320].flatMap((width) => ['fine', 'coarse', 'none'].map((pointer) => ({ width, pointer }))),
);

/** Where a page spends past its form factor's budget, one line each. */
export function alivenessViolations(path, rules, html) {
  const classes = classesIn(html);
  const found = [];
  for (const window of BUDGET_WINDOWS) {
    const form = formFactorFor(window.width, { finePointer: window.pointer === 'fine' });
    const spent = aliveAt(rules, classes, window);
    for (const kind of ['blurRegions', 'ambientMotions'])
      if (spent[kind].length > form.budget[kind])
        found.push(`${path}: ${spent[kind].length} ${kind} at ${window.width}px with a ${window.pointer} pointer, where ${form.name} allows ${form.budget[kind]}: ${spent[kind].join(', ')}`);
  }
  return found;
}
