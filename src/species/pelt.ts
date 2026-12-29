import { mid, type Px, type Tone } from '../art/px';

/** O pelo curto de quem tem pelagem, nas cores de base: sombra, base e luz. Serve a todas as espécies de pelo. */
export const FUR = ['red', 'orange', 'yellow'];

/** Fios curtos, caindo para trás e para baixo, em tufos soltos: o corpo todo riscado viraria ruído. */
export function hairs(p: Px, seed: number, most: number, back = -1): void {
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
export function fold(p: Px, here: (x: number, y: number) => boolean, into: Tone = 'red'): void {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) === 'ink' && here(x / p.w, y / p.h)) {
    const by = [p.get(x + 1, y), p.get(x - 1, y), p.get(x, y + 1), p.get(x, y - 1)].some((c) => c && FUR.includes(c));
    if (by) p.set(x, y, into);
  }
}
