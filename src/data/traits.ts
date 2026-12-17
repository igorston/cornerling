import type { Color } from '../art/px';

export type Element = 'normal' | 'fire' | 'ice' | 'earth' | 'thunder';
export type Temper = 'calm' | 'playful' | 'greedy' | 'sleepy' | 'hot';
export type Stage = 'baby' | 'teen' | 'adult';
export type Breath = 'flame' | 'frost' | 'dust' | 'zap';
export type Weather = 'snow' | 'bloom' | 'rain';
type Swap = Partial<Record<Color, Color>>;

/** `swap` troca as cores do dragão normal; vale também para imagens de IA, que usam a mesma paleta. */
export const ELEMENTS: Record<Element, { breath: Breath; weather?: Weather; swap: Swap }> = {
  normal: { breath: 'flame', swap: {} },
  fire: { breath: 'flame', swap: { teal: 'plum', green: 'red', lime: 'orange', orange: 'yellow', red: 'orange' } },
  ice: { breath: 'frost', weather: 'snow', swap: { teal: 'blue', green: 'sky', lime: 'cyan', orange: 'silver', red: 'slate', yellow: 'white' } },
  earth: { breath: 'dust', weather: 'bloom', swap: { teal: 'dusk', green: 'slate', lime: 'silver', orange: 'green', red: 'teal' } },
  thunder: { breath: 'zap', weather: 'rain', swap: { teal: 'orange', green: 'yellow', lime: 'white', orange: 'blue', red: 'navy', yellow: 'silver' } },
};
export const ELEMENT_IDS = Object.keys(ELEMENTS) as Element[];

/** Multiplicadores: queda das necessidades, paciência, e o que ele prefere fazer à toa. */
export const TEMPERS: Record<Temper, { food: number; energy: number; fun: number; patience: number; likes: Record<string, number> }> = {
  calm: { food: 1, energy: 1, fun: 0.85, patience: 1.25, likes: { sit: 1.6, look: 1.3 } },
  playful: { food: 1, energy: 1.1, fun: 1.4, patience: 1.1, likes: { glide: 2, walk: 1.3 } },
  greedy: { food: 1.4, energy: 1, fun: 1, patience: 1, likes: { walk: 1.4, express: 1.2 } },
  sleepy: { food: 0.9, energy: 1.5, fun: 0.8, patience: 1, likes: { sit: 2, express: 1.5, walk: 0.6 } },
  hot: { food: 1.1, energy: 1, fun: 1.1, patience: 0.65, likes: { smoke: 3, walk: 1.3 } },
};
export const TEMPER_IDS = Object.keys(TEMPERS) as Temper[];
export const SIZES = [0.93, 1, 1, 1.07];

/** Medidas de cada idade, em pixels: onde fica a boca em relação aos pés, e a altura. */
export const BUILD: Record<Stage, { reach: number; mouth: number; tall: number }> = {
  baby: { reach: 17, mouth: 27, tall: 48 },
  teen: { reach: 20, mouth: 33, tall: 56 },
  adult: { reach: 24, mouth: 39, tall: 64 },
};
