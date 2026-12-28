import { SLASH, arc, barbs, box, circle, ripple, starlight } from '../geometry.js';
import { round } from '../path.js';

// A seal of ten waves. Its line starts as a check, climbs to the top wave and
// runs round against the clock; the closing is the part it has not reached.
const BADGE = (() => {
  const [outer, inner, waves] = [10.5, 8.4, 10];
  const turnAt = (i) => {
    const angle = (i * Math.PI) / waves - Math.PI / 2;
    const r = i % 2 ? inner : outer;
    return [12 + r * Math.cos(angle), 12 + r * Math.sin(angle)];
  };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const at = (point) => point.map(round).join(' ');
  const before = (i) => mid(turnAt(i - 1), turnAt(i));
  // The top wave is split at x = 12, where the check joins it.
  const top = mid(mid(before(0), turnAt(0)), mid(turnAt(0), before(1)));
  const waveRun = Array.from({ length: waves * 2 - 2 }, (_, i) => `Q${at(turnAt(-1 - i))} ${at(before(-1 - i))}`).join('');
  return {
    line: `M7.9 12.4l2.2 2.35a1 1 0 0 0 1.5-.05C13.6 12.2 16.6 9 15.2 6.1 14.5 4.7 13.4 ${round(top[1])} ${at(top)}Q${at(mid(before(0), turnAt(0)))} ${at(before(0))}${waveRun}`,
    closing: `M${at(before(2))}Q${at(turnAt(1))} ${at(before(1))}Q${at(mid(turnAt(0), before(1)))} ${at(top)}`,
    fill: [ripple(12, 12, outer, inner, waves)],
  };
})();

// The rune about `x`. A sign has one form: its arms are straight and only the
// corners are soft.
const rune = (x) => {
  const at = (dx, y) => `${round(x + dx)} ${y}`;
  const upper = `M${at(0, 2.5)}L${at(5.1, 6.95)}Q${at(6, 7.75)} ${at(5.1, 8.55)}L${at(0, 12)}`;
  const lower = `M${at(0, 21.5)}L${at(5.1, 17.05)}Q${at(6, 16.25)} ${at(5.1, 15.45)}L${at(0, 12)}`;
  return {
    lines: [`M${at(0, 2.5)}V21.5`, upper, lower, `M${at(-5.5, 7.75)}L${at(0, 12)}L${at(-5.5, 16.25)}`],
    fill: [`${upper}Z`, `${lower}Z`],
  };
};

const HULL = 'M2.75 13.5c3 .6 6 .9 9.25.9s6.25-.3 9.25-.9c-1 3.5-3.75 5.25-6.75 5.25h-5c-3 0-5.75-1.75-6.75-5.25Z';
const SAIL = 'M10.75 2.25c1 4.25 4 7.75 8.5 9.75-3.25-.45-6.5-.4-9.75.25 1.2-3 1.55-6.5 1.25-10Z';
const LID = box(2.75, 4, 18.5, 3.5, 1.25);

const WHEELS = [circle(5.75, 16, 3.75), circle(18.25, 16, 3.75)];

export default {
  // The legs are one starlight arch that hangs from the middle of the arms.
  accessibility: {
    lines: [circle(12, 4.75, 2.25), 'M3.75 9C6 11 8.75 11.75 12 11.75S18 11 20.25 9', 'M6.5 21.25C10 19 11.7 16 12 11.75c.3 4.25 2 7.25 5.5 9.5'],
    fill: [circle(12, 4.75, 2.25)],
  },
  activity: {
    lines: ['M2.25 14.25H5.5C8 14.25 9.4 10 10 3.75c.6 6.25 1.75 10.5 4 10.5.6 2.6 1.25 4.4 2 6 .5-3.25 1.6-6 3.25-6h2.5'],
  },
  airplane: {
    orbit: 'M12 2.25c.45 1.85 1.5 3.1 1.5 5v2C14.75 12 17.75 13.75 21.5 14.5v1.75c-3-1-5.5-1.5-8-1.5v3c.75 1.25 1.75 2 3 2.5v1.25c-1.5-.5-3-.75-4.5-.75s-3 .25-4.5.75v-1.25c1.25-.5 2.25-1.25 3-2.5v-3c-2.5 0-5 .5-8 1.5V14.5c3.75-.75 6.75-2.5 8-5.25v-2c0-1.9 1.05-3.15 1.5-5Z',
    openAt: [13.5, 16.25],
  },
  alert: {
    orbit: circle(12, 12, 9),
    openAt: [5.64, 5.64],
    lines: ['M12 6.5c1.1 0 1.75.75 1.6 1.8-.4 2.2-1.1 3.45-1.6 5.45-.5-2-1.2-3.25-1.6-5.45-.15-1.05.5-1.8 1.6-1.8Z'],
    dots: [circle(12, 16.5, 1)],
  },
  antenna: {
    lines: [
      'M6.75 21.25C9.75 18 11.5 14.25 12 9.5c.5 4.75 2.25 8.5 5.25 11.75',
      'M9.75 17.25h4.5',
      arc(12, 6, 3.75, 140, 220),
      arc(12, 6, 3.75, -40, 40),
    ],
    dots: [circle(12, 6, 1)],
  },
  // The line comes up the right side and turns in under the lid as the slot.
  archive: {
    line: 'M4 7.5V18a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 18v-3c0-2.25-1.75-3.5-4-3.5H8',
    closing: 'M20 15V7.5',
    lines: [LID],
    fill: [LID, 'M4 7.5V18a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 18V7.5Z'],
  },
  // Each edge is cut where it reaches the rings that hold the corners.
  area: {
    lines: [
      circle(5, 5.5, 1.9),
      circle(19, 7.5, 1.9),
      circle(17, 19, 1.9),
      circle(5, 17, 1.9),
      'M6.76 6.25Q11.88 8.24 17.11 7.75',
      'M18.12 9.18Q16.35 13.03 16.72 17.12',
      'M15.3 18.14Q11.22 16.33 6.89 16.72',
      'M5.61 15.19Q6.65 11.37 5.58 7.31',
    ],
    fill: ['M5 5.5Q11.9 8.75 19 7.5Q15.75 13 17 19Q11.25 15.75 5 17Q7.25 11.5 5 5.5Z'],
  },
  'arrow-down': { lines: ['M12 3.75V20', barbs(12, 20.25, 90)] },
  'arrow-left': { lines: ['M20.25 12H4', barbs(3.75, 12, 180)], mirror: true },
  'arrow-right': { lines: ['M3.75 12H20', barbs(20.25, 12, 0)], mirror: true },
  'arrow-up': { lines: ['M12 20.25V4', barbs(12, 3.75, -90)] },
  'arrow-up-right': { lines: ['M5.75 18.25Q11.25 12 17.8 6.2', barbs(18, 6, -43)], mirror: true },
  // One wire that winds inward, each turn inside the last, and stops at the centre.
  attach: {
    lines: ['M17.75 9.5v6c0 3.5-2.4 5.75-5.6 5.75S6.25 18.9 6.25 15.5V7.25c0-2.9 1.9-4.75 4.5-4.75s4.5 1.85 4.5 4.75v8c0 1.9-1.25 3-2.75 3s-2.75-1.1-2.75-3V9.5c0-1.4.95-2 1.75-2s1.25.6 1.25 2v4'],
  },
  // The ring ends in an arrowhead that turns on into its own gap.
  automatic: {
    line: arc(11.25, 12.5, 7.75, 65, 355),
    closing: arc(11.25, 12.5, 7.75, -5, 65),
    lines: [barbs(18.97, 11.82, 75, 3.5), starlight(11.25, 12.5, 3.75, 0.94, 4)],
    fill: [circle(11.25, 12.5, 7.75)],
  },
  baby: {
    line: 'M17.4 6.3c1 1.2 1.65 2.6 1.85 4.2 1.25.75 2 2 1.75 3.5-.5 4-4.25 6.5-9 6.5s-8.5-2.5-9-6.5c-.25-1.5.5-2.75 1.75-3.5C5.25 6.75 7.75 4 12 4c2.4 0 3.6 1.4 3.1 3s-2.6 1.9-3.6.4',
    closing: 'M12 4c2.25 0 4.1.8 5.4 2.3',
    lines: ['M9.5 16q2.5 2 5 0'],
    dots: [circle(8.5, 12.75, 1), circle(15.5, 12.75, 1)],
    fill: ['M12 4c4.25 0 6.75 2.75 7.25 6.5 1.25.75 2 2 1.75 3.5-.5 4-4.25 6.5-9 6.5s-8.5-2.5-9-6.5c-.25-1.5.5-2.75 1.75-3.5C5.25 6.75 7.75 4 12 4Z'],
  },
  'badge-check': BADGE,
  // A sign has one form; only the ring's soft turn into the diagonal is ours.
  ban: {
    line: 'M8.92 3.54A9 9 0 1 1 3 12c0-3.25 2.75-4.25 5-2.5l10.36 8.86',
    closing: arc(12, 12, 9, 180, 250),
    fill: [circle(12, 12, 9)],
  },
  // The pillow's roll runs on as the wave of the blanket, down to the foot.
  bed: {
    lines: [
      'M7.25 11.75c-1.1.3-2-.4-1.75-1.4.3-1.1 1.4-1.85 2.75-1.75 2 .15 2.75 3.15 5.25 3.15 2 0 2.75-1.25 4.75-1 2 .3 2.75 2 2.75 4.75v4',
      'M3 5.5v14M3 15.5h18',
    ],
    fill: ['M3 11.75h4.25L8.25 8.6c2 .15 2.75 3.15 5.25 3.15 2 0 2.75-1.25 4.75-1 2 .3 2.75 2 2.75 4.75H3Z'],
  },
  bell: {
    line: 'M8.25 17.25H4.9A1.1 1.1 0 0 1 4 15.5c1.2-1.7 1.75-3.1 1.75-6a6.25 6.25 0 0 1 12.5 0c0 2.9.55 4.3 1.75 6a1.1 1.1 0 0 1-.9 1.75h-3.35a1.25 1.25 0 0 0-1.25 1.25 2.5 2.5 0 0 1-4.6 1.35',
    closing: 'M8.25 17.25h7.5',
    fill: ['M4.9 17.25A1.1 1.1 0 0 1 4 15.5c1.2-1.7 1.75-3.1 1.75-6a6.25 6.25 0 0 1 12.5 0c0 2.9.55 4.3 1.75 6a1.1 1.1 0 0 1-.9 1.75Z'],
  },
  'bell-off': {
    lines: [
      SLASH,
      'M7.75 4.92A6.25 6.25 0 0 1 18.25 9.5c0 2.9.55 4.3 1.75 6',
      'M14.4 17.25H4.9A1.1 1.1 0 0 1 4 15.5c1.2-1.7 1.75-3.1 1.75-6 0-.3.02-.58.06-.86',
      'M14.25 19.75a2.5 2.5 0 0 1-4.35.1',
    ],
  },
  // The sample bell at 0.85, to leave room for the sound.
  'bell-ring': {
    line: 'M8.81 16.8H5.97a.94.94 0 0 1-.77-1.5c1.02-1.45 1.49-2.64 1.49-5.1a5.31 5.31 0 0 1 10.62 0c0 2.46.47 3.65 1.49 5.1a.94.94 0 0 1-.76 1.5h-2.85a1.06 1.06 0 0 0-1.06 1.06 2.13 2.13 0 0 1-3.91 1.14',
    closing: 'M8.81 16.8h6.38',
    lines: [arc(12, 10.2, 8.5, 190, 232), arc(12, 10.2, 8.5, -52, -10)],
    fill: ['M5.97 16.8a.94.94 0 0 1-.77-1.5c1.02-1.45 1.49-2.64 1.49-5.1a5.31 5.31 0 0 1 10.62 0c0 2.46.47 3.65 1.49 5.1a.94.94 0 0 1-.76 1.5Z'],
  },
  // One frame line runs from hub to hub and ends in the handlebar.
  bicycle: {
    lines: [
      ...WHEELS,
      'M5.75 16 9 9c1 3.5 1.75 5.25 3 5.25S14.5 11.5 15.5 8.5L18.25 16',
      'M15.5 8.5C15.2 6.75 14 6 12.5 6.5',
      'M7 9q2-.75 4 0',
    ],
    fill: WHEELS,
  },
  bluetooth: rune(12),
  'bluetooth-off': {
    lines: [SLASH, 'M12 9V2.5l5.1 4.45q.9.8 0 1.6l-3.4 2.3', 'M12 15v6.5l3.3-2.9', 'M6.5 16.25l4.25-3.3'],
  },
  'bluetooth-search': {
    lines: [...rune(8.25).lines, arc(12, 12, 4.25, -32, 32), arc(12, 12, 8.5, -32, 32)],
    fill: rune(8.25).fill,
  },
  // The frame's line turns in as the first card; two more hang beside it.
  board: {
    line: 'M13.5 3.75h5a3 3 0 0 1 3 3v10.5a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3V6.75a3 3 0 0 1 3-3c2.4 0 5 1.25 5 3.75v8a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3',
    closing: 'M5.5 3.75h8',
    lines: [box(13.5, 7.5, 4.5, 3.5, 1), box(13.5, 13.5, 4.5, 3, 1)],
    fill: [box(2.5, 3.75, 19, 16.5, 3)],
  },
  boat: {
    orbit: HULL,
    openAt: [16.5, 14.2],
    lines: [SAIL, 'M4 21.5q2-1.5 4 0t4 0 4 0 4 0'],
    fill: [HULL, SAIL],
  },
  bolt: {
    orbit: 'M15.5 2.25c-1.5 3.25-2.25 5.75-2 7.75 1.75.4 3.75.4 5.75 0C15 13.75 11.25 17.5 8.5 21.75c1.5-3.25 2.25-5.75 2-7.75-1.75-.4-3.75-.4-5.75 0C9 10.25 12.75 6.5 15.5 2.25Z',
    openAt: [11, 7.2],
  },
  // The right page's line turns in at its corner: a page lifting.
  book: {
    line: 'M12 8C10.25 5 6.5 3.75 2.75 5v13.25c3.75-1 7.25-.25 9.25 2 2-2.25 5.5-3 9.25-2V8.25C21.25 6 20 4.5 18 4.5c-1.75 0-3 1.1-3 2.6 0 1.3 1 2.15 2.15 2.15.9 0 1.6-.5 1.85-1.25',
    closing: 'M12 8c1.25-2 3.5-3.25 6-3.5',
    lines: ['M12 8v12.25'],
    fill: ['M12 8C10.25 5 6.5 3.75 2.75 5v13.25c3.75-1 7.25-.25 9.25 2 2-2.25 5.5-3 9.25-2V8.25C21.25 6 20 4.5 18 4.5c-2.5.25-4.75 1.5-6 3.5Z'],
  },
  bookmark: {
    orbit: 'M8.75 3h6.5a3 3 0 0 1 3 3v13.9a.9.9 0 0 1-1.4.75C14.4 19 13.4 17.5 12 17.5s-2.4 1.5-4.85 3.15a.9.9 0 0 1-1.4-.75V6a3 3 0 0 1 3-3Z',
    openAt: [18.25, 9],
  },
  // The case's line turns in across the middle and stops at the clasp.
  briefcase: {
    line: 'M3 11v-.5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3V17a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1.25c0-2 1.75-2.5 4-2.25l3.25.5',
    closing: 'M3 11v4.75',
    lines: ['M8 7.5c1-.75.75-3.75 4-3.75s3 3 4 3.75'],
    dots: [circle(13.5, 14.25, 1)],
    fill: [box(3, 7.5, 18, 12.5, 3)],
  },
  // Up the tower, down the lower wing, and in at the foot as an arched door.
  building: {
    line: 'M4.5 21V5.5A2.5 2.5 0 0 1 7 3h6a2.5 2.5 0 0 1 2.5 2.5V10H18a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-5v-3.5a2.5 2.5 0 0 0-5 0V21',
    closing: 'M4.5 21H8',
    dots: [circle(8.25, 8, 1), circle(11.75, 8, 1), circle(8.25, 11.75, 1)],
    fill: ['M4.5 21V5.5A2.5 2.5 0 0 1 7 3h6a2.5 2.5 0 0 1 2.5 2.5V10H18a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2Z'],
  },
  // The body's line turns in as the lower edge of the windscreen.
  bus: {
    line: 'M19 7.75V6a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3v9.5a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V14c0-1.75-1.25-2.5-3.25-2.5H8.5',
    closing: 'M19 7.75V14',
    lines: ['M7.75 18.5v2.75M16.25 18.5v2.75'],
    dots: [circle(8.5, 15, 1), circle(15.5, 15, 1)],
    fill: [box(5, 3, 14, 15.5, 3)],
  },
};
