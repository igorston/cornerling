import { describe, expect, it } from 'vitest';
import { RUN } from '../src/core/acts';
import { Pet, type Act } from '../src/core/pet';
import { HOME, roomW } from '../src/core/room';
import { REQS } from '../src/core/requests';
import { BAL, DAY } from '../src/data/balance';
import { SPECIES } from '../src/species';
import type { Species, Stage } from '../src/species/species';

const T0 = new Date(2026, 11, 17, 10).getTime();
const rng = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const make = (sp: Species, seed = 1, stage: Stage = 'baby', den = 1) => {
  const p = new Pet(420, rng(seed), T0, sp);
  Object.assign(p, { needs: { food: 80, water: 80, energy: 80, fun: 80 }, pauseEvery: 0, traveler: true, sceneWait: 1e6, coinWait: 1e6, x: 150, z: 14, tz: 14, house: ['den-1', 'den-2', 'den-3'], decor: { den: `den-${den}` }, hour: 12, sky: 'clear' });
  p.life = { ...p.life, stage, bornAt: T0 - { baby: 0.1, teen: 3, adult: 8 }[stage] * DAY };
  return p;
};
/** Roda e confere: só salta de lugar ao passar a porta, junto a ela, e com a cortina já fechada. */
const run = (p: Pet, s: number, dt = 0.05, each = () => {}) => {
  for (let t = 0; t < s; t += dt) {
    const { x, where, crossing } = p, long = p.t;
    p.update(dt);
    p.fx.length = 0;
    if (p.where !== where) { expect([crossing, long >= BAL.room.cross - dt * 2]).toEqual([p.where, true]); expect(Math.abs(p.x - (p.where === 'home' ? BAL.room.door : p.bedX))).toBeLessThan(2); }
    else if (Math.abs(p.x - x) > BAL.speed.pounce * dt + 0.5) throw new Error(`salto em ${p.act} ${p.step}: ${x} -> ${p.x}`);
    if (p.where === 'home' && (p.x < 16 || p.x > roomW(p.den) - 15 || !HOME.has(p.act))) throw new Error(`${p.act} fora do lugar, em ${p.x}`);
    each();
  }
};
const until = (p: Pet, ok: () => boolean, max = 120, dt = 0.05) => { let t = 0; for (; !ok() && t < max; t += dt) run(p, dt, dt); expect(ok(), `${p.act} ${p.step} em ${p.where}`).toBe(true); return t; };
const STAGES: Stage[] = ['baby', 'teen', 'adult'];

describe('dentro da casinha', () => {
  it('dorme lá dentro, na caminha, em toda espécie, idade e nível; acorda e sai', () => {
    for (const sp of SPECIES) for (const stage of STAGES) for (const den of [1, 2, 3]) {
      const p = make(sp, 2, stage, den);
      p.begin('sleep');
      until(p, () => p.asleep, 60);
      expect([p.where, p.indoors]).toEqual(['home', true]);
      expect(Math.abs(p.x - p.bedX)).toBeLessThan(2);
      expect(p.ask('sleep')).toBe('woke');
      until(p, () => p.casual && p.act !== 'stretch', 20);
      expect(p.call(200, 10, 'yard')).toBe(true);
      until(p, () => p.where === 'yard', 60);
      until(p, () => p.act !== 'exit', 20);
      expect(p.z).toBeLessThan(10);
    }
  });
  it('sem moradia, não há dentro; e quem fica sem ela não fica preso', () => {
    for (const sp of SPECIES) {
      const p = make(sp);
      p.decor = {};
      expect(p.call(100, 10, 'home')).toBe(false);
      p.begin('sleep');
      until(p, () => p.asleep, 60);
      expect(p.where).toBe('yard');
      const q = make(sp);
      q.begin('inside');
      until(q, () => q.where === 'home', 60);
      q.decor = {};
      q.update(0.05);
      expect(q.where).toBe('yard');
    }
  });
  it('todo pedido é atendido lá de dentro: o que é de fora espera ele sair, e rende como sempre', () => {
    for (const sp of SPECIES) for (const r of REQS) {
      const p = make(sp, 3);
      p.begin('inside');
      until(p, () => p.where === 'home' && p.act !== 'inside', 60);
      p.needs = { food: 40, water: 40, energy: 40, fun: 40 };
      const before = { ...p.needs }, love = p.love;
      expect(p.ask(r), r).not.toBe('ignored');
      const need = { feed: 'food', water: 'water', play: 'fun', sleep: 'energy', pet: null }[r] as keyof typeof before | null;
      until(p, () => (need ? p.needs[need] > before[need] + 2 : p.love > love), 200);
      expect(p.where, r).toBe(r === 'water' ? 'yard' : 'home');
    }
  });
  it('chamado do outro lado, passa a porta, nos dois sentidos', () => {
    const p = make(SPECIES[2]);
    expect(p.call(60, 10, 'home')).toBe(true);
    until(p, () => p.where === 'home', 60);
    until(p, () => p.act === 'come' && p.step === 1, 30);
    expect(Math.abs(p.x - 60)).toBeLessThan(3);
    expect(p.call(200, 10, 'yard')).toBe(true);
    until(p, () => p.where === 'yard' && p.act === 'come' && p.step === 1, 60);
    expect(Math.abs(p.x - 200)).toBeLessThan(3);
  });
  it('visita, moeda, fome, ovo e despedida o tiram de casa', () => {
    for (const sp of SPECIES) for (const act of ['drink', 'coins', 'host', 'feel', 'bathe', 'lay', 'brood', sp.diet === 'dig' ? 'unearth' : sp.diet] as Act[]) {
      const p = make(sp, 4, 'adult');
      p.begin('inside');
      until(p, () => p.where === 'home' && p.act !== 'inside', 60);
      expect(HOME.has(act)).toBe(false);
      p.begin(act);
      expect(p.act).toBe('exit');
      until(p, () => p.where === 'yard' && p.act !== 'exit', 60);
    }
    for (const a of HOME) expect(RUN[a], a).toBeTypeOf('function');
  });
  it('fecha e reabre no mesmo lugar, e um lugar que não existe vira o quintal', () => {
    for (const sp of SPECIES) {
      const p = make(sp, 5);
      p.begin('sleep');
      until(p, () => p.asleep, 60);
      const saved = JSON.parse(JSON.stringify(p.save())), q = make(sp, 6);
      q.load(saved);
      expect([q.where, q.x, q.act]).toEqual(['home', p.x, 'sleep']);
      run(q, 5);
      for (const bad of [{ where: 'lua' }, { where: 5 }, { decor: {} }]) { const r = make(sp, 7); r.load({ ...saved, ...bad }); expect(r.where).toBe('yard'); r.update(0.05); }
      delete saved.where;
      const old = make(sp, 8);
      old.load(saved);
      expect(old.where).toBe('yard');
    }
  });
  it('em um dia inteiro, entra e sai sozinho, sem morar lá dentro', () => {
    for (const sp of SPECIES) for (const den of [1, 3]) {
      const p = make(sp, 9, 'teen', den);
      p.sceneWait = 600; p.coinWait = 3000;
      let home = 0, trips = 0, was = p.where;
      for (let s = 0; s < 9 * 3600; s++) { p.hour = 9 + s / 3600; if (s % 5400 === 0) p.sky = s % 10800 ? 'rain' : 'clear'; if (s % 6000 === 0) p.needs = { food: 60, water: 60, energy: 75, fun: 60 }; run(p, 1, 0.1); if (p.where === 'home') home++; if (p.where !== was) { was = p.where; trips++; } }
      const share = home / (9 * 3600);
      // Poucas idas: cada uma troca a cena.
      expect(trips, sp.id).toBeGreaterThan(3);
      expect(trips, sp.id).toBeLessThan(44);
      expect(share, `${sp.id} ${den}`).toBeGreaterThan(0.05);
      expect(share, `${sp.id} ${den}`).toBeLessThan(0.45);
    }
  });
});
