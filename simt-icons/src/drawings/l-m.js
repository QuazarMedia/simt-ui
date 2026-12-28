import { box, circle } from '../geometry.js';

export default {
  locate: { orbit: circle(12, 12, 6.5), lines: ['M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3', circle(12, 12, 2)] },
  map: {
    orbit: 'M15.3 5.95 19.6 4.05a1 1 0 0 1 1.4.92V17.4a1 1 0 0 1-.6.92L15.1 20.7 8.9 18 4.4 19.95A1 1 0 0 1 3 19.03V6.6a1 1 0 0 1 .6-.92L8.9 3.3Z',
    openAt: [16.96, 5.22],
    lines: ['M8.9 3.6V18M15.1 6.1v14.4'],
  },
  mic: { orbit: box(8.5, 3, 7, 11.5, 3.5), openAt: [14.07, 3.68], lines: ['M5 11.5a7 7 0 0 0 14 0M12 18.5v2.75'] },
  moon: { orbit: 'M20.2 14.4A8.6 8.6 0 1 1 9.6 3.8a6.9 6.9 0 0 0 10.6 10.6Z', openAt: [12.27, 20.67] },
};
