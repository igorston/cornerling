import { describe, expect, it } from 'vitest';
import { Pet, type Act } from '../src/core/pet';
import { ARTS } from '../src/species/arts';
import { draw } from '../src/art/draw';
import { ART } from '../src/art/manifest';
import { pieceFor } from '../src/art/coat';
import { BAL, DAY } from '../src/data/balance';
import { capybara } from '../src/species/capybara';
import { dog } from '../src/species/dog';
import type { Species, Stage } from '../src/species/species';

const T0 = new Date(2026, 11, 17, 10).getTime();
const rng = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const make = (sp: Species = dog, seed = 1, stage: Stage = 'baby') => {
  const p = new Pet(420, rng(seed), T0, sp);
  p.needs = { food: 80, water: 80, energy: 80, fun: 80 };
  p.pauseEvery = 0;
  p.traveler = true;
  p.sceneWait = p.coinWait = 1e6;
  p.life = { ...p.life, stage, bornAt: T0 - { baby: 0.1, teen: 3, adult: 8 }[stage] * DAY };
  p.x = 150;
  return p;
};
/** Roda e confere que nem ele nem a bolinha saltam de lugar. */
const run = (p: Pet, s: number, dt = 0.05, each = () => {}) => {
  for (let t = 0; t < s; t += dt) {
    const { x, y, where } = p, ball = p.ball, bx = ball?.x;
    p.update(dt);
    p.fx.length = 0;
    if (p.where === where && Math.abs(p.x - x) > BAL.speed.pounce * dt + 0.5 || Math.abs(p.y - y) > 2) throw new Error(`salto em ${p.act}`);
    if (ball && p.ball && Math.abs(p.ball.x - bx!) > Math.max(8, 160 * dt)) throw new Error(`bolinha saltou em ${p.act} ${p.step}`);
    each();
  }
};
const until = (p: Pet, ok: () => boolean, max = 120, each = () => {}) => { let t = 0; for (; !ok() && t < max; t += 0.05) run(p, 0.05, 0.05, each); expect(ok()).toBe(true); return t; };
const STAGES: Stage[] = ['baby', 'teen', 'adult'];

describe('cachorro', () => {
  it('com fome, fareja, cava e come o osso que desenterrou, em toda idade', () => {
    for (const stage of STAGES) for (let seed = 1; seed < 6; seed++) {
      const p = make(dog, seed, stage), poses = new Set<string>();
      p.needs.food = 20;
      expect(p.decide()).toBe('unearth');
      p.begin('unearth');
      until(p, () => p.act !== 'unearth', 90, () => { poses.add(p.pose); if (p.meat) { expect(p.meat.prep).toBe('bone'); expect(p.meat.x).toBeLessThanOrEqual(p.bank); } });
      for (const q of ['tidy', 'dig', 'eat']) expect(poses).toContain(q);
      expect(p.needs.food).toBeGreaterThan(40);
      expect(p.meat).toBeNull();
      expect(p.stamps['moments:bone']).toBeDefined();
    }
  });
  it('fechado no meio do osso, volta igual e termina de comer', () => {
    const p = make();
    p.needs.food = 20;
    p.begin('unearth');
    until(p, () => !!p.meat, 90);
    const q = make(dog, 2);
    q.load(JSON.parse(JSON.stringify(p.save())));
    expect([q.act, q.step, q.meat?.prep]).toEqual(['unearth', 2, 'bone']);
    until(q, () => q.act !== 'unearth', 20);
    expect(q.needs.food).toBeGreaterThan(40);
  });
  it('busca a bolinha três vezes, traz para a frente e a solta; o ganho é o mesmo de quem não busca', () => {
    const gain = (sp: Species, stage: Stage) => {
      const p = make(sp, 3, stage);
      p.needs.fun = 40;
      const { love } = p, energy = p.needs.energy;
      let trips = 0, was = false, at = 0;
      p.ask('play');
      until(p, () => p.act === 'ball', 20);
      until(p, () => p.act !== 'ball', 120, () => { if (p.carrying && !was) trips++; was = p.carrying; if (p.act === 'ball' && p.step === 3) at = p.z; });
      return { trips, at, fun: Math.round(p.needs.fun), love: Math.round((p.love - love) * 10) / 10, energy: Math.round(energy - p.needs.energy) };
    };
    for (const stage of STAGES) {
      const a = gain(dog, stage), b = gain(capybara, stage);
      expect([a.trips, b.trips]).toEqual([3, 0]);
      expect(a.at).toBeLessThan(6);
      expect(Math.abs(a.fun - b.fun)).toBeLessThanOrEqual(2);
      expect(a.love).toBeCloseTo(b.love, 0);
    }
  });
  it('a bolinha arremessada com a mão, na espera, recomeça a corrida', () => {
    const p = make();
    p.ask('play');
    until(p, () => p.act === 'ball' && p.step === 3, 60);
    expect(p.holdBall(p.ball!.x, p.ball!.y + p.ball!.z + 4, true)).toBe(true);
    run(p, 3);
    expect(p.step).toBe(3);
    p.flingBall(-120, 60);
    expect([p.step, p.ballHeld]).toEqual([0, false]);
    until(p, () => p.carrying, 30);
  });
  it('se sacode uma vez depois de uma chuva de verdade; quem não tem o hábito, não', () => {
    for (const sp of [dog, capybara]) {
      const p = make(sp), acts: Act[] = [];
      p.sky = 'rain';
      run(p, 40, 0.1);
      p.sky = 'clear';
      let last: Act | null = null;
      for (let i = 0; i < 1200; i++) { p.needs = { food: 80, water: 80, energy: 80, fun: 80 }; run(p, 0.1, 0.1); if (p.act !== last) acts.push((last = p.act)); }
      expect(acts.filter((a) => a === 'dry').length).toBe(sp === dog ? 1 : 0);
    }
  });
  it('dá voltas antes de deitar, com ou sem casinha, e chega a dormir', () => {
    for (const den of ['', 'den-1', 'den-2', 'den-3']) {
      const p = make(), seen: string[] = [];
      if (den) { p.house = ['den-1', 'den-2', 'den-3']; p.decor.den = den; }
      p.begin('sleep');
      until(p, () => p.pose === 'sleep', 90, () => { if (p.step === 6 && seen.at(-1) !== p.pose + p.facing) seen.push(p.pose + p.facing); });
      expect(seen.filter((x) => x === 'back1').length).toBeGreaterThanOrEqual(2);
    }
  });
  it('nunca sopra, voa, muda o tempo, pasta, caça nem entra na lagoa, em um dia inteiro', () => {
    const p = make(dog, 4), seen = new Set<Act>();
    p.sceneWait = 60;
    for (let s = 0; s < 9 * 3600; s++) { p.hour = 9 + s / 3600; if (s % 7200 === 100) p.sky = s % 14400 === 100 ? 'rain' : 'clear'; if (s % 9000 === 50) p.needs.food = 30; run(p, 1, 0.1); seen.add(p.act); expect(p.x).toBeLessThanOrEqual(p.dry + 3); }
    for (const a of ['unearth', 'dry', 'walk', 'rest', 'feel']) expect(seen).toContain(a);
    for (const a of ['hunt', 'graze', 'bathe', 'glide', 'breathe', 'ritual', 'campfire', 'smoke', 'sneeze']) expect(seen).not.toContain(a);
  });
  it('as orelhas em pé trocam a peça por outra do mesmo tamanho e apoio', () => {
    for (const a of ART.filter((x) => x.id.startsWith('dog/'))) for (const v of Object.keys(dog.variants)) {
      const id = pieceFor(a.id, `dog:${v}`), b = ART.find((x) => x.id === id)!;
      expect([b.w, b.h, b.ox, b.oy], a.id).toEqual([a.w, a.h, a.ox, a.oy]);
    }
    expect(pieceFor('dog/baby/head-happy', 'dog:grey')).toBe('dog/baby/perk-happy');
    expect(pieceFor('dog/baby/head-happy', 'dog:caramel')).toBe('dog/baby/head-happy');
    expect(ARTS.capybara.swap).toBeUndefined();
    expect(() => draw('thing/bone')).not.toThrow();
  });
});
