import { mid, Px, type Color } from '../../art/px';
import { bricks, rim, soften, tiles, wood } from '../../art/texture';
import { DEN, denArt, doorway } from '../den';

/** A moradia do cachorro: casinha de madeira, chalé de toras e casa com varanda. */
export const DEN_ART = denArt('dog', [
  ['classic wooden dog house with a red gable roof and a bone sign', 'casinha de madeira'],
  ['cosy log cabin with a steep green roof, a stone chimney and a round lit window', 'chalé'],
  ['small two storey house with pale blue walls, red roof, white porch and a lit window', 'casa com varanda'],
]);
/** `path`: `den-1` a `den-3`, e `-front` para a beirada. */
export function den(path: string): Px {
  const p = raw(path);
  if (!path.endsWith('-front')) {
    if (path === 'den-1') tiles(p, ['red', 'plum'], [0, 0, DEN.w, 24]);
    if (path === 'den-2') tiles(p, ['green', 'teal'], [0, 0, DEN.w, 30]);
    if (path === 'den-3') { tiles(p, ['red', 'plum'], [0, 0, DEN.w, 20]); bricks(p, ['slate'], [0, 66, DEN.w, 6]); }
  }
  return rim(soften(wood(p, ['orange', 'yellow'])));
}
/** Telhado de duas águas: a face da luz à direita, e a tábua da beirada. */
function gable(p: Px, top: number, eave: number, over: number, [dark, light, edge]: [Color, Color, Color]): void {
  const c = DEN.w / 2;
  p.poly([[over, eave], [c, top], [c, eave]], dark).poly([[c, top], [DEN.w - over, eave], [c, eave]], light);
  for (let i = 0; i < 3; i++) p.line(over, eave + i, c, top + i, edge).line(c, top + i, DEN.w - over - 1, eave + i, edge);
}
/** Um osso de madeira, a placa de quem mora. */
function sign(p: Px, x: number, y: number): void {
  p.rect(x - 5, y, 10, 3, 'white').rect(x - 7, y - 1, 3, 2, 'white').rect(x - 7, y + 2, 3, 2, 'white').rect(x + 4, y - 1, 3, 2, 'white').rect(x + 4, y + 2, 3, 2, 'white').rect(x - 5, y + 2, 10, 1, 'silver');
}
function raw(path: string): Px {
  const n = Number(path[4]), h = DEN.tall[n - 1], p = new Px(DEN.w, h);
  if (path.endsWith('-front')) {
    // A beirada: tábua, tora ou coluna branca, com um tufo ao pé.
    if (n === 1) p.rect(3, h - 34, 6, 34, 'orange').rect(3, h - 34, 1, 34, 'red').rect(7, h - 34, 2, 34, 'yellow');
    else if (n === 2) { for (let y = h - 36; y < h; y += 6) p.rect(1, y, 8, 5, 'orange').rect(1, y + 4, 8, 1, 'red').rect(1, y, 8, 1, 'yellow').rect(1, y + 1, 2, 3, 'yellow'); }
    else p.rect(3, h - 38, 5, 38, 'white').rect(3, h - 38, 1, 38, 'silver').rect(2, h - 4, 7, 4, 'silver');
    return p.line(0, h - 1, 1, h - 8, 'green').line(9, h - 1, 10, h - 6, 'lime').outline();
  }
  if (n === 1) {
    p.rect(4, 20, 58, 34, 'orange');
    for (let y = 24; y < 54; y += 6) p.rect(4, y, 58, 1, 'red');
    p.rect(4, 20, 2, 34, 'red').rect(59, 20, 3, 34, 'yellow');
    gable(p, 0, 22, 0, ['plum', 'red', 'orange']);
    p.outline();
    doorway(p, 'ink', 'plum');
    sign(p, 33, 8);
    return p;
  }
  if (n === 2) {
    // Toras deitadas, com as pontas redondas nos cantos.
    for (let y = 26; y < 62; y += 6) p.rect(3, y, 60, 5, 'orange').rect(3, y, 60, 1, 'yellow').rect(3, y + 4, 60, 2, 'red').rect(1, y, 4, 5, 'yellow').rect(61, y, 4, 5, 'yellow').set(2, y + 2, 'red').set(63, y + 2, 'red');
    p.rect(47, 1, 8, 16, 'slate').rect(47, 1, 8, 2, 'silver');
    gable(p, 0, 28, 0, ['teal', 'green', 'yellow']);
    p.outline();
    doorway(p, 'ink', 'plum');
    // A janela redonda, no alto.
    p.blob(32.5, 14.5, 5, 5, ['plum', 'plum', 'plum']).blob(32.5, 14.5, 3.6, 3.6, ['orange', 'yellow', 'yellow']).rect(32, 11, 1, 7, 'plum').rect(29, 14, 8, 1, 'plum');
    return p;
  }
  // O andar de cima, com a janela acesa, e a varanda coberta embaixo.
  p.rect(6, 14, 54, 58, 'cyan+white');
  for (let y = 17; y < 72; y += 3) p.rect(6, y, 54, 1, mid('cyan', 'silver'));
  p.rect(3, 66, 60, 6, 'slate').rect(3, 66, 60, 1, 'silver');
  gable(p, 0, 17, 1, ['plum', 'red', 'white']);
  p.rect(0, 30, 66, 3, 'white').rect(0, 32, 66, 2, 'silver');
  p.outline();
  doorway(p, 'ink', 'white');
  p.rect(37, 18, 12, 11, 'white').rect(39, 19, 8, 8, 'yellow').rect(42, 19, 1, 8, 'white').rect(39, 22, 8, 1, 'white').rect(36, 28, 14, 1, 'silver');
  // Floreira na outra janela, fechada, e a placa no alto.
  p.rect(16, 18, 12, 11, 'white').rect(18, 19, 8, 8, 'blue').rect(21, 19, 1, 8, 'white').rect(15, 27, 14, 2, 'orange');
  for (const [x, c] of [[16, 'red'], [19, 'yellow'], [22, 'red'], [25, 'yellow']] as [number, Color][]) p.rect(x, 25, 2, 2, c).set(x, 26, 'green');
  sign(p, 33, 9);
  return p;
}
