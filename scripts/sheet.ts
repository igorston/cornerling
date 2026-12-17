/** Todas as artes desenhadas por código, ampliadas, em uma imagem: npx tsx scripts/sheet.ts saida.png */
import { writeFileSync } from 'node:fs';
import { draw } from '../src/art/draw';
import { ART } from '../src/art/manifest';
import { png } from './png';

const Z = 4, W = 1500, H = 2100, out = new Uint8Array(W * H * 4);
for (let i = 0; i < W * H; i++) out.set([120, 130, 150, 255], i * 4);
let x = 10, y = 10, row = 0;
for (const a of ART) {
  const p = draw(a.id), c = p.rgba(), z = a.id.startsWith('bg/') ? 2 : Z;
  if (p.w !== a.w || p.h !== a.h) throw new Error(`${a.id}: desenho ${p.w}x${p.h}, manifesto ${a.w}x${a.h}`);
  if (x + p.w * z > W - 10) { x = 10; y += row + 10; row = 0; }
  for (let j = 0; j < p.h * z; j++) for (let i = 0; i < p.w * z; i++) {
    const s = (Math.floor(j / z) * p.w + Math.floor(i / z)) * 4;
    if (c[s + 3] && y + j < H) out.set(c.subarray(s, s + 4), ((y + j) * W + x + i) * 4);
  }
  x += p.w * z + 10; row = Math.max(row, p.h * z);
}
writeFileSync(process.argv[2], png(W, H, out));
