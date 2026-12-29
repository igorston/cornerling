import { Texture } from 'pixi.js';
import { SPECIES } from '../species';
import { draw } from './draw';
import { ART, type ArtDef } from './manifest';
import { mid, PAL, rgbOf, type Color, type Tone } from './px';

/** PNGs que existirem em assets/ substituem o desenho por código. Vão embutidos no HTML final. */
const files = import.meta.glob('/assets/**/*.png', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const canvases = new Map<string, HTMLCanvasElement>();
const textures = new Map<string, Texture>();

async function paint(a: ArtDef): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = a.w;
  c.height = a.h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const src = files[`/assets/${a.id}.png`];
  if (src) {
    try {
      const img = new Image();
      img.src = src;
      await img.decode();
      g.imageSmoothingEnabled = false;
      g.drawImage(img, 0, 0, a.w, a.h);
      return c;
    } catch { console.warn(`assets/${a.id}.png não abriu; usando o desenho do jogo`); }
  }
  g.putImageData(new ImageData(draw(a.id).rgba(), a.w, a.h), 0, 0);
  return c;
}
export async function loadArt(): Promise<void> {
  await Promise.all(ART.map(async (a) => { canvases.set(a.id, await paint(a)); }));
}

/** Cores das capas de livro da lojinha. Sem nenhuma, a capa é vermelha. */
const COVERS: Record<string, Partial<Record<Color, Color>>> = { 'book-blue': { red: 'blue', plum: 'navy', orange: 'sky' }, 'book-green': { red: 'green', plum: 'teal', orange: 'lime' }, 'book-plum': { red: 'plum', plum: 'ink', orange: 'red' }, 'book-grey': { red: 'slate', plum: 'dusk', orange: 'silver' } };
/** O verde de cada estação: `grass` para o gramado e o capim, `trees` para o bosque, os arbustos e a árvore. O verão é como está desenhado. */
const GREENS: Record<string, Partial<Record<Color, Tone>>> = {
  'grass-autumn': { lime: 'yellow', teal: 'plum+teal' }, 'trees-autumn': { lime: 'yellow', green: 'orange', teal: 'plum+teal' },
  'grass-winter': { lime: 'yellow', green: 'green+yellow', teal: 'plum+teal' }, 'trees-winter': { lime: 'silver', green: 'green+slate', teal: 'slate+teal' },
  'grass-spring': {}, 'trees-spring': { lime: 'orange+white', green: 'green+lime' },
};
/** As trocas de cor de uma variação, escrita como `especie:variacao`. */
const swapOf = (key: string): Partial<Record<Color, Tone>> => { const [sp, v] = key.split(':'); if (sp === 'cover') return COVERS[v] ?? {}; if (sp === 'season') return GREENS[v] ?? {}; return SPECIES.find((s) => s.id === sp)?.variants[v]?.swap ?? {}; };
/** Troca as cores da paleta pelas da variação. */
function recolor(from: HTMLCanvasElement, el: string): HTMLCanvasElement {
  // Cada cor e cada meio-tom da paleta, com o que vira nesta variação.
  const to_ = swapOf(el), names = Object.keys(PAL) as Color[];
  const swap = new Map<number, number>(names.flatMap((a, i) => names.slice(i).map((b): [number, number] => [rgbOf(mid(a, b)), rgbOf(mid(a, b), to_)])));
  const c = document.createElement('canvas');
  c.width = from.width;
  c.height = from.height;
  const g = c.getContext('2d')!, img = from.getContext('2d')!.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const to = d[i + 3] ? swap.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) : undefined;
    if (to !== undefined) { d[i] = to >> 16; d[i + 1] = (to >> 8) & 255; d[i + 2] = to & 255; }
  }
  g.putImageData(img, 0, 0);
  return c;
}
function canvas(id: string, el: string): HTMLCanvasElement {
  const base = canvases.get(id);
  if (!base) throw new Error(`Arte não carregada: ${id}`);
  if (!el || !Object.keys(swapOf(el)).length) return base;
  const key = `${id}@${el}`;
  if (!canvases.has(key)) canvases.set(key, recolor(base, el));
  return canvases.get(key)!;
}
export function tex(id: string, el = ''): Texture {
  const key = `${id}@${el}`;
  let t = textures.get(key);
  if (!t) {
    t = Texture.from(canvas(id, el));
    t.source.scaleMode = 'nearest';
    if (id.startsWith('bg/')) t.source.addressMode = 'repeat';
    textures.set(key, t);
  }
  return t;
}
/** Camada de neve sobre uma arte: cobre o topo de cada coluna de pixels. Serve também para imagens de IA. `extra` engrossa. */
export function snowTex(id: string, extra = 0): Texture {
  const key = `${id}@neve`;
  let t = textures.get(key);
  if (!t) {
    const from = canvas(id, ''), c = document.createElement('canvas');
    c.width = from.width;
    c.height = from.height;
    const g = c.getContext('2d')!, d = from.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    for (let x = 0; x < c.width; x++) for (let y = 0; y < c.height; y++) {
      if (!d[(y * c.width + x) * 4 + 3]) continue;
      const deep = 2 + Math.round(extra * (1 + Math.sin(x * 0.9) * 0.4 + Math.sin(x * 2.3) * 0.4)) + ((x * 7) % 5 === 0 ? 2 : (x * 3) % 4 === 0 ? 1 : 0);
      g.fillStyle = '#f4f4f4';
      g.fillRect(x, y, 1, deep);
      g.fillStyle = '#94b0c2';
      g.fillRect(x, y + deep, 1, 1);
      break;
    }
    t = Texture.from(c);
    t.source.scaleMode = 'nearest';
    if (id.startsWith('bg/')) t.source.addressMode = 'repeat';
    textures.set(key, t);
  }
  return t;
}
export const artUrl = (id: string, el = ''): string => canvas(id, el).toDataURL();
