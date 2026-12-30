import { BAL } from '../data/balance';
import type { Pet } from './pet';
import { roomGold, roomW } from './room';
import { isRoom, isYard, itemById, type Item } from './shop';

/** Um objeto no quintal. `n` distingue as cópias do mesmo item, a partir de 0. */
export interface Placed { id: string; n: number; x: number; z: number; }
export const keyOf = (i: { id: string; n: number }): string => (i.n ? `${i.id}#${i.n}` : i.id);

const { grid: GRID, deep: DEEP, lane: LANE } = BAL.world;
export const snap = (x: number, z: number, id = ''): { x: number; z: number } => ({ x: Math.round(x / GRID.x) * GRID.x, z: itemById(id)?.spot === 'wall' ? DEEP : Math.min(DEEP, Math.max(0, Math.round(z / GRID.z) * GRID.z)) });
/** Largura e fundo do que está apoiado no chão, menores que o desenho: o que passa por cima não atrapalha. */
const baseOf = (id: string): readonly [number, number] => itemById(id)?.base ?? [16, 8];

/** O que não sai do lugar: a moradia, a caminha e o tesouro (já com o espaço do adulto), o ovo e a fogueira. Nada se põe em cima. */
const fixed = (p: Pet): [x: number, z: number, w: number, d: number][] => [
  [33, 26, 66, 28], [BAL.bed.left + BAL.bed.adult[0] / 2, LANE.bed, BAL.bed.adult[0], 8], [(BAL.hoardAt.baby + BAL.hoardAt.adult) / 2, LANE.hoard, BAL.hoardAt.adult - BAL.hoardAt.baby + 40, 10], [p.eggX, LANE.egg, 26, 8], [p.fireX, LANE.fire, 28, 10],
];
const over = (x: number, z: number, w: number, d: number, x2: number, z2: number, w2: number, d2: number) => Math.abs(x - x2) < (w + w2) / 2 && Math.abs(z - z2) < (d + d2) / 2;

/** Os objetos do lugar deste item: o quintal, ou o lado de dentro. */
export const rack = (p: Pet, id: string): Placed[] => { const it = itemById(id); return it && isRoom(it) ? p.room : p.yard; };
/** A largura do lugar deste item. */
const wideOf = (p: Pet, id: string): number => { const it = itemById(id); return it && isRoom(it) ? roomW(p.den) : p.width; };
/** Dentro: a caminha e o tesouro, e a frente da porta, que não se fecha. Na parede: a porta, a janela e a lanterna. */
const inner = (p: Pet): [x: number, z: number, w: number, d: number][] => { const w = roomW(p.den); return [[w - BAL.room.edge - BAL.bed.adult[0] / 2, BAL.room.bed, BAL.bed.adult[0], 8], [BAL.room.door, DEEP - 6, 36, 20], [roomGold(p), BAL.room.gold, 40, 8]]; };
const hung = (p: Pet): [x: number, w: number][] => { const w = roomW(p.den); return [[BAL.room.door, 40], [w / 2, 40], [(BAL.room.door + 16 + Math.round(w / 2) - 14) / 2, 9]]; };
/** Cabe dentro da casinha? */
function fitsRoom(p: Pet, it: Item, x: number, z: number, self?: Placed): boolean {
  const [w, d] = baseOf(it.id), wall = it.spot === 'wall';
  if (!p.den || x - w / 2 < 4 || x + w / 2 > roomW(p.den) - 4 || (wall && z !== DEEP)) return false;
  if (wall ? hung(p).some(([x2, w2]) => Math.abs(x - x2) < (w + w2) / 2) : inner(p).some(([x2, z2, w2, d2], i) => (i <= 1 || !it.loose) && over(x, z, w, d, x2, z2, w2, d2))) return false;
  // Parede e chão não se atrapalham.
  return !p.room.some((o) => o !== self && (itemById(o.id)?.spot === 'wall') === wall && (it.loose || itemById(o.id)?.loose ? o.id === it.id : true) && over(x, z, w, d, o.x, o.z, ...baseOf(o.id)));
}

/** O item cabe ali? `self` é ele mesmo, se já estiver na cena. */
export function fits(p: Pet, id: string, x: number, z: number, self?: Placed): boolean {
  const it = itemById(id), [w, d] = baseOf(id);
  if (!it || z < 0 || z > DEEP) return false;
  if (isRoom(it)) return fitsRoom(p, it, x, z, self);
  if (!isYard(it)) return false;
  // Na lagoa, só o que é da lagoa, e fora da fileira do banho.
  if (it.spot === 'pond') { if (x - w / 2 < p.shore + 2 || x + w / 2 > p.width + 4 || z < 14 || z > DEEP - 6) return false; }
  else {
    // Em terra, sem entrar na água e sem fechar o caminho por onde ele vai beber.
    const right = p.shore - (z - d / 2 < LANE.drink + 5 && !it.loose ? 44 : 4);
    if (x - w / 2 < 0 || x + w / 2 > right) return false;
    if (fixed(p).some(([x2, z2, w2, d2], i) => (i <= 1 || !it.loose) && over(x, z, w, d, x2, z2, w2, d2))) return false;
  }
  return !p.yard.some((o) => o !== self && (it.loose || itemById(o.id)?.loose ? o.id === id : true) && over(x, z, w, d, o.x, o.z, ...baseOf(o.id)));
}
/** Quanto da largura de um objeto fica na frente ou atrás de outros, somando todos: 0 é ninguém na mesma coluna. */
function crowd(p: Pet, id: string, x: number): number {
  const [w] = baseOf(id);
  return rack(p, id).reduce((sum, o) => { const [w2] = baseOf(o.id); return itemById(o.id)?.loose ? sum : sum + Math.max(0, Math.min(w, w2, (w + w2) / 2 + 6 - Math.abs(x - o.x))) / Math.min(w, w2); }, 0);
}
/** O lugar livre mais perto de um ponto, ou nulo se o quintal estiver cheio. Com `spread`, prefere onde não esconda nem seja escondido. */
export function freeSpot(p: Pet, id: string, x: number, z: number, spread = false): { x: number; z: number } | null {
  const airy = spread && !itemById(id)?.loose;
  let best: { x: number; z: number } | null = null, far = Infinity;
  for (let gz = 0; gz <= DEEP; gz += GRID.z) for (let gx = 0; gx <= wideOf(p, id); gx += GRID.x) {
    // O fundo conta mais: melhor deslizar para o lado do que mudar de fileira.
    const d = Math.hypot(gx - x, (gz - z) * 2.5) + (airy ? crowd(p, id, gx) * 200 : 0);
    if (d < far && fits(p, id, gx, gz)) { best = { x: gx, z: gz }; far = d; }
  }
  return best;
}
/** O lugar de costume de um item, onde ele ficava antes de o quintal ser livre. */
export function usual(p: Pet, it: Item): { x: number; z: number } {
  const [f, z] = it.at ?? [0.5, 20];
  if (isRoom(it)) return { x: Math.round(roomW(p.den) * f), z };
  return it.spot === 'pond' ? { x: p.shore + 28, z } : { x: Math.min(p.width * f, p.shore - 12), z };
}
/** O próximo lugar em que cabe, andando em uma direção pela grade, por cima do que estiver no caminho. */
export function next(p: Pet, o: Placed, dx: number, dz: number): { x: number; z: number } | null {
  for (let i = 1; i < 60; i++) {
    const x = o.x + dx * i * GRID.x, z = o.z + dz * i * GRID.z;
    if (x < 0 || x > wideOf(p, o.id) || z < 0 || z > DEEP) return null;
    if (fits(p, o.id, x, z, o)) return { x, z };
  }
  return null;
}
