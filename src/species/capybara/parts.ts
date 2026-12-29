import { Px, type Color, type Ramp } from '../../art/px';
import type { Stage } from '../species';

/** Peças da capivara em cada idade, de perfil e virada para a direita. Na pelagem castanha; as outras saem dela por troca de cores e pelas marcas (`marks.ts`). */
const FUR: Ramp = ['red', 'orange', 'yellow'];
const DARK: Ramp = ['plum', 'red', 'orange'];

export const FACES = ['', 'happy', 'sad', 'closed', 'open', 'angry', 'sleepy'] as const;
export type Face = (typeof FACES)[number];

/** Crescimento das peças em relação à filhote. */
export const GROW: Record<Stage, number> = { baby: 1, teen: 1.22, adult: 1.5 };
const size = (stage: Stage, w: number, h: number): [number, number] => [Math.round(w * GROW[stage]), Math.round(h * GROW[stage])];

/** Tamanho da cabeça; o ponto de apoio fica na nuca, embaixo. */
export const HEAD = { w: 18, h: 14, ox: 0.2, oy: 0.7 } as const;
export const headBox = (stage: Stage) => { const [w, h] = size(stage, HEAD.w, HEAD.h); return { w, h }; };
/** Onde fica a boca na imagem da cabeça. */
export const mouthOf = (stage: Stage): [number, number] => [Math.round(16 * GROW[stage]), Math.round(11 * GROW[stage])];

/** Cabeça grande e quadrada, focinho reto, orelha pequena e olho alto. */
export function head(stage: Stage, face: Face): Px {
  const k = GROW[stage], n = (v: number) => v * k, { w, h } = headBox(stage), p = new Px(w, h);
  p.blob(n(4), n(2.5), n(2.2), n(2), DARK);
  p.blob(n(7), n(7.2), n(6.2), n(5.6), FUR).blob(n(12.2), n(8.4), n(5.6), n(4.6), FUR);
  // Focinho mais escuro, de cima até a boca.
  p.blob(n(15.5), n(8.6), n(2.4), n(3.6), DARK, true);
  const open = face === 'open';
  if (open) p.rect(Math.round(n(12)), Math.round(n(10.5)), Math.round(n(4.5)), Math.max(2, Math.round(n(2.2))), 'plum').rect(Math.round(n(13)), Math.round(n(11.5)), Math.round(n(2.5)), 1, 'red');
  p.outline();
  const ink = (x: number, y: number) => p.set(n(x), n(y), 'ink');
  // narina e boca
  ink(16.4, 6.4);
  if (!open) {
    if (face === 'happy') { for (const x of [12.5, 13.5, 14.5]) ink(x, 11.6); ink(11.6, 10.8); ink(15.4, 11); }
    else if (face === 'sad') { for (const x of [13, 14]) ink(x, 11); ink(12, 11.8); ink(15, 11.8); }
    else for (const x of [13, 14, 15]) ink(x, 11.2);
  }
  // olho
  const ex = Math.round(n(8)), ey = Math.round(n(4.8));
  if (face === 'closed' || face === 'happy') p.set(ex - 1, ey + (face === 'happy' ? 1 : 0), 'ink').set(ex, ey, 'ink').set(ex + 1, ey + (face === 'happy' ? 1 : 0), 'ink');
  else if (face === 'sleepy') p.rect(ex - 1, ey + 1, 3, 1, 'ink');
  else {
    p.rect(ex, ey, 2, 2, 'ink').set(ex + 1, ey, 'white');
    if (face === 'angry') p.set(ex - 1, ey - 2, 'ink').set(ex, ey - 1, 'ink').set(ex + 1, ey - 1, 'ink');
    if (face === 'sad') { p.set(ex - 1, ey - 1, 'ink').set(ex, ey - 2, 'ink'); p.set(ex, ey + 2, 'sky').set(ex, ey + 3, 'cyan'); }
  }
  return p;
}
/** Rostos da vista de frente: os que faltam usam o mais parecido. */
export const FRONTS = ['', 'closed', 'sad'] as const;
export type Front = (typeof FRONTS)[number];
export const frontOf = (f: Face): Front => (f === 'closed' || f === 'happy' || f === 'sleepy' ? 'closed' : f === 'sad' || f === 'angry' ? 'sad' : '');
/** Cabeça de frente ou de costas: uma caixa alta, com uma orelha de cada lado. De frente, o focinho escuro e largo. */
export function headTurned(stage: Stage, face: Front | null): Px {
  const k = GROW[stage], n = (v: number) => v * k, [w, h] = size(stage, 16, 15), p = new Px(w, h), l = (w - 1) / 2;
  p.blob(l - n(5), n(2.6), n(2), n(2), DARK).mirror();
  p.blob(l, n(7.4), n(6.4), n(6.2), FUR);
  if (face !== null) p.blob(l, n(11), n(4.2), n(2.9), ['red', 'red', 'orange'], true);
  p.outline();
  if (face === null) return p;
  const x = Math.floor(l), odd = l % 1 ? 1 : 0, both = (dx: number, y: number, c: Color) => p.set(x - Math.round(dx), Math.round(y), c).set(x + odd + Math.round(dx), Math.round(y), c);
  both(n(1.5), n(9.2), 'ink'); both(0, n(11.6), 'ink'); both(1, n(11.6), 'ink');
  const ex = n(3.6), ey = Math.round(n(5.4));
  both(ex, ey, 'ink');
  if (face === 'closed') { both(ex + 1, ey, 'ink'); both(ex - 1, ey, 'ink'); } else { both(ex, ey + 1, 'ink'); both(ex + 1, ey + 1, 'ink'); both(ex + 1, ey, 'white'); }
  if (face === 'sad') { both(ex - 1, ey - 2, 'ink'); both(ex, ey - 1, 'ink'); both(ex, ey + 2, 'sky'); }
  return p;
}
/** O corpo visto de trás ou de frente: um barril redondo. */
export function bodyTurned(stage: Stage): Px {
  const k = GROW[stage], n = (v: number) => v * k, [w, h] = size(stage, 19, 17), p = new Px(w, h), l = (w - 1) / 2;
  p.blob(l, n(8.6), n(8.6), n(7.8), FUR).blob(l, n(15), n(6.5), n(3), DARK, true).outline();
  return p;
}
/** Corpo de barril, com a garupa um pouco mais alta que os ombros. */
export function body(stage: Stage): Px {
  const k = GROW[stage], n = (v: number) => v * k, [w, h] = size(stage, 30, 17), p = new Px(w, h);
  p.blob(n(15), n(9.5), n(14), n(7.2), FUR).blob(n(9), n(7.5), n(8), n(6.6), FUR);
  // Barriga um pouco mais escura, embaixo.
  p.blob(n(15), n(15), n(11), n(3), DARK, true);
  return p.outline();
}
/** Perna curta e grossa, com o pé escuro. */
export function leg(stage: Stage): Px {
  const k = GROW[stage], [w, h] = size(stage, 6, 9), p = new Px(w, h);
  p.blob(n(k, 2.8), n(k, 3), n(k, 2.4), n(k, 3), FUR).rect(Math.round(1 * k), Math.round(3 * k), Math.max(2, Math.round(3.4 * k)), Math.round(4.4 * k), 'orange');
  p.rect(Math.round(0.6 * k), h - Math.max(1, Math.round(1.6 * k)), Math.max(3, Math.round(4.6 * k)), Math.max(1, Math.round(1.6 * k)), 'plum');
  return p.outline();
}
const n = (k: number, v: number) => v * k;
/** O ninho de capim onde o filhote nasce. Pronto, com flores. */
export function nest(ready: boolean): Px {
  const p = new Px(30, 11);
  p.blob(14.5, 7.5, 13.5, 3.6, ['teal', 'green', 'lime']);
  for (let x = 2; x < 28; x += 2) p.line(x, 8, x + (x % 4 ? 1 : -1), 3 + (x % 3), x % 4 ? 'lime' : 'green');
  p.outline();
  if (ready) for (const [x, y] of [[6, 4], [15, 3], [23, 4]]) p.set(x, y, 'yellow').set(x + 1, y, 'white');
  return p;
}
