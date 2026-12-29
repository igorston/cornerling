import type { Species, Variant } from '../species';
import { capybara as feels } from './feels';
import type { Mark } from './marks';

/** O que toda pelagem tem em comum: a capivara não sopra, não muda o tempo e não acende nada. */
const plain: Omit<Variant, 'name' | 'swap' | 'marks'> = {
  breath: null, might: 0, needsDry: false, power: null, night: null, meal: null, feels,
  rares: { albino: { orange: 'white', red: 'orange+white', yellow: 'white', plum: 'red+white' }, shiny: { orange: 'silver+sky', red: 'blue+slate', yellow: 'cyan+white', plum: 'navy' } },
};

/** A capivara: anda, pasta, precisa de par para ter filhote e não tem poderes. Cinco pelagens naturais. */
export const capybara: Species = {
  id: 'capybara',
  name: 'Capivara',
  about: 'Tranquila: pasta, nada na lagoa e forma família.',
  stages: { baby: 'filhote', teen: 'jovem', adult: 'adult{o|a}' },
  build: {
    baby: { reach: 22, mouth: 12, tall: 24, stretch: 22 },
    teen: { reach: 27, mouth: 15, tall: 29, stretch: 27 },
    adult: { reach: 33, mouth: 18, tall: 35, stretch: 33 },
  },
  nap: 0.28,
  force: { baby: 1, teen: 1.2, adult: 1.5 },
  variants: {
    // A primeira pelagem guarda o nome antigo, para nenhum pet salvo mudar.
    capybara: { ...plain, name: 'Castanha', swap: {}, marks: [] },
    golden: { ...plain, name: 'Dourada', swap: { red: 'orange', orange: 'orange+yellow', yellow: 'white+yellow', plum: 'red' }, marks: ['muzzle'] satisfies Mark[] },
    dark: { ...plain, name: 'Escura', swap: { orange: 'ink+orange', red: 'ink+red', yellow: 'dusk+yellow', plum: 'ink' }, marks: ['paws'] satisfies Mark[] },
    grey: { ...plain, name: 'Acinzentada', swap: { orange: 'orange+slate', red: 'ink+orange', yellow: 'silver+yellow', plum: 'dusk' }, marks: ['stripe'] satisfies Mark[] },
    patched: { ...plain, name: 'Malhada', swap: {}, marks: ['patches', 'muzzle'] satisfies Mark[] },
  },
  tempers: {
    calm: { face: 'head', name: 'calm{o|a}', food: 1, energy: 1, fun: 0.85, patience: 1.3, likes: { sit: 1.8, look: 1.3, shade: 1.5 }, swing: 0.6, touch: { best: 'head', worst: null, after: 'gaze' }, idles: ['dream'], cares: { food: 1, water: 1, energy: 1, fun: 1, treats: 1 } },
    playful: { face: 'head-happy', name: 'brincalh{ão|ona}', food: 1, energy: 1.1, fun: 1.25, patience: 1.1, likes: { walk: 1.5, express: 1.3, perch: 1.5 }, swing: 1.2, touch: { best: 'belly', worst: null, after: 'bow' }, idles: ['wiggle', 'gnat'], cares: { food: 1, water: 1, energy: 1, fun: 2.2, treats: 1 } },
    greedy: { face: 'head-open', name: 'gulos{o|a}', food: 1.25, energy: 1, fun: 1, patience: 1, likes: { count: 2, hoard: 2 }, swing: 1, touch: { best: 'belly', worst: 'tail', after: 'lick' }, idles: ['crave'], cares: { food: 2.2, water: 1, energy: 1, fun: 1, treats: 1.8 } },
    sleepy: { face: 'head-sleepy', name: 'dorminhoc{o|a}', food: 0.9, energy: 1.25, fun: 0.8, patience: 1, likes: { sit: 2, express: 1.5, walk: 0.6 }, swing: 0.8, touch: { best: 'back', worst: 'tail', after: 'doze' }, idles: ['drowsy', 'doze'], cares: { food: 1, water: 1, energy: 2.2, fun: 1, treats: 1 } },
    zen: { face: 'head-closed', name: 'zen', food: 1, energy: 0.95, fun: 0.9, patience: 1.5, likes: { sit: 2.2, look: 1.5, shade: 2 }, swing: 0.45, touch: { best: 'back', worst: null, after: 'gather' }, idles: ['still', 'watch'], cares: { food: 1, water: 1, energy: 1, fun: 1, treats: 1 } },
  },
  first: { element: 'capybara', temper: 'calm' },
  sizes: [0.93, 1, 1, 1.07],
  moves: 'walk',
  holds: false,
  swims: true,
  family: 'pair',
  diet: 'graze',
  habits: [],
  food: 'thing/melon',
  dens: [
    { name: 'Abrigo de junco', light: null },
    { name: 'Cabana de palha', light: { x: 0, y: 34, size: 0.5, color: 0xffcd75 } },
    { name: 'Palafita', light: { x: 10, y: 49, size: 0.55, color: 0xffcd75 } },
  ],
  say: {
    scorch: '{Ele|Ela} perdeu a paciência e jogou terra na barra. Os botões vão se recuperar aos poucos.',
    egg: 'Há um ninho na cena. O filhote vai nascer daqui a algumas horas.',
    ready: 'O filhote está para nascer. Use o botão Conhecer o filhote.',
    left: 'Os dois partiram juntos rumo ao horizonte. Dê um nome ao filhote na Ficha.',
    warmEgg: 'Aconchegar o ninho',
    openEgg: 'Conhecer o filhote',
    warmed: 'O ninho ficou mais aconchegante.',
    waiting: 'O ninho ainda está aconchegante.',
    hatching: 'O filhote está nascendo!',
  },
  places: [
    'nadando no Pantanal', 'tomando sol às margens do rio São Francisco', 'cochilando num lago de Curitiba', 'pastando nos Campos Gerais',
    'boiando no rio Negro', 'na beira de uma lagoa em Brasília', 'comendo capim na Ilha do Marajó', 'com amigos no Parque Barigui',
    'se refrescando em Bonito', 'à sombra de um ipê no Cerrado', 'na lama do Banhado do Taim', 'admirando o pôr do sol no Guaíba',
  ],
};
