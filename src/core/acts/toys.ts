import { BAL } from '../../data/balance';
import type { Act } from '.';
import type { Pet, Pose } from '../pet';
import { SPOT_AT } from '../shop';

/** O que ele faz com cada coisa da casa. Um item novo da lojinha entra aqui: nada que se compra é só enfeite. */
type Effect = 'push' | 'spin' | 'eyes' | 'drift' | 'drops' | 'splash' | 'petals' | 'heart' | 'snooze';
interface Toy {
  /** Onde fica, e para que lado olha. */
  at: (p: Pet) => number;
  when?: (p: Pet) => boolean;
  /** Gestos em sequência: postura, segundos e o que acontece no meio. */
  steps: [Pose, number, Effect?][];
}
const back = (p: Pet) => Math.round(p.width * SPOT_AT.back), floor = (p: Pet) => Math.round(p.width * SPOT_AT.floor);
/** Para com o focinho perto, sem ficar em cima. */
const before = (x: number, gap: number) => (p: Pet) => x - p.reach - gap;
const TOYS: Record<string, Toy> = {
  swing: { at: (p) => before(back(p), 11)(p), steps: [['look', 1.2], ['bow', 1.1, 'push'], ['look', 5], ['bow', 1.1, 'push'], ['look', 4], ['hop', 1.2, 'heart'], ['sit', 3]] },
  windmill: { at: (p) => before(back(p), 8)(p), steps: [['look', 1.4], ['fan', 2.6, 'spin'], ['gaze', 5], ['proud', 2]] },
  castle: { at: (p) => before(back(p), 13)(p), steps: [['look', 1.2], ['bow', 2, 'eyes'], ['look', 3, 'eyes'], ['hop', 1.2, 'heart'], ['proud', 3]] },
  toadstool: { at: (p) => before(p.sideX, 17)(p), steps: [['look', 1.2], ['bow', 2, 'eyes'], ['look', 3, 'eyes'], ['hop', 1.2, 'heart'], ['sit', 3]] },
  fountain: { at: (p) => before(p.sideX, 12)(p), when: (p) => !p.iced, steps: [['look', 1], ['taste', 5, 'drops'], ['shake', 1.2, 'splash'], ['proud', 2.4]] },
  boat: { at: (p) => p.dry, when: (p) => !p.iced, steps: [['look', 1.4], ['bow', 1.2, 'drift'], ['look', 6], ['hop', 1.2], ['sit', 2]] },
  rug: { at: floor, steps: [['sit', 1.6], ['wallow', 3.4], ['shake', 0.9], ['lie', 14, 'snooze']] },
  fence: { at: (p) => floor(p) - 12, steps: [['look', 1], ['bow', 2], ['sneeze', 0.9, 'petals'], ['look', 2.4]] },
  lights: { at: (p) => back(p) + 8, when: (p) => p.night, steps: [['gaze', 6], ['sit', 9]] },
  lantern: { at: (p) => before(p.sideX, 13)(p), when: (p) => p.night, steps: [['look', 1.6], ['lie', 18, 'snooze']] },
};
/** Itens que já tinham uma ação própria. */
const OWN: Record<string, { act: Act; when?: (p: Pet) => boolean }> = { tree: { act: 'shade' }, rock: { act: 'perch' }, telescope: { act: 'stargaze', when: (p) => p.starry } };

/** A fileira de um item da cena. */
const laneOfItem = (p: Pet, id: string): number => { const s = Object.entries(p.decor).find(([, v]) => v === id)?.[0] as 'back' | undefined; return s ? BAL.world.lane[s] ?? 12 : 12; };
/** O que ele pode fazer com um item que está na cena, agora; nulo se nada. */
export function playOf(p: Pet, id: string): Act | null {
  if (!Object.values(p.decor).includes(id)) return null;
  const own = OWN[id], t = own ?? TOYS[id];
  return t && (!t.when || t.when(p)) ? own?.act ?? 'toy' : null;
}
/** Os brinquedos da cena que servem agora. */
export const toysOf = (p: Pet): string[] => Object.values(p.decor).filter((id) => playOf(p, id) === 'toy');

export function toy(p: Pet, dt: number): void {
  const t = TOYS[p.toy];
  if (!t || !toysOf(p).includes(p.toy)) return p.finish();
  if (p.toy === 'swing' && p.life.stage === 'baby') return ride(p, dt);
  // Fica um pouco à frente do item, para não sumir atrás dele. No tapete, em cima.
  if (p.step === 0) { p.tz = p.toy === 'rug' ? BAL.world.lane.floor : laneOfItem(p, p.toy) - 3; return p.settle(t.at(p), 1, dt); }
  const [pose, long, what] = t.steps[p.step - 1], half = p.t > long * 0.5 && p.t - dt <= long * 0.5;
  p.pose = pose;
  if (what === 'push' && half) p.push = 0.45;
  if (what === 'spin') p.spin = Math.min(1, p.spin + dt * 0.8);
  if (what === 'eyes') p.peek = 0.4;
  if (what === 'drift' && half) p.drift = 6;
  if (what === 'drops') p.every(0.22, dt, () => p.emit('drop', p.x + p.reach + (p.rnd() - 0.5) * 8, p.build.mouth * p.life.size + 6, (p.rnd() - 0.5) * 16, 10));
  if (what === 'splash') p.every(0.1, dt, () => p.emit('drop', p.x + (p.rnd() - 0.5) * 24, 4 + p.rnd() * 14, (p.rnd() - 0.5) * 80, 28 + p.rnd() * 20));
  if (what === 'petals' && half) for (let i = 0; i < 4; i++) p.emit('spark', p.x + p.reach + i * 3, 10 + i * 2);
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
  p.finish();
}
/** O filhote cabe no assento: sobe com o balanço parado, vai e volta, e espera parar para descer. */
function ride(p: Pet, dt: number): void {
  const x = back(p), { pivot, rope } = BAL.toy.swing;
  if (p.step === 0) { p.push = 0; p.tz = BAL.world.lane.back - 1; return p.settle(x, 1, dt); }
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
  if (p.t > 12 && p.sway < 0.03) { p.sway = 0; p.add('fun', BAL.toy.fun); p.leave(); }
}
