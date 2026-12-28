// Turns authored drawings into the icons a product draws: every state as plain
// path data, with the openings and the room for the status dot already cut.
import { bounds, clearOf, ends, gapTo, openAt, round } from './path.js';
import { OPENING, STATUS } from './style.js';

const INITIALISMS = { nfc: 'NFC', qr: 'QR' };
// How far off the drawing an end of a closing may be.
const JOINED = 0.15;
const CLEARED = { cx: STATUS.cx, cy: STATUS.cy, r: STATUS.r + STATUS.clear };

const isText = (value) => typeof value === 'string' && value.length > 0;
const isTexts = (value) => Array.isArray(value) && value.every(isText);
const isPoint = (value) => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);

// What a drawing may say, and how each field is checked.
const FIELDS = {
  orbit: isText,
  openAt: isPoint,
  line: isText,
  closing: isText,
  lines: isTexts,
  dots: isTexts,
  fill: isTexts,
  mirror: (value) => value === true,
};

/** Whether a name belongs to a letter range such as `c` or `d-f`. */
export function inRange(name, range) {
  const [from, to = from] = range.split('-');
  return name[0] >= from && name[0] <= to;
}

const label = (name) => {
  const text = name
    .split('-')
    .map((word) => INITIALISMS[word] ?? word)
    .join(' ');
  return text[0].toUpperCase() + text.slice(1);
};

function checkAliases(names) {
  const owners = new Map();
  for (const [name, aliases] of Object.entries(names)) {
    for (const alias of aliases) {
      if (owners.has(alias)) throw new Error(`The alias "${alias}" is claimed by both "${owners.get(alias)}" and "${name}"`);
      owners.set(alias, name);
    }
  }
}

function checkDrawing(name, drawing, range, names) {
  if (!Object.hasOwn(names, name)) throw new Error(`"${name}" is drawn in ${range}.js and is not in names.json`);
  if (!inRange(name, range)) throw new Error(`"${name}" does not belong in ${range}.js`);
  for (const [field, value] of Object.entries(drawing)) {
    if (!Object.hasOwn(FIELDS, field)) throw new Error(`"${name}" has the unknown field "${field}"`);
    if (!FIELDS[field](value)) throw new Error(`"${name}" has a bad value in "${field}"`);
  }
  const { orbit, openAt: at, line, closing, lines } = drawing;
  if (!orbit && !line && !lines?.length) throw new Error(`"${name}" needs an orbit, a line or lines`);
  if (line && orbit) throw new Error(`"${name}" has both a line and an orbit`);
  if (closing && !line) throw new Error(`"${name}" has a closing without a line`);
  if (at && !orbit) throw new Error(`"${name}" has openAt without an orbit`);
}

function checkClosing({ line, closing, lines = [] }) {
  if (!closing) return;
  const drawn = [line, ...lines];
  for (const end of ends(closing)) {
    if (!drawn.some((d) => gapTo(d, end) <= JOINED)) throw new Error(`the closing ends off the drawing at ${end.map(round).join(' ')}`);
  }
}

// A filled dot cannot be cut, so one that reaches into the room goes entirely.
function reachesStatus(d) {
  const { minX, minY, maxX, maxY } = bounds(d);
  const x = Math.min(maxX, Math.max(minX, CLEARED.cx));
  const y = Math.min(maxY, Math.max(minY, CLEARED.cy));
  return Math.hypot(x - CLEARED.cx, y - CLEARED.cy) < CLEARED.r;
}

// The tint is left whole: the status dot is drawn over it.
const withStatus = ({ paths, fills, dots }) => ({
  paths: paths.map((d) => clearOf(d, CLEARED)).filter(Boolean),
  fills,
  dots: dots.filter((d) => !reachesStatus(d)),
});

function states({ orbit, openAt: at = [STATUS.cx, STATUS.cy], line, closing, lines = [], dots = [], fill }) {
  const open = orbit ? openAt(orbit, at, OPENING) : line;
  const closed = orbit ? [orbit] : [line, closing];
  const rest = { paths: [open, ...lines].filter(Boolean), fills: [], dots };
  const selected = { paths: [...closed, ...lines].filter(Boolean), fills: fill ?? (orbit ? [orbit] : []), dots };
  return { rest, selected, status: withStatus(rest), statusSelected: withStatus(selected) };
}

/**
 * `names` maps each name to its aliases; `files` maps a drawing file's letter
 * range to its drawings. Returns the drawn icons sorted by name, and the names
 * that have no drawing yet.
 */
export function resolve(names, files) {
  checkAliases(names);
  const icons = [];
  for (const [range, drawings] of Object.entries(files)) {
    for (const [name, drawing] of Object.entries(drawings)) {
      checkDrawing(name, drawing, range, names);
      try {
        checkClosing(drawing);
        icons.push({ name, label: label(name), aliases: names[name], mirror: drawing.mirror ?? false, ...states(drawing) });
      } catch (error) {
        throw new Error(`"${name}": ${error.message}`, { cause: error });
      }
    }
  }
  icons.sort((a, b) => (a.name < b.name ? -1 : 1));
  const drawn = new Set(icons.map((entry) => entry.name));
  return { icons, undrawn: Object.keys(names).filter((name) => !drawn.has(name)) };
}
