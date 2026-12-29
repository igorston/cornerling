/** Paleta Sweetie 16 (GrafxKid, uso livre). Toda a arte, desenhada ou de IA, usa só estas cores. */
export const PAL = {
  ink: 0x1a1c2c, plum: 0x5d275d, red: 0xb13e53, orange: 0xef7d57, yellow: 0xffcd75, lime: 0xa7f070, green: 0x38b764, teal: 0x257179,
  navy: 0x29366f, blue: 0x3b5dc9, sky: 0x41a6f6, cyan: 0x73eff7, white: 0xf4f4f4, silver: 0x94b0c2, slate: 0x566c86, dusk: 0x333c57,
} as const;
export type Color = keyof typeof PAL;
/** Um meio-tom: a mistura de duas cores da paleta, em partes iguais. Quem troca as cores troca as duas e refaz a mistura. */
export type Tone = Color | `${Color}+${Color}`;
/** O que cada cor da paleta vira: outra cor, ou um meio-tom. */
export type Swap = Partial<Record<Color, Tone>>;
export const mid = (a: Color, b: Color): Tone => (a === b ? a : a < b ? `${a}+${b}` : `${b}+${a}`);
export function rgbOf(t: Tone, swap: Swap = {}): number {
  const [a, b = a] = (t.split('+') as Color[]).map((c): number => { const to = swap[c]; return to ? (to.includes('+') ? rgbOf(to) : PAL[to as Color]) : PAL[c]; });
  return a === b ? a : [16, 8, 0].reduce((sum, k) => sum | ((((a >> k) & 255) + ((b >> k) & 255)) >> 1) << k, 0);
}
/** Sombra, base e luz. */
export type Ramp = readonly [Color, Color, Color];
type P = readonly [number, number];

/** Uma grade de pixels com formas simples. Luz do alto, à direita. */
export class Px {
  readonly d: (Tone | null)[];
  constructor(readonly w: number, readonly h: number) { this.d = new Array(w * h).fill(null); }
  get(x: number, y: number): Tone | null { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
  set(x: number, y: number, c: Tone | null): this {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
    return this;
  }
  rect(x: number, y: number, w: number, h: number, c: Tone | null): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }
  /** Elipse sombreada. `on` limita a pintura ao que já está pintado. */
  blob(cx: number, cy: number, rx: number, ry: number, r: Ramp, on = false): this {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      if (nx * nx + ny * ny > 0.97 || (on && !this.get(x, y))) continue;
      const l = nx * 0.45 - ny * 0.85;
      this.set(x, y, l > 0.62 ? r[2] : l < -0.42 ? r[0] : r[1]);
    }
    return this;
  }
  poly(pts: P[], c: Tone): this {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) this.set(x, y, c);
    }
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, c: Tone): this {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    return this;
  }
  /** Desenho em texto: cada letra é uma cor de `key`; ponto é vazio. */
  map(x: number, y: number, rows: string[], key: Record<string, Color>): this {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (key[ch]) this.set(x + i, y + j, key[ch]); }));
    return this;
  }
  /** Copia a metade esquerda, espelhada, para a direita. */
  mirror(): this {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w / 2; x++) this.d[y * this.w + this.w - 1 - x] = this.get(x, y);
    return this;
  }
  outline(c: Color = 'ink'): this {
    const add: number[] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) add.push(y * this.w + x);
    }
    for (const i of add) this.d[i] = c;
    return this;
  }
  rgba(): Uint8ClampedArray<ArrayBuffer> {
    const out = new Uint8ClampedArray(this.w * this.h * 4);
    this.d.forEach((c, i) => { if (c) { const v = rgbOf(c); out.set([v >> 16, (v >> 8) & 255, v & 255, 255], i * 4); } });
    return out;
  }
}
