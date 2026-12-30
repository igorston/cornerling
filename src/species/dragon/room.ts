import { mid, Px, type Tone } from '../../art/px';
import { BAL } from '../../data/balance';
import { FLOORS, open, roomArt, WALL, windowHole, within } from '../room';

/** Dentro da toca de pedra: blocos irregulares, musgo e cristais que nascem nos cantos. */
export const ROOM_ART = roomArt('dragon', [
  ['cosy cave wall of rough dark grey stone blocks with moss and small cyan crystals', 'packed dark earth with flat grey stones', 'toca de pedra'],
  ['deep blue crystal cave wall with large glowing crystals and small stalactites', 'smooth dark blue rock with tiny glints', 'gruta de cristal'],
  ['castle room wall of neat grey bricks with red banners and gold trim', 'grey stone tiles with a long red carpet', 'torre do tesouro'],
]);
const noise = (x: number, y: number) => ((x * 73 + y * 151 + ((x * y) % 13) * 29) % 97) / 97;

export function room(path: string): Px {
  const level = Number(path[5]), w = BAL.room.wide[level - 1], floor = path.endsWith('-floor');
  if (level === 2) return floor ? grottoFloor(w) : grotto(w);
  if (level === 3) return floor ? towerFloor(w) : tower(w);
  if (path.endsWith('-floor')) {
    const p = new Px(w, FLOORS).rect(0, 0, w, FLOORS, mid('dusk', 'plum'));
    for (let y = 0; y < FLOORS; y++) for (let x = 0; x < w; x++) if (noise(x, y) > 0.93) p.set(x, y, y % 2 ? mid('ink', 'plum') : mid('plum', 'slate'));
    // Lajes achatadas, maiores perto de nós.
    for (let i = 0; i < 26; i++) {
      const y = 3 + ((i * 17) % (FLOORS - 8)), x = 6 + ((i * 61 + (i % 3) * 19) % (w - 12)), r = 5 + (y / FLOORS) * 6;
      p.blob(x, y, r, r * 0.34, ['dusk', 'slate', 'slate'], true).line(x - r * 0.7, y + r * 0.3, x + r * 0.7, y + r * 0.3, mid('ink', 'dusk'));
    }
    return p.rect(0, 0, w, 2, mid('ink', 'plum')).rect(0, FLOORS - 3, w, 1, 'slate').rect(0, FLOORS - 2, w, 2, 'ink');
  }
  const p = new Px(w, WALL).rect(0, 0, w, WALL, 'dusk');
  // Pedras assentadas à mão: cada fileira tem a sua altura, e cada pedra, a sua largura.
  for (let y = 0, row = 0; y < WALL; row++) {
    const h = 7 + ((row * 5) % 4);
    for (let x = -((row * 9) % 14), i = 0; x < w; i++) {
      const long = 11 + ((i * 7 + row * 3) % 10), tone: Tone = [mid('dusk', 'slate'), mid('dusk', 'slate'), 'slate', mid('dusk', 'plum')][(i * 3 + row * 5) % 4] as Tone;
      p.rect(x + 1, y + 1, long - 1, h - 1, tone).rect(x + 2, y + 1, long - 4, 1, tone === 'slate' ? mid('silver', 'slate') : 'slate').rect(x + 1, y + h - 1, long - 1, 1, mid('dusk', 'ink'));
      x += long;
    }
    y += h;
  }
  open(p, level, mid('ink', 'slate'), 'slate', false);
  // Musgo ao pé da parede e raízes finas no alto.
  for (let x = 0; x < w; x++) { const up = Math.round(1.5 + Math.sin(x * 0.31) * 1.2 + Math.sin(x * 0.83)); for (let i = 0; i < up; i++) if (p.get(x, WALL - 1 - i)) p.set(x, WALL - 1 - i, i === up - 1 ? 'green' : 'teal'); }
  // Cristais, em grupos.
  for (const [x, y, s] of [[8, WALL, 11], [15, WALL, 7], [w - 12, WALL, 13], [w - 20, WALL, 8], [w - 5, WALL, 7]]) {
    p.poly([[x - 3, y], [x - 2, y - s * 0.7], [x, y - s], [x + 2, y - s * 0.7], [x + 3, y]], 'sky').poly([[x, y], [x, y - s + 1], [x + 2, y - s * 0.7], [x + 2, y]], 'cyan').line(x - 3, y - 1, x - 2, y - s * 0.7, 'blue');
  }
  return p;
}
/** Um cristal em pé, ou pendurado do alto. */
function crystal(p: Px, x: number, y: number, s: number, down = false): void {
  const v = down ? -1 : 1, r = Math.max(2, s * 0.22);
  p.poly([[x - r, y], [x - r * 0.8, y - v * s * 0.7], [x, y - v * s], [x + r * 0.8, y - v * s * 0.7], [x + r, y]], 'sky').poly([[x, y], [x, y - v * (s - 1)], [x + r * 0.8, y - v * s * 0.7], [x + r, y]], 'cyan').line(x - r, y, x - r * 0.8, y - v * s * 0.7, 'blue');
  if (s > 9) p.line(x + r * 0.4, y - v * s * 0.3, x + r * 0.4, y - v * s * 0.6, 'white');
}
/** A gruta: rocha azul em ondas, estalactites e cristais grandes. */
function grotto(w: number): Px {
  const p = new Px(w, WALL);
  for (let y = 0; y < WALL; y++) for (let x = 0; x < w; x++) {
    const v = Math.sin(x * 0.07 + Math.sin(y * 0.16) * 1.6) + Math.sin(y * 0.21 + x * 0.03) * 0.7;
    p.set(x, y, v > 0.95 ? mid('blue', 'dusk') : v > 0.1 ? mid('navy', 'dusk') : v > -0.8 ? 'navy' : mid('ink', 'navy'));
    if (noise(x, y) > 0.985) p.set(x, y, 'sky');
  }
  open(p, 2, mid('dusk', 'navy'), mid('blue', 'sky'), false);
  for (let i = 0; i < w / 15; i++) { const x = 7 + i * 15 + (i % 3) * 3, long = 5 + ((i * 7) % 9); if (!within(windowHole(2), x, 40) && Math.abs(x - BAL.room.door) > 18) p.poly([[x - 3, WALL - 46], [x + 3, WALL - 46], [x, WALL - 46 + long]], mid('blue', 'dusk')).line(x + 2, WALL - 46, x, WALL - 47 + long, mid('blue', 'sky')); }
  p.rect(0, WALL - 48, w, 2, mid('blue', 'dusk'));
  for (const [x, s] of [[6, 16], [13, 10], [62, 8], [w - 40, 12], [w - 32, 20], [w - 24, 13], [w - 8, 17]]) crystal(p, x, WALL, s);
  return p;
}
function grottoFloor(w: number): Px {
  const p = new Px(w, FLOORS);
  for (let y = 0; y < FLOORS; y++) for (let x = 0; x < w; x++) { const v = Math.sin(x * 0.09 + y * 0.35) + Math.sin(x * 0.031 - y * 0.2); p.set(x, y, noise(x, y) > 0.975 ? 'cyan' : v > 1.1 ? mid('blue', 'dusk') : v > -0.6 ? mid('dusk', 'navy') : 'navy'); }
  return p.rect(0, 0, w, 2, mid('ink', 'navy')).rect(0, FLOORS - 3, w, 1, mid('blue', 'sky')).rect(0, FLOORS - 2, w, 2, 'ink');
}
/** A torre: tijolos certos, frisos dourados e estandartes. */
function tower(w: number): Px {
  const p = new Px(w, WALL);
  for (let y = 0; y < WALL; y++) for (let x = 0; x < w; x++) {
    const row = Math.floor(y / 6), at = (x + (row % 2) * 7) % 14, n = Math.floor((x + (row % 2) * 7) / 14);
    p.set(x, y, y % 6 === 5 || at === 0 ? 'dusk' : y % 6 === 0 ? mid('silver', 'slate') : (n * 7 + row * 5) % 6 === 0 ? mid('dusk', 'slate') : 'slate');
  }
  p.rect(0, WALL - 46, w, 4, 'red').rect(0, WALL - 46, w, 1, 'yellow').rect(0, WALL - 42, w, 1, 'orange').rect(0, WALL - 5, w, 5, mid('dusk', 'slate')).rect(0, WALL - 5, w, 1, 'yellow');
  open(p, 3, 'orange', 'yellow', true);
  for (const x of [84, w - 118, w - 14]) { p.rect(x - 6, WALL - 40, 12, 22, 'red').rect(x - 6, WALL - 40, 2, 22, 'plum').poly([[x - 6, WALL - 18], [x + 6, WALL - 18], [x, WALL - 12]], 'red').rect(x - 7, WALL - 41, 14, 2, 'yellow').rect(x - 1, WALL - 35, 3, 9, 'yellow').rect(x - 3, WALL - 32, 7, 3, 'yellow'); }
  return p;
}
function towerFloor(w: number): Px {
  const p = new Px(w, FLOORS);
  for (let y = 0; y < FLOORS; y++) { const k = 1 + (y / FLOORS) * 0.3; for (let x = 0; x < w; x++) { const u = Math.floor(((x - w / 2) / k + w) / 14), r = Math.floor(y / 7); p.set(x, y, y % 7 === 6 ? mid('dusk', 'slate') : (u + r) % 2 ? 'slate' : mid('silver', 'slate')); } }
  // Uma passadeira vermelha de lado a lado, com franja dourada.
  p.rect(0, 20, w, 12, 'red').rect(0, 20, w, 1, 'yellow').rect(0, 31, w, 1, 'yellow');
  for (let x = 6; x < w; x += 12) p.rect(x, 25, 3, 2, 'orange');
  return p.rect(0, 0, w, 2, 'dusk').rect(0, FLOORS - 3, w, 1, 'silver').rect(0, FLOORS - 2, w, 2, 'ink');
}
