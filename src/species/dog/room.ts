import { mid, Px, type Tone } from '../../art/px';
import { BAL } from '../../data/balance';
import { FLOORS, open, roomArt, WALL, windowHole, within } from '../room';

/** Dentro da casinha de madeira: tábuas deitadas, vigas nos cantos e um chão de assoalho. */
export const ROOM_ART = roomArt('dog', [
  ['cosy wooden dog house wall of dark horizontal planks with beams', 'worn wooden floorboards', 'casinha de madeira'],
  ['log cabin wall of round stacked logs with pennants', 'dark floorboards with a plaid rug', 'chalé'],
  ['bright room with pale blue striped wallpaper and white wainscot', 'honey colored parquet floor', 'casa com varanda'],
]);
const PLANK: Tone[] = [mid('ink', 'orange'), mid('dusk', 'orange'), mid('ink', 'orange'), mid('orange', 'plum')];

export function room(path: string): Px {
  const level = Number(path[5]), w = BAL.room.wide[level - 1], floor = path.endsWith('-floor');
  if (level === 2) return floor ? plaid(w) : cabin(w);
  if (level === 3) return floor ? parquet(w) : parlor(w);
  if (path.endsWith('-floor')) {
    const p = new Px(w, FLOORS);
    // Tábuas que vêm da parede para nós, abrindo um pouco para os lados.
    for (let y = 0; y < FLOORS; y++) for (let x = 0; x < w; x++) {
      const u = (x - w / 2) / (1 + (y / FLOORS) * 0.16) + w, n = Math.floor(u / 13), seam = u % 13 < 1, end = (y + n * 17) % 37 === 0;
      p.set(x, y, seam || end ? mid('ink', 'yellow') : (x * 3 + n * 7 + Math.floor(y / 3)) % 17 === 0 ? mid('ink', 'yellow') : n % 3 ? mid('dusk', 'yellow') : mid('slate', 'yellow'));
    }
    return p.rect(0, 0, w, 2, mid('ink', 'orange')).rect(0, FLOORS - 3, w, 1, mid('silver', 'yellow')).rect(0, FLOORS - 2, w, 2, 'ink');
  }
  const p = new Px(w, WALL);
  for (let y = 0; y < WALL; y++) for (let x = 0; x < w; x++) {
    const row = Math.floor(y / 8), n = Math.floor((x + row * 41) / 58), at = (x + row * 41) % 58;
    p.set(x, y, y % 8 === 7 || at === 0 ? mid('ink', 'red') : (at === 3 || at === 55) && y % 8 === 3 ? 'ink' : y % 8 === 0 ? mid('orange', 'slate') : (x + row * 13 + (y % 8) * 5) % 23 < 5 && y % 8 > 1 ? mid('ink', 'red') : PLANK[(n * 3 + row) % 4]);
  }
  // Rodapé, viga de cima e dois esteios.
  p.rect(0, WALL - 5, w, 5, mid('dusk', 'orange')).rect(0, WALL - 5, w, 1, mid('orange', 'slate')).rect(0, WALL - 1, w, 1, 'ink');
  p.rect(0, WALL - 46, w, 6, mid('ink', 'orange')).rect(0, WALL - 46, w, 1, mid('orange', 'slate')).rect(0, WALL - 40, w, 1, 'ink');
  for (const x of [0, w - 6]) p.rect(x, 0, 6, WALL, mid('ink', 'orange')).rect(x + (x ? 0 : 5), 0, 1, WALL, 'ink').rect(x + (x ? 1 : 0), 0, 1, WALL, mid('orange', 'slate'));
  open(p, level, mid('orange', 'plum'), mid('orange', 'yellow'), true);
  // Cortininhas de pano na janela, abertas.
  const c = Math.round(w / 2);
  for (const s of [-1, 1]) for (let y = 0; y < 13; y++) { const long = Math.max(2, 7 - Math.floor(y / 3)), x = s < 0 ? c - 14 : c + 14 - long; p.rect(x, WALL - 32 + y, long, 1, y % 4 < 2 ? 'blue' : 'sky').set(s < 0 ? x + long - 1 : x, WALL - 32 + y, 'navy'); }
  // A plaquinha de osso sobre a porta.
  const x = BAL.room.door, y = WALL - 44;
  p.rect(x - 5, y, 10, 3, 'white').rect(x - 7, y - 1, 3, 2, 'white').rect(x - 7, y + 2, 3, 2, 'white').rect(x + 4, y - 1, 3, 2, 'white').rect(x + 4, y + 2, 3, 2, 'white').rect(x - 5, y + 2, 10, 1, 'silver');
  return p;
}
/** O chalé: toras deitadas e uma fileira de bandeirinhas. */
function cabin(w: number): Px {
  const p = new Px(w, WALL);
  for (let y = 0; y < WALL; y++) for (let x = 0; x < w; x++) { const r = y % 9, row = Math.floor(y / 9), v = (x * 5 + row * 31 + Math.floor((x + row * 13) / 7) * 3) % 29; p.set(x, y, r === 8 ? mid('ink', 'plum') : r === 0 ? mid('orange', 'slate') : r < 3 ? mid('dusk', 'orange') : r > 6 ? mid('ink', 'red') : v < 2 ? mid('ink', 'red') : mid('ink', 'orange')); }
  open(p, 2, mid('orange', 'plum'), mid('orange', 'yellow'), true);
  const colors = ['red', 'yellow', 'green', 'sky'] as const, y = (x: number) => WALL - 43 + Math.round(Math.sin((((x - 58) % 60) / 60) * Math.PI) * 4);
  for (let x = 58; x < w; x++) p.set(x, y(x), 'plum');
  for (let x = 63, i = 0; x < w - 6; x += 12, i++) if (!within(windowHole(2), x, 36, 4)) p.poly([[x - 3, y(x) + 1], [x + 4, y(x) + 1], [x, y(x) + 8]], colors[i % 4]);
  return p;
}
function plaid(w: number): Px {
  const p = new Px(w, FLOORS);
  for (let y = 0; y < FLOORS; y++) for (let x = 0; x < w; x++) { const u = (x - w / 2) / (1 + (y / FLOORS) * 0.16) + w, n = Math.floor(u / 12); p.set(x, y, u % 12 < 1 || (y + n * 19) % 39 === 0 ? mid('ink', 'yellow') : n % 3 ? mid('dusk', 'yellow') : mid('ink', 'yellow')); }
  // O tapete xadrez.
  const x0 = Math.round(w * 0.24), x1 = Math.round(w * 0.62);
  for (let y = 14; y < 36; y++) for (let x = x0 - (y >> 2); x < x1 + (y >> 2); x++) { const a = x % 12 < 5, b = y % 8 < 3; p.set(x, y, a && b ? 'plum' : a || b ? 'red' : mid('red', 'yellow')); }
  p.rect(x0 - 3, 14, x1 - x0 + 6, 1, 'yellow').rect(x0 - 8, 35, x1 - x0 + 16, 1, 'yellow');
  return p.rect(0, 0, w, 2, 'ink').rect(0, FLOORS - 3, w, 1, mid('slate', 'yellow')).rect(0, FLOORS - 2, w, 2, 'ink');
}
/** A casa com varanda: papel de parede listrado, com patinhas, e meia parede branca. */
function parlor(w: number): Px {
  const p = new Px(w, WALL);
  for (let y = 0; y < WALL; y++) for (let x = 0; x < w; x++) p.set(x, y, x % 16 < 8 ? mid('silver', 'sky') : mid('cyan', 'silver'));
  for (let i = 0; i < w / 16; i++) for (let j = 0; j < 4; j++) { const x = i * 16 + 11 - (j % 2) * 8, y = 8 + j * 17; p.rect(x, y + 1, 2, 2, 'white').set(x - 1, y, 'white').set(x + 2, y, 'white').set(x, y - 1, 'white').set(x + 1, y - 1, 'white'); }
  p.rect(0, WALL - 13, w, 13, 'white').rect(0, WALL - 13, w, 1, 'silver').rect(0, WALL - 11, w, 1, mid('silver', 'white')).rect(0, WALL - 2, w, 2, 'silver');
  for (let x = 6; x < w; x += 18) p.rect(x, WALL - 9, 12, 6, mid('silver', 'white')).rect(x + 1, WALL - 8, 11, 5, 'white');
  p.rect(0, WALL - 48, w, 4, 'white').rect(0, WALL - 44, w, 1, 'silver');
  open(p, 3, 'white', mid('orange', 'yellow'), true);
  const c = Math.round(w / 2);
  for (const s of [-1, 1]) for (let y = 0; y < 20; y++) { const long = Math.max(3, 9 - Math.floor(y / 4)), x = s < 0 ? c - 16 : c + 16 - long; p.rect(x, WALL - 34 + y, long, 1, y % 5 < 3 ? 'yellow' : mid('orange', 'yellow')); }
  return p.rect(c - 19, WALL - 36, 38, 2, 'orange');
}
function parquet(w: number): Px {
  const p = new Px(w, FLOORS);
  // Tacos em espinha de peixe.
  for (let y = 0; y < FLOORS; y++) for (let x = 0; x < w; x++) { const col = Math.floor(x / 10), k = (y + (col % 2 ? x % 10 : 9 - (x % 10))) % 6; p.set(x, y, k === 0 ? mid('dusk', 'yellow') : x % 10 === 0 ? mid('dusk', 'yellow') : (Math.floor((y + (col % 2 ? x % 10 : 9 - (x % 10))) / 6) + col) % 3 ? mid('slate', 'yellow') : mid('silver', 'yellow')); }
  return p.rect(0, 0, w, 2, 'slate').rect(0, FLOORS - 3, w, 1, 'yellow').rect(0, FLOORS - 2, w, 2, 'ink');
}
