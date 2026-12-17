import { BAL, DAY } from '../data/balance';
import type { Species, Stage } from '../species/species';

type Rnd = () => number;
/** `element` é a variação da espécie (no dragão, o elemento). */
export interface Traits { element: string; temper: string; size: number; }
export interface Life extends Traits { name: string; gen: number; bornAt: number; stage: Stage; }
export interface Egg extends Traits { x: number; laidAt: number; bonusMin: number; warmedAt: number; /** Truque que o filhote já nasce sabendo. */ trick: string; }
export interface Relative { name: string; element: string; temper: string; gen: number; bornAt: number; leftAt: number; }
export interface Postcard { gen: number; place: number; at: number; }

export const pick = <T>(list: readonly T[], rnd: Rnd): T => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
export const anyTraits = (sp: Species, rnd: Rnd): Traits => ({ element: pick(Object.keys(sp.variants), rnd), temper: pick(Object.keys(sp.tempers), rnd), size: pick(sp.sizes, rnd) });
/** Ele bota o ovo sozinho: o filhote pode puxar ao pai em cada traço. */
export function inherit(sp: Species, from: Traits, rnd: Rnd): Traits {
  const t = anyTraits(sp, rnd);
  return { ...t, element: rnd() < 0.35 ? from.element : t.element, temper: rnd() < 0.35 ? from.temper : t.temper };
}
export const ageDays = (l: Life, now: number): number => Math.max(0, (now - l.bornAt) / DAY);
export const stageAt = (days: number): Stage => (days >= BAL.adultAt ? 'adult' : days >= BAL.teenAt ? 'teen' : 'baby');
export const eggReadyAt = (e: Egg): number => e.laidAt + BAL.eggHours * 3_600_000 - e.bonusMin * 60_000;
