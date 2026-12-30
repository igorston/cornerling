import { Px, type Color, type Ramp } from '../../art/px';
import type { Stage } from '../species';

/** Peças do cachorro em cada idade, de perfil e virado para a direita, em cores de base: cada pelagem sai delas por troca de cores e pelas marcas (`marks.ts`). */
const FUR: Ramp = ['red', 'orange', 'yellow'];
const EAR: Ramp = ['plum', 'red', 'orange'];

export const FACES = ['', 'happy', 'sad', 'closed', 'open', 'angry', 'sleepy', 'tongue'] as const;
export type Face = (typeof FACES)[number];

/** Crescimento das peças em relação ao filhote. */
export const GROW: Record<Stage, number> = { baby: 1, teen: 1.15, adult: 1.32 };
/**
 * As proporções de cada idade, nas medidas do filhote: o jovem é pernudo e magro; o adulto tem o focinho longo e o peito fundo.
 * `leg`: altura da pata; `skull`: raio da cabeça; `snout`: raio do focinho; `body`: comprimento e altura do corpo; `neck`: quanto o pescoço afasta a cabeça.
 */
export const DIMS: Record<Stage, { leg: number; skull: number; snout: number; body: [number, number]; neck: [number, number] }> = {
  baby: { leg: 10, skull: 6.8, snout: 4.2, body: [23, 14], neck: [0, 0] },
  teen: { leg: 13, skull: 6, snout: 4.7, body: [23, 12.6], neck: [1.6, 2.6] },
  adult: { leg: 12.6, skull: 5.8, snout: 5, body: [25, 14.4], neck: [1.6, 2.4] },
};
/** Quanto as patas de cada idade são mais altas que as do filhote. */
export const lift = (stage: Stage): number => (DIMS[stage].leg - DIMS.baby.leg) * 0.85;
const box = (stage: Stage, w: number, h: number): [number, number] => [Math.round(w * GROW[stage]), Math.round(h * GROW[stage])];

/** A imagem da cabeça tem folga em cima, para a orelha em pé. O ponto de apoio fica na nuca, embaixo. */
export const HEAD = { w: 19, h: 22, ox: 0.26, oy: 0.8 } as const;
export const headBox = (stage: Stage) => { const [w, h] = box(stage, HEAD.w, HEAD.h); return { w, h }; };
/** Onde a orelha nasce, na imagem da cabeça. */
export const EARS = { near: [3.4, 9], far: [8.4, 7.4] } as const;
/** A imagem da orelha: a raiz fica no meio, e ela cai para baixo ou se ergue para cima. */
export const EAR_BOX = { w: 9, h: 21, ox: 0.5, oy: 0.5 } as const;
/** Onde fica a boca na imagem da cabeça. */
export const mouthOf = (stage: Stage): [number, number] => [Math.round(15.5 * GROW[stage]), Math.round(18.5 * GROW[stage])];

/** `teal` é a língua: nenhuma pelagem a troca por outra cor. */
/** Cabeça redonda, testa marcada, focinho curto e nariz na ponta. Sem as orelhas, que são peças à parte. */
export function bare(stage: Stage, face: Face): Px {
  const { skull: s, snout: m } = DIMS[stage];
  const k = GROW[stage], n = (v: number) => v * k, { w, h } = headBox(stage), p = new Px(w, h), X = (v: number) => Math.round(n(v));
  p.blob(n(s + 0.4), n(19.1 - s), n(s + 0.1), n(s - 0.1), FUR).blob(n(17.4 - m), n(15.8), n(m), n(3), FUR);
  // A bochecha une o focinho à cabeça.
  p.blob(n(10), n(15.6), n(4.4), n(3.5), FUR);
  const open = face === 'open' || face === 'tongue', smile = face === 'happy' || face === 'tongue';
  // O queixo desce quando a boca abre.
  if (open) p.blob(n(12.2), n(18.6), n(3.2), n(1.9), FUR);
  p.outline();
  const ink = (x: number, y: number) => p.set(X(x), X(y), 'ink');
  // Nariz: dois por dois, na ponta de cima, com um brilho.
  const nx = X(16.4), ny = X(13), big = Math.max(2, Math.round(2 * k));
  p.rect(nx, ny, big, big, 'ink').set(nx, ny, 'slate');
  if (open) {
    p.rect(X(12), X(17.4), X(3.6), Math.max(1, X(1.6)), 'ink');
    if (face === 'tongue') p.rect(X(12.8), X(18), Math.max(2, X(2.2)), Math.max(3, X(3)), 'teal');
    else p.rect(X(12.8), X(18), Math.max(2, X(2)), 1, 'teal');
  } else if (smile) { for (let x = X(11.6); x <= X(14.6); x++) p.set(x, X(17.2), 'ink'); ink(10.8, 16.4); ink(15.4, 16.4); }
  else if (face === 'sad') { for (let x = X(12.4); x <= X(14.6); x++) p.set(x, X(16.8), 'ink'); ink(11.4, 17.6); }
  else for (let x = X(12); x <= X(15); x++) p.set(x, X(17), 'ink');
  // Olho grande e redondo, com brilho.
  const ex = X(9.4), ey = X(11.4), eh = Math.max(3, X(2.6));
  if (face === 'closed') p.rect(ex - 1, ey + 1, 3, 1, 'ink');
  else if (face === 'happy') p.set(ex - 1, ey + 2, 'ink').rect(ex, ey + 1, 2, 1, 'ink').set(ex + 2, ey + 2, 'ink');
  else if (face === 'sleepy') p.rect(ex - 1, ey + 1, 3, 1, 'ink').set(ex, ey + 2, 'ink').set(ex + 1, ey + 2, 'ink');
  else {
    p.rect(ex, ey, 2, eh, 'ink').set(ex + 1, ey, 'white');
    if (face === 'angry') p.set(ex - 1, ey - 2, 'ink').set(ex, ey - 1, 'ink').set(ex + 1, ey - 1, 'ink');
    // Sobrancelha erguida para dentro: o olhar de quem pede.
    if (face === 'sad') p.set(ex + 1, ey - 2, 'ink').set(ex, ey - 2, 'ink').set(ex - 1, ey - 1, 'ink').set(ex, ey + eh, 'sky').set(ex, ey + eh + 1, 'cyan');
  }
  return p;
}
/** Orelha caída, em gota, ou em pé, em ponta e com o lado de dentro claro. */
export function ear(stage: Stage, up: boolean): Px {
  const k = GROW[stage], n = (v: number) => v * k, [w, h] = box(stage, EAR_BOX.w, EAR_BOX.h), p = new Px(w, h), c = (w - 1) / 2, m = (h - 1) / 2;
  if (up) {
    p.poly([[c - n(2.8), m + n(1.2)], [c - n(1.4), m - n(7.2)], [c + n(0.2), m - n(7.4)], [c + n(3), m + n(1.2)]], 'red');
    p.poly([[c - n(0.6), m + n(0.4)], [c - n(0.2), m - n(4.6)], [c + n(1.6), m + n(0.4)]], 'orange');
  } else {
    p.blob(c, m + n(0.8), n(2.2), n(1.9), EAR).blob(c - n(0.3), m + n(3.8), n(2.7), n(3.4), EAR);
  }
  return p.outline();
}
/** A cabeça inteira, com as orelhas: é a do álbum e da Ficha. */
export function head(stage: Stage, face: Face, up: boolean): Px {
  const k = GROW[stage], front = bare(stage, face), e = ear(stage, up), p = new Px(front.w, front.h);
  const lay = (q: Px, dx: number, dy: number, dark = false) => q.d.forEach((c, i) => { if (c) p.set(dx + (i % q.w), dy + Math.floor(i / q.w), dark && c === 'orange' ? 'red' : dark && c === 'red' ? 'plum' : c); });
  const at = ([x, y]: readonly [number, number]): [number, number] => [Math.round(x * k - (e.w - 1) / 2), Math.round(y * k - (e.h - 1) / 2)];
  lay(e, ...at(EARS.far), true);
  lay(front, 0, 0);
  lay(e, ...at(EARS.near));
  return p;
}
/** Rostos da vista de frente: os que faltam usam o mais parecido. */
export const FRONTS = ['', 'closed', 'sad'] as const;
export type Front = (typeof FRONTS)[number];
export const frontOf = (f: Face): Front => (f === 'closed' || f === 'happy' || f === 'sleepy' ? 'closed' : f === 'sad' || f === 'angry' ? 'sad' : '');
/** Cabeça de frente ou de costas, com as duas orelhas. */
export function headTurned(stage: Stage, face: Front | null, up: boolean): Px {
  const { skull: s } = DIMS[stage];
  const k = GROW[stage], n = (v: number) => v * k, [w, h] = box(stage, 21, 21), p = new Px(w, h), l = (w - 1) / 2, x = Math.floor(l), odd = l % 1 ? 1 : 0;
  const ears = () => {
    p.poly([[l - n(6.4), n(9.5)], [l - n(6.2), n(1.6)], [l - n(4.8), n(1.4)], [l - n(0.8), n(7.6)]], 'red').poly([[l - n(5), n(8.4)], [l - n(5.2), n(4)], [l - n(2.6), n(7.4)]], face === null ? 'red' : 'orange');
  };
  if (up) { ears(); p.mirror(); }
  p.blob(l, n(18.7 - s), n(s + 0.4), n(s - 0.1), FUR);
  if (face !== null) p.blob(l, n(15.8), n(3.9), n(2.9), FUR);
  if (!up) {
    // As caídas passam na frente do rosto: um vinco as separa.
    const q = new Px(w, h); q.blob(l - n(s - 0.9), n(15.6 - s), n(1.9), n(1.7), ['red', 'red', 'orange']).blob(l - n(s + 0.3), n(19 - s), n(2.1), n(s * 0.66), ['plum', 'red', 'red']).outline('plum').mirror();
    q.d.forEach((c, i) => { if (c && (c !== 'plum' || p.d[i])) p.d[i] = c; });
  }
  p.outline();
  if (face === null) return p;
  const both = (dx: number, y: number, c: Color) => p.set(x - Math.round(dx), Math.round(y), c).set(x + odd + Math.round(dx), Math.round(y), c);
  // Nariz largo, com brilho, e a boca em W.
  const ny = Math.round(n(13.8)), nw = Math.max(1, Math.round(1.2 * k));
  for (let i = 0; i <= nw; i++) both(i, ny, 'ink');
  both(0, ny + 1, 'ink'); p.set(x, ny, 'slate');
  both(0, ny + 2, 'ink'); both(1, ny + 3, 'ink'); both(2, ny + 3, 'ink');
  const ex = n(3), ey = Math.round(n(10.4));
  if (face === 'closed') for (const d of [-1, 0, 1]) both(ex + d, ey + 1, 'ink');
  else { for (const [d, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]]) both(ex + d, ey + j, 'ink'); p.set(x - Math.round(ex), ey, 'white').set(x + odd + Math.round(ex) + 1, ey, 'white'); }
  if (face === 'sad') { both(ex, ey - 2, 'ink'); both(ex + 1, ey - 1, 'ink'); both(ex + 1, ey + 3, 'sky'); }
  return p;
}
/** Corpo: peito fundo, barriga recolhida e garupa redonda. */
export function body(stage: Stage): Px {
  const k = GROW[stage], n = (v: number) => v * k, [L, H] = DIMS[stage].body, [w, h] = box(stage, L, H), p = new Px(w, h), slim = stage === 'baby' ? 0 : 1;
  // Quanto mais velho, mais fundo o peito e mais recolhida a barriga.
  p.blob(n(L - 7.6), n(H / 2 - 0.2), n(6.8), n(H / 2 - 1), FUR).blob(n(7.4), n(H / 2 - 0.4 - slim * 0.6), n(6.6), n(H / 2 - 1.3 - slim * 0.5), FUR).blob(n(L / 2), n(H / 2 - 0.6 - slim * 0.9), n(L / 2 - 3.5), n(H / 2 - 1.8 - slim * 0.6), FUR);
  return p.outline();
}
export function bodyTurned(stage: Stage): Px {
  const k = GROW[stage], n = (v: number) => v * k, H = DIMS[stage].body[1], [w, h] = box(stage, 15, H), p = new Px(w, h), l = (w - 1) / 2;
  p.blob(l, n(H / 2 - 0.2), n(stage === 'teen' ? 5.8 : 6.6), n(H / 2 - 0.8), FUR);
  return p.outline();
}
/** Pescoço: liga o ombro à cabeça e se inclina com ela. Apoiado embaixo. */
export function neck(stage: Stage): Px {
  const k = GROW[stage], n = (v: number) => v * k, [w, h] = box(stage, 10, 11), p = new Px(w, h);
  p.blob((w - 1) / 2, n(7), n(4.2), n(3.9), FUR).blob((w - 1) / 2, n(4), n(3.7), n(3.4), FUR);
  return p.outline();
}
/** Pata da frente, reta, com o pé para a frente. */
export function leg(stage: Stage): Px {
  const k = GROW[stage], [w, h] = box(stage, 7, DIMS[stage].leg), p = new Px(w, h), r = (v: number) => Math.round(v * k);
  p.blob(2.9 * k, 2.6 * k, 2.4 * k, 2.4 * k, FUR).rect(r(1.4), r(2), Math.max(3, r(3)), h - r(2) - 1, 'orange').rect(r(1.4), r(2), 1, h - r(2) - 1, 'red');
  p.rect(r(1.4), h - 1 - Math.max(2, r(2)), Math.max(4, r(4)), Math.max(2, r(2)), 'orange').rect(r(1.4), h - 2, Math.max(4, r(4)), 1, 'red');
  return p.outline();
}
/** Pata de trás: coxa redonda, jarrete para trás e o pé. */
export function hind(stage: Stage): Px {
  const k = GROW[stage], [w, h] = box(stage, 9, DIMS[stage].leg + 1), p = new Px(w, h), r = (v: number) => Math.round(v * k);
  p.blob(4.4 * k, 3.6 * k, 3.7 * k, 3.6 * k, FUR).poly([[1.6 * k, 5 * k], [5 * k, 5 * k], [4.4 * k, h - 1], [1.8 * k, h - 1]], 'orange').rect(r(1.8), r(6), 1, h - 1 - r(6), 'red');
  p.rect(r(1.8), h - 1 - Math.max(2, r(2)), Math.max(4, r(4.2)), Math.max(2, r(2)), 'orange').rect(r(1.8), h - 2, Math.max(4, r(4.2)), 1, 'red');
  return p.outline();
}
/** Rabo, curvado para cima. A raiz fica embaixo, à direita; de costas, no meio. */
export function tail(stage: Stage, back: boolean): Px {
  const k = GROW[stage], n = (v: number) => v * k, [w, h] = back ? box(stage, 6, 9) : box(stage, 12, 12), p = new Px(w, h);
  if (back) return p.blob((w - 1) / 2, n(5.6), n(1.7), n(2.8), FUR).blob((w - 1) / 2, n(3), n(1.4), n(2.2), FUR).outline();
  for (let i = 0; i <= 14; i++) { const a = i / 14, x = 10 - 7 * Math.sin(a * 1.9), y = 9.6 - 7.4 * a; p.blob(n(x), n(y), n(1.9 - a * 0.7), n(1.9 - a * 0.7), FUR); }
  return p.outline();
}
/** A cesta com manta onde o filhote nasce. Pronta, a manta se mexe. */
export function nest(ready: boolean): Px {
  const p = new Px(30, 13);
  p.blob(14.5, 5.4, 12, 3.6, ['blue', 'sky', 'cyan']);
  if (ready) p.blob(15, 4.2, 5.5, 3.6, ['blue', 'sky', 'cyan']);
  p.rect(2, 6, 26, 5, 'orange').rect(3, 11, 24, 1, 'red');
  for (let y = 6; y < 11; y++) for (let x = 2; x < 28; x++) if ((Math.floor(x / 3) + Math.floor((y - 6) / 2)) % 2) p.set(x, y, y % 2 ? 'red' : 'plum+red');
  p.rect(1, 5, 28, 2, 'yellow');
  return p.outline();
}
