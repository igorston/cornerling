import type { Climate, Reaction } from '../species';

/**
 * Como a capivara vive cada clima. Ela não tem poder sobre o tempo: o que detesta, só aguenta.
 * Ama a chuva e a água, gosta de sol, e treme na neve.
 */
export const capybara: Record<Climate, Reaction> = {
  sun: { like: 1, steps: [['stretch', 1.6], ['lie', 6], ['proud', 1.4]] },
  heat: { like: 0, at: 'shade', steps: [['pant', 2.6, 'sweat'], ['lie', 6]] },
  cold: { like: 0, steps: [['shiver', 2.4], ['lie', 4]] },
  rain: { like: 1, at: 'puddle', steps: [['hop', 1.2, 'splash'], ['wallow', 5, 'mud'], ['shake', 1.4, 'splash']] },
  storm: { like: -1, steps: [['gaze', 12, 'bolt'], ['shiver', 1.2], ['hide', 4.5]] },
  snow: { like: -1, steps: [['shiver', 2.6], ['taste', 2, 'flake'], ['hide', 4]] },
  wind: { like: 0, steps: [['look', 2], ['sit', 3]] },
  fog: { like: 0, steps: [['look', 2], ['beg', 2.4], ['look', 2]] },
  spring: { like: 1, at: 'flower', steps: [['bow', 1.2], ['taste', 2.4], ['hop', 1.6]] },
};
