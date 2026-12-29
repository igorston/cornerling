import type { Swap } from '../../art/px';
import type { Species } from '../species';
import * as feels from './feels';

/** Escamas sem cor, para os albinos: só a crista e as asas guardam um pouco do elemento. */
const PALE: Swap = { teal: 'silver', green: 'silver+white', lime: 'white', yellow: 'white+yellow' };

export const dragon: Species = {
  id: 'dragon',
  name: 'Dragão',
  about: 'Voa, sopra e muda o tempo. Pode nascer de cinco elementos.',
  stages: { baby: 'filhote', teen: 'jovem', adult: 'adulto' },
  build: {
    baby: { reach: 17, mouth: 27, tall: 48, stretch: 26 },
    teen: { reach: 20, mouth: 33, tall: 56, stretch: 32 },
    adult: { reach: 24, mouth: 39, tall: 64, stretch: 39 },
  },
  nap: 0,
  force: { baby: 1, teen: 1.4, adult: 2 },
  variants: {
    normal: { name: 'Normal', breath: 'flame', might: 1, needsDry: false, power: 'sun', night: 'fire', meal: 'roast', feels: feels.normal, swap: {}, marks: [],
      rares: { albino: { ...PALE, orange: 'orange+white', red: 'orange' }, shiny: { teal: 'navy+plum', green: 'blue+plum', lime: 'red+sky', orange: 'yellow', red: 'orange' } } },
    fire: {
      name: 'Fogo', breath: 'flame', might: 1.35, needsDry: true, power: 'heat', night: 'fire', meal: 'roast', feels: feels.fire,
      swap: { teal: 'plum', green: 'red', lime: 'orange', orange: 'yellow', red: 'orange' }, marks: [],
      rares: { albino: { ...PALE, orange: 'red+white', red: 'red' }, shiny: { teal: 'ink', green: 'dusk+ink', lime: 'dusk+red', orange: 'orange', red: 'red', yellow: 'orange+yellow' } },
    },
    ice: {
      name: 'Gelo', breath: 'frost', might: 1, needsDry: false, power: 'snow', night: 'crystal', meal: 'freeze', feels: feels.ice,
      swap: { teal: 'blue', green: 'sky', lime: 'cyan', orange: 'silver', red: 'slate', yellow: 'white' }, marks: [],
      rares: { albino: { ...PALE, orange: 'cyan+white', red: 'sky' }, shiny: { teal: 'teal', green: 'cyan+green', lime: 'cyan+white', orange: 'lime+white', red: 'green', yellow: 'white' } },
    },
    earth: {
      name: 'Terra', breath: 'dust', might: 1, needsDry: false, power: 'bloom', night: 'glow', meal: 'herbs', feels: feels.earth,
      swap: { teal: 'dusk', green: 'slate', lime: 'silver', orange: 'green', red: 'teal' }, marks: [],
      rares: { albino: { ...PALE, orange: 'green+white', red: 'green' }, shiny: { teal: 'plum', green: 'orange+red', lime: 'orange+yellow', orange: 'cyan', red: 'teal' } },
    },
    thunder: {
      name: 'Trovão', breath: 'zap', might: 1, needsDry: false, power: 'rain', night: 'fire', meal: 'toast', feels: feels.thunder,
      swap: { teal: 'orange', green: 'yellow', lime: 'white', orange: 'blue', red: 'navy', yellow: 'silver' }, marks: [],
      rares: { albino: { ...PALE, orange: 'blue+white', red: 'blue' }, shiny: { teal: 'ink+navy', green: 'navy', lime: 'blue', orange: 'yellow', red: 'orange' } },
    },
  },
  tempers: {
    calm: { face: 'head', name: 'calmo', food: 1, energy: 1, fun: 0.85, patience: 1.25, likes: { sit: 1.6, look: 1.3 }, swing: 0.6, touch: { best: 'head', worst: null, after: 'gaze' }, idles: ['dream'], cares: { food: 1, water: 1, energy: 1, fun: 1, treats: 1 } },
    playful: { face: 'head-happy', name: 'brincalhão', food: 1, energy: 1.1, fun: 1.25, patience: 1.1, likes: { glide: 2, walk: 1.3 }, swing: 1.2, touch: { best: 'belly', worst: null, after: 'bow' }, idles: ['wiggle', 'gnat'], cares: { food: 1, water: 1, energy: 1, fun: 2.2, treats: 1 } },
    greedy: { face: 'head-tongue', name: 'guloso', food: 1.25, energy: 1, fun: 1, patience: 1, likes: { count: 2, hoard: 2, express: 1.2 }, swing: 1, touch: { best: 'belly', worst: 'tail', after: 'lick' }, idles: ['crave'], cares: { food: 2.2, water: 1, energy: 1, fun: 1, treats: 1.8 } },
    sleepy: { face: 'head-sleepy', name: 'dorminhoco', food: 0.9, energy: 1.25, fun: 0.8, patience: 1, likes: { sit: 2, express: 1.5, walk: 0.6 }, swing: 0.8, touch: { best: 'back', worst: 'tail', after: 'doze' }, idles: ['drowsy', 'doze'], cares: { food: 1, water: 1, energy: 2.2, fun: 1, treats: 1 } },
    hot: { face: 'head-angry', name: 'esquentado', food: 1.1, energy: 1, fun: 1.1, patience: 0.65, likes: { smoke: 3, sneeze: 2, walk: 1.3 }, swing: 1.5, touch: { best: 'back', worst: 'belly', after: 'proud' }, idles: ['tap'], cares: { food: 1, water: 1, energy: 1, fun: 1, treats: 1 } },
  },
  first: { element: 'normal', temper: 'calm' },
  sizes: [0.93, 1, 1, 1.07],
  moves: 'fly',
  holds: true,
  swims: false,
  family: 'egg',
  diet: 'hunt',
  habits: [],
  food: 'thing/meat-raw',
  dens: [
    { name: 'Toca de pedra', light: null },
    { name: 'Gruta de cristal', light: { x: 0, y: 50, size: 0.7, color: 0x73eff7 } },
    { name: 'Torre do tesouro', light: { x: 17, y: 46, size: 0.55, color: 0xffcd75 } },
  ],
  say: {
    scorch: 'Ele perdeu a paciência e soprou na barra. Os botões vão se recuperar aos poucos.',
    left: 'O adulto voou para o horizonte. Dê um nome ao filhote na Ficha.',
    weather: 'Ele abriu as asas e mudou o tempo.',
  },
  places: [
    'sobrevoando a Chapada Diamantina', 'dormindo nas dunas dos Lençóis Maranhenses', 'tomando banho nas Cataratas do Iguaçu', 'pescando no Pantanal',
    'no alto do Pico da Neblina', 'passeando por Ouro Preto', 'brincando nas ondas de Fernando de Noronha', 'comendo pão de queijo na Serra da Canastra',
    'entre as araucárias da Serra Gaúcha', 'descansando no Jalapão', 'seguindo um barco no rio Amazonas', 'tomando sol no Pão de Açúcar',
  ],
};
