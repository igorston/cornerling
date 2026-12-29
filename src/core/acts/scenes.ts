import { BAL } from '../../data/balance';
import { clamp, type Pet } from '../pet';
import { isWet } from '../sky';

/** Cenas especiais, algumas por dia, e o sopro de raiva na barra. */

export function scorch(p: Pet, dt: number): void {
  const { t } = p;
  if (p.breath) {
    p.pose = t < 0.5 ? 'angry' : t < 1.2 ? 'inhale' : t < 3 ? 'spit' : 'angry';
    if (t > 1.2 && t < 2.9) p.blow('bar');
  } else {
    // Quem não sopra cava com força e joga terra na barra.
    p.pose = t < 1.2 ? 'angry' : t < 3 ? 'dig' : 'angry';
    if (t > 1.2 && t < 2.9) p.every(0.08, dt, () => p.emit('dirt', p.x - p.facing * 6, 3, -p.facing * (10 + p.rnd() * 30), -(20 + p.rnd() * 30)));
  }
  if (t > 1.8 && p.step === 0) {
    p.step = 1;
    p.queue = null;
    p.patience.scorch(p.rnd);
    p.events.push('scorch');
  }
  if (t > 3.8) { p.sulkT = BAL.sulk; p.finish('express'); }
}
/** O sopro, igual para todos: para a frente, com a cara de cada elemento, e uma marca passageira no chão. */
export function breathe(p: Pet): void {
  const { t } = p;
  p.pose = t < 0.9 ? 'inhale' : t < 2.6 ? 'breathe' : p.doused ? 'angry' : 'proud';
  if (t > 0.9 && t < 2.5) p.blow('front');
  if (t > 2.4 && p.step === 0) {
    p.step = 1;
    if (!p.doused && p.breath) { p.mark = { x: clamp(p.x + p.facing * (p.reach + 14 + 12 * p.force), 10, p.bank), z: p.z, kind: p.breath, t: BAL.markFor }; p.prideT = 20; }
    p.mega = false;
    p.add('energy', -2);
  }
  if (t > 4) p.finish();
}

/** O ritual das asas: se recolhe, brilha, abre tudo de uma vez, e o tempo muda a partir do alto. Igual para todos. */
export function ritual(p: Pet): void {
  const { t } = p, { power } = p.variant;
  if (!power) return p.finish();
  p.pose = t < 1.7 ? 'gather' : t < 3.8 ? 'summon' : t < 5.4 ? 'gaze' : 'proud';
  if (p.step === 0 && t > 1.9) {
    p.step = 1;
    p.target = clamp(p.x + p.facing * 14, p.view.x0 + 34, p.view.x1 - 34);
    // Neve e tempestade vêm de uma nuvem; os outros se abrem direto do ponto em que a luz surge.
    if (power === 'snow' || power === 'rain') p.cloud = { x: p.target, size: p.cloud?.size ?? 0.05, want: 0.55 + 0.23 * p.force, kind: power };
  }
  // Na tempestade, o primeiro raio vem antes da chuva.
  if (p.step === 1 && t > 3.2) { p.step = 2; if (power === 'rain') p.strike(p.target); }
  if (p.step === 2 && t > 3.9) {
    p.step = 3;
    if (power === 'sun' && isWet(p.sky)) p.rainbowT = BAL.weatherFor;
    p.weather = { kind: power, t: BAL.weatherFor, age: 0, x: p.target };
    p.powerWait = BAL.powerAgain + p.rnd() * BAL.powerSpread;
    // O alívio de verdade: o incômodo acumulado diminui bastante.
    p.irked = Math.max(0, p.irked - BAL.spirit.relief);
    p.sceneWait = Math.max(p.sceneWait, BAL.powerAgain + BAL.powerSpread);
    p.prideT = 20;
    p.add('energy', -4);
    p.events.push('weather');
    p.stamp('moments:ritual');
  }
  if (t > 7) p.finish();
}

/** Prepara o canto da noite: fogueira, cristal ou cogumelos, conforme o elemento. */
export function campfire(p: Pet, dt: number): void {
  if (p.step === 0) {
    p.settle(p.fireX - p.reach - p.gap - Math.round(5 * p.hearth), 1, dt);
    if ((p.step as number) === 1) { p.ashes = false; p.fireWait = BAL.campfireAgain; }
    return;
  }
  const { night } = p.variant;
  // Começou a chover: sem fogo, desiste.
  if (p.doused || !night) return p.finish();
  p.pose = p.t < 0.8 ? 'inhale' : 'spit';
  if (p.t > 0.8) p.blow('ground', { x: p.fireX, y: 4 });
  if (p.t > 1.8) {
    p.lit = night;
    p.fire = BAL.campfireFor;
    p.events.push(p.lit);
    p.stamp('moments:light');
    p.burst('spark', 3);
    p.finish('cozy');
  }
}
/** Descansa perto da luz. */
export function cozy(p: Pet, dt: number): void {
  if (p.fire <= 0) return p.finish();
  if (p.step === 0) return p.settle(p.fireX - Math.round(p.reach * 1.55 + 13 * p.hearth), 1, dt);
  p.hold('lie', 30);
}
/** Segue uma borboleta com os olhos e tenta alcançá-la, sem nunca conseguir. */
export function butterfly(p: Pet, dt: number): void {
  const b = p.bug;
  if (!b) return p.finish();
  const { x0, x1 } = p.view, from = b.t < 0.1 ? (b.x < x0 ? -1 : 1) : 0;
  if (from) p.target = from;
  // Entra por um lado, dá voltas perto dele e sai pelo outro.
  const home = b.t < 11 ? p.x + Math.sin(b.t * 0.9) * 26 : p.target > 0 ? x0 - 30 : x1 + 30;
  b.x += clamp(home - b.x, -24, 24) * dt * (b.t < 11 ? 1.2 : 1.6);
  b.y = 40 + Math.sin(b.t * 2.3) * 9 + p.build.tall * 0.2;
  p.facing = b.x > p.x ? 1 : -1;
  p.pose = b.t > 6 && b.t < 7.4 ? 'hop' : b.t > 9 && b.t < 10.6 ? 'bow' : 'look';
  if ((b.t > 11 && (b.x < x0 - 8 || b.x > x1 + 8)) || b.t > 24) { p.bug = null; p.finish('sit'); }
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
