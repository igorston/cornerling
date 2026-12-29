import { mid, type Px, type Tone } from '../../art/px';
import { rim, soften } from '../../art/texture';

/**
 * O acabamento das peças da capivara: pelo curto, penteado para trás, e as dobras onde uma peça encosta na outra.
 * Entra por cima do desenho pronto e nunca muda o contorno, para poses, enfeites e a boca continuarem no lugar.
 */
const FUR = ['red', 'orange', 'yellow'];

/** Fios curtos, caindo para trás e para baixo, em tufos soltos: o corpo todo riscado viraria ruído. */
function coat(p: Px, seed: number, most: number, back = -1): void {
  const out: [number, number, Tone][] = [];
  for (let row = 0; row * 3 < p.h; row++) for (let col = 0; col * 4 < p.w; col++) {
    const x = col * 4 + (row % 2) * 2 + 1, y = row * 3 + 1;
    if ((col * 23 + row * 41 + seed * 7 + ((col * row) % 7) * 3) % 10 >= most) continue;
    const at = [[x, y], [x + back, y + 1]] as const, c = p.get(x, y);
    if (!c || !FUR.includes(c) || at.some(([i, j]) => p.get(i, j) !== c) || p.get(x, y - 1) !== c || p.get(x + back, y + 2) !== c) continue;
    const t = c === 'yellow' ? mid('yellow', 'orange') : c === 'orange' ? mid('orange', 'red') : mid('red', 'orange');
    for (const [i, j] of at) out.push([i, j, t]);
  }
  for (const [x, y, t] of out) p.set(x, y, t);
}
/** Onde a peça se junta ao corpo, o traço preto vira uma dobra da cor do pelo. */
function fold(p: Px, here: (x: number, y: number) => boolean): void {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) === 'ink' && here(x / p.w, y / p.h)) {
    const by = [p.get(x + 1, y), p.get(x - 1, y), p.get(x, y + 1), p.get(x, y - 1)].some((c) => c && FUR.includes(c));
    if (by) p.set(x, y, 'red');
  }
}
/** `name`: a peça, como `head-happy` ou `body-back`. */
export function finish(p: Px, name: string): Px {
  soften(p);
  if (name.startsWith('head-front')) { /* O rosto de frente fica limpo. */ }
  else if (name.startsWith('head')) {
    // Pelo só na nuca e na bochecha: olho, focinho e boca ficam limpos.
    const q = [...p.d];
    coat(p, 3, 5);
    if (name !== 'head-back') for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (x > p.w * 0.4) p.set(x, y, q[y * p.w + x]);
    fold(p, (x, y) => x < 0.3 && y > 0.45);
  } else if (name.startsWith('body')) coat(p, 1, 5, name === 'body' ? -1 : 1);
  else if (name === 'leg') { coat(p, 2, 4); fold(p, (_, y) => y < 0.42); }
  return rim(p);
}
