import { Px, type Color } from '../../art/px';
import { bricks, leaves, rim, soften, speckle } from '../../art/texture';
import { DEN, denArt, doorway } from '../den';

/** A moradia do dragão: toca de pedra, gruta com cristais e torre com tesouro. */
export const DEN_ART = denArt('dragon', [
  ['small rounded burrow of grey boulders with green moss on top', 'toca de pedra'],
  ['rocky grotto of grey stone with glowing light blue crystals on top', 'gruta com cristais'],
  ['short wide stone tower with battlements, red banner with a flame, small lit window, gold coins at the base', 'torre com tesouro'],
]);
const crystal = (p: Px, x: number, y: number, h: number, lean = 0): Px => p.poly([[x - 3, y], [x - 2 + lean, y - h + 3], [x + lean, y - h], [x + 2 + lean, y - h + 3], [x + 3, y]], 'sky').poly([[x, y], [x + lean, y - h], [x + 2 + lean, y - h + 3], [x + 3, y]], 'cyan').line(x - 1, y - 2, x - 1 + lean, y - h + 4, 'white');
function stones(p: Px, seed: number): Px {
  for (let i = 0; i < 26; i++) { const x = (i * 23 + seed) % p.w, y = (i * 17 + seed * 3) % p.h; if (p.get(x, y) && p.get(x + 4, y) && p.get(x, y + 2)) p.rect(x, y, 4, 1, 'dusk').set(x + 4, y + 1, 'dusk').set(x, y - 1, 'silver'); }
  return p;
}
function moss(p: Px, deep: number): Px {
  for (let x = 0; x < p.w; x++) { let y = 0; while (y < p.h && !p.get(x, y)) y++; if (y > p.h - 16) continue; for (let j = 0; j < deep + ((x * 7) % 4); j++) if (p.get(x, y + j)) p.set(x, y + j, j < 1 ? 'lime' : j < deep ? 'green' : 'teal'); }
  return p;
}
function tower(): Px {
  const p = new Px(DEN.w, 72);
  p.rect(3, 17, 60, 55, 'slate').rect(3, 17, 3, 55, 'silver').rect(55, 17, 8, 55, 'dusk');
  p.rect(0, 13, 66, 6, 'silver').rect(0, 17, 66, 2, 'dusk');
  for (let x = 0; x < 66; x += 12) p.rect(x, 7, 6, 7, 'silver').rect(x + 4, 7, 2, 7, 'slate');
  for (let y = 22; y < 72; y += 6) for (let x = (y % 12 ? 2 : 8); x < 62; x += 12) p.rect(x, y, 7, 1, 'dusk');
  p.outline();
  doorway(p, 'ink', 'orange');
  // O estandarte com a chama e a janela acesa.
  p.rect(9, 20, 9, 13, 'red').poly([[9, 33], [18, 33], [13.5, 37]], 'red').rect(9, 20, 9, 1, 'yellow').rect(12, 25, 3, 5, 'orange').rect(13, 23, 1, 6, 'yellow');
  p.rect(46, 21, 8, 10, 'ink').rect(47, 22, 6, 8, 'yellow').rect(50, 22, 1, 8, 'orange').rect(47, 26, 6, 1, 'orange');
  // Ouro ao fundo, no canto, meio escondido.
  for (const [x, y] of [[47, 70], [50, 70], [53, 70], [48, 68], [51, 68], [50, 66], [54, 68]]) p.rect(x, y, 3, 2, 'yellow').set(x + 2, y + 1, 'orange');
  return p;
}
/** `path`: `den-1` a `den-3`, e `-front` para a beirada. */
export const den = (path: string): Px => rim(soften(path.startsWith('den-3') ? bricks(raw(path), ['slate', 'silver'], null, 12, 6) : leaves(speckle(raw(path), ['slate', 'silver', 'dusk']))));
function raw(path: string): Px {
  const n = Number(path[4]), h = DEN.tall[n - 1];
  if (path.endsWith('-front')) {
    const p = new Px(DEN.w, h);
    if (n === 3) return p.rect(1, h - 34, 6, 34, 'silver').rect(5, h - 34, 2, 34, 'slate').rect(0, h - 36, 8, 3, 'silver').rect(0, h - 3, 9, 3, 'silver').outline();
    p.blob(3, h - 5, 6, 8, ['dusk', 'slate', 'silver']).blob(2, h - 15, 4.5, 6, ['dusk', 'slate', 'silver']).outline();
    return n === 1 ? p.rect(1, h - 20, 3, 1, 'lime').rect(0, h - 19, 5, 1, 'green') : crystal(p, 7, h, 10, 1).outline();
  }
  if (n === 3) return tower();
  const p = new Px(DEN.w, h), gray: [Color, Color, Color] = ['dusk', 'slate', 'silver'];
  if (n === 1) {
    p.blob(32.5, 48, 32.5, 46, gray).blob(11, 46, 11, 18, gray).blob(55, 46, 11, 20, gray);
    stones(p, 5);
    p.outline();
    return doorway(moss(p, 2));
  }
  p.blob(32.5, 58, 32.5, 48, gray).blob(11, 46, 11, 18, gray).blob(54, 42, 11, 20, gray);
  stones(p, 11);
  crystal(p, 18, 18, 14, -3); crystal(p, 25, 14, 13, -1); crystal(p, 41, 14, 11, 2); crystal(p, 48, 19, 15, 4); crystal(p, 58, 30, 10, 3); crystal(p, 7, 32, 9, -2);
  p.outline();
  doorway(p, 'ink', 'navy', 'blue');
  // Pontas de cristal pendem do teto da gruta.
  for (const [x, l] of [[20, 5], [28, 3], [38, 4], [45, 6]]) p.poly([[x - 2, h - 38], [x + 2, h - 38], [x, h - 38 + l + 3]], 'sky').set(x, h - 37, 'white');
  return p;
}
