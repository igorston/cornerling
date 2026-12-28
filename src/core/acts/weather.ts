import { BAL } from '../../data/balance';
import type { Touch } from '../../species/species';
import type { Pet } from '../pet';

/** Como ele vive o clima. O que cada um faz está na espécie (`feels`); aqui está só como executar. */

const near = (p: Pet, list: number[]): number => list.reduce((a, b) => (Math.abs(b - p.x) < Math.abs(a - p.x) ? b : a));
function place(p: Pet): number | null {
  switch (p.variant.feels[p.feeling!].at) {
    case 'pond': return p.shore - p.reach - 4;
    case 'puddle': return p.wet > 0.15 ? near(p, p.puddles) : null;
    case 'flower': return p.weather?.kind === 'bloom' ? p.weather.x - (p.weather.x > p.x ? 1 : -1) * (p.reach + 2) : null;
    case 'shade': { const t = p.yard.find((o) => o.id === 'tree'); if (t) p.tz = Math.max(0, t.z - 4); return t ? t.x - 8 : null; }
    default: return null;
  }
}
function touch(p: Pet, kind: Touch, dt: number): void {
  const r = () => p.rnd() - 0.5, f = p.facing;
  switch (kind) {
    case 'smoke': return p.every(0.35, dt, () => p.puff());
    case 'sweat': return p.every(0.45, dt, () => p.emit('drop', p.x + f * 8 + r() * 14, p.top, r() * 24, 10));
    case 'spark': return p.every(0.16, dt, () => p.emit('spark', p.x + r() * 34, p.rnd() * p.top, r() * 40, 20));
    case 'splash': return p.every(0.1, dt, () => p.emit('drop', p.x + r() * 24, 3 + p.rnd() * 12, r() * 80, 28 + p.rnd() * 22));
    case 'mud': return p.every(0.12, dt, () => p.emit('dirt', p.x + r() * 24, 3, r() * 70, 26 + p.rnd() * 22));
    case 'flake': return p.every(0.14, dt, () => p.emit('flake', p.x + r() * 30, 4 + p.rnd() * 18, r() * 60, 18 + p.rnd() * 16));
    case 'chip': return p.every(0.5, dt, () => p.emit('chip', p.x + f * (p.reach + 6) + r() * 6, 26, r() * 12, 0));
    case 'heart': return p.every(0.9, dt, () => p.emit('heart', p.x + r() * 24, p.top * 0.7));
    case 'snooze': return p.every(3, dt, () => p.emit('zzz', p.x + f * 18, 18));
    case 'breathe': return p.blow('front');
    case 'hover': { const left = p.variant.feels[p.feeling!].steps[p.step - 1][1] - p.t; p.fly(left < 1.1 ? 0 : 8, 16, dt); return; }
    case 'bolt': return;
  }
}
/** Etapa 0 é ir até o lugar; as outras são os gestos, na ordem. */
export function feel(p: Pet, dt: number): void {
  const list = p.feeling && p.variant.feels[p.feeling].steps;
  // O tempo mudou no meio: encerra com calma.
  if (!list || p.climate !== p.feeling) return p.y > 0 ? p.leave() : p.finish();
  if (p.step === 0) {
    const to = place(p);
    if (to === null) { p.step = 1; p.t = 0; } else { const { facing } = p; p.settle(to, facing, dt); }
    return;
  }
  const [pose, long, with_] = list[p.step - 1] ?? list[0];
  p.pose = pose;
  if (pose === 'run') { if (p.go(p.target, BAL.speed.run * 0.8, dt)) p.target = p.somewhere(); }
  if (with_) touch(p, with_, dt);
  const done = with_ === 'bolt' ? (p.bolt && p.bolt.t > 0.35) || p.t > long : p.t > long;
  if (!done) return;
  // Esperou um raio que não veio: sem susto nem festa.
  if (with_ === 'bolt' && !p.bolt) return p.finish();
  if (p.step >= list.length) return p.y > 0 ? p.leave() : p.finish();
  p.step++;
  p.t = 0;
}
/** O alívio acabou, e o clima de que ele não gosta voltou. Olha para cima, suspira e se conforma. */
export function sigh(p: Pet): void {
  p.pose = p.t < 1.6 ? 'gaze' : p.t < 2.6 ? 'tidy' : 'sit';
  if (p.t > 1.7 && p.step === 0) { p.step = 1; p.puff(); }
  if (p.t > 4.4) p.finish();
}
