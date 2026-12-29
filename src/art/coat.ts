import { SPECIES } from '../species';
import { ARTS } from '../species/arts';
import { mid, PAL, Px, rgbOf, type Color, type Swap, type Tone } from './px';

/** Cores das capas de livro da lojinha. Sem nenhuma, a capa é vermelha. */
const COVERS: Record<string, Swap> = { 'book-blue': { red: 'blue', plum: 'navy', orange: 'sky' }, 'book-green': { red: 'green', plum: 'teal', orange: 'lime' }, 'book-plum': { red: 'plum', plum: 'ink', orange: 'red' }, 'book-grey': { red: 'slate', plum: 'dusk', orange: 'silver' } };
/** O verde de cada estação: `grass` para o gramado e o capim, `trees` para o bosque, os arbustos e a árvore. O verão é como está desenhado. */
const GREENS: Record<string, Swap> = {
  'grass-autumn': { lime: 'yellow', teal: 'plum+teal' }, 'trees-autumn': { lime: 'yellow', green: 'orange', teal: 'plum+teal' },
  'grass-winter': { lime: 'yellow', green: 'green+yellow', teal: 'plum+teal' }, 'trees-winter': { lime: 'silver', green: 'green+slate', teal: 'slate+teal' },
  'grass-spring': {}, 'trees-spring': { lime: 'orange+white', green: 'green+lime' },
};
/** O que um nome de cores muda em um desenho: `especie:variacao`, `especie:variacao:raro`, `cover:capa` ou `season:verde`. */
export function lookOf(key: string): { swap: Swap; marks: readonly string[] } {
  const [kind, name, rare] = key.split(':');
  if (kind === 'cover') return { swap: COVERS[name] ?? {}, marks: [] };
  if (kind === 'season') return { swap: GREENS[name] ?? {}, marks: [] };
  const v = SPECIES.find((s) => s.id === kind)?.variants[name];
  if (!v) return { swap: {}, marks: [] };
  // O raro troca as cores da variação, mas as marcas dela continuam. Só o albino tem os olhos rosados.
  return { swap: rare === 'albino' || rare === 'shiny' ? v.rares[rare] : v.swap, marks: rare === 'albino' ? [...v.marks, 'pink'] : v.marks };
}
const TONES = new Map<number, Tone>((Object.keys(PAL) as Color[]).flatMap((a, i, all) => all.slice(i).map((b): [number, Tone] => [rgbOf(mid(a, b)), mid(a, b)])));

/** Olhos rosados: a pupila é o preto que toca o branco do olho e não encosta no contorno. */
function pinkEyes(p: Px): void {
  const out: [number, number][] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (p.get(x, y) !== 'white') continue;
    const seen = new Set<string>(), todo: [number, number][] = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    let edge = false;
    const eye: [number, number][] = [];
    while (todo.length && eye.length < 40) {
      const [i, j] = todo.pop()!, k = `${i},${j}`, c = p.get(i, j);
      if (seen.has(k) || (c !== 'ink' && c !== 'teal')) continue;
      if (c === 'teal' && !eye.length) continue;
      seen.add(k);
      eye.push([i, j]);
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => p.get(i + a, j + b))) edge = true;
      if (c === 'ink') todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    if (!edge && eye.length > 1 && eye.length < 24) out.push(...eye);
  }
  for (const [x, y] of out) p.set(x, y, 'red');
}
/** Refaz as cores de um desenho pronto, no lugar. Cor que não é da paleta (de uma imagem de fora) fica como está. */
export function repaint(d: Uint8ClampedArray, w: number, h: number, id: string, key: string): void {
  const { swap, marks } = lookOf(key), p = new Px(w, h), kind = id.slice(0, id.indexOf('/')), path = id.slice(kind.length + 1);
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3]) p.d[i] = TONES.get((d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]) ?? null;
  // Fora da paleta conta como cheio, para não virar borda.
  const pink = marks.includes('pink') && /\/(head|bare|perk)/.test(id) ? p.d.map((c) => c) : null;
  if (pink) pinkEyes(p);
  const eyes = pink ? p.d.map((c, i) => c !== pink[i]) : null;
  const own = marks.filter((m) => m !== 'pink');
  if (own.length) ARTS[kind]?.mark?.(p, path, own);
  for (let i = 0; i < w * h; i++) {
    const c = p.d[i];
    if (!c) continue;
    const v = eyes?.[i] ? PAL.red : rgbOf(c, swap);
    d[i * 4] = v >> 16; d[i * 4 + 1] = (v >> 8) & 255; d[i * 4 + 2] = v & 255;
  }
}
/** A peça que esta variação usa no lugar de `id`: em quase todas, a mesma. */
export function pieceFor(id: string, key: string): string {
  const at = id.indexOf('/'), swap = key ? ARTS[id.slice(0, at)]?.swap : undefined;
  return swap ? `${id.slice(0, at)}/${swap(id.slice(at + 1), lookOf(key).marks)}` : id;
}
/** Este nome de cores muda alguma coisa? */
export const changes = (key: string): boolean => { const { swap, marks } = lookOf(key); return marks.length > 0 || Object.keys(swap).length > 0; };
