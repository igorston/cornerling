import type { Px, Tone } from '../../art/px';

/**
 * As marcas naturais da pelagem, pintadas por cima da peça pronta. Usam duas cores à parte, que cada pelagem troca pelas suas:
 * `lime` e `green` são a marca e a sombra dela; `blue` e `navy`, a sela das costas.
 * `perk` não se pinta: diz que as orelhas são em pé.
 */
export type Mark = 'muzzle' | 'brows' | 'chest' | 'socks' | 'tip' | 'mask' | 'patches' | 'saddle' | 'perk';
const DARK = new Set<Tone>(['red', 'plum+red', 'plum']), MID = new Set<Tone>(['orange', 'yellow', 'orange+red', 'orange+yellow']);
/** Onde fica cada coisa nas imagens de cabeça, em fração do tamanho. */
const HEADS = /^(bare|head|perk)/;

export function mark(p: Px, path: string, marks: readonly string[]): void {
  const name = path.split('/')[1] ?? '', has = (m: Mark) => marks.includes(m), rump = name.endsWith('-back'), front = name.includes('-front'), side = !rump && !front;
  const head = HEADS.test(name), ear = name.startsWith('ear');
  const paint = (where: (u: number, v: number, x: number, y: number) => boolean, light: Tone = 'lime', dark: Tone = 'green', all = false) => {
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const c = p.get(x, y);
      if (!c || !(DARK.has(c) || MID.has(c)) || (!all && c === 'plum') || !where((x + 0.5) / p.w, (y + 0.5) / p.h, x, y)) continue;
      p.set(x, y, DARK.has(c) ? dark : light);
    }
  };
  const oval = (cx: number, cy: number, rx: number, ry: number) => (u: number, v: number) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 < 1;
  const rough = (cx: number, cy: number, rx: number, ry: number) => (u: number, v: number, x: number, y: number) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 < 0.8 + (((x * 5 + y * 3) % 7) / 7) * 0.4;
  if (has('saddle')) {
    if (name === 'body') paint((u, v, x) => v < 0.56 + (x % 3) * 0.05 && u < 0.84, 'blue', 'navy');
    if (name === 'body-back') paint((_, v, x) => v < 0.6 + (x % 3) * 0.05, 'blue', 'navy');
    if (name === 'neck') paint((u, v) => u < 0.4 && v > 0.3, 'blue', 'navy');
    if (name.startsWith('tail')) paint(() => true, 'blue', 'navy');
    if (name === 'hind') paint((u, v) => v < 0.26 && u < 0.7, 'blue', 'navy');
  }
  if (has('patches')) {
    if (ear) paint(() => true, 'lime', 'green', true);
    if (name === 'body') { paint(rough(0.2, 0.2, 0.24, 0.42)); paint(rough(0.62, 0.12, 0.17, 0.36)); }
    if (name === 'body-back') paint(rough(0.3, 0.25, 0.4, 0.4));
    if (name === 'body-front') paint(rough(0.85, 0.3, 0.26, 0.34));
    if (name.startsWith('tail')) paint((_, v) => v > 0.55);
    if (head && side) paint(rough(0.36, 0.52, 0.24, 0.14));
    if (head && !side) { paint((u, v) => (u < 0.27 || u > 0.73) && v < 0.8, 'lime', 'green', true); paint(rough(rump ? 0.3 : 0.7, 0.45, 0.2, 0.22)); }
  }
  if (has('mask')) {
    if (head && side) paint((u, v) => v > 0.66 - Math.max(0, u - 0.42) * 0.1 && u > 0.3);
    if (head && front) paint((u, v) => v > 0.62 || (v > 0.44 && Math.abs(u - 0.5) > 0.06 && Math.abs(u - 0.5) < 0.26));
  }
  if (has('muzzle')) {
    if (head && side) paint((u, v) => u > 0.58 && v > 0.64);
    if (head && front) paint(oval(0.5, 0.78, 0.2, 0.17));
  }
  if (has('brows')) {
    // No pelo escuro, um aro cinza separa o olho aberto do rosto.
    if (head && !rump) {
      const near = (x: number, y: number, r: number, c: Tone) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if ((r > 1 || !i || !j) && p.get(x + i, y + j) === c) return true; return false; };
      const ring: [number, number][] = [];
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const c = p.get(x, y); if (c && (DARK.has(c) || MID.has(c)) && near(x, y, 1, 'ink') && near(x, y, 2, 'white')) ring.push([x, y]); }
      for (const [x, y] of ring) p.set(x, y, 'slate');
    }
    if (head && side) paint(oval(0.55, 0.46, 0.06, 0.035));
    if (head && front) { paint(oval(0.34, 0.43, 0.06, 0.035)); paint(oval(0.66, 0.43, 0.06, 0.035)); }
  }
  if (has('chest')) {
    if (name === 'body') paint((u, v) => ((u - 0.98) / 0.2) ** 2 + ((v - 0.66) / 0.42) ** 2 < 1 || (v > 0.8 && u > 0.25));
    if (name === 'body-front') paint(oval(0.5, 0.55, 0.26, 0.5));
    if (name === 'neck') paint((u, v) => u > 0.62 && v > 0.35);
  }
  if (has('socks')) {
    if (name === 'leg') paint((_, v) => v > 0.55);
    if (name === 'hind') paint((_, v) => v > 0.68);
  }
  if (has('tip') && name.startsWith('tail')) paint((_, v) => v < 0.34);
}
