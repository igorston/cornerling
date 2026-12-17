import { BAL } from '../../data/balance';
import { hintOf, MOOD_POSE } from '../mood';
import { clamp, type Pet } from '../pet';
import { SPOT_AT } from '../shop';

/** O que ele faz à toa, quando não precisa de nada. */

export function rest(p: Pet): void {
  p.pose = 'idle';
  if (p.patience.fury || p.focus || p.must.length) return p.finish();
  if (p.t > p.wait) { const next = p.decide(); p.lastIdle = next; startIdle(p, next); }
}
function startIdle(p: Pet, next: ReturnType<Pet['decide']>): void {
  p.begin(next);
  // Sozinho, mostra um truque que já sabe.
  if (next === 'trick') { const known = p.sp.tricks.filter((x) => p.knows(x.id) && p.canLearn(x.id)); p.trick = known[Math.floor(p.rnd() * known.length)].id; }
}
export function walk(p: Pet, dt: number): void {
  p.pose = 'walk';
  if (p.go(p.target, p.slow ? BAL.speed.slowWalk : BAL.speed.walk, dt)) p.finish();
}
export const sit = (p: Pet): void => p.hold('sit', 12);
export function look(p: Pet): void {
  p.pose = 'look';
  if (p.step === 0 && p.t > 2.5) { p.facing = -p.facing as 1 | -1; p.step = 1; }
  if (p.t > 5) p.finish();
}
/** Mostra o humor ou uma necessidade que está baixando. */
export function express(p: Pet, dt: number): void {
  // A postura escolhida não muda no meio, mesmo que o humor mude.
  if (p.step === 0) { p.step = 1; p.pose = (p.rnd() < 0.5 && p.sulkT <= 0 && hintOf(p.needs)) || MOOD_POSE[p.mood]; }
  const long = p.pose === 'sulk' || p.pose === 'bored' ? 12 : p.pose === 'hop' ? 1.6 : 6;
  if (p.pose === 'angry') p.every(0.9, dt, () => p.puff());
  if (p.t > long) p.finish(p.pose === 'bow' ? 'glide' : 'rest');
}
export function smoke(p: Pet, dt: number): void {
  p.pose = p.t < 0.6 ? 'inhale' : p.t < 2.4 ? 'smoke' : 'idle';
  if (p.t > 0.6 && p.t < 2.2) p.every(0.18, dt, () => p.puff());
  if (p.t > 3) p.finish();
}
export function glide(p: Pet, dt: number): void {
  p.pose = 'glide';
  const top = clamp(p.headroom - p.build.tall - 4, 3, 14);
  if (p.step === 0 && p.go(p.target, 24, dt)) p.step = 1;
  p.y = p.step ? Math.max(0, p.y - 14 * dt) : Math.min(top, p.y + 12 * dt);
  if (p.step && p.y <= 0) p.finish();
}
export function land(p: Pet, dt: number): void {
  p.pose = 'glide';
  p.y = Math.max(0, p.y - 26 * dt);
  if (p.y <= 0) p.finish();
}
export const stretch = (p: Pet): void => p.hold('stretch', 1.8);

export const scratch = (p: Pet): void => p.hold('scratch', 2.6);
export function sneeze(p: Pet, dt: number): void {
  p.pose = p.t < 1.1 ? 'inhale' : 'sneeze';
  if (p.t > 1.1 && p.t < 1.25) p.blow(dt, 1);
  if (p.t > 2.4) p.finish('look');
}
export function dig(p: Pet, dt: number): void {
  p.pose = 'dig';
  p.every(0.16, dt, () => p.emit('dirt', p.x + p.facing * 12, 3, -p.facing * (14 + p.rnd() * 20), 34 + p.rnd() * 20));
  if (p.t > 3.6) p.finish('look');
}
export function tidy(p: Pet, dt: number): void {
  if (p.step === 0) return p.settle(p.bedX + 26, -1, dt);
  p.hold('tidy', 3.4, 'sit');
}
/** Se olha na água do pote. */
export function mirror(p: Pet, dt: number): void {
  if (p.step === 0) return p.settle(p.bowlX - p.reach - 5, 1, dt);
  p.pose = p.t < 2.2 ? 'tidy' : 'proud';
  if (p.t > 4.6) p.finish();
}
export function count(p: Pet, dt: number): void {
  if (p.hoard === 0) return p.finish();
  if (p.step === 0) return p.settle(p.hoardX + p.reach + 4, -1, dt);
  p.pose = p.t < 3.2 ? 'tidy' : 'proud';
  if (p.t < 3.2) p.every(0.6, dt, () => p.emit('spark', p.hoardX + (p.rnd() - 0.5) * 16, 8));
  if (p.t > 5) p.finish();
}
/** Deita em cima do tesouro. */
export function hoard(p: Pet, dt: number): void {
  if (p.hoard === 0) return p.finish();
  if (p.step === 0) return p.settle(p.hoardX, 1, dt);
  p.pose = p.t < 2.5 ? 'proud' : 'lie';
  if (p.t > 24) p.finish('stretch');
}
/** Descansa à sombra da árvore. */
export function shade(p: Pet, dt: number): void {
  if (p.decor.back !== 'tree') return p.finish();
  if (p.step === 0) return p.settle(p.width * SPOT_AT.back - 8, 1, dt);
  p.hold('sit', 18);
}
/** Sobe na pedra e olha ao longe. */
export function perch(p: Pet, dt: number): void {
  if (p.decor.side !== 'rock' && p.y === 0) return p.finish();
  if (p.step === 0) return p.settle(p.width * SPOT_AT.side, -1, dt);
  if (p.step === 1) { p.pose = 'glide'; p.y = Math.min(9, p.y + 22 * dt); if (p.y >= 9) { p.step = 2; p.t = 0; } return; }
  p.pose = p.t < 5 ? 'proud' : 'sit';
  if (p.t > 16) p.leave();
}
export function quiet(p: Pet, dt: number): void {
  if (!p.quiet) return p.leave();
  if (p.step === 0) return p.settle(p.bedX, 1, dt);
  p.pose = 'lie';
}
