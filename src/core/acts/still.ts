import type { Pet, Pose } from '../pet';

/**
 * Os jeitos de ficar parado. É como ele passa quase metade do dia, então cada descanso sorteia um, sem repetir o último.
 * Tudo lento e no lugar: ninguém anda, ninguém chama a atenção. `see` é para onde ele olha, a partir das patas (à frente e para cima).
 */
export interface Still {
  /** Vontade, em relação aos outros. */
  pull: number;
  pose(p: Pet, t: number): Pose;
  /** Só faz sentido às vezes. */
  when?(p: Pet): boolean;
  /** O que ele observa, em posição do quintal: `y` é a altura do chão dali. */
  see?(p: Pet, t: number): { x: number; y: number; z: number } | null;
  /** Também quando não está bem. */
  low?: true;
}
/** O que há para ver por perto, à altura dos olhos: a água, um objeto, o tesouro. */
export function sights(p: Pet): { x: number; y: number; z: number }[] {
  const near = (x: number) => Math.abs(x - p.x) < 95 && Math.abs(x - p.x) > p.reach;
  return [
    ...(p.where === 'yard' && near(p.shore + 14) ? [{ x: p.shore + 14, y: 2, z: 10 }] : []),
    ...(p.hoard && near(p.hoardX) ? [{ x: p.hoardX, y: 6, z: 15 }] : []),
    ...p.around.filter((o) => near(o.x)).map((o) => ({ x: o.x, y: 22, z: o.z })),
    ...p.visitors.filter((v) => p.where === 'yard' && near(v.x)).map((v) => ({ x: v.x, y: v.y + 24, z: v.z })),
  ];
}
export const STILLS: Record<string, Still> = {
  /** Só respira. */
  stand: { pull: 1.4, pose: () => 'idle', low: true },
  shift: { pull: 1.4, pose: () => 'shift', low: true },
  around: { pull: 1.2, pose: () => 'around', low: true },
  sniff: { pull: 0.8, pose: (_, t) => (t < 3.4 ? 'tidy' : 'idle') },
  itch: { pull: 0.5, pose: (_, t) => (t > 1 && t < 2.8 ? 'scratch' : 'idle') },
  /** Senta de frente para quem está do outro lado da tela. */
  facing: { pull: 1, pose: () => 'front' },
  /** O jeito da espécie: o dragão ajeita a asa, a capivara mordisca o pelo. */
  preen: { pull: 1.2, pose: (_, t) => (t < 5 ? 'preen' : 'idle') },
  doze: { pull: 0.5, pose: () => 'doze', when: (p) => p.needs.energy < 80 || p.night },
  /** Acompanha um bichinho que voa por perto. */
  gnat: { pull: 0.9, pose: () => 'idle', when: (p) => !p.night && !p.raining && p.pack < 0.1, see: (p, t) => gnatAt(p, t) },
  watch: { pull: 1.5, pose: () => 'idle', when: (p) => !!p.sight, see: (p) => p.sight, low: true },
  /** A chuva e a neve, caindo. */
  weather: { pull: 1.6, pose: (_, t) => (t < 1 ? 'look' : 'idle'), when: (p) => p.raining || p.sky === 'snow', see: (p, t) => ({ x: p.x + p.facing * 40, y: 74 - 10 * ((t / 6) % 1), z: p.z }), low: true },
  // De cada temperamento.
  dream: { pull: 0, pose: (_, t) => (t < 7 ? 'gaze' : 'idle') },
  wiggle: { pull: 0, pose: (_, t) => (t % 5 < 2.4 ? 'wiggle' : 'idle') },
  crave: { pull: 0, pose: (_, t) => (t > 1 && t < 2.6 ? 'lick' : 'idle'), see: (p) => (p.hoard ? { x: p.hoardX, y: 6, z: 15 } : null) },
  drowsy: { pull: 0, pose: (_, t) => (t < 3 ? 'yawn' : 'doze') },
  tap: { pull: 0, pose: (_, t) => (t % 6 < 3 ? 'tap' : 'around') },
  still: { pull: 0, pose: () => 'gather' },
};
/** O caminho do bichinho: um oito preguiçoso, à frente do focinho. */
export const gnatAt = (p: Pet, t: number): { x: number; y: number; z: number } => ({ x: p.x + p.facing * (p.reach + 14 + 9 * Math.sin(t * 0.8)), y: p.build.mouth + 6 + 7 * Math.sin(t * 1.6), z: p.z });

/** Escolhe o próximo jeito. Os do temperamento valem mais; quem não está bem só faz os mais quietos. */
export function nextStill(p: Pet): string {
  const down = p.slow || p.mood === 'gloomy' || p.mood === 'hungry' || p.mood === 'thirsty' || p.mood === 'nervous' || p.mood === 'furious', seen = sights(p);
  p.sight = seen.length ? seen[Math.floor(p.rnd() * seen.length)] : null;
  const list = Object.entries(STILLS).map(([k, s]): [string, number] => [k, k === p.still || (s.when && !s.when(p)) || (down && !s.low) ? 0 : s.pull + (p.temper.idles.includes(k) ? 2.6 : 0)]);
  let r = p.rnd() * list.reduce((a, [, n]) => a + n, 0);
  return list.find(([, n]) => (r -= n) < 0)?.[0] ?? 'stand';
}
export function rest(p: Pet): void {
  const s = STILLS[p.still] ?? STILLS.stand;
  p.pose = s.pose(p, p.t);
  // Vira-se para o que vai olhar, uma vez só.
  const at = s.see?.(p, p.t);
  if (at && p.step === 0) { p.step = 1; if (Math.abs(at.x - p.x) > 4) p.facing = at.x > p.x ? 1 : -1; }
  if (p.patience.fury || p.focus || p.must.length) return p.finish();
  if (p.t > p.wait) { const next = p.decide(); p.lastIdle = next; p.begin(next); }
}
