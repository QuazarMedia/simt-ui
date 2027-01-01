import { SLASH, arc, barbs, box, circle, tick, turn } from '../geometry.js';

// The corners of a soft selection, long and round.
const SOFT_CORNERS = [0, 90, 180, 270].map((angle) => turn('M3.5 9.25C3.5 5 5 3.5 9.25 3.5', angle));

const PAGE = {
  line: 'M19 10.25V18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h7.25A2.4 2.4 0 1 1 12.9 5.4',
  closing: 'M15.25 3H16a3 3 0 0 1 3 3v4.25',
  fill: [box(5, 3, 14, 18, 3)],
};

// Pointing right, its two long sides curving inward.
const forward = (x) => `M${x} 6.25Q${x + 3} 10.5 ${x + 8.25} 12Q${x + 3} 13.5 ${x} 17.75Z`;
const FAST_FORWARD = [2.75, 13].map(forward);

const DRUM = 'M19.5 5.25v13.5a7.5 2.75 0 0 1-15 0V5.25a7.5 2.75 0 0 1 15 0Z';

// A short plate and a tall one on each side.
const PLATES = [box(2.25, 8.25, 2.5, 7.5, 1.2), box(6.75, 6, 2.75, 12, 1.2), box(14.5, 6, 2.75, 12, 1.2), box(19.25, 8.25, 2.5, 7.5, 1.2)];

// Drawn upright and then turned, so that it writes toward the lower left.
const tipped = (d) => turn(d, 45);

const FUNNEL = 'M10.25 18v-5C9.5 9.25 6.25 7.75 3.5 4h17c-2.75 3.75-6 5.25-6.75 9v3';

// Drawn upright and then turned, so that it shines toward the upper right.
const TORCH = 'M9.5 20v-7.75C9.5 10 8.5 9 7 7.75V7h10v.75C15.5 9 14.5 10 14.5 12.25V20a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1Z';
const aimed = (d) => turn(d, 45);

// The chequered flag: its wave, one step per column, out and back, and the cells that are solid.
const WAVE = ['c1.83-.87 3.67-1.52 5.5-1.08', 'c1.83.44 3.67 1.72 5.5 2.16', 'c1.83.44 3.67-.21 5.5-1.08'];
const WAVE_BACK = ['c-1.83-.44-3.67.21-5.5 1.08', 'c-1.83-.44-3.67-1.72-5.5-2.16', 'c-1.83.87-3.67 1.52-5.5 1.08'];
const ROWS = [4.75, 10, 15.25];
const cell = (column, x, y) => `M${x} ${y}${WAVE[column]}v5.25${WAVE_BACK[column]}Z`;

// Pluto's bright plain: a tail and two unequal lobes that run into the ball's edge at both ends.
const PLUTO_PLAIN = 'M12.86 21.25C12.75 18 8.75 17.25 8.75 14.25C8.75 11.25 12.5 10.5 14 13.25C14.5 10 18.25 8.5 21.23 12.42';

const FOG_CLOUD =
  'M3 11.5c0-1.9 1.2-3.4 3-3.8C6.6 5 8.9 3.25 11.75 3.25c3 0 5.4 2.1 5.9 5 2.1 0 3.6 1.5 3.6 3.4s-1.7 3.1-3.75 2.9c-3.5-.4-5.5-2.1-9-2.1-2.2 0-4 .7-5.75 1.8';

export default {
  database: {
    line: 'M19.5 5.25a7.5 2.75 0 0 0-15 0 7.5 2.75 0 0 0 15 0V12a7.5 2.75 0 0 1-15 0v6.75a7.5 2.75 0 0 0 15 0',
    closing: 'M4.5 5.25V12M19.5 12v6.75',
    fill: [DRUM],
  },
  deselect: {
    lines: [...SOFT_CORNERS, 'M9.25 9.25l5.5 5.5M14.75 9.25l-5.5 5.5'],
    fill: ['M3.5 9.25C3.5 5 5 3.5 9.25 3.5h5.5C19 3.5 20.5 5 20.5 9.25v5.5c0 4.25-1.5 5.75-5.75 5.75h-5.5C5 20.5 3.5 19 3.5 14.75Z'],
  },
  door: {
    line: 'M18.5 21V9.5a6.5 6.5 0 0 0-13 0V21l8-2.75V9.5c0-1.75-2.25-2.75-5.25-2.25',
    closing: 'M8.25 7.25c-1.25.25-2.25 1-2.75 2.25',
    dots: [circle(11, 14, 0.9)],
    fill: ['M5.5 21V9.5a6.5 6.5 0 0 1 13 0V21Z'],
  },
  download: { lines: ['M12 3v12.5', barbs(12, 15.75, 90, 5), 'M3.5 15.5c1 3.2 4.5 5 8.5 5s7.5-1.8 8.5-5'] },
  drafting: {
    orbit: circle(12, 5.75, 2.25),
    lines: ['M12 3.5V2', 'M11 7.75c-.5 5-2.25 9.25-6 13.5M13 7.75c.5 5 2.25 9.25 6 13.5', 'M8.75 14.75c1.75 1.75 4.75 1.75 6.5 0'],
  },
  draw: {
    lines: [
      tipped('M12 19C11.25 16.5 10 14.75 8.75 13l1.5-8.5h3.5l1.5 8.5C14 14.75 12.75 16.5 12 19Z'),
      'M7.05 16.95c-2.3 2.55-1.3 4.3 1.2 4.05 2.75-.25 4-3.5 6.5-3.5 2 0 1.25 3.5 3.25 3.5 1.25 0 2.25-.75 3.25-1.75',
    ],
    dots: [tipped(circle(12, 11.5, 0.9))],
  },
  // The line comes round the bottom and turns inward as a glint along the lower right wall.
  drop: {
    line: 'M14.96 8.25C13.71 6.64 12.45 4.97 12 2.5C11 8 6 9.5 6 15.25A6 6 0 0 0 18 15.25a1.375 1.375 0 0 0-2.75 0A3.25 3.25 0 0 1 12.84 18.39',
    closing: 'M14.96 8.25C16.49 10.21 18 12.09 18 15.25',
    fill: ['M12 2.5C13 8 18 9.5 18 15.25A6 6 0 0 1 6 15.25C6 9.5 11 8 12 2.5Z'],
  },
  dumbbell: { lines: ['M9.5 12h5', ...PLATES], fill: PLATES },
  // No ring, which sets it apart from `planet`; the dot is its moon.
  'dwarf-planet': {
    orbit: circle(13, 13, 8.25),
    lines: [PLUTO_PLAIN],
    dots: [circle(3.75, 4.25, 1)],
  },
  edit: {
    line: tipped('M15 9V5.5a3 3 0 0 0-6 0V14q2.5 2.25 3 7 .5-4.75 3-7v-2'),
    closing: tipped('M15 9v3'),
    lines: [tipped('M9 14h6'), 'M8 20.5c2 1.25 4 1.25 6 0s4-1.5 6 0'],
    fill: [tipped('M9 5.5a3 3 0 0 1 6 0V14q-2.5 2.25-3 7-.5-4.75-3-7Z')],
  },
  enter: { lines: ['M19.5 4.5c0 6.75-5 10.75-15 10.75', barbs(4, 15.25, 180, 5)], mirror: true },
  eraser: {
    line: 'M21 20H10.2q-1.2 0-2-.8l-4.3-4.3q-.9-.9 0-1.8l8.4-8.4q.9-.9 1.8 0l4.3 4.3q.9.9 0 1.8L13 16.2',
    closing: 'M13 16.2 10.2 19q-.8.8-2 .2',
    lines: ['M6.9 10.1l5.95 5.95'],
    fill: ['M10.2 20q-1.2 0-2-.8l-4.3-4.3q-.9-.9 0-1.8l8.4-8.4q.9-.9 1.8 0l4.3 4.3q.9.9 0 1.8L10.2 19Z'],
  },
  external: {
    line: 'M11 5H7.5a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3v-3.5',
    lines: ['M11 13c1.5-3.5 6-6 9.5-9.5', barbs(20.5, 3.5, -45, 4.5)],
    fill: [box(4.5, 5, 15, 15, 3)],
    mirror: true,
  },
  eye: {
    line: 'M20.9 11.2C18.7 7.5 15.6 5.5 12 5.5c-3.9 0-7.1 2.3-9.3 6.5 2.2 4.2 5.4 6.5 9.3 6.5 4 0 6.25-3.1 5.2-5.9-.75-2.1-2.75-3.2-5.2-3.2a2.8 2.8 0 1 0 2.65 3.7',
    closing: 'M20.9 11.2l.4.8c-1.5 2.87-3.45 4.85-5.81 5.5',
    fill: ['M21.3 12c-2.2-4.2-5.4-6.5-9.3-6.5S4.9 7.8 2.7 12c2.2 4.2 5.4 6.5 9.3 6.5s7.1-2.3 9.3-6.5Z'],
  },
  'eye-off': {
    lines: [
      'M20.9 11.2C18.7 7.5 15.6 5.5 12 5.5c-1.09 0-2.13.18-3.1.53M5.41 8.26C4.39 9.26 3.48 10.51 2.7 12c2.2 4.2 5.4 6.5 9.3 6.5 1.15 0 2.16-.26 2.98-.69',
      'M17.41 14.58c.1-.65.04-1.32-.21-1.98-.73-2.03-2.62-3.13-4.96-3.2M9.2 12.04c-.07 1.36.85 2.59 2.19 2.89.26.06.52.08.77.07',
      SLASH,
    ],
  },
  factory: {
    line: 'M9 20.5H5a1.5 1.5 0 0 1-1.5-1.5V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V13c2.75-.75 5-2.25 6.25-4.5V13c2.75-.75 5-2.25 6.25-4.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-3a3 3 0 0 0-6 0v3',
    closing: 'M9 20.5h6',
    fill: [
      'M5 20.5a1.5 1.5 0 0 1-1.5-1.5V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V13c2.75-.75 5-2.25 6.25-4.5V13c2.75-.75 5-2.25 6.25-4.5V19a1.5 1.5 0 0 1-1.5 1.5Z',
    ],
  },
  'fast-forward': { lines: FAST_FORWARD, fill: FAST_FORWARD },
  file: { ...PAGE, lines: ['M8.75 12.75h6.5M8.75 16.5h3.5'] },
  'file-check': { ...PAGE, lines: [tick(11.75, 14.25, 7.5)] },
  // The arrow falls out through the foot of the page.
  'file-down': {
    line: 'M6.5 18.6A3 3 0 0 1 5 16V6a3 3 0 0 1 3-3h7.25A2.4 2.4 0 1 1 12.9 5.4',
    closing: 'M15.25 3H16a3 3 0 0 1 3 3v4.25',
    lines: ['M19 10.25V16a3 3 0 0 1-1.5 2.6', 'M12 11v10', barbs(12, 21.5, 90, 4)],
    fill: [box(5, 3, 14, 16, 3)],
  },
  filter: { line: FUNNEL, closing: 'M10.25 18l3.5-2', dots: [circle(13.75, 20.5, 1)], fill: [`${FUNNEL}L10.25 18Z`] },
  'filter-off': { lines: ['M6.86 4H20.5c-2.33 3.18-5.02 4.74-6.24 7.43', 'M10.25 13.09V18', SLASH] },
  finish: {
    lines: ['M4.5 3v18', ...ROWS.map((y) => `M4.5 ${y}${WAVE.join('')}`), 'M10 3.67v10.5M15.5 5.83v10.5M21 4.75v10.5'],
    fill: [cell(0, 4.5, 4.75), cell(2, 15.5, 5.83), cell(1, 10, 8.92)],
  },
  // A pennant that runs out to a point.
  flag: {
    line: 'M5 21V4c4 2.75 9.25 4 15.75 4.75-5.25 1-6 5-10.75 5-2 0-2.25-2.75-.25-2.75',
    closing: 'M10 13.75c-2 0-3.5.25-5 1.25',
    fill: ['M5 4c4 2.75 9.25 4 15.75 4.75-5.25 1-6 5-10.75 5-2 0-3.5.25-5 1.25Z'],
  },
  flashlight: {
    orbit: aimed(TORCH),
    openAt: [6, 15],
    lines: [aimed('M7 7.75h10'), aimed('M12 13.5v2.5'), aimed('M12 1.75V4M7.25 2.5 8.5 4.5M16.75 2.5 15.5 4.5')],
  },
  'flashlight-off': {
    lines: [
      'M4.58 15.89l4.23-4.23m2.5-3.18c.31-.92.27-1.88.16-3.02L12 4.93 19.07 12l-.53.54c-1.14-.12-2.1-.16-3.02.15m-3.18 2.5-4.23 4.23a1 1 0 0 1-1.41 0L4.58 17.3a1 1 0 0 1 0-1.41',
      'M11.47 5.46l7.07 7.07M10.58 13.42l-1.41 1.41',
      SLASH,
    ],
  },
  // A cloud's top that runs on as mist: drifts that pass each other and never meet.
  fog: {
    line: FOG_CLOUD,
    closing: 'M3 11.5c-.6.9-.7 1.9-.25 2.75',
    lines: ['M6 18c2.7-1.1 5.3-.5 7.5.2s4.8 1.2 7.5-.2', 'M3.5 21.5c2-.7 4-.7 6 0'],
    fill: [`${FOG_CLOUD}c-.45-.85-.35-1.85.25-2.75Z`],
  },
  focus: {
    lines: [...[-72, 18, 108, 198].map((from) => arc(12, 12, 9, from, from + 54))],
    dots: [circle(12, 12, 1)],
    fill: [circle(12, 12, 9)],
  },
  folder: {
    line: 'M6.25 13.5c3.4 0 3.6-2.75 7-2.75h5.4a2.25 2.25 0 0 1 2.2 2.7l-.85 4.3a3 3 0 0 1-2.95 2.4H5.75a3 3 0 0 1-3-3V6.75a3 3 0 0 1 3-3h2.6C11 3.75 11 6.6 13.7 6.6h2.55',
    closing: 'M16.25 6.6a2.8 2.8 0 0 1 2.8 2.8v1.39',
    fill: ['M5.75 20.15a3 3 0 0 1-3-3V6.75a3 3 0 0 1 3-3h2.6C11 3.75 11 6.6 13.7 6.6h2.55a2.8 2.8 0 0 1 2.8 2.8v1.4a2.25 2.25 0 0 1 1.8 2.65L20 17.75a3 3 0 0 1-2.95 2.4Z'],
  },
  food: {
    orbit: circle(15.5, 12, 6.5),
    openAt: [17.5, 5.8],
    lines: [arc(15.5, 12, 3.25, 15, 285), 'M2.25 3.5v4.25c0 2 .75 3 2.25 3s2.25-1 2.25-3V3.5M4.5 3.5v17'],
  },
};
