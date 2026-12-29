import type { Climate, Reaction } from '../species';

/**
 * Como o cachorro vive cada clima. Ele não tem poder sobre o tempo: o que detesta, só aguenta.
 * Ama o vento, a neve e um dia fresco; foge do calor e da tempestade.
 */
export const dog: Record<Climate, Reaction> = {
  sun: { like: 1, steps: [['stretch', 1.6], ['roll', 3], ['lie', 5]] },
  heat: { like: -1, at: 'shade', steps: [['pant', 3.4, 'sweat'], ['lie', 5], ['pant', 2.4]] },
  cold: { like: 0, steps: [['shiver', 1.8], ['shake', 1.2], ['lie', 4]] },
  rain: { like: 0, at: 'puddle', steps: [['hop', 1.2, 'splash'], ['shake', 1.6, 'splash'], ['look', 2]] },
  storm: { like: -1, steps: [['gaze', 12, 'bolt'], ['shiver', 1.6], ['hide', 5]] },
  snow: { like: 1, steps: [['taste', 2, 'flake'], ['bow', 1.4], ['dig', 1.8], ['hop', 1.6]] },
  wind: { like: 1, steps: [['proud', 2.4], ['look', 2], ['bow', 1.2]] },
  fog: { like: 0, steps: [['look', 2.4], ['beg', 2], ['look', 2]] },
  spring: { like: 1, at: 'flower', steps: [['taste', 2.2], ['wiggle', 1.6], ['hop', 1.4]] },
};
