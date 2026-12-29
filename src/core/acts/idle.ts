import { BAL } from '../../data/balance';
import { hintOf, MOOD_POSE } from '../mood';
import { clamp, type Pet } from '../pet';
import { settleIn } from './nest';

/** O que ele faz à toa, quando não precisa de nada. */

export { rest } from './still';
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
  if (p.t > long) p.finish(p.pose === 'bow' ? (p.flies ? 'glide' : 'walk') : 'rest');
}
export function smoke(p: Pet, dt: number): void {
  p.pose = p.t < 0.6 ? 'inhale' : p.t < 2.4 ? 'smoke' : 'idle';
  if (p.t > 0.6 && p.t < 2.2) p.every(0.18, dt, () => p.puff());
  if (p.t > 3) p.finish();
}
export function glide(p: Pet, dt: number): void {
  if (!p.flies) return p.finish('walk');
  p.pose = 'glide';
  const top = clamp(p.headroom - p.build.tall - 11, 3, 14);
  if (p.step === 0 && p.go(p.target, BAL.speed.glide, dt)) p.step = 1;
  p.fly(p.step ? 0 : top, 16, dt);
  if (p.y > 2) p.stamp('moments:fly');
  if (p.step && p.y <= 0) p.finish();
}
export function land(p: Pet, dt: number): void {
  // Quem não voa só cai, de patas abertas.
  p.pose = p.flies ? 'glide' : 'held';
  if (p.flies) p.fly(0, 28, dt); else p.sink(dt);
  if (p.y <= 0) p.finish();
}
export const stretch = (p: Pet): void => p.hold('stretch', 1.8);

export const scratch = (p: Pet): void => p.hold('scratch', 2.6);
/** Um espirro com um pouco do sopro. */
export function sneeze(p: Pet): void {
  p.pose = p.t < 1.1 ? 'inhale' : 'sneeze';
  if (p.t > 1.1 && p.t < 1.25) p.blow('front');
  if (p.t > 2.4) p.finish('look');
}
export function dig(p: Pet, dt: number): void {
  p.pose = 'dig';
  p.every(0.16, dt, () => p.emit('dirt', p.x + p.facing * 12, 3, -p.facing * (14 + p.rnd() * 20), 34 + p.rnd() * 20));
  if (p.t > 3.6) p.finish('look');
}
export function tidy(p: Pet, dt: number): void {
  if (p.step === 0) return p.settle(p.bedX + BAL.bed[p.life.stage][0] / 2 + 1, -1, dt);
  p.hold('tidy', 3.4, 'sit');
}
/** Se olha na água da lagoa. */
export function mirror(p: Pet, dt: number): void {
  // A margem se inclina com a distância: a cabeça fica sobre a água.
  if (p.step === 0) return p.settle(p.shore + BAL.world.lane.mirror * 0.3 - p.reach + 4, 1, dt);
  p.pose = p.t < 2.2 ? 'tidy' : 'proud';
  if (p.t > 4.6) p.finish();
}
/**
 * Banho na lagoa, para quem nada: chega à margem, entra devagar, fica de molho e sai se sacudindo.
 * É um gosto dela, como sentar ou passear: não enche a diversão, que vem de você.
 * Sai antes se houver pedido ou acontecimento esperando.
 */
export function bathe(p: Pet, dt: number): void {
  // De molho no meio da lagoa, virada para a cena; a cabeça fica dentro da tela.
  const deep = p.pondX, out = p.shore - p.reach * 0.6;
  // A lagoa congelou: sem entrar, ou saindo dela com calma.
  if (p.iced && p.step === 0) return p.finish();
  if (p.iced && p.step < 3) { p.step = 3; p.t = 0; }
  if (p.step === 0) return p.settle(out, 1, dt);
  if (p.step === 1) {
    p.pose = 'walk';
    if (p.go(deep, BAL.speed.slowWalk, dt)) { p.step = 2; p.t = 0; p.wait = 12 + p.rnd() * 14; p.facing = -1; p.stamp('moments:bath'); }
    return;
  }
  if (p.step === 2) {
    p.pose = 'lie';
    p.every(1.6, dt, () => p.emit('drop', p.x + (p.rnd() - 0.5) * 16, 2, (p.rnd() - 0.5) * 20, 14));
    if (p.t > p.wait || p.queue || p.must.length || p.patience.fury) { p.step = 3; p.t = 0; }
    return;
  }
  if (p.step === 3) {
    p.pose = 'walk';
    if (p.go(out, BAL.speed.slowWalk, dt)) { p.step = 4; p.t = 0; p.facing = -1; }
    return;
  }
  p.pose = 'shake';
  p.every(0.1, dt, () => p.emit('drop', p.x + (p.rnd() - 0.5) * 24, 3 + p.rnd() * 12, (p.rnd() - 0.5) * 80, 28 + p.rnd() * 22));
  if (p.t > 1.4) p.finish('sit');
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
  if (!p.aim) return p.finish();
  if (p.step === 0) return p.settle(p.aim.x - 8, 1, dt);
  p.stamp('toys:tree');
  p.hold('sit', 18);
}
/** Entra na moradia e espera o clima que ele detesta passar, olhando para fora de vez em quando. */
export function shelter(p: Pet, dt: number): void {
  if (!p.den) return p.finish();
  if (p.step !== 1) {
    if (!p.count) { p.count = 1; const [a, b] = BAL.den.stay; p.wait = a + p.rnd() * (b - a); }
    settleIn(p, dt);
    return;
  }
  const c = p.climate;
  // Se sacode, deita, e de vez em quando se vira para a porta, para ver se passou.
  p.pose = p.t < 2 ? 'shake' : p.t % 18 < 13 ? 'lie' : 'front';
  if (p.t > p.wait || (p.t > 6 && !(c && p.variant.feels[c].like < 0))) p.finish('stretch');
}
/** À noite, olha as estrelas pelo telescópio; de dia, segue um pássaro ao longe e depois as montanhas. */
export function stargaze(p: Pet, dt: number): void {
  if (!p.scopes || !p.aim) return p.finish();
  if (p.step === 0) return p.settle(Math.max(16, p.aim.x - p.reach - 9), 1, dt);
  p.stamp('toys:telescope');
  p.pose = p.night ? (p.t < 9 ? 'look' : p.t < 17 ? 'gaze' : 'sit') : p.t < 15 ? 'idle' : p.t < 19 ? 'back' : 'sit';
  if (p.t > 22) p.finish();
}
/** Sobe na pedra e olha ao longe. */
export function perch(p: Pet, dt: number): void {
  if (!p.aim) return p.finish();
  if (p.step === 0) return p.settle(p.aim.x, -1, dt);
  if (p.step === 1) { p.pose = p.flies ? 'glide' : 'hop'; if (p.fly(9, 24, dt)) { p.stamp('toys:rock'); p.step = 2; p.t = 0; } return; }
  p.pose = p.t < 5 ? 'proud' : 'sit';
  if (p.t > 16) p.leave();
}
