import { ARTS } from '../species/arts';
import { FURNITURE, furniture } from './furniture';
import { BAL } from '../data/balance';
import type { Stage } from '../species/species';
import { Px, type Color, type Ramp } from './px';
import { bricks, leaves, rim, soften, speckle, tiles, wood } from './texture';

/** Desenho por código de cada arte. Um PNG em assets/ com o mesmo nome entra no lugar. */
function mouse(f: 0 | 1): Px {
  const p = new Px(20, 12);
  p.blob(11, 6.5, 5, 3.4, ['slate', 'silver', 'white']).blob(16, 7, 2.6, 2.2, ['slate', 'silver', 'white']);
  p.blob(13, 3, 1.9, 1.9, ['orange', 'orange', 'silver']);
  p.rect(f ? 8 : 10, 10, 2, 1, 'orange').rect(f ? 14 : 12, 10, 2, 1, 'orange');
  p.outline().set(16, 6, 'ink').set(18, 7, 'red');
  return p.line(5, 7, 3, f ? 5 : 8, 'orange').line(3, f ? 5 : 8, 0, f ? 7 : 5, 'orange');
}
function coin(): Px {
  const p = new Px(10, 10);
  p.blob(4.5, 4.5, 3.7, 3.7, ['orange', 'yellow', 'white']);
  return p.outline().rect(4, 3, 2, 4, 'orange');
}
function ball(): Px {
  const p = new Px(12, 12);
  p.blob(5.5, 5.5, 4.7, 4.7, ['plum', 'red', 'orange']).line(1, 6, 10, 4, 'yellow').line(1, 7, 10, 5, 'yellow');
  return p.outline().set(7, 2, 'white');
}
/** Lagoa em corte: a margem à esquerda desce até o fundo, e a água segue funda para a direita, para fora da tela. */
const POND: [number, number][] = [[0, 0], [80, 0], [80, 14], [22, 14], [12, 10], [5, 5], [1, 1]];
function pond(ice: boolean): Px {
  const p = new Px(80, 14);
  if (ice) {
    p.poly(POND, 'cyan').poly([[4, 3], [80, 3], [80, 14], [22, 14], [12, 10], [6, 5]], 'sky');
    for (const [x, y, w] of [[3, 0, 9], [18, 1, 6], [29, 0, 11], [46, 1, 8], [62, 0, 10], [10, 4, 4], [30, 5, 6], [55, 6, 7]] as const) p.rect(x, y, w, 1, 'white');
    return p;
  }
  // Margem de terra escura, água cada vez mais funda, e a luz na superfície.
  p.poly(POND, 'dusk').poly([[2, 0], [80, 0], [80, 14], [24, 14], [14, 10], [7, 5], [3, 1]], 'navy');
  p.poly([[3, 0], [80, 0], [80, 7], [30, 7], [17, 5], [8, 2]], 'blue').rect(2, 0, 78, 1, 'sky');
  for (const [x, w] of [[5, 5], [16, 3], [26, 7], [42, 4], [55, 8], [70, 5]] as const) p.rect(x, 0, w, 1, 'cyan');
  for (const [x, y, w] of [[12, 2, 4], [28, 3, 3], [47, 2, 5], [64, 4, 3], [38, 9, 6], [60, 11, 5]] as const) p.rect(x, y, w, 1, y > 7 ? 'blue' : 'sky');
  return p;
}
/** As caminhas, em cada idade: o desenho cresce, e o tamanho do pixel e dos detalhes, não. */
function bed(id: string, stage: Stage): Px {
  const [w, h] = BAL.bed[stage], p = new Px(w, h), c = (w - 1) / 2, k = w / 50, v = h / 16;
  switch (id) {
    case 'bed':
      p.blob(c, 9 * v, c - 1.5, 5.6 * v, ['plum', 'red', 'orange']).blob(c, 7 * v, c - 6.5 * k, 3 * v, ['orange', 'yellow', 'white']);
      for (let x = 6; x < w - 4; x += 8) p.set(x, Math.round(12 * v), 'yellow').set(x + 1, Math.round(12 * v), 'yellow');
      return p.outline();
    case 'bed-leaf':
      p.blob(c, 10 * v, c - 1.5, 5.4 * v, ['plum', 'red', 'orange']).blob(c, 7.5 * v, c - 6.5 * k, 3.2 * v, ['teal', 'green', 'lime']);
      for (let x = 4; x < w - 4; x += 5) p.line(x, h - 3 - (x % 3), x + 4, h - 7 + (x % 4), x % 2 ? 'yellow' : 'plum');
      p.outline();
      for (const [x, y] of [[5, 5], [w - 8, 5], [12 * k, 3], [w - 1 - 14 * k, 3]]) p.poly([[x - 3, y + 2], [x, y - 2], [x + 4, y + 2]], 'green').set(x, y, 'lime');
      return p;
    case 'bed-cushion': {
      p.blob(c, 9 * v, c - 0.5, 6.4 * v, ['navy', 'blue', 'sky']).blob(c, 6.5 * v, c - 7.5 * k, 2.6 * v, ['blue', 'sky', 'cyan']).outline().rect(Math.round(c) - 1, Math.round(6 * v), 3, 2, 'yellow');
      const y = Math.round(8 * v), low = Math.round(11 * v);
      return p.rect(0, y, 2, 3, 'yellow').rect(w - 2, y, 2, 3, 'yellow').line(8 * k, low, 14 * k, low + 2, 'yellow').line(w - 1 - 8 * k, low, w - 1 - 14 * k, low + 2, 'yellow');
    }
    case 'bed-cloud': {
      const white: Ramp = ['silver', 'white', 'white'], puffs = Math.round(w / 11);
      // Mais gomos na maior, em vez de gomos esticados.
      for (let i = 0; i < puffs; i++) { const q = i / (puffs - 1), edge = i === 0 || i === puffs - 1; p.blob(9 + q * (w - 19), (edge ? 10 : 9 - (i % 2)) * v, edge ? 8 : 8.6, (edge ? 5 : 6) * v, white); }
      return p.blob(c, 11 * v, c - 6 * k, 4 * v, white).rect(8, h - 2, w - 17, 1, 'silver').outline('slate');
    }
    default: throw new Error(`Caminha desconhecida: ${id}`);
  }
}
/** `bed-leaf-adult` é o ninho do adulto; sem idade no fim, o do filhote. */
const bedOf = (name: string): Px => { const [, id, stage] = /^(bed(?:-(?!teen|adult)\w+)?)(?:-(teen|adult))?$/.exec(name)!; return bed(id, (stage as Stage) ?? 'baby'); };
/** Nuvem: clara para a neve, escura para a chuva. */
function cloudArt(dark: boolean, form = 1): Px {
  const r: Ramp = dark ? ['ink', 'dusk', 'slate'] : ['silver', 'white', 'white'], [w, h, puffs] = ([
    [72, 26, [[16, 17, 14, 7], [55, 17, 15, 7], [28, 12, 14, 10.5], [45, 11, 13, 9.5], [36, 18, 24, 7]]],
    [54, 20, [[11, 13, 10, 5.6], [42, 14, 11, 5], [24, 9, 12, 8], [34, 12, 11, 6.5]]],
    [92, 24, [[14, 17, 13, 5], [77, 17, 14, 5], [30, 13, 13, 8], [47, 10, 14, 9.6], [63, 13, 12, 7.6], [46, 17, 34, 6]]],
  ] as [number, number, [number, number, number, number][]][])[form - 1], p = new Px(w, h);
  for (const [x, y, rx, ry] of puffs) p.blob(x, y, rx, ry, r);
  // A barriga: chata e na sombra, com a borda pontilhada, que é o que lhe dá volume.
  const base = Math.max(...puffs.map(([, y, , ry]) => y + ry)) - 2.5, dim: Color = dark ? 'ink' : 'silver';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!p.get(x, y)) continue; if (y > base) p.set(x, y, null); else if (y > base - 2.6 || (y > base - 4.6 && (x + y) % 2)) p.set(x, y, dim); }
  return p;
}
/** Cristal de gelo, em três etapas de crescimento. */
function crystal(n: number): Px {
  const p = new Px(24, 30), up = [12, 20, 28][n - 1];
  const spike = (x: number, high: number, w: number, lean: number) => { const b = 28; p.poly([[x - w, b], [x - w * 0.7 + lean, b - high * 0.75], [x + lean * 1.4, b - high], [x + w * 0.7 + lean, b - high * 0.75], [x + w, b]], 'sky').poly([[x, b], [x + lean * 1.4, b - high], [x + w * 0.7 + lean, b - high * 0.75], [x + w, b]], 'blue').line(x - w * 0.5 + lean * 0.5, b - 2, x - w * 0.4 + lean, b - high * 0.7, 'cyan'); };
  if (n > 1) { spike(6, up * 0.55, 3, -2); spike(18, up * 0.62, 3, 2); }
  spike(12, up, 4, 0);
  return p.outline().line(11, 27 - up * 0.2, 11, 27 - up * 0.6, 'white');
}
/** Cogumelo de luz; apagado, de manhã. */
function shroom(on: boolean): Px {
  const p = new Px(13, 14);
  p.rect(5, 7, 3, 6, on ? 'white' : 'silver').blob(6, 5.5, 5.4, 4.2, on ? ['teal', 'green', 'lime'] : ['dusk', 'slate', 'slate']).outline();
  return on ? p.rect(3, 4, 2, 2, 'white').rect(7, 3, 2, 1, 'white').set(9, 6, 'white') : p;
}
/** Carne dentro de um bloco de gelo. */
function iceMeat(): Px {
  const p = meat(true), q = new Px(18, 14).rect(1, 1, 16, 12, 'sky');
  for (let y = 0; y < 14; y++) for (let x = 0; x < 18; x++) if (p.get(x, y) && (x + y) % 2) q.set(x, y, p.get(x, y));
  return q.outline().line(2, 2, 2, 7, 'white').line(2, 2, 7, 2, 'white').set(14, 10, 'cyan').set(13, 11, 'cyan').set(12, 3, 'cyan');
}
function meat(raw: boolean): Px {
  const p = new Px(18, 14);
  p.rect(11, 6, 5, 2, 'white').rect(15, 4, 2, 2, 'white').rect(15, 8, 2, 2, 'white');
  p.blob(6.5, 6.5, 5.4, 5, raw ? ['red', 'orange', 'yellow'] : ['plum', 'red', 'orange']);
  p.outline();
  return raw ? p.line(4, 5, 7, 4, 'white').line(5, 8, 9, 7, 'white') : p.line(8, 3, 10, 5, 'yellow').line(4, 8, 7, 9, 'ink');
}
function bone(): Px {
  const p = new Px(16, 8).rect(3, 3, 10, 2, 'white');
  for (const [x, y] of [[2, 1], [2, 4], [11, 1], [11, 4]]) p.rect(x, y, 3, 2, 'white');
  p.rect(3, 4, 10, 1, 'silver+white');
  return p.outline();
}
/** Tigela cheia de ração. */
function kibble(): Px {
  const p = new Px(18, 9).blob(8.5, 3.6, 6.4, 2.6, ['plum', 'red', 'orange']);
  p.poly([[1, 4], [16, 4], [14, 8], [3, 8]], 'blue').rect(1, 4, 16, 1, 'sky');
  p.outline();
  for (const [x, y] of [[5, 2], [9, 1], [12, 3], [7, 3]]) p.set(x, y, 'yellow');
  return p;
}
/** Fatia de melancia. */
function melon(): Px {
  // Meia-lua deitada: a casca verde embaixo, a polpa vermelha em cima, com caroços.
  const p = new Px(16, 12);
  p.poly([[1, 3], [14, 3], [14, 5], [12, 9], [8, 11], [7, 11], [3, 9], [1, 5]], 'green');
  p.poly([[2, 3], [13, 3], [13, 5], [11, 8], [8, 9], [7, 9], [4, 8], [2, 5]], 'lime');
  p.poly([[2, 3], [13, 3], [12, 6], [10, 7], [5, 7], [3, 6]], 'red').rect(2, 3, 12, 1, 'orange');
  p.outline();
  for (const [x, y] of [[5, 5], [8, 6], [10, 5], [7, 4]]) p.set(x, y, 'ink');
  return p;
}
/** Tufo de capim, para quem pasta. */
function grass(): Px {
  const p = new Px(16, 12);
  for (const [x, top, c] of [[1, 7, 'teal'], [14, 7, 'teal'], [3, 4, 'green'], [5, 1, 'lime'], [7, 3, 'green'], [8, 0, 'lime'], [10, 2, 'green'], [12, 1, 'lime'], [13, 5, 'green']] as const) p.line(6 + (x - 7) * 0.45, 11, x, top, c).line(7 + (x - 7) * 0.45, 11, x, top + 2, c);
  p.rect(4, 10, 8, 2, 'teal').outline('teal');
  return p.set(12, 0, 'yellow').set(8, 0, 'yellow');
}
function logs(burnt: boolean): Px {
  const p = new Px(24, 9);
  if (burnt) { p.blob(11.5, 6, 9, 2, ['dusk', 'slate', 'silver']); return p.outline().line(6, 5, 10, 6, 'ink').line(13, 6, 17, 5, 'ink'); }
  p.poly([[2, 3], [5, 1], [22, 6], [20, 8.5]], 'plum').poly([[22, 3], [19, 1], [2, 6], [4, 8.5]], 'red');
  return p.outline().set(3, 6, 'yellow').set(21, 3, 'orange');
}
function bonfire(f: number): Px {
  const p = new Px(18, 22), tip = [[8, 1], [11, 2], [6, 3]][f], lean = [0, 1.5, -1.5][f];
  p.poly([[2, 21], [1, 13], [4, 15], [tip[0], tip[1]], [12 + lean, 9], [15, 11 - lean], [16, 17], [14, 21]], 'red');
  p.poly([[4, 21], [4, 15], [6, 16], [tip[0] + 0.5, tip[1] + 6], [11 + lean, 13], [13, 16], [13, 21]], 'orange');
  p.poly([[6, 21], [6, 17], [9 + lean / 2, 11 + f], [11, 17], [11, 21]], 'yellow').rect(8, 19, 2, 2, 'white');
  return p;
}
function flower(): Px {
  const p = new Px(9, 12);
  p.line(4, 6, 4, 11, 'teal').set(2, 9, 'green').set(3, 10, 'green').set(6, 8, 'green');
  return p.blob(4, 3.5, 3.2, 3.2, ['red', 'orange', 'orange']).rect(3, 3, 3, 2, 'yellow');
}

function hoard(n: number): Px {
  const p = new Px(40, 22), half = [8, 11, 14, 17, 19][n - 1], tall = [3, 7, 11, 15, 19][n - 1];
  for (let y = 0; y < tall; y++) for (let x = -half; x <= half; x++) {
    const edge = half * Math.sqrt(1 - (y / tall) ** 2);
    if (Math.abs(x) > edge - ((x * 7 + y * 3) % 3 === 0 ? 1 : 0)) continue;
    const k = (((x + 40) * 5 + y * 11) % 7);
    p.set(20 + x, 20 - y, k === 0 ? 'white' : k < 3 ? 'orange' : 'yellow');
  }
  p.outline();
  if (n > 3) p.rect(13, 12, 3, 3, 'red').set(14, 11, 'red').set(13, 12, 'orange');
  if (n > 4) p.rect(25, 8, 3, 3, 'sky').set(26, 7, 'sky').set(25, 8, 'white');
  return p;
}
function bug(open: boolean): Px {
  const p = new Px(9, 8);
  if (open) p.blob(2, 2.5, 2.2, 2.2, ['red', 'orange', 'yellow']).blob(6, 2.5, 2.2, 2.2, ['red', 'orange', 'yellow']).blob(2.5, 5.5, 1.5, 1.5, ['red', 'orange', 'orange']).blob(5.5, 5.5, 1.5, 1.5, ['red', 'orange', 'orange']);
  else p.blob(3, 3, 1.4, 2.6, ['red', 'orange', 'yellow']).blob(5, 3, 1.4, 2.6, ['red', 'orange', 'yellow']);
  return p.rect(4, 1, 1, 6, 'ink');
}
/** Livro aberto visto de lado: a capa para quem olha a tela, as páginas para o leitor, à esquerda. */
function book(): Px {
  const p = new Px(20, 22);
  // A outra metade, do lado de lá, aparece por trás.
  p.poly([[2, 15], [7, 1], [10, 2], [5, 17]], 'plum').poly([[3, 14], [7.5, 2], [9.5, 3], [5, 15.5]], 'silver');
  // O miolo e a capa de cá.
  p.poly([[5, 18], [10, 3], [12.5, 4], [7.5, 19.5]], 'white');
  p.poly([[7, 19.5], [12, 3.5], [18.5, 6], [13.5, 21]], 'red').outline();
  p.line(13, 4, 18, 6, 'orange').line(17.5, 7, 13.5, 19, 'plum').line(6.5, 17, 11, 4, 'silver');
  // Um símbolo na capa.
  for (const [x, y] of [[13, 9], [12, 11], [14, 11], [13, 13], [11, 13], [12, 15]]) p.set(x, y, 'yellow');
  return p;
}
/** A matéria de cada objeto. O desenho e a base continuam os mesmos. */
const MATTER: Record<string, (p: Px) => Px> = {
  tree: (p) => leaves(wood(p, ['plum', 'red'], true)),
  fence: (p) => wood(p, ['white', 'silver'], true),
  rock: (p) => leaves(speckle(p, ['slate', 'silver', 'dusk'])),
  boat: (p) => wood(p, ['red', 'orange', 'plum']),
  swing: (p) => wood(p, ['red', 'orange', 'yellow']),
  'swing-frame': (p) => wood(p, ['red', 'orange']),
  seat: (p) => wood(p, ['yellow']),
  fountain: (p) => speckle(p, ['silver', 'slate']),
  // Pedra nas torres, telha nos telhados.
  castle: (p) => tiles(bricks(p, ['silver', 'slate', 'white'], [0, 18, 60, 44]), ['red', 'plum'], [0, 0, 60, 29]),
  'windmill-pole': (p) => wood(p, ['silver', 'slate'], true),
  windmill: (p) => wood(p, ['silver', 'slate'], true),
  telescope: (p) => wood(p, ['orange', 'red'], true),
};
function home(id: string): Px {
  if (FURNITURE.includes(id)) return furniture(id);
  if (id.startsWith('bed')) return rim(soften(bedOf(id)));
  const p = raw(id);
  return rim(soften(MATTER[id] ? MATTER[id](p) : p));
}
/** O desenho de cada objeto, ainda liso. */
function raw(id: string): Px {
  switch (id) {
    case 'tree': {
      const p = new Px(56, 64);
      p.poly([[24, 63], [26, 36], [31, 36], [33, 63]], 'plum').poly([[29, 63], [29, 38], [31, 36], [33, 63]], 'red');
      p.blob(16, 30, 13, 11, ['teal', 'green', 'lime']).blob(40, 30, 13, 11, ['teal', 'green', 'lime']).blob(28, 19, 17, 16, ['teal', 'green', 'lime']).blob(28, 35, 14, 8, ['teal', 'green', 'green']);
      p.outline();
      for (const [x, y] of [[18, 22], [34, 14], [42, 30], [12, 32], [28, 33]]) p.rect(x, y, 2, 2, 'red').set(x + 1, y, 'orange');
      return p;
    }
    // Na vitrine, inteiro; na cena, o mastro e as pás, que giram.
    case 'windmill': { const p = new Px(25, 60), put = (s: Px, x0: number, y0: number) => { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c) p.set(x + x0, y + y0, c); } }; put(raw('windmill-pole'), 3, 8); put(raw('blades'), 0, 1); return p; }
    case 'windmill-pole': return new Px(18, 52).poly([[7, 51], [8, 3], [10, 3], [11.5, 51]], 'silver').poly([[9.5, 51], [9.5, 3], [10, 3], [11.5, 51]], 'slate').outline();
    case 'blades': {
      const p = new Px(25, 25), c = 12;
      for (const [k, dark, lit] of [[0, 'red', 'orange'], [1, 'blue', 'sky'], [2, 'orange', 'yellow'], [3, 'green', 'lime']] as [number, Color, Color][]) {
        const turn = (x: number, y: number): [number, number] => [[c + x, c + y], [c - y, c + x], [c - x, c - y], [c + y, c - x]][k] as [number, number];
        p.poly([turn(0, 0), turn(10, -8), turn(11, 0)], lit).poly([turn(0, 0), turn(11, 0), turn(8, 2)], dark);
      }
      return p.outline().rect(11, 11, 3, 3, 'white');
    }
    case 'rock': { const p = new Px(34, 15); p.blob(16, 11, 15, 9, ['dusk', 'slate', 'silver']); for (let x = 0; x < 34; x++) for (let y = 0; y < 6; y++) if (p.get(x, y) && !p.get(x, y - 2 - (x % 3 ? 1 : 0))) p.set(x, y, x % 4 ? 'green' : 'lime'); return p.outline(); }
    case 'lantern': return new Px(14, 32).rect(6, 14, 2, 17, 'slate').rect(4, 30, 6, 1, 'slate').rect(3, 4, 8, 9, 'orange').rect(4, 5, 6, 7, 'yellow').rect(6, 6, 2, 5, 'white').poly([[1, 4], [7, 0], [13, 4]], 'dusk').outline();
    case 'rug': { const p = new Px(80, 8); p.rect(4, 2, 72, 4, 'red').rect(4, 5, 72, 1, 'plum'); for (let x = 8; x < 74; x += 8) p.rect(x, 3, 4, 1, 'yellow'); p.outline(); for (let y = 2; y < 6; y += 2) p.rect(1, y, 3, 1, 'yellow').rect(76, y, 3, 1, 'yellow'); return p; }
    case 'fence': {
      const p = new Px(84, 17);
      p.rect(2, 7, 80, 2, 'silver').rect(2, 12, 80, 2, 'silver');
      for (let x = 3; x < 82; x += 9) p.rect(x, 4, 4, 13, 'white').rect(x + 1, 3, 2, 1, 'white').rect(x + 3, 5, 1, 12, 'silver');
      p.outline();
      for (const [x, y, c] of [[10, 10, 'orange'], [28, 6, 'yellow'], [37, 12, 'red'], [55, 10, 'orange'], [73, 6, 'yellow']] as [number, number, Color][]) p.rect(x - 2, y, 5, 3, 'green').rect(x - 1, y - 1, 3, 3, c).set(x, y, 'white');
      return p;
    }
    case 'toadstool': { const p = new Px(32, 34); p.poly([[11, 33], [12, 14], [20, 14], [22, 33]], 'white').poly([[19, 33], [18, 14], [20, 14], [22, 33]], 'silver').blob(15.5, 13, 14.5, 11, ['plum', 'red', 'orange']); p.rect(0, 18, 32, 7, null).poly([[11, 33], [12, 17], [20, 17], [22, 33]], 'white').poly([[19, 33], [18, 17], [20, 17], [22, 33]], 'silver').rect(12, 18, 8, 2, 'silver').outline(); return p.rect(14, 25, 4, 8, 'plum').rect(15, 24, 2, 1, 'plum').set(17, 29, 'yellow').rect(7, 9, 4, 3, 'white').rect(18, 5, 4, 3, 'white').rect(22, 12, 4, 3, 'white').rect(13, 13, 3, 2, 'white'); }
    case 'lights': {
      const p = new Px(126, 50), y = (x: number) => 5 + Math.round(Math.sin(((x - 4) / 118) * Math.PI) * 11);
      p.rect(3, 3, 2, 47, 'plum').rect(4, 3, 1, 47, 'red').rect(121, 3, 2, 47, 'plum').rect(122, 3, 1, 47, 'red').outline();
      for (let x = 5; x < 121; x++) p.set(x, y(x), 'dusk');
      (['red', 'yellow', 'cyan', 'lime', 'orange'] as Color[]).forEach((_, i, l) => { for (let k = i; k < 9; k += 5) { const x = 14 + k * 12; p.rect(x, y(x) + 1, 3, 4, l[i]).set(x + 1, y(x) + 2, 'white').rect(x, y(x) + 1, 3, 1, 'slate'); } });
      return p;
    }
    case 'boat': return new Px(36, 30).rect(17, 1, 1, 20, 'plum').poly([[19, 3], [31, 17], [19, 17]], 'white').poly([[25, 10], [31, 17], [25, 17]], 'silver').poly([[16, 6], [16, 17], [7, 17]], 'orange').poly([[2, 20], [34, 20], [29, 28], [7, 28]], 'red').rect(3, 20, 31, 2, 'orange').rect(8, 26, 21, 2, 'plum').outline();
    // Na vitrine, inteiro; na cena, a armação e o assento são peças separadas.
    case 'swing': { const p = raw('swing-frame'), s = raw('seat'); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c) p.set(x + 16, y + 4, c); } return p; }
    case 'swing-frame': {
      const p = new Px(48, 48);
      p.line(8, 47, 14, 3, 'red').line(9, 47, 15, 3, 'plum').line(20, 47, 15, 3, 'red').line(28, 47, 33, 3, 'red').line(39, 47, 33, 3, 'red').line(40, 47, 34, 3, 'plum').rect(10, 2, 29, 2, 'orange').outline();
      return p;
    }
    // O assento é uma peça à parte, porque balança.
    case 'seat': return new Px(16, 32).rect(3, 0, 1, 28, 'silver').rect(12, 0, 1, 28, 'silver').rect(2, 27, 12, 2, 'yellow').rect(2, 29, 12, 1, 'orange').outline();
    case 'fountain': return new Px(36, 30).rect(16, 9, 4, 14, 'silver').rect(18, 9, 2, 14, 'slate').poly([[8, 9], [28, 9], [24, 14], [12, 14]], 'silver').rect(9, 9, 18, 1, 'white').rect(10, 10, 16, 1, 'sky').poly([[1, 20], [35, 20], [31, 29], [5, 29]], 'silver').rect(2, 20, 32, 1, 'white').rect(3, 21, 30, 2, 'sky').rect(6, 27, 25, 2, 'slate').rect(17, 5, 2, 4, 'silver').outline();
    case 'castle': {
      const p = new Px(60, 62), tower = (x: number, w: number, top: number) => {
        p.rect(x, top, w, 62 - top, 'silver').rect(x + w - 3, top, 3, 62 - top, 'slate').rect(x, top, 1, 62 - top, 'white');
        p.poly([[x - 3, top], [x + w / 2, top - 15], [x + w + 3, top]], 'red').poly([[x + w / 2, top - 15], [x + w + 3, top], [x + w / 2 + 1, top]], 'plum');
      };
      p.rect(12, 36, 36, 26, 'silver');
      for (let x = 13; x < 48; x += 7) p.rect(x, 32, 4, 4, 'silver');
      tower(3, 13, 28); tower(44, 13, 28); tower(23, 14, 18);
      p.poly([[25, 62], [25, 49], [27, 46], [32, 46], [35, 49], [35, 62]], 'plum').rect(27, 49, 6, 13, 'dusk').outline();
      for (const [x, y] of [[8, 36], [49, 36], [28, 26]]) p.rect(x, y, 3, 5, 'yellow').rect(x, y - 1, 3, 1, 'ink').rect(x + 1, y + 2, 1, 1, 'orange');
      for (const [x, y] of [[17, 42], [40, 45], [19, 54], [39, 55], [8, 48], [47, 52], [26, 38]]) p.rect(x, y, 3, 1, 'slate');
      return p.rect(29, 0, 1, 4, 'ink').rect(30, 0, 5, 3, 'yellow');
    }
    case 'telescope': return new Px(30, 32).line(13, 17, 6, 31, 'orange').line(14, 17, 7, 31, 'red').line(15, 17, 22, 31, 'orange').line(16, 17, 23, 31, 'red').line(14, 17, 14, 31, 'plum').poly([[3, 17], [22, 4], [26, 10], [6, 21]], 'blue').poly([[5, 20], [25, 9], [26, 10], [6, 21]], 'navy').poly([[20, 5], [24, 2], [29, 9], [24, 12]], 'yellow').poly([[1, 18], [4, 16], [6, 20], [3, 22]], 'yellow').outline().line(8, 15, 18, 8, 'sky');
    default: throw new Error(`Item da casa desconhecido: ${id}`);
  }
}
function treat(id: string): Px {
  const p = new Px(14, 14);
  switch (id) {
    case 'chili': return p.poly([[3, 4], [8, 2], [11, 6], [8, 11], [1, 13], [6, 8]], 'red').line(5, 5, 8, 5, 'orange').outline().line(6, 2, 8, 0, 'green').rect(5, 2, 4, 1, 'green');
    case 'icecream': return p.poly([[3, 7], [11, 7], [7, 14]], 'orange').blob(7, 4.5, 4.2, 3.8, ['red', 'orange', 'white']).outline().line(5, 8, 8, 11, 'yellow').line(9, 8, 6, 11, 'yellow');
    case 'mushroom': return p.rect(5, 8, 4, 5, 'white').rect(5, 11, 4, 2, 'silver').blob(6.5, 6, 5.6, 4.6, ['plum', 'red', 'orange']).outline().rect(4, 4, 2, 2, 'white').rect(8, 3, 2, 2, 'white').rect(9, 7, 2, 1, 'white');
    case 'cheesebread': return p.blob(6.5, 7.5, 5.6, 4.8, ['orange', 'yellow', 'white']).outline().set(4, 7, 'orange').set(8, 9, 'orange').set(9, 6, 'orange').set(6, 10, 'orange');
    default: throw new Error(`Petisco desconhecido: ${id}`);
  }
}

/** Enfeites, para um filhote; crescem junto com ele. */
function item(id: string): Px {
  switch (id) {
    case 'hat': return new Px(22, 13).rect(5, 1, 12, 9, 'dusk').rect(14, 1, 2, 9, 'slate').rect(5, 7, 12, 2, 'red').rect(1, 10, 20, 2, 'dusk').outline();
    case 'scarf': return new Px(22, 13).poly([[1, 2], [20, 1], [20, 6], [2, 7]], 'red').poly([[3, 6], [8, 6], [7, 12], [2, 12]], 'red').rect(1, 4, 19, 1, 'yellow').rect(3, 9, 4, 1, 'yellow').outline();
    case 'glasses': return new Px(17, 8).rect(0, 2, 6, 1, 'ink').rect(5, 1, 7, 6, 'ink').rect(6, 2, 5, 4, 'sky').set(9, 2, 'white').set(8, 3, 'white').rect(12, 2, 1, 1, 'ink').rect(13, 1, 4, 5, 'ink').rect(14, 2, 2, 3, 'sky');
    case 'mask': return new Px(21, 14).poly([[2, 7], [18, 5], [19, 10], [12, 12], [4, 12]], 'plum').poly([[3, 7], [1, 1], [5, 5]], 'lime').poly([[5, 6], [6, 0], [9, 5]], 'yellow').outline().rect(9, 7, 4, 3, 'ink').rect(10, 7, 2, 2, 'white').set(5, 9, 'yellow').set(15, 10, 'yellow').set(16, 7, 'cyan');
    case 'bunny': return new Px(20, 20).blob(6, 8, 2.7, 7, ['silver', 'white', 'white']).blob(14, 8, 2.7, 7, ['silver', 'white', 'white']).rect(2, 16, 16, 2, 'white').outline().rect(6, 5, 1, 8, 'orange').rect(14, 5, 1, 8, 'orange');
    case 'straw': return new Px(28, 12).blob(13.5, 5, 7, 4.4, ['orange', 'yellow', 'white']).rect(1, 7, 26, 3, 'yellow').rect(1, 9, 26, 1, 'orange').rect(7, 6, 14, 1, 'red').outline().set(3, 7, 'ink').set(24, 7, 'ink');
    case 'propeller': return new Px(20, 14).blob(9.5, 10, 7.5, 5, ['blue', 'sky', 'cyan']).rect(1, 12, 18, 2, null).rect(9, 5, 5, 7, 'yellow').rect(2, 11, 16, 1, 'red').outline().rect(9, 3, 2, 3, 'ink').rect(3, 2, 6, 2, 'red').rect(11, 2, 6, 2, 'lime');
    case 'santa': return new Px(22, 17).poly([[3, 13], [8, 5], [3, 7], [4, 4], [10, 1], [14, 4], [18, 13]], 'red').blob(3.5, 6, 2.6, 2.6, ['silver', 'white', 'white']).rect(1, 12, 19, 3, 'white').outline().rect(2, 14, 17, 1, 'silver');
    case 'party': return new Px(16, 18).poly([[2, 16], [8, 3], [14, 16]], 'blue').line(5, 11, 11, 13, 'yellow').line(7, 7, 9, 8, 'red').line(3, 15, 8, 16, 'lime').outline().blob(8, 2.5, 2.2, 2.2, ['yellow', 'yellow', 'white']);
    case 'bow': return new Px(18, 13).poly([[8, 6], [1, 1], [1, 11]], 'red').poly([[9, 6], [16, 1], [16, 11]], 'red').poly([[8, 6], [1, 1], [4, 6]], 'orange').poly([[9, 6], [16, 1], [13, 6]], 'orange').rect(7, 4, 4, 5, 'plum').outline().set(8, 5, 'orange');
    case 'beret': return new Px(22, 11).blob(9.5, 5.5, 9, 4.6, ['plum', 'red', 'orange']).rect(5, 8, 13, 2, 'plum').rect(10, 0, 2, 2, 'red').outline();
    case 'crown': {
      const p = new Px(22, 9).rect(2, 5, 18, 2, 'green').rect(3, 4, 16, 1, 'teal').outline();
      for (const [x, c] of [[4, 'orange'], [9, 'yellow'], [14, 'red'], [18, 'white']] as [number, Color][]) p.rect(x - 2, 3, 4, 3, 'ink').rect(x - 1, 2, 2, 5, 'ink').rect(x - 1, 3, 2, 3, c).set(x - 2, 4, c).set(x + 1, 4, c).set(x, 4, c === 'yellow' ? 'red' : 'yellow');
      return p;
    }
    case 'bowtie': return new Px(16, 10).poly([[7, 4], [1, 1], [1, 8]], 'blue').poly([[8, 4], [14, 1], [14, 8]], 'blue').rect(2, 3, 2, 1, 'sky').rect(12, 3, 2, 1, 'sky').rect(6, 3, 4, 4, 'yellow').outline();
    case 'shades': return new Px(17, 8).rect(0, 2, 6, 1, 'ink').rect(4, 1, 13, 2, 'ink').rect(5, 2, 7, 5, 'ink').rect(13, 2, 4, 4, 'ink').rect(6, 3, 5, 2, 'dusk').set(9, 3, 'silver').set(10, 3, 'silver').set(15, 3, 'silver');
    case 'cape': return new Px(28, 26).poly([[17, 1], [25, 3], [24, 7], [18, 9], [15, 25], [1, 22], [6, 10]], 'red').poly([[17, 1], [6, 10], [1, 22], [5, 23], [10, 11]], 'plum').line(16, 8, 11, 23, 'plum').rect(17, 2, 8, 2, 'yellow').outline().rect(22, 4, 3, 3, 'yellow').set(23, 5, 'white');
    default: throw new Error(`Enfeite desconhecido: ${id}`);
  }
}
/** Paisagens em miniatura do álbum: um céu, um chão, e o que faz daquele tempo o que ele é. */
function stamp(id: string): Px {
  const p = new Px(26, 20), land = (c: Color, top: Color) => p.rect(0, 14, 26, 6, c).rect(0, 14, 26, 1, top), sky = (a: Color, b: Color) => { p.rect(0, 0, 26, 14, a); for (let y = 7; y < 14; y++) for (let x = 0; x < 26; x++) if ((x + y) % 2 || y > 10) p.set(x, y, b); return p; };
  const cloud = (x: number, y: number, r: Ramp) => p.blob(x, y, 5, 2.6, r).blob(x + 5, y + 1, 4, 2.2, r), dark: Ramp = ['dusk', 'slate', 'silver'], light: Ramp = ['silver', 'white', 'white'];
  switch (id) {
    case 'sky-sun': sky('sky', 'cyan').blob(18, 6, 3.6, 3.6, ['yellow', 'yellow', 'white']); land('green', 'lime'); break;
    case 'sky-heat': sky('orange', 'yellow').blob(13, 6, 4.6, 4.6, ['yellow', 'white', 'white']); land('orange', 'yellow'); for (const x of [3, 12, 20]) p.rect(x, 11, 4, 1, 'white'); break;
    case 'sky-cold': sky('silver', 'white'); land('teal', 'cyan'); p.poly([[2, 14], [9, 5], [16, 14]], 'slate').poly([[6, 9], [9, 5], [12, 9]], 'white').poly([[12, 14], [19, 7], [26, 14]], 'silver'); break;
    case 'sky-rain': sky('slate', 'silver'); cloud(9, 4, dark); land('teal', 'green'); for (const [x, y] of [[5, 8], [10, 10], [15, 8], [20, 10], [8, 12], [18, 12]]) p.rect(x, y, 1, 2, 'cyan'); break;
    case 'sky-storm': sky('ink', 'navy'); cloud(9, 4, ['ink', 'dusk', 'slate']); land('ink', 'teal'); p.line(15, 6, 12, 10, 'yellow').line(12, 10, 15, 10, 'yellow').line(15, 10, 12, 14, 'yellow'); break;
    case 'sky-snow': sky('silver', 'white'); cloud(9, 4, light); land('white', 'white'); for (const [x, y] of [[4, 9], [9, 11], [14, 9], [19, 12], [22, 8], [12, 7]]) p.rect(x, y, 2, 2, 'sky').set(x, y, 'white'); break;
    case 'sky-wind': sky('sky', 'cyan'); land('green', 'lime'); for (const [x, y, w] of [[3, 4, 12], [9, 7, 13], [2, 10, 9]] as const) p.rect(x, y, w, 1, 'white').set(x + w, y - 1, 'white'); p.rect(18, 4, 2, 1, 'orange').rect(6, 12, 2, 1, 'lime'); break;
    case 'sky-fog': sky('silver', 'white'); land('slate', 'silver'); for (const [x, y, w] of [[0, 6, 18], [6, 9, 20], [0, 12, 15], [10, 15, 16]] as const) p.rect(x, y, w, 2, 'white'); break;
    case 'sky-spring': sky('cyan', 'yellow'); land('green', 'lime'); for (const [x, c] of [[4, 'orange'], [10, 'red'], [16, 'yellow'], [22, 'orange']] as [number, Color][]) p.rect(x, 13, 1, 4, 'teal').rect(x - 1, 11, 3, 3, c).set(x, 12, 'white'); break;
    case 'sky-summer': sky('navy', 'blue'); land('teal', 'green'); for (const [x, y] of [[5, 6], [12, 10], [19, 5], [22, 11], [8, 12]]) p.rect(x - 1, y, 3, 1, 'green').rect(x, y - 1, 1, 3, 'green').set(x, y, 'yellow'); break;
    case 'sky-autumn': sky('orange', 'yellow'); land('green', 'yellow'); p.blob(13, 15, 8, 3.4, ['red', 'orange', 'yellow']); for (const [x, y, c] of [[5, 5, 'red'], [18, 7, 'orange'], [11, 9, 'red'], [22, 4, 'red']] as [number, number, Color][]) p.rect(x, y, 2, 1, c).set(x + 1, y - 1, c); break;
    case 'sky-winter': sky('silver', 'white'); land('green', 'white'); for (let x = 1; x < 26; x += 3) p.line(x, 16, x + (x % 2 ? 1 : -1), 12 + (x % 3), 'white').set(x, 15, 'cyan'); break;
    case 'sky-blossom': sky('sky', 'cyan'); land('green', 'lime'); p.rect(12, 9, 2, 6, 'plum').blob(13, 6, 7, 4.4, ['orange', 'white', 'white']); for (const [x, c] of [[3, 'red'], [7, 'yellow'], [20, 'orange'], [23, 'red']] as [number, Color][]) p.rect(x, 13, 1, 3, 'teal').rect(x - 1, 12, 3, 2, c); break;
    case 'sky-rainbow': sky('sky', 'cyan'); land('green', 'lime'); (['red', 'orange', 'yellow', 'green', 'blue'] as Color[]).forEach((c, i) => { for (let a = 0; a <= 40; a++) { const q = (a / 40) * Math.PI, r = 11 - i; const y = 14 - Math.sin(q) * r; if (y < 14) p.set(13 + Math.cos(q) * r, y, c); } }); break;
    case 'ritual': sky('navy', 'plum'); land('dusk', 'slate'); p.poly([[13, 1], [15, 7], [21, 9], [15, 11], [13, 17], [11, 11], [5, 9], [11, 7]], 'yellow').blob(13, 9, 2, 2, ['white', 'white', 'white']); break;
    case 'goodbye': sky('orange', 'yellow').blob(13, 13, 5, 5, ['yellow', 'white', 'white']); land('plum', 'red'); p.line(5, 4, 7, 6, 'ink').line(7, 6, 9, 4, 'ink').line(17, 3, 18, 4, 'ink').line(18, 4, 19, 3, 'ink'); break;
    // Um postal: paisagem, selo e o carimbo.
    case 'card': p.rect(0, 0, 26, 20, 'white').rect(2, 2, 14, 12, 'sky').poly([[2, 14], [7, 6], [12, 14]], 'teal').poly([[8, 14], [12, 9], [16, 14]], 'green').blob(13, 4.5, 1.6, 1.6, ['yellow', 'yellow', 'white']).rect(19, 2, 5, 6, 'red').rect(20, 3, 3, 4, 'yellow').rect(18, 11, 6, 1, 'silver').rect(18, 14, 6, 1, 'silver').rect(2, 16, 10, 1, 'silver'); break;
    default: throw new Error(`Figurinha desconhecida: ${id}`);
  }
  return p;
}
/** Manchas que cobrem um botão estragado e somem aos poucos. */
function hurt(id: string): Px {
  const p = new Px(16, 16), noise = (x: number, y: number) => ((x * 73 + y * 151 + x * y * 17) % 97) / 97;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = noise(x, y), edge = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) / 8;
    if (id === 'flame' && v < 0.5 + edge * 0.5) p.set(x, y, v < 0.05 ? 'orange' : v < 0.4 ? 'ink' : 'dusk');
    if (id === 'frost' && v < 0.35 + edge * 0.6) p.set(x, y, v < 0.15 ? 'white' : v < 0.5 ? 'cyan' : 'sky');
    if (id === 'dust' && v < 0.4 + edge * 0.5) p.set(x, y, v < 0.12 ? 'orange' : v < 0.55 ? 'plum' : 'dusk');
  }
  if (id === 'zap') p.line(2, 1, 6, 6, 'yellow').line(6, 6, 3, 8, 'yellow').line(3, 8, 8, 15, 'yellow').line(13, 0, 10, 5, 'cyan').line(10, 5, 13, 7, 'cyan').line(13, 7, 10, 13, 'cyan').line(0, 12, 4, 13, 'white');
  return p;
}

const MAPS: Record<string, string[]> = {
  heart: ['.rr.rr.', 'rworrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
  smoke: ['.sss.', 'swwss', 'swwss', 'sssss', '.sss.'],
  zzz: ['wwwww', '...w.', '..w..', '.w...', 'wwwww'],
  'flame-1': ['..r....', '..oro..', '.royor.', 'royyyor', 'roywyor', '.royor.', '..rrr..'],
  'flame-2': ['....r..', '.oroo..', '.oyyor.', 'royyyor', '.oywyor', '.royor.', '..rr...'],
  frost: ['..w..', 'w.c.w', '.cwc.', 'w.c.w', '..w..'],
  dust: ['.pp.', 'pdpp', 'ppdp', '.pp.'],
  'rune-1': ['..w..', '.w.w.', 'w.w.w', '.w.w.', '..w..'],
  'rune-2': ['w.w.w', '..w..', '.www.', '..w..', 'w...w'],
  'rune-3': ['.www.', 'w...w', 'w.w.w', '..w..', '.w.w.'],
  leaf: ['.oo.', 'oor.', 'r...'],
  zap: ['..y', '.y.', 'yyy', '.y.', 'y..'],
};
const KEY: Record<string, Color> = { r: 'red', o: 'orange', w: 'white', s: 'silver', y: 'yellow', c: 'cyan', p: 'slate', d: 'silver' };
function fx(id: string): Px { const m = MAPS[id]; return new Px(m[0].length, m.length).map(0, 0, m, KEY); }

function icon(id: string): Px {
  if (id.startsWith('sky-')) return skyIcon(id.slice(4));
  const p = new Px(16, 16);
  const put = (s: Px) => { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c) p.set(x + Math.floor((16 - s.w) / 2), y + Math.floor((16 - s.h) / 2), c); } return p; };
  switch (id) {
    case 'feed': { p.blob(6, 6, 4.6, 4.4, ['plum', 'red', 'orange']).line(9, 9, 12, 12, 'white').line(10, 9, 13, 12, 'white').set(11, 13, 'white').set(13, 11, 'white'); return p.outline(); }
    case 'water': p.poly([[7.5, 0], [12, 8], [3, 8]], 'sky').blob(7.5, 9.5, 4.6, 4.4, ['blue', 'sky', 'cyan']); return p.outline().set(6, 10, 'white').set(6, 9, 'white');
    case 'play': return put(ball());
    case 'pet': { const h = new Px(14, 13); h.blob(4, 4, 3.4, 3.4, ['red', 'red', 'orange']).blob(9, 4, 3.4, 3.4, ['red', 'red', 'orange']).poly([[1, 5], [13, 5], [6.6, 12]], 'red'); return put(h.outline()); }
    case 'sleep': p.blob(7.5, 7.5, 6, 6, ['orange', 'yellow', 'white']); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x - 11) ** 2 + (y - 5) ** 2 < 22) p.set(x, y, null); return p.outline();
    case 'spirit': case 'spirit-mid': case 'spirit-low': {
      // Uma carinha: sorri, fica séria ou fica triste.
      p.blob(7.5, 7.5, 6.6, 6.6, id === 'spirit' ? ['orange', 'yellow', 'yellow'] : id === 'spirit-mid' ? ['orange', 'yellow', 'yellow'] : ['dusk', 'slate', 'silver']).outline();
      p.rect(5, 5, 1, 2, 'ink').rect(10, 5, 1, 2, 'ink');
      if (id === 'spirit') p.set(4, 9, 'ink').rect(5, 10, 6, 1, 'ink').set(11, 9, 'ink');
      else if (id === 'spirit-mid') p.rect(5, 10, 6, 1, 'ink');
      else p.set(4, 11, 'ink').rect(5, 10, 6, 1, 'ink').set(11, 11, 'ink').set(10, 7, 'sky');
      return p;
    }
    case 'menu': for (const y of [3, 7, 11]) p.rect(2, y, 12, 2, 'white'); return p.outline();
    // A ficha: um cartão com retrato e linhas. A lojinha: uma sacola. O álbum: uma foto. Os ajustes: três controles.
    case 'card': return p.rect(2, 3, 12, 10, 'white').rect(3, 5, 4, 5, 'green').rect(4, 4, 2, 1, 'green').rect(9, 5, 4, 1, 'slate').rect(9, 7, 4, 1, 'silver').rect(9, 9, 3, 1, 'silver').outline();
    case 'shop': return p.rect(3, 6, 10, 8, 'orange').rect(3, 6, 10, 1, 'yellow').rect(3, 12, 10, 2, 'red').rect(5, 3, 1, 3, 'yellow').rect(10, 3, 1, 3, 'yellow').rect(6, 2, 4, 1, 'yellow').rect(7, 8, 2, 3, 'yellow').outline();
    case 'album': return p.rect(2, 2, 12, 12, 'white').rect(3, 3, 10, 8, 'sky').rect(10, 4, 2, 2, 'yellow').poly([[3, 11], [6, 6], [10, 11]], 'green').poly([[7, 11], [10, 8], [13, 11]], 'teal').outline();
    case 'settings': for (const [y, x] of [[3, 9], [8, 4], [13, 7]]) p.rect(2, y - 1, 12, 1, 'silver').rect(x, y - 2, 3, 3, 'cyan'); return p.outline();
    case 'arrange': p.rect(7, 2, 2, 12, 'yellow').rect(2, 7, 12, 2, 'yellow').poly([[4, 5], [8, 0], [12, 5]], 'yellow').poly([[4, 10], [12, 10], [8, 15]], 'yellow').poly([[5, 4], [5, 12], [0, 8]], 'yellow').poly([[10, 4], [15, 8], [10, 12]], 'yellow'); return p.outline();
    case 'zoom-in': case 'zoom-out': p.blob(6, 6, 5, 5, ['slate', 'sky', 'cyan']).line(9, 9, 13, 13, 'orange').line(10, 9, 14, 13, 'orange').outline().rect(4, 6, 5, 1, 'white'); return id === 'zoom-in' ? p.rect(6, 4, 1, 5, 'white') : p;
    case 'indoors': return p.poly([[1, 8], [8, 1], [15, 8]], 'red').rect(3, 8, 10, 6, 'yellow').rect(6, 9, 4, 5, 'plum').outline();
    case 'outdoors': return p.blob(7.5, 5.5, 5.6, 4.6, ['teal', 'green', 'lime']).rect(7, 9, 2, 5, 'orange').rect(3, 13, 10, 1, 'green').outline();
    case 'close': for (let i = 0; i < 8; i++) p.rect(4 + i, 4 + i, 2, 1, 'white').rect(11 - i, 4 + i, 2, 1, 'white'); return p.outline();
    case 'alert': p.rect(6, 1, 4, 8, 'yellow').rect(6, 11, 4, 3, 'yellow'); return p.outline();
    case 'focus': { const b = new Px(15, 12); b.poly([[1, 1], [7, 3], [13, 1], [13, 9], [7, 11], [1, 9]], 'white').outline(); return put(b.rect(7, 3, 1, 8, 'orange').line(3, 4, 5, 5, 'silver').line(3, 6, 5, 7, 'silver').line(9, 5, 11, 4, 'silver').line(9, 7, 11, 6, 'silver')); }
    default: throw new Error(`Ícone desconhecido: ${id}`);
  }
}

/** Degradê com pontilhado, que repete na horizontal. */
function sky(stops: Color[], stars = 0): Px {
  const p = new Px(256, 112), band = p.h / (stops.length - 1 || 1);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const i = Math.min(stops.length - 2, Math.floor(y / band)), t = (y / band - i - 0.5) * 2.4 + 0.5;
    p.set(x, y, stops[Math.max(0, i) + (t > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0)]);
  }
  for (let i = 0; i < stars; i++) p.set((i * 89) % 256, (i * 37) % 70, i % 3 ? 'silver' : 'white');
  return p;
}
/** O fundo, do mais longe para o mais perto. Tudo se repete a cada 256 pixels, na horizontal. */
const wave = (x: number, k: number, off = 0): number => Math.sin(((x + off) / 256) * Math.PI * 2 * k);
/** A serra distante: clara, chapada pela névoa, que a apaga embaixo. */
function range(): Px {
  const p = new Px(256, 48), bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let x = 0; x < 256; x++) {
    const jag = Math.abs(((x * 5) % 64) / 32 - 1) * 4, top = Math.round(17 - wave(x, 2, 30) * 6 - wave(x, 5) * 4 - jag);
    for (let y = top; y < 48; y++) p.set(x, y, y < top + 1 ? 'white' : (y - top) / 26 > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 'white' : 'silver');
  }
  return p;
}
/** As montanhas: cada encosta tem um lado na luz e outro na sombra. */
function hills(): Px {
  const p = new Px(256, 48), h = (x: number) => 19 - wave(x, 3) * 8 - wave(x, 5, 40) * 5 - wave(x, 11, 7) * 1.4;
  for (let x = 0; x < 256; x++) {
    const a = Math.round(h(x)), down = h(x + 2) - h(x - 2);
    for (let y = a; y < 48; y++) {
      // Sulcos que descem da crista: a sombra mora do lado que desce para a direita.
      const rib = Math.sin((x - (y - a) * 0.9) * 0.42 + wave(x, 2) * 2), deep = (y - a) / 24;
      p.set(x, y, y === a ? 'silver' : down > 0.35 && rib > -0.2 - deep ? 'dusk' : down < -0.35 && rib > 0.72 && deep < 0.6 ? 'silver' : 'slate');
    }
  }
  return p;
}
/** As colinas verdes, com um bosque: pinheiros e copas redondas, em grupos. */
function woods(): Px {
  const p = new Px(256, 30), h = (x: number) => 15 + wave(x, 2, 90) * 4 + wave(x, 7, 20) * 1.6;
  for (let x = 0; x < 256; x++) { const b = Math.round(h(x)); for (let y = b; y < 30; y++) p.set(x, y, y === b ? 'green' : (x * 3 + y * 7) % 23 === 0 && y > b + 2 ? 'green' : 'teal'); }
  for (let i = 0; i < 46; i++) {
    const x = (i * 37 + (i % 5) * 9) % 252 + 2, y = Math.round(h(x)) + 1 + ((i * 5) % 7);
    // Clareiras: nem toda colina tem árvores.
    if (wave(x, 3, 12) < -0.35) continue;
    if (i % 3) { const t = 6 + (i % 4); for (let j = 0; j < t; j++) { const w = Math.floor(j / 2 + (j % 2 ? 0 : 0.5)); p.rect(x - w, y - t + j, w * 2 + 1, 1, 'teal'); if (w) p.set(x + w, y - t + j, 'green'); } p.set(x, y - t, 'green').rect(x, y, 1, 1, 'plum'); }
    else p.blob(x, y - 3.4, 3.4, 3, ['teal', 'teal', 'green']).set(x + 1, y - 5, 'lime').rect(x, y, 1, 1, 'plum');
  }
  return p;
}
/** Arbustos, logo atrás do gramado: a camada que mais anda com a vista. */
function bushes(): Px {
  const p = new Px(256, 16);
  for (let i = 0; i < 19; i++) { const x = (i * 53) % 256, r = 6 + (i % 4) * 2, k = 4.5 + (i % 3) * 1.6; for (const off of [-256, 0, 256]) p.blob(x + off, 15, r, k * 1.5, ['teal', 'teal', 'green']); }
  for (let x = 0; x < 256; x++) if (p.get(x, 14)) p.set(x, 15, 'teal'); else p.rect(x, 13, 1, 3, 'teal');
  for (let i = 0; i < 26; i++) { const x = (i * 71 + 13) % 256; let y = 0; while (y < 15 && !p.get(x, y)) y++; if (y < 13) p.set(x, y + 1, i % 4 ? 'lime' : 'yellow').set(x + 1, y + 2, 'green'); }
  return p;
}
/** O gramado visto de cima, em manchas claras e escuras, com folhas maiores na frente. No alto, o capim do fundo recorta o horizonte. Repete na horizontal. */
const FRINGE = 9;
function meadow(): Px {
  const p = new Px(256, 43 + FRINGE), bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], turn = (x: number, k: number, y: number) => Math.sin((x / 256) * Math.PI * 2 * k + y);
  // Manchas achatadas, como as de um gramado visto de lado: sombra, grama e grama ao sol.
  const tone = (x: number, y: number) => turn(x, 2, y * 0.23) + turn(x, 5, 1.7 - y * 0.31) * 0.7 + turn(x, 9, 4 + y * 0.5) * 0.45;
  for (let y = 0; y < 43; y++) for (let x = 0; x < 256; x++) {
    const dot = ((bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 - 0.5) * 0.7, far = Math.max(0, 1 - y / 9) * 1.5, v = tone(x, y) - far + dot;
    p.set(x, y + FRINGE, v < -1.35 ? 'teal' : v > 1.75 ? 'lime' : 'green');
  }
  // O capim do fundo: touceiras de altura desigual, em vez de uma linha reta.
  for (let x = 0; x < 256; x++) {
    const h = 3.2 + turn(x, 3, 1) * 1.6 + turn(x, 7, 2.4) * 1.3 + ((x * 7) % 5) * 0.55 + ((x * 13) % 11 === 0 ? 2 : 0), top = Math.max(0, Math.round(FRINGE - h));
    for (let y = top; y < FRINGE + 1; y++) p.set(x, y, y === top && x % 3 ? 'green' : 'teal');
  }
  // Folhas soltas: um risco ao fundo, um tufinho em "v" no meio, um maior na frente. Nenhuma em fila.
  for (let i = 0; i < 130; i++) {
    const x = (i * 97 + ((i * i) % 29)) % 253, y = 3 + ((i * 31 + (i % 7) * 5) % 39), at = y + FRINGE, c = i % 3 ? 'lime' : 'teal';
    if (y < 12) p.set(x, at, c);
    else if (y < 27) p.set(x, at, c).set(x + 2, at, c).set(x + 1, at + 1, 'teal');
    else p.set(x, at - 1, c).set(x, at, c).set(x + 2, at - 2, c).set(x + 2, at - 1, c).set(x + 1, at, 'teal').set(x + 1, at + 1, 'teal').set(x + 3, at, 'teal');
  }
  // Trevos e florzinhas miúdas, poucos.
  for (let i = 0; i < 11; i++) { const x = (i * 71 + 19) % 250, y = FRINGE + 8 + ((i * 23) % 32), c = (['white', 'yellow', 'white', 'orange'] as const)[i % 4]; p.set(x, y, c); if (y > FRINGE + 20) p.set(x + 1, y, c).set(x, y + 1, 'teal'); }
  return p;
}
/** O corte do chão: a grama pende sobre a terra, com raízes e pedras. */
function ground(): Px {
  const p = new Px(128, 20).rect(0, 0, 128, 20, 'plum');
  for (let i = 0; i < 15; i++) p.rect((i * 47) % 125, 9 + ((i * 7) % 12), 2 + (i % 2), 1, i % 3 ? 'red' : 'dusk');
  for (const [x, y, r] of [[18, 13, 3], [57, 10, 2], [83, 15, 3.4], [110, 11, 2.4]]) p.blob(x, y, r, r * 0.7, ['dusk', 'slate', 'silver']);
  for (const [x, l] of [[31, 5], [70, 7], [97, 4], [121, 6]]) p.line(x, 5, x + 2, 5 + l, 'orange').line(x + 1, 7, x - 2, 9 + l / 2, 'orange');
  p.rect(0, 0, 128, 4, 'green');
  for (let x = 0; x < 128; x++) { const d = ((x * 7) % 5) + ((x * 13) % 7 === 0 ? 3 : 0) + Math.round(Math.sin((x / 128) * Math.PI * 6) + 1), end = 3 + Math.max(0, Math.round(d * 0.7)); p.rect(x, 3, 1, end - 2, 'green').set(x, end, 'teal').set(x, end + 1, d > 4 ? 'teal' : 'ink'); if (x % 5 === 1) p.set(x, 2, 'lime').set(x, 3, 'lime'); }
  return p;
}
/** Capim em pé, que ele atravessa: um tufo baixo, um espalhado, um alto com espigas, um com flores, e a taboa da beira da água. Sem contorno, para não competir com ele. */
function blades(id: string): Px {
  const tuft = (w: number, h: number, list: readonly (readonly [number, number, number, Color])[]) => { const p = new Px(w, h); for (const [x0, x1, y1, c] of list) p.line(x0, h - 1, x1, y1, c); return p; };
  switch (id) {
    case 'low': return tuft(9, 6, [[3, 0, 3, 'teal'], [5, 8, 3, 'teal'], [3, 2, 1, 'green'], [4, 4, 0, 'lime'], [5, 6, 1, 'green']]);
    case 'wide': return tuft(15, 7, [[4, 0, 4, 'teal'], [10, 14, 4, 'teal'], [5, 3, 2, 'green'], [6, 5, 0, 'lime'], [7, 8, 2, 'teal'], [8, 9, 1, 'green'], [9, 12, 2, 'lime']]);
    case 'tall': return tuft(12, 13, [[4, 0, 7, 'teal'], [7, 11, 6, 'teal'], [5, 3, 3, 'green'], [5, 5, 1, 'lime'], [6, 8, 2, 'green'], [7, 10, 4, 'lime']]).rect(5, 0, 1, 3, 'yellow').rect(8, 1, 1, 3, 'yellow').rect(10, 3, 1, 2, 'orange');
    case 'daisy': return tuft(12, 9, [[4, 1, 5, 'teal'], [6, 10, 4, 'teal'], [5, 4, 3, 'green'], [6, 8, 3, 'green']]).rect(3, 1, 3, 1, 'white').rect(4, 0, 1, 3, 'white').set(4, 1, 'yellow').rect(7, 2, 3, 1, 'white').rect(8, 1, 1, 3, 'white').set(8, 2, 'orange');
    case 'reed': return tuft(14, 20, [[5, 1, 8, 'teal'], [8, 13, 9, 'teal'], [6, 4, 3, 'green'], [7, 8, 5, 'green'], [7, 11, 6, 'lime']]).rect(3, 2, 2, 5, 'plum').set(4, 1, 'orange').rect(7, 4, 2, 5, 'plum').set(8, 3, 'orange').rect(4, 2, 1, 4, 'red').rect(8, 4, 1, 4, 'red');
    case 'stone': return new Px(11, 6).blob(5, 3.4, 5, 2.8, ['dusk', 'slate', 'silver']).set(2, 1, 'green').set(3, 1, 'lime').set(4, 0, 'green');
    default: throw new Error(`Capim desconhecido: ${id}`);
  }
}
/** Um montinho de folhas secas. */
function pile(): Px {
  const p = new Px(26, 9);
  p.blob(12.5, 7, 12, 5, ['red', 'orange', 'orange']);
  // Folha por folha, em cores alternadas, com a borda irregular.
  for (let i = 0; i < 60; i++) { const x = (i * 11 + (i >> 3) * 5) % 25, y = 1 + ((i * 7 + (i >> 2)) % 8), c = (['yellow', 'red', 'orange', 'plum', 'yellow'] as const)[i % 5]; if (p.get(x, y)) p.set(x, y, c).set(x + 1, y - (i % 2), c === 'plum' ? 'red' : c); }
  return p.rect(0, 8, 2, 1, 'red').rect(23, 8, 2, 1, 'orange');
}
/** O tempo de agora, em um ícone. */
function skyIcon(id: string): Px {
  const p = new Px(16, 16), light: Ramp = ['silver', 'white', 'white'], dark: Ramp = ['dusk', 'slate', 'silver'];
  const cloud = (x: number, y: number, r: Ramp) => p.blob(x + 4, y + 3.4, 3.6, 3.4, r).blob(x + 8, y + 2.6, 3.8, 3.8, r).rect(x + 1, y + 4, 11, 3, r[1]).rect(x + 1, y + 6, 11, 1, r[0]);
  const sun = (x: number, y: number, r: number, c: Ramp) => { p.blob(x, y, r, r, c); for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) p.set(x + dx * (r + 2), y + dy * (r + 2), c[1]); };
  switch (id) {
    case 'clear': sun(7.5, 7.5, 4.2, ['orange', 'yellow', 'white']); return p.outline();
    case 'night': return icon('sleep');
    case 'cloudy': cloud(1, 4, light); return p.outline();
    case 'drizzle': cloud(1, 1, light); p.rect(4, 11, 1, 2, 'sky').rect(10, 12, 1, 2, 'sky'); return p.outline();
    case 'rain': cloud(1, 1, dark); for (const [x, y] of [[3, 10], [7, 11], [11, 10], [5, 13], [9, 13]]) p.rect(x, y, 1, 2, 'cyan'); return p.outline();
    case 'storm': cloud(1, 0, dark); p.poly([[7, 7], [10, 7], [8, 10], [11, 10], [5, 16], [7, 11], [5, 11]], 'yellow'); return p.outline();
    case 'wind': for (const [x, y, w] of [[1, 5, 10], [3, 9, 11], [1, 13, 7]]) p.rect(x, y, w, 1, 'white'); p.rect(11, 3, 1, 2, 'white').rect(9, 2, 2, 1, 'white').rect(14, 7, 1, 2, 'white').rect(12, 6, 2, 1, 'white'); return p.outline();
    case 'fog': for (const [x, y, w, c] of [[3, 3, 11, 'white'], [1, 6, 11, 'silver'], [4, 9, 11, 'white'], [2, 12, 10, 'silver']] as const) p.rect(x, y, w, 2, c); return p.outline();
    // Um termômetro, cheio e vermelho ou vazio e azul: não depende só da cor.
    case 'hot': case 'cold': { const hot = id === 'hot'; p.rect(6, 1, 4, 10, 'white').blob(7.5, 11.5, 3.4, 3.4, hot ? ['plum', 'red', 'orange'] : ['blue', 'sky', 'cyan']).rect(7, hot ? 2 : 8, 2, hot ? 9 : 3, hot ? 'red' : 'sky').outline(); return hot ? p.rect(13, 3, 1, 3, 'yellow').rect(2, 3, 1, 3, 'yellow').rect(14, 8, 1, 2, 'yellow').rect(1, 8, 1, 2, 'yellow') : p.rect(12, 3, 3, 1, 'cyan').rect(13, 2, 1, 3, 'cyan').rect(1, 6, 3, 1, 'cyan').rect(2, 5, 1, 3, 'cyan'); }
    case 'snow': p.rect(7, 1, 2, 14, 'white').rect(1, 7, 14, 2, 'white'); for (let i = 3; i < 13; i++) p.set(i, i, 'cyan').set(15 - i, i, 'cyan'); return p.outline();
    case 'spring': for (const [x, y] of [[7.5, 4], [11, 7], [9.7, 11], [5.3, 11], [4, 7]]) p.blob(x, y, 2.6, 2.6, ['red', 'orange', 'yellow']); return p.outline().rect(6, 6, 4, 4, 'white').rect(7, 7, 2, 2, 'yellow');
    default: throw new Error(`Tempo desconhecido: ${id}`);
  }
}

export function draw(id: string): Px {
  const [group, name] = id.split('/');
  if (group === 'icon') return icon(name);
  if (group === 'fx') return fx(name);
  if (id === 'blades/pile') return rim(pile());
  if (group === 'blades') return blades(name);
  if (group === 'item') return item(name);
  if (group === 'hurt') return hurt(name);
  if (group === 'stamp') return stamp(name);
  if (group === 'home') return home(name);
  if (group === 'treat') return treat(name);
  if (ARTS[group]) return ARTS[group].draw(id.slice(group.length + 1));
  if (id.startsWith('thing/bed')) return rim(soften(bedOf(name)));
  if (id.startsWith('thing/hoard-')) return rim(hoard(Number(id.slice(12))));
  switch (id) {
    case 'thing/mouse-1': return mouse(0);
    case 'thing/mouse-2': return mouse(1);
    case 'thing/coin': return coin();
    case 'thing/ball': return ball();
    case 'thing/bone': return bone();
    case 'thing/kibble': return kibble();
    case 'thing/meat': return meat(false);
    case 'thing/meat-raw': return meat(true);
    case 'thing/meat-ice': return iceMeat();
    case 'thing/meat-toast': return meat(false).line(3, 4, 6, 10, 'ink').line(6, 3, 9, 9, 'ink').set(4, 3, 'yellow').set(9, 4, 'yellow');
    case 'thing/meat-herbs': { const p = meat(false); for (const [x, y] of [[4, 4], [7, 3], [9, 6], [5, 8], [8, 9]]) p.rect(x, y, 2, 1, 'green').set(x, y, 'lime'); return p; }
    case 'thing/crystal-1': return crystal(1);
    case 'thing/crystal-2': return crystal(2);
    case 'thing/crystal-3': return crystal(3);
    case 'thing/shroom': return shroom(true);
    case 'thing/shroom-off': return shroom(false);
    case 'thing/puddle': return new Px(24, 9).blob(11.5, 7, 9, 1.6, ['blue', 'sky', 'cyan']);
    case 'thing/cloud-light': return cloudArt(false);
    case 'thing/cloud-dark': return cloudArt(true);
    case 'thing/cloud-light-2': return cloudArt(false, 2);
    case 'thing/cloud-dark-2': return cloudArt(true, 2);
    case 'thing/cloud-light-3': return cloudArt(false, 3);
    case 'thing/cloud-dark-3': return cloudArt(true, 3);
    case 'thing/grass': return grass();
    case 'thing/melon': return melon();
    case 'thing/logs': return logs(false);
    case 'thing/ashes': return logs(true);
    case 'thing/fire-1': return bonfire(0);
    case 'thing/fire-2': return bonfire(1);
    case 'thing/fire-3': return bonfire(2);
    case 'thing/flower': return flower();
    case 'thing/bug-1': return bug(true);
    case 'thing/bug-2': return bug(false);
    case 'thing/book': return book();
    case 'thing/candle': return new Px(10, 7).rect(1, 5, 8, 1, 'orange').rect(3, 2, 4, 3, 'yellow').outline();
    case 'thing/pond': return pond(false);
    case 'thing/pond-ice': return pond(true);
    case 'bg/sky-day': return sky(['sky', 'sky', 'cyan', 'white']);
    case 'bg/sky-pale': return sky(['slate', 'silver', 'silver', 'white']);
    case 'bg/sky-lead': return sky(['dusk', 'dusk', 'slate', 'slate', 'silver']);
    case 'bg/sky-hot': return sky(['sky', 'yellow', 'orange', 'yellow', 'white']);
    case 'bg/sky-warm': return sky(['sky', 'cyan', 'cyan', 'yellow', 'white']);
    case 'bg/sky-dusk': return sky(['navy', 'plum', 'red', 'orange', 'yellow']);
    case 'bg/sky-night': return sky(['ink', 'ink', 'navy', 'navy', 'blue'], 46);
    case 'bg/range': return range();
    case 'bg/hills': return hills();
    case 'bg/woods': return woods();
    case 'bg/bushes': return bushes();
    case 'bg/meadow': return meadow();
    case 'bg/ground': return ground();
  }
  throw new Error(`Sem desenho para ${id}`);
}
