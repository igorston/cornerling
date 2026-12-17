import type { Stage } from '../data/traits';
import { Px, type Color, type Ramp } from './px';

/** Peças do dragão em cada idade, sempre nas cores do dragão normal. Os elementos trocam as cores depois. */
const SKIN: Ramp = ['teal', 'green', 'lime'];
const BELLY: Ramp = ['orange', 'yellow', 'yellow'];
type P = [number, number];

export const FACES = ['', 'happy', 'sad', 'closed', 'open', 'blow', 'angry', 'sleepy', 'yawn', 'tongue', 'side'] as const;
export type Face = (typeof FACES)[number];

interface HeadShape {
  w: number; h: number;
  /** Centro e raios do crânio e do focinho. */
  skull: [number, number, number, number]; snout: [number, number, number, number];
  horns: P[][]; fins: P[][];
  /** Deslocamento do olho e da boca em relação ao filhote. */
  eye: P; mouth: P;
}
const HEAD: Record<Stage, HeadShape> = {
  baby: {
    w: 32, h: 30, skull: [14, 15.5, 10.5, 9.5], snout: [22, 19, 7.5, 5.6],
    horns: [[[9, 10], [2, 1], [4, 1], [14, 7]], [[15, 8], [11, 0], [13, 0], [20, 7]]],
    fins: [[[6, 14], [0, 13], [5, 18]], [[6, 18], [0, 19], [6, 23]]],
    eye: [0, 0], mouth: [0, 0],
  },
  teen: {
    w: 38, h: 35, skull: [16, 20, 11, 10], snout: [26.5, 23.5, 9.5, 5.8],
    horns: [[[10, 14], [1, 5], [1, 2], [4, 3], [16, 10]], [[17, 12], [11, 3], [12, 1], [15, 1], [23, 11]]],
    fins: [[[7, 17], [0, 14], [5, 22]], [[7, 22], [0, 22], [6, 27]], [[9, 27], [3, 30], [12, 29]]],
    eye: [3, 4], mouth: [6, 4.5],
  },
  adult: {
    w: 46, h: 41, skull: [19, 25, 12, 11], snout: [32, 29, 12.5, 6.4],
    horns: [[[12, 19], [3, 11], [0, 4], [2, 2], [6, 8], [18, 14]], [[20, 16], [13, 8], [12, 2], [14, 1], [18, 7], [27, 15]]],
    fins: [[[9, 21], [0, 17], [7, 27]], [[8, 27], [0, 27], [8, 33]], [[11, 33], [5, 37], [15, 35]]],
    eye: [7, 9], mouth: [13.5, 9.5],
  },
};

export function head(stage: Stage, face: Face): Px {
  const s = HEAD[stage], p = new Px(s.w, s.h), [ex, ey] = s.eye, mx = Math.round(s.mouth[0]), my = Math.round(s.mouth[1]);
  for (const h of s.horns) p.poly(h, 'yellow').line(h[1][0] + 1, h[1][1] + 1, h[0][0], h[0][1] - 1, 'orange');
  for (const f of s.fins) p.poly(f, 'orange');
  p.blob(...s.skull, SKIN).blob(...s.snout, SKIN);
  const open = face === 'open' || face === 'yawn';
  if (open) p.rect(17 + mx, 21 + my, 11, 5, 'plum').rect(19 + mx, 23 + my, 7, 2, 'red').rect(18 + mx, 26 + my, 8, 1, 'teal').set(25 + mx, 21 + my, 'white').set(19 + mx, 21 + my, 'white');
  if (face === 'tongue') p.rect(22 + mx, 23 + my, 4, 5, 'red');
  p.outline();

  const ink = (dx: number, dy: number, pts: P[]) => pts.forEach(([x, y]) => p.set(x + dx, y + dy, 'ink'));
  const smile: P[] = [[20, 22], [21, 23], [22, 23], [23, 23], [24, 23], [25, 23], [26, 22]];
  // focinho e boca
  p.set(27 + mx, 16 + my, 'teal').set(26 + mx, 16 + my, 'ink');
  if (face === 'happy') { ink(mx, my, [[18, 20], [19, 21], [20, 22], [21, 23], [22, 23], [23, 23], [24, 23], [25, 23], [26, 22], [27, 21]]); p.rect(21 + mx, 22 + my, 5, 1, 'red'); }
  else if (face === 'sad') ink(mx, my, [[20, 23], [21, 22], [22, 21], [23, 21], [24, 21], [25, 22], [26, 23]]);
  else if (face === 'closed' || face === 'sleepy') ink(mx, my, [[21, 22], [22, 23], [23, 23], [24, 23], [25, 22]]);
  else if (face === 'angry') { ink(mx, my, [[19, 23], [20, 22], [21, 21], [22, 21], [23, 21], [24, 21], [25, 21], [26, 21], [27, 22]]); p.set(21 + mx, 22 + my, 'white').set(25 + mx, 22 + my, 'white'); }
  else if (face === 'blow') { p.rect(26 + mx, 20 + my, 3, 3, 'plum'); ink(mx, my, [[25, 20], [25, 21], [25, 22], [26, 19], [27, 19], [26, 23], [27, 23]]); }
  else if (!open) ink(mx, my, smile);
  // olho
  const eyeMap = (rows: string[]) => p.map(14 + ex, 10 + ey, rows, { w: 'white', i: 'ink', g: 'green', t: 'teal' });
  if (face === 'closed' || face === 'yawn') ink(ex, ey, [[14, 15], [15, 16], [16, 16], [17, 16], [18, 15]]);
  else if (face === 'happy') ink(ex, ey, [[14, 15], [15, 14], [16, 13], [17, 14], [18, 15], [14, 16], [18, 16]]);
  else if (face === 'sleepy') eyeMap(['.ttt.', 'ttttt', 'ttttt', 'iiiii', 'wiiiw', '.iii.']);
  else if (face === 'side') eyeMap(['.www.', 'wwwww', 'iwwww', 'iiwww', 'iiwww', '.www.']);
  else {
    eyeMap(['.www.', 'wwiiw', 'wiiwi', 'wiiii', 'wiiii', '.iii.']);
    if (face === 'sad') { p.map(13 + ex, 9 + ey, ['...ggg', '.ggggg', 'ggg...'], { g: 'green' }); ink(ex, ey, [[13, 11], [14, 11], [15, 10], [16, 10], [17, 9], [18, 9]]); p.set(14 + ex, 17 + ey, 'sky').set(14 + ex, 18 + ey, 'cyan'); }
    if (face === 'angry') { p.map(13 + ex, 9 + ey, ['ggg...', 'ggggg.', '...ggg'], { g: 'green' }); ink(ex, ey, [[13, 9], [14, 9], [15, 10], [16, 10], [17, 11], [18, 11], [19, 12]]); }
  }
  if (face !== 'sad' && face !== 'angry') p.rect(12 + ex, 18 + ey, 3, 2, 'orange');
  return p;
}

/** De costas: só a nuca, os chifres e a crista. */
export function headBack(stage: Stage): Px {
  const s = HEAD[stage], p = new Px(s.w, s.h), [cx, cy, rx, ry] = s.skull, l = cx + 3;
  const far = s.horns[0][1][1];
  p.poly([[l - 8, cy - 5], [l - 12, far + 1], [l - 9, far + 1], [l - 2, cy - 7]], 'yellow').poly([[l + 8, cy - 5], [l + 12, far + 1], [l + 9, far + 1], [l + 2, cy - 7]], 'yellow');
  p.blob(l, cy, rx, ry, SKIN);
  p.outline();
  for (let i = 0; i < 3; i++) p.poly([[l - 3, cy - 5 + i * 5], [l, cy - 9 + i * 5], [l + 4, cy - 5 + i * 5], [l, cy - 3 + i * 5]], 'orange');
  return p;
}

/** Crescimento das outras peças em relação ao filhote. */
export const GROW: Record<Stage, number> = { baby: 1, teen: 1.18, adult: 1.42 };

export function body(stage: Stage, back = false): Px {
  const k = GROW[stage], p = new Px(Math.round(26 * k), Math.round(24 * k));
  const n = (v: number) => v * k;
  if (!back) for (const [x, y] of [[4, 6], [2, 11], [3, 16]]) p.poly([[n(x + 4), n(y - 2)], [n(x - 3), n(y)], [n(x + 4), n(y + 4)]], 'orange');
  p.blob(n(13) - 0.4 * (k - 1), n(13.5), n(9.5), n(9.5), SKIN).blob(n(13), n(6), n(6.5), n(5), SKIN);
  if (back) {
    p.outline();
    for (let i = 0; i < 4; i++) p.poly([[n(10.5), n(5 + i * 5)], [n(13), n(1.5 + i * 5)], [n(16), n(5 + i * 5)], [n(13), n(6.5 + i * 5)]], 'orange');
    return p;
  }
  p.blob(n(18), n(14), n(5.5), n(8), BELLY, true);
  for (const y of [10, 13, 16, 19]) p.line(Math.round(n(15)), Math.round(n(y)), Math.round(n(20)), Math.round(n(y)), 'orange');
  return p.outline();
}
export function tail(stage: Stage): Px {
  const k = GROW[stage], p = new Px(Math.round(26 * k), Math.round(18 * k));
  for (let i = 0; i <= 28; i++) {
    const t = i / 28, r = (4.2 - t * 2.4) * k;
    p.blob((20.5 - t * 14.5) * k, (13 + Math.sin(t * 2.6) * 2 - t * t * 6) * k - 0.4, r, r, SKIN);
  }
  p.poly([[7 * k, 10 * k], [1, 8 * k], [3 * k, 1.2 * k], [9 * k, 7 * k]], 'orange').line(2 * k, 7 * k, 7 * k, 8 * k, 'red');
  return p.outline();
}
export function wing(stage: Stage): Px {
  const k = stage === 'adult' ? 1.6 : GROW[stage], p = new Px(Math.round(26 * k), Math.round(24 * k));
  const at = (pts: P[]) => pts.map(([x, y]) => [x * k, y * k] as P);
  const line = (x0: number, y0: number, x1: number, y1: number, c: Color) => p.line(x0 * k, y0 * k, x1 * k, y1 * k, c);
  p.poly(at([[23, 21], [19, 4], [10, 1.4], [1.4, 7], [5, 11], [4, 16], [10, 15], [12, 21], [17, 18]]), 'orange');
  p.poly(at([[23, 21], [12, 12], [4, 16], [10, 15], [12, 21], [17, 18]]), 'red');
  line(22, 20, 19, 4, 'teal'); line(21, 20, 18, 4, 'green'); line(18, 4, 10, 1.6, 'green'); line(9, 2, 2, 7, 'green');
  line(18, 5, 5, 11, 'red'); line(19, 8, 12, 20, 'plum');
  return p.outline();
}
export function arm(stage: Stage): Px {
  const k = GROW[stage], p = new Px(Math.round(11 * k), Math.round(11 * k));
  p.blob(4 * k, 4 * k, 3.2 * k, 3.2 * k, SKIN).blob(6.5 * k, 6.5 * k, 2.6 * k, 2.4 * k, SKIN);
  return p.outline().set(9 * k - 0.5, 8 * k - 0.5, 'white').set(8 * k - 0.5, 9 * k - 0.5, 'white');
}
export function leg(stage: Stage): Px {
  const k = GROW[stage], p = new Px(Math.round(15 * k), Math.round(13 * k));
  p.blob(6 * k, 5 * k, 4.6 * k, 4.6 * k, SKIN).blob(8 * k, 9.5 * k, 5 * k, 2.4 * k, SKIN);
  return p.outline().set(11 * k - 0.5, 11 * k - 0.5, 'white').set(13 * k - 0.8, 10 * k - 0.5, 'white');
}
