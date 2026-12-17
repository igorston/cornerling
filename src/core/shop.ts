import type { Season } from '../data/calendar';

/** O que ele veste, e os três lugares da casa. */
export type Slot = 'hat' | 'neck' | 'eyes';
export type Spot = 'back' | 'side' | 'floor';
export const SLOTS: Slot[] = ['hat', 'neck', 'eyes'];
export const SPOTS: Spot[] = ['back', 'side', 'floor'];
export interface Item {
  id: string; price: number;
  /** Veste (`slot`), enfeita a casa (`spot`) ou se come (nenhum dos dois). */
  slot?: Slot; spot?: Spot;
  season?: Season;
}
/** De vestir e sem `season`: do pet, que leva embora. Da casa ou com `season`: ficam para os próximos. */
export const ITEMS: Item[] = [
  { id: 'hat', slot: 'hat', price: 15 },
  { id: 'scarf', slot: 'neck', price: 20 },
  { id: 'glasses', slot: 'eyes', price: 25 },
  { id: 'mask', slot: 'eyes', price: 20, season: 'carnaval' },
  { id: 'bunny', slot: 'hat', price: 20, season: 'pascoa' },
  { id: 'straw', slot: 'hat', price: 20, season: 'junina' },
  { id: 'propeller', slot: 'hat', price: 20, season: 'criancas' },
  { id: 'santa', slot: 'hat', price: 20, season: 'natal' },
  { id: 'party', slot: 'hat', price: 20, season: 'anonovo' },
  { id: 'rug', spot: 'floor', price: 35 },
  { id: 'rock', spot: 'side', price: 45 },
  { id: 'lantern', spot: 'side', price: 55 },
  { id: 'windmill', spot: 'back', price: 70 },
  { id: 'tree', spot: 'back', price: 90 },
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
export const SPOT_AT: Record<Spot, number> = { back: 0.46, side: 0.8, floor: 0.5 };
/** Tamanho do tesouro, de 0 (nada à vista) a 5. */
export const hoardSize = (coins: number): number => [1, 12, 35, 80, 160].filter((n) => coins >= n).length;
