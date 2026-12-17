import { BAL } from '../data/balance';
import type { Stage } from '../species/species';
import { ageDays, anyTraits, pick } from './life';
import type { Pet, Pose } from './pet';

/** Parentes que já partiram e voltam por alguns minutos. */
export interface Visitor {
  life: { name: string; stage: Stage; element: string; size: number };
  x: number; y: number; facing: 1 | -1; pose: Pose;
  /** Lado por onde veio, lugar em que pousa, e segundos até ir embora. */
  from: 1 | -1; at: number; left: number; t: number;
}
/** Visitas por dia de 9 h: crescem de forma exponencial com a família, até um teto. */
export const visitRate = (relatives: number): number => (relatives ? Math.min(BAL.visits.max, BAL.visits.base * BAL.visits.grow ** (relatives - 1)) : 0);

function arrive(p: Pet, who: { name: string; element: string; size: number }, n: number): void {
  const from = p.x > p.width / 2 ? -1 : 1, gap = p.reach + 30 + n * 40;
  // Pousa do lado em que há mais espaço.
  let at = Math.min(p.width - 24, Math.max(24, p.x + from * gap));
  // Nunca em cima da fogueira.
  if (p.fire > 0 && Math.abs(at - p.fireX) < 34) at = Math.min(p.width - 20, p.fireX + 40);
  p.visitors.push({ life: { ...who, stage: 'adult' }, x: from > 0 ? p.width + 30 : -30, y: 34, facing: -from as 1 | -1, pose: 'glide', from, at, left: BAL.visits.last, t: 0 });
}
export function startVisit(p: Pet): boolean {
  if (p.album.length) {
    const a = pick(p.album, p.rnd);
    arrive(p, { name: a.name, element: a.element, size: 0.82 }, 0);
    const other = p.album.filter((r) => r.gen !== a.gen);
    if (p.album.length >= BAL.visits.pairFrom && p.rnd() < BAL.visits.pairChance) { const b = pick(other, p.rnd); arrive(p, { name: b.name, element: b.element, size: 0.82 }, 1); }
  } else {
    // Ainda sem família: um viajante aparece uma única vez.
    p.traveler = true;
    arrive(p, { name: '', element: anyTraits(p.sp, p.rnd).element, size: 0.82 }, 0);
  }
  p.events.push('visit');
  return true;
}

export function updateVisits(p: Pet, dt: number): void {
  const free = !p.focus && !p.asleep && !p.eggReady && p.act !== 'farewell' && p.hour >= 7 && p.hour < 21;
  if (!p.visitors.length && free) {
    if (p.album.length ? p.rnd() < (visitRate(p.album.length) * dt) / (9 * 3600) : !p.traveler && ageDays(p.life, p.now) >= BAL.visits.travelerDay) startVisit(p);
    return;
  }
  for (const v of p.visitors) {
    v.t += dt;
    v.left -= dt;
    if (!free) v.left = Math.min(v.left, 0);
    const goal = v.left > 0 ? v.at : v.from > 0 ? p.width + 40 : -40, d = goal - v.x;
    if (v.left <= 0) {
      v.pose = 'glide';
      v.facing = v.from;
      v.y = Math.min(44, v.y + 12 * dt);
      v.x += Math.sign(d) * Math.min(Math.abs(d), 34 * dt);
    } else if (Math.abs(d) > 1 || v.y > 0) {
      v.pose = 'glide';
      v.x += Math.sign(d) * Math.min(Math.abs(d), 34 * dt);
      if (Math.abs(d) < 60) v.y = Math.max(0, v.y - 18 * dt);
      v.t = 0;
    } else {
      v.facing = p.x > v.x ? 1 : -1;
      const c = Math.floor(v.t / 2.5) % 5;
      v.pose = c === 0 ? 'hop' : c === 1 ? 'sit' : c === 2 ? 'look' : c === 3 ? 'bow' : 'sit';
    }
  }
  const before = p.visitors.length;
  p.visitors = p.visitors.filter((v) => v.left > 0 || (v.x > -38 && v.x < p.width + 38));
  // Na saída, às vezes fica um presente, que ele corre para pegar.
  if (before && !p.visitors.length && free && p.rnd() < BAL.visits.coinChance) {
    p.drops.push({ x: Math.min(p.width - 30, Math.max(30, p.x + 20)), y: 40, vx: 0, vy: 0 });
    p.events.push('gift');
  }
}
