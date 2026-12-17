import type { Season } from '../data/calendar';

export type Slot = 'hat' | 'neck' | 'eyes';
export interface Item { id: string; slot: Slot; price: number; season?: Season; }
/** Sem `season`: do dragão, que leva embora. Com `season`: da casa, fica para os próximos. */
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
];
export const itemById = (id: string): Item | undefined => ITEMS.find((i) => i.id === id);
export type Worn = Partial<Record<Slot, string>>;
