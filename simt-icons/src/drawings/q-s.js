import { box, circle, polygon, turn } from '../geometry.js';

const SHIELD = {
  orbit: 'M15.2 4.15 19 5.6a1 1 0 0 1 .65.94V11.5c0 4.6-3 7.9-7.65 9.5-4.65-1.6-7.65-4.9-7.65-9.5V6.54A1 1 0 0 1 5 5.6L11.65 3.1a1 1 0 0 1 .7 0Z',
  openAt: [16.89, 4.8],
};

const SCAN_FRAME =
  'M3.5 8V6A2.5 2.5 0 0 1 6 3.5h2M16 3.5h2A2.5 2.5 0 0 1 20.5 6v2M20.5 16v2a2.5 2.5 0 0 1-2.5 2.5h-2M8 20.5H6A2.5 2.5 0 0 1 3.5 18v-2';

const HEXAGON = Array.from({ length: 6 }, (_, corner) => {
  const angle = ((-90 + 60 * corner) * Math.PI) / 180;
  return [12 + 9.25 * Math.cos(angle), 12 + 9.25 * Math.sin(angle)];
});

// The satellite is drawn level and then turned to fly.
const tilted = (d) => turn(d, 45);

export default {
  route: {
    orbit: circle(18, 5.5, 2.75),
    openAt: [18.36, 2.72],
    lines: ['M8.6 18.5h7.65a3.25 3.25 0 0 0 0-6.5h-8.5a3.25 3.25 0 0 1 0-6.5h7.4', circle(6, 18.5, 2.5)],
  },
  satellite: {
    orbit: tilted(box(9.25, 8.75, 5.5, 6.5, 1.2)),
    openAt: [14.59, 9.99],
    lines: ['M7 12h2.25M14.75 12H17', box(1.25, 9.25, 5.75, 5.5, 0.9), box(17, 9.25, 5.75, 5.5, 0.9), 'M9 18.4a4.3 4.3 0 0 0 6 0'].map(tilted),
  },
  scan: { lines: [SCAN_FRAME] },
  'scan-text': { lines: [SCAN_FRAME, 'M8 9.25h8M8 12.5h8M8 15.75h4.5'] },
  search: { orbit: circle(10.5, 10.5, 7), openAt: [15.26, 5.36], lines: ['M15.7 15.7 20.5 20.5'] },
  send: {
    orbit: 'M20.6 3.4 14.9 20.1a.62.62 0 0 1-1.15.05l-2.95-6.85-6.95-3a.62.62 0 0 1 .05-1.15Z',
    openAt: [17.75, 11.75],
    lines: ['M20.6 3.4 10.8 13.3'],
    mirror: true,
  },
  settings: { orbit: polygon(HEXAGON, 2.6), openAt: [18.78, 6.84], lines: [circle(12, 12, 2.9)] },
  share: {
    orbit: circle(6, 12, 2.75),
    openAt: [7.27, 9.56],
    lines: ['M8.6 10.7l6.9-3.9M8.6 13.3l6.9 3.9', circle(18, 5.5, 2.5), circle(18, 18.5, 2.5)],
  },
  shield: SHIELD,
  'shield-check': { ...SHIELD, lines: ['M8.8 11.9l2.3 2.3 4.1-4.4'] },
  signal: {
    lines: ['M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4', 'M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14', circle(12, 12, 2)],
  },
  sparkle: {
    orbit: 'M12.9 8.7c1 1.55 2.6 2.4 5.1 2.8-4.3.9-6.1 2.7-7 7-.9-4.3-2.7-6.1-7-7 4.3-.9 6.1-2.7 7-7 .4 1.9 1 3.2 1.9 4.2Z',
    openAt: [14.95, 10.57],
    lines: ['M18.5 3.25v4M16.5 5.25h4'],
  },
};
