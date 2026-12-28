// The set itself: the names and every drawing file, resolved once.
import names from '../names.json' with { type: 'json' };
import ab from './drawings/a-b.js';
import c from './drawings/c.js';
import df from './drawings/d-f.js';
import gk from './drawings/g-k.js';
import lm from './drawings/l-m.js';
import np from './drawings/n-p.js';
import qs from './drawings/q-s.js';
import tz from './drawings/t-z.js';
import { resolve } from './resolve.js';

export const { icons, undrawn } = resolve(names, { 'a-b': ab, c, 'd-f': df, 'g-k': gk, 'l-m': lm, 'n-p': np, 'q-s': qs, 't-z': tz });

const byName = new Map(icons.map((entry) => [entry.name, entry]));

export function icon(name) {
  const entry = byName.get(name);
  if (!entry) throw new Error(`There is no icon named "${name}"`);
  return entry;
}
