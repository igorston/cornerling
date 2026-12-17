import type { Container } from 'pixi.js';
import type { Act, Pose } from '../core/pet';
import type { Mood } from '../core/mood';
import type { Worn } from '../core/shop';
import { Rig as Dragon } from './dragon/Rig';
import type { Stage } from './species';

/** O que a montagem precisa saber. O Pet serve como está; visitas e filhotes usam um objeto simples. */
export interface View {
  pose: Pose; facing: 1 | -1; mood: Mood; act: Act; worn: Worn;
  react: { kind: 'glare' | 'angry' | 'wag' } | null;
  life: { stage: Stage; element: string; size: number };
  /** Distância da presa, se houver. */
  prey?: number;
  /** O truque vai dar certo? */
  trickOk?: boolean;
  /** Rosto vermelho. */
  flush?: boolean;
}
export interface Rig { readonly root: Container; calm: boolean; update(v: View, dt: number): void; }
/** A montagem animada de cada espécie. */
export const RIGS: Record<string, new (calm: boolean) => Rig> = { dragon: Dragon };
