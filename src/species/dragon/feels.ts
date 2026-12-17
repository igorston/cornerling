import type { Climate, Reaction } from '../species';

type Feels = Record<Climate, Reaction>;
/** Como cada dragão vive cada clima. `Feels` exige os nove: ninguém fica sem reação. */
export const normal: Feels = {
  sun: { like: 1, steps: [['gaze', 1.4], ['wallow', 4.5], ['proud', 1.6]] },
  heat: { like: 0, at: 'bowl', steps: [['pant', 3.5, 'sweat'], ['lie', 5]] },
  cold: { like: 0, steps: [['shiver', 2.6], ['hide', 3.2], ['sit', 2]] },
  rain: { like: 0, steps: [['gaze', 1], ['taste', 3.2], ['shake', 1.4, 'splash']] },
  storm: { like: -1, steps: [['gaze', 12, 'bolt'], ['shiver', 1.2], ['hide', 4.5]] },
  snow: { like: 0, steps: [['gaze', 1.2], ['taste', 3], ['look', 2]] },
  wind: { like: 1, steps: [['bow', 1], ['glide', 5, 'hover'], ['proud', 1.2]] },
  fog: { like: 0, steps: [['look', 2], ['beg', 2.4], ['look', 2]] },
  spring: { like: 1, at: 'flower', steps: [['bow', 1.2], ['hop', 2.2], ['look', 2]] },
};
export const fire: Feels = {
  sun: { like: 1, steps: [['stretch', 1.6], ['lie', 6], ['proud', 1.5, 'smoke']] },
  heat: { like: 1, steps: [['proud', 2.4, 'smoke'], ['wallow', 4], ['proud', 1.5]] },
  cold: { like: 0, steps: [['shiver', 1.4], ['smoke', 2.6, 'smoke'], ['sit', 3]] },
  rain: { like: -1, steps: [['gaze', 1], ['inhale', 0.8], ['spit', 1.4, 'smoke'], ['angry', 2.4], ['sulk', 5]] },
  storm: { like: -1, steps: [['gaze', 1.2], ['hide', 3], ['angry', 2, 'smoke'], ['sulk', 4]] },
  snow: { like: 0, steps: [['shiver', 1.2], ['spit', 1.6, 'breathe'], ['lie', 5]] },
  wind: { like: 0, steps: [['inhale', 0.8], ['breathe', 1.4, 'breathe'], ['look', 1.6], ['sit', 2]] },
  fog: { like: 0, steps: [['look', 1.8], ['breathe', 1, 'breathe'], ['look', 2.2]] },
  spring: { like: 0, at: 'flower', steps: [['tidy', 2], ['inhale', 0.9], ['sneeze', 1.2, 'smoke'], ['scratch', 1.8]] },
};
export const ice: Feels = {
  sun: { like: 0, at: 'shade', steps: [['pant', 2.6], ['sit', 5]] },
  heat: { like: -1, at: 'bowl', steps: [['pant', 3.4, 'sweat'], ['bored', 6, 'sweat']] },
  cold: { like: 1, steps: [['proud', 2.4], ['smoke', 1.8, 'smoke'], ['hop', 1.6]] },
  rain: { like: 0, steps: [['gaze', 1.2], ['breathe', 0.9, 'breathe'], ['look', 2.2, 'chip']] },
  storm: { like: 0, steps: [['gaze', 12, 'bolt'], ['sit', 4]] },
  snow: { like: 1, steps: [['taste', 3], ['wallow', 4, 'flake'], ['shake', 1.4, 'flake']] },
  wind: { like: 0, steps: [['gaze', 1.6, 'flake'], ['proud', 2.4, 'flake']] },
  fog: { like: 0, steps: [['smoke', 2.4, 'smoke'], ['look', 2], ['tidy', 2]] },
  spring: { like: 0, at: 'flower', steps: [['tidy', 2], ['spit', 0.9, 'breathe'], ['proud', 1.8]] },
};
export const earth: Feels = {
  sun: { like: 1, steps: [['gaze', 4], ['sit', 4], ['proud', 1.4]] },
  heat: { like: 0, steps: [['pant', 1.8, 'sweat'], ['dig', 2.6, 'mud'], ['lie', 5]] },
  cold: { like: 0, steps: [['shiver', 1.4], ['yawn', 3], ['lie', 5, 'snooze']] },
  rain: { like: 1, at: 'puddle', steps: [['hop', 2, 'mud'], ['wallow', 3.6, 'mud'], ['shake', 1.4, 'mud']] },
  storm: { like: 0, steps: [['dig', 1.2, 'mud'], ['beg', 5]] },
  snow: { like: -1, at: 'flower', steps: [['shiver', 2], ['hide', 4.5], ['sulk', 4]] },
  wind: { like: -1, steps: [['shiver', 1], ['bow', 2.4], ['hide', 3], ['angry', 1.6]] },
  fog: { like: 1, steps: [['gaze', 2.4], ['sit', 4]] },
  spring: { like: 1, at: 'flower', steps: [['tidy', 1.8], ['wallow', 4, 'heart'], ['proud', 1.5]] },
};
export const thunder: Feels = {
  sun: { like: 0, steps: [['yawn', 2.6], ['lie', 5, 'snooze']] },
  heat: { like: 0, steps: [['pant', 1.8, 'sweat'], ['fan', 3.4], ['sit', 2]] },
  cold: { like: 0, steps: [['shiver', 1.6], ['tidy', 2.2, 'spark'], ['proud', 1.4]] },
  rain: { like: 1, at: 'puddle', steps: [['hop', 2.6, 'splash'], ['shake', 1.4, 'splash']] },
  storm: { like: 1, steps: [['gaze', 14, 'bolt'], ['hop', 1.6, 'spark'], ['summon', 2.4]] },
  snow: { like: 0, steps: [['run', 0.8], ['wallow', 1.8, 'flake'], ['shake', 1.4, 'flake'], ['look', 1.6]] },
  wind: { like: 1, steps: [['bow', 1], ['run', 2.6], ['hop', 1.6]] },
  fog: { like: -1, steps: [['shiver', 1.8, 'spark'], ['scratch', 2, 'spark'], ['angry', 2]] },
  spring: { like: 0, at: 'flower', steps: [['look', 2], ['hop', 1.6], ['sit', 3]] },
};
