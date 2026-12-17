import type { Color } from '../art/px';

/**
 * O contrato de uma espécie. Tudo o que é próprio de um pet mora em `src/species/<nome>/`:
 * os dados aqui descritos (sem Pixi, para testar sem navegador) e a parte visual (ver `views.ts`).
 */
export type Stage = 'baby' | 'teen' | 'adult';
/** O efeito especial da espécie. No dragão, o sopro. */
export type Breath = 'flame' | 'frost' | 'dust' | 'zap';
export type Weather = 'snow' | 'bloom' | 'rain';

export interface Variant {
  name: string;
  breath: Breath;
  /** Sopro mais forte. */
  big?: true;
  /** Muda o tempo em volta por alguns minutos. */
  weather?: Weather;
  /** Assa a comida e acende a fogueira. */
  cooks?: true;
  /** Trocas de cor em relação à variação básica; valem também para imagens de IA, que usam a mesma paleta. */
  swap: Partial<Record<Color, Color>>;
}
/** Multiplicadores: queda das necessidades, paciência, e o que prefere fazer à toa. */
export interface Temper { name: string; food: number; energy: number; fun: number; patience: number; likes: Record<string, number>; }
export interface Trick { id: string; name: string; from: Stage; }
export interface Species {
  id: string;
  name: string;
  stages: Record<Stage, string>;
  /** Medidas de cada idade, em pixels: onde fica a boca em relação aos pés, e a altura. */
  build: Record<Stage, { reach: number; mouth: number; tall: number }>;
  variants: Record<string, Variant>;
  tempers: Record<string, Temper>;
  /** Variação e temperamento do primeiro da família. */
  first: { element: string; temper: string };
  sizes: readonly number[];
  tricks: readonly Trick[];
}
