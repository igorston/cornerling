import { mid, type Px, type Tone } from '../../art/px';
import { rim, soften } from '../../art/texture';
import type { Stage } from '../species';

/**
 * O acabamento das peças do dragão: escamas, placas da barriga, anéis nos chifres e as dobras onde uma peça encosta na outra.
 * Entra por cima do desenho pronto e nunca muda o contorno, para poses, enfeites e a boca continuarem no lugar.
 */
const SKIN = ['teal', 'green', 'lime'];

/** Escamas em arco, só em parte do corpo: cheias, elas viram ruído em tão poucos pixels. */
function scales(p: Px, seed: number, most: number): void {
  const out: [number, number, Tone][] = [];
  for (let row = 0; row * 3 < p.h; row++) for (let col = -1; col * 4 < p.w; col++) {
    const x = col * 4 + (row % 2) * 2 + 1, y = row * 3 + 1;
    if ((col * 31 + row * 17 + seed * 7 + ((col * row) % 5) * 3) % 10 >= most) continue;
    // O arco inteiro precisa cair na pele, longe do contorno.
    const at = [[x, y], [x + 1, y + 1], [x + 2, y]] as const, c = p.get(x + 1, y);
    if (!c || !SKIN.includes(c) || at.some(([i, j]) => p.get(i, j) !== c) || p.get(x + 1, y + 2) !== c || p.get(x + 1, y - 1) !== c) continue;
    const t = c === 'teal' ? mid('teal', 'green') : c === 'lime' ? mid('lime', 'green') : mid('green', 'teal');
    for (const [i, j] of at) out.push([i, j, t]);
  }
  for (const [x, y, t] of out) p.set(x, y, t);
}
/** Onde a peça se junta ao corpo, o traço preto vira uma dobra da cor da pele. */
function fold(p: Px, here: (x: number, y: number) => boolean): void {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) === 'ink' && here(x / p.w, y / p.h)) {
    const by = [p.get(x + 1, y), p.get(x - 1, y), p.get(x, y + 1), p.get(x, y - 1)].some((c) => c && SKIN.includes(c));
    if (by) p.set(x, y, 'teal');
  }
}
/** Anéis nos chifres, mais escuros que o resto, e a ponta clara. Nos do filhote, tão finos, só cabem pontos. */
function horns(p: Px, low: number, tiny: boolean): void {
  for (let y = 0; y < low; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) === 'yellow') p.set(x, y, y < low * 0.22 ? mid('yellow', 'white') : (tiny ? (x + y * 2) % 5 : (y + (x >> 2)) % 4) === 0 ? mid('yellow', 'orange') : 'yellow');
}
/** `name`: a peça, como `head-happy` ou `leg-front`. */
export function finish(p: Px, name: string, stage: Stage): Px {
  const few = stage === 'baby' ? 4 : 5;
  soften(p);
  if (name.startsWith('head')) {
    // O rosto fica limpo: escamas só na nuca e no alto da cabeça.
    const face = name === 'head-back' ? null : p;
    horns(p, Math.round(p.h * 0.36), stage === 'baby');
    if (!face) scales(p, 3, few);
    else { const q = [...p.d]; scales(p, 3, few); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (name.startsWith('head-front') ? y > p.h * 0.42 : x > p.w * 0.4 || y > p.h * 0.72) p.set(x, y, q[y * p.w + x]); }
    if (!name.startsWith('head-front')) fold(p, (x, y) => y > 0.8 && x < 0.62);
  } else if (name.startsWith('body')) scales(p, 1, few + 1);
  else if (name.startsWith('tail')) scales(p, 5, few);
  else if (name.startsWith('leg')) { scales(p, 2, few); fold(p, (x, y) => y < 0.5 && (name === 'leg' ? x < 0.86 : true)); }
  else if (name === 'arm') { scales(p, 4, few - 1); fold(p, (x, y) => x + y < 0.85); }
  return rim(p);
}
