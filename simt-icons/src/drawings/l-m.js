import { arc, box, circle, polygon, turn } from '../geometry.js';

// A chain link is drawn level and then turned to climb.
const climbing = (d) => turn(d, -45);
const LINK_ENDS = ['M9.75 8.5H7a3.5 3.5 0 0 0 0 7h2.75', 'M14.25 8.5H17a3.5 3.5 0 0 1 0 7h-2.75'].map(climbing);
const LINK = [...LINK_ENDS, climbing('M8.25 12h7.5')];

const LOCATE_RING = circle(12, 12, 6.5);
const LOCATE_TICKS = 'M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3';

// The one stroke of every -off icon.
const SLASH = 'M4 4 20 20';

const LOCK_BODY = { orbit: box(5, 10.5, 14, 10.5, 3), openAt: [19, 16.5] };
const KEYHOLE = 'M12 14.75v2';

const SCREEN = { orbit: box(2.5, 4, 19, 13, 2.75), openAt: [17.5, 4] };
const STAND = 'M12 17v3.5M8 20.5h8';

const NOTES = [circle(6.5, 17.75, 2.75), circle(17.5, 15.75, 2.75)];

export default {
  landmark: {
    orbit: polygon([[3, 8.75], [12, 3], [21, 8.75]], 0.9),
    openAt: [16.5, 5.9],
    lines: ['M6 12.25v5M12 12.25v5M18 12.25v5', 'M3 20.75h18'],
  },
  languages: {
    lines: [
      'M2.5 18 6.5 6.5l4 11.5M4.05 13.75h4.9',
      'M19 8.75c-1.25-1.25-3.5-.5-3.5 1.25 0 1.5 1.75 2 4.25 1.25C15.5 12.25 13 14.25 13 16.75c0 3.75 5 4.5 8.5 1.75',
    ],
  },
  layers: {
    orbit: polygon([[12, 3], [21.25, 7.75], [12, 12.5], [2.75, 7.75]], 1),
    openAt: [16.6, 5.4],
    lines: ['M2.75 12.25 12 17l9.25-4.75', 'M2.75 16.5 12 21.25l9.25-4.75'],
  },
  lightbulb: {
    orbit: 'M9.25 15.75c0-2.5-3.5-3.25-3.5-7a6.25 6.25 0 0 1 12.5 0c0 3.75-3.5 4.5-3.5 7Z',
    lines: ['M9.5 18.75h5', 'M10.75 21.5h2.5'],
  },
  lighthouse: {
    orbit: polygon([[7.5, 21], [9.5, 11], [14.5, 11], [16.5, 21]], 0.7),
    openAt: [15.7, 17],
    lines: ['M8 11h8', 'M9.75 11V7.25L12 4.5l2.25 2.75V11', 'M6.5 7.25 2.5 5.75M17.5 7.25l4-1.5'],
  },
  link: { lines: LINK },
  'link-add': { lines: [...LINK, 'M18.5 16v5M16 18.5h5'] },
  'link-off': { lines: [...LINK_ENDS, SLASH] },
  list: {
    lines: ['M9 6h11.5M9 12h11.5M9 18h11.5'],
    dots: [circle(4.25, 6, 1), circle(4.25, 12, 1), circle(4.25, 18, 1)],
  },
  'list-check': { lines: ['M3.5 6h17M3.5 11.75h17M3.5 17.5h7', 'M13.75 17.5l2.5 2.5 4.5-4.75'] },
  loader: { lines: [arc(12, 12, 9, 0, 270)] },
  locate: { orbit: LOCATE_RING, lines: [LOCATE_TICKS, circle(12, 12, 2)] },
  // The ring is the locate ring, broken where the slash crosses it.
  'locate-off': { lines: [arc(12, 12, 6.5, 66, 204), arc(12, 12, 6.5, 246, 24), LOCATE_TICKS, SLASH] },
  'locate-search': { orbit: LOCATE_RING, lines: [LOCATE_TICKS] },
  lock: { ...LOCK_BODY, lines: ['M8 10.5V7a4 4 0 0 1 8 0v3.5', KEYHOLE] },
  'lock-open': { ...LOCK_BODY, lines: ['M8 10.5V7a4 4 0 0 1 7.75-1.4', KEYHOLE] },
  login: {
    lines: ['M14 3.5h3.5A2.5 2.5 0 0 1 20 6v12a2.5 2.5 0 0 1-2.5 2.5H14', 'M3.5 12h11M11 8.5l3.5 3.5-3.5 3.5'],
    mirror: true,
  },
  logout: {
    lines: ['M10 3.5H6.5A2.5 2.5 0 0 0 4 6v12a2.5 2.5 0 0 0 2.5 2.5H10', 'M9.5 12h11M17 8.5l3.5 3.5-3.5 3.5'],
    mirror: true,
  },
  mail: {
    orbit: box(2.5, 5, 19, 14, 3),
    openAt: [17.5, 5],
    lines: ['M6.5 9.25l4.6 3.3a1.55 1.55 0 0 0 1.8 0l4.6-3.3'],
  },
  map: {
    orbit: 'M15.3 5.95 19.6 4.05a1 1 0 0 1 1.4.92V17.4a1 1 0 0 1-.6.92L15.1 20.7 8.9 18 4.4 19.95A1 1 0 0 1 3 19.03V6.6a1 1 0 0 1 .6-.92L8.9 3.3Z',
    openAt: [16.96, 5.22],
    lines: ['M8.9 3.6V18M15.1 6.1v14.4'],
  },
  'map-place': {
    lines: [
      'M12 12.25C9.75 9.9 8.5 8.1 8.5 6.25a3.5 3.5 0 0 1 7 0c0 1.85-1.25 3.65-3.5 6Z',
      'M6 11.75 3 13v8l6-2.5 6 2.5 6-2.5V11.75l-2.75 1.15',
      'M9 14v4.5M15 14v7',
    ],
    dots: [circle(12, 6.25, 1)],
  },
  measure: {
    orbit: box(2.75, 4.5, 12, 12, 3.5),
    openAt: [11.25, 4.5],
    lines: [circle(8.75, 10.5, 2), 'M10.5 16.5h11M21.5 14.25v4.5', 'M15 16.5v2.25M18.25 16.5v2.25'],
  },
  megaphone: {
    orbit: polygon([[3.25, 8.75], [8, 8.75], [17, 4], [17, 18.5], [8, 13.75], [3.25, 13.75]], 0.9),
    openAt: [17, 8.5],
    lines: ['M6.5 14v4.75a1.75 1.75 0 0 0 3.5 0V15', 'M20.5 9.25v4'],
  },
  menu: { lines: ['M4 6h16M4 12h16M4 18h16'] },
  merge: {
    lines: ['M5.5 20.5c0-4.75 6.5-4.75 6.5-10V3.75', 'M18.5 20.5c0-4.75-6.5-4.75-6.5-10', 'M8 7.5l4-4 4 4'],
  },
  mic: { orbit: box(8.5, 3, 7, 11.5, 3.5), openAt: [14.07, 3.68], lines: ['M5 11.5a7 7 0 0 0 14 0M12 18.5v2.75'] },
  minus: { lines: ['M5 12h14'] },
  monitor: { ...SCREEN, lines: [STAND] },
  'monitor-up': { ...SCREEN, lines: [STAND, 'M12 13.75v-6.5M9 10.25l3-3 3 3'] },
  moon: { orbit: 'M20.2 14.4A8.6 8.6 0 1 1 9.6 3.8a6.9 6.9 0 0 0 10.6 10.6Z', openAt: [12.27, 20.67] },
  more: { lines: [circle(12, 5, 0.75), circle(12, 12, 0.75), circle(12, 19, 0.75)] },
  mosque: {
    orbit: 'M9.5 20.75v-7.25c0-3.75 4.25-4 6-6.5 1.75 2.5 6 2.75 6 6.5v7.25Z',
    openAt: [21.5, 16],
    lines: [
      'M13.75 20.75v-2.5a1.75 1.75 0 0 1 3.5 0v2.5',
      arc(15.5, 3.5, 1.5, 15, 295),
      'M3 20.75V9c0-1.75 1.25-2.75 1.75-4.75C5.25 6.25 6.5 7.25 6.5 9v11.75',
    ],
  },
  mountain: {
    orbit: polygon([[2.25, 19.5], [9, 5.5], [13.75, 14], [16.25, 10.25], [21.75, 19.5]], 0.9),
    openAt: [19, 14.9],
  },
  move: {
    lines: ['M12 3v18M3 12h18', 'M9.25 5.75 12 3l2.75 2.75M9.25 18.25 12 21l2.75-2.75', 'M5.75 9.25 3 12l2.75 2.75M18.25 9.25 21 12l-2.75 2.75'],
  },
  music: {
    lines: ['M9.25 17.75V5.5l11-2.25v12.5', ...NOTES],
    fill: NOTES,
  },
};
