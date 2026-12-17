import type { Color } from '../art/px';
import type { Pose } from '../core/pet';

/**
 * O contrato de uma espécie. Tudo o que é próprio de um pet mora em `src/species/<nome>/`:
 * os dados aqui descritos (sem Pixi, para testar sem navegador), a arte (`arts.ts`) e a montagem (`rigs.ts`).
 */
export type Stage = 'baby' | 'teen' | 'adult';
/** O sopro: sempre para a frente, com a cara de cada elemento. */
export type Breath = 'flame' | 'frost' | 'dust' | 'zap';
/** O tempo que o poder de cada um traz, por alguns minutos. */
export type Weather = 'sun' | 'heat' | 'snow' | 'bloom' | 'rain';
/** O que ele prepara ao anoitecer para descansar perto. */
export type Night = 'fire' | 'crystal' | 'glow';
export type Meal = 'roast' | 'freeze' | 'toast' | 'herbs';

/** Climas a que todos reagem, venham de fora ou de um poder. */
export type Climate = 'sun' | 'heat' | 'cold' | 'rain' | 'storm' | 'snow' | 'wind' | 'fog' | 'spring';
export const CLIMATES: Climate[] = ['sun', 'heat', 'cold', 'rain', 'storm', 'snow', 'wind', 'fog', 'spring'];
/** O que acompanha um gesto. `bolt` espera um raio ao longe; `hover` tira os pés do chão; `breathe` sopra. */
export type Touch = 'smoke' | 'sweat' | 'spark' | 'splash' | 'mud' | 'flake' | 'chip' | 'heart' | 'snooze' | 'breathe' | 'bolt' | 'hover';
export interface Reaction {
  /** 1 ama, 0 tanto faz, -1 detesta: quem detesta usa o próprio poder mais cedo. */
  like: 1 | 0 | -1;
  /** Onde: no lugar em que estiver, perto do pote, na poça ou na flor mais próxima, ou na sombra. */
  at?: 'bowl' | 'puddle' | 'flower' | 'shade';
  /** Gestos em sequência: postura, segundos e o que a acompanha. */
  steps: [Pose, number, Touch?][];
}

/** Uma variação (no dragão, o elemento). Nenhum campo é opcional de propósito: ninguém fica sem a sua versão. */
export interface Variant {
  name: string;
  breath: Breath;
  /** Intensidade do sopro. */
  might: number;
  /** A chuva apaga o sopro? */
  needsDry: boolean;
  power: Weather;
  night: Night;
  meal: Meal;
  feels: Record<Climate, Reaction>;
  /** Trocas de cor em relação à variação básica; valem também para imagens de IA, que usam a mesma paleta. */
  swap: Partial<Record<Color, Color>>;
}
/** Multiplicadores: queda das necessidades, paciência, e o que prefere fazer à toa. */
export interface Temper { name: string; food: number; energy: number; fun: number; patience: number; likes: Record<string, number>; }
export interface Species {
  id: string;
  name: string;
  stages: Record<Stage, string>;
  /** Medidas de cada idade, em pixels: onde fica a boca em relação aos pés, e a altura. */
  build: Record<Stage, { reach: number; mouth: number; tall: number }>;
  /** Tamanho do sopro em cada idade. */
  force: Record<Stage, number>;
  variants: Record<string, Variant>;
  tempers: Record<string, Temper>;
  /** Variação e temperamento do primeiro da família. */
  first: { element: string; temper: string };
  sizes: readonly number[];
}
