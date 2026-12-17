import { crc32, deflateSync } from 'node:zlib';

/** PNG RGBA e APNG mínimos, para não depender de biblioteca de imagem. */
const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}
function header(w: number, h: number): Buffer {
  const b = Buffer.alloc(13);
  b.writeUInt32BE(w, 0);
  b.writeUInt32BE(h, 4);
  b[8] = 8;
  b[9] = 6;
  return chunk('IHDR', b);
}
function pack(w: number, h: number, rgba: Uint8Array | Uint8ClampedArray): Buffer {
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  return deflateSync(raw, { level: 9 });
}
const END = chunk('IEND', Buffer.alloc(0));
export const png = (w: number, h: number, rgba: Uint8Array | Uint8ClampedArray): Buffer => Buffer.concat([SIGNATURE, header(w, h), chunk('IDAT', pack(w, h, rgba)), END]);

/** Animação sem fim, com `ms` por quadro. */
export function apng(w: number, h: number, frames: Uint8Array[], ms: number): Buffer {
  const u32 = (...v: number[]) => { const b = Buffer.alloc(v.length * 4); v.forEach((n, i) => b.writeUInt32BE(n, i * 4)); return b; };
  const out = [SIGNATURE, header(w, h), chunk('acTL', u32(frames.length, 0))];
  let seq = 0;
  frames.forEach((f, i) => {
    const time = Buffer.alloc(6);
    time.writeUInt16BE(ms, 0);
    time.writeUInt16BE(1000, 2);
    out.push(chunk('fcTL', Buffer.concat([u32(seq++, w, h, 0, 0), time])));
    out.push(i ? chunk('fdAT', Buffer.concat([u32(seq++), pack(w, h, f)])) : chunk('IDAT', pack(w, h, f)));
  });
  return Buffer.concat([...out, END]);
}
