import { BAL } from '../../data/balance';
import type { Pet } from '../pet';

/** Cenas especiais, algumas por dia, e o sopro de raiva na barra. */

export function scorch(p: Pet, dt: number): void {
  const { t } = p;
  p.pose = t < 0.5 ? 'angry' : t < 1.2 ? 'inhale' : t < 3 ? 'spit' : 'angry';
  if (t > 1.2 && t < 2.9) p.blow(dt, 2);
  if (t > 1.8 && p.step === 0) {
    p.step = 1;
    p.queue = null;
    p.patience.scorch(p.rnd);
    p.events.push('scorch');
  }
  if (t > 3.8) { p.sulkT = BAL.sulk; p.finish('express'); }
}
export function breathe(p: Pet, dt: number): void {
  const { t } = p;
  p.pose = t < 0.9 ? 'inhale' : t < 2.6 ? 'breathe' : 'proud';
  if (t > 0.9 && t < 2.5) p.blow(dt, 0);
  if (t > 2.6 && p.step === 0) {
    p.step = 1;
    p.mega = false;
    p.prideT = 20;
    p.add('energy', -3);
    if (p.variant.weather) { p.weather = { kind: p.variant.weather, t: BAL.weatherFor }; p.events.push('weather'); }
  }
  if (t > 4) p.finish();
}
export function campfire(p: Pet, dt: number): void {
  if (p.step === 0) {
    p.settle(p.fireX - p.reach - 14, 1, dt);
    if ((p.step as number) === 1) { p.ashes = false; p.fireWait = BAL.campfireAgain; }
    return;
  }
  p.pose = p.t < 0.8 ? 'inhale' : 'spit';
  if (p.t > 0.8) p.blow(dt, 1);
  if (p.t > 1.8) { p.fire = BAL.campfireFor; p.events.push('fire'); p.finish('cozy'); }
}
/** Descansa perto do fogo. */
export function cozy(p: Pet, dt: number): void {
  if (p.fire <= 0) return p.finish();
  if (p.step === 0) return p.settle(p.fireX - p.reach - 16, 1, dt);
  p.hold('lie', 30);
}
/** Segue uma borboleta com os olhos e tenta alcançá-la, sem nunca conseguir. */
export function butterfly(p: Pet, dt: number): void {
  const b = p.bug;
  if (!b) return p.finish();
  const from = b.t < 0.1 ? (b.x < 0 ? -1 : 1) : 0;
  if (from) p.target = from;
  // Entra por um lado, dá voltas perto dele e sai pelo outro.
  const home = b.t < 11 ? p.x + Math.sin(b.t * 0.9) * 26 : p.target > 0 ? -30 : p.width + 30;
  b.x += Math.max(-24, Math.min(24, home - b.x)) * dt * (b.t < 11 ? 1.2 : 1.6);
  b.y = 40 + Math.sin(b.t * 2.3) * 9 + p.build.tall * 0.2;
  p.facing = b.x > p.x ? 1 : -1;
  p.pose = b.t > 6 && b.t < 7.4 ? 'hop' : b.t > 9 && b.t < 10.6 ? 'bow' : 'look';
  if (b.x < -8 && b.t > 11 || b.x > p.width + 8 && b.t > 11 || b.t > 24) { p.bug = null; p.finish('sit'); }
}
export function rainbow(p: Pet): void {
  if (p.step === 0) { p.step = 1; p.rainbowT = BAL.rainbowFor; p.events.push('rainbow'); }
  p.pose = p.t < 4 ? 'look' : p.t < 5.6 ? 'hop' : 'sit';
  if (p.t > 16) p.finish();
}
/** Olha para você, se espreguiça e vai beber água: um convite sem palavras. */
export function pause(p: Pet): void {
  p.pose = p.t < 2 ? 'beg' : 'stretch';
  if (p.t > 4.5) { p.sincePause = 0; p.events.push('pause'); p.finish('drink'); }
}
