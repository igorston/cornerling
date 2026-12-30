import { BAL } from '../data/balance';
import type { Act } from './acts';
import { toysOf } from './acts/toys';
import type { Pet } from './pet';

/**
 * O lado de dentro da moradia: um segundo lugar, com medidas próprias e a mesma profundidade do quintal.
 * A porta fica na parede do fundo, à esquerda; a caminha, à direita; e o tesouro, no meio, sob a janela.
 */
export type Place = 'yard' | 'home';

/** O que ele sabe fazer lá dentro. Qualquer outra coisa pede o quintal, e ele sai antes. */
export const HOME = new Set<Act>([
  'rest', 'walk', 'sit', 'look', 'express', 'scratch', 'sneeze', 'dig', 'tidy', 'count', 'hoard', 'shelter', 'inside', 'exit', 'land', 'stretch', 'smoke', 'sleep', 'ball', 'meat', 'snack', 'pet', 'lick', 'refuse',
  'scorch', 'pause', 'grow', 'sigh', 'held', 'come', 'read', 'cheer', 'nag', 'treat', 'dry', 'toy',
]);

const { wide, edge, door } = BAL.room;
/** Largura do cômodo em cada nível da moradia. */
export const roomW = (den: number): number => wide[Math.max(1, Math.min(3, den)) - 1];
/** O meio da caminha e o do tesouro, lá dentro. */
export const roomBed = (p: Pet): number => roomW(p.den) - edge - BAL.bed[p.life.stage][0] / 2;
export const roomGold = (p: Pet): number => Math.round((door + 20 + roomW(p.den) - edge - BAL.bed.adult[0]) / 2);

/** O que ele faz por conta própria lá dentro. Não mora ali: depois de um tempo, sai. No clima que detesta também, para a casa aliviar sem resolver. */
export function homely(p: Pet): Partial<Record<Act, number>> {
  return { walk: 2, sit: 2, look: 1.2, express: 2, scratch: 0.8, tidy: 0.8, dig: 0.2, exit: p.doorWait > 0 ? 0 : 12, ...(toysOf(p).length ? { toy: 2.6 + 0.4 * toysOf(p).length } : {}), ...(p.hoard ? { count: 0.7, hoard: p.hoard * 0.4 } : {}) };
}
