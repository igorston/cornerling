import type { Container } from 'pixi.js';
import type { Act, Pose } from '../core/pet';
import type { Rare } from '../core/life';
import type { Mood } from '../core/mood';
import type { Worn } from '../core/shop';
import type { Part } from '../core/acts/touch';
import { Rig as Capybara } from './capybara/Rig';
import { Rig as Dog } from './dog/Rig';
import { Rig as Dragon } from './dragon/Rig';
import type { Stage } from './species';

/** O que a montagem precisa saber. O Pet serve como está; visitas e filhotes usam um objeto simples. */
export interface View {
  pose: Pose; facing: 1 | -1; mood: Mood; act: Act; worn: Worn;
  react: { kind: 'glare' | 'angry' | 'wag' } | null;
  life: { stage: Stage; element: string; size: number; rare?: Rare };
  /** Quanto andou desde o último quadro, em pixels: é o que move as patas. */
  gone?: number;
  /** Andando: 1 vai para o fundo, de costas para nós; -1 vem para a frente; 0 vai de lado. */
  way?: -1 | 0 | 1;
  /** Para onde a cabeça se volta, a partir das patas: à frente e para cima, em pixels. */
  gaze?: { ahead: number; up: number } | null;
  /** Distância da presa, se houver. */
  prey?: number;
  /** A água que ele bebe: a boca vai até lá. */
  bite?: { x: number; y: number } | null;
  /** Rosto vermelho. */
  flush?: boolean;
  /** Barriga de quem espera filhote. */
  expecting?: boolean;
}
export interface Rig { readonly root: Container; /** Está trocando de postura? */ readonly changing: boolean; calm: boolean; update(v: View, dt: number): void; /** Onde está a boca agora, nas coordenadas de quem contém a montagem. */ mouth(): { x: number; y: number }; /** Que parte do corpo está neste ponto da tela da cena. */ part(x: number, y: number): Part; }
/** A montagem animada de cada espécie. */
export const RIGS: Record<string, new (calm: boolean) => Rig> = { dragon: Dragon, capybara: Capybara, dog: Dog };
