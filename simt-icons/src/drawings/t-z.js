import { box, circle } from '../geometry.js';

export default {
  terminal: { orbit: box(3, 4.5, 18, 15, 3), openAt: [17.3, 4.5], lines: ['M7.25 9.25l3 2.75-3 2.75', 'M12.75 14.9h3.75'] },
  // The orbit's closing edge is the middle of the lid; the lines add its ends.
  trash: {
    orbit: 'M18 6.75l-.8 11.75a2.25 2.25 0 0 1-2.25 2.1h-5.9a2.25 2.25 0 0 1-2.25-2.1L6 6.75Z',
    openAt: [17.47, 14.53],
    lines: ['M4 6.75h2M18 6.75h2', 'M9 6.75V5a1.75 1.75 0 0 1 1.75-1.75h2.5A1.75 1.75 0 0 1 15 5v1.75', 'M10.25 11v5.5M13.75 11v5.5'],
  },
  tune: { orbit: circle(15, 7.5, 2.6), openAt: [14.96, 4.84], lines: ['M4 7.5h8.3M17.7 7.5H20M4 16.5h2.3M11.7 16.5H20', circle(9, 16.5, 2.6)] },
  user: { orbit: circle(12, 8, 4), openAt: [15.25, 5.62], lines: ['M4.5 20.5a7.5 7.5 0 0 1 15 0'] },
};
