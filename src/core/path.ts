import { BAL } from '../data/balance';
import type { Pet } from './pet';
import { itemById } from './shop';

/** Um ponto do quintal: para os lados e para o fundo. */
export interface Spot2 { x: number; z: number; }
type Box = { x0: number; x1: number; z0: number; z1: number };

/** Quanto ele ocupa em volta de si, ao passar por um objeto. */
const WIDE = 7, DEEP = 2;

/** O que se contorna: a base de cada objeto em terra, menos o tapete e o varal, e menos o que já cerca a saída ou a chegada. */
function boxes(p: Pet, a: Spot2, b: Spot2): Box[] {
  const inside = (q: Spot2, o: Box) => q.x > o.x0 && q.x < o.x1 && q.z > o.z0 && q.z < o.z1;
  return p.around.flatMap((o): Box[] => {
    const it = itemById(o.id);
    if (!it || it.loose || (it.spot !== 'land' && it.spot !== 'floor')) return [];
    const [w, d] = it.base ?? [16, 8];
    return [{ x0: o.x - w / 2 - WIDE, x1: o.x + w / 2 + WIDE, z0: o.z - d / 2 - DEEP, z1: o.z + d / 2 + DEEP }];
  }).filter((o) => !inside(a, o) && !inside(b, o));
}
/** A fileira livre mais perto de `z` em um ponto, ou em vários ao mesmo tempo: ninguém para dentro de um objeto. Com uma folga, porque a chegada não é exata. */
export function openLane(p: Pet, x: number | number[], z: number): number {
  const xs = [x].flat();
  const all = p.around.flatMap((o) => { const it = itemById(o.id), [w, d] = it?.base ?? [16, 8]; return it && !it.loose && (it.spot === 'land' || it.spot === 'floor') && xs.some((q) => Math.abs(q - o.x) < w / 2 + WIDE) ? [{ z0: o.z - d / 2 - DEEP - 2, z1: o.z + d / 2 + DEEP + 2 }] : []; });
  const tries = [z, ...all.flatMap((o) => [o.z0, o.z1])].filter((q) => q >= 0 && q <= BAL.world.deep && !all.some((o) => q > o.z0 && q < o.z1));
  return tries.sort((a, b) => Math.abs(a - z) - Math.abs(b - z))[0] ?? z;
}
/** A reta de `a` a `b` passa por dentro da caixa? Encostar na beirada não conta. */
function cuts(a: Spot2, b: Spot2, o: Box): boolean {
  let t0 = 0, t1 = 1;
  for (const [from, d, lo, hi] of [[a.x, b.x - a.x, o.x0, o.x1], [a.z, b.z - a.z, o.z0, o.z1]]) {
    if (Math.abs(d) < 1e-6) { if (from <= lo || from >= hi) return false; continue; }
    const u = (lo - from) / d, v = (hi - from) / d;
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
  }
  return t1 - t0 > 1e-6;
}
/** Os pontos por onde passar até lá, sem atravessar nenhum objeto. Vazio quando dá para ir direto, ou quando não há volta. */
export function route(p: Pet, to: Spot2, from: Spot2 = { x: p.x, z: p.z }): Spot2[] {
  const all = boxes(p, from, to), free = (a: Spot2, b: Spot2) => !all.some((o) => cuts(a, b, o));
  if (free(from, to)) return [];
  const ok = (q: Spot2) => q.x >= 16 && q.x <= p.dry && q.z >= 0 && q.z <= BAL.world.deep && !all.some((o) => q.x > o.x0 && q.x < o.x1 && q.z > o.z0 && q.z < o.z1);
  const at = [from, ...all.flatMap((o) => [{ x: o.x0, z: o.z0 }, { x: o.x0, z: o.z1 }, { x: o.x1, z: o.z0 }, { x: o.x1, z: o.z1 }]).filter(ok), to];
  // O caminho mais curto pelos cantos. São poucos pontos, e a conta só se faz ao mudar de destino.
  const cost = at.map(() => Infinity), prev = at.map(() => -1), done = new Set<number>(), last = at.length - 1;
  cost[0] = 0;
  while (done.size < at.length) {
    let i = -1;
    cost.forEach((c, j) => { if (!done.has(j) && c < Infinity && (i < 0 || c < cost[i])) i = j; });
    if (i < 0 || i === last) break;
    done.add(i);
    at.forEach((q, j) => {
      const c = cost[i] + Math.hypot(q.x - at[i].x, q.z - at[i].z);
      if (!done.has(j) && c < cost[j] && free(at[i], q)) { cost[j] = c; prev[j] = i; }
    });
  }
  if (prev[last] < 0) return [];
  const way: Spot2[] = [];
  for (let i = prev[last]; i > 0; i = prev[i]) way.unshift(at[i]);
  return way;
}
