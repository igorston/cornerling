import { Px, type Color } from '../../art/px';
import { rim, soften, wood } from '../../art/texture';
import { DEN, denArt, doorway } from '../den';

/** A moradia da capivara: abrigo de junco, cabana de palha e palafita com varanda. */
export const DEN_ART = denArt('capybara', [
  ['simple shelter of tied yellow reeds with a slanted roof', 'abrigo de junco'],
  ['round cosy hut with a thick golden thatched roof', 'cabana de palha'],
  ['small wooden stilt house with a thatched roof, lit window, shaded porch under the floor', 'palafita com varanda'],
]);
/** Feixes de palha dentro de uma forma: riscos verticais em três tons. */
function thatch(p: Px, pts: [number, number][], tones: [Color, Color, Color] = ['red', 'orange', 'yellow']): Px {
  const s = new Px(p.w, p.h).poly(pts, 'yellow');
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (s.get(x, y)) { const v = (x * 5 + Math.floor(y / 5) * 3) % 7; p.set(x, y, !s.get(x, y + 1) ? tones[0] : v === 0 ? tones[0] : v < 3 ? tones[1] : tones[2]); }
  return p;
}
const post = (p: Px, x: number, y: number, h: number): Px => p.rect(x, y, 3, h, 'plum').rect(x, y, 1, h, 'red');
/** `path`: `den-1` a `den-3`, e `-front` para a beirada. */
export const den = (path: string): Px => rim(soften(wood(raw(path), ['orange', 'yellow', 'red'], !path.startsWith('den-3'))));
function raw(path: string): Px {
  const n = Number(path[4]), h = DEN.tall[n - 1], p = new Px(DEN.w, h);
  if (path.endsWith('-front')) {
    if (n === 2) return thatch(p, [[0, h - 30], [7, h - 32], [8, h], [0, h]]).rect(0, h - 12, 8, 2, 'plum').outline();
    post(p, 2, h - (n === 1 ? 30 : 38), n === 1 ? 30 : 38);
    // Junco e folhas ao pé do esteio.
    return p.line(6, h - 1, 8, h - 9, 'green').line(0, h - 1, 1, h - 12, 'green').line(5, h - 1, 5, h - 7, 'lime').outline();
  }
  if (n === 1) {
    // A parede do fundo, na sombra, e o telhado inclinado, com feixes amarrados.
    p.rect(5, 14, 56, 40, 'dusk');
    for (let x = 6; x < 60; x += 3) p.rect(x, 14, 2, 40, 'ink');
    post(p, 4, 14, 40); post(p, 59, 8, 46);
    thatch(p, [[0, 16], [62, 2], [66, 8], [3, 22]]);
    for (const [x, y] of [[12, 14], [29, 10], [46, 6]]) p.rect(x, y, 2, 7, 'plum');
    return p.outline();
  }
  if (n === 2) {
    thatch(p, [[3, 24], [63, 24], [62, 60], [4, 60]], ['plum', 'red', 'orange']);
    thatch(p, [[0, 30], [8, 15], [22, 4], [33, 1], [44, 4], [58, 15], [66, 30], [54, 26], [33, 23], [12, 26]]);
    p.outline();
    doorway(p, 'ink', 'plum');
    p.rect(29, 1, 8, 3, 'plum').rect(31, 0, 4, 2, 'orange');
    // Uma guirlanda de flores sobre a porta.
    for (const [x, y, c] of [[14, 26, 'white'], [21, 22, 'yellow'], [32, 20, 'white'], [43, 22, 'yellow'], [51, 26, 'white']] as [number, number, Color][]) p.rect(x - 1, y, 5, 2, 'green').rect(x, y - 1, 3, 3, c).set(x + 1, y, 'orange');
    return p;
  }
  // A varanda à sombra, embaixo; em cima, a casinha com a janela acesa.
  p.rect(4, 32, 58, 40, 'ink');
  for (let x = 8; x < 60; x += 6) p.rect(x, 34, 1, 38, 'dusk');
  p.rect(5, 50, 56, 1, 'dusk');
  post(p, 3, 30, 42); post(p, 60, 30, 42);
  p.rect(8, 15, 50, 16, 'orange');
  for (let y = 18; y < 31; y += 4) p.rect(8, y, 50, 1, 'red');
  p.rect(0, 29, 66, 4, 'red').rect(0, 29, 66, 1, 'orange').rect(0, 32, 66, 1, 'plum');
  thatch(p, [[0, 18], [10, 3], [20, 0], [46, 0], [56, 3], [66, 18], [56, 15], [10, 15]]);
  p.outline();
  p.rect(38, 18, 11, 9, 'plum').rect(39, 19, 9, 7, 'yellow').rect(43, 19, 1, 7, 'plum').rect(39, 22, 9, 1, 'plum').rect(18, 18, 8, 11, 'plum').rect(19, 19, 6, 10, 'red').set(23, 24, 'yellow');
  // O corrimão da varanda de cima e a rede de folhas pendurada.
  for (const x of [1, 6, 11, 16, 28, 33, 52, 57, 62]) p.rect(x, 25, 1, 4, 'plum');
  p.rect(1, 25, 16, 1, 'yellow').rect(28, 25, 6, 1, 'yellow').rect(52, 25, 12, 1, 'yellow');
  for (const [x, l] of [[12, 4], [20, 6], [31, 3], [44, 6], [53, 4]]) p.rect(x, 33, 1, l, 'green').set(x + 1, 33 + l - 1, 'lime');
  return p;
}
