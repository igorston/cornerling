import type { ArtDef } from '../art/manifest';
import type { Px } from '../art/px';
import * as capybara from './capybara/art';
import { mark as capybaraMark } from './capybara/marks';
import * as dragon from './dragon/art';

/** A arte de cada espécie: lista de peças e desenho por código. Não importa Pixi. */
export const ARTS: Record<string, { art: ArtDef[]; draw(path: string): Px; /** Pinta as marcas da variação sobre uma peça pronta. */ mark?(p: Px, path: string, marks: readonly string[]): void }> = {
  dragon: { art: dragon.ART, draw: dragon.draw },
  capybara: { art: capybara.ART, draw: capybara.draw, mark: capybaraMark },
};
