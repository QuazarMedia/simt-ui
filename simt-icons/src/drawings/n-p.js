import { circle, ellipseArc } from '../geometry.js';

export default {
  people: {
    orbit: circle(9, 8.25, 3.6),
    openAt: [12.01, 6.27],
    lines: ['M2.75 19.75a6.25 6.25 0 0 1 12.5 0', 'M15.6 4.9a3.6 3.6 0 0 1 0 6.7M17.6 14.2a6.25 6.25 0 0 1 3.65 5.55'],
  },
  place: {
    orbit: 'M16.4 4.75a6.75 6.75 0 0 1 2.35 5.15c0 3.5-2.75 6.9-6.05 10.8a.95.95 0 0 1-1.4 0C8 16.8 5.25 13.4 5.25 9.9A6.75 6.75 0 0 1 16.4 4.75Z',
    lines: [circle(12, 9.9, 2.4)],
  },
  planet: { orbit: circle(12, 12, 5.5), lines: [ellipseArc(12, 12, 10.25, 3.1, -24, -52, 232)] },
};
