import { BAL, DAY } from '../data/balance';
import type { Species, Stage } from '../species/species';

type Rnd = () => number;
/** Macho, fêmea, ou nulo nas espécies que botam o ovo sozinhas. */
export type Sex = 'm' | 'f' | null;
/** O raro de nascença: sem melanina, ou de uma cor fora do comum. Quase todo mundo é nulo. */
export type Rare = 'albino' | 'shiny' | null;
export const RARES = ['albino', 'shiny'] as const;
/** `element` é a variação da espécie (no dragão, o elemento; na capivara, a pelagem). */
export interface Traits { element: string; temper: string; size: number; sex: Sex; rare: Rare; }
/** O nome das cores de alguém, para as texturas. */
export const coat = (sp: { id: string }, who: { element: string; rare?: Rare }): string => `${sp.id}:${who.element}${who.rare ? `:${who.rare}` : ''}`;
export interface Life extends Traits { name: string; gen: number; bornAt: number; stage: Stage; }
/** O par de quem precisa de dois. `here` diz se está na cena, e `x`, onde. */
export interface Mate extends Traits { name: string; x: number; here: boolean; }
/** O ovo, ou, em quem tem par, o ninho com a gestação. */
export interface Egg extends Traits { x: number; laidAt: number; bonusMin: number; warmedAt: number; mate: Mate | null; }
export interface Relative { name: string; element: string; temper: string; sex: Sex; rare?: Rare; gen: number; bornAt: number; leftAt: number; mate?: { name: string; element: string; rare?: Rare }; /** Com o que estava vestido ao partir; volta assim nas visitas. */ worn?: Partial<Record<'hat' | 'neck' | 'eyes', string>> }
export interface Postcard { gen: number; place: number; at: number; }

export const pick = <T>(list: readonly T[], rnd: Rnd): T => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
/** Sexo sorteado, só para quem precisa de par. */
export const anySex = (sp: Species, rnd: Rnd): Sex => (sp.family === 'pair' ? (rnd() < 0.5 ? 'm' : 'f') : null);
/** O sorteio dos raros. Com um raro entre pais e avós, a chance é bem maior, e é da mesma raridade. */
export function anyRare(rnd: Rnd, family: (Rare | undefined)[] = []): Rare {
  const kin = family.find((r) => !!r), roll = rnd();
  if (kin && rnd() < BAL.rare.kin) return kin;
  return roll < BAL.rare.shiny ? 'shiny' : roll < BAL.rare.shiny + BAL.rare.albino ? 'albino' : null;
}
export const anyTraits = (sp: Species, rnd: Rnd): Traits => ({ element: pick(Object.keys(sp.variants), rnd), temper: pick(Object.keys(sp.tempers), rnd), size: pick(sp.sizes, rnd), sex: anySex(sp, rnd), rare: anyRare(rnd) });
/** Ele bota o ovo sozinho: o filhote pode puxar ao pai em cada traço. */
export function inherit(sp: Species, from: Traits, rnd: Rnd, family: (Rare | undefined)[] = []): Traits {
  const t = anyTraits(sp, rnd);
  return { ...t, rare: anyRare(rnd, [from.rare, ...family]), element: rnd() < 0.35 ? from.element : t.element, temper: rnd() < 0.35 ? from.temper : t.temper };
}
/** Filhote de um casal: cada traço vem de um dos dois. O tamanho e o sexo são sorteados. */
export function inherit2(sp: Species, a: Traits, b: Traits, rnd: Rnd, family: (Rare | undefined)[] = []): Traits {
  const t = anyTraits(sp, rnd);
  return { ...t, rare: anyRare(rnd, [a.rare, b.rare, ...family]), element: (rnd() < 0.5 ? a : b).element, temper: (rnd() < 0.5 ? a : b).temper };
}
/** O sexo oposto; quem não tem sexo continua sem. */
export const opposite = (s: Sex): Sex => (s === 'm' ? 'f' : s === 'f' ? 'm' : null);
export const SEXES = ['m', 'f'] as const;
export const ageDays = (l: Life, now: number): number => Math.max(0, (now - l.bornAt) / DAY);
export const stageAt = (days: number): Stage => (days >= BAL.adultAt ? 'adult' : days >= BAL.teenAt ? 'teen' : 'baby');
export const eggReadyAt = (e: Egg): number => e.laidAt + BAL.eggHours * 3_600_000 - e.bonusMin * 60_000;
