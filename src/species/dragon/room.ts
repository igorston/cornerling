import { mid, Px, type Tone } from '../../art/px';
import { BAL } from '../../data/balance';
import { FLOORS, open, roomArt, WALL } from '../room';

/** Dentro da toca de pedra: blocos irregulares, musgo e cristais que nascem nos cantos. */
export const ROOM_ART = roomArt('dragon', Array.from({ length: 3 }, () => ['cosy cave wall of rough dark grey stone blocks with moss and small cyan crystals', 'packed dark earth with flat grey stones', 'toca de pedra']));
const noise = (x: number, y: number) => ((x * 73 + y * 151 + ((x * y) % 13) * 29) % 97) / 97;

export function room(path: string): Px {
  const level = Number(path[5]), w = BAL.room.wide[level - 1];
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
