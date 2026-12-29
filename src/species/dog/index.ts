import type { Swap } from '../../art/px';
import type { Species, Variant } from '../species';
import { dog as feels } from './feels';
import type { Mark } from './marks';

/** A língua é rosada em qualquer pelagem: na arte, ela tem uma cor só dela. */
const TONGUE = 'red+white';
/** O que toda pelagem tem em comum: o cachorro não sopra, não muda o tempo e não acende nada. */
const plain: Omit<Variant, 'name' | 'swap' | 'marks'> = {
  breath: null, might: 0, needsDry: false, power: null, night: null, meal: null, feels,
  rares: {
    albino: { orange: 'white', red: 'orange+white', yellow: 'white', plum: 'red+white', lime: 'white', green: 'orange+white', blue: 'white', navy: 'orange+white', teal: TONGUE },
    shiny: { orange: 'red+sky', red: 'blue+plum', yellow: 'silver+white', plum: 'navy+plum', lime: 'white', green: 'silver', blue: 'blue+plum', navy: 'navy+plum', teal: TONGUE },
  },
};
const coat = (name: string, swap: Swap, marks: Mark[]): Variant => ({ ...plain, name, swap: { ...swap, teal: TONGUE }, marks });

/** O cachorro: anda, desenterra ossos, busca a bolinha e precisa de par para ter filhote. Cinco pelagens de vira-lata. */
export const dog: Species = {
  id: 'dog',
  name: 'Cachorro',
  about: 'Companheiro: busca a bolinha, cava e abana o rabo.',
  stages: { baby: 'filhote', teen: 'jovem', adult: 'adult{o|a}' },
  build: {
    baby: { reach: 24, mouth: 16, tall: 28, stretch: 24 },
    teen: { reach: 29, mouth: 24, tall: 37, stretch: 29 },
    adult: { reach: 34, mouth: 28, tall: 43, stretch: 34 },
  },
  nap: 0.2,
  force: { baby: 1, teen: 1.2, adult: 1.5 },
  variants: {
    caramel: coat('Caramelo', { orange: 'orange+yellow', red: 'orange', yellow: 'white+yellow', plum: 'red', lime: 'white+yellow', green: 'yellow' }, ['muzzle', 'chest', 'tip']),
    black: coat('Preto e canela', { orange: 'dusk', red: 'dusk+ink', yellow: 'dusk+slate', plum: 'ink', lime: 'orange+yellow', green: 'orange' }, ['muzzle', 'brows', 'chest', 'socks']),
    patched: coat('Branco malhado', { orange: 'white', red: 'silver+white', yellow: 'white', plum: 'ink+orange', lime: 'dusk+orange', green: 'ink+orange' }, ['patches']),
    grey: coat('Cinza', { orange: 'slate', red: 'dusk+slate', yellow: 'silver', plum: 'dusk', lime: 'white', green: 'silver+white' }, ['mask', 'chest', 'socks', 'tip', 'perk']),
    tricolor: coat('Tricolor', { orange: 'orange', red: 'orange+red', yellow: 'orange+yellow', plum: 'plum+red', lime: 'white', green: 'silver+white', blue: 'dusk+ink', navy: 'ink' }, ['saddle', 'muzzle', 'chest', 'socks', 'tip']),
  },
  tempers: {
    calm: { face: 'head', name: 'calm{o|a}', food: 1, energy: 1, fun: 0.85, patience: 1.3, likes: { sit: 1.8, look: 1.3, shade: 1.4 }, swing: 0.6, touch: { best: 'head', worst: null, after: 'gaze' }, idles: ['dream'], cares: { food: 1, water: 1, energy: 1, fun: 1, treats: 1 } },
    playful: { face: 'head-tongue', name: 'brincalh{ão|ona}', food: 1, energy: 1.1, fun: 1.25, patience: 1.1, likes: { walk: 1.5, express: 1.4, perch: 1.2 }, swing: 1.2, touch: { best: 'belly', worst: null, after: 'bow' }, idles: ['wiggle', 'gnat'], cares: { food: 1, water: 1, energy: 1, fun: 2.2, treats: 1 } },
    greedy: { face: 'head-open', name: 'gulos{o|a}', food: 1.25, energy: 1, fun: 1, patience: 1, likes: { count: 2, hoard: 2 }, swing: 1, touch: { best: 'belly', worst: 'tail', after: 'lick' }, idles: ['crave'], cares: { food: 2.2, water: 1, energy: 1, fun: 1, treats: 1.8 } },
    sleepy: { face: 'head-sleepy', name: 'dorminhoc{o|a}', food: 0.9, energy: 1.25, fun: 0.8, patience: 1, likes: { sit: 2, express: 1.5, walk: 0.6 }, swing: 0.8, touch: { best: 'back', worst: 'tail', after: 'doze' }, idles: ['drowsy', 'doze'], cares: { food: 1, water: 1, energy: 2.2, fun: 1, treats: 1 } },
    loyal: { face: 'head-happy', name: 'companheir{o|a}', food: 1, energy: 1, fun: 1.1, patience: 1.2, likes: { sit: 1.4, walk: 1.2, look: 1.3 }, swing: 1.1, touch: { best: 'head', worst: null, after: 'lick' }, idles: ['watch', 'wiggle'], cares: { food: 1, water: 1, energy: 1, fun: 1.5, treats: 1.2 } },
  },
  first: { element: 'caramel', temper: 'loyal' },
  sizes: [0.93, 1, 1, 1.07],
  moves: 'walk',
  holds: false,
  swims: false,
  family: 'pair',
  diet: 'dig',
  habits: ['fetch', 'shake', 'circle'],
  food: 'thing/kibble',
  dens: [
    { name: 'Casinha de madeira', light: null },
    { name: 'Chalé', light: { x: 0, y: 47, size: 0.45, color: 0xffcd75 } },
    { name: 'Casa com varanda', light: { x: 10, y: 49, size: 0.55, color: 0xffcd75 } },
  ],
  say: {
    scorch: '{Ele|Ela} perdeu a paciência e jogou terra na barra. Os botões vão se recuperar aos poucos.',
    egg: 'Há uma cesta com manta na cena. O filhote vai nascer daqui a algumas horas.',
    ready: 'O filhote está para nascer. Use o botão Conhecer o filhote.',
    left: 'Os dois partiram juntos rumo ao horizonte. Dê um nome ao filhote na Ficha.',
    warmEgg: 'Ajeitar a manta',
    openEgg: 'Conhecer o filhote',
    warmed: 'A cesta ficou mais aconchegante.',
    waiting: 'A cesta ainda está aconchegante.',
    hatching: 'O filhote está nascendo!',
  },
  places: [
    'correndo na praia de Copacabana', 'com a cabeça na janela, na estrada para Ouro Preto', 'cochilando numa praça de Olinda', 'cavando na areia de Jericoacoara',
    'farejando a feira do Ver-o-Peso', 'atrás de folhas secas em Gramado', 'fazendo amigos no Parque Ibirapuera', 'tomando sol no Pelourinho',
    'numa trilha da Chapada Diamantina', 'esperando um pão de queijo em Tiradentes', 'na proa de um barco em Paraty', 'vendo o pôr do sol no Arpoador',
  ],
};
