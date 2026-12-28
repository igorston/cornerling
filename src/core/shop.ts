import type { Season } from '../data/calendar';

/** O que ele veste, e os lugares da casa: um item em cada. */
export type Slot = 'hat' | 'neck' | 'eyes';
export type Spot = 'back' | 'side' | 'floor' | 'pond' | 'sky' | 'den' | 'bed' | 'book';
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
  { id: 'den-3', spot: 'den', level: 3, price: 350 },
  { id: 'rug', spot: 'floor', price: 35 },
  { id: 'fence', spot: 'floor', price: 40 },
  { id: 'rock', spot: 'side', price: 45 },
  { id: 'toadstool', spot: 'side', price: 50 },
  { id: 'lantern', spot: 'side', price: 55 },
  { id: 'lights', spot: 'sky', price: 60 },
  { id: 'windmill', spot: 'back', price: 70 },
  { id: 'boat', spot: 'pond', price: 75 },
  { id: 'swing', spot: 'back', price: 85 },
  { id: 'tree', spot: 'back', price: 90 },
  { id: 'fountain', spot: 'side', price: 100 },
  { id: 'castle', spot: 'back', price: 120 },
  { id: 'telescope', spot: 'side', price: 150 },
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
export const isTreat = (i: Item): boolean => !i.slot && !i.spot;
export type Worn = Partial<Record<Slot, string>>;
export type Decor = Partial<Record<Spot, string>>;
/** Onde fica cada lugar da casa, em fração da largura. */
export const SPOT_AT: Record<'back' | 'side' | 'floor', number> = { back: 0.46, side: 0.8, floor: 0.5 };
/** Tamanho do tesouro, de 0 (nada à vista) a 5. */
export const hoardSize = (coins: number): number => [1, 12, 35, 80, 160].filter((n) => coins >= n).length;
