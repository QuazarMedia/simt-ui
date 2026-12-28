import { arc, box, circle, polygon, turn } from '../geometry.js';

// The four corners of a selection or viewfinder.
const CORNERS =
  'M3.5 8V6A2.5 2.5 0 0 1 6 3.5h2M16 3.5h2A2.5 2.5 0 0 1 20.5 6v2M20.5 16v2a2.5 2.5 0 0 1-2.5 2.5h-2M8 20.5H6A2.5 2.5 0 0 1 3.5 18v-2';

// The diagonal of an `-off` icon; the strokes of its base stop short of it.
const SLASH = 'M4 4l16 16';

const PLATES = [box(5, 6.5, 3.5, 11, 1.5), box(15.5, 6.5, 3.5, 11, 1.5)];

const FILE = {
  orbit: 'M13.5 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8.5Z',
  openAt: [8.45, 21],
};
const FILE_FOLD = 'M13.5 3v3.5a2 2 0 0 0 2 2H19';

const FAST_FORWARD = [2.75, 13].map((x) =>
  polygon(
    [
      [x, 6.25],
      [x + 8.25, 12],
      [x, 17.75],
    ],
    0.9,
  ),
);

const TORCH = polygon(
  [
    [7, 7.5],
    [17, 7.5],
    [17, 10],
    [14.75, 13],
    [14.75, 20.75],
    [9.25, 20.75],
    [9.25, 13],
    [7, 10],
  ],
  1,
);

// The pencil and the eraser are drawn level and then turned.
const PENCIL = 'M9.25 5a2.5 2.5 0 0 1 2.5-2.5h.5a2.5 2.5 0 0 1 2.5 2.5v11.25l-2.3 4.3a.5.5 0 0 1-.9 0l-2.3-4.3Z';
const tipped = (d) => turn(d, 45);
const slanted = (d) => turn(d, -45, 12, 12.9);

export default {
  database: {
    orbit: 'M4.5 6a7.5 3 0 0 1 15 0v12a7.5 3 0 0 1-15 0Z',
    openAt: [17, 3.8],
    lines: ['M4.5 6a7.5 3 0 0 0 15 0', 'M4.5 12a7.5 3 0 0 0 15 0'],
  },
  deselect: { lines: [CORNERS, 'M9 9l6 6M15 9l-6 6'] },
  door: {
    orbit: 'M6 20.75V5.5A2.5 2.5 0 0 1 8.5 3h7A2.5 2.5 0 0 1 18 5.5v15.25Z',
    openAt: [18, 9],
    lines: ['M3.5 20.75H6M18 20.75h2.5'],
    dots: [circle(14.75, 12.25, 0.9)],
  },
  download: {
    lines: ['M12 3.5v11', 'M7.5 10.25l4.5 4.5 4.5-4.5', 'M3.5 15.5V18A2.5 2.5 0 0 0 6 20.5h12a2.5 2.5 0 0 0 2.5-2.5v-2.5'],
  },
  drafting: {
    orbit: circle(12, 6.75, 2.5),
    lines: ['M12 4.25V2.5', 'M11 9.04 6.25 20.75M13 9.04l4.75 11.71', 'M6.25 13.75c3.25 2.75 8.25 2.75 11.5 0'],
  },
  draw: {
    lines: ['M3 16.5C6.5 15 11 10.5 11 7.25c0-2-1.25-3-2.5-3S6.25 5.5 6.25 8c0 4.5 2.5 10.5 6 10.5 3 0 2.5-5 5-5 2 0 1.25 4 3.75 3.25'],
  },
  drop: {
    orbit: 'M12.55 3.6c3.35 3.85 5.95 7.1 5.95 10.65a6.5 6.5 0 0 1-13 0c0-3.55 2.6-6.8 5.95-10.65a.73.73 0 0 1 1.1 0Z',
    openAt: [16.5, 9.5],
  },
  dumbbell: { lines: ['M8.5 12h7', ...PLATES, 'M2.75 9.5v5M21.25 9.5v5'], fill: PLATES },
  edit: {
    orbit: tipped(PENCIL),
    openAt: [12.88, 7.23],
    lines: [tipped('M9.25 6.75h5.5'), tipped('M9.25 16.25h5.5')],
  },
  enter: { lines: ['M19 5.5v6a3 3 0 0 1-3 3H5', 'M9 10.5l-4 4 4 4'], mirror: true },
  eraser: {
    orbit: slanted(box(4, 8.4, 16, 9, 2.5)),
    openAt: [17.3, 13.96],
    lines: [slanted('M10 8.4v9'), 'M9.5 20.75h11'],
  },
  external: {
    lines: [
      'M10.5 5h-4a3 3 0 0 0-3 3v9.5a3 3 0 0 0 3 3H16a3 3 0 0 0 3-3v-4',
      'M14.5 3.5h6v6',
      'M20.5 3.5l-9 9',
    ],
    fill: [box(3.5, 5, 15.5, 15.5, 3)],
    mirror: true,
  },
  eye: {
    orbit: 'M2.75 12C5 7.75 8.25 5.5 12 5.5S19 7.75 21.25 12C19 16.25 15.75 18.5 12 18.5S5 16.25 2.75 12Z',
    openAt: [17.3, 7.4],
    lines: [circle(12, 12, 3)],
  },
  'eye-off': {
    lines: [
      'M8.99 6.02c.96-.35 1.97-.52 3.01-.52 3.75 0 7 2.25 9.25 6.5-.77 1.45-1.65 2.67-2.64 3.64',
      'M15.01 17.98c-.96.35-1.97.52-3.01.52-3.75 0-7-2.25-9.25-6.5.77-1.45 1.65-2.67 2.64-3.64',
      arc(12, 12, 3, 90, 180),
      arc(12, 12, 3, 270, 360),
      SLASH,
    ],
  },
  factory: {
    orbit: polygon(
      [
        [3.5, 20.5],
        [3.5, 3.5],
        [7.5, 3.5],
        [7.5, 12.5],
        [14, 8.5],
        [14, 12.5],
        [20.5, 8.5],
        [20.5, 20.5],
      ],
      0.7,
    ),
    openAt: [20.5, 14],
    lines: ['M7.25 16.5h2.5M14.25 16.5h2.5'],
  },
  'fast-forward': { lines: FAST_FORWARD, fill: FAST_FORWARD },
  file: { ...FILE, lines: [FILE_FOLD, 'M8.75 13h6.5M8.75 16.5h3.75'] },
  'file-check': { ...FILE, lines: [FILE_FOLD, 'M9 14.5l2.25 2.25 4.25-4.5'] },
  'file-down': { ...FILE, lines: [FILE_FOLD, 'M12 11.5v6M9.5 15l2.5 2.5 2.5-2.5'] },
  filter: { lines: ['M3.5 6.5h17M6.5 12h11M9.5 17.5h5'] },
  'filter-off': { lines: ['M9.5 6.5h11', 'M6.5 12h2.7M14.8 12h2.7', 'M9.5 17.5h5', SLASH] },
  finish: {
    orbit: box(4.5, 4, 16, 11, 1),
    lines: ['M4.5 15v6'],
    dots: [
      [7.25, 6.5],
      [12.75, 6.5],
      [10, 8.5],
      [15.5, 8.5],
      [7.25, 10.5],
      [12.75, 10.5],
    ].map(([x, y]) => box(x, y, 2, 2, 0.2)),
  },
  flag: {
    orbit: 'M5 4.4c2.5-1.3 4.7-1 7 0s4.5 1.3 7 0v9.6c-2.5 1.3-4.7 1-7 0s-4.5-1.3-7 0Z',
    openAt: [15.91, 5.26],
    lines: ['M5 21V4.4'],
  },
  flashlight: {
    orbit: TORCH,
    openAt: [14.75, 16],
    lines: ['M7 10h10', 'M12 14.25v2.5', 'M12 2.25v2.5M6.5 3l1.6 1.9M17.5 3l-1.6 1.9'],
  },
  'flashlight-off': {
    lines: [
      'M10.47 7.5H16a1 1 0 0 1 1 1V9q0 1-.6 1.8l-1.12 1.5M14.75 17.72v2.03a1 1 0 0 1-1 1h-3.5a1 1 0 0 1-1-1V14q0-1-.6-1.8L7.6 10.8l-.34-.57',
      'M12.97 10H17',
      SLASH,
    ],
  },
  focus: { orbit: circle(12, 12, 3.5), lines: [CORNERS] },
  folder: {
    orbit: 'M3 7.5A2.5 2.5 0 0 1 5.5 5h3.4a2 2 0 0 1 1.5.7L11.6 7h6.9A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5Z',
    openAt: [21, 12],
    lines: ['M3 11h18'],
  },
  food: {
    orbit: 'M18.5 3v12.5h-3.75a1 1 0 0 1-1-1V11c0-4 1.75-7 4.75-8Z',
    openAt: [18.5, 8],
    lines: ['M17 15.5V21', 'M5 3v5a3 3 0 0 0 6 0V3', 'M8 3v4.5M8 11v10'],
  },
};
