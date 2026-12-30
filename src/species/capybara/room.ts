import { mid, Px, type Tone } from '../../art/px';
import { BAL } from '../../data/balance';
import { FLOORS, open, roomArt, WALL } from '../room';

/** Dentro do abrigo de junco: feixes em pé, amarrados com corda, e uma esteira trançada no chão. */
export const ROOM_ART = roomArt('capybara', [
  ['cosy hut wall of tied vertical brown reeds', 'woven straw mat', 'abrigo de junco'],
  ['cosy cottage wall of warm plaster with dark timber beams and hanging herbs', 'light wooden floorboards', 'cabana de palha'],
  ['stilt house wall of pale green boards with white trim and a fishing net', 'polished wooden deck with a round green rug', 'palafita'],
]);
const REED: Tone[] = [mid('ink', 'orange'), mid('ink', 'yellow'), mid('dusk', 'yellow'), mid('ink', 'yellow')];

export function room(path: string): Px {
  const level = Number(path[5]), w = BAL.room.wide[level - 1], floor = path.endsWith('-floor');
  if (level === 2) return floor ? boards(w, [mid('slate', 'yellow'), mid('dusk', 'yellow'), mid('silver', 'yellow')], mid('ink', 'yellow')) : cottage(w);
  if (level === 3) return floor ? deck(w) : stilts(w);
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
/** Tábuas largas, vindas da parede para nós. */
function boards(w: number, tones: Tone[], seam: Tone): Px {
  const p = new Px(w, FLOORS);
  for (let y = 0; y < FLOORS; y++) for (let x = 0; x < w; x++) { const u = (x - w / 2) / (1 + (y / FLOORS) * 0.16) + w, n = Math.floor(u / 16); p.set(x, y, u % 16 < 1 || (y + n * 13) % 41 === 0 ? seam : (x + n * 11 + Math.floor(y / 4) * 3) % 19 === 0 ? seam : tones[(n * 5) % tones.length]); }
  return p.rect(0, 0, w, 2, 'ink').rect(0, FLOORS - 3, w, 1, tones[2]).rect(0, FLOORS - 2, w, 2, 'ink');
}
/** A cabana: reboco claro, vigas escuras e ervas secando. */
function cottage(w: number): Px {
  const p = new Px(w, WALL).rect(0, 0, w, WALL, mid('slate', 'yellow'));
  for (let y = 0; y < WALL; y++) for (let x = 0; x < w; x++) { const v = (x * 37 + y * 71 + ((x * y) % 11) * 17) % 101; if (v < 5) p.set(x, y, mid('silver', 'yellow')); else if (v > 97) p.set(x, y, mid('dusk', 'yellow')); }
  const beam = (x: number, y: number, bw: number, bh: number) => p.rect(x, y, bw, bh, mid('ink', 'orange')).rect(x, y, bw, 1, mid('dusk', 'orange')).rect(x, y + bh - 1, bw, 1, mid('ink', 'red'));
  beam(0, WALL - 46, w, 6); beam(0, WALL - 5, w, 5);
  for (const x of [0, 66, w - 96, w - 6]) p.rect(x, 0, 6, WALL, mid('ink', 'orange')).rect(x, 0, 1, WALL, mid('dusk', 'orange')).rect(x + 5, 0, 1, WALL, mid('ink', 'red'));
  open(p, 2, mid('ink', 'orange'), mid('orange', 'plum'), true);
  // Ervas e uma réstia de cebolas penduradas na viga.
  for (const [x, c] of [[80, 'green'], [88, 'teal'], [w - 84, 'green'], [w - 76, 'orange'], [w - 68, 'teal']] as const) { p.line(x, WALL - 40, x, WALL - 37, 'plum'); for (let i = 0; i < 7; i++) p.line(x, WALL - 37 + i, x - 2 + (i % 3) * 2, WALL - 35 + i, c === 'orange' && i % 2 ? 'yellow' : c); }
  return p;
}
/** A palafita: tábuas verde-claras, rodapé branco e uma rede de pesca. */
function stilts(w: number): Px {
  const p = new Px(w, WALL);
  for (let y = 0; y < WALL; y++) for (let x = 0; x < w; x++) { const n = Math.floor(x / 9); p.set(x, y, x % 9 === 8 ? 'teal' : x % 9 === 0 ? mid('green', 'white') : (y + n * 19) % 53 === 0 ? 'teal' : (x * 7 + n * 5 + Math.floor(y / 5) * 11) % 37 === 0 ? mid('green', 'slate') : mid('green', 'silver')); }
  p.rect(0, WALL - 47, w, 5, 'white').rect(0, WALL - 43, w, 1, 'silver').rect(0, WALL - 7, w, 7, 'white').rect(0, WALL - 7, w, 1, 'silver').rect(0, WALL - 1, w, 1, 'slate');
  open(p, 3, 'white', mid('orange', 'yellow'), true);
  // A rede, com boias, em arco entre dois pregos.
  const x0 = 76, x1 = Math.round(w / 2) - 26;
  for (let x = x0; x <= x1; x++) { const q = (x - x0) / (x1 - x0), sag = Math.round(Math.sin(q * Math.PI) * 14); for (let y = 0; y <= sag; y++) if ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0) p.set(x, WALL - 40 + y, mid('dusk', 'yellow')); p.set(x, WALL - 40 + sag, mid('ink', 'yellow')); }
  for (const q of [0.2, 0.5, 0.8]) { const x = x0 + (x1 - x0) * q, y = WALL - 39 + Math.sin(q * Math.PI) * 14; p.blob(x, y, 2.6, 2.6, ['plum', 'red', 'orange']); }
  return p;
}
function deck(w: number): Px {
  const p = boards(w, [mid('orange', 'slate'), mid('dusk', 'orange'), mid('plum', 'yellow')], mid('ink', 'orange')), cx = w * 0.42;
  // Um tapete redondo de capim trançado, achatado pela distância.
  for (let y = 0; y < FLOORS; y++) for (let x = 0; x < w; x++) { const r = Math.hypot((x - cx) / 62, (y - 24) / 13); if (r < 1) p.set(x, y, r > 0.92 ? 'teal' : Math.floor(r * 7) % 2 ? mid('green', 'yellow') : mid('green', 'teal')); }
  return p;
}
