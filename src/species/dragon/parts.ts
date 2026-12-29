import { Px, type Color, type Ramp } from '../../art/px';
import type { Stage } from '../species';

/** Peças do dragão em cada idade, sempre nas cores do dragão normal. Os elementos trocam as cores depois. */
const SKIN: Ramp = ['teal', 'green', 'lime'];
const BELLY: Ramp = ['orange', 'yellow', 'yellow'];
type P = [number, number];

export const FACES = ['', 'happy', 'sad', 'closed', 'open', 'blow', 'angry', 'sleepy', 'yawn', 'tongue', 'side', 'lap'] as const;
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

/** Abertura da boca na imagem da cabeça. */
export const mouthOf = (stage: Stage): [number, number] => [26 + Math.round(HEAD[stage].mouth[0]), 24 + Math.round(HEAD[stage].mouth[1])];
export function head(stage: Stage, face: Face): Px {
  const s = HEAD[stage], p = new Px(s.w, s.h), [ex, ey] = s.eye, mx = Math.round(s.mouth[0]), my = Math.round(s.mouth[1]);
  for (const h of s.horns) p.poly(h, 'yellow').line(h[1][0] + 1, h[1][1] + 1, h[0][0], h[0][1] - 1, 'orange');
  for (const f of s.fins) p.poly(f, 'orange');
  p.blob(...s.skull, SKIN).blob(...s.snout, SKIN);
  const open = face === 'open' || face === 'yawn';
  if (open) p.rect(17 + mx, 21 + my, 11, 5, 'plum').rect(19 + mx, 23 + my, 7, 2, 'red').rect(18 + mx, 26 + my, 8, 1, 'teal').set(25 + mx, 21 + my, 'white').set(19 + mx, 21 + my, 'white');
  if (face === 'tongue' || face === 'lap') p.rect(22 + mx, 23 + my, 4, 5, 'red');
  p.outline();

  const ink = (dx: number, dy: number, pts: P[]) => pts.forEach(([x, y]) => p.set(x + dx, y + dy, 'ink'));
  const smile: P[] = [[20, 22], [21, 23], [22, 23], [23, 23], [24, 23], [25, 23], [26, 22]];
  // focinho e boca
  p.set(27 + mx, 16 + my, 'teal').set(26 + mx, 16 + my, 'ink');
  if (face === 'happy') { ink(mx, my, [[18, 20], [19, 21], [20, 22], [21, 23], [22, 23], [23, 23], [24, 23], [25, 23], [26, 22], [27, 21]]); p.rect(21 + mx, 22 + my, 5, 1, 'red'); }
  else if (face === 'sad') ink(mx, my, [[20, 23], [21, 22], [22, 21], [23, 21], [24, 21], [25, 22], [26, 23]]);
  else if (face === 'closed' || face === 'sleepy' || face === 'lap') ink(mx, my, [[21, 22], [22, 23], [23, 23], [24, 23], [25, 22]]);
  else if (face === 'angry') { ink(mx, my, [[19, 23], [20, 22], [21, 21], [22, 21], [23, 21], [24, 21], [25, 21], [26, 21], [27, 22]]); p.set(21 + mx, 22 + my, 'white').set(25 + mx, 22 + my, 'white'); }
  else if (face === 'blow') { p.rect(26 + mx, 20 + my, 3, 3, 'plum'); ink(mx, my, [[25, 20], [25, 21], [25, 22], [26, 19], [27, 19], [26, 23], [27, 23]]); }
  else if (!open) ink(mx, my, smile);
  // olho
  const eyeMap = (rows: string[]) => p.map(14 + ex, 10 + ey, rows, { w: 'white', i: 'ink', g: 'green', t: 'teal' });
  if (face === 'closed' || face === 'yawn' || face === 'lap') ink(ex, ey, [[14, 15], [15, 16], [16, 16], [17, 16], [18, 15]]);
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

/** De costas: só a nuca, os chifres e a crista. Simétrica em torno do meio da imagem. */
export function headBack(stage: Stage): Px {
  const s = HEAD[stage], p = new Px(s.w, s.h), [, cy, rx, ry] = s.skull, l = (s.w - 1) / 2;
  const tip = Math.max(1, s.horns[0][1][1]);
  p.poly([[l - 8, cy - 5], [l - 12, tip], [l - 9.5, tip], [l - 2, cy - 7]], 'yellow').mirror();
  p.blob(l, cy, rx, ry, SKIN).outline();
  for (let k = 0; k < 3; k++) spike(p, l, cy - 6 + k * 5);
  return p;
}
/** Rostos da vista de frente: os que faltam usam o mais parecido. */
export const FRONTS = ['', 'closed', 'happy', 'sad'] as const;
export type Front = (typeof FRONTS)[number];
export const frontOf = (f: Face): Front => (({ closed: 'closed', sleepy: 'closed', yawn: 'closed', lap: 'closed', happy: 'happy', tongue: 'happy', sad: 'sad', angry: 'sad' } as Partial<Record<Face, Front>>)[f] ?? '');
/** De frente: focinho no meio, um olho e um chifre de cada lado. Simétrica, como a de costas. */
export function headFront(stage: Stage, face: Front): Px {
  const s = HEAD[stage], p = new Px(s.w, s.h), [, cy, rx, ry] = s.skull, l = (s.w - 1) / 2, k = GROW[stage], tip = Math.max(1, s.horns[0][1][1]);
  p.poly([[l - 8, cy - 5], [l - 12, tip], [l - 9.5, tip], [l - 2, cy - 7]], 'yellow').line(l - 11, tip + 1, l - 7, cy - 5, 'orange');
  p.poly([[l - rx + 2, cy - 3], [l - rx - 4 * k, cy - 1], [l - rx + 2, cy + 3]], 'orange').poly([[l - rx + 3, cy + 1], [l - rx - 2.5 * k, cy + 5], [l - rx + 4, cy + 6]], 'orange').mirror();
  p.blob(l, cy, rx, ry, SKIN).blob(l, cy + ry * 0.42, rx * 0.72, ry * 0.52, SKIN).outline();
  const x = Math.floor(l), odd = l % 1 ? 1 : 0, both = (dx: number, y: number, c: Color) => p.set(x - dx, y, c).set(x + odd + dx, y, c);
  // Narinas e boca, no focinho.
  const nose = Math.round(cy + ry * 0.2), lip = Math.round(cy + ry * 0.62), eye = Math.round(cy - ry * 0.34), out = Math.round(rx * 0.5);
  both(2, nose, 'ink');
  both(0, lip, 'ink'); both(1, lip, 'ink'); both(2, lip, 'ink'); both(3, lip + (face === 'sad' ? 1 : -1), 'ink');
  if (face === 'happy') { both(0, lip + 1, 'red'); both(1, lip + 1, 'red'); both(4, lip - 2, 'ink'); }
  for (let d = -1; d <= 1; d++) {
    if (face === 'closed') both(out + d, eye + 1 + (d ? 0 : 1), 'ink');
    else if (face === 'happy') both(out + d, eye + (d ? 1 : 0), 'ink');
    else for (let j = -1; j <= 2; j++) both(out + d, eye + j, d === 1 || j === -1 ? 'white' : 'ink');
  }
  if (face === '' ) both(out, eye, 'white');
  if (face === 'sad') { both(out - 1, eye - 2, 'ink'); both(out, eye - 2, 'ink'); both(out + 1, eye - 1, 'ink'); }
  both(out + 2, eye + 4, 'orange'); both(out + 3, eye + 4, 'orange');
  return p;
}
/** Tronco de frente, com a barriga no meio. */
export function bodyFront(stage: Stage): Px {
  const k = GROW[stage], n = (v: number) => v * k, p = new Px(Math.round(26 * k), Math.round(24 * k)), cx = (p.w - 1) / 2;
  p.blob(cx, n(13.5), n(9.5), n(9.5), SKIN).blob(cx, n(6), n(6.5), n(5), SKIN).blob(cx, n(14.5), n(6), n(8), BELLY, true);
  for (const y of [10, 13, 16, 19]) p.line(Math.round(cx - n(3.4)), Math.round(n(y)), Math.round(cx + n(3.4)), Math.round(n(y)), 'orange');
  return p.outline();
}
/** Perna de frente: a coxa redonda e o pé com as garras viradas para nós. */
export function legFront(stage: Stage): Px {
  const k = GROW[stage], p = new Px(Math.round(13 * k), Math.round(12 * k));
  p.blob(5.8 * k, 4.4 * k, 4 * k, 4 * k, SKIN).blob(6 * k, 8.4 * k, 4.8 * k, 2.6 * k, SKIN).outline();
  for (const x of [3, 6, 9]) p.set(x * k, 10 * k - 0.4, 'white');
  return p;
}
/** Losango da crista, centrado em `x`. */
function spike(p: Px, x: number, y: number): void {
  for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) if (Math.abs(i - x) + Math.abs(j - Math.round(y)) < 3) p.set(i, j, 'orange');
}
/** Posição de cada peça na vista de costas, nas medidas do filhote. Cada par espelha em torno de x = 0. */
export const BACK = {
  armL: [-8, -18], armR: [8, -18], tailF: [4, -13], legL: [-5, -7], legR: [5, -7], body: [0, -5], neck: [0, -22], head: [0, -23], wingL: [-4, -17], wingR: [4, -17], tail: [0, -12],
} as const;
export function legBack(stage: Stage): Px {
  const k = GROW[stage], p = new Px(Math.round(13 * k), Math.round(12 * k));
  p.blob(5.5 * k, 4.5 * k, 4 * k, 4 * k, SKIN).blob(7 * k, 8.6 * k, 4.4 * k, 2.2 * k, SKIN);
  return p.outline();
}
/** Cauda vista de trás: desce do meio do corpo e deita no chão. */
export function tailBack(stage: Stage): Px {
  const k = GROW[stage], p = new Px(Math.round(19 * k), Math.round(14 * k));
  for (let n = 0; n <= 24; n++) {
    const t = n / 24, r = (3.6 - t * 1.8) * k;
    p.blob((9 + t * t * 5) * k, (3.8 + t * 5.6) * k, r, r, SKIN);
  }
  p.poly([[13 * k, 7.5 * k], [18 * k, 6 * k], [17.6 * k, 12.4 * k], [13 * k, 11.4 * k]], 'orange').outline();
  for (let n = 0; n < 2; n++) spike(p, 9 * k, (3 + n * 4) * k);
  return p;
}

/** Crescimento das outras peças em relação ao filhote. */
export const GROW: Record<Stage, number> = { baby: 1, teen: 1.18, adult: 1.42 };

export function body(stage: Stage, back = false): Px {
  const k = GROW[stage], p = new Px(Math.round(26 * k), Math.round(24 * k));
  const n = (v: number) => v * k;
  if (!back) for (const [x, y] of [[4, 6], [2, 11], [3, 16]]) p.poly([[n(x + 4), n(y - 2)], [n(x - 3), n(y)], [n(x + 4), n(y + 4)]], 'orange');
  // De costas, o corpo fica exatamente no meio.
  const cx = back ? (p.w - 1) / 2 : n(13) - 0.4 * (k - 1);
  p.blob(cx, n(13.5), n(9.5), n(9.5), SKIN).blob(back ? cx : n(13), n(6), n(6.5), n(5), SKIN);
  if (back) {
    p.outline();
    for (let i = 0; i < 4; i++) spike(p, (p.w - 1) / 2, n(4 + i * 5));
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
export type WingForm = 'fold' | 'wrap' | 'half' | 'up' | 'down';
/** Cada forma: tamanho no filhote, ombro, membrana, sombra e ossos. A asa do adulto cresce mais que o corpo. */
const WINGS: Record<WingForm, { w: number; h: number; at: P; skin: P[]; dark: P[]; bones: [number, number, number, number, Color][] }> = {
  // Em repouso: dobrada sobre as costas, com a junta para cima e as pontas para trás.
  fold: {
    w: 28, h: 18, at: [22, 14],
    skin: [[23.5, 14.5], [21, 4], [18, 1.4], [10, 3], [1.2, 8.5], [7, 9], [4.2, 12.6], [10, 11.6], [9, 15.4], [14.5, 13.4], [16, 16.4], [20, 14.6]],
    dark: [[22, 14.5], [16, 9], [7, 9], [4.2, 12.6], [10, 11.6], [9, 15.4], [14.5, 13.4], [16, 16.4], [20, 14.6]],
    bones: [[22, 14, 19, 2, 'teal'], [21, 14, 18, 2, 'green'], [18, 2, 10, 3, 'green'], [10, 3, 2, 8, 'green'], [18, 4, 5, 12, 'plum'], [18, 5, 10, 14, 'plum'], [19, 6, 16, 15, 'plum']],
  },
  // Enrolada em volta do corpo: no ritual e ao se esconder.
  wrap: {
    w: 15, h: 23, at: [11, 4],
    skin: [[13, 3], [9, 1.2], [4, 6], [1.2, 14], [1.6, 21], [5, 18], [7.5, 21], [9.5, 16], [12.5, 17], [13.6, 9]],
    dark: [[12.5, 5], [7, 10], [5, 18], [7.5, 21], [9.5, 16], [12.5, 17], [13.6, 9]],
    bones: [[12, 3, 8, 2, 'green'], [8, 2, 3, 8, 'green'], [3, 8, 2, 18, 'teal'], [9, 5, 7, 18, 'plum'], [11, 5, 11, 14, 'plum']],
  },
  half: {
    w: 26, h: 24, at: [22, 20],
    skin: [[23, 21], [19, 4], [10, 1.4], [1.4, 7], [5, 11], [4, 16], [10, 15], [12, 21], [17, 18]],
    dark: [[23, 21], [12, 12], [4, 16], [10, 15], [12, 21], [17, 18]],
    bones: [[22, 20, 19, 4, 'teal'], [21, 20, 18, 4, 'green'], [18, 4, 10, 1.6, 'green'], [9, 2, 2, 7, 'green'], [18, 5, 5, 11, 'red'], [19, 8, 12, 20, 'plum']],
  },
  up: {
    w: 31, h: 35, at: [27, 31],
    skin: [[28, 32], [23, 9], [15, 1.3], [11, 8], [3.5, 6], [5.5, 14], [1.3, 19], [8, 21], [8, 27], [16, 25.5], [22, 30]],
    dark: [[28, 32], [17, 18], [8, 21], [8, 27], [16, 25.5], [22, 30]],
    bones: [[27, 31, 23, 9, 'teal'], [26, 31, 22, 9, 'green'], [22, 9, 15, 2, 'green'], [22, 10, 4, 7, 'red'], [23, 13, 2, 19, 'red'], [24, 18, 8, 26, 'plum']],
  },
  down: {
    w: 30, h: 26, at: [26, 4],
    skin: [[28, 4], [22, 1.3], [12, 2], [1.4, 10], [6.5, 12], [4, 19], [11, 17], [13, 24], [18.5, 17], [25, 14]],
    dark: [[27, 6], [15, 10], [11, 17], [13, 24], [18.5, 17], [25, 14]],
    bones: [[27, 3, 13, 2, 'green'], [13, 2, 2, 9, 'green'], [22, 3, 5, 18, 'red'], [24, 4, 13, 23, 'plum'], [26, 5, 19, 16, 'plum']],
  },
};
export const WING_FORMS = Object.keys(WINGS) as WingForm[];
const wingScale = (stage: Stage, form: WingForm) => (stage === 'adult' ? (form === 'fold' ? 1.4 : 1.6) : GROW[stage]);
/** Tamanho e ombro de uma forma, para a lista de artes. */
export function wingBox(stage: Stage, form: WingForm): { w: number; h: number; ox: number; oy: number } {
  const g = WINGS[form], k = wingScale(stage, form);
  return { w: Math.round(g.w * k), h: Math.round(g.h * k), ox: g.at[0] / g.w, oy: g.at[1] / g.h };
}
export function wing(stage: Stage, form: WingForm = 'half'): Px {
  const g = WINGS[form], k = wingScale(stage, form), { w, h } = wingBox(stage, form), p = new Px(w, h), at = (pts: P[]) => pts.map(([x, y]) => [x * k, y * k] as P);
  p.poly(at(g.skin), 'orange').poly(at(g.dark), 'red');
  for (const [x0, y0, x1, y1, c] of g.bones) p.line(x0 * k, y0 * k, x1 * k, y1 * k, c);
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
