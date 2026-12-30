import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Pet } from '../src/core/pet';
import { pack, Save, unpack, type Store } from '../src/core/save';
import { seasonal } from '../src/core/acts/season';
import { imagined, isWet, seasonAt, SEEN, seenOf, SKIES, turned, type Sky } from '../src/core/sky';
import { startVisit, visitRate } from '../src/core/visit';
import { playOf } from '../src/core/acts/toys';
import { STILLS } from '../src/core/acts/still';
import { answer, PARTS } from '../src/core/acts/touch';
import { capybara } from '../src/species/capybara';
import { fits } from '../src/core/yard';
import { isNook, ITEMS } from '../src/core/shop';
import { BAL, DAY } from '../src/data/balance';
import { CITIES } from '../src/data/cities';
import { fit, TXT } from '../src/data/strings';
import { NORMALS, USUAL } from '../src/data/normals';
import { CityWeather, FRESH, fromCode, heatOf, HOUR, read, readingFrom, skyUrl, usual, type Answer, type Reading } from '../src/net/weather';
import { SPECIES } from '../src/species';
import { dragon } from '../src/species/dragon';
import { CLIMATES, type Climate, type Species, type Variant, type Weather } from '../src/species/species';
import { GOOD, rng, share, still, week } from '../scripts/sim';

const ELEMENTS = Object.keys(dragon.variants);
const T0 = new Date(2026, 11, 17, 10).getTime();
const make = (v = 70, seed = 1, sp?: Species) => {
  const p = new Pet(210, rng(seed), T0, sp);
  p.needs = { food: v, water: v, energy: v, fun: v };
  p.pauseEvery = 0;
  return p;
};
const run = (p: Pet, s: number, dt = 0.05) => { for (let t = 0; t < s; t += dt) { p.update(dt); p.fx.length = 0; } };
const until = (p: Pet, ok: () => boolean, max = 120) => { let t = 0; for (; !ok() && t < max; t += 0.05) run(p, 0.05); return t; };

describe('equilíbrio de uma semana de trabalho', () => {
  it.each([2, 3])('com %i cuidados por dia, passa quase todo o tempo bem', (care) => {
    for (const seed of [1, 2, 3]) {
      const w = week({ care, seed });
      expect(share(w, GOOD)).toBeGreaterThan(0.6);
      expect(w.mood.needy ?? 0).toBeLessThan(0.1);
      expect(still(w)).toBeGreaterThan(0.45);
      expect(still(w)).toBeLessThan(0.68);
      expect(w.scenes).toBeGreaterThan(2.4);
      expect(w.scenes).toBeLessThan(5.2);
      expect(w.starts.campfire).toBeGreaterThanOrEqual(0.8);
    }
  });
  it('vale para todo temperamento e elemento', () => {
    for (const temper of ['playful', 'greedy', 'sleepy', 'hot']) expect(share(week({ temper, days: 3 }), GOOD)).toBeGreaterThan(0.6);
    const ice = week({ element: 'ice', days: 3 });
    expect(share(ice, GOOD)).toBeGreaterThan(0.6);
    expect(ice.starts.campfire).toBeGreaterThan(0.6);
    for (const element of ['thunder', 'earth']) { const w = week({ element, days: 3 }); expect(share(w, GOOD)).toBeGreaterThan(0.6); expect(w.scenes).toBeLessThan(5.2); }
  });
  it('sem nenhum cuidado, só fica carente depois de um dia útil', () => {
    expect(week({ care: 0, days: 1 }).mood.needy ?? 0).toBeLessThan(0.12);
    expect(week({ care: 0 }).mood.needy).toBeGreaterThan(0.5);
  });
});

describe('humor', () => {
  /** Um pet bem cuidado, parado no tempo, só com o humor andando. */
  const steady = (o: { temper?: string; element?: string; sky?: Sky; spirit?: number } = {}) => {
    const p = make(85);
    if (o.temper) p.life.temper = o.temper;
    if (o.element) p.life.element = o.element;
    if (o.sky) p.sky = o.sky;
    p.spirit = o.spirit ?? p.spiritGoal;
    return p;
  };
  const after = (p: Pet, s: number) => { for (let t = 0; t < s; t += 1) { p.needs = { food: 85, water: 85, energy: 85, fun: 85 }; p.update(1); p.fx.length = 0; } return p.spirit; };
  it('sobe e desce aos poucos, no ritmo do temperamento', () => {
    const calm = steady({ temper: 'calm', spirit: 20 }), hot = steady({ temper: 'hot', spirit: 20 });
    after(calm, 5); after(hot, 5);
    expect(calm.spirit - 20).toBeGreaterThan(0);
    expect(calm.spirit - 20).toBeLessThan(2);
    expect(hot.spirit - 20).toBeGreaterThan((calm.spirit - 20) * 2);
  });
  it('cada temperamento sente mais a sua necessidade', () => {
    const goal = (temper: string, need: 'fun' | 'food' | 'energy') => { const p = steady({ temper }); p.needs[need] = 45; return p.spiritGoal; };
    expect(goal('playful', 'fun')).toBeLessThan(goal('calm', 'fun') - 3);
    expect(goal('greedy', 'food')).toBeLessThan(goal('calm', 'food') - 3);
    expect(goal('sleepy', 'energy')).toBeLessThan(goal('calm', 'energy') - 3);
    // O esquentado se irrita mais com o mesmo estresse.
    const stressed = (temper: string) => { const p = steady({ temper }); p.patience.stress = 40; return p.spiritGoal; };
    expect(stressed('hot')).toBeLessThan(stressed('calm') - 5);
    // O guloso se alegra mais com um petisco.
    const treat = (temper: string) => { const p = steady({ temper }); p.coins = 50; const was = p.spirit; p.giveTreat('cheesebread'); until(p, () => p.act !== 'treat', 20); return p.spirit - was; };
    expect(treat('greedy')).toBeGreaterThan(treat('calm'));
  });
  it('o clima de que ele gosta alegra, e o que detesta abate cada vez mais, sem virar carência', () => {
    const base = steady({ element: 'fire', sky: 'cloudy' }).spiritGoal;
    expect(steady({ element: 'fire', sky: 'hot' }).spiritGoal).toBeGreaterThan(base);
    const rain = steady({ element: 'fire', sky: 'rain' }), at: number[] = [];
    // Sem o poder, que traria alívio.
    rain.powerWait = 1e9;
    for (let h = 0; h < 4; h++) { after(rain, 3600); at.push(rain.spirit); }
    for (let i = 1; i < at.length; i++) expect(at[i]).toBeLessThan(at[i - 1]);
    expect(at[3]).toBeLessThan(BAL.spirit.gloomy);
    expect(rain.mood).toBe('gloomy');
    expect(rain.mood).not.toBe('needy');
    // Para o de terra, a chuva é boa.
    expect(steady({ element: 'earth', sky: 'rain' }).spiritGoal).toBeGreaterThan(steady({ element: 'earth', sky: 'cloudy' }).spiritGoal);
  });
  it('todo item da casa tem o que fazer com ele, nas duas espécies e em toda idade', () => {
    for (const sp of SPECIES) for (const stage of ['baby', 'teen', 'adult'] as const) for (const i of ITEMS.filter((x) => x.spot && !isNook(x))) {
      const p = make(80, 5, sp), where = `${sp.id} ${stage} ${i.id}`;
      Object.assign(p, { traveler: true, coinWait: 1e9, sceneWait: 1e9, hour: i.id === 'telescope' || i.id === 'lights' || i.id === 'lantern' ? 21 : 12, x: 60 });
      p.life.stage = stage;
      p.life.bornAt = T0 - { baby: 0.1, teen: 3, adult: 9 }[stage] * DAY;
      p.furnish([i.id]);
      const act = playOf(p, i.id);
      expect(act, where).toBeTruthy();
      expect(p.playWith(i.id), where).toBe(true);
      const fun = p.needs.fun, poses = new Set<string>();
      let top = 0;
      until(p, () => { if (p.act === act) { poses.add(p.pose); top = Math.max(top, p.y); } return poses.size > 1 && p.act !== act; }, 90);
      expect(p.act, where).not.toBe(act);
      expect(poses.size, where).toBeGreaterThan(2);
      if (act === 'toy') expect(p.needs.fun, where).toBeGreaterThan(fun - 2);
      // Só o filhote sobe no balanço; os maiores empurram.
      if (i.id === 'swing') expect(top > 10, where).toBe(stage === 'baby');
      until(p, () => p.y === 0, 10);
      expect(p.y, where).toBe(0);
    }
  });
  it('brinca sozinho, varia, e coisa nova ele vai experimentar', () => {
    const p = make(85, 11), seen = new Set<string>();
    Object.assign(p, { traveler: true, coinWait: 1e9, coins: 500 });
    p.width = BAL.world.w;
    p.furnish(['castle', 'fountain', 'rug', 'boat']);
    for (let t = 0; t < 3 * 3600; t += 0.2) { p.needs = { food: 85, water: 85, energy: 85, fun: 85 }; p.update(0.2); p.fx.length = 0; if (p.act === 'toy') seen.add(p.toy); }
    expect([...seen].sort()).toEqual(['boat', 'castle', 'fountain', 'rug']);
    p.begin('rest');
    p.buy('fence');
    until(p, () => p.act === 'toy', 5);
    expect(p.toy).toBe('fence');
  });
  it('a moradia abriga do clima que ele detesta: incomoda menos, e mais ainda a cada nível', () => {
    for (const sp of SPECIES) {
      const week = (den: number) => {
        const p = make(80, 3, sp); p.sky = ({ dragon: 'rain', capybara: 'snow', dog: 'hot' } as const)[sp.id as 'dog'];
        if (sp.id === 'dragon') p.life.element = 'fire';
        expect(p.variant.feels[p.climate!].like).toBe(-1);
        // Sem o poder, que aliviaria de outro jeito.
        p.powerWait = 1e9;
        if (den) p.decor = { den: `den-${den}` };
        let inside = 0, sum = 0;
        for (let t = 0; t < 4 * 3600; t += 0.2) { p.needs = { food: 80, water: 80, energy: 80, fun: 80 }; p.update(0.2); p.fx.length = 0; if (p.where === 'home') { inside += 0.2; if (!p.indoors) throw new Error('dentro, mas não abrigado'); } sum += p.spirit * 0.2; }
        return { inside: inside / (4 * 3600), irked: p.irked, spirit: sum / (4 * 3600) };
      };
      const none = week(0), one = week(1), three = week(3);
      expect([none.inside, one.inside > 0.05, one.inside < 0.5]).toEqual([0, true, true]);
      expect(one.irked).toBeLessThan(none.irked);
      expect(three.irked).toBeLessThan(one.irked);
      expect(three.spirit).toBeGreaterThan(none.spirit + 3);
      // Abriga, mas não resolve: mesmo no melhor nível, o clima ruim vai pesando.
      expect(three.irked).toBeGreaterThan(900);
    }
  });
  it('a ficha diz o que alegra e o que abate', () => {
    const p = steady({ element: 'fire', sky: 'hot' });
    Object.assign(p, { needs: { food: 80, water: 80, energy: 80, fun: 80 }, love: 80, irked: 0, joyT: 0, prideT: 0 });
    p.patience.stress = 0;
    expect(p.spiritWhy).toEqual({ up: ['love', 'climate'], down: [] });
    p.sky = 'rain'; p.needs.water = 10; p.patience.stress = 50; p.love = 40;
    expect(p.spiritWhy).toEqual({ up: [], down: ['water', 'climate', 'stress'] });
    // O tempo abriu, mas o incômodo ainda pesa.
    p.sky = 'cloudy'; p.needs.water = 80; p.patience.stress = 0; p.irked = 3600;
    expect(p.spiritWhy.down).toEqual(['climate']);
  });
  it('cuidados e o ritual aliviam o clima ruim', () => {
    const p = steady({ element: 'fire', sky: 'rain' });
    after(p, 3 * 3600);
    const low = p.spiritGoal;
    p.ask('pet');
    expect(p.spiritGoal).toBeGreaterThan(low + 10);
    const q = steady({ element: 'fire', sky: 'rain' });
    after(q, 3 * 3600);
    const before = q.spiritGoal;
    q.begin('ritual');
    run(q, 8);
    expect(q.spiritGoal).toBeGreaterThan(before + 15);
  });
  it('fica salvo, e uma semana de clima detestado com 3 cuidados por dia ainda é boa', () => {
    const p = steady({ spirit: 41 }), q = new Pet(210, rng(3), T0);
    q.load(JSON.parse(JSON.stringify(p.save())));
    expect(q.spirit).toBe(41);
    for (const [element, sky] of [['fire', 'rain'], ['ice', 'hot'], ['earth', 'snow']] as const) {
      const w = week({ element, sky, care: 3, days: 3 });
      expect(share(w, GOOD), `${element} em ${sky}`).toBeGreaterThan(0.6);
      expect(w.mood.needy ?? 0).toBeLessThan(0.05);
    }
  }, 60_000);
});

describe('foco', () => {
  it('não tem hora para acabar: lê até você encerrar, e só então ganha moedas', () => {
    const p = make(90);
    p.startFocus();
    until(p, () => p.act === 'read' && p.step === 1, 30);
    run(p, 0.1);
    expect([p.pose, p.focus?.end]).toEqual(['read', 0]);
    // Começar de novo não recomeça a conta.
    const { start } = p.focus!;
    p.startFocus();
    expect(p.focus!.start).toBe(start);
    run(p, 3 * 600, 0.2);
    expect([p.act, p.coins]).toEqual(['read', 0]);
    p.stopFocus();
    expect([p.focus, p.coins, p.events.includes('focusDone')]).toEqual([null, Math.floor((3 * 600 + 0.1) / 60 / BAL.focusPaid), true]);
    until(p, () => p.act === 'cheer', 10);
    expect(p.act).toBe('cheer');
    // Encerrar logo depois de começar não dá moedas.
    const q = make(90);
    q.startFocus();
    run(q, 60, 0.2);
    q.stopFocus();
    expect([q.coins, q.events.includes('focusOff')]).toEqual([0, true]);
  });
  it('esquecido no foco, reclama de vez em quando, sem largar o livro', () => {
    const p = make(90), at: number[] = [];
    p.startFocus();
    for (let i = 0; i < 5 * 3600 * 5; i++) { p.needs = { food: 90, water: 90, energy: 90, fun: 90 }; const was = p.act; p.update(0.2); p.fx.length = 0; if (p.act === 'nag' && was !== 'nag') at.push(i / 5); }
    expect(at[0]).toBeGreaterThanOrEqual(BAL.focusForget);
    expect(at[0]).toBeLessThan(BAL.focusForget + 60);
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(BAL.focusNag);
    expect(at.length).toBeGreaterThanOrEqual(3);
    expect(p.events.filter((e) => e === 'focusLong').length).toBe(at.length);
    expect(p.focus).not.toBeNull();
    until(p, () => p.act === 'read', 20);
    // Encerrar no meio da reclamação vale.
    until(p, () => p.act === 'nag', BAL.focusNag + 30);
    p.stopFocus();
    until(p, () => p.act !== 'nag', 5);
    expect([p.focus, p.act]).toEqual([null, 'cheer']);
  });
  it('só fome, sede e sono o tiram do livro, e ele volta para o mesmo', () => {
    const p = make(90), seen = new Set<string>();
    p.startFocus();
    const { start } = p.focus!;
    for (let i = 0; i < 8 * 36_000; i++) { p.update(0.1); p.fx.length = 0; seen.add(p.act); for (const v of Object.values(p.needs)) if (v > 100 || v < 0) throw new Error('necessidade'); }
    for (const a of ['read', 'drink', 'meat', 'sleep']) expect(seen).toContain(a);
    for (const a of ['ball', 'coins', 'hunt', 'breathe', 'butterfly', 'pause', 'cheer', 'glide', 'host']) expect(seen).not.toContain(a);
    expect(p.needs.food > 30 && p.needs.water > 30 && p.needs.energy > 20).toBe(true);
    expect(p.focus?.start).toBe(start);
  });
  it('atende um pedido no meio e volta ao livro', () => {
    const p = make(60);
    p.startFocus();
    until(p, () => p.act === 'read' && p.step === 1, 30);
    expect(p.ask('feed')).toBe('ok');
    until(p, () => p.needs.food > 90, 30);
    until(p, () => p.act === 'read', 30);
    expect(p.needs.food).toBeGreaterThan(90);
  });
  it('continua com a tela bloqueada e ao recarregar, mas não depois de uma noite fora', () => {
    const p = make(90);
    p.startFocus();
    run(p, 5);
    const q = new Pet(210, rng(3), T0);
    q.load(JSON.parse(JSON.stringify(p.save())));
    expect(q.focus).toEqual(p.focus);
    q.sync(T0 + 3 * HOUR, 12);
    expect([q.focus !== null, q.nagWait]).toEqual([true, 0]);
    q.sync(T0 + 24 * HOUR, 10);
    expect([q.focus, q.act]).toEqual([null, 'greet']);
  });
  it('um foco com hora, salvo antes, vira um sem hora; e o antigo modo quieto também', () => {
    const p = make(90), data = JSON.parse(JSON.stringify(p.save()));
    p.load({ ...data, focus: { start: T0, end: T0 + 25 * 60_000, book: 2 }, act: 'read' });
    expect(p.focus).toEqual({ start: T0, end: 0 });
    run(p, 30 * 60, 0.5);
    expect(p.focus).not.toBeNull();
    const q = make(90);
    q.load({ ...data, quiet: true, act: 'quiet', step: 1, pose: 'lie' });
    expect(q.focus?.end).toBe(0);
    until(q, () => q.act === 'read' && q.step === 1, 30);
    expect(q.act).toBe('read');
  });
});

describe('sopro e clima', () => {
  const as = (element: string, v = 80, seed = 1) => { const p = make(v, seed); p.life.element = element; return p; };
  it('todos sopram para a frente, sem mexer no tempo, e deixam uma marca que some', () => {
    for (const el of ELEMENTS) {
      const p = as(el), aims = new Set<string>();
      p.begin('breathe');
      for (let i = 0; i < 38; i++) { p.update(0.1); if (p.jet) aims.add(p.jet.aim); }
      expect([el, [...aims], p.weather, p.cloud, p.mark?.kind]).toEqual([el, ['front'], null, null, p.variant.breath]);
      expect(Math.abs(p.mark!.x - p.x)).toBeGreaterThan(p.reach);
      run(p, BAL.markFor + 1, 0.1);
      expect(p.mark).toBeNull();
    }
  });
  it('o ritual muda o tempo de todos, por alguns minutos, e a nuvem vem antes da neve e da chuva', () => {
    for (const el of ELEMENTS) {
      const p = as(el), poses = new Set<string>();
      p.begin('ritual');
      for (let i = 0; i < 68; i++) {
        p.update(0.1);
        poses.add(p.pose);
        expect(p.jet).toBeNull();
        if (p.weather && p.weather.age < 0.15 && ['snow', 'rain'].includes(p.weather.kind)) expect(p.cloud!.size).toBeGreaterThan(0.5);
      }
      for (const a of ['gather', 'summon', 'gaze']) expect(poses).toContain(a);
      expect(p.weather?.kind).toBe(p.variant.power);
      run(p, BAL.weatherFor + 20, 0.1);
      expect([p.weather, p.cloud]).toEqual([null, null]);
    }
  });
  it('a pimenta reforça só o sopro', () => {
    const p = as('ice');
    p.coins = 20;
    p.giveTreat('chili');
    until(p, () => !!p.jet && p.act === 'breathe', 30);
    expect(p.jet!.power).toBeGreaterThan(p.variant.might * 1.5);
    until(p, () => p.act !== 'breathe', 20);
    expect(p.weather).toBeNull();
  });
  it('cada um reage a cada um dos nove climas até o fim', () => {
    const how: [Climate, Partial<Pet>, Weather?][] = [['sun', {}], ['heat', { sky: 'hot' }], ['cold', { sky: 'cold' }], ['rain', { sky: 'rain' }], ['storm', { sky: 'storm' }], ['snow', { sky: 'snow' }], ['wind', { sky: 'wind' }], ['fog', { sky: 'fog' }], ['spring', {}, 'bloom']];
    for (const el of ELEMENTS) for (const [climate, set, power] of how) {
      const p = as(el), want = p.variant.feels[climate].steps.map(([pose]) => pose), seen = new Set<string>();
      Object.assign(p, set);
      if (power) p.weather = { kind: power, t: 170, age: 10, x: 120 };
      expect(p.climate).toBe(climate);
      p.begin('feel');
      for (let i = 0; i < 1200 && p.act === 'feel'; i++) { p.update(0.05); p.fx.length = 0; if (p.act === 'feel') seen.add(p.pose); }
      expect(p.act, `${el} no clima ${climate}`).not.toBe('feel');
      for (const a of want) expect([...seen], `${el} no clima ${climate}`).toContain(a);
    }
    for (const c of CLIMATES) expect(how.map(([x]) => x)).toContain(c);
  });
  it('o clima detestado provoca o poder, que só alivia por um tempo e nunca se repete em menos de 2 horas', () => {
    const first = (sky: Sky) => { let sum = 0; for (const seed of [1, 2, 3]) { const p = as('fire', 80, seed); p.sky = sky; p.sceneWait = 4000; p.powerWait = 0; let t = 0; for (; !p.weather && t < 5 * 3600; t += 0.25) { p.needs = { food: 80, water: 80, energy: 80, fun: 80 }; p.update(0.25); p.fx.length = 0; } sum += t / 3; } return sum; };
    expect(first('rain') * 2).toBeLessThan(first('hot'));
    for (const [el, sky] of [['fire', 'rain'], ['ice', 'hot'], ['earth', 'wind'], ['thunder', 'fog'], ['normal', 'storm']] as const) {
      const p = as(el), at: number[] = [], acts = new Set<string>();
      p.sky = sky;
      for (let i = 0; i < 9 * 3600 * 4; i++) { p.needs = { food: 80, water: 80, energy: 80, fun: 80 }; const was = p.weather; p.update(0.25); p.fx.length = 0; acts.add(p.act); if (p.weather && !was) at.push(i / 4); }
      expect(at.length).toBeGreaterThan(1);
      for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(BAL.powerAgain);
      expect(acts).toContain('sigh');
    }
  });
  it.each(ELEMENTS)('uma semana de qualquer clima, %s: o ruim abate, mas não leva à carência', (element) => {
    for (const sky of SKIES) {
      const w = week({ element, sky, days: 2 });
      expect(share(w, GOOD), `${element} em ${sky}`).toBeGreaterThan(0.45);
      expect(w.mood.needy ?? 0).toBeLessThan(0.1);
    }
  }, 400_000);
  it('na chuva, o de fogo só solta fumaça, não acende nada e come sem assar; no seco, tudo volta', () => {
    const p = as('fire', 50);
    p.sky = 'rain';
    p.hour = 20;
    p.begin('breathe');
    let smoke = 0;
    for (let i = 0; i < 60; i++) { p.update(0.05); expect(p.jet).toBeNull(); smoke += p.fx.splice(0).filter((f) => f.kind === 'smoke').length; }
    expect([smoke > 0, p.mark]).toEqual([true, null]);
    until(p, () => p.casual, 10);
    const { food } = p.needs;
    let prep = '', angry = false;
    p.ask('feed');
    until(p, () => { prep = p.meat?.prep || prep; angry ||= p.react?.kind === 'angry'; return p.act === 'lick'; }, 30);
    expect([prep, angry, Math.round(p.needs.food - food)]).toEqual(['', true, BAL.care.food]);
    run(p, 400, 0.1);
    expect(p.fire).toBe(0);
    p.sky = 'clear';
    until(p, () => p.fire > 0, 600);
    expect(p.fire).toBeGreaterThan(0);
  });
  it('um elemento incompleto não compila', () => {
    const { feels, ...rest } = as('ice').variant, { fog, ...eight } = feels;
    // @ts-expect-error falta a reação à neblina
    const missing: Variant = { ...rest, feels: eight };
    const { night, ...noNight } = as('ice').variant;
    // @ts-expect-error falta o que ele faz ao anoitecer
    const dull: Variant = noNight;
    expect([!!fog, night, !!missing, !!dull]).toEqual([true, 'crystal', true, true]);
  });
  it('cada um prepara a carne do seu jeito, com o mesmo ganho', () => {
    const gain: number[] = [];
    for (const [el, prep] of [['normal', 'roast'], ['fire', 'roast'], ['ice', 'freeze'], ['thunder', 'toast'], ['earth', 'herbs']]) {
      const p = as(el, 50);
      p.ask('feed');
      let seen = '';
      until(p, () => { seen = p.meat?.prep || seen; return p.act === 'lick'; }, 30);
      expect([el, seen]).toEqual([el, prep]);
      gain.push(Math.round(p.needs.food));
    }
    expect(new Set(gain).size).toBe(1);
  });
  it('o elétrico acende a fogueira direto na lenha, sem nuvem nem chuva', () => {
    const p = as('thunder');
    p.begin('campfire');
    until(p, () => p.fire > 0, 30);
    expect(p.fire).toBeGreaterThan(0);
    expect([p.cloud, p.weather, p.bolt]).toEqual([null, null, null]);
  });
  it('a neve congela a lagoa, e ele quebra o gelo antes de beber', () => {
    const p = as('ice', 60);
    p.begin('ritual');
    until(p, () => p.iced, 60);
    expect(p.iced).toBe(true);
    const { water } = p.needs;
    p.ask('water');
    until(p, () => !p.iced, 60);
    until(p, () => p.act === 'sit', 20);
    expect(p.needs.water).toBeGreaterThan(water + 30);
    run(p, 20);
    expect(p.iced).toBe(false);
    run(p, 300, 0.1);
    expect([p.pack, p.thawed]).toEqual([0, false]);
  });
  it('fora do banho, ninguém pisa na lagoa: nem ele, nem as visitas, nem o que rola e cai', () => {
    for (const sp of SPECIES) for (const stage of ['baby', 'adult'] as const) for (const w of [210, 400]) {
      const p = new Pet(w, rng(3), T0, sp), bad: string[] = [];
      p.pauseEvery = 50;
      p.life.stage = stage;
      p.life.bornAt = T0 - (stage === 'adult' ? 9 : 0) * DAY;
      p.traveler = true;
      p.album = [{ name: 'A', element: Object.keys(sp.variants)[0], temper: Object.keys(sp.tempers)[0], gen: 1, bornAt: 0, leftAt: 0 } as never];
      for (let i = 0; i < 9 * 3600 * 5; i++) {
        p.hour = 9 + i / 5 / 3600;
        if (i % 20_000 === 0) p.sky = (['clear', 'rain', 'hot', 'snow'] as const)[Math.floor(i / 20_000) % 4];
        if (i % 30_000 === 1000) p.ask((['feed', 'play', 'water', 'pet'] as const)[Math.floor(i / 30_000) % 4]);
        p.update(0.2);
        p.fx.length = 0;
        if (p.y < 0.5 && !['bathe', 'held'].includes(p.act) && p.x > p.dry + 2) bad.push(`${p.act} em ${p.x.toFixed(0)}`);
        for (const b of [p.ball, p.meat, ...p.drops]) if (b && b.x > p.bank + 0.5) bad.push('coisa na água');
        if (p.mouse && p.mouse.x > p.bank + 1) bad.push('ratinho na água');
        for (const v of p.visitors) if (v.y < 1 && v.x > p.shore && v.x < p.width) bad.push('visita na água');
      }
      expect([sp.id, stage, w, [...new Set(bad)].slice(0, 5)]).toEqual([sp.id, stage, w, []]);
    }
  }, 400_000);
  it('se a lagoa congela no meio do banho, ele sai andando', () => {
    for (const sp of SPECIES.filter((x) => x.swims)) {
      const p = new Pet(210, rng(2), T0, sp);
      p.begin('bathe');
      until(p, () => p.act === 'bathe' && p.step === 2, 60);
      p.iced = true;
      until(p, () => p.act !== 'bathe', 30);
      run(p, 0.2);
      expect(p.x).toBeLessThanOrEqual(p.dry + 2);
    }
  });
  it('a chuva de fora também faz poças, fora da lagoa', () => {
    const p = make(90);
    p.sky = 'rain';
    run(p, 180, 0.1);
    expect(p.wet).toBe(1);
    for (const x of p.puddles) expect(x).toBeLessThan(p.shore);
    p.sky = 'clear';
    run(p, 120, 0.1);
    expect(p.wet).toBe(0);
  });
  it('raios nunca vêm perto um do outro', () => {
    const p = as('thunder', 90), at: number[] = [];
    p.sky = 'storm';
    let last: unknown = null;
    for (let i = 0; i < 20_000; i++) { p.update(0.1); p.fx.length = 0; if (p.bolt && p.bolt !== last) at.push(i / 10); last = p.bolt ?? last; }
    expect(at.length).toBeGreaterThan(50);
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(BAL.boltAgain - 0.2);
  });
  it('aproveita o tempo que trouxe, mas nunca durante o foco', () => {
    for (const el of ELEMENTS) {
      const p = as(el, 90), seen = new Set<string>();
      p.begin('ritual');
      for (let i = 0; i < 1700; i++) { p.update(0.1); p.fx.length = 0; seen.add(p.act); }
      expect(seen).toContain('feel');
    }
    const p = as('ice', 90), seen = new Set<string>();
    p.begin('ritual');
    run(p, 8);
    p.startFocus();
    run(p, 8);
    for (let i = 0; i < 1500; i++) { p.update(0.1); seen.add(p.act); }
    for (const a of ['feel', 'sigh', 'ritual']) expect(seen).not.toContain(a);
  });
  it('recarrega no meio do ritual, com a nuvem e com o pote congelado', () => {
    for (const s of [1, 3, 4.5, 30]) {
      const p = as('ice');
      p.begin('ritual');
      run(p, s);
      const q = new Pet(210, rng(5), T0), copy = JSON.parse(JSON.stringify(p.save()));
      q.load(copy);
      expect([q.cloud, q.weather, q.pack, q.iced, q.act]).toEqual([p.cloud, p.weather, p.pack, p.iced, p.act]);
      run(q, 30);
    }
    const old = make();
    old.load({ ...JSON.parse(JSON.stringify(old.save())), weather: { kind: 'snow', t: 50 }, meat: { x: 50, y: 0, vx: 0, vy: 0, cooked: true }, act: 'meat' });
    expect([old.weather!.age, old.meat!.prep]).toEqual([0, 'roast']);
    run(old, 60);
    // Salvo antes desta versão: fogueira acesa, ou no meio de um sopro para o céu.
    for (const was of [{ fire: 300, act: 'cozy', step: 1, pose: 'lie' }, { act: 'breathe', t: 1.5, pose: 'skyward', cloud: { x: 90, size: 0.4, want: 0.8, kind: 'snow' } }, { act: 'splash', pose: 'hop' }]) {
      const p = make(), data = JSON.parse(JSON.stringify(p.save()));
      for (const k of ['lit', 'mark', 'feeling', 'powerWait', 'irked']) delete data[k];
      p.load({ ...data, coins: 9, ...was });
      expect([p.coins, p.lit, p.fire]).toEqual([9, 'fire', was.fire ?? 0]);
      run(p, 60);
      expect(p.cloud).toBeNull();
    }
  });
});

describe('o primeiro de cada espécie', () => {
  it('começa no ovo, com o jeito sorteado, e só nasce com o clique', () => {
    for (const sp of SPECIES) {
      const seen = new Set<string>();
      for (let seed = 1; seed < 40; seed++) {
        const p = new Pet(210, rng(seed * 52_000_003), T0, sp);
        p.startAsEgg();
        const egg = { ...p.egg! }, needs = { ...p.needs };
        seen.add(egg.element);
        expect([p.ask('feed'), p.grab(p.x, 10), p.call(60)]).toEqual(['ignored', false, false]);
        run(p, 60);
        p.away(30 * 3600);
        p.startFocus();
        expect([p.act, p.unborn, p.needs, p.focus, p.egg?.element]).toEqual(['unborn', true, needs, null, egg.element]);
        // Recarregar no ovo continua no ovo.
        const q = new Pet(210, rng(9), T0, sp);
        q.load(JSON.parse(JSON.stringify(p.save())));
        expect([q.act, q.unborn, q.egg?.element]).toEqual(['unborn', true, egg.element]);
        expect(q.touchEgg()).toBe('hatching');
        until(q, () => !q.unborn, 10);
        expect([q.life.element, q.life.temper, q.life.size, q.life.sex, q.life.stage, q.life.gen, q.egg]).toEqual([egg.element, egg.temper, egg.size, egg.sex, 'baby', 1, null]);
        expect(q.life.bornAt).toBeGreaterThan(T0);
        run(q, 10);
        expect(q.ask('feed')).not.toBe('ignored');
      }
      expect(seen.size).toBe(Object.keys(sp.variants).length);
    }
  });
});

describe('colo e chamado', () => {
  it('solta em qualquer altura e lugar, e ele pousa sem saltar', () => {
    for (let i = 0; i < 40; i++) {
      const p = make(95, i + 1), r = rng(i * 7 + 3);
      run(p, r() * 20);
      if (!p.grab(p.x, 10)) continue;
      for (let k = 0; k < 30; k++) { p.drag(r() * 240 - 15, r() * 90); run(p, 0.1); }
      p.drop();
      let last = [p.x, p.y];
      for (let k = 0; k < 200; k++) { p.update(0.05); expect(Math.abs(p.x - last[0]) + Math.abs(p.y - last[1])).toBeLessThan(5); last = [p.x, p.y]; }
      expect(p.y).toBeLessThan(15);
      expect(p.x).toBeGreaterThanOrEqual(16);
    }
  });
  it('na caminha dorme, na lagoa bebe, e sacudir irrita', () => {
    const bed = make(50);
    bed.grab(100, 20);
    for (let i = 0; i < 40; i++) { bed.drag(bed.bedX, 10); run(bed, 0.05); }
    bed.drop();
    until(bed, () => bed.asleep, 10);
    expect(bed.asleep).toBe(true);
    const bowl = make(50);
    bowl.grab(100, 20);
    for (let i = 0; i < 40; i++) { bowl.drag(bowl.pondX, 10); run(bowl, 0.05); }
    bowl.drop();
    until(bowl, () => bowl.act === 'drink', 10);
    expect(bowl.act).toBe('drink');
    const p = make();
    p.grab(100, 20);
    for (let i = 0; i < 40; i++) { p.drag(i % 2 ? 60 : 140, 20); run(p, 0.05); }
    expect(p.patience.stress).toBeGreaterThan(20);
  });
  it('não larga a comida para ir ao colo, nem continua no colo depois de recarregar', () => {
    const p = make(50);
    p.ask('feed');
    run(p, 1);
    expect(p.grab(100, 20)).toBe(false);
    const q = make();
    q.grab(100, 30);
    for (let i = 0; i < 20; i++) { q.drag(100, 30); run(q, 0.05); }
    const back = new Pet(210, rng(), T0);
    back.load(JSON.parse(JSON.stringify(q.save())));
    expect(back.act).toBe('land');
  });
  it('vem quando chamado', () => {
    const p = make();
    expect(p.call(180)).toBe(true);
    until(p, () => p.act === 'come' && p.step === 1, 20);
    // Na lagoa, não entra: para na margem.
    expect(Math.abs(p.x - Math.min(180, p.dry))).toBeLessThan(3);
  });
});

describe('petiscos e tesouro', () => {
  it('cada um tem a sua reação, e insistir irrita', () => {
    const give = (id: string) => { const p = make(60); p.coins = 50; expect(p.giveTreat(id)).toBe('ok'); return p; };
    const chili = give('chili');
    until(chili, () => chili.act === 'breathe', 20);
    expect([chili.act, chili.mega]).toEqual(['breathe', true]);
    const mushroom = give('mushroom');
    run(mushroom, 4);
    expect(mushroom.puffy!.to).not.toBe(1);
    run(mushroom, BAL.mushroomFor);
    expect(mushroom.puffy).toBeNull();
    const bread = give('cheesebread');
    run(bread, 4);
    expect(bread.joyT).toBeGreaterThan(7 * 3600);
    run(bread, 8);
    const { coins } = bread;
    expect(bread.giveTreat('icecream')).toBe('wait');
    expect(bread.coins).toBe(coins);
    expect(bread.patience.stress).toBeGreaterThan(0);
    const poor = make();
    expect(poor.giveTreat('chili')).toBe('short');
  });
  it('o tesouro cresce com as moedas', () => {
    const p = make();
    expect([0, 1, 12, 40, 100, 500].map((c) => { p.coins = c; return p.hoard; })).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe('visitas', () => {
  it('a chance cresce com a família, até o teto', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 20].map((n) => +visitRate(n).toFixed(2))).toEqual([0, 0.25, 0.4, 0.64, 1.02, 1.64, 2.62, 3]);
  });
  it('a frequência média bate com a tabela', () => {
    for (const [n, lo, hi] of [[1, 0.1, 0.45], [4, 0.6, 1.5], [9, 2, 4]] as const) {
      let sum = 0;
      for (const seed of [1, 2, 3, 4]) sum += (week({ seed, setup: (p) => { p.traveler = true; p.album = Array.from({ length: n }, (_, i) => ({ name: 'P' + i, element: 'ice', temper: 'calm', sex: null, gen: i + 1, bornAt: 0, leftAt: 0 })); } }).events.visit ?? 0) / 4;
      expect(sum).toBeGreaterThan(lo);
      expect(sum).toBeLessThan(hi);
    }
  }, 400_000);
  it('chega, fica um pouco e vai embora; o foco a dispensa', () => {
    const p = make(80);
    p.life.bornAt = T0 - 5.1 * DAY;
    p.life.stage = 'teen';
    run(p, 1);
    expect([p.visitors.length, p.traveler]).toEqual([1, true]);
    until(p, () => p.act === 'host' && p.step === 1, 60);
    expect(p.act).toBe('host');
    until(p, () => !p.visitors.length, BAL.visits.last + 40);
    expect(p.visitors.length).toBe(0);
    run(p, 300, 0.1);
    expect(p.visitors.length).toBe(0);
    startVisit(p);
    p.startFocus();
    until(p, () => !p.visitors.length, 20);
    expect(p.visitors.length).toBe(0);
  });
});

describe('visitas que brincam', () => {
  const party = (sp: Species, seed: number, many = 1) => {
    const p = new Pet(BAL.world.w, rng(seed), T0, sp);
    Object.assign(p, { pauseEvery: 0, traveler: true, hour: 12, coinWait: 9e9, sceneWait: 9e9 });
    p.needs = { food: 85, water: 85, energy: 85, fun: 85 };
    p.furnish(['swing', 'fountain', 'toadstool', 'fence', 'windmill']);
    p.album = Array.from({ length: many > 1 ? 5 : 1 }, (_, i) => ({ name: 'P' + i, element: Object.keys(sp.variants)[0], temper: 'calm', sex: null, gen: i + 1, bornAt: 0, leftAt: 0 }));
    p.seen = { x0: 60, x1: 270 };
    p.x = 170; p.begin('rest');
    for (let i = 0; i < 40 && p.visitors.length !== many; i++) { p.visitors = []; startVisit(p); }
    return p;
  };
  const calm = (p: Pet) => { p.needs = { food: 85, water: 85, energy: 85, fun: 85 }; p.sinceCare = 0; p.fx.length = p.events.length = 0; };

  it('fazem três ou quatro coisas juntos, acenam e vão embora, sem pisar na lagoa, atravessar objeto nem saltar', () => {
    const done = new Set<string>();
    for (const sp of SPECIES) for (let seed = 1; seed <= 14; seed++) {
      const p = party(sp, seed, seed % 5 === 0 ? 2 : 1), v = p.visitors[0], plan = [...v.plan], at = new Map(p.visitors.map((g) => [g, { x: g.x, z: g.z, y: g.y }]));
      expect(plan.length, 'o olá e mais três ou quatro').toBeGreaterThanOrEqual(4);
      let waved = false, t = 0, hit = 0, walked = 0;
      for (; t < 420 && p.visitors.length; t += 0.05) {
        calm(p); p.update(0.05);
        if (v.pose === 'wave' && p.pose === 'wave') waved = true;
        for (const g of p.visitors) {
          const was = at.get(g)!;
          expect(Math.hypot(g.x - was.x, g.z - was.z), `${sp.id} ${seed}: ${p.act} ${v.plan[0]}`).toBeLessThan(2);
          expect(Math.abs(g.y - was.y)).toBeLessThan(3);
          if (g.y < 1 && g.x < p.width) expect(g.x, `${sp.id} ${seed}`).toBeLessThan(p.shore);
          if (g.pose === 'walk' && g.task) { walked++; if (p.yard.some((o) => { const it = ITEMS.find((i) => i.id === o.id)!, [w, d] = it.base ?? [16, 8]; return !it.loose && it.spot === 'land' && Math.abs(g.x - o.x) < w / 2 && Math.abs(g.z - o.z) < d / 2; })) hit++; }
          Object.assign(was, { x: g.x, z: g.z, y: g.y });
        }
        expect(p.x).toBeLessThanOrEqual(p.dry + 1);
      }
      expect([p.visitors.length, waved], `${sp.id} ${seed}`).toEqual([0, true]);
      expect(t, 'não se demora demais').toBeLessThan(330);
      expect(hit / Math.max(1, walked), `${sp.id} ${seed} ${plan}`).toBeLessThan(0.02);
      for (const m of plan) done.add(m);
    }
    expect([...done].sort()).toEqual(['catch', 'chat', 'drink', 'hello', 'nap', 'stroll', 'toy', 'view']);
  }, 60_000);
  it('você vem primeiro: ele atende, e depois retomam de onde pararam; o foco dispensa a visita com calma', () => {
    for (const sp of SPECIES) {
      const p = party(sp, 3), v = p.visitors[0];
      until(p, () => p.act === 'host' && v.plan[0] !== 'hello', 60);
      const left = v.plan.length;
      p.needs.food = 40;
      expect(['ok', 'queued']).toContain(p.ask('feed'));
      until(p, () => p.serving === 'feed', 10);
      expect(p.act).toBe('meat');
      until(p, () => p.act === 'host', 60);
      expect(v.plan.length).toBeLessThanOrEqual(left);
      expect(v.plan.length).toBeGreaterThan(0);
      p.startFocus();
      const x = v.x;
      run(p, 0.05);
      expect(Math.abs(v.x - x)).toBeLessThan(2);
      until(p, () => !p.visitors.length, 40);
      expect(p.visitors.length).toBe(0);
    }
  });
  it('brincar e cochilar juntos entram no álbum', () => {
    const p = party(dragon, 1), v = p.visitors[0];
    v.plan = ['hello', 'catch', 'nap'];
    until(p, () => !p.visitors.length, 400);
    expect(['moments:play', 'moments:nap'].every((s) => s in p.stamps)).toBe(true);
  });
});

describe('tempo lá fora', () => {
  it('imaginário: fixo para cada data, variado e mais chuvoso no verão', () => {
    const days = (m: number) => Array.from({ length: 28 }, (_, d) => [9, 11, 13, 15, 17].map((h) => imagined(new Date(2026, m, d + 1, h)))).flat();
    expect(days(0)).toEqual(days(0));
    const wet = (m: number) => days(m).filter(isWet).length;
    expect(wet(0) + wet(1) + wet(11)).toBeGreaterThan(wet(5) + wet(6) + wet(7));
    const all = new Set(Array.from({ length: 12 }, (_, m) => [7, 9, 15].flatMap((h) => Array.from({ length: 28 }, (_, d) => imagined(new Date(2026, m, d + 1, h))))).flat());
    for (const s of SKIES) expect(all).toContain(s);
  });
  it('cidade: uma consulta por hora, só se ligada, e falha volta ao imaginário', async () => {
    let calls = 0, answer: 'rain' | null = 'rain';
    const w = new CityWeather(async () => { calls++; return answer && { sky: answer, from: 0, ahead: '' }; }), c = CITIES.find((x) => x.id === 'brasilia-df')!;
    for (let i = 0; i < 100; i++) expect(w.now(undefined, i * HOUR)).toBeNull();
    expect(calls).toBe(0);
    w.now(c, 0);
    await Promise.resolve();
    for (let t = 0; t < HOUR; t += 1000) expect(w.now(c, t)).toBe('rain');
    expect(calls).toBe(1);
    // Sem resposta, vale a última por umas horas e, sem previsão guardada, o de costume: nunca o imaginário.
    answer = null;
    w.now(c, HOUR);
    await Promise.resolve();
    await Promise.resolve();
    expect([w.now(c, HOUR + 1), w.source, calls]).toEqual(['rain', 'read', 2]);
    expect([w.now(c, FRESH + 1), w.source]).toEqual([usual(c, FRESH + 1), 'usual']);
    expect([0, 3, 45, 53, 63, 81, 95].map((k) => fromCode(k, 5))).toEqual(['clear', 'cloudy', 'fog', 'drizzle', 'rain', 'rain', 'storm']);
    expect(fromCode(1, 40)).toBe('wind');
    expect([fromCode(0, 5, 'hot'), fromCode(3, 5, 'cold'), fromCode(73, 5, 'hot'), fromCode(61, 5, 'hot'), fromCode(1, 40, 'hot')]).toEqual(['hot', 'cold', 'snow', 'rain', 'wind']);
    // Calor e frio pelo normal de cada cidade no mês: o mesmo dia de 32 °C é onda de calor em Curitiba, e não em Manaus.
    const day = (city: string, month: number, max: number, min: number) => heatOf({ city, month, max, min, now: 25 });
    expect([day('belo-horizonte-mg', 11, 34, 21), day('belo-horizonte-mg', 11, 29, 19), day('curitiba-pr', 11, 32, 18), day('manaus-am', 11, 32, 24), day('belo-horizonte-mg', 6, 22, 8), day('manaus-am', 6, 30, 23)]).toEqual(['hot', null, 'hot', null, 'cold', null]);
    // Sem o normal ou sem a máxima do dia, vale a temperatura de agora.
    expect([heatOf({ now: 33 }), heatOf({ now: 9 }), heatOf({ now: 22 }), heatOf({ city: 'belo-horizonte-mg', month: 11, now: 33 }), heatOf({})]).toEqual(['hot', 'cold', null, 'hot', null]);
    for (const x of CITIES) expect(NORMALS[x.id]?.map((a) => a.length), x.id).toEqual([12, 12]);
    expect(skyUrl(CITIES[0])).toMatch(/current=weather_code,wind_speed_10m,temperature_2m&hourly=weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7$/);
    for (const x of CITIES) expect(x.lat > -34 && x.lat < 6 && x.lon > -75 && x.lon < -34 && !!x.name).toBe(true);
    expect(new Set(CITIES.map((x) => x.id)).size).toBe(CITIES.length);
  });
});

describe('tempo da cidade ao abrir', () => {
  const bh = CITIES.find((x) => x.id === 'belo-horizonte-mg')!, other = CITIES.find((x) => x.id === 'curitiba-pr')!;
  const wait = async () => { for (let i = 0; i < 4; i++) await Promise.resolve(); };
  const D0 = new Date(2027, 0, 6, 0).getTime(), at = (h: number) => D0 + h * HOUR;
  /** Lida às 10 h: sol agora, e a previsão de chuva das 14 às 17 h, hoje e amanhã. */
  const rainy = Array.from({ length: 48 }, (_, i) => SKIES.indexOf(i % 24 >= 14 && i % 24 < 17 ? 'rain' : 'clear')).join('');
  const saved: Reading = { city: bh.id, at: at(10), sky: 'clear', from: D0, ahead: rainy };
  const never = () => new Promise<Answer | null>(() => {});
  it('três horas com o tempo lido, depois a previsão que veio com ele, e por fim o de costume', () => {
    const w = new CityWeather(never, saved), seen = (h: number) => [w.now(bh, at(h)), w.source];
    expect([10, 12.9].map(seen)).toEqual([['clear', 'read'], ['clear', 'read']]);
    expect([13.5, 15, 18, 24 + 9, 24 + 14].map(seen)).toEqual([['clear', 'ahead'], ['rain', 'ahead'], ['clear', 'ahead'], ['clear', 'ahead'], ['rain', 'ahead']]);
    expect(seen(49)).toEqual([usual(bh, at(49)), 'usual']);
    // De outra cidade, nada disso vale; sem cidade, quem responde é o imaginário.
    expect(new CityWeather(never, saved).now(other, at(15))).toBe(usual(other, at(15)));
    expect(new CityWeather(never, saved).now(undefined, at(15))).toBeNull();
  });
  it('chuva só prevista não dá figurinha; lida, dá', () => {
    for (const certain of [false, true]) {
      const p = make(80);
      p.sky = 'rain';
      p.certain = certain;
      for (let i = 0; i < 600; i++) { p.update(0.1); p.fx.length = 0; }
      expect('sky:rain' in p.stamps).toBe(certain);
    }
  });
  it('reabrir na mesma hora já traz o tempo guardado, sem outra consulta', async () => {
    let calls = 0, kept: Reading | null = null;
    const get = async (): Promise<Answer> => { calls++; return { sky: 'hot', from: D0, ahead: rainy }; }, open = (r: Reading | null) => new CityWeather(get, r, (x) => (kept = x));
    open(null).now(bh, at(10));
    await wait();
    expect([kept, calls]).toEqual([{ ...saved, sky: 'hot' }, 1]);
    expect([open(kept).now(bh, at(10.5)), calls]).toEqual(['hot', 1]);
    // Passada a hora, já abre com o último e pergunta de novo.
    expect([open(kept).now(bh, at(11)), calls]).toEqual(['hot', 2]);
  });
  it('entende a resposta com fuso, vento e calor de cada dia, e aguenta uma pela metade ou estragada', () => {
    const hours = Array.from({ length: 48 }, (_, i) => i), json = {
      utc_offset_seconds: -10800, current: { weather_code: 0, wind_speed_10m: 3, temperature_2m: 25 },
      hourly: { time: ['2027-01-06T00:00'], weather_code: hours.map((i) => (i === 15 ? 95 : i === 16 ? null : 1)), wind_speed_10m: hours.map((i) => (i === 20 ? 40 : 5)) },
      daily: { time: ['2027-01-06', '2027-01-07'], temperature_2m_max: [27, 34], temperature_2m_min: [19, 21] },
    };
    const a = read(bh, json)!, sky = (i: number) => SKIES[Number(a.ahead[i])];
    expect([a.sky, a.from, a.ahead.length]).toEqual(['clear', Date.UTC(2027, 0, 6, 3), 48]);
    expect([sky(9), sky(15), sky(16), sky(20), sky(24 + 9)]).toEqual(['clear', 'storm', undefined, 'wind', 'hot']);
    expect(read(bh, { ...json, hourly: undefined })).toEqual({ sky: 'clear', from: 0, ahead: '' });
    expect([read(bh, {}), read(bh, null), read(bh, { current: {} })]).toEqual([null, null, null]);
    expect(readingFrom(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
    expect(readingFrom({ ...saved, ahead: 'xx' })).toEqual({ ...saved, from: 0, ahead: '' });
    for (const bad of [null, {}, 'x', { ...saved, sky: 'lava' }, { ...saved, at: 'ontem' }]) expect(readingFrom(bad)).toBeNull();
  });
  it('toda cidade tem o céu de costume de cada mês', () => { for (const c of CITIES) expect(USUAL[c.id], c.id).toMatch(/^[an]{12}$/); });
});

describe('outras espécies', () => {
  /** Uma espécie mínima, que só existe aqui. */
  const blob: Species = {
    id: 'blob', name: 'Bolota', about: 'Rola.', stages: { baby: 'gota', teen: 'poça', adult: 'lago' },
    build: { baby: { reach: 8, mouth: 8, tall: 16, stretch: 9 }, teen: { reach: 10, mouth: 10, tall: 20, stretch: 11 }, adult: { reach: 12, mouth: 12, tall: 24, stretch: 13 } }, nap: 0,
    variants: { azul: { name: 'Azul', breath: 'frost', might: 1, needsDry: false, power: 'snow', night: 'glow', meal: 'freeze', feels: Object.fromEntries(CLIMATES.map((c) => [c, { like: 0, steps: [['look', 2]] }])) as unknown as Variant['feels'], swap: {}, marks: [], rares: { albino: {}, shiny: {} } } }, tempers: { zen: { name: 'zen', face: 'head', touch: { best: 'head', worst: null, after: 'sit' }, idles: ['still'], food: 1, energy: 1, fun: 1, patience: 1, likes: {}, swing: 1, cares: { food: 1, water: 1, energy: 1, fun: 1, treats: 1 } } },
    force: { baby: 1, teen: 1, adult: 1 }, first: { element: 'azul', temper: 'zen' }, sizes: [1],
    moves: 'fly', holds: true, swims: false, family: 'egg', diet: 'hunt', habits: [], food: 'thing/meat-raw', dens: [{ name: 'Gota', light: null }, { name: 'Poça', light: null }, { name: 'Lago', light: null }], say: {}, places: ['no lago'],
  };
  it('vive um dia, cresce e deixa filhote sem nada de dragão', () => {
    const p = make(60, 4, blob), seen = new Set<string>();
    for (let i = 0; i < 9 * 3600 * 5; i++) { p.hour = 9 + i / 5 / 3600; p.update(0.2); p.fx.length = 0; seen.add(p.act); }
    for (const a of ['hunt', 'drink', 'express', 'sit', 'feel', 'campfire']) expect(seen).toContain(a);
    expect(p.lit).toBe('glow');
    p.life.bornAt = p.now - 16 * DAY;
    p.away(4 * 3600);
    p.touchEgg();
    until(p, () => p.life.gen === 2, 90);
    expect(p.life).toMatchObject({ gen: 2, element: 'azul', temper: 'zen' });
  });
  it('quem anda e não sopra: nunca sai do chão, não sopra, não muda o tempo e pasta', () => {
    const hate = Object.fromEntries(CLIMATES.map((c) => [c, { like: -1, steps: [['look', 2]] }])) as unknown as Variant['feels'];
    const walker: Species = {
      ...blob, id: 'pe', moves: 'walk', diet: 'graze', food: 'thing/grass',
      variants: { azul: { ...blob.variants.azul, breath: null, power: null, night: null, meal: null, feels: hate } },
    };
    const p = make(60, 5, walker), seen = new Set<string>();
    p.sky = 'rain';
    for (let i = 0; i < 9 * 3600 * 5; i++) {
      p.hour = 9 + i / 5 / 3600;
      if (i === 100) p.ask('feed');
      if (i === 20000) { p.patience.fury = true; p.leave(); }
      p.update(0.2);
      p.fx.length = 0;
      seen.add(p.act);
      if (p.act !== 'held' && p.act !== 'land') expect(p.y).toBe(0);
      expect(p.jet).toBeNull();
    }
    for (const a of ['graze', 'meat', 'scorch', 'feel']) expect(seen).toContain(a);
    for (const a of ['ritual', 'campfire', 'hunt', 'glide', 'breathe', 'smoke', 'sneeze']) expect(seen).not.toContain(a);
    expect(p.weather).toBeNull();
    // A visita chega andando.
    startVisit(p);
    expect([p.visitors[0].y, p.visitors[0].pose]).toEqual([0, 'walk']);
  });
  it('casal: a pretendente chega, só o clique forma o casal, o ninho espera, e os dois partem juntos', () => {
    const duo: Species = { ...blob, id: 'duo', family: 'pair', moves: 'walk' };
    for (const sex of ['m', 'f'] as const) {
      const p = make(80, 3, duo);
      expect(['m', 'f']).toContain(p.life.sex);
      p.life.sex = sex;
      p.hour = 10;
      p.life.bornAt = p.now - 16 * DAY;
      p.life.stage = 'adult';
      run(p, 2);
      const v = p.suitor!;
      expect(v.life.sex).toBe(sex === 'm' ? 'f' : 'm');
      // Sem o clique, nada acontece.
      run(p, 120);
      expect([p.egg, p.suitor]).toEqual([null, v]);
      expect(p.court()).toBe(true);
      until(p, () => !!p.egg, 60);
      expect(p.events).toContain('paired');
      // Quem gesta é a fêmea: se o pet é macho, a parceira fica no ninho.
      expect(p.egg!.mate).toMatchObject({ here: sex === 'm', sex: v.life.sex });
      expect(p.expecting).toBe(sex === 'f');
      const q = new Pet(210, rng(9), p.now, duo);
      q.load(JSON.parse(JSON.stringify(p.save())));
      expect([q.life.sex, q.egg?.mate?.here, q.egg?.mate?.sex]).toEqual([sex, sex === 'm', v.life.sex]);
      p.now += 4 * 3_600_000;
      run(p, 60);
      expect([p.eggReady, p.life.gen]).toEqual([true, 1]);
      expect(p.touchEgg()).toBe('hatching');
      until(p, () => p.life.gen === 2, 120);
      expect(p.life.gen).toBe(2);
      expect(p.album[0]).toMatchObject({ sex, mate: { element: 'azul' } });
      expect(['m', 'f']).toContain(p.life.sex);
      expect(p.egg).toBeNull();
    }
  });
  it('sem par, sem sexo; e os textos escolhem ele ou ela sem deixar marcas', () => {
    expect(make().life.sex).toBeNull();
    expect(fit('{Ele|Ela} está cansad{o|a}.', 'f')).toBe('Ela está cansada.');
    expect(fit('{Ele|Ela} está cansad{o|a}.', null)).toBe('Ele está cansado.');
    const all = (o: unknown): string[] => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(all) : []);
    for (const s of [...all(TXT), TXT.seen('Pingo', 'no lago')]) for (const sex of ['m', 'f', null] as const) expect(fit(s, sex)).not.toMatch(/[{}|]/);
  });
  it('trocar e voltar mantém cada vida', () => {
    const m = new Map<string, string>(), store: Store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
    const a = make(60), b = make(60, 2, blob);
    a.life.name = 'Brasa';
    a.coins = 12;
    b.life.name = 'Pingo';
    new Save(store).write('blob', { dragon: a.save(), blob: b.save() }, null);
    const got = new Save(store).read()!;
    expect(got.active).toBe('blob');
    const a2 = new Pet(210, rng(), T0), b2 = new Pet(210, rng(), T0, blob);
    a2.load(got.pets.dragon);
    b2.load(got.pets.blob);
    expect([a2.life.name, a2.coins, b2.life.name]).toEqual(['Brasa', 12, 'Pingo']);
  });
  it('cópias de segurança da versão 2 continuam abrindo', () => {
    const v2 = pack({ v: 2, n: 7, pet: { coins: 31 }, prefs: { big: true } } as never);
    expect(unpack(v2)).toEqual({ v: 3, n: 7, active: 'dragon', pets: { dragon: { coins: 31 } }, prefs: { big: true } });
  });
  it('nada fora de src/species depende do dragão nem da capivara', () => {
    const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]));
    const bad = files('src').filter((f) => !/[\\/]species[\\/]/.test(f) && /species\/(dragon|capybara|dog)|from '[^']*(dragon|capybara|dog)/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});

describe('resposta ao toque', () => {
  const near = (sp: Species, temper: string, love: number, seed = 1) => { const p = make(80, seed, sp); p.life.temper = temper; p.love = love; p.begin('rest'); return p; };
  it('cada parte tem a sua resposta, e cada temperamento, a dele', () => {
    for (const sp of SPECIES) {
      const all = Object.keys(sp.tempers).map((t) => { const p = near(sp, t, 80), list = PARTS.map((part) => answer(p, part).map(([pose]) => pose).join()); expect(new Set(list).size, `${sp.id} ${t}`).toBe(4); return list.join('|'); });
      expect(new Set(all).size, sp.id).toBe(all.length);
    }
  });
  it('com pouco afeto ele estranha, menos onde mais gosta; com confiança, vira a barriga', () => {
    const p = near(dragon, 'calm', 10);
    expect(answer(p, 'belly')[0][0]).toBe('startle');
    expect(answer(p, 'head')[0][0]).toBe('nuzzle');
    p.love = 80;
    expect(answer(p, 'belly')[0][0]).toBe('roll');
    // O esquentado não quer a mão na barriga: avisa, sem brigar, e continua sendo carinho.
    const q = near(dragon, 'hot', 60), before = q.love;
    q.ask('pet', undefined, 'belly');
    expect(q.reply.map(([pose]) => pose)).toEqual(['startle', 'angry']);
    expect([q.love > before, q.patience.stress]).toEqual([true, 0]);
  });
  it('a resposta acontece inteira, no lugar, e o ganho é o mesmo em toda parte', () => {
    for (const sp of SPECIES) for (const stage of ['baby', 'adult'] as const) {
      const got = PARTS.map((part) => {
        const p = near(sp, 'calm', 60), x = p.x, coins = p.coins, seen: string[] = [];
        p.life.stage = stage;
        p.ask('pet', undefined, part);
        const want = p.reply.map(([pose]) => pose), love = p.love;
        until(p, () => { if (p.act === 'pet' && seen.at(-1) !== p.pose) seen.push(p.pose); return p.act !== 'pet'; }, 12);
        expect(seen, `${sp.id} ${stage} ${part}`).toEqual(want);
        expect([p.x, p.y]).toEqual([x, 0]);
        return [love.toFixed(2), p.coins - coins].join();
      });
      expect(new Set(got).size).toBe(1);
    }
  });
  it('insistir continua irritando, e dormindo ele só se ajeita', () => {
    const p = near(dragon, 'calm', 80), got = [];
    for (let i = 0; i < 6; i++) { got.push(p.ask('pet', undefined, 'back')); run(p, 0.6); }
    expect(got.slice(0, 3)).toEqual(['ok', 'ok', 'ok']);
    expect(got).toContain('tooMuch');
    const s = near(capybara, 'calm', 80);
    s.begin('sleep'); until(s, () => s.asleep, 60);
    s.ask('pet', undefined, 'head');
    run(s, 1);
    expect([s.asleep, s.react?.kind]).toEqual([true, 'wag']);
  });
  it('a bolinha vai com a força do gesto, também para o fundo, e nunca sai do quintal', () => {
    for (const [vx, vy] of [[90, 60], [-90, 60], [500, 900], [-500, -900], [0, 0]]) {
      const p = make(60, 3); p.x = 100; p.ask('play'); until(p, () => p.act === 'ball' && p.t > 0.2, 5);
      const b = p.ball!;
      expect(p.holdBall(b.x + 80, b.y + b.z, true)).toBe(false);
      expect(p.holdBall(b.x, b.y + b.z + 5, true)).toBe(true);
      p.holdBall(120, 30);
      const x = b.x, z = b.z;
      run(p, 1.5);
      expect([b.x, p.pose, p.act]).toEqual([x, 'bow', 'ball']);
      p.flingBall(vx, vy);
      run(p, 0.3);
      if (vx) expect(Math.sign(b.x - x)).toBe(Math.sign(vx));
      if (vy > 0) expect(b.z).toBeGreaterThan(z);
      for (let i = 0; i < 400; i++) { run(p, 0.05); expect(b.z).toBeGreaterThanOrEqual(0); expect(b.z).toBeLessThanOrEqual(40); expect(b.x).toBeLessThanOrEqual(p.bank); }
      expect(p.act).not.toBe('ball');
    }
  });
});

describe('estações', () => {
  const at = (month: number, day = 20, hour = 10) => new Date(2026, month, day, hour).getTime();
  const yard = (sp: Species, month: number, hour: number, seed = 3) => { const p = new Pet(BAL.world.w, rng(seed), at(month), sp); Object.assign(p, { pauseEvery: 0, traveler: true, hour, coinWait: 9e9, sceneWait: 9e9, fireWait: 9e9 }); p.needs = { food: 85, water: 85, energy: 85, fun: 85 }; p.x = 200; return p; };

  it('seguem o hemisfério sul, e uma entra no lugar da outra aos poucos, planta por planta', () => {
    expect([0, 3, 6, 9].map((m) => seasonAt(new Date(2026, m, 20)).now)).toEqual(['summer', 'autumn', 'winter', 'spring']);
    // No dia 1º de março, quase tudo ainda é verão; no dia 12, tudo é outono; no meio, um pouco de cada.
    const share = (day: number) => Array.from({ length: 60 }, (_, i) => turned(seasonAt(new Date(2026, 2, day)), i)).filter((s) => s === 'autumn').length / 60;
    expect(share(1)).toBeLessThan(0.2);
    expect(share(6)).toBeGreaterThan(0.3);
    expect(share(6)).toBeLessThan(0.7);
    expect(share(12)).toBe(1);
    // Quem virou não volta atrás.
    for (let i = 0; i < 40; i++) { let was = false; for (let d = 1; d <= 12; d++) { const now = turned(seasonAt(new Date(2026, 2, d)), i) === 'autumn'; expect(was && !now).toBe(false); was = now; } }
  });
  it('ele nota cada estação: brinca nas folhas, cheira as flores, segue o vaga-lume e estranha a geada', () => {
    for (const sp of SPECIES) for (const [month, hour, stamp] of [[0, 17.6, 'summer'], [3, 11, 'autumn'], [6, 8, 'winter'], [9, 11, 'blossom']] as const) {
      const p = yard(sp, month, hour);
      p.furnish(['tree', 'fence', 'fountain']);
      expect(seasonal(p), `${sp.id} ${stamp}`).toBe(true);
      p.begin('season');
      let leaves = 0;
      until(p, () => p.act === 'season' && p.step === 1, 60);
      for (let i = 0; i < 400 && p.act === 'season'; i++) { p.update(0.05); leaves += p.fx.filter((f) => f.kind === 'leaf').length; p.fx.length = 0; }
      expect(p.stamps, `${sp.id} ${stamp}`).toHaveProperty(`sky:${stamp}`);
      expect([p.act === 'season', p.y]).toEqual([false, 0]);
      expect(leaves > 10).toBe(stamp === 'autumn');
      if (stamp === 'autumn') expect(p.kicked).toBeGreaterThan(0.5);
    }
  });
  it('só acontece quando há o que ver: nada com chuva, neve, à noite, ou fora de hora', () => {
    const p = yard(dragon, 3, 11);
    p.sky = 'rain'; expect(seasonal(p)).toBe(false);
    p.sky = 'clear'; p.pack = 0.5; expect(seasonal(p)).toBe(false);
    p.pack = 0; p.hour = 22; expect(seasonal(p)).toBe(false);
    const w = yard(dragon, 6, 14); expect(seasonal(w)).toBe(false);
  });
  it('em uma semana de cada estação, aparece algumas vezes por dia, sem dominar o dia', () => {
    for (const month of [0, 3, 6, 9]) {
      const w = week({ month, days: 3 });
      expect(w.starts.season ?? 0, `mês ${month + 1}`).toBeGreaterThan(0.3);
      expect(w.act.season ?? 0, `mês ${month + 1}`).toBeLessThan(0.05);
    }
  });
});

describe('parado', () => {
  it('há muitos jeitos de ficar parado: nenhum toma o dia, nenhum se repete em seguida, e todos aparecem', () => {
    const seen = new Set<string>();
    for (const sp of SPECIES) for (const temper of Object.keys(sp.tempers)) {
      const w = week({ sp, temper, days: 2, month: temper === 'calm' ? 0 : 5, setup: (p) => { p.furnish(['tree', 'fountain']); } });
      const [top, most] = Object.entries(w.idle).sort((a, b) => b[1] - a[1])[0];
      expect(most, `${sp.id} ${temper}: ${top}`).toBeLessThan(0.15);
      expect(Object.keys(w.idle).length, `${sp.id} ${temper}`).toBeGreaterThan(7);
      // O jeito do temperamento aparece mais nele do que em qualquer outro.
      expect(sp.tempers[temper].idles.some((k) => (w.idle[k] ?? 0) > 0.02), `${sp.id} ${temper}`).toBe(true);
      for (const k of Object.keys(w.idle)) seen.add(k);
    }
    expect(Object.keys(STILLS).filter((k) => !seen.has(k))).toEqual([]);
    const p = make(80);
    let last = '';
    for (let i = 0; i < 60; i++) { p.begin('rest'); expect(p.still).not.toBe(last); last = p.still; }
  });
  it('triste ou com fome, só fica nos jeitos quietos', () => {
    const p = make(80);
    p.needs.food = 5;
    for (let i = 0; i < 60; i++) { p.begin('rest'); expect(STILLS[p.still].low, p.still).toBe(true); }
  });
  it('o cursor desperta a curiosidade às vezes, por pouco tempo, sem tirá-lo do lugar', () => {
    let looked = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const p = make(85, seed);
      p.x = 100; p.begin('rest'); p.wait = 999; p.still = 'stand';
      p.glimpse(140, 30);
      if (p.gaze) { looked++; expect(p.gaze.ahead).toBe(40 * p.facing); }
      const x = p.x;
      run(p, 9, 0.1);
      expect(p.gaze).toBeNull();
      // Logo depois, ele não liga mais.
      p.glimpse(60, 30);
      expect([p.gaze, p.x]).toEqual([null, x]);
    }
    expect(looked).toBeGreaterThan(10);
    expect(looked).toBeLessThan(30);
  });
});

describe('quintal em três dimensões', () => {
  const yard = (sp: Species) => { const p = new Pet(BAL.world.w, rng(5), T0, sp); p.needs = { food: 80, water: 80, energy: 80, fun: 80 }; p.pauseEvery = 0; p.traveler = true; p.coinWait = 9e9; p.hour = 12; return p; };
  const inside = (p: Pet) => p.yard.some((o) => { const it = ITEMS.find((i) => i.id === o.id)!, [w, d] = it.base ?? [16, 8]; return !it.loose && it.spot === 'land' && Math.abs(p.x - o.x) < w / 2 && Math.abs(p.z - o.z) < d / 2; });

  it('andando para o fundo fica de costas, voltando fica de frente, e de lado, de perfil', () => {
    for (const sp of SPECIES) {
      const p = yard(sp), way = (x: number, z: number) => { p.begin('walk'); p.target = x; p.tz = z; run(p, 0.8); return p.way; };
      p.x = 200; p.z = 2;
      expect(way(204, 38), sp.id).toBe(1);
      until(p, () => p.act !== 'walk');
      expect(p.way, 'parado, volta ao perfil').toBe(0);
      p.x = 200; p.z = 38;
      expect(way(196, 2), sp.id).toBe(-1);
      until(p, () => p.act !== 'walk');
      p.x = 200; p.z = 20;
      expect(way(280, 26), sp.id).toBe(0);
    }
  });
  it('contorna os objetos em vez de atravessar, e sempre chega', () => {
    for (const sp of SPECIES) {
      const p = yard(sp);
      p.furnish(['fence', 'castle', 'fountain', 'toadstool', 'tree', 'rock']);
      expect(p.yard.length).toBe(6);
      const o = p.yard.find((i) => i.id === 'fence')!;
      let hit = 0, steps = 0;
      for (const [x0, z0, x1, z1] of [[o.x - 70, o.z, o.x + 70, o.z], [o.x, Math.max(0, o.z - 10), o.x + 4, Math.min(40, o.z + 12)], [90, 38, 340, 4], [340, 38, 90, 2]]) {
        p.x = Math.min(p.dry, Math.max(20, x0)); p.z = z0; p.y = 0; p.v = 0;
        p.begin('walk'); p.target = Math.min(p.dry, Math.max(20, x1)); p.tz = z1;
        const to = p.target, freed = !inside(p);
        for (let t = 0; t < 40 && p.act === 'walk'; t += 0.05) { p.update(0.05); p.fx.length = 0; steps++; if (freed && inside(p) && p.act === 'walk') hit++; }
        expect(Math.abs(p.x - to), `${sp.id} chega`).toBeLessThan(3);
      }
      // Quem já sai ou chega encostado em um objeto pode tocar nele; no meio do caminho, não.
      expect(hit / steps, sp.id).toBeLessThan(0.03);
    }
  });
  it('freia antes de virar em volta de um objeto, sem parar de uma vez', () => {
    // Dias em que ele parava de repente em um canto, brincando com a bolinha.
    for (const [id, seed, stage] of [['capybara', 61, 'baby'], ['capybara', 178, 'baby'], ['dragon', 59, 'baby'], ['dragon', 17, 'teen'], ['dragon', 17, 'adult'], ['capybara', 17, 'teen']] as const) {
      const p = new Pet(BAL.world.w, rng(seed), T0, SPECIES.find((s) => s.id === id)!), dt = 1 / 20;
      Object.assign(p, { pauseEvery: 0, traveler: true, hour: 12, coinWait: 9e9 });
      p.furnish(['swing', 'fountain', 'rug', 'boat', 'toadstool']);
      p.life.stage = stage; p.life.bornAt = p.now - { baby: 0.1, teen: 3, adult: 9 }[stage] * DAY;
      p.begin('rest');
      let x = p.x, v0 = 0, y0 = 0, worst = 0;
      for (let i = 0; i < 20 * 60 * 25; i++) {
        if (i % 400 === 0) { p.needs = { food: 85, water: 85, energy: 85, fun: i % 1200 ? 85 : 20 }; p.sinceCare = 0; p.must = []; p.queue = null; if (i % 2000 === 0) p.needs.food = 20; if (i % 2800 === 0) p.needs.water = 20; if (i % 1600 === 800) p.sceneWait = 0; }
        p.seen = { x0: Math.max(0, Math.min(210, p.x - 105)), x1: Math.max(210, Math.min(420, p.x + 105)) };
        p.update(dt); p.fx.length = p.events.length = 0;
        const v = (p.x - x) / dt;
        if (p.y === 0 && y0 === 0) worst = Math.max(worst, Math.abs(v - v0));
        v0 = v; x = p.x; y0 = p.y;
      }
      expect(worst, `${id} ${seed}`).toBeLessThan(24);
    }
  });
  it('passeia pela profundidade toda, e não só para os lados', () => {
    for (const sp of SPECIES) {
      const p = yard(sp);
      let away = 0, toward = 0, lo = 99, hi = 0;
      for (let i = 0; i < 25; i++) { p.begin('walk'); until(p, () => { if (p.way > 0) away++; if (p.way < 0) toward++; lo = Math.min(lo, p.z); hi = Math.max(hi, p.z); return p.act !== 'walk'; }, 40); }
      expect([away > 20, toward > 20, lo < 10, hi > 30], sp.id).toEqual([true, true, true, true]);
    }
  });
  it('entra em casa pela porta, de costas, se vira lá dentro, e cada moradia e caminha tem o seu jeito', () => {
    for (const sp of SPECIES) {
      const seen = new Set<string>();
      for (const [den, bed] of [['', ''], ['', 'bed-leaf'], ['', 'bed-cushion'], ['', 'bed-cloud'], ['den-1', ''], ['den-2', ''], ['den-3', '']]) {
        const p = yard(sp), poses: string[] = [];
        p.decor = { ...(den ? { den } : {}), ...(bed ? { bed } : {}) };
        p.x = 150; p.z = 8; p.begin('sleep');
        until(p, () => { const k = p.way > 0 ? 'entra' : p.pose; if (poses.at(-1) !== k) poses.push(k); return p.asleep; }, 40);
        expect(p.asleep, `${sp.id} ${den} ${bed}`).toBe(true);
        expect(p.y).toBe(0);
        if (den) { expect(poses).toContain('entra'); expect(poses.indexOf('front')).toBeGreaterThan(poses.indexOf('entra')); expect(p.indoors).toBe(true); }
        seen.add(poses.filter((k) => k !== 'walk' && k !== 'run').join());
      }
      expect(seen.size, sp.id).toBe(7);
    }
  });
  it('a caminha cresce com ele: ele se deita no meio, e nada novo é posto em cima dela nem do tesouro', () => {
    for (const sp of SPECIES) {
      let last = 0;
      for (const stage of ['baby', 'teen', 'adult'] as const) {
        const p = yard(sp), [w] = BAL.bed[stage];
        p.life.stage = stage; p.x = 150; p.z = 8; p.begin('sleep');
        until(p, () => p.asleep, 40);
        expect(Math.abs(p.x + p.reach * sp.nap - (BAL.bed.left + w / 2)), `${sp.id} ${stage}`).toBeLessThan(2.5);
        expect(w).toBeGreaterThan(last);
        // O tesouro começa onde a caminha termina, com pouca sobreposição.
        expect(p.hoardX - 20).toBeGreaterThan(BAL.bed.left + w - 8);
        last = w;
        for (const id of ['rock', 'lantern', 'toadstool']) { expect(fits(p, id, 72, 20)).toBe(false); expect(fits(p, id, 96, 16)).toBe(false); }
      }
    }
  });
  it('bebe em goles: baixa a cabeça, ergue para engolir e bebe de novo', () => {
    for (const sp of SPECIES) {
      const p = yard(sp), poses: string[] = [];
      p.needs.water = 30; p.x = 300; p.begin('drink');
      until(p, () => { if (p.act === 'drink' && p.step === 1 && poses.at(-1) !== p.pose) poses.push(p.pose); return p.act !== 'drink'; }, 40);
      expect(poses.filter((k) => k !== 'walk' && k !== 'run'), sp.id).toEqual(['drink', 'gulp', 'drink', 'gulp']);
      expect(p.needs.water).toBeGreaterThan(60);
    }
  });
  it('a Ficha conta os cuidados que renderam, e a conta zera no outro dia', () => {
    const p = yard(dragon);
    expect(p.paidToday).toBe(0);
    p.needs.food = 50; p.ask('feed'); until(p, () => p.serving === 'feed');
    expect(p.paidToday).toBe(1);
    p.now += DAY;
    expect(p.paidToday).toBe(0);
  });
  it('todo tempo tem nome, ícone e origem', () => {
    expect(SEEN.every((s) => TXT.weather.names[s])).toBe(true);
    expect([seenOf('clear', undefined, false), seenOf('clear', undefined, true), seenOf('rain', undefined, true), seenOf('rain', 'bloom', false), seenOf('clear', 'rain', false)]).toEqual(['clear', 'night', 'rain', 'spring', 'storm']);
  });
});
