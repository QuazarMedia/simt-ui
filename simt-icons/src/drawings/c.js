import { SLASH, SUN_RAY, arc, barbs, box, circle, scale, tick, turn } from '../geometry.js';

const CAIRN_TOP = 'M13.6 2.9c1.7.1 2.6 1.3 2.2 2.5-.5 1.4-2.4 1.8-4.1 1.5-1.4-.25-1.9-1.15-1.3-2.2C11.1 3.45 12.2 2.8 13.6 2.9Z';
const CAIRN_MIDDLE = 'M8.9 9.2c2.3-.7 5.4-.2 6.7 1.2 1.2 1.4-.2 2.9-3 3.1-2.6.2-6.1-.3-6.6-1.7-.4-1.2.9-2.1 2.9-2.6Z';

const CAMERA_FILL =
  'M18.65 8.53a3 3 0 0 1 2.6 2.97V17a3 3 0 0 1-3 3H5.75a3 3 0 0 1-3-3v-5.5a3 3 0 0 1 2.6-2.97c.6-.1.95-.45 1.25-.98a6.25 6.25 0 0 1 10.8 0c.3.53.65.88 1.25.98Z';

// The sample calendar with its lower right corner given up to a mark.
const MARKED_CALENDAR = {
  line: 'M16.75 5H6.5a3 3 0 0 0-3 3v9.5a3 3 0 0 0 3 3H11',
  closing: 'M16.75 5h.75a3 3 0 0 1 3 3v2.25',
  lines: ['M3.5 10.25h17', 'M8 2.75V5M15 2.75V5'],
  fill: ['M6.5 5h11a3 3 0 0 1 3 3v3.82a6.25 6.25 0 0 0-8.68 8.68H6.5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z'],
};
const PENCIL = 'M13 21c.7-1.1.9-2.3 1.1-3.3l4.9-4.9a1.56 1.56 0 0 1 2.2 2.2l-4.9 4.9c-1 .2-2.2.4-3.3 1.1Z';

// The big, the left and the right puff; the line ends on top of the right one, from where each cloud turns inward.
const CLOUD = {
  line: 'M15.9 7.1C14.7 5.8 13.1 5 11.3 5 8 5 5.4 7.4 5 10.5c-1.5.6-2.5 2.1-2.5 4 0 2.3 1.9 4 4.3 4H17c2.6 0 4.5-1.7 4.5-4.1 0-2.2-1.7-3.9-3.9-3.9',
  closing: 'M15.9 7.1c.9.9 1.5 2.1 1.7 3.4',
  fill: ['M11.3 5C8 5 5.4 7.4 5 10.5c-1.5.6-2.5 2.1-2.5 4 0 2.3 1.9 4 4.3 4H17c2.6 0 4.5-1.7 4.5-4.1 0-2.2-1.7-3.9-3.9-3.9C17.2 7.3 14.6 5 11.3 5Z'],
};
// The same cloud with its base open in the middle, for an arrow to pass.
const OPEN_CLOUD = { ...CLOUD, line: 'M15.9 7.1C14.7 5.8 13.1 5 11.3 5 8 5 5.4 7.4 5 10.5c-1.5.6-2.5 2.1-2.5 4 0 2.3 1.9 4 4.3 4h.45' };
const OPEN_CLOUD_RIGHT = 'M16.75 18.5H17c2.6 0 4.5-1.7 4.5-4.1 0-2.2-1.7-3.9-3.9-3.9';
// What `cloud` turns inward to.
const CLOUD_CURL = 'C15.6 10.5 14.2 11.9 14.2 13.6c0 1.4 1 2.4 2.3 2.4';
// `cloud-sun`: the cloud smaller and low on the left, in front of a smaller sun that shows above and to its right.
const infront = (d) => scale(d, 0.8, 0, 6.25);
const behind = (d) => scale(d, 0.8, 4.4, 0.4);
// From the cloud's top round to its right side, clear of both.
const PEEKING_SUN = arc(14, 10, 3.6, 205, 416);
// Its tint runs further round, to the cloud, and back along the cloud's edge.
const PEEKING_SUN_FILL = `${arc(14, 10, 3.6, 176, 452)}C13.7 12.9 13.3 12.4 12.72 11.93C12.1 11.3 11.3 10.65 10.41 10.25Z`;

const HOOK = 'M6.5 2.75v11.75a3 3 0 0 0 3 3h11.75';
const tilted = (d) => turn(d, -12);
// A needle of light across the ring at each quarter, its points reaching to an empty centre.
const NEEDLE = 'M12 1.75c.2 3.5.4 5.5 0 8.25-.4-2.75-.2-4.75 0-8.25Z';
const QUARTERS = [0, 90, 180, 270];
// Points down; turned for the other three ways.
const CHEVRON = 'M6 9C8.4 10.4 10.4 12.4 12 15C13.6 12.4 15.6 10.4 18 9';
// `create`: a ring with a quarter left free, and the scoop that closes it.
const RING_BUT_QUARTER = arc(12, 12, 9, -5, 275);
const SCOOP = 'C14.4 5.9 18.1 9.6 20.97 11.22';

export default {
  cairn: {
    line: 'M17.4 16.3c2 .7 3.3 2 2.8 3.3-.7 1.7-4.2 1.8-8.4 1.6-4.7-.2-7.9-.7-7.8-2.6.2-2.2 3.8-3 7.5-3 .9 0 1.7.05 2.5.15',
    closing: 'M14 15.75c1.3.15 2.4.35 3.4.55',
    lines: [CAIRN_TOP, CAIRN_MIDDLE],
    fill: ['M17.4 16.3c2 .7 3.3 2 2.8 3.3-.7 1.7-4.2 1.8-8.4 1.6-4.7-.2-7.9-.7-7.8-2.6.2-2.2 3.8-3 7.5-3 2.1 0 4.2.3 5.9.7Z', CAIRN_TOP, CAIRN_MIDDLE],
  },
  calendar: {
    line: 'M3.5 10.25h15.75a1.25 1.25 0 0 1 1.25 1.25v6a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h10.25',
    closing: 'M16.75 5h.75a3 3 0 0 1 3 3v3.5',
    lines: ['M8 2.75V5M15 2.75V5'],
    dots: [circle(8.25, 15.25, 1)],
    fill: [box(3.5, 5, 17, 15.5, 3)],
  },
  'calendar-check': {
    ...MARKED_CALENDAR,
    lines: [...MARKED_CALENDAR.lines, tick(17.25, 17.5, 8.5)],
  },
  'calendar-clock': {
    ...MARKED_CALENDAR,
    lines: [...MARKED_CALENDAR.lines, circle(17, 17, 4.25), 'M17 14.75V17l1.6 1.1'],
    fill: [...MARKED_CALENDAR.fill, circle(17, 17, 4.25)],
  },
  'calendar-edit': {
    ...MARKED_CALENDAR,
    lines: [...MARKED_CALENDAR.lines, PENCIL],
    fill: [...MARKED_CALENDAR.fill, PENCIL],
  },
  'calendar-off': {
    lines: [
      SLASH,
      'M7.85 5h9.65a3 3 0 0 1 3 3v9.65',
      'M17.65 20.5H6.5a3 3 0 0 1-3-3V8c0-.49.12-.95.32-1.35',
      'M3.5 10.25h3.9M13.1 10.25h7.4',
      'M8 2.75V5M15 2.75V5',
    ],
  },
  calibrate: {
    line: 'M15.6 8.1c-1.6.4-2.8 2-4.1 3.9-2 2.2-3.2 4-5 4C4.3 16 2.75 14.2 2.75 12S4.3 8 6.5 8c1.8 0 3 1.8 5 4s3.2 4 5 4c2.2 0 3.75-1.8 3.75-4v-1',
    closing: 'M15.6 8.1c2.2-.5 4 .8 4.65 2.9',
    lines: [barbs(20.25, 10.6, 270, 2.1)],
    fill: ['M11.5 12c-2 2.2-3.2 4-5 4-2.2 0-3.75-1.8-3.75-4S4.3 8 6.5 8c1.8 0 3 1.8 5 4s3.2 4 5 4c2.2 0 3.75-1.8 3.75-4S18.7 8 16.5 8c-1.8 0-3 1.8-5 4Z'],
  },
  camera: {
    line: 'M19.6 9.1a3 3 0 0 1 1.65 2.7V17a3 3 0 0 1-3 3H5.75a3 3 0 0 1-3-3v-5.5a3 3 0 0 1 2.6-2.97c.6-.1.95-.45 1.25-.98A6.25 6.25 0 0 1 12 4.45c4 0 5.9 3.6 5.3 7.3-.5 3-2.6 4.75-5.1 4.75a3.45 3.45 0 1 1 1.9-6.3',
    closing: 'M19.6 9.1c-.28-.27-.6-.47-.95-.57-.75-.15-1.3-.4-1.8-.95',
    fill: [CAMERA_FILL],
  },
  'camera-add': {
    line: 'M19.6 9.1a3 3 0 0 1 1.65 2.7V17a3 3 0 0 1-3 3H5.75a3 3 0 0 1-3-3v-5.5a3 3 0 0 1 2.6-2.97c.6-.1.95-.45 1.25-.98a6.25 6.25 0 0 1 9.82-1.27',
    closing: 'M16.42 6.28c.37.37.7.79.98 1.27.3.53.65.88 1.25.98.35.1.67.3.95.57',
    lines: ['M12 10.75v5.5M9.25 13.5h5.5'],
    fill: [CAMERA_FILL],
  },
  car: {
    line: 'M15.6 7.6c-.9-.6-2-.95-3.3-.95-2.8 0-4.55 1.7-6 4.3l-1.4.3c-1.4.3-2.15 1.2-2.15 2.5v1.5a1.5 1.5 0 0 0 1.5 1.5h.5',
    closing: 'M15.6 7.6c1.2.8 2.1 2 2.9 3.5',
    lines: ['M18.5 11.1c1.85.4 2.75 1.2 2.75 2.9v1.25a1.5 1.5 0 0 1-1.5 1.5h-.5', 'M9.25 16.75h5.5', circle(7, 16.75, 2.25), circle(17, 16.75, 2.25)],
    fill: ['M12.3 6.65c-2.8 0-4.55 1.7-6 4.3l-1.4.3c-1.4.3-2.15 1.2-2.15 2.5v1.5a1.5 1.5 0 0 0 1.5 1.5h15.5a1.5 1.5 0 0 0 1.5-1.5V14c0-1.7-.9-2.5-2.75-2.9-1.4-2.6-3.2-4.45-6.2-4.45Z'],
  },
  // Held at a tilt, as a card is when it is handed over.
  card: {
    line: tilted('M8 5h10.5a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3v-3.5a3 3 0 0 1 3-3h16'),
    closing: tilted('M2.5 12.5V8a3 3 0 0 1 3-3H8'),
    lines: [tilted('M6 15h4.5')],
    fill: [tilted(box(2.5, 5, 19, 14, 3))],
  },
  carousel: {
    orbit: box(7.75, 4.5, 8.5, 15, 2.5),
    lines: ['M2.75 6.75c2.4 2.5 2.4 8 0 10.5M21.25 6.75c-2.4 2.5-2.4 8 0 10.5'],
  },
  chat: {
    line: 'M8 13.25h5c4.4 0 4.8-10.25-1-10.25A8.75 8.75 0 0 0 4.83 16.77c.4.65.4 1.3.15 1.95l-.62 1.55c-.2.5.2.95.7.8l2.03-.6c.35-.1.55-.4.8-.99A8.75 8.75 0 0 0 19.93 8.05',
    closing: 'M19.93 8.05A8.75 8.75 0 0 0 12 3',
    fill: ['M12 3a8.75 8.75 0 0 0-7.17 13.77c.4.65.4 1.3.15 1.95l-.62 1.55c-.2.5.2.95.7.8l2.03-.6c.35-.1.55-.4.8-.99A8.75 8.75 0 1 0 12 3Z'],
  },
  'chat-off': {
    lines: [
      SLASH,
      'M7.5 13.25h2.75',
      arc(12, 11.75, 8.75, -123, 33),
      'M16.45 19.28a8.75 8.75 0 0 1-8.56.2C7 20.8 5.5 21.5 3.5 21.5c1.2-1.3 1.8-3 1.35-4.75A8.75 8.75 0 0 1 4.47 7.3',
    ],
  },
  chats: {
    line: 'M15.55 9.09a7.25 7.25 0 0 1-9.12 10.97c-.21.49-.37.74-.66.82l-1.68.5c-.41.12-.75-.25-.58-.66l.51-1.28c.21-.54.21-1.08-.12-1.62A7.25 7.25 0 0 1 11.26 6.61',
    closing: arc(10, 13.75, 7.25, -80, -40),
    lines: ['M8.05 6.77a7 7 0 1 1 8.82 9.32'],
    fill: [circle(10, 13.75, 7.25), 'M8.05 6.77a7 7 0 1 1 8.82 9.32A7.25 7.25 0 0 0 8.05 6.77Z'],
  },
  check: { lines: [tick(12, 11.75)] },
  'check-all': { lines: [tick(9.5, 12, 13.5), 'M12.1 17.53c1.88-5.05 4.66-8.53 9.15-11.06'] },
  'check-circle': {
    line: 'M7.9 12.4l2.2 2.4a1 1 0 0 0 1.5-.05C14 11.8 17.6 8.4 15.6 5 14.8 3.6 13.4 3 12 3A9 9 0 1 0 20.34 8.63',
    closing: 'M20.34 8.63A9 9 0 0 0 12 3',
    fill: [circle(12, 12, 9)],
  },
  'chevron-down': { lines: [CHEVRON] },
  'chevron-left': { lines: [turn(CHEVRON, 90)], mirror: true },
  'chevron-right': { lines: [turn(CHEVRON, -90)], mirror: true },
  'chevron-up': { lines: [turn(CHEVRON, 180)] },
  church: {
    line: 'M17 12.7v5.8a2 2 0 0 1-2 2h-.75v-3a2.25 2.25 0 0 0-4.5 0',
    closing: 'M9.75 17.5v3',
    lines: ['M5 14C8.6 12.6 10.8 10.6 12 7.5c1.2 3.1 3.4 5.1 7 6.5', 'M9.75 20.5H9a2 2 0 0 1-2-2v-5.8', 'M12 2.25V7.5M10 4.25h4'],
    fill: ['M5 14C8.6 12.6 10.8 10.6 12 7.5c1.2 3.1 3.4 5.1 7 6.5l-2-.75v5.25a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-5.25Z'],
  },
  circle: { orbit: circle(12, 12, 9) },
  clock: {
    line: 'M19.46 6.97A9 9 0 1 1 10.6 3.11C11.6 2.95 12 3.4 12 4.3V11.4a1.2 1.2 0 0 0 .55 1l3.2 2.1',
    closing: 'M19.46 6.97A9 9 0 0 0 10.6 3.11',
    fill: [circle(12, 12, 9)],
  },
  close: { lines: ['M6.25 6.25l11.5 11.5M17.75 6.25l-11.5 11.5'] },
  cloud: {
    line: `${CLOUD.line}${CLOUD_CURL}`,
    closing: CLOUD.closing,
    fill: CLOUD.fill,
  },
  'cloud-check': {
    line: `${CLOUD.line}c-2.1.4-4.8 2.5-6.4 4.9-.6-1.4-1.4-2.2-2.5-2.6`,
    closing: CLOUD.closing,
    fill: CLOUD.fill,
  },
  'cloud-download': { ...OPEN_CLOUD, lines: [OPEN_CLOUD_RIGHT, 'M12 10v11.5', barbs(12, 21.5, 90, 2.75)] },
  'cloud-off': {
    lines: [
      SLASH,
      'M8.6 5.6C9.4 5.2 10.3 5 11.3 5c3.3 0 5.9 2.3 6.3 5.5 2.2 0 3.9 1.7 3.9 3.9 0 1.1-.4 2.1-1.1 2.8',
      'M15.65 18.5H6.8c-2.4 0-4.3-1.7-4.3-4 0-1.9 1-3.4 2.5-4 .1-.7.3-1.35.65-1.95',
    ],
  },
  'cloud-sun': {
    line: infront(`${CLOUD.line}${CLOUD_CURL}`),
    closing: infront(CLOUD.closing),
    lines: [PEEKING_SUN, ...[0, 45, 90].map((angle) => behind(turn(SUN_RAY, angle)))],
    fill: [...CLOUD.fill.map(infront), PEEKING_SUN_FILL],
  },
  'cloud-sync': {
    ...CLOUD,
    lines: [arc(11.75, 13, 3.5, 185, 325), arc(11.75, 13, 3.5, 5, 145), barbs(14.62, 10.99, 55, 1.6), barbs(8.88, 15.01, 235, 1.6)],
  },
  'cloud-upload': { ...OPEN_CLOUD, lines: [OPEN_CLOUD_RIGHT, 'M12 10v11.5', barbs(12, 10, 270, 2.75)] },
  cluster: {
    orbit: circle(8.25, 8.5, 5.25),
    lines: [circle(17.5, 14.5, 3.75), circle(9.5, 18.25, 2.5)],
    fill: [circle(8.25, 8.5, 5.25), circle(17.5, 14.5, 3.75), circle(9.5, 18.25, 2.5)],
  },
  coffee: {
    line: 'M12.5 10.25H4.25v3.25c0 4 2.55 7.25 5.75 7.25s5.75-3.25 5.75-7.25v-.5c0-1.6.9-2.75 2.35-2.75s2.65 1.15 2.65 2.75c0 2.15-2.2 3.5-5.45 3.25',
    closing: 'M12.5 10.25h1.25a2 2 0 0 1 2 2V13',
    lines: ['M10 7.25c-1.6-1.5 1.6-3 0-4.5'],
    fill: ['M4.25 10.25h9.5a2 2 0 0 1 2 2v1.25c0 4-2.55 7.25-5.75 7.25S4.25 17.5 4.25 13.5Z'],
  },
  coin: {
    line: `${arc(10.75, 12, 8.5, -55, 261)}C10.35 3.45 10.75 3.9 10.75 4.8v2.95c-1.6 0-2.75.9-2.75 2.15s1.05 1.8 2.75 2.1 2.75.9 2.75 2.15-1.15 2.1-2.75 2.1c-1.1 0-2.1-.4-2.7-1.15`,
    closing: arc(10.75, 12, 8.5, -99, -55),
    lines: ['M10.75 7.75c1.1 0 2.1.4 2.7 1.15M10.75 16.25v2', arc(12.75, 12, 8.75, -40, 40)],
    fill: [circle(10.75, 12, 8.5)],
  },
  compass: {
    line: arc(12, 12, 9, -24, 294),
    closing: arc(12, 12, 9, -66, -24),
    lines: ['M18.9 5.1C16.4 8.6 14.7 11 13.4 13.4 11 14.7 8.6 15.9 6.6 17.4 8.1 15.4 9.3 13 10.6 10.6 13 9.3 15.4 7.6 18.9 5.1Z'],
    fill: [circle(12, 12, 9)],
  },
  'compass-off': {
    lines: [
      SLASH,
      arc(12, 12, 9, -122, 32),
      arc(12, 12, 9, 58, 212),
      'M14.46 11.58C15.6 9.73 17.03 7.73 18.9 5.1 16.28 6.98 14.27 8.4 12.42 9.55',
      'M11.57 14.38C9.8 15.33 8.09 16.28 6.6 17.4 7.73 15.9 8.68 14.18 9.64 12.4',
    ],
  },
  copy: {
    line: 'M15.5 16h2a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3h-6a3 3 0 0 0-3 3v2h-2a3 3 0 0 0-3 3v7a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3v-7a3 3 0 0 0-3-3',
    closing: 'M12.5 8h-4',
    fill: [box(3.5, 8, 12, 13, 3), 'M8.5 8V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-2v-5a3 3 0 0 0-3-3Z'],
  },
  create: {
    line: RING_BUT_QUARTER,
    closing: `M12.78 3.03${SCOOP}`,
    lines: ['M11.25 9v7.5M7.5 12.75H15'],
    fill: [`${RING_BUT_QUARTER}${SCOOP}Z`],
  },
  crop: { lines: [turn(HOOK, 12), turn(HOOK, 192)], fill: [turn(box(6.5, 6.5, 11, 11, 3), 12)] },
  crosshair: { orbit: circle(12, 12, 8), lines: QUARTERS.map((heading) => turn(NEEDLE, heading)), fill: [circle(12, 12, 8)] },
  crown: {
    line: 'M5.25 19C4.8 15 3.9 11 2.75 6.75 4.5 9.5 6.25 11.25 8.25 11.5c2-1 3.15-3.5 3.75-7 .6 3.5 1.75 6 3.75 7 2-.25 3.75-2 5.5-4.75C20.1 11 19.2 14.5 18.9 17c-.2 1.35-1 2-2.4 2H9',
    closing: 'M9 19H5.25',
    fill: ['M5.25 19C4.8 15 3.9 11 2.75 6.75 4.5 9.5 6.25 11.25 8.25 11.5c2-1 3.15-3.5 3.75-7 .6 3.5 1.75 6 3.75 7 2-.25 3.75-2 5.5-4.75C20.1 11 19.2 14.5 18.9 17c-.2 1.35-1 2-2.4 2Z'],
  },
};
