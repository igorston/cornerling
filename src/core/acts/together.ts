import { BAL } from '../../data/balance';
import { clamp, type Pet } from '../pet';

/** O que vocês fazem juntos: colo, chamado, leitura, petiscos e visitas. */

export function held(p: Pet, dt: number): void {
  p.pose = 'held';
  p.stamp('moments:held');
  const h = p.hand, k = Math.min(1, dt * 14), max = Math.max(6, p.headroom - p.build.tall + 2), dx = clamp(h.x, 16, p.width - 16) - p.x;
  if (Math.abs(dx) > 6) p.facing = dx > 0 ? 1 : -1;
  p.x += dx * k;
  p.y += (clamp(h.y, 0, max) - p.y) * k;
  // Colo demais cansa.
  if (p.t > 12) { p.t = 9; p.bother(BAL.stress.shake); }
}
export function come(p: Pet, dt: number): void {
  if (p.step === 0) return p.settle(p.target, p.facing, dt, BAL.speed.run * 0.7);
  p.hold('beg', 3, 'sit');
}

/** Lê um livro que flutua à frente dele. O tempo é o do relógio, e a vela mostra quanto falta. */
export function read(p: Pet, dt: number): void {
  if (!p.focus || p.duringFocus() !== 'read' || p.patience.fury || p.drops.length) return p.finish();
  if (p.step === 0) return p.settle(p.readX, 1, dt);
  p.pose = 'read';
  p.every(1.4, dt, () => p.emit('rune', p.x + p.reach + 9 + (p.rnd() - 0.5) * 8, p.build.mouth * 0.85, (p.rnd() - 0.5) * 4, 7));
}
/** Esquecido no foco: fecha o livro, olha para você, bate na capa e bufa. Depois volta a ler, e espera mais um pouco. */
export function nag(p: Pet): void {
  if (!p.focus) return p.finish();
  if (p.step === 0) { p.step = 1; p.nagWait = BAL.focusNag; p.events.push('focusLong'); }
  p.pose = p.t < 2.6 ? 'beg' : p.t < 4.4 ? 'tidy' : p.t < 5.6 ? 'angry' : 'bored';
  if (p.t > 4.5 && p.step === 1) { p.step = 2; p.puff(); }
  if (p.t > 8) p.finish();
}
export function cheer(p: Pet, dt: number): void {
  p.pose = p.t < 1.6 ? 'stretch' : p.t < 3.6 ? 'hop' : 'proud';
  if (p.t > 1.6 && p.t < 2.6) p.every(0.15, dt, () => p.emit('spark', p.x + (p.rnd() - 0.5) * 36, p.rnd() * p.top));
  if (p.step === 0) { p.step = 1; p.please(); }
  if (p.t > 5) p.finish();
}

export function treat(p: Pet, dt: number): void {
  if (p.step === 0) {
    p.pose = 'eat';
    p.every(0.35, dt, () => p.emit('crumb', p.crumbs.x, p.crumbs.y));
    if (p.t > 1.8) {
      p.step = 1;
      p.t = 0;
      p.addLove(4);
      p.please();
      p.cheerUp(BAL.spirit.lift * (p.temper.cares.treats - 1));
      if (p.treat === 'chili') p.flushT = 7;
      if (p.treat === 'mushroom') p.puffy = { to: p.rnd() < 0.5 ? 1.35 : 0.62, t: BAL.mushroomFor };
      if (p.treat === 'cheesebread') p.joyT = 8 * 3600;
    }
    return;
  }
  if (p.treat === 'chili') {
    p.pose = p.t < 1.8 ? 'pant' : 'angry';
    if (p.t > 2.6) { p.mega = true; p.finish('breathe'); }
  } else if (p.treat === 'icecream') {
    p.pose = p.t < 2.4 ? 'shiver' : 'lick';
    if (p.t > 4.4) p.finish();
  } else if (p.treat === 'mushroom') {
    p.pose = p.t < 2 ? 'shiver' : 'look';
    if (p.t > 4) p.finish();
  } else {
    p.pose = 'hop';
    p.every(0.5, dt, () => p.emit('heart', p.x + (p.rnd() - 0.5) * 24, p.top));
    if (p.t > 2.6) p.finish('lick');
  }
}

/** Recebe a visita: olha para ela, pula junto, senta perto. */
export function host(p: Pet, dt: number): void {
  const v = p.visitors[0];
  if (!v) return p.finish();
  const side = v.x > p.x ? 1 : -1, gap = p.reach + 26;
  if (p.step === 0) {
    p.pose = 'walk';
    if (Math.abs(v.x - p.x) < gap || p.go(v.x - side * gap, BAL.speed.walk * 1.4, dt)) { p.step = 1; p.t = 0; }
    return;
  }
  p.facing = side;
  const c = Math.floor(p.t / 2.5) % 4;
  p.pose = c === 0 ? 'hop' : c === 1 ? 'bow' : c === 2 ? 'sit' : 'look';
  if (c === 0) p.every(0.9, dt, () => p.emit('heart', (p.x + v.x) / 2 + (p.rnd() - 0.5) * 14, p.top));
  if (p.t > 20) p.finish('host');
}
