import { mid, Px, type Tone } from '../../art/px';
import { BAL } from '../../data/balance';
import { FLOORS, open, roomArt, WALL } from '../room';

/** Dentro da casinha de madeira: tábuas deitadas, vigas nos cantos e um chão de assoalho. */
export const ROOM_ART = roomArt('dog', Array.from({ length: 3 }, () => ['cosy wooden dog house wall of dark horizontal planks with beams', 'worn wooden floorboards', 'casinha de madeira']));
const PLANK: Tone[] = [mid('ink', 'orange'), mid('dusk', 'orange'), mid('ink', 'orange'), mid('orange', 'plum')];

export function room(path: string): Px {
  const level = Number(path[5]), w = BAL.room.wide[level - 1];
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
