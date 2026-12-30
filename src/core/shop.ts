import type { Season } from '../data/calendar';

/** O que ele veste, e onde vai o que é da casa: no quintal, em terra ou na lagoa, ou no cantinho, um de cada. */
export type Slot = 'hat' | 'neck' | 'eyes';
export type Spot = 'land' | 'pond' | 'floor' | 'wall' | 'den' | 'bed' | 'book';
export const SLOTS: Slot[] = ['hat', 'neck', 'eyes'];
/** A moradia, a caminha e o livro ficam em uma seção própria da lojinha. */
export const isNook = (i: Item): boolean => i.spot === 'den' || i.spot === 'bed' || i.spot === 'book';
export interface Item {
  id: string; price: number;
  /** Veste (`slot`), enfeita a casa (`spot`) ou se come (nenhum dos dois). */
  slot?: Slot; spot?: Spot;
  season?: Season;
  /** Nível da moradia: cada um só depois do anterior. O nome e a arte são da espécie. */
  level?: 1 | 2 | 3;
  /** No quintal: largura e fundo do que toca o chão, e o lugar de costume (fração da largura e fileira). */
  base?: readonly [w: number, d: number];
  at?: readonly [x: number, z: number];
  /** Rente ao chão ou no alto: outros objetos podem ficar no mesmo lugar. */
  loose?: true;
  /** Na parede: a que altura do chão fica. */
  hang?: number;
  /** Quantas dá para ter, se mais de uma. */
  copies?: number;
}
/** Tudo o que se compra é para sempre e fica para as próximas gerações. Só petisco acaba. */
export const ITEMS: Item[] = [
  { id: 'hat', slot: 'hat', price: 15 },
  { id: 'scarf', slot: 'neck', price: 20 },
  { id: 'glasses', slot: 'eyes', price: 25 },
  { id: 'bow', slot: 'hat', price: 25 },
  { id: 'beret', slot: 'hat', price: 30 },
  { id: 'crown', slot: 'hat', price: 30 },
  { id: 'bowtie', slot: 'neck', price: 35 },
  { id: 'shades', slot: 'eyes', price: 40 },
  { id: 'cape', slot: 'neck', price: 45 },
  { id: 'mask', slot: 'eyes', price: 20, season: 'carnaval' },
  { id: 'bunny', slot: 'hat', price: 20, season: 'pascoa' },
  { id: 'straw', slot: 'hat', price: 20, season: 'junina' },
  { id: 'propeller', slot: 'hat', price: 20, season: 'criancas' },
  { id: 'santa', slot: 'hat', price: 20, season: 'natal' },
  { id: 'party', slot: 'hat', price: 20, season: 'anonovo' },
  { id: 'den-1', spot: 'den', level: 1, price: 100 },
  { id: 'den-2', spot: 'den', level: 2, price: 200 },
  { id: 'den-3', spot: 'den', level: 3, price: 330 },
  { id: 'rug', spot: 'land', price: 35, base: [80, 8], at: [0.5, 24], loose: true },
  { id: 'fence', spot: 'land', price: 40, base: [80, 4], at: [0.5, 20], copies: 3 },
  { id: 'rock', spot: 'land', price: 45, base: [32, 8], at: [0.8, 20], copies: 3 },
  { id: 'toadstool', spot: 'land', price: 50, base: [22, 8], at: [0.8, 20], copies: 3 },
  { id: 'lantern', spot: 'land', price: 55, base: [12, 6], at: [0.8, 20], copies: 3 },
  { id: 'lights', spot: 'land', price: 60, base: [122, 4], at: [0.46, 40], loose: true },
  { id: 'windmill', spot: 'land', price: 70, base: [14, 6], at: [0.46, 32] },
  { id: 'boat', spot: 'pond', price: 75, base: [32, 8], at: [0.9, 24] },
  { id: 'swing', spot: 'land', price: 85, base: [44, 8], at: [0.46, 32] },
  { id: 'tree', spot: 'land', price: 90, base: [20, 8], at: [0.46, 32] },
  { id: 'fountain', spot: 'land', price: 100, base: [36, 8], at: [0.8, 20] },
  { id: 'castle', spot: 'land', price: 120, base: [58, 10], at: [0.46, 32] },
  { id: 'telescope', spot: 'land', price: 150, base: [24, 8], at: [0.8, 20] },
  { id: 'vase', spot: 'floor', price: 45, base: [14, 6], at: [0.6, 34], copies: 3 },
  { id: 'painting', spot: 'wall', price: 55, base: [24, 4], at: [0.67, 40], hang: 15, copies: 2 },
  { id: 'table', spot: 'floor', price: 60, base: [28, 8], at: [0.4, 10] },
  { id: 'cushions', spot: 'floor', price: 65, base: [40, 8], at: [0.55, 14], loose: true },
  { id: 'lamp', spot: 'floor', price: 70, base: [10, 6], at: [0.94, 34] },
  { id: 'pouf', spot: 'floor', price: 80, base: [26, 8], at: [0.3, 18] },
  { id: 'basket', spot: 'floor', price: 90, base: [22, 8], at: [0.12, 14] },
  { id: 'clock', spot: 'wall', price: 95, base: [14, 4], at: [0.9, 40], hang: 17 },
  { id: 'shelf', spot: 'floor', price: 110, base: [32, 6], at: [0.82, 38] },
  { id: 'hearth', spot: 'floor', price: 140, base: [36, 8], at: [0.3, 38] },
  { id: 'book-blue', spot: 'book', price: 25 },
  { id: 'book-green', spot: 'book', price: 25 },
  { id: 'book-plum', spot: 'book', price: 30 },
  { id: 'book-grey', spot: 'book', price: 40 },
  { id: 'bed-leaf', spot: 'bed', price: 50 },
  { id: 'bed-cushion', spot: 'bed', price: 65 },
  { id: 'bed-cloud', spot: 'bed', price: 80 },
  { id: 'chili', price: 8 },
  { id: 'icecream', price: 6 },
  { id: 'mushroom', price: 10 },
  { id: 'cheesebread', price: 12 },
];
export const itemById = (id: string): Item | undefined => ITEMS.find((i) => i.id === id);
/** Vai para o quintal, em lugar livre. */
export const isYard = (i: Item): boolean => i.spot === 'land' || i.spot === 'pond';
/** Vai para dentro da casinha: no chão ou na parede. */
export const isRoom = (i: Item): boolean => i.spot === 'floor' || i.spot === 'wall';
/** Tem um lugar na cena, dentro ou fora, e a pessoa escolhe qual. */
export const isPut = (i: Item): boolean => isYard(i) || isRoom(i);
export const isTreat = (i: Item): boolean => !i.slot && !i.spot;
export type Worn = Partial<Record<Slot, string>>;
export type Decor = Partial<Record<Spot, string>>;
/** Tamanho do tesouro, de 0 (nada à vista) a 5. */
export const hoardSize = (coins: number): number => [1, 12, 35, 80, 160].filter((n) => coins >= n).length;
