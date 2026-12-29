import { BAL } from '../../data/balance';
import { clamp, type Pet } from '../pet';
import { settleIn } from './nest';

/** Comer, beber, dormir, brincar: sozinho ou porque você pediu (`p.byUser`). */

export function sleep(p: Pet, dt: number): void {
  if (p.step !== 1) {
    if (p.step === 0 && p.needs.energy < 60 && p.t < 1.6) p.pose = 'yawn';
    else settleIn(p, dt);
    return;
  }
  // Já deitado, os olhos ainda demoram um pouco para fechar.
  p.pose = p.t < 1.2 && p.byUser ? 'lie' : 'sleep';
  if (!p.noGain) p.add('energy', (BAL.sleepPerHour * dt) / 3600);
  p.every(3.2, dt, () => p.emit('zzz', p.x + 18, 18));
  const rested = p.noGain ? p.t > 20 : p.needs.energy >= (p.byUser ? 99 : BAL.wakeAt);
  if (rested || p.must.length || p.patience.fury) p.leave();
}
export function drink(p: Pet, dt: number): void {
  // Para na margem, com a boca alcançando a água ao baixar a cabeça.
  if (p.step === 0) return p.settle(p.sip - p.stretch, 1, dt, BAL.speed.walk * 1.5);
  if (p.iced) {
    // Quebra o gelo da beira com a pata antes de beber.
    p.pose = 'dig';
    p.every(0.14, dt, () => p.emit('chip', p.sip + 2 + (p.rnd() - 0.5) * 10, 3, (p.rnd() - 0.5) * 50, 26 + p.rnd() * 18));
    if (p.t > 1.5) { p.iced = false; p.thawed = true; p.t = 0; }
    return;
  }
  // Bebe, ergue a cabeça para engolir, e bebe de novo.
  p.pose = p.t < 2.4 || (p.t > 3.7 && p.t < 6) ? 'drink' : 'gulp';
  if (p.t > 7.2) p.reward('water', BAL.careLove.water, 'sit');
}
export function hunt(p: Pet, dt: number): void {
  const m = p.mouse;
  if (p.step === 1) return chew(p, 0, dt);
  if (!m || m.fled) return p.finish();
  const d = m.x - p.x;
  if (p.t < 1.2) { p.pose = 'look'; p.facing = d > 0 ? 1 : -1; return; }
  p.pose = 'run';
  p.tz = m.z;
  p.go(m.x, p.t > 7 ? BAL.speed.pounce : BAL.speed.run, dt, 1.5, false);
  if (Math.abs(m.x - p.x) > 13) return;
  // Nos primeiros botes o ratinho escapa, dando meia-volta por baixo dele.
  if (p.count < 2 && p.t < 7) { p.count++; m.vx = -Math.sign(m.vx || 1) * BAL.speed.mouse * 2.4; return; }
  p.mouse = null;
  p.stamp('moments:hunt');
  p.step = 1;
  p.t = 0;
  p.burst('spark', 4);
}
/** Pasta: vai até o tufo de capim e come do chão, aos poucos. */
export function graze(p: Pet, dt: number): void {
  const i = p.tuft, x = p.tuftsX[i];
  if (x === undefined) return p.finish();
  if (p.step === 0) {
    // Chega pelo lado de onde está, e para com a boca sobre o tufo.
    const side = x >= p.x ? 1 : -1;
    p.tz = BAL.world.tufts[i];
    return p.settle(clamp(x - side * p.reach, 16, p.width - 16), side, dt);
  }
  p.pose = 'drink';
  p.tufts[i] = Math.max(0.1, p.tufts[i] - dt * 0.25);
  p.every(0.5, dt, () => p.emit('crumb', x, 4));
  if (p.t > 4) { p.stamp('moments:graze'); p.tufts[i] = 0.1; p.tuft = -1; p.reward('food', 0, 'sit'); }
}
export function meat(p: Pet, dt: number): void {
  const m = p.meat;
  if (p.step === 2) return chew(p, BAL.careLove.feed, dt);
  if (!m) return p.finish();
  const side = m.x >= p.x ? 1 : -1;
  // Para preparar, para um pouco antes: quanto maior ele for, mais longe o sopro alcança.
  const { meal } = p.variant, raw = !!meal && !!p.breath && !m.prep && !p.doused, far = p.reach + (raw ? p.gap : 0);
  if (p.step === 0) {
    p.pose = 'run';
    p.tz = m.z;
    if (!p.go(clamp(m.x - side * far, 16, p.width - 16), BAL.speed.run * 0.8, dt)) return;
    p.facing = side;
    p.pose = 'look';
    if (m.y <= 0 && m.vy === 0) { p.step = raw ? 1 : 2; p.t = 0; }
    return;
  }
  p.pose = p.t < 0.5 ? 'inhale' : 'spit';
  if (p.t > 0.5) p.blow('ground', { x: m.x, y: 5 });
  if (p.t > 1.8) {
    m.prep = meal ?? '';
    p.step = 0;
    p.t = 0;
    if (meal !== 'freeze') for (let i = 0; i < 3; i++) p.emit('smoke', m.x, 12 + i * 3, 0, 8);
  }
}
/** Mastiga por uns segundos e recebe o ganho. */
function chew(p: Pet, love: number, dt: number): void {
  p.pose = 'eat';
  // Sem fogo na chuva, come sem assar, e de cara feia.
  if (p.doused && !p.meat?.prep && p.t < 0.1) p.react = { kind: 'angry', t: 1.5 };
  const frozen = p.meat?.prep === 'freeze';
  p.every(frozen ? 0.2 : 0.35, dt, () => p.emit(frozen ? 'chip' : 'crumb', p.crumbs.x, p.crumbs.y));
  if (p.t > 2.8) { p.meat = null; p.reward('food', love, 'lick'); }
}
export function coins(p: Pet, dt: number): void {
  if (!p.drops.length) {
    if (p.step === 0) { p.step = 1; p.t = 0; p.prideT = 25; p.events.push('coin'); }
    return p.hold('hop', 1.3);
  }
  const c = p.drops.filter((d) => d.y <= 1).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
  if (!c) { p.pose = 'look'; return; }
  p.pose = 'run';
  p.tz = c.z;
  if (!p.go(c.x, BAL.speed.run * 0.7, dt)) return;
  p.drops.splice(p.drops.indexOf(c), 1);
  p.coins++;
  p.cheerUp(BAL.spirit.coin * p.temper.cares.treats);
  p.add('fun', BAL.coinFun);
  p.emit('spark', c.x, 8);
  p.emit('spark', c.x + 4, 12);
}
export function ball(p: Pet, dt: number): void {
  const b = p.ball;
  if (!b || p.step === 1) return p.hold('hop', 1.4, 'sit');
  // Com a bolinha na sua mão, ele espera o arremesso, pronto para correr.
  if (p.ballHeld) { p.pose = 'bow'; p.t = 0; if (Math.abs(b.x - p.x) > 6) p.facing = b.x > p.x ? 1 : -1; return; }
  p.pose = 'run';
  p.tz = b.z;
  const near = p.go(b.x, p.byUser ? BAL.speed.run : BAL.speed.run * 0.75, dt, 12);
  if (near) p.pose = 'look';
  if (!near || b.y > 14 || p.t < 0.6) return;
  p.t = 0;
  const dir = b.x < p.view.x0 + 45 ? 1 : b.x > Math.min(p.bank - 20, p.view.x1 - 45) ? -1 : p.facing;
  if (++p.count >= 5) {
    // Último toque: a bolinha rola e fica por ali.
    p.step = 1;
    b.vx = dir * 30;
    p.add('energy', -2);
    if (!p.noGain) p.add('fun', p.byUser ? BAL.care.fun : BAL.alone.fun);
    if (p.byUser) { if (!p.noGain) { p.addLove(BAL.careLove.play); p.please(); } p.burst('heart', 3); }
    return;
  }
  b.vx = dir * (34 + p.rnd() * 36);
  b.vy = 60 + p.rnd() * 45;
}
export const lick = (p: Pet): void => p.hold('lick', 1.8, 'sit');
export const refuse = (p: Pet): void => p.hold('refuse', 1.9);
