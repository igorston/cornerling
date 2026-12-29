import { BAL, DAY } from '../../data/balance';
import { ageDays, stageAt, type Egg } from '../life';
import { clamp, type Pet } from '../pet';
import { Patience } from '../requests';

/** Crescer, botar o ovo, cuidar dele e partir. */

export function greet(p: Pet, dt: number): void {
  if (p.step === 0) { p.pose = 'run'; if (p.go(clamp(p.middle, 40, p.dry), BAL.speed.run * 0.8, dt)) { p.step = 1; p.t = 0; } return; }
  p.every(0.7, dt, () => p.emit('heart', p.x + (p.rnd() - 0.5) * 24, p.top));
  p.hold('hop', p.count, 'sit');
}
export function grow(p: Pet, dt: number): void {
  p.pose = p.t < 1.5 ? 'inhale' : 'proud';
  if (p.t < 2.5) p.every(0.12, dt, () => p.emit('spark', p.x + (p.rnd() - 0.5) * 40, p.rnd() * p.top));
  if (p.t > 1.5 && p.step === 0) {
    p.step = 1;
    p.life.stage = stageAt(ageDays(p.life, p.now));
    p.prideT = 120;
    p.events.push('grew');
    p.stamp(`moments:${p.life.stage}`);
  }
  if (p.t > 4) p.finish();
}
export function lay(p: Pet, dt: number): void {
  if (p.step === 0) return p.settle(p.eggX, p.facing, dt);
  if (p.forever) return p.finish();
  p.pose = 'sit';
  if (p.t > 3) { if (!p.egg) p.layEgg(p.now); p.finish('brood'); }
}
export function brood(p: Pet, dt: number): void {
  if (!p.egg) return p.finish();
  // Quem gesta deita no ninho; quem cuida, ao lado dele. Com a parceira no ninho, deita atrás dela.
  const beside = p.egg.mate?.here ? Math.round(p.reach * 1.4) + 6 : p.reach + 4;
  if (p.step === 0) return p.expecting ? p.settle(p.egg.x, 1, dt) : p.settle(p.egg.x + beside, -1, dt);
  p.hold('lie', 25);
}
/** Vai até a pretendente, os dois se cumprimentam, e formam um casal. */
export function court(p: Pet, dt: number): void {
  const v = p.suitor;
  if (!v || !p.courting) return p.finish();
  const side = v.x > p.x ? 1 : -1, gap = p.reach + 12;
  if (p.step === 0) {
    p.pose = 'walk';
    if (Math.abs(v.x - p.x) <= gap + 1.5 || p.go(v.x - side * gap, BAL.speed.walk * 1.4, dt)) { p.step = 1; p.t = 0; }
    return;
  }
  p.facing = side;
  p.pose = p.t < 2 ? 'hop' : 'bow';
  p.every(0.6, dt, () => p.emit('heart', (p.x + v.x) / 2 + (p.rnd() - 0.5) * 10, p.top));
  if (p.t > 4.5) { p.pair(v); p.finish('brood'); }
}
/** O primeiro pet ainda no ovo: nada acontece até o clique. */
export function unborn(p: Pet): void { p.pose = 'sleep'; }
/** O primeiro pet nasce, com o jeito sorteado no ovo. */
export function hatch(p: Pet, dt: number): void {
  const e = p.egg;
  if (p.step === 0) {
    if (e) p.every(0.12, dt, () => p.emit('spark', e.x + (p.rnd() - 0.5) * 18, 6 + p.rnd() * 12));
    if (p.t < 1.4) return;
    p.step = 1;
    p.t = 0;
    if (e) {
      p.life = { name: '', element: e.element, temper: e.temper, size: e.size, sex: e.sex, rare: e.rare, gen: 1, bornAt: p.now, stage: 'baby' };
      p.x = e.x;
    }
    p.y = 0;
    p.egg = null;
    p.unborn = false;
    p.meet(p.life);
    p.stamp('moments:born');
    p.needs = { ...BAL.start };
    p.events.push('hatched');
    for (let i = 0; i < 8; i++) p.emit('spark', p.x + (i - 4) * 3, 10 + (i % 3) * 5);
  }
  p.pose = p.t < 2.2 ? 'hop' : 'look';
  p.every(0.5, dt, () => p.emit('heart', p.x + (p.rnd() - 0.5) * 20, p.top));
  if (p.t > 3.6) p.finish('greet');
}
/** Etapas: 0 abre o ovo, 1 se despede, 2 voa para o horizonte. */
export function farewell(p: Pet, dt: number): void {
  const e = p.egg;
  if (!e) return p.finish();
  if (p.step === 0) {
    // A parceira que foi embora volta para o nascimento.
    const m = e.mate;
    if (m && !m.here) { m.here = true; m.x = -30; }
    const there = p.go(e.x + p.reach + 14, BAL.speed.walk, dt), waiting = !!m && Math.abs(m.x - (e.x - 18)) > 2;
    p.pose = there ? 'look' : 'walk';
    if (there) p.facing = -1;
    if (!there || waiting) p.t = 0;
    if (p.t > 2) {
      p.step = 1;
      p.t = 0;
      p.events.push('hatched');
      for (let i = 0; i < 8; i++) p.emit('spark', e.x + (i - 4) * 3, 10 + (i % 3) * 5);
    }
  } else if (p.step === 1) {
    p.pose = p.t < 3 ? 'hop' : 'beg';
    p.every(0.5, dt, () => p.emit('heart', e.x + 10 + p.rnd() * 16, 30));
    if (p.t > 5.5) { p.step = 2; p.t = 0; }
  } else {
    p.pose = p.flies ? 'glide' : 'walk';
    p.facing = 1;
    if (p.t > 7) nextGeneration(p, e);
  }
}
/** O adulto parte vestido como estava. Tudo o que foi comprado, e as moedas, ficam para o filhote. */
function nextGeneration(p: Pet, e: Egg): void {
  const l = p.life;
  p.album.unshift({ name: l.name, element: l.element, temper: l.temper, sex: l.sex, rare: l.rare, gen: l.gen, bornAt: l.bornAt, leftAt: p.now, ...(Object.keys(p.worn).length ? { worn: { ...p.worn } } : {}), ...(e.mate ? { mate: { name: e.mate.name, element: e.mate.element, rare: e.mate.rare } } : {}) });
  p.life = { name: '', element: e.element, temper: e.temper, size: e.size, sex: e.sex, rare: e.rare, gen: l.gen + 1, bornAt: p.now, stage: 'baby' };
  if (!p.cardAt) p.cardAt = p.now + BAL.postcardDays * DAY;
  p.x = e.x;
  p.y = 0;
  p.facing = 1;
  p.egg = null;
  p.wasReady = false;
  p.needs = { ...BAL.start };
  p.love = BAL.startLove;
  p.patience = new Patience();
  p.queue = null;
  p.must = [];
  p.sulkT = 0;
  p.joyT = BAL.joy;
  p.puffy = null;
  p.fire = 0;
  p.ashes = false;
  p.powerWait = BAL.powerAgain / 4;
  p.worn = {};
  p.events.push('left');
  p.meet(p.life);
  p.stamp('moments:born');
  p.stamp('moments:goodbye');
  p.begin('look');
}
