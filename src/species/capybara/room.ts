import { mid, Px, type Tone } from '../../art/px';
import { BAL } from '../../data/balance';
import { FLOORS, open, roomArt, WALL } from '../room';

/** Dentro do abrigo de junco: feixes em pé, amarrados com corda, e uma esteira trançada no chão. */
export const ROOM_ART = roomArt('capybara', Array.from({ length: 3 }, () => ['cosy hut wall of tied vertical brown reeds', 'woven straw mat', 'abrigo de junco']));
const REED: Tone[] = [mid('ink', 'orange'), mid('ink', 'yellow'), mid('dusk', 'yellow'), mid('ink', 'yellow')];

export function room(path: string): Px {
  const level = Number(path[5]), w = BAL.room.wide[level - 1];
  if (path.endsWith('-floor')) {
    const p = new Px(w, FLOORS);
    // O trançado: quadrados que alternam o sentido da palha, e uma faixa verde na beira.
    for (let y = 0; y < FLOORS; y++) for (let x = 0; x < w; x++) {
      const cx = Math.floor((x + (y >> 2)) / 9), cy = Math.floor(y / 5), across = (cx + cy) % 2 === 0;
      p.set(x, y, (across ? y % 5 === 4 : (x + (y >> 2)) % 9 === 8) ? mid('ink', 'yellow') : across ? (y % 5 < 1 ? mid('silver', 'yellow') : mid('slate', 'yellow')) : (x + y) % 3 ? mid('slate', 'yellow') : mid('dusk', 'yellow'));
    }
    p.rect(0, 0, w, 2, mid('ink', 'orange')).rect(0, 4, w, 1, 'teal').rect(0, FLOORS - 8, w, 1, 'teal').rect(0, FLOORS - 3, w, 1, mid('silver', 'yellow'));
    return p.rect(0, FLOORS - 2, w, 2, 'ink');
  }
  const p = new Px(w, WALL);
  for (let x = 0; x < w; x++) {
    const reed = Math.floor(x / 4), tone = REED[(reed * 7 + (reed % 5)) % 4];
    for (let y = 0; y < WALL; y++) {
      const knot = (y + reed * 23) % 31 === 0;
      p.set(x, y, x % 4 === 3 ? mid('ink', 'plum') : knot ? mid('ink', 'orange') : x % 4 === 1 && (y + reed * 5) % 13 < 8 ? mid('dusk', 'yellow') : tone);
    }
  }
  // Duas voltas de corda, com um nó a cada tanto.
  for (const y of [WALL - 40, WALL - 9]) { p.rect(0, y, w, 3, mid('plum', 'yellow')).rect(0, y + 2, w, 1, mid('ink', 'orange')); for (let x = 6; x < w; x += 18) p.rect(x, y - 1, 3, 5, mid('orange', 'yellow')).rect(x + 2, y - 1, 1, 5, mid('ink', 'orange')); }
  open(p, level, mid('ink', 'orange'), mid('plum', 'yellow'), false);
  // Folhas penduradas sobre a janela e a porta.
  for (const [x0, x1] of [[BAL.room.door - 18, BAL.room.door + 18], [w / 2 - 17, w / 2 + 17]]) for (let x = Math.round(x0); x < x1; x += 4) {
    const top = WALL - (x0 < w / 3 ? 41 : 37), long = 3 + ((x * 7) % 4);
    p.line(x, top, x + 1, top + long, 'teal').line(x + 1, top, x + 2, top + long - 1, 'green').set(x + 2, top, 'lime');
  }
  return p;
}
