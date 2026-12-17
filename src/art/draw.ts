import type { Stage } from '../data/traits';
import { arm, body, head, headBack, leg, legBack, tail, tailBack, wing, type Face } from './dragon';
import { Px, type Color, type Ramp } from './px';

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
function bowl(full: boolean): Px {
  const p = new Px(24, 12);
  p.poly([[1, 4], [22, 4], [19, 11], [4, 11]], 'blue').poly([[1, 4], [8, 4], [8, 11], [4, 11]], 'navy').rect(1, 3, 21, 1, 'silver');
  p.rect(3, 2, 17, 1, full ? 'sky' : 'dusk');
  if (full) p.rect(12, 2, 5, 1, 'cyan');
  return p.outline();
}
function bed(): Px {
  const p = new Px(50, 16);
  p.blob(24.5, 9, 23, 5.6, ['plum', 'red', 'orange']);
  p.blob(24.5, 7, 18, 3, ['orange', 'yellow', 'white']);
  for (let x = 6; x < 46; x += 8) p.set(x, 12, 'yellow').set(x + 1, 12, 'yellow');
  return p.outline();
}
function meat(raw: boolean): Px {
  const p = new Px(18, 14);
  p.rect(11, 6, 5, 2, 'white').rect(15, 4, 2, 2, 'white').rect(15, 8, 2, 2, 'white');
  p.blob(6.5, 6.5, 5.4, 5, raw ? ['red', 'orange', 'yellow'] : ['plum', 'red', 'orange']);
  p.outline();
  return raw ? p.line(4, 5, 7, 4, 'white').line(5, 8, 9, 7, 'white') : p.line(8, 3, 10, 5, 'yellow').line(4, 8, 7, 9, 'ink');
}
/** O ovo usa as cores de pele, para trocar junto com o elemento do filhote. */
function egg(cracked: boolean): Px {
  const p = new Px(20, 24);
  p.blob(9.5, 14, 8, 8.4, ['silver', 'white', 'white']).blob(9.5, 9, 6, 7.2, ['silver', 'white', 'white']);
  p.blob(5, 15, 2.2, 2.6, ['green', 'green', 'lime'], true).blob(13, 10, 2.4, 2.2, ['green', 'green', 'lime'], true).blob(12, 18.5, 2, 1.8, ['teal', 'green', 'green'], true).blob(8, 5, 1.6, 1.4, ['green', 'green', 'lime'], true);
  p.outline();
  if (cracked) for (const [x, y] of [[2, 12], [3, 11], [4, 12], [5, 13], [6, 12], [7, 11], [8, 12], [9, 13], [10, 12], [11, 11], [12, 12], [13, 13], [14, 12], [15, 11], [16, 12], [9, 14], [9, 15], [5, 10]]) p.set(x, y, 'ink');
  return p;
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
    default: throw new Error(`Enfeite desconhecido: ${id}`);
  }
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
  zap: ['..y', '.y.', 'yyy', '.y.', 'y..'],
};
const KEY: Record<string, Color> = { r: 'red', o: 'orange', w: 'white', s: 'silver', y: 'yellow', c: 'cyan', p: 'slate', d: 'silver' };
function fx(id: string): Px { const m = MAPS[id]; return new Px(m[0].length, m.length).map(0, 0, m, KEY); }

function icon(id: string): Px {
  const p = new Px(16, 16);
  const put = (s: Px) => { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c) p.set(x + Math.floor((16 - s.w) / 2), y + Math.floor((16 - s.h) / 2), c); } return p; };
  switch (id) {
    case 'feed': { p.blob(6, 6, 4.6, 4.4, ['plum', 'red', 'orange']).line(9, 9, 12, 12, 'white').line(10, 9, 13, 12, 'white').set(11, 13, 'white').set(13, 11, 'white'); return p.outline(); }
    case 'water': p.poly([[7.5, 0], [12, 8], [3, 8]], 'sky').blob(7.5, 9.5, 4.6, 4.4, ['blue', 'sky', 'cyan']); return p.outline().set(6, 10, 'white').set(6, 9, 'white');
    case 'play': return put(ball());
    case 'pet': { const h = new Px(14, 13); h.blob(4, 4, 3.4, 3.4, ['red', 'red', 'orange']).blob(9, 4, 3.4, 3.4, ['red', 'red', 'orange']).poly([[1, 5], [13, 5], [6.6, 12]], 'red'); return put(h.outline()); }
    case 'sleep': p.blob(7.5, 7.5, 6, 6, ['orange', 'yellow', 'white']); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x - 11) ** 2 + (y - 5) ** 2 < 22) p.set(x, y, null); return p.outline();
    case 'quiet': p.poly([[1, 6], [4, 6], [8, 2], [8, 13], [4, 10], [1, 10]], 'silver').outline(); return p.line(11, 5, 14, 10, 'red').line(14, 5, 11, 10, 'red').line(12, 5, 15, 10, 'red').line(15, 5, 12, 10, 'red');
    case 'menu': for (const y of [3, 7, 11]) p.rect(2, y, 12, 2, 'white'); return p.outline();
    case 'alert': p.rect(6, 1, 4, 8, 'yellow').rect(6, 11, 4, 3, 'yellow'); return p.outline();
    case 'egg': return put(egg(false));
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
function cloud(p: Px, x: number, y: number, s: number, r: Ramp): Px {
  return p.blob(x, y, 9 * s, 4 * s, r).blob(x + 8 * s, y - 3 * s, 7 * s, 5 * s, r).blob(x + 17 * s, y, 8 * s, 3.5 * s, r);
}
function hills(): Px {
  const p = new Px(256, 48), w = (x: number, k: number) => Math.sin((x / 256) * Math.PI * 2 * k);
  for (let x = 0; x < 256; x++) {
    const a = Math.round(17 - w(x, 3) * 8 - w(x + 40, 5) * 5), b = Math.round(33 + w(x, 2) * 5 + w(x + 90, 7) * 2);
    for (let y = a; y < 48; y++) p.set(x, y, y === a ? 'silver' : 'slate');
    for (let y = b; y < 48; y++) p.set(x, y, y === b ? 'green' : 'teal');
  }
  return p;
}
function ground(): Px {
  const p = new Px(64, 20).rect(0, 0, 64, 20, 'plum').rect(0, 0, 64, 4, 'green').rect(0, 0, 64, 1, 'lime');
  for (let x = 0; x < 64; x++) { const d = (x * 7) % 5; p.rect(x, 4, 1, d > 2 ? 2 : d > 0 ? 1 : 0, 'teal'); }
  for (let i = 0; i < 14; i++) p.rect((i * 23) % 62, 8 + ((i * 5) % 11), 2, 1, i % 2 ? 'red' : 'dusk');
  return p;
}

export function draw(id: string): Px {
  const [group, name] = id.split('/');
  if (group === 'icon') return icon(name);
  if (group === 'fx') return fx(name);
  if (group === 'item') return item(name);
  if (group === 'hurt') return hurt(name);
  const stage = ({ dragon: 'baby', teen: 'teen', adult: 'adult' } as Record<string, Stage>)[group];
  if (stage) switch (name) {
    case 'body': return body(stage);
    case 'body-back': return body(stage, true);
    case 'head-back': return headBack(stage);
    case 'tail': return tail(stage);
    case 'tail-back': return tailBack(stage);
    case 'leg-back': return legBack(stage);
    case 'wing': return wing(stage);
    case 'arm': return arm(stage);
    case 'leg': return leg(stage);
    default: return head(stage, (name === 'head' ? '' : name.slice(5)) as Face);
  }
  switch (id) {
    case 'thing/mouse-1': return mouse(0);
    case 'thing/mouse-2': return mouse(1);
    case 'thing/coin': return coin();
    case 'thing/ball': return ball();
    case 'thing/meat': return meat(false);
    case 'thing/meat-raw': return meat(true);
    case 'thing/egg': return egg(false);
    case 'thing/egg-cracked': return egg(true);
    case 'thing/logs': return logs(false);
    case 'thing/ashes': return logs(true);
    case 'thing/fire-1': return bonfire(0);
    case 'thing/fire-2': return bonfire(1);
    case 'thing/fire-3': return bonfire(2);
    case 'thing/flower': return flower();
    case 'thing/bowl-full': return bowl(true);
    case 'thing/bowl-empty': return bowl(false);
    case 'thing/bed': return bed();
    case 'bg/sky-day': { const p = sky(['sky', 'sky', 'cyan', 'white']); cloud(p, 40, 34, 1, ['silver', 'white', 'white']); return cloud(p, 170, 46, 1.2, ['silver', 'white', 'white']); }
    case 'bg/sky-dusk': return sky(['navy', 'plum', 'red', 'orange', 'yellow']);
    case 'bg/sky-night': return sky(['ink', 'ink', 'navy', 'navy', 'blue'], 46);
    case 'bg/hills': return hills();
    case 'bg/ground': return ground();
  }
  throw new Error(`Sem desenho para ${id}`);
}
