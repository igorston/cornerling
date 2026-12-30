import { BAL } from '../../data/balance';
import { clamp, type Pet } from '../pet';
import { chew } from './care';

/** O que só algumas espécies fazem (`habits` e `diet`, no contrato): desenterrar a comida, buscar a bolinha e se sacudir. */

/** Com fome, fareja o chão, cava e come o que desenterrou. Etapas: 0 vai farejando, 1 acha o lugar, 3 cava, 2 come. */
export function unearth(p: Pet, dt: number): void {
  if (p.step === 2) return chew(p, 0, dt);
  if (p.step === 0) {
    // De focinho no chão, parando para cheirar no caminho.
    if (p.t % 2.6 > 1.9) { p.v = 0; p.pose = 'tidy'; return; }
    return p.settle(p.target, p.facing, dt);
  }
  const x = clamp(p.x + p.facing * (p.reach - 5), 10, p.bank);
  if (p.step === 1) { p.pose = 'tidy'; if (p.t > 1.5) { p.step = 3; p.t = 0; } return; }
  p.pose = 'dig';
  p.every(0.13, dt, () => p.emit('dirt', x - p.facing * 4, 3, -p.facing * (20 + p.rnd() * 34), 24 + p.rnd() * 26));
  if (p.t < 2.6) return;
  p.meat = { x, y: 1, z: p.z, vx: 0, vy: 34, prep: 'bone' };
  p.burst('spark', 3);
  p.stamp('moments:bone');
  p.step = 2;
  p.t = 0;
}
/** Chegou embalado e ainda desliza? Quem para de andar já freia sozinho (`Pet.update`); aqui só se espera, sem virar nem pegar nada. */
const coasting = (p: Pet): boolean => p.v > 6;
/** Quem busca: corre até a bolinha, traz de volta na boca, solta e espera a próxima. Etapas: 0 corre, 4 abocanha, 2 traz, 3 espera, 1 é o fim. */
export function fetch(p: Pet, dt: number): void {
  const b = p.ball!;
  if (p.step === 2) {
    // Traz para perto de quem joga: o meio da vista, na frente.
    const to = clamp((p.view.x0 + p.view.x1) / 2, 30, p.bank - 30);
    p.pose = 'run';
    p.tz = 3;
    const there = p.go(to, BAL.speed.run * 0.7, dt, 6);
    // Nas regras, a bolinha só o acompanha; quem a desenha na boca é a cena.
    b.x += clamp(p.x + p.facing * p.reach - b.x, -130 * dt, 130 * dt);
    b.y += clamp(p.build.mouth * p.life.size - 5 - b.y, -70 * dt, 70 * dt);
    b.z = p.z;
    if (!there || coasting(p)) return;
    // Depois de uma meia-volta, só solta quando a bolinha já está à frente dele.
    if (Math.abs(p.x + p.facing * p.reach - b.x) > 2) { p.pose = 'look'; return; }
    p.step = 3;
    p.t = 0;
    b.vx = p.facing * 14;
    b.vy = 0;
    if (p.byUser) p.burst('heart', 1);
    return;
  }
  if (p.step === 3) {
    p.pose = 'bow';
    if (p.ballHeld) { p.t = 0; if (Math.abs(b.x - p.x) > 6) p.facing = b.x > p.x ? 1 : -1; return; }
    if (p.t < 1.5) return;
    if (++p.count >= 3) { p.step = 1; p.t = 0; return p.played(); }
    // Ninguém jogou: ele mesmo empurra a bolinha e corre atrás.
    const dir = b.x < p.view.x0 + 60 ? 1 : b.x > Math.min(p.bank - 40, p.view.x1 - 60) ? -1 : p.facing;
    b.vx = dir * (60 + p.rnd() * 40);
    b.vy = 55 + p.rnd() * 30;
    p.step = 0;
    p.t = 0;
    return;
  }
  // Baixa a cabeça para pegar a bolinha do chão.
  if (p.step === 4) { p.pose = 'tidy'; if (p.t > 0.45) { p.step = 2; p.t = 0; } return; }
  p.pose = 'run';
  p.tz = b.z;
  const near = p.go(b.x - Math.sign(b.x - p.x || p.facing) * (p.reach - 6), p.byUser ? BAL.speed.run : BAL.speed.run * 0.75, dt, 5);
  if (near && coasting(p)) return;
  if (near) p.pose = 'look';
  if (!near || b.y > 10 || p.t < 0.5) return;
  if (Math.abs(b.x - p.x) > 4) p.facing = b.x > p.x ? 1 : -1;
  b.vx = b.vy = b.vz = 0;
  p.step = 4;
  p.t = 0;
}
/** A chuva passou: se sacode da cabeça ao rabo, e a água voa. */
export function dry(p: Pet, dt: number): void {
  p.soaked = 0;
  if (p.t < 1.9) p.every(0.05, dt, () => p.emit('drop', p.x + (p.rnd() - 0.5) * p.reach * 1.4, p.build.tall * (0.35 + p.rnd() * 0.4), (p.rnd() - 0.5) * 110, 20 + p.rnd() * 40));
  p.hold('shake', 2);
}
