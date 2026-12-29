import { SLASH, SUN_RAY, arc, barbs, box, circle, ripple, starlight, turn } from '../geometry.js';

const half = (d) => turn(d, 180);

const QR_FINDERS = [box(3.5, 3.5, 7, 7, 2.2), box(13.5, 3.5, 7, 7, 2.2), box(3.5, 13.5, 7, 7, 2.2)];

// Upper left and lower right: a scanner's frame as an orbit in two parts.
const SCAN_ARCS = ['M3.25 13.5V8a4.75 4.75 0 0 1 4.75-4.75h5.5'].flatMap((d) => [d, half(d)]);

// One of two arrows that chase each other; the other is this one turned half way
// round. The head leans in from the arc's tangent, so that it sits on the ring.
const CHASE_HEAD = barbs(19.63, 10.65, 66, 4.5);
const CHASE = [arc(12, 12, 7.75, 190, 350), CHASE_HEAD];
const CHASE_CLEAR = [arc(12, 12, 7.75, 240, 350), CHASE_HEAD];

// The lying eight of `repeat`: from just past the crossing round the left loop,
// back through it, over the right loop and leftwards along its bottom, so that
// the arrow points at the start of its own line. `REPEAT_GAP` leads to it.
const REPEAT = 'M13.7 13.9C12.2 11.2 11 5.25 7.25 5.25a4.75 5.75 0 0 0 0 11.5C11.5 16.75 12.5 5.25 16.75 5.25a4.75 5.75 0 0 1 0 11.5H15.85';
const REPEAT_GAP = 'C14.9 16.75 14.35 15.07 13.7 13.9';

// A play triangle pointing left, with its tip at x.
const backward = (x, width) =>
  `M${x + width} 6.25Q${x + width * 0.6} 10.75 ${x} 12Q${x + width * 0.6} 13.25 ${x + width} 17.75Q${x + width - 1} 12 ${x + width} 6.25Z`;
const REWIND = [backward(2.75, 8.25), backward(13, 8.25)];
const SKIP_BACK = [backward(8.5, 10.25), 'M5 6.25v11.5'];

// The three ends of `share`, which its tint fills.
const SHARE_NODES = [circle(5.9, 12, 3), circle(17.6, 5.2, 2.25), circle(17.6, 18.8, 2.25)];

const SHIELD = 'M12 21c-4.45-1.9-7.35-5.25-7.35-9.65V5.5C7.9 5.6 10.4 4.8 12 2.9c1.6 1.9 4.1 2.7 7.35 2.6v5.85c0 4.4-2.9 7.75-7.35 9.65Z';

// The ruler is drawn level and then turned.
const slanted = (d) => turn(d, 45);

// The satellite too.
const WING = 'M2 9.25Q4.5 10.5 7 9.25v5.5Q4.5 13.5 2 14.75Z';
const SATELLITE = [WING, half(WING), 'M7 12h2.25M14.75 12H17', arc(12, 12, 6.75, 62, 118)].map(slanted);
const SATELLITE_WINGS = SATELLITE.slice(0, 2);

const SNOW_ARM = ['M12 12V2.75', barbs(12, 4.5, -90, 1.9)];

const QR_SCAN_FINDER = box(8.5, 7, 7, 7, 2.2);

const ROUTE_START = circle(18, 18.75, 2.25);

const ROUTE_END = starlight(6, 5.75, 3.75, 0.9, 4);

const RUNNER_HEAD = circle(13.5, 4.5, 2);

const SATELLITE_BODY = circle(12, 12, 2.75);

const LEFT_PAN = 'M2.25 14.25Q5 15.5 7.75 14.25C7.25 18.5 2.75 18.5 2.25 14.25Z';

const RIGHT_PAN = 'M16.25 14.25q2.75 1.25 5.5 0c-.5 4.25-5 4.25-5.5 0Z';

const MORTARBOARD = 'M12 3.5Q14.25 7.75 21.75 9q-7.5 1.25-9.75 5.5Q9.75 10.25 2.25 9q7.5-1.25 9.75-5.5Z';

const SHAPE_TRIANGLE = starlight(12, 8.25, 6.25, 2, 3);

const SHAPE_SQUARE = box(13.5, 13.5, 7.5, 7.5, 2.25);

const SIGNAL_BODY = circle(12, 12, 2.25);

const BIG_SPARK = starlight(10.25, 13.75, 8.25, 2.2, 4);

const SMALL_SPARK = starlight(18.25, 5.75, 3.75, 0.9, 4);

export default {
  'qr-code': {
    lines: [...QR_FINDERS, 'M13.75 20.25c5.25.25 0-6.75 6.5-6.5'],
    dots: [circle(7, 7, 1), circle(17, 7, 1), circle(7, 17, 1), circle(20.25, 20.25, 1)],
    fill: QR_FINDERS,
  },
  'qr-scan': {
    lines: [...SCAN_ARCS, QR_SCAN_FINDER, 'M7.25 17.25h9.5'],
    dots: [circle(12, 10.5, 1)],
    fill: [QR_SCAN_FINDER],
  },
  radar: {
    line: `${arc(12, 12, 9, -25, 298)}C17.8 4.9 18 6 16.9 7.1L12 12`,
    closing: arc(12, 12, 9, -62, -25),
    lines: [arc(12, 12, 4.75, 165, 275)],
    dots: [circle(15.25, 15.25, 1)],
    fill: [circle(12, 12, 9)],
  },
  redo: {
    lines: ['M3.75 17.75C4.25 11.25 7.75 7.5 12.25 7.5C15.5 7.5 17.5 10.5 20 14.5', barbs(20, 14.5, 58, 5.25)],
    mirror: true,
  },
  refresh: { lines: [...CHASE, ...CHASE.map(half)] },
  repeat: {
    line: REPEAT,
    closing: `M15.85 16.75${REPEAT_GAP}`,
    lines: [barbs(15.85, 16.75, 180, 2.75)],
    fill: [`${REPEAT}${REPEAT_GAP}Z`],
  },
  replay: {
    lines: ['M8 13c0 2.8 1.8 4.75 4.25 4.75 4 0 7.25-2.75 7.25-6.5 0-4.25-3.25-7.25-7.5-7.25-2.5 0-4.7 1-6.25 2.75', barbs(5.25, 7.25, 128, 3.5)],
  },
  rewind: { lines: REWIND, fill: REWIND },
  rotate: {
    lines: ['M16 13.5c0 2.6-1.8 4.5-4.25 4.5-4 0-7.25-2.75-7.25-6.25C4.5 7.75 8.25 5.25 13 5.25', barbs(14.25, 5.25, 0, 3)],
  },
  route: {
    lines: [
      ROUTE_START,
      'M15.75 18.75h-7.5a3.25 3.25 0 0 1 0-6.5h5.5a3.25 3.25 0 0 0 0-6.5H10',
      ROUTE_END,
    ],
    fill: [ROUTE_START, ROUTE_END],
  },
  ruler: {
    line: slanted('M3.5 8.5a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h17a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v2'),
    closing: slanted('M3.5 8.5H9'),
    lines: [slanted('M10.75 8.5v2.25M14.5 8.5V12M18.25 8.5v2.25')],
    fill: [slanted(box(1.5, 8.5, 21, 7, 2))],
  },
  run: {
    lines: [
      RUNNER_HEAD,
      'M12.5 8.75c-.5 2-1.4 3.6-2.5 5',
      'M12.5 8.75C9.75 7.75 7.5 9 6.5 11.75M12.5 8.75c2 .5 2 3.75 6 2.75',
      'M10 13.75c3.25 1 5 3 4.25 7.5M10 13.75c-1 3.25-3 4.9-6.25 4.75',
    ],
    fill: [RUNNER_HEAD],
  },
  satellite: {
    lines: [...SATELLITE, SATELLITE_BODY],
    fill: [SATELLITE_BODY, ...SATELLITE_WINGS],
  },
  save: {
    line: 'M16.5 3.5c.5 0 1 .2 1.4.6l2 2c.4.4.6.9.6 1.4v10a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3h.25v3.25C6.75 7.45 7.3 8 8 8h4.5c.7 0 1.25-.55 1.25-1.25V3.5',
    closing: 'M13.75 3.5h2.75',
    lines: ['M7.5 20.5v-5A1.5 1.5 0 0 1 9 14h6a1.5 1.5 0 0 1 1.5 1.5v5'],
    fill: ['M3.5 6.5a3 3 0 0 1 3-3h10c.5 0 1 .2 1.4.6l2 2c.4.4.6.9.6 1.4v10a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3Z'],
  },
  scale: {
    lines: [
      'M5 7.25c2-1.2 4.4-1.75 7-1.75s5 .55 7 1.75M12 3v17.5M8 20.75h8',
      'M5 7.25Q4.6 11.5 2.25 14.25M5 7.25q.4 4.25 2.75 7M19 7.25q-.4 4.25-2.75 7M19 7.25q.4 4.25 2.75 7',
      LEFT_PAN,
      RIGHT_PAN,
    ],
    fill: [LEFT_PAN, RIGHT_PAN],
  },
  scan: { lines: [...SCAN_ARCS, 'M6.75 12h10.5'] },
  'scan-text': { lines: [...SCAN_ARCS, 'M8 8.75h8M8 12h8M8 15.25h4.5'] },
  school: {
    lines: [
      MORTARBOARD,
      'M6.5 12.75v3.5c1.3 2 3.2 3 5.5 3s4.2-1 5.5-3v-3.5',
      'M12 9c4.75.25 8 1.5 8 5v3.25c0 2.5-2.75 2.25-2.5.5',
    ],
    fill: [MORTARBOARD],
  },
  scroll: {
    line: 'M7.75 8H5.5a2.625 2.625 0 0 1 0-5.25H13a2.75 2.75 0 0 1 2.75 2.75v12.75a2.625 2.625 0 0 0 5.25 0V16',
    lines: ['M7.75 8v9.875a3 3 0 0 0 3 3h7.625', 'M9.75 10.75h2.5M9.75 14.5h2.5'],
    fill: ['M5.5 8a2.625 2.625 0 0 1 0-5.25H13a2.75 2.75 0 0 1 2.75 2.75v12.75a2.625 2.625 0 0 0 2.625 2.625H10.75a3 3 0 0 1-3-3V8Z'],
  },
  search: {
    line: 'M20.75 20.75 16.6 16.6c-.8-.8-1-1.6-.55-2.44A7 7 0 1 0 12.18 16.98',
    closing: 'M12.18 16.98A7 7 0 0 0 15.2 15.2l1.4 1.4',
    fill: [circle(10.25, 10.25, 7)],
  },
  'search-off': {
    lines: [arc(13.75, 10.25, 7, 85, 185), arc(13.75, 10.25, 7, 221, 409), 'M8.8 15.2l-5.55 5.55', SLASH],
  },
  send: {
    orbit: 'M20.1 3.2c.5-.2.9.2.7.7C18.6 9.6 16.4 14.7 14.6 20c-.3.9-1.4.9-1.8.05-1.1-2.5-1.7-3.9-3.4-5.45-1.55-1.7-2.95-2.3-5.45-3.4-.85-.4-.85-1.5.05-1.8C9.3 7.6 14.4 5.4 20.1 3.2Z',
    openAt: [17.4, 12],
    lines: ['M9.4 14.6l3.35-3.35'],
    mirror: true,
  },
  settings: { orbit: ripple(12, 12, 10.6, 7.3, 8), lines: [arc(12, 12, 3, -20, 290)] },
  share: {
    lines: ['M15.3 5.9C11.6 7 9 8.6 7.6 9.6M7.6 14.4c1.4 1 4 2.6 7.7 3.7', ...SHARE_NODES],
    fill: SHARE_NODES,
  },
  shapes: {
    lines: [SHAPE_TRIANGLE, arc(7, 17.25, 3.75, -15, 295), SHAPE_SQUARE],
    fill: [SHAPE_TRIANGLE, circle(7, 17.25, 3.75), SHAPE_SQUARE],
  },
  shield: {
    line: 'M19.35 9.25v2.1c0 4.4-2.9 7.75-7.35 9.65-4.45-1.9-7.35-5.25-7.35-9.65V5.5C7.9 5.6 10.4 4.8 12 2.9c.95 1.1 2.2 1.85 3.7 2.25',
    closing: 'M15.7 5.15c1.1.3 2.3.4 3.65.35v3.75',
    lines: ['M12 21c-4.6-4.75 4.6-7.1 0-12.4'],
    fill: [SHIELD],
  },
  'shield-alert': { orbit: SHIELD, lines: ['M12 8.25v4'], dots: [circle(12, 15.5, 1)] },
  'shield-check': {
    line: 'M8 11.75l2.6 2.6c.4.4 1.1.4 1.5-.05 2-3.05 4.35-6.05 7.25-8.8-3.25.1-5.75-.7-7.35-2.6-1.6 1.9-4.1 2.7-7.35 2.6v5.85c0 4.4 2.9 7.75 7.35 9.65 4.45-1.9 7.35-5.25 7.35-9.65',
    closing: 'M19.35 5.5v5.85',
    fill: [SHIELD],
  },
  'shield-moon': { orbit: SHIELD, lines: ['M11.75 7.75a4.25 4.25 0 1 0 4.5 6 4.5 4.5 0 0 1-4.5-6Z'] },
  'shield-off': {
    lines: [
      'M8.01 5.22C9.67 4.84 11.01 4.08 12 2.9c1.6 1.9 4.1 2.7 7.35 2.6v5.85c0 1.52-.35 2.91-.99 4.16',
      'M4.65 7.5v3.85c0 4.4 2.9 7.75 7.35 9.65 1.45-.62 2.73-1.39 3.8-2.3',
      SLASH,
    ],
  },
  shuffle: {
    lines: [
      'M3.25 7.75c8 0 9 9.25 17 9.25',
      'M3.25 17c3.3 0 5.3-1.55 6.9-3.3M13.85 11c1.6-1.75 3.4-3.25 6.4-3.25',
      barbs(20.75, 7.75, 0, 3.25),
      barbs(20.75, 17, 0, 3.25),
    ],
  },
  signal: {
    lines: [SIGNAL_BODY, arc(12, 12, 6, 180, 270), arc(12, 12, 6, 0, 90), arc(12, 12, 9.75, 178, 272), arc(12, 12, 9.75, -2, 92)],
    fill: [SIGNAL_BODY],
  },
  'skip-back': { lines: SKIP_BACK, fill: [SKIP_BACK[0]] },
  'skip-forward': { lines: SKIP_BACK.map(half), fill: [half(SKIP_BACK[0])] },
  'smile-add': {
    lines: [arc(11.25, 12.75, 8.75, -12, 282), 'M18.5 2.75v5.5M15.75 5.5h5.5', 'M7.5 14.75c1.75 2.75 5.5 2.9 7.25.5.8-1.1.25-2.3-.75-2'],
    dots: [circle(8.25, 10.25, 1), circle(13.25, 10.25, 1)],
    fill: [circle(11.25, 12.75, 8.75)],
  },
  snowflake: { lines: [0, 60, 120, 180, 240, 300].flatMap((angle) => SNOW_ARM.map((d) => turn(d, angle))) },
  sort: {
    lines: ['M3 6h8c4.4 0 7 2.9 7 7.5V20', 'M3 12h8.5M3 18h5', barbs(18, 20.25, 90, 3.5)],
    mirror: true,
  },
  sparkle: {
    orbit: BIG_SPARK,
    openAt: [13, 11],
    lines: [SMALL_SPARK],
    fill: [BIG_SPARK, SMALL_SPARK],
  },
  stairs: {
    line: 'M2.75 21v-3.5a1 1 0 0 1 1-1H8.5v-3a1 1 0 0 1 1-1h4.75v-3a1 1 0 0 1 1-1h4.25c2.5 0 2.5-4.75-.25-4.5C12.5 5 7.25 8.25 2.75 12.5',
    closing: 'M2.75 12.5v5',
    fill: ['M2.75 17.5a1 1 0 0 1 1-1H8.5v-3a1 1 0 0 1 1-1h4.75v-3a1 1 0 0 1 1-1h4.25c2.5 0 2.5-4.75-.25-4.5C12.5 5 7.25 8.25 2.75 12.5Z'],
  },
  star: { orbit: starlight(12, 13, 10.6, 1.9, 5), openAt: [16.3, 9.4] },
  stone: {
    line: 'M19.25 9.25c1.25 1.35 2 3 2 4.75 0 3.25-4 5-9.25 5s-9.25-1.5-9.25-4.75c0-4 3.75-8.75 8.5-8.75 1.5 0 2.6.4 3.35 1.15.1 1.5-.5 2.6-1.9 3.35',
    closing: 'M14.6 6.65c1.9.45 3.45 1.35 4.65 2.6',
    fill: ['M19.25 9.25c1.25 1.35 2 3 2 4.75 0 3.25-4 5-9.25 5s-9.25-1.5-9.25-4.75c0-4 3.75-8.75 8.5-8.75 1.5 0 2.6.4 3.35 1.15 1.9.45 3.45 1.35 4.65 2.6Z'],
  },
  stop: { orbit: box(4.75, 4.75, 14.5, 14.5, 3.5) },
  storm: {
    line: 'M16.25 15.25h1c2.3 0 4-1.6 4-3.75s-1.9-3.85-4.25-3.5C16.5 4.9 14 2.75 11 2.75c-3.25 0-5.75 2.5-5.75 5.75-1.5.4-2.5 1.75-2.5 3.25 0 1.9 1.5 3.5 3.5 3.5h1.5',
    closing: 'M7.75 15.25h8.5',
    lines: ['M13 11c-.75 2.4-2 4-3.75 5.25H13.5c-.75 2.25-2 4-3.75 5.5'],
    fill: ['M6.25 15.25c-2 0-3.5-1.6-3.5-3.5 0-1.5 1-2.85 2.5-3.25C5.25 5.25 7.75 2.75 11 2.75c3 0 5.5 2.15 6 5.25 2.35-.35 4.25 1.35 4.25 3.5s-1.7 3.75-4 3.75Z'],
  },
  sun: {
    orbit: circle(12, 12, 4.5),
    lines: [0, 45, 90, 135, 180, 225, 270, 315].map((angle) => turn(SUN_RAY, angle)),
  },
  sunset: {
    lines: [
      arc(12, 15.25, 5.25, 180, 360),
      'M2.75 15.25H18.5c3.5 0 3.5 4.75 0 4.75-2 0-2.75-1.25-4.5-1.25S11.5 20 9.5 20 7 19 5.5 19',
      'M12 3v3.75M4 7.75c1.75.6 2.75 1.6 3.25 3M20 7.75c-1.75.6-2.75 1.6-3.25 3',
    ],
    fill: ['M6.75 15.25a5.25 5.25 0 0 1 10.5 0Z'],
  },
  swap: {
    lines: ['M20 7H9.25a2.5 2.5 0 0 0 0 5h5.5a2.5 2.5 0 0 1 0 5H4', barbs(20.5, 7, 0, 3.25), barbs(3.5, 17, 180, 3.25)],
  },
  swipe: {
    lines: [arc(5.75, 12, 3, 210, 510), 'M11 12.75Q16 11 21.25 12', barbs(21.25, 12, 11, 3.5)],
    dots: [circle(5.75, 12, 1)],
    fill: [circle(5.75, 12, 3)],
  },
  'swipe-up': {
    lines: [arc(12, 18.25, 3, 120, 420), 'M12 13Q10.75 8 12 2.5', barbs(12, 2.5, -77, 3.5)],
    dots: [circle(12, 18.25, 1)],
    fill: [circle(12, 18.25, 3)],
  },
  'sync-off': { lines: [...CHASE_CLEAR, ...CHASE_CLEAR.map(half), SLASH] },
};
