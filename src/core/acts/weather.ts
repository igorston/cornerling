import type { Pet } from '../pet';

/** Como ele aproveita a neve, a chuva e as flores. */

/** Olha para cima e pega um floco, ou uma gota, com a língua. */
export function taste(p: Pet): void {
  p.pose = p.t < 1 ? 'gaze' : p.t < 4.2 ? 'taste' : 'lick';
  if (p.t > 5.6) p.finish(p.wet > 0.2 ? 'shake' : 'rest');
}
/** Se esfrega de barriga para cima na neve, e depois se sacode. */
export function wallow(p: Pet, dt: number): void {
  if (p.pack < 0.15) return p.finish();
  p.pose = p.t < 0.8 ? 'bow' : 'wallow';
  if (p.t > 0.8) p.every(0.3, dt, () => p.emit('flake', p.x + (p.rnd() - 0.5) * 30, 5, (p.rnd() - 0.5) * 40, 20 + p.rnd() * 18));
  if (p.t > 4.4) p.finish('shake');
}
export function shake(p: Pet, dt: number): void {
  p.pose = 'shake';
  const kind = p.pack > 0.1 ? 'flake' : 'drop';
  if (p.t < 1.1) p.every(0.07, dt, () => p.emit(kind, p.x + (p.rnd() - 0.5) * 26, 14 + p.rnd() * 20, (p.rnd() - 0.5) * 90, 24 + p.rnd() * 20));
  if (p.t > 1.5) p.finish('sit');
}
/** Espera um raio ao longe e comemora, de asas abertas. */
export function awe(p: Pet): void {
  if (p.step === 0) {
    p.pose = 'gaze';
    if (p.bolt && p.bolt.t > 0.4) { p.step = 1; p.t = 0; p.prideT = 30; }
    else if (p.t > 14) p.finish();
    return;
  }
  p.pose = p.t < 1.6 ? 'hop' : 'proud';
  if (p.t > 4) p.finish();
}
/** Vai até a poça mais próxima e pula nela. */
export function splash(p: Pet, dt: number): void {
  if (p.wet < 0.2) return p.finish();
  if (p.step === 0) return p.settle(p.puddles.reduce((a, b) => (Math.abs(b - p.x) < Math.abs(a - p.x) ? b : a)), p.facing, dt);
  p.pose = 'hop';
  p.every(0.12, dt, () => p.emit('drop', p.x + (p.rnd() - 0.5) * 20, 2, (p.rnd() - 0.5) * 70, 34 + p.rnd() * 22));
  if (p.t > 2.6) p.finish('shake');
}
/** Cheira uma flor e espirra. */
export function sniff(p: Pet, dt: number): void {
  if (p.weather?.kind !== 'bloom') return p.finish();
  const side = p.weather.x > p.x ? 1 : -1;
  if (p.step === 0) return p.settle(p.weather.x - side * (p.reach + 2), side, dt);
  p.pose = 'tidy';
  if (p.t > 2.8) p.finish('sneeze');
}
