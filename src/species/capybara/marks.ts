import type { Px, Tone } from '../../art/px';

/**
 * As marcas naturais da pelagem, pintadas por cima da peça pronta, nas cores de base: a troca de cores da variação vem depois.
 * `muzzle`: focinho claro. `paws`: patas escuras. `stripe`: um risco no dorso. `patches`: manchas brancas.
 */
export type Mark = 'muzzle' | 'paws' | 'stripe' | 'patches';
const FUR = new Set<Tone>(['red', 'orange', 'yellow', 'orange+red', 'orange+yellow', 'plum+red']);

export function mark(p: Px, path: string, marks: readonly string[]): void {
  const name = path.split('/')[1] ?? '', head = name.startsWith('head'), body = name.startsWith('body'), front = name.includes('-front'), back = name.includes('-back');
  const each = (f: (u: number, v: number, x: number, y: number, c: Tone) => Tone | null) => {
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const c = p.get(x, y); if (c && FUR.has(c)) { const t = f(x / p.w, y / p.h, x, y, c); if (t) p.set(x, y, t); } }
  };
  const shade = (c: Tone): Tone => (c === 'red' || c === 'plum+red' ? 'silver' : c === 'orange+red' ? 'silver+white' : 'white');
  if (marks.includes('patches')) {
    // Manchas grandes e irregulares: cada uma é a soma de alguns lóbulos, e a borda acompanha os tufos do pelo.
    const lobes: number[][] = body
      ? front || back ? [[0.2, 0.2, 0.26, 0.2], [0.32, 0.4, 0.17, 0.16], [0.86, 0.66, 0.2, 0.18], [0.74, 0.82, 0.14, 0.14]]
        : [[0.14, 0.16, 0.18, 0.24], [0.25, 0.36, 0.12, 0.22], [0.1, 0.44, 0.08, 0.16], [0.56, 0.84, 0.17, 0.2], [0.66, 0.66, 0.09, 0.18], [0.9, 0.12, 0.13, 0.28], [0.82, 0.3, 0.07, 0.14]]
      : head ? (front || back ? [[0.8, 0.22, 0.24, 0.22], [0.76, 0.46, 0.14, 0.16]] : [[0.2, 0.18, 0.2, 0.24], [0.34, 0.38, 0.13, 0.18], [0.14, 0.5, 0.1, 0.18]]) : [];
    each((u, v, x, y, c) => (lobes.some(([cx, cy, rx, ry]) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 < 0.8 + (((x * 5 + y * 3) % 7) / 7) * 0.4) ? shade(c) : null));
    if (name === 'leg') each((_, v, __, ___, c) => (v > 0.62 ? shade(c) : null));
  }
  if (marks.includes('stripe') && (body || name === 'head-back')) {
    // Mais largo no meio do dorso, some nas pontas.
    if (body && !front && !back) for (let x = 0; x < p.w; x++) {
      const u = x / p.w, deep = Math.round(Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.06) / 0.84))) * 1.4) * p.h * 0.1) + (x % 5 === 0 ? 1 : 0);
      if (u < 0.08 || u > 0.88) continue;
      let y = 0;
      while (y < p.h && !p.get(x, y)) y++;
      for (let j = 1; j <= deep; j++) { const c = p.get(x, y + j); if (c && FUR.has(c)) p.set(x, y + j, 'plum'); }
    } else if (back) each((u, _, __, y) => (Math.abs(u - 0.5) < (y % 4 === 0 ? 0.075 : 0.05) ? 'plum' : null));
  }
  if (marks.includes('muzzle') && head && !back) each((u, v, _, __, c) => ((front ? ((u - 0.5) / 0.3) ** 2 + ((v - 0.76) / 0.24) ** 2 < 1 : u > 0.72) ? (c === 'red' || c === 'plum+red' ? 'orange+white' : 'white+yellow') : null));
  if (marks.includes('paws') && name === 'leg') each((_, v) => (v > 0.5 ? 'plum' : null));
}
