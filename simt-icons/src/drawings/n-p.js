import { arc, box, circle, ellipse, ellipseArc, polygon, turn } from '../geometry.js';

// The notched arrowhead is drawn pointing up and then turned to the upper right.
const ARROWHEAD = turn(
  polygon(
    [
      [12, 3],
      [18.5, 19],
      [12, 15.5],
      [5.5, 19],
    ],
    0.9,
  ),
  45,
);

const PHONE = box(7, 2.75, 10, 18.5, 2.75);

// The tree's root and its two leaves.
const NODES = [box(9, 3, 6, 5.5, 1.5), box(2.75, 15.5, 6, 5.5, 1.5), box(15.25, 15.5, 6, 5.5, 1.5)];

const SUN = circle(12, 12, 2.5);
const BODY = circle(3.81, 17.74, 1.9);

// The pin of the place family, and the circle a family mark takes the place of.
const PIN =
  'M16.4 4.75a6.75 6.75 0 0 1 2.35 5.15c0 3.5-2.75 6.9-6.05 10.8a.95.95 0 0 1-1.4 0C8 16.8 5.25 13.4 5.25 9.9A6.75 6.75 0 0 1 16.4 4.75Z';
const PIN_EYE = circle(12, 9.9, 2.4);

// The push pin is drawn upright and then leaned over.
const leaned = (d) => turn(d, -45);

export default {
  navigation: { orbit: ARROWHEAD, openAt: [10.4, 9] },
  'navigation-off': {
    lines: [
      'M4 4 20 20',
      'M13.7 16.67 11.99 20.72C11.76 21.27 11.56 21.26 11.39 20.68L9.78 15.34C9.61 14.76 9.24 14.39 8.66 14.22L3.32 12.61C2.74 12.44 2.73 12.24 3.28 12.01L7.32 10.3',
      'M11.51 8.53 17.54 5.98C18.09 5.75 18.25 5.91 18.02 6.46L15.47 12.5',
    ],
  },
  network: {
    lines: [NODES[0], 'M12 8.5V12M5.75 15.5V13.5A1.5 1.5 0 0 1 7.25 12h9.5a1.5 1.5 0 0 1 1.5 1.5v2', NODES[1], NODES[2]],
    fill: NODES,
  },
  nfc: { lines: [arc(4, 12, 4, -43, 43), arc(4, 12, 8.5, -43, 43), arc(4, 12, 13, -43, 43)] },
  note: {
    orbit: 'M6.5 3.5h11a3 3 0 0 1 3 3V14L14 20.5H6.5a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3Z',
    lines: ['M14 20.5V16a2 2 0 0 1 2-2h4.5', 'M8 8.75h8M8 12.5h3.5'],
  },
  orbit: { lines: [SUN, ellipseArc(12, 12, 10, 5.5, -35, 200, 520), BODY], fill: [SUN, BODY] },
  origin: { orbit: circle(12, 12, 9), lines: [circle(12, 12, 3)] },
  palette: {
    orbit: 'M12 3a9 9 0 0 0 0 18c1.3 0 2-.85 2-1.85 0-.6-.25-1-.55-1.4-.3-.4-.55-.8-.55-1.35 0-1.05.85-1.9 1.9-1.9h2.2c2.3 0 4-1.7 4-3.9C21 6.45 16.95 3 12 3Z',
    dots: [circle(7.5, 12.25, 1), circle(9.25, 8, 1), circle(14, 7.25, 1)],
  },
  parking: { orbit: box(3.5, 3.5, 17, 17, 3), lines: ['M9.5 17V7.25h3.25a3.125 3.125 0 0 1 0 6.25H9.5'] },
  paste: {
    orbit: 'M15 4.5h1.5A2.5 2.5 0 0 1 19 7v11.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18.5V7a2.5 2.5 0 0 1 2.5-2.5H9v.75a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1Z',
    lines: ['M9 4.5v-.75a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v.75', 'M8.75 11.5h6.5M8.75 15.5h4'],
  },
  pause: { lines: [box(6, 4.5, 4, 15, 1.5), box(14, 4.5, 4, 15, 1.5)], fill: [box(6, 4.5, 4, 15, 1.5), box(14, 4.5, 4, 15, 1.5)] },
  paw: {
    orbit: 'M12 12c1.9 0 3.1 1.5 4.3 3 1 1.2 1.8 2.2 1.5 3.6-.3 1.4-1.5 2.1-2.9 2-1.1-.1-1.8-.6-2.9-.6s-1.8.5-2.9.6c-1.4.1-2.6-.6-2.9-2-.3-1.4.5-2.4 1.5-3.6 1.2-1.5 2.4-3 4.3-3Z',
    openAt: [14.6, 13],
    lines: [ellipse(4.5, 11.25, 1.7, 2.1), ellipse(8.75, 5.75, 1.8, 2.3), ellipse(15.25, 5.75, 1.8, 2.3), ellipse(19.5, 11.25, 1.7, 2.1)],
  },
  people: {
    orbit: circle(9, 8.25, 3.6),
    openAt: [12.01, 6.27],
    lines: ['M2.75 19.75a6.25 6.25 0 0 1 12.5 0', 'M15.6 4.9a3.6 3.6 0 0 1 0 6.7M17.6 14.2a6.25 6.25 0 0 1 3.65 5.55'],
  },
  phone: { orbit: PHONE, lines: ['M10.5 18h3'] },
  'phone-landscape': { orbit: turn(PHONE, -90), lines: ['M18 10.5v3'] },
  'phone-ring': { orbit: PHONE, lines: ['M10.5 18h3', 'M3.75 8.5a7.5 7.5 0 0 0 0 7', 'M20.25 8.5a7.5 7.5 0 0 1 0 7'] },
  pin: {
    orbit: leaned(
      'M9 3h6a1.25 1.25 0 0 1 0 2.5h-.5L15 12c2 .8 3.25 2.2 3.25 4.25H5.75c0-2.05 1.25-3.45 3.25-4.25l.5-6.5H9A1.25 1.25 0 0 1 9 3Z',
    ),
    openAt: [11.82, 7.93],
    lines: [leaned('M12 16.25v5.5')],
  },
  pizza: {
    orbit: 'M3.5 6.5c5.2-4 11.8-4 17 0L12.7 20.55a.8.8 0 0 1-1.4 0Z',
    openAt: [15.5, 3.9],
    lines: ['M5.4 9.9c4.1-2.7 9.1-2.7 13.2 0'],
    dots: [circle(10, 11.75, 1), circle(13, 15, 1)],
  },
  place: {
    orbit: PIN,
    lines: [PIN_EYE],
  },
  'place-add': { orbit: PIN, lines: ['M12 7.4v5M9.5 9.9h5'] },
  'place-edit': { orbit: PIN, lines: ['M9.5 12.4l.45-1.95 3.3-3.3a1.06 1.06 0 0 1 1.5 1.5l-3.3 3.3Z'] },
  'place-off': {
    lines: [
      'M4 4 20 20',
      'M16.4 4.75C17.9 6.04 18.76 7.92 18.75 9.9C18.75 11.41 18.24 12.9 17.39 14.42M14.97 17.94C14.27 18.84 13.5 19.75 12.7 20.7C12.52 20.9 12.27 21.01 12 21.01C11.73 21.01 11.48 20.9 11.3 20.7C8 16.8 5.25 13.4 5.25 9.9C5.25 9.38 5.3 8.88 5.41 8.39',
      'M7.67 4.69C8.12 4.32 8.62 3.99 9.17 3.74C11.57 2.63 14.4 3.03 16.4 4.75',
    ],
  },
  'place-question': { orbit: PIN, lines: ['M10.1 8.4a1.9 1.9 0 1 1 2.65 1.75c-.5.22-.75.6-.75 1.1v.15'], dots: [circle(12, 13.6, 0.75)] },
  'place-share': { orbit: PIN, lines: ['M9.75 12.15 14 7.9M10.75 7.65h3.5v3.5'] },
  'place-snap': {
    orbit: 'M15.6 7.4a5 5 0 0 1 1.4 3.5c0 2.6-2 4.9-4.45 7.7a.73.73 0 0 1-1.1 0C9 15.8 7 13.5 7 10.9a5 5 0 0 1 8.6-3.5Z',
    lines: [circle(12, 10.9, 1.5), 'M3.5 7V5.5a2 2 0 0 1 2-2H7M17 3.5h1.5a2 2 0 0 1 2 2V7M20.5 17v1.5a2 2 0 0 1-2 2H17M7 20.5H5.5a2 2 0 0 1-2-2V17'],
  },
  'place-wrong': { orbit: PIN, lines: ['M10.1 8l3.8 3.8M13.9 8l-3.8 3.8'] },
  planet: { orbit: circle(12, 12, 5.5), lines: [ellipseArc(12, 12, 10.25, 3.1, -24, -52, 232)] },
  play: {
    orbit: polygon(
      [
        [7, 3.75],
        [20.5, 12],
        [7, 20.25],
      ],
      1.8,
    ),
    openAt: [13.75, 7.87],
  },
  'play-circle': {
    orbit: circle(12, 12, 9),
    lines: [
      polygon(
        [
          [9.75, 8],
          [16.25, 12],
          [9.75, 16],
        ],
        1,
      ),
    ],
  },
  plus: { lines: ['M12 5v14M5 12h14'] },
  power: { lines: [arc(12, 12.75, 8.25, -55, 235), 'M12 2.75v8.5'] },
  progress: { lines: [arc(12, 12, 9, -90, 150), arc(12, 12, 9, 175, 197), arc(12, 12, 9, 222, 244)], fill: [circle(12, 12, 9)] },
};
