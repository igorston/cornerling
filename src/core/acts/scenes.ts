import { BAL } from '../../data/balance';
import { clamp, type Pet } from '../pet';

/** Cenas especiais, algumas por dia, e o sopro de raiva na barra. */

export function scorch(p: Pet): void {
  const { t } = p;
  p.pose = t < 0.5 ? 'angry' : t < 1.2 ? 'inhale' : t < 3 ? 'spit' : 'angry';
  if (t > 1.2 && t < 2.9) p.blow('bar');
  if (t > 1.8 && p.step === 0) {
    p.step = 1;
    p.queue = null;
    p.patience.scorch(p.rnd);
    p.events.push('scorch');
  }
  if (t > 3.8) { p.sulkT = BAL.sulk; p.finish('express'); }
}
/** O sopro vai para onde a mudança acontece: à frente, ao céu ou ao chão. */
export function breathe(p: Pet): void {
  if (p.variant.aim === 'sky') return skyward(p);
  const { t } = p, ground = p.variant.aim === 'ground';
  p.pose = t < 0.9 ? 'inhale' : t < 2.6 ? (ground ? 'spit' : 'breathe') : ground && t < 4 ? 'look' : 'proud';
  if (t > 0.9 && t < 2.5) p.blow(ground ? 'ground' : 'front', ground ? { x: p.x + p.facing * (p.reach + p.gap), y: 0 } : null);
  if (t > (ground ? 2 : 2.6) && p.step === 0) { p.step = 1; change(p, p.x + p.facing * (p.reach + p.gap)); }
  if (t > (ground ? 5.5 : 4)) p.finish();
}
/** Conclui o sopro: orgulho, cansaço e, se for o caso, o novo tempo, que parte de `x`. */
function change(p: Pet, x: number): void {
  const { weather } = p.variant;
  if (weather) { p.weather = { kind: weather, t: BAL.weatherFor * (p.mega ? 1.6 : 1), age: 0, x: clamp(x, 14, p.width - 14) }; p.events.push('weather'); }
  p.mega = false;
  p.prideT = 20;
  p.add('energy', -3);
}
/** Olha para cima, sopra uma coluna, e a nuvem nasce onde ela chega. Só então o tempo muda. */
function skyward(p: Pet): void {
  const { t } = p, stormy = p.variant.weather === 'rain';
  p.pose = t < 1.1 ? 'gaze' : t < 1.8 ? 'inhale' : t < 4 ? 'skyward' : t < 5.2 ? 'gaze' : 'proud';
  if (t > 1.8 && t < 3.9) p.blow('sky', p.cloud ? { x: p.cloud.x, y: p.headroom - 13 } : null);
  if (t > 2.4 && p.step === 0) {
    p.step = 1;
    p.cloud = { x: clamp(p.x + p.facing * (p.reach * 0.6 + 8), 34, p.width - 34), size: p.cloud?.size ?? 0.05, want: (0.55 + 0.23 * p.force) * (p.mega ? 1.35 : 1), kind: stormy ? 'rain' : 'snow' };
  }
  // O primeiro raio vem antes da chuva.
  if (t > 4 && p.step === 1) { p.step = 2; if (stormy) p.strike(p.cloud?.x ?? p.x); }
  if (t > (stormy ? 5 : 4.1) && p.step === 2) { p.step = 3; change(p, p.cloud?.x ?? p.x); }
  if (t > 7) p.finish();
}
export function campfire(p: Pet, dt: number): void {
  if (p.step === 0) {
    p.settle(p.fireX - p.reach - p.gap - Math.round(5 * p.hearth), 1, dt);
    if ((p.step as number) === 1) { p.ashes = false; p.fireWait = BAL.campfireAgain; }
    return;
  }
  p.pose = p.t < 0.8 ? 'inhale' : 'spit';
  if (p.t > 0.8) p.blow('ground', { x: p.fireX, y: 4 });
  if (p.t > 1.8) { p.fire = BAL.campfireFor; p.events.push('fire'); p.burst('spark', 3); p.finish('cozy'); }
}
/** Descansa perto do fogo. */
export function cozy(p: Pet, dt: number): void {
  if (p.fire <= 0) return p.finish();
  if (p.step === 0) return p.settle(p.fireX - Math.round(p.reach * 1.55 + 13 * p.hearth), 1, dt);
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
