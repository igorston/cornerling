import { BAL } from '../../data/balance';
import type { Act } from '.';
import type { Pet, Pose } from '../pet';

/** O que ele faz com cada coisa da casa. Um item novo da lojinha entra aqui: nada que se compra é só enfeite. */
type Effect = 'push' | 'spin' | 'eyes' | 'drift' | 'drops' | 'splash' | 'petals' | 'heart' | 'snooze';
interface Toy {
  /** Quão perto do item ele para, ao lado; ou, com `on`, a que distância do meio, em cima dele. */
  gap?: number;
  on?: number;
  when?: (p: Pet) => boolean;
  /** Gestos em sequência: postura, segundos e o que acontece no meio. */
  steps: [Pose, number, Effect?][];
}
/** De que lado do item ele fica, com o focinho perto sem cobrir. Pela esquerda; se não houver espaço, pela direita. */
function beside(p: Pet, x: number, gap: number): [to: number, facing: 1 | -1] {
  const left = x - p.reach - gap;
  return left >= 18 || x + p.reach + gap > p.dry ? [Math.max(16, left), 1] : [x + p.reach + gap, -1];
}
const TOYS: Record<string, Toy> = {
  swing: { gap: 11, steps: [['look', 1.2], ['bow', 1.1, 'push'], ['look', 5], ['bow', 1.1, 'push'], ['look', 4], ['hop', 1.2, 'heart'], ['sit', 3]] },
  windmill: { gap: 8, steps: [['look', 1.4], ['fan', 2.6, 'spin'], ['gaze', 5], ['proud', 2]] },
  castle: { gap: 13, steps: [['look', 1.2], ['bow', 2, 'eyes'], ['look', 3, 'eyes'], ['hop', 1.2, 'heart'], ['proud', 3]] },
  toadstool: { gap: 17, steps: [['look', 1.2], ['bow', 2, 'eyes'], ['look', 3, 'eyes'], ['hop', 1.2, 'heart'], ['sit', 3]] },
  fountain: { gap: 12, when: (p) => !p.iced, steps: [['look', 1], ['taste', 5, 'drops'], ['shake', 1.2, 'splash'], ['proud', 2.4]] },
  boat: { gap: 0, when: (p) => !p.iced, steps: [['look', 1.4], ['bow', 1.2, 'drift'], ['look', 6], ['hop', 1.2], ['sit', 2]] },
  rug: { on: 0, steps: [['sit', 1.6], ['wallow', 3.4], ['shake', 0.9], ['lie', 14, 'snooze']] },
  fence: { on: -12, steps: [['look', 1], ['bow', 2], ['sneeze', 0.9, 'petals'], ['look', 2.4]] },
  lights: { on: 8, when: (p) => p.night, steps: [['gaze', 6], ['sit', 9]] },
  lantern: { gap: 13, when: (p) => p.night, steps: [['look', 1.6], ['lie', 18, 'snooze']] },
};
/** Itens que já tinham uma ação própria. */
const OWN: Record<string, { act: Act; when?: (p: Pet) => boolean }> = { tree: { act: 'shade' }, rock: { act: 'perch' }, telescope: { act: 'stargaze', when: (p) => p.scopes } };

/** O que ele pode fazer com um item que está na cena, agora; nulo se nada. */
export function playOf(p: Pet, id: string): Act | null {
  if (!p.has(id)) return null;
  const own = OWN[id], t = own ?? TOYS[id];
  return t && (!t.when || t.when(p)) ? own?.act ?? 'toy' : null;
}
/** Os brinquedos da cena que servem agora. */
export const toysOf = (p: Pet): string[] => [...new Set(p.yard.map((o) => o.id))].filter((id) => playOf(p, id) === 'toy');

export function toy(p: Pet, dt: number): void {
  const t = TOYS[p.toy], o = p.aim;
  if (!t || !o || o.id !== p.toy || (t.when && !t.when(p))) return p.finish();
  if (p.toy === 'swing' && p.life.stage === 'baby') return ride(p, dt);
  // Fica um pouco à frente do item, para não sumir atrás dele. No tapete, em cima.
  if (p.step === 0) {
    p.tz = Math.max(0, p.toy === 'rug' ? o.z : o.z - 3);
    // O barquinho está na água: ele chega só até a margem.
    const [to, facing] = p.toy === 'boat' ? [p.dry, 1 as const] : t.on !== undefined ? [Math.max(16, o.x + t.on), 1 as const] : beside(p, o.x, t.gap ?? 8);
    return p.settle(to, facing, dt);
  }
  const [pose, long, what] = t.steps[p.step - 1], half = p.t > long * 0.5 && p.t - dt <= long * 0.5;
  p.pose = pose;
  if (what === 'push' && half) p.push = 0.45;
  if (what === 'spin') p.spin = Math.min(1, p.spin + dt * 0.8);
  if (what === 'eyes') p.peek = 0.4;
  if (what === 'drift' && half) p.drift = 6;
  if (what === 'drops') p.every(0.22, dt, () => p.emit('drop', p.x + p.facing * p.reach + (p.rnd() - 0.5) * 8, p.build.mouth * p.life.size + 6, (p.rnd() - 0.5) * 16, 10));
  if (what === 'splash') p.every(0.1, dt, () => p.emit('drop', p.x + (p.rnd() - 0.5) * 24, 4 + p.rnd() * 14, (p.rnd() - 0.5) * 80, 28 + p.rnd() * 20));
  if (what === 'petals' && half) for (let i = 0; i < 4; i++) p.emit('spark', p.x + p.facing * (p.reach + i * 3), 10 + i * 2);
  if (what === 'heart' && half) p.burst('heart', 1);
  if (what === 'snooze') p.every(4, dt, () => p.emit('zzz', p.x + 16, 16));
  if (p.t <= long) return;
  if (p.step >= t.steps.length) return played(p);
  p.step++;
  p.t = 0;
}
function played(p: Pet): void {
  p.add('fun', BAL.toy.fun);
  if (p.toy === 'fountain') p.add('water', BAL.toy.sip);
  p.stamp(`toys:${p.toy}`);
  p.finish();
}
/** O filhote cabe no assento: sobe com o balanço parado, vai e volta, e espera parar para descer. */
function ride(p: Pet, dt: number): void {
  const x = p.aim!.x, { pivot, rope } = BAL.toy.swing;
  if (p.step === 0) { p.push = 0; p.tz = Math.max(0, p.aim!.z - 1); return p.settle(x, 1, dt); }
  if (p.step === 1) {
    // Só sobe quando o balanço parou.
    if (p.sway > 0.02) { p.pose = 'look'; return; }
    p.sway = 0;
    p.pose = 'hop';
    if (p.fly(pivot - rope, 26, dt)) { p.step = 2; p.t = 0; p.push = 0.4; p.x = x; }
    return;
  }
  p.pose = 'sit';
  if (p.t > 12) p.push = 0;
  p.x = x - Math.sin(p.swing) * rope;
  p.y = pivot - Math.cos(p.swing) * rope;
  if (p.t > 4 && p.t - dt <= 4) p.burst('heart', 1);
  if (p.t > 12 && p.sway < 0.03) { p.sway = 0; p.add('fun', BAL.toy.fun); p.stamp('toys:swing'); p.leave(); }
}
