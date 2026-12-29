import { BAL } from '../../data/balance';
import { openLane } from '../path';
import { clamp, type Pet, type Pose } from '../pet';
import { send, type Visitor } from '../visit';
import { toysOf } from './toys';

/**
 * Uma visita de verdade: os dois se cumprimentam, fazem três ou quatro coisas juntos e se despedem.
 * `host` conduz: diz onde cada um fica e o que faz. Se você pedir algo, ele atende e depois retoma de onde parou.
 */
export const MOMENTS_TOGETHER = ['stroll', 'catch', 'toy', 'drink', 'view', 'nap'] as const;
export type Together = 'hello' | 'chat' | (typeof MOMENTS_TOGETHER)[number];
const { deep, lane } = BAL.world, WALK = BAL.speed.walk;

/** O roteiro, sorteado na chegada. O cochilo, se houver, é o último. */
export function planFor(p: Pet): Together[] {
  const can = MOMENTS_TOGETHER.filter((m) => m !== 'nap' && !(m === 'toy' && !toysOf(p).length) && !(m === 'drink' && p.iced) && !(m === 'view' && p.raining));
  const list: Together[] = [];
  const many = 3 + Math.floor(p.rnd() * 2);
  while (can.length && list.length < many - 1) list.push(can.splice(Math.floor(p.rnd() * can.length), 1)[0]);
  list.push(p.rnd() < 0.55 || !can.length ? 'nap' : can[0]);
  // Entre uma coisa e outra, sentam perto e descansam.
  return ['hello', ...list.flatMap((m, i): Together[] => (i ? ['chat', m] : [m]))];
}
/** O lugar da visita `n` ao lado dele, sem encostar: do lado em que ela está, se couber. */
function beside(p: Pet, v: Visitor, x: number, z: number, n: number, gap = p.reach + 30): { x: number; z: number } {
  const way = v.x >= p.x ? 1 : -1, fits = (s: number) => x + s * gap > 24 && x + s * gap < p.shore - 24;
  const at = clamp(x + (fits(way) ? way : -way) * (gap + n * 34), 24, p.shore - 24);
  return { x: at, z: openLane(p, at, clamp(z + (z > deep / 2 ? -1 : 1) * (4 + n * 5), 0, deep)) };
}
const heart = (p: Pet, v: Visitor, dt: number, each = 0.9) => p.every(each, dt, () => p.emit('heart', (p.x + v.x) / 2 + (p.rnd() - 0.5) * 14, p.top));

export function host(p: Pet, dt: number): void {
  const guests = p.visitors.filter((v) => !v.suitor), v = guests[0];
  if (!v) return p.finish();
  // Espera ela pousar ou chegar andando, e quem já está indo embora só recebe o aceno.
  if (v.y > 0 || !v.near) { p.pose = 'look'; p.facing = v.x > p.x ? 1 : -1; return; }
  const all = (pose: Pose) => { p.pose = pose; for (const g of guests) if (g.there) g.pose = pose; };
  const face = () => { p.facing = v.x > p.x ? 1 : -1; for (const g of guests) g.facing = p.x > g.x ? 1 : -1; };
  const next = () => { v.plan.shift(); p.step = 0; p.t = 0; p.count = 0; for (const g of guests) g.task = null; };
  /** Vão os dois para lá, lado a lado. Verdadeiro quando os dois chegaram. */
  const go = (x: number, z: number, gap?: number, sameLane = false): boolean => {
    p.tz = z;
    const there = p.go(x, WALK, dt);
    if (!there) p.pose = 'walk'; else { p.pose = 'look'; p.facing = v.x > p.x ? 1 : -1; }
    guests.forEach((g, n) => { if (g.task) return; const at = beside(p, g, x, z, n, gap); send(g, { x: at.x, z: sameLane && !n ? z : at.z }); });
    // Quem espera demais segue em frente: ninguém fica preso.
    return (there && guests.every((g) => g.there)) || p.t > 25;
  };
  const enter = () => { p.step++; p.t = 0; p.count = 0; };

  // Hora de ir: um aceno, de frente um para o outro.
  if (v.left < BAL.visits.bye || !v.plan.length) {
    for (const g of guests) g.left = Math.min(g.left, v.left, BAL.visits.bye);
    face(); all('wave');
    return;
  }
  switch (v.plan[0]) {
    case 'hello':
      face();
      all(p.t < 1.8 ? 'hop' : p.t < 3.6 ? 'bow' : 'look');
      if (p.t < 1.8) heart(p, v, dt, 0.7);
      if (p.t > 4.6) next();
      break;
    case 'chat': {
      face();
      const c = p.t % 9;
      all(c < 4 ? 'sit' : c < 6 ? 'look' : c < 7.4 ? 'bow' : 'sit');
      if (p.t > 17) next();
      break;
    }
    case 'stroll': {
      // Três trechos, um para cada lado e para outra fileira.
      if (p.count === 0) { p.count = 1; p.target = p.somewhere(); p.wait = openLane(p, p.target, p.z > deep / 2 ? 3 + p.rnd() * 8 : deep - 12 + p.rnd() * 8); for (const g of guests) g.task = null; }
      if (go(p.target, p.wait)) { if (p.step >= 2) return next(); enter(); }
      break;
    }
    case 'catch': toss(p, v, guests, dt, next); break;
    case 'toy':
      // Ele vai brincar, e a visita assiste de perto. Depois, `host` volta sozinho.
      next();
      p.treatToy();
      break;
    case 'drink': {
      if (p.step === 0) {
        // Lado a lado na margem, cada um em uma fileira; a borda da lagoa se inclina com o fundo.
        p.tz = lane.drink;
        const there = p.go(p.sip - p.stretch, WALK, dt);
        p.pose = there ? 'look' : 'walk';
        if (there) p.facing = 1;
        guests.forEach((g, n) => { const z = lane.drink + 18 + n * 9; if (!g.task) send(g, { x: p.sip + z * 0.3 - p.sp.build.adult.stretch * g.life.size, z, face: 1 }); });
        if ((there && guests.every((g) => g.there)) || p.t > 25) enter();
        break;
      }
      for (const g of guests) g.facing = 1;
      p.facing = 1;
      all(p.t % 4.2 < 2.9 ? 'drink' : 'gulp');
      if (p.t > 12.6) next();
      break;
    }
    case 'view':
      if (p.step === 0) {
        const gap = p.reach + 24;
        if (p.count === 0) { p.count = 1; p.target = p.x; p.wait = openLane(p, [p.x, beside(p, v, p.x, p.z, 0, gap).x], clamp(p.z, 6, 22)); }
        if (go(p.target, p.wait, gap, true)) enter();
        break;
      }
      // De costas para nós, olhando as montanhas.
      all('back');
      if (p.t > 4 && p.t < 6) heart(p, v, dt, 1.1);
      if (p.t > 24) next();
      break;
    case 'nap':
      if (p.step === 0) { if (go(p.x, clamp(p.z, 4, 24), p.reach + 48)) enter(); break; }
      all(p.t < 2 ? 'lie' : p.t < 46 ? 'sleep' : 'stretch');
      if (p.t > 2 && p.t < 46) p.every(3.2, dt, () => { const g = p.rnd() < 0.5 ? p : v; p.emit('zzz', g.x + 18, 18); });
      if (p.t > 10) p.stamp('moments:nap');
      if (p.t > 47.4) next();
      break;
  }
}

/** Jogam a bolinha um para o outro. Quem recebe segura um instante e devolve. */
function toss(p: Pet, v: Visitor, guests: Visitor[], dt: number, next: () => void): void {
  const far = p.reach + p.sp.build.adult.reach * v.life.size + 46, FLY = 1, HOLD = 0.7;
  if (p.step === 0) {
    const way = v.x >= p.x ? 1 : -1, mid = clamp((p.x + v.x) / 2, Math.max(24 + far / 2, p.view.x0 + 50), Math.min(p.shore - 24 - far / 2, p.view.x1 - 50));
    if (p.count === 0) { p.count = 1; p.target = mid - (way * far) / 2; p.wait = openLane(p, [p.target, p.target + way * far], clamp(p.z, 4, 20)); }
    p.tz = p.wait;
    const there = p.go(p.target, WALK, dt);
    p.pose = there ? 'look' : 'walk';
    guests.forEach((g, n) => { if (!g.task) send(g, { x: p.target + way * (n ? far / 2 : far), z: clamp(p.wait + n * 12, 0, deep) }); });
    if ((there && v.there) || p.t > 25) { p.step = 1; p.t = 0; p.count = 0; p.ball = { x: p.x + way * p.reach, y: 14, z: p.z, vx: 0, vy: 0 }; }
    return;
  }
  const b = p.ball, mine = p.count % 2 === 0;
  p.facing = v.x > p.x ? 1 : -1;
  for (const g of guests) g.facing = p.x > g.x ? 1 : -1;
  if (!b || p.count > 10) {
    p.pose = 'hop';
    for (const g of guests) g.pose = 'hop';
    if (p.t > 1.5) { p.stamp('moments:play'); next(); }
    return;
  }
  // De quem está com a bola para o outro, sempre ao alcance da boca.
  const from = p.x + p.facing * p.reach, to = v.x - p.facing * p.sp.build.adult.reach * v.life.size, [here, there] = mine ? [from, to] : [to, from];
  const holding = p.t < HOLD, pose = (own: boolean): Pose => (holding && own ? (p.t > HOLD - 0.3 ? 'hop' : 'bow') : 'look');
  p.pose = pose(mine);
  for (const g of guests) g.pose = g === v ? pose(!mine) : p.t % 4 < 1 ? 'hop' : 'look';
  if (holding) { Object.assign(b, { x: b.x + (here - b.x) * Math.min(1, dt * 12), y: 14, z: p.z, vx: 0, vy: 0 }); return; }
  if (p.t - dt < HOLD) { b.vx = (there - b.x) / FLY; b.vy = (BAL.gravity * FLY) / 2; }
  if (p.t > HOLD + FLY - 0.03) {
    p.t = 0;
    // O último lance escapa e rola pela grama.
    if (++p.count > 10) { b.vx = p.facing * 26; b.vy = 20; p.add('fun', 6); }
  }
}
