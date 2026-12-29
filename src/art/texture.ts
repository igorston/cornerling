import { mid, type Color, type Px, type Tone } from './px';

/** Acabamentos que dão matéria ao desenho sem mudar o contorno: volume, madeira, pedra, telha e folha. */
const FAMILIES: Color[][] = [['plum', 'red', 'orange', 'yellow', 'white'], ['teal', 'green', 'lime'], ['navy', 'blue', 'sky', 'cyan', 'white'], ['ink', 'dusk', 'slate', 'silver', 'white']];
/** Duas cores vizinhas em uma mesma escala de luz? */
const near = (a: Color, b: Color): boolean => FAMILIES.some((f) => f.includes(a) && f.includes(b) && Math.abs(f.indexOf(a) - f.indexOf(b)) === 1);
/** A cor um passo mais escura, na escala dela. */
export const darker = (c: Color): Color => ({ white: 'silver', yellow: 'orange', orange: 'red', red: 'plum', plum: 'ink', lime: 'green', green: 'teal', teal: 'ink', cyan: 'sky', sky: 'blue', blue: 'navy', navy: 'ink', silver: 'slate', slate: 'dusk', dusk: 'ink', ink: 'ink' } as Record<Color, Color>)[c];
const plain = (t: Tone | null): t is Color => !!t && !t.includes('+');

/** Um meio-tom entre duas faixas de cor: de três tons por volume passa a cinco. Traços finos ficam como estão. */
export function soften(p: Px): Px {
  const out: [number, number, Tone][] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const a = p.get(x, y);
    if (!plain(a) || a === 'ink') continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const b = p.get(x + dx, y + dy);
      // Só entre duas áreas largas, e do lado mais escuro, para a luz não encolher.
      if (!plain(b) || b === 'ink' || !near(a, b) || darker(b) !== a) continue;
      if (p.get(x - dx, y - dy) === a && p.get(x + dx * 2, y + dy * 2) === b) { out.push([x, y, mid(a, b)]); break; }
    }
  }
  for (const [x, y, t] of out) p.set(x, y, t);
  return p;
}
/** O contorno do lado da luz (em cima e à direita) toma a cor escura do que contorna; o da sombra continua preto. */
export function rim(p: Px): Px {
  const out: [number, number, Tone][] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (p.get(x, y) !== 'ink') continue;
    const up = !p.get(x, y - 1), right = !p.get(x + 1, y);
    if (!up && !right) continue;
    const inner = up ? p.get(x, y + 1) : p.get(x - 1, y);
    if (plain(inner) && inner !== 'ink') { let c = darker(inner); if (c === 'orange' || c === 'silver' || c === 'green' || c === 'sky') c = darker(c); out.push([x, y, mid(c, 'ink')]); }
  }
  for (const [x, y, t] of out) p.set(x, y, t);
  return p;
}
type Box = readonly [x: number, y: number, w: number, h: number];
const each = (p: Px, box: Box | null, of: Color[], f: (x: number, y: number, c: Color) => Tone | null): Px => {
  const [x0, y0, w, h] = box ?? [0, 0, p.w, p.h], out: [number, number, Tone][] = [];
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const c = p.get(x, y); if (plain(c) && of.includes(c)) { const t = f(x, y, c); if (t) out.push([x, y, t]); } }
  for (const [x, y, t] of out) p.set(x, y, t);
  return p;
};
/** Veios da madeira, ao longo da tábua: `up` para tábua em pé. */
export const wood = (p: Px, of: Color[], up = false, box: Box | null = null): Px => each(p, box, of, (x, y, c) => {
  const [a, b] = up ? [x, y] : [y, x], v = (a * 7 + Math.floor((b + a * 5) / 6) * 3) % 11;
  return v < 2 ? mid(c, darker(c)) : null;
});
/** Pedras assentadas: juntas desencontradas e um grão aqui e ali. */
export const bricks = (p: Px, of: Color[], box: Box | null = null, w = 8, h = 5): Px => each(p, box, of, (x, y, c) => {
  const row = Math.floor(y / h), at = (x + (row % 2) * (w >> 1)) % w;
  return y % h === 0 || at === 0 ? mid(c, darker(c)) : y % h === 1 && at < w - 1 && c !== 'white' && c === 'silver' && (x + row) % 5 === 0 ? 'white' : null;
});
/** Telhas em escama, com a borda de baixo na sombra. */
export const tiles = (p: Px, of: Color[], box: Box | null = null): Px => each(p, box, of, (x, y, c) => {
  const row = Math.floor(y / 3), at = (x + (row % 2) * 2) % 4;
  return y % 3 === 2 && at !== 1 ? mid(c, darker(c)) : y % 3 === 0 && at === 1 && c === 'red' ? mid('red', 'orange') : null;
});
/** Folhas: tufinhos em meio-tom, mais claros em cima e mais escuros embaixo. */
export const leaves = (p: Px, of: Color[] = ['green', 'teal', 'lime']): Px => each(p, null, of, (x, y, c) => {
  const v = (x * 13 + y * 29 + ((x * y) % 7) * 5) % 23;
  if (v === 0 || (v === 9 && p.get(x - 1, y) === c)) return c === 'lime' ? mid('lime', 'yellow') : c === 'green' ? mid('green', 'lime') : mid('teal', 'green');
  return v === 4 || v === 5 ? mid(c, darker(c)) : null;
});
/** Grão da pedra bruta e do metal gasto. */
export const speckle = (p: Px, of: Color[]): Px => each(p, null, of, (x, y, c) => { const v = (x * 31 + y * 17 + ((x * x + y) % 5) * 3) % 29; return v < 2 ? mid(c, darker(c)) : null; });
