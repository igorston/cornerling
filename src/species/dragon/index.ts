import type { Species } from '../species';

export const dragon: Species = {
  id: 'dragon',
  name: 'Dragãozinho',
  stages: { baby: 'filhote', teen: 'jovem', adult: 'adulto' },
  build: {
    baby: { reach: 17, mouth: 27, tall: 48 },
    teen: { reach: 20, mouth: 33, tall: 56 },
    adult: { reach: 24, mouth: 39, tall: 64 },
  },
  variants: {
    normal: { name: 'Normal', breath: 'flame', cooks: true, swap: {} },
    fire: { name: 'Fogo', breath: 'flame', cooks: true, big: true, swap: { teal: 'plum', green: 'red', lime: 'orange', orange: 'yellow', red: 'orange' } },
    ice: { name: 'Gelo', breath: 'frost', weather: 'snow', swap: { teal: 'blue', green: 'sky', lime: 'cyan', orange: 'silver', red: 'slate', yellow: 'white' } },
    earth: { name: 'Terra', breath: 'dust', weather: 'bloom', swap: { teal: 'dusk', green: 'slate', lime: 'silver', orange: 'green', red: 'teal' } },
    thunder: { name: 'Trovão', breath: 'zap', weather: 'rain', swap: { teal: 'orange', green: 'yellow', lime: 'white', orange: 'blue', red: 'navy', yellow: 'silver' } },
  },
  tempers: {
    calm: { name: 'calmo', food: 1, energy: 1, fun: 0.85, patience: 1.25, likes: { sit: 1.6, look: 1.3 } },
    playful: { name: 'brincalhão', food: 1, energy: 1.1, fun: 1.25, patience: 1.1, likes: { glide: 2, walk: 1.3, trick: 1.6 } },
    greedy: { name: 'guloso', food: 1.25, energy: 1, fun: 1, patience: 1, likes: { count: 2, hoard: 2, express: 1.2 } },
    sleepy: { name: 'dorminhoco', food: 0.9, energy: 1.25, fun: 0.8, patience: 1, likes: { sit: 2, express: 1.5, walk: 0.6 } },
    hot: { name: 'esquentado', food: 1.1, energy: 1, fun: 1.1, patience: 0.65, likes: { smoke: 3, sneeze: 2, walk: 1.3 } },
  },
  first: { element: 'normal', temper: 'calm' },
  sizes: [0.93, 1, 1, 1.07],
  tricks: [
    { id: 'spin', name: 'Girar', from: 'baby' },
    { id: 'paw', name: 'Dar a pata', from: 'baby' },
    { id: 'roll', name: 'Rolar', from: 'baby' },
    { id: 'flip', name: 'Cambalhota no ar', from: 'teen' },
  ],
};
