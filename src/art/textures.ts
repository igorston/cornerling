import { Texture } from 'pixi.js';
import { ELEMENTS, type Element } from '../data/traits';
import { draw } from './draw';
import { ART, type ArtDef } from './manifest';
import { PAL, type Color } from './px';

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

/** Troca as cores da paleta pelas do elemento. */
function recolor(from: HTMLCanvasElement, el: Element): HTMLCanvasElement {
  const swap = new Map<number, number>(Object.entries(ELEMENTS[el].swap).map(([a, b]) => [PAL[a as Color], PAL[b as Color]]));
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
function canvas(id: string, el: Element): HTMLCanvasElement {
  const base = canvases.get(id);
  if (!base) throw new Error(`Arte não carregada: ${id}`);
  if (el === 'normal') return base;
  const key = `${id}@${el}`;
  if (!canvases.has(key)) canvases.set(key, recolor(base, el));
  return canvases.get(key)!;
}
export function tex(id: string, el: Element = 'normal'): Texture {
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
export const artUrl = (id: string, el: Element = 'normal'): string => canvas(id, el).toDataURL();
