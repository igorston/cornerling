import type { ArtDef } from '../art/manifest';
import type { Px } from '../art/px';
import * as capybara from './capybara/art';
import { mark as capybaraMark } from './capybara/marks';
import * as dog from './dog/art';
import { mark as dogMark } from './dog/marks';
import * as dragon from './dragon/art';

/** A arte de cada espécie: lista de peças e desenho por código. Não importa Pixi. */
export const ARTS: Record<string, { art: ArtDef[]; draw(path: string): Px; /** Pinta as marcas da variação sobre uma peça pronta. */ mark?(p: Px, path: string, marks: readonly string[]): void; /** O desenho que esta variação usa no lugar de outro, do mesmo tamanho, como a orelha em pé. */ swap?(path: string, marks: readonly string[]): string }> = {
  dragon: { art: dragon.ART, draw: dragon.draw },
  capybara: { art: capybara.ART, draw: capybara.draw, mark: capybaraMark },
  dog: { art: dog.ART, draw: dog.draw, mark: dogMark, swap: dog.swap },
};
