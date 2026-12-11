import { livingPointer } from './living.js';

// The documents a token payload points at rather than carries: the measured
// contrast, the motion motifs, the component index and, from 2.5.0, the living
// layer. Each pointer names its address, when to fetch it and what it holds, so
// an agent reading one payload knows what it is missing and where to get it.
// The union and every part payload carry the same set, in this order.
export function documentPointers(spec, base, fetchWhen) {
  return {
    contrastPairs: {
      $ref: `${base}/contrast-pairs.json`,
      fetchWhen: fetchWhen.contrast,
      $description: 'Measured composited contrast per theme profile, with the guidance for each pair.',
    },
    motionMotifs: {
      $ref: `${base}/motion.json`,
      fetchWhen: fetchWhen.motion,
      $description:
        'The named choreographies a state change animates with, per tier and per platform, with the curve parity fixture.',
    },
    components: {
      $ref: `${base}/components.json`,
      fetchWhen: fetchWhen.components,
      $description:
        'The component index: which rules each component inherits, the theme roles and corner role it consumes, the states it can be in and the motif it moves with, sliced per platform part.',
    },
    ...livingPointer(spec, base),
  };
}
