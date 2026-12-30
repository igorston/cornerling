import { BAL } from '../../data/balance';
import type { Pet } from '../pet';
import { settleIn } from './nest';

/** Entrar em casa sem ser para dormir, e sair dela. */
const { lane, deep } = BAL.world;

/** Entra para ficar um pouco: passa a porta e, lá dentro, escolhe o que fazer. */
export function inside(p: Pet, dt: number): void {
  if (!p.den) return p.finish();
  if (p.where === 'home') { p.count = 1; return p.hold('look', 1.2, 'walk'); }
  settleIn(p, dt);
}
/** Vai até a porta, de costas para nós, passa por ela e sai andando para o quintal. Etapas: 0 vai, 1 passa, 2 sai. */
export function exit(p: Pet, dt: number): void {
  if (p.step === 0) {
    if (p.where === 'yard') return p.finish();
    p.pose = 'walk';
    p.tz = deep - 2;
    const there = p.go(BAL.room.door, BAL.speed.walk, dt);
    if (p.v > BAL.speed.walk * 1.5 + 1) p.pose = 'run';
    if (there) { p.step = 1; p.t = 0; }
    return;
  }
  if (p.step === 1) {
    p.pose = 'back';
    p.crossing = 'yard';
    if (p.t < BAL.room.cross) return;
    p.cross('yard');
    p.step = 2;
    p.t = 0;
    return;
  }
  // Para logo à frente da porta, já no quintal.
  if (p.t < 0.5) { p.pose = 'front'; return; }
  p.pose = 'walk';
  p.tz = lane.bed - 13;
  if (p.go(p.bedX, BAL.speed.walk, dt)) p.finish('look');
}
