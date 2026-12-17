import { BAL, DAY } from '../data/balance';
import { ELEMENT_IDS, SIZES, TEMPER_IDS, type Element, type Stage, type Temper } from '../data/traits';

type Rnd = () => number;
export interface Traits { element: Element; temper: Temper; size: number; }
export interface Life extends Traits { name: string; gen: number; bornAt: number; stage: Stage; }
export interface Egg extends Traits { x: number; laidAt: number; bonusMin: number; warmedAt: number; }
export interface Relative { name: string; element: Element; temper: Temper; gen: number; bornAt: number; leftAt: number; }
export interface Postcard { gen: number; place: number; at: number; }

const pick = <T>(list: readonly T[], rnd: Rnd): T => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
/** O dragão bota o ovo sozinho: o filhote pode puxar ao pai em cada traço. */
export function inherit(from: Traits, rnd: Rnd): Traits {
  return {
    element: rnd() < 0.35 ? from.element : pick(ELEMENT_IDS, rnd),
    temper: rnd() < 0.35 ? from.temper : pick(TEMPER_IDS, rnd),
    size: pick(SIZES, rnd),
  };
}
export const ageDays = (l: Life, now: number): number => Math.max(0, (now - l.bornAt) / DAY);
export const stageAt = (days: number): Stage => (days >= BAL.adultAt ? 'adult' : days >= BAL.teenAt ? 'teen' : 'baby');
export const eggReadyAt = (e: Egg): number => e.laidAt + BAL.eggHours * 3_600_000 - e.bonusMin * 60_000;
