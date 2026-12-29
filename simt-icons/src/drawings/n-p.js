import { BLADE, SLASH, arc, barbs, box, circle, ellipse, ellipseArc, scale, turn } from '../geometry.js';

// The navigation blade is turned to the upper right.
const TILTED_BLADE = turn(BLADE, 45);

const NETWORK_NODES = [circle(12, 6, 3), circle(5.5, 17.75, 2.25), circle(18.5, 17.75, 2.25)];

const PAUSE_BARS = [box(6, 4.5, 4, 15, 1.8), box(14, 4.5, 4, 15, 1.8)];

const PLAY = 'M7 4Q12.75 9.6 20.5 12Q12.75 14.4 7 20Q8.75 12 7 4Z';

// A toe is an oval leaned away from the middle of the paw.
const toe = (cx, cy, rx, ry, lean) => turn(ellipse(cx, cy, rx, ry), lean, cx, cy);

// The phone's line comes round at the foot and turns inward as the home bar.
const PHONE = {
  line: 'M11.5 21.25h2.75A2.75 2.75 0 0 0 17 18.5v-13a2.75 2.75 0 0 0-2.75-2.75h-4.5A2.75 2.75 0 0 0 7 5.5v10.25c0 1.8 1.2 3 3 3h4',
  closing: 'M7 15.75v2.75a2.75 2.75 0 0 0 2.75 2.75h1.75',
  fill: [box(7, 2.75, 10, 18.5, 2.75)],
};

const lying = (d) => turn(d, -90);

// The push pin is drawn upright and then leaned over.
const leaned = (d) => turn(d, -45);

const PIN_HEAD =
  'M8.75 2.75h6.5a1.25 1.25 0 0 1 0 2.5h-.75c-.5 2-.25 3.25 1 4.25 1.4.8 2 1.85 2 3.2a.8.8 0 0 1-.8.8H7.3a.8.8 0 0 1-.8-.8c0-1.35.6-2.4 2-3.2 1.25-1 1.5-2.25 1-4.25h-.75a1.25 1.25 0 0 1 0-2.5Z';

// The two halves of a pin's outline, each from the middle of the head to the tip.
const PIN_RIGHT = 'M12 3a6.25 6.25 0 0 1 4.8 10.25C14.1 16.2 12.5 18.5 12 21.5';
const PIN_LEFT = 'c-.5-3-2.1-5.3-4.8-8.25A6.25 6.25 0 0 1 12 3';

// The place family shares one body, drawn out to a fine point: `place` with its spiral, the rest without.
const PIN = {
  line: 'M17.63 6.52c.4.82.62 1.74.62 2.73 0 1.55-.55 2.9-1.45 4C14.1 16.2 12.5 18.5 12 21.5c-.5-3-2.1-5.3-4.8-8.25A6.25 6.25 0 0 1 14.2 3.4',
  closing: arc(12, 9.25, 6.25, -69.4, -26),
  fill: [`${PIN_RIGHT}${PIN_LEFT}Z`],
};

const PLACE = {
  line: 'M10 10.1c.35.95 1.15 1.5 2.1 1.5 1.5 0 2.6-1.15 2.6-2.75C14.7 5.9 13.6 3 11.6 3a6.25 6.25 0 0 0-5.85 6.25c0 1.55.55 2.9 1.45 4C9.9 16.2 11.5 18.5 12 21.5c.5-3 2.1-5.3 4.8-8.25a6.25 6.25 0 0 0 1.45-4c0-.99-.22-1.91-.62-2.73',
  closing: 'M17.63 6.52A6.25 6.25 0 0 0 11.6 3',
  fill: PIN.fill,
};

// A pin of the family at another size, its tip moved to x,y.
const pinAt = (d, factor, x, y) => scale(d, factor, x - 12 * factor, y - 21.5 * factor);

const frontPin = (d) => pinAt(d, 0.8, 12, 21.75);
// Outlined in halves, so that nothing is left of the right one under the status dot: a single outline keeps its tip.
const smallPin = (x) => pinAt(`${PIN_RIGHT}M12 21.5${PIN_LEFT}`, 0.43, x, 10.2);

export default {
  navigation: { orbit: TILTED_BLADE, openAt: [9.5, 14.5] },
  'navigation-off': {
    lines: [
      SLASH,
      'M11.67 8.56C14.92 7.24 18.04 5.38 21.02 2.98C18.62 5.94 16.76 9.06 15.43 12.32',
      'M7.13 10.02Q5.09 10.52 2.98 10.76C8.99 11.59 12.41 15.01 13.24 21.02Q13.48 18.91 13.98 16.87',
    ],
  },
  network: {
    lines: ['M10.1 8.35C9.6 12.4 6 11.6 5.6 15.5M13.9 8.35c.5 4.05 4.1 3.25 4.5 7.15', ...NETWORK_NODES],
    fill: NETWORK_NODES,
  },
  nfc: { lines: [arc(5.75, 12, 4.25, -42, 42), arc(5.75, 12, 8.5, -42, 42), arc(5.75, 12, 12.75, -42, 42)], dots: [circle(5.75, 12, 1)] },
  note: {
    line: 'M12.5 21H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v12.1a2.9 2.9 0 1 1-2.9-2.9',
    closing: 'M12.5 21h4.6',
    lines: ['M8 7.5h8M8 11h4'],
    fill: ['M7 3h10a3 3 0 0 1 3 3v12.1a2.9 2.9 0 0 1-2.9 2.9H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z'],
  },
  orbit: {
    lines: [circle(12, 12, 2.5), ellipseArc(12, 12, 10, 5, -35, 17, 327), circle(19.6, 6.9, 1.9)],
    fill: [circle(12, 12, 2.5), circle(19.6, 6.9, 1.9)],
  },
  origin: {
    line: 'M12 12C12 11.25 13.5 10.82 14.25 12C15 13.18 14.36 15.75 12 16.5C9.64 17.25 6 15.53 5.25 12C4.5 8.47 7.29 3.75 12 3A9 9 0 1 1 4.21 7.5',
    closing: arc(12, 12, 9, 210, 270),
    dots: [circle(12, 12, 1)],
    fill: [circle(12, 12, 9)],
  },
  palette: {
    line: 'M11.5 21A9 9 0 0 1 12 3c5 0 9 3.35 9 7.9 0 4.2-2.4 7.35-5.25 7.35a2.75 2.75 0 1 1 2.6-3.65',
    closing: 'M15.75 18.25c-1.5 0-1.9 2.75-4.25 2.75',
    dots: [circle(7.25, 12.5, 1), circle(8.75, 8, 1), circle(13.75, 7, 1)],
    fill: ['M11.5 21A9 9 0 0 1 12 3c5 0 9 3.35 9 7.9 0 4.2-2.4 7.35-5.25 7.35-1.5 0-1.9 2.75-4.25 2.75Z'],
  },
  parking: {
    line: 'M12.5 17H17a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h2.25',
    closing: 'M9.25 17h3.25',
    lines: ['M9.25 21.5V7h3.5a3 3 0 0 1 0 6H9.25'],
    fill: [box(4, 3, 16, 14, 3)],
  },
  paste: {
    line: 'M7 4.5A2.5 2.5 0 0 0 5 7v11.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V7a2.5 2.5 0 0 0-2.5-2.5H15c0-1.25-1.25-2.25-3-2.25S9 3.25 9 4.5v1.25a1.5 1.5 0 0 0 1.5 1.5h3.25',
    closing: 'M7 4.5h2',
    lines: ['M8.75 12h6.5M8.75 16h4'],
    fill: [box(5, 4.5, 14, 16.5, 2.5)],
  },
  pause: { lines: PAUSE_BARS, fill: PAUSE_BARS },
  paw: {
    orbit:
      'M12 11.25c2.1 0 3.05 1.7 4.45 3.3 1.35 1.6 2.3 2.65 2 4.3-.35 1.95-2.3 2.55-3.85 1.85-1.6-.75-3.6-.75-5.2 0-1.55.7-3.5.1-3.85-1.85-.3-1.65.65-2.7 2-4.3 1.4-1.6 2.35-3.3 4.45-3.3Z',
    openAt: [15.8, 13.8],
    lines: [toe(4.5, 11.25, 1.6, 2.1, -28), toe(8.75, 5.5, 1.8, 2.5, -10), toe(15.25, 5.5, 1.8, 2.5, 10), toe(19.5, 11.25, 1.6, 2.1, 28)],
  },
  people: {
    line: 'M7.25 20.25H4.77a1.9 1.9 0 0 1-1.88-2.36c.4-1.68 1.64-2.92 3.48-3.64.84-.32.96-.96.48-1.6a3.68 3.68 0 1 1 4.8 0c-.48.64-.36 1.28.48 1.6 1.84.72 3.08 1.96 3.48 3.64a1.9 1.9 0 0 1-1.88 2.36h-2.48',
    closing: 'M7.25 20.25h4',
    lines: ['M14.4 4.9a3.68 3.68 0 0 1 3.55 6.35c-.48.64-.36 1.28.48 1.6 1.84.72 3.08 1.96 3.48 3.64a1.9 1.9 0 0 1-1.88 2.36'],
    fill: ['M4.77 20.25a1.9 1.9 0 0 1-1.88-2.36c.4-1.68 1.64-2.92 3.48-3.64.84-.32.96-.96.48-1.6a3.68 3.68 0 1 1 4.8 0c-.48.64-.36 1.28.48 1.6 1.84.72 3.08 1.96 3.48 3.64a1.9 1.9 0 0 1-1.88 2.36Z'],
  },
  phone: PHONE,
  'phone-landscape': { line: lying(PHONE.line), closing: lying(PHONE.closing), fill: PHONE.fill.map(lying) },
  'phone-ring': { ...PHONE, lines: ['M3.75 8.5q-2 3.5 0 7', 'M20.25 8.5q2 3.5 0 7'] },
  pin: {
    orbit: leaned(PIN_HEAD),
    openAt: [9.5, 11],
    lines: [leaned('M11.25 13.5c.55 2.5.75 5.25.75 8.5 0-3.25.2-6 .75-8.5')],
  },
  pizza: {
    line: 'M17.3 12.1C15.1 15 13.4 17.5 12 21.5 10 15.75 7.25 11.25 3.5 7.25 8.25 2.75 15.75 2.75 20.25 6.75c1.3 1.2.8 3.1-.8 3.1-1.2 0-1.8-1.2-1.1-2.2',
    closing: 'M17.3 12.1c.75-.8 1.45-1.55 2.15-2.25',
    lines: ['M6.75 10c3.2-1.85 6.4-1.95 9.25-.5'],
    dots: [circle(10.25, 12.75, 1), circle(13.25, 15, 1)],
    fill: ['M12 21.5C10 15.75 7.25 11.25 3.5 7.25 8.25 2.75 15.75 2.75 20.5 7.25 17 11.25 14 15.75 12 21.5Z'],
  },
  place: PLACE,
  'place-add': { ...PIN, lines: ['M12 6.75v5M9.5 9.25h5'] },
  'place-edit': { ...PIN, lines: ['M9.25 12l.6-2.2 3.7-3.7a1.13 1.13 0 0 1 1.6 1.6l-3.7 3.7Z'] },
  'place-off': {
    lines: [
      SLASH,
      'M7.76 4.65C8.89 3.61 10.39 3 12 3C14.42 3 16.63 4.4 17.66 6.6C18.69 8.8 18.35 11.39 16.8 13.25C16.73 13.33 16.66 13.41 16.59 13.48',
      'M13.82 16.93C12.89 18.4 12.29 19.83 12 21.5C11.5 18.5 9.9 16.2 7.2 13.25C6.16 12.01 5.66 10.45 5.77 8.88',
    ],
  },
  'place-question': { ...PIN, lines: ['M9.9 7.6a2.15 2.15 0 1 1 3.05 1.95c-.6.3-.95.75-.95 1.45'], dots: [circle(12, 13.25, 0.85)] },
  'place-share': { ...PIN, lines: ['M9.5 11.75 14 7.25', barbs(14.25, 7, -45, 3.5)] },
  'place-snap': {
    orbit: 'M12 5.5a4.5 4.5 0 0 1 3.45 7.4c-1.95 2.15-3.1 3.8-3.45 6.1-.35-2.3-1.5-3.95-3.45-6.1A4.5 4.5 0 0 1 12 5.5Z',
    lines: [circle(12, 10, 1.25), 'M2.75 9.5C2.75 5.25 5.25 2.75 9.5 2.75', 'M21.25 14.5c0 4.25-2.5 6.75-6.75 6.75'],
  },
  'place-wrong': { ...PIN, lines: ['M10 7.25l4 4M14 7.25l-4 4'] },
  places: {
    line: frontPin(PLACE.line),
    closing: frontPin(PLACE.closing),
    lines: [smallPin(4.9), smallPin(19.1)],
    fill: PLACE.fill.map(frontPin),
  },
  planet: {
    orbit: circle(12, 12, 6),
    lines: [ellipseArc(12, 12, 10.5, 3.6, -22, -61, 241)],
  },
  play: { orbit: PLAY, openAt: [13.25, 8.9] },
  'play-circle': {
    line: 'M20.34 8.63A9 9 0 1 1 12 3c-1.8 0-2.7 1.2-2.7 3.25v10c0 .9.8 1.3 1.5.9l6-4.2c.7-.5.7-1.4 0-1.9L9.3 6.5',
    closing: 'M20.34 8.63A9 9 0 0 0 12 3',
    fill: [circle(12, 12, 9)],
  },
  plus: { lines: ['M12 5v14M5 12h14'] },
  power: {
    line: 'M16.73 5.74A8.25 8.25 0 1 1 10.75 4.35C11.44 4.25 12 4.8 12 5.5V11.5',
    closing: arc(12, 12.5, 8.25, -98.7, -55),
    fill: [circle(12, 12.5, 8.25)],
  },
  progress: {
    lines: [arc(12, 12, 9, -90, 160)],
    dots: [circle(3.9, 10.6, 1), circle(6.5, 8, 0.85), circle(9.6, 7, 0.7)],
    fill: [circle(12, 12, 9)],
  },
};
