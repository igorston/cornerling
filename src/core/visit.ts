import { BAL } from '../data/balance';
import type { Stage } from '../species/species';
import { ageDays, anyTraits, opposite, pick, type Sex, type Relative, type Traits } from './life';
import type { Pet, Pose } from './pet';

/** Parentes que já partiram e voltam por alguns minutos. */
export interface Visitor {
  life: { name: string; stage: Stage; element: string; size: number; sex?: Sex };
  /** Pretendente de fora: os traços dela, para formar o casal. */
  suitor?: Traits;
  /** Quem partiu volta com o que vestia. */
  worn?: Relative['worn'];
  x: number; y: number; z: number; facing: 1 | -1; pose: Pose;
  /** Lado por onde veio, lugar em que pousa, e segundos até ir embora. */
  from: 1 | -1; at: number; left: number; t: number;
  /** Velocidade, em px/s. */
  v: number;
}
/** Visitas por dia de 9 h: crescem de forma exponencial com a família, até um teto. */
export const visitRate = (relatives: number): number => (relatives ? Math.min(BAL.visits.max, BAL.visits.base * BAL.visits.grow ** (relatives - 1)) : 0);

function arrive(p: Pet, who: { name: string; element: string; size: number; sex?: Sex }, n: number): Visitor {
  // Quem anda chega pela esquerda, sem atravessar a lagoa. Para do lado em que há mais espaço.
  const side = p.x > p.middle ? -1 : 1, from = p.flies ? side : -1, gap = p.reach + 30 + n * 40;
  let at = Math.min(p.shore - 22, Math.max(24, p.x + side * gap));
  // Nunca em cima da fogueira.
  if (p.fire > 0 && Math.abs(at - p.fireX) < 34) at = Math.min(p.shore - 22, p.fireX + 40);
  p.visitors.push({ life: { ...who, stage: 'adult' }, x: from > 0 ? p.view.x1 + 30 : p.view.x0 - 30, z: p.z > BAL.world.deep / 2 ? 6 + n * 4 : BAL.world.deep - 8 - n * 4, y: p.flies ? 34 : 0, facing: -from as 1 | -1, pose: p.flies ? 'glide' : 'walk', from, at, left: BAL.visits.last, t: 0, v: p.flies ? BAL.speed.glide : BAL.speed.walk });
  return p.visitors[p.visitors.length - 1];
}
/** Chega uma pretendente de fora, do sexo oposto. Fica até a pessoa apresentar os dois, ou até o fim do dia. */
export function startSuitor(p: Pet): void {
  const t = { ...anyTraits(p.sp, p.rnd), sex: opposite(p.life.sex) };
  arrive(p, { name: '', element: t.element, size: t.size, sex: t.sex }, 0).suitor = t;
  p.meet(t);
  p.events.push('suitor');
}
export function startVisit(p: Pet): boolean {
  if (p.album.length) {
    const a = pick(p.album, p.rnd);
    p.meet(a);
    arrive(p, { name: a.name, element: a.element, size: 0.82 }, 0).worn = a.worn;
    const other = p.album.filter((r) => r.gen !== a.gen);
    if (p.album.length >= BAL.visits.pairFrom && p.rnd() < BAL.visits.pairChance) { const b = pick(other, p.rnd); arrive(p, { name: b.name, element: b.element, size: 0.82 }, 1).worn = b.worn; }
  } else {
    // Ainda sem família: um viajante aparece uma vez; para quem escolheu "para sempre", de vez em quando.
    p.traveler = true;
    const t = anyTraits(p.sp, p.rnd);
    p.meet(t);
    arrive(p, { name: '', element: t.element, size: 0.82 }, 0);
  }
  p.events.push('visit');
  p.stamp('moments:visit');
  return true;
}

/** Vai até `goal` acelerando na saída e freando na chegada, no passo de quem anda ou no voo de quem voa. */
function travel(p: Pet, v: Visitor, goal: number, dt: number): void {
  const d = goal - v.x, a = p.flies ? 24 : BAL.speed.accel, top = p.flies ? BAL.speed.glide : BAL.speed.walk;
  v.v = Math.min(v.v + a * dt, top, Math.sqrt(2 * a * Math.abs(d)) + 2);
  v.x += Math.sign(d) * Math.min(Math.abs(d), v.v * dt);
}
const smooth = (k: number): number => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
export function updateVisits(p: Pet, dt: number): void {
  const free = !p.focus && !p.asleep && !p.eggReady && p.act !== 'farewell' && p.hour >= 7 && p.hour < 21;
  if (!p.visitors.length && free) {
    if (p.courting) return startSuitor(p);
    const often = p.album.length ? visitRate(p.album.length) : p.forever && p.traveler ? BAL.visits.base : 0;
    if (often ? p.rnd() < (often * dt) / (9 * 3600) : !p.traveler && ageDays(p.life, p.now) >= BAL.visits.travelerDay) startVisit(p);
    return;
  }
  for (const v of p.visitors) {
    v.t += dt;
    v.left -= dt;
    // A pretendente espera a pessoa decidir; vai embora só no fim do dia, no foco ou se o casal já não puder ser.
    if (v.suitor) v.left = p.courting ? Math.max(v.left, 1) : Math.min(v.left, 0);
    if (!free) v.left = Math.min(v.left, 0);
    const goal = v.left > 0 ? v.at : v.from > 0 ? Math.max(p.view.x1, v.at) + 40 : Math.min(p.view.x0, v.at) - 40, d = goal - v.x;
    // Quem não voa chega e parte andando, sem sair do chão.
    const move = p.flies ? 'glide' : 'walk';
    if (v.left <= 0) {
      v.pose = move;
      v.facing = v.from;
      travel(p, v, goal, dt);
      // Decola aos poucos, conforme se afasta.
      if (p.flies) v.y = Math.max(v.y, 44 * smooth(Math.abs(v.x - v.at) / 80));
    } else if (Math.abs(d) > 1 || v.y > 0) {
      v.pose = move;
      if (!p.flies) v.facing = d > 0 ? 1 : -1;
      travel(p, v, goal, dt);
      // Desce em curva e toca o chão ao chegar.
      if (p.flies) v.y = Math.abs(goal - v.x) <= 1 ? 0 : Math.min(v.y, 34 * smooth(Math.abs(goal - v.x) / 70));
      v.t = 0;
    } else if (v.suitor && p.act === 'court') {
      v.facing = p.x > v.x ? 1 : -1;
      v.pose = p.t < 2 ? 'hop' : 'bow';
    } else {
      v.facing = p.x > v.x ? 1 : -1;
      const c = Math.floor(v.t / 2.5) % 5;
      v.pose = c === 0 ? 'hop' : c === 1 ? 'sit' : c === 2 ? 'look' : c === 3 ? 'bow' : 'sit';
    }
  }
  const before = p.visitors.length;
  p.visitors = p.visitors.filter((v) => v.left > 0 || (v.x > Math.min(p.view.x0, v.at) - 38 && v.x < Math.max(p.view.x1, v.at) + 38));
  // Na saída, às vezes fica um presente, que ele corre para pegar. A pretendente não traz.
  if (before && !p.visitors.length && free && !p.egg?.mate && p.rnd() < BAL.visits.coinChance) {
    p.drops.push({ x: Math.min(p.bank, Math.max(30, p.x + 20)), y: 40, z: p.z, vx: 0, vy: 0 });
    p.events.push('gift');
  }
}
