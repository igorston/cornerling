import { BAL } from '../../data/balance';
import type { Pet } from '../pet';

/**
 * Entrar em casa e se deitar. Cada moradia tem um jeito de entrar, e cada caminha, um jeito de se ajeitar nela.
 * Etapas: 0 vai até a porta (ou até a caminha), 2 para na soleira, 4 entra de costas para nós, 7 passa a porta, 5 aparece lá dentro, de frente, 8 vai até a caminha,
 * 6 dá uma volta (só quem tem esse hábito), 3 se ajeita, e 1 é o fim.
 */
const { lane } = BAL.world, INSIDE = lane.bed - 1, DOOR = 5;

function step(p: Pet, n: number): void { p.step = n; p.t = 0; }
function walkTo(p: Pet, z: number, next: number, dt: number): void {
  p.pose = 'walk';
  p.tz = z;
  const there = p.go(p.bedX, BAL.speed.walk, dt);
  if (p.v > BAL.speed.walk * 1.5 + 1) p.pose = 'run';
  if (there) { step(p, next); p.facing = 1; }
}
/** Devolve verdadeiro quando ele já está deitado no lugar. */
export function settleIn(p: Pet, dt: number): boolean {
  const lie = p.sp.habits.includes('circle') ? 6 : 3;
  switch (p.step) {
    case 0:
      if (!p.den) walkTo(p, INSIDE, lie, dt);
      else if (p.where === 'home') step(p, 8);
      else walkTo(p, DOOR, 2, dt);
      return false;
    case 2: if (doorstep(p)) step(p, 4); return false;
    case 4: walkTo(p, INSIDE, 7, dt); return false;
    case 7:
      p.pose = 'back';
      p.crossing = 'home';
      if (p.t > BAL.room.cross) { p.cross('home'); step(p, 5); }
      return false;
    case 8: walkTo(p, BAL.room.bed - 1, lie, dt); return false;
    case 5: p.pose = 'front'; if (p.t > 0.9) step(p, 8); return false;
    // Duas voltas no lugar, antes de qualquer caminha.
    case 6: { const q = (p.t / 1.5) % 1; p.pose = q < 0.25 ? 'front' : q < 0.5 ? 'look' : q < 0.75 ? 'back' : 'look'; p.facing = q >= 0.25 && q < 0.5 ? -1 : 1; if (p.t > 3) { p.facing = 1; step(p, 3); } return false; }
    case 3: if (nestle(p, dt)) step(p, 1); return false;
    default: return true;
  }
}
/** Na soleira: fareja a toca, admira a segunda moradia, e limpa as patas antes de entrar na última. */
function doorstep(p: Pet): boolean {
  if (p.den === 1) { p.pose = 'tidy'; return p.t > 1.5; }
  if (p.den === 2) { p.pose = 'gaze'; return p.t > 1.8; }
  p.pose = p.t < 1.5 ? 'wipe' : 'back';
  return p.t > 1.9;
}
/** Na caminha: dá uma volta sobre a palha, cava as folhas, pula no almofadão ou afofa a nuvem. */
function nestle(p: Pet, dt: number): boolean {
  const t = p.t;
  switch (p.decor.bed) {
    case 'bed-leaf':
      p.pose = 'dig';
      p.every(0.22, dt, () => p.emit('leaf', p.x + 12 + (p.rnd() - 0.5) * 16, 4, (p.rnd() - 0.5) * 46, 14 + p.rnd() * 14));
      return t > 1.7;
    case 'bed-cushion':
      // Dois pulos, e o almofadão afunda a cada um.
      p.pose = 'hop';
      p.squash = Math.max(p.squash, Math.abs(Math.cos(t * 6)) > 0.93 && t > 0.3 ? 1 : 0);
      return t > 1.05;
    case 'bed-cloud':
      p.pose = 'wipe';
      p.squash = Math.max(p.squash, 0.5 + 0.5 * Math.sin(t * 5));
      return t > 1.8;
    default:
      // Uma volta inteira no lugar, como quem amassa a palha.
      p.pose = t < 0.5 ? 'front' : t < 1 ? 'look' : t < 1.5 ? 'back' : 'tidy';
      p.facing = t < 1 && t >= 0.5 ? -1 : 1;
      return t > 2.1;
  }
}
