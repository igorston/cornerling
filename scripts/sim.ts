/** Simula semanas de trabalho, sem navegador. Usado por `npm run balance` e pelos testes. */
import { Pet } from '../src/core/pet';
import type { Mood } from '../src/core/mood';
import type { Req } from '../src/core/requests';
import { imagined, type Sky } from '../src/core/sky';
import type { Species } from '../src/species/species';

export const rng = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export interface Week {
  mood: Partial<Record<Mood, number>>; act: Record<string, number>;
  /** Quanto do dia em cada jeito de ficar parado. */
  idle: Record<string, number>;
  starts: Record<string, number>;
  /** Cenas especiais e moedas ganhas, por dia. */
  scenes: number; coins: number; events: Record<string, number>;
}
export const SCENES = ['breathe', 'ritual', 'campfire', 'butterfly', 'rainbow'];

/** Dias úteis de 9 h (9 às 18), a partir de uma segunda-feira, com `care` cuidados espalhados por dia. */
export function week(o: { seed?: number; care?: number; element?: string; temper?: string; days?: number; month?: number; sky?: Sky; sp?: Species; setup?: (p: Pet) => void } = {}): Week {
  const { seed = 1, care = 2, days = 5 } = o, H = 9, step = 0.2, first = new Date(2026, o.month ?? 11, 7);
  first.setDate(first.getDate() + ((8 - first.getDay()) % 7));
  const at = (d: number, h: number) => { const x = new Date(first); x.setDate(x.getDate() + d); x.setHours(Math.floor(h), (h % 1) * 60, 0, 0); return x; };
  const p = new Pet(210, rng(seed), at(0, 9).getTime(), o.sp);
  if (o.element) p.life.element = o.element;
  if (o.temper) p.life.temper = o.temper;
  o.setup?.(p);
  const w: Week = { mood: {}, act: {}, idle: {}, starts: {}, scenes: 0, coins: 0, events: {} };
  const plus = (m: Record<string, number>, k: string, v: number) => { m[k] = (m[k] ?? 0) + v; };
  const asks: Req[] = ['feed', 'play', 'water', 'pet'], total = days * H * 3600;
  let last = '', asked = 0, coins = p.coins;
  for (let d = 0; d < days; d++) {
    p.sync(at(d, 9).getTime(), 9);
    for (let i = 0; i < (H * 3600) / step; i++) {
      const t = i * step, h = 9 + t / 3600;
      if (i % 3000 === 0) p.sky = o.sky ?? imagined(at(d, h));
      p.hour = h;
      if (care && i % Math.floor((H * 3600) / step / care) === Math.floor((1800 / step))) p.ask(asks[asked++ % 4]);
      p.update(step);
      p.fx.length = 0;
      for (const e of p.events.splice(0)) plus(w.events, e, 1 / days);
      plus(w.act, p.act, step / total);
      if (p.act === 'rest') plus(w.idle, p.still, step / total);
      plus(w.mood as Record<string, number>, p.mood, step / total);
      if (p.act !== last) { plus(w.starts, p.act, 1 / days); last = p.act; }
      if (p.coins > coins) w.coins += (p.coins - coins) / days;
      coins = p.coins;
    }
  }
  w.scenes = SCENES.reduce((a, k) => a + (w.starts[k] ?? 0), 0) + (w.events.visit ?? 0);
  return w;
}
export const GOOD: Mood[] = ['happy', 'calm', 'playful', 'proud'];
export const share = (w: Week, list: Mood[]): number => list.reduce((a, m) => a + (w.mood[m] ?? 0), 0);
export const still = (w: Week): number => ['rest', 'sit'].reduce((a, k) => a + (w.act[k] ?? 0), 0);
