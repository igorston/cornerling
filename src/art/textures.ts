import { Texture } from 'pixi.js';
import { changes, pieceFor, repaint } from './coat';
import { draw } from './draw';
import { ART, artDef, type ArtDef } from './manifest';

/** PNGs que existirem em assets/ substituem o desenho por código. Vão embutidos no HTML final. */
const files = import.meta.glob('/assets/**/*.png', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const canvases = new Map<string, HTMLCanvasElement>();
const textures = new Map<string, Texture>();

/** Desenha uma peça por código. Só na primeira vez que alguém a usa: com muitas espécies, desenhar todas na abertura faria esperar. */
function sketch(a: ArtDef): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = a.w;
  c.height = a.h;
  c.getContext('2d', { willReadFrequently: true })!.putImageData(new ImageData(draw(a.id).rgba(), a.w, a.h), 0, 0);
  return c;
}
async function paint(a: ArtDef): Promise<HTMLCanvasElement | null> {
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
  return null;
}
/** Abre as imagens de `assets/`, se houver; o resto é desenhado quando for usado. */
export async function loadArt(): Promise<void> {
  await Promise.all(ART.filter((a) => files[`/assets/${a.id}.png`]).map(async (a) => { const c = await paint(a); if (c) canvases.set(a.id, c); }));
}

/** O mesmo desenho, com as cores e as marcas de outra variação. */
function recolor(from: HTMLCanvasElement, id: string, el: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = from.width;
  c.height = from.height;
  const g = c.getContext('2d', { willReadFrequently: true })!, img = from.getContext('2d')!.getImageData(0, 0, c.width, c.height);
  repaint(img.data, c.width, c.height, id, el);
  g.putImageData(img, 0, 0);
  return c;
}
function canvas(id: string, el: string): HTMLCanvasElement {
  id = pieceFor(id, el);
  let base = canvases.get(id);
  if (!base) canvases.set(id, (base = sketch(artDef(id))));
  if (!el || !changes(el)) return base;
  const key = `${id}@${el}`;
  if (!canvases.has(key)) canvases.set(key, recolor(base, id, el));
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
/** O retrato sem as margens vazias: algumas cabeças têm folga para a orelha em pé, e no quadrinho pareceriam menores. */
function trimmed(c: HTMLCanvasElement): HTMLCanvasElement {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let [x0, y0, x1, y1] = [c.width, c.height, 0, 0];
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  const o = document.createElement('canvas');
  o.width = x1 - x0;
  o.height = y1 - y0;
  o.getContext('2d')!.drawImage(c, -x0, -y0);
  return o;
}
export const artUrl = (id: string, el = ''): string => { const c = canvas(id, el); return (/\/head/.test(id) ? trimmed(c) : c).toDataURL(); };
