import { describe, expect, it } from 'vitest';
import { week } from '../scripts/sim';
import { draw } from '../src/art/draw';
import { itemArt } from '../src/art/manifest';
import { RUN } from '../src/core/acts';
import { Pet, type Act } from '../src/core/pet';
import { Patience, REQS } from '../src/core/requests';
import { isTreat, isYard, itemById, ITEMS } from '../src/core/shop';
import { isStamp, pagesOf, stampsOf, type Moment } from '../src/core/stamps';
import { complete, nextStep, STEPS } from '../src/core/steps';
import { startVisit } from '../src/core/visit';
import { playOf } from '../src/core/acts/toys';
import { fits, next } from '../src/core/yard';
import { anyTraits, inherit, inherit2, type Rare, type Traits } from '../src/core/life';
import { Save, type Store } from '../src/core/save';
import { BAL, DAY } from '../src/data/balance';
import { carnival, easter, season } from '../src/data/calendar';
import { fit, TXT } from '../src/data/strings';
import { SPECIES } from '../src/species';
import { capybara } from '../src/species/capybara';
import { dragon } from '../src/species/dragon';

import { BACK, body, headBack } from '../src/species/dragon/parts';

const T0 = new Date(2026, 11, 17, 10).getTime(), H = 3_600_000;
const rng = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const make = (v = 70, seed = 1, w = 210) => {
  const p = new Pet(w, rng(seed), T0);
  p.needs = { food: v, water: v, energy: v, fun: v };
  p.pauseEvery = 0;
  return p;
};
/** Roda e confere, a cada passo, que nada salta de lugar. */
const run = (p: Pet, s: number, dt = 0.05) => {
  for (let t = 0; t < s; t += dt) {
    const { x, y, ball } = p, bx = ball?.x, gen = p.life.gen;
    p.update(dt);
    p.fx.length = 0;
    if (p.life.gen === gen && (Math.abs(p.x - x) > BAL.speed.pounce * dt + 0.5 || Math.abs(p.y - y) > 2)) throw new Error(`salto em ${p.act}: ${x},${y} -> ${p.x},${p.y}`);
    if (ball && (!p.ball || Math.abs(p.ball.x - bx!) > 8)) throw new Error(`bolinha saltou em ${p.act}`);
  }
};
const until = (p: Pet, ok: () => boolean, max = 120) => { let t = 0; for (; !ok() && t < max; t += 0.05) run(p, 0.05); return t; };

describe('pedidos', () => {
  it('20 cliques seguidos: come uma vez e sopra na barra', () => {
    const p = make(30);
    let meals = 0, scorched = 0, food = p.needs.food;
    for (let i = 0; i < 60; i++) {
      if (i < 20) p.ask('feed');
      run(p, 0.5);
      if (p.needs.food > food + 20) meals++;
      food = p.needs.food;
      scorched += p.events.splice(0).filter((e) => e === 'scorch').length;
    }
    expect([meals, scorched]).toEqual([1, 1]);
  });
  it('barra estragada recusa e se recupera por botão', () => {
    const p = make();
    p.patience.scorch(rng());
    expect(p.ask('feed')).toBe('broken');
    run(p, 18);
    const back = REQS.filter((r) => p.patience.broken[r] === 0).length;
    expect(back).toBeGreaterThan(0);
    expect(back).toBeLessThan(REQS.length);
    run(p, 8);
    expect(p.events).toContain('healed');
    expect(p.ask('feed')).not.toBe('broken');
  });
  it('não sopra na barra de novo logo em seguida', () => {
    const p = make();
    p.patience.scorch(rng());
    run(p, 26);
    for (let i = 0; i < 30; i++) { p.ask('feed'); run(p, 0.5); }
    expect(p.patience.fury || p.patience.isBroken).toBe(false);
  });
  it('pedido diferente espera a vez e é atendido', () => {
    const p = make(55);
    expect(p.ask('feed')).toBe('ok');
    run(p, 1);
    expect(p.ask('water')).toBe('queued');
    until(p, () => p.act === 'drink');
    expect(p.needs.food).toBeGreaterThan(85);
    until(p, () => p.act !== 'drink');
    expect(p.needs.water).toBeGreaterThan(90);
  });
  it('satisfeito: aceita uma vez sem ganho, depois recusa até soprar', () => {
    const p = make(95);
    expect(p.ask('feed')).toBe('ok');
    until(p, () => p.act === 'lick');
    expect(p.needs.food).toBeLessThanOrEqual(95);
    run(p, 1);
    expect(p.ask('feed')).toBe('refused');
    expect(p.act).toBe('refuse');
    for (let i = 0; i < 12 && p.act !== 'scorch'; i++) { run(p, 0.6); p.ask('feed'); }
    until(p, () => p.act === 'scorch', 10);
    expect(p.act).toBe('scorch');
  });
  it('duplo clique não irrita; carinho demais, sim, e não enche os medidores', () => {
    const p = make();
    p.ask('feed');
    run(p, 0.1);
    expect(p.ask('feed')).toBe('ignored');
    expect(p.patience.stress).toBe(0);
    const q = make(40);
    q.love = 30;
    let worst = 0;
    for (let i = 0; i < 20; i++) { q.ask('pet'); run(q, 0.5); worst = Math.max(worst, q.patience.stress); }
    expect(q.love).toBeLessThan(55);
    expect(q.needs.fun).toBeLessThan(60);
    expect(worst).toBeGreaterThan(BAL.stress.angry);
  });
  it('moeda no chão vem antes do pedido', () => {
    const p = make(80);
    p.drops = [{ x: 150, y: 0, z: 4, vx: 0, vy: 0 }, { x: 30, y: 0, z: 12, vx: 0, vy: 0 }];
    expect(p.ask('feed')).toBe('queued');
    expect(p.act).toBe('coins');
    until(p, () => p.act === 'meat');
    expect([p.coins, p.drops.length]).toEqual([2, 0]);
  });
  it('qualquer pedido, em qualquer momento, sem saltos', () => {
    for (let s = 1; s < 25; s++) {
      const p = make(45 + s, s, [130, 210, 420][s % 3]), r = rng(s * 77);
      for (let i = 0; i < 60; i++) { p.ask(REQS[Math.floor(r() * 5)]); if (r() < 0.1) { if (p.focus) p.stopFocus(); else p.startFocus(); } run(p, r() * 6); }
    }
  });
  it('atende mesmo dormindo, deitado ou planando, com transição', () => {
    const p = make(50);
    p.begin('glide');
    run(p, 1.2);
    p.ask('feed');
    expect(p.act).toBe('land');
    expect(p.y).toBeGreaterThan(2);
    until(p, () => p.act === 'meat', 5);
    expect(p.act).toBe('meat');
    const q = make(50);
    q.begin('sleep');
    until(q, () => q.asleep);
    q.ask('water');
    expect(q.act).toBe('stretch');
    until(q, () => q.act === 'drink', 5);
    expect(q.act).toBe('drink');
  });
});

describe('autonomia', () => {
  it('segue a ordem: sono, sede, fome, tédio', () => {
    const p = make(5), seen: Act[] = [];
    p.coinWait = 0;
    for (const k of ['energy', 'water', 'food', 'fun'] as const) { seen.push(p.decide()); p.needs[k] = 90; }
    expect(seen).toEqual(['sleep', 'drink', 'hunt', 'coins']);
  });
  it('as moedas do chão vêm de tempos em tempos, com ou sem atenção, e o tédio pede a bolinha', () => {
    const p = make(90);
    for (let i = 0; i < 200; i++) expect(p.decide()).not.toBe('coins');
    p.needs.fun = 10;
    expect(p.decide()).toBe('ball');
    p.coinWait = 0;
    for (const s of [0, 9999]) { p.sinceCare = s; expect(p.decide()).toBe('coins'); }
    p.begin('coins');
    expect(p.coinWait).toBe(BAL.coins.every);
    expect(p.drops.length).toBeGreaterThanOrEqual(BAL.coins.drop[0]);
  });
  it('caça até comer, em qualquer largura', () => {
    for (const w of [120, 210, 400]) for (let s = 1; s < 30; s++) {
      const p = make(60, s, w);
      p.needs.food = 20;
      p.begin('hunt');
      expect(until(p, () => p.needs.food > 45)).toBeLessThan(60);
      expect(p.mouse).toBeNull();
    }
  });
  it('cada elemento tem a sua versão de tudo, e cada uma funciona', () => {
    for (const el of Object.keys(dragon.variants)) {
      const { meal, night, power, breath } = dragon.variants[el], p = make(60), q = make(80), b = make(80), r = make(80);
      for (const x of [p, q, b, r]) x.life.element = el;
      let cooked = '';
      p.ask('feed');
      until(p, () => { cooked = p.meat?.prep || cooked; return p.act === 'lick'; });
      q.hour = 21;
      until(q, () => q.fire > 0, 400);
      b.begin('breathe');
      run(b, 3.5);
      r.begin('ritual');
      run(r, 6);
      expect([el, cooked, q.fire > 0, q.lit, b.mark?.kind, b.weather, r.weather?.kind]).toEqual([el, meal, true, night, breath, null, power]);
    }
  });
  it('pousa antes de qualquer ação de chão, venha de onde vier', () => {
    for (const stage of ['baby', 'teen', 'adult'] as const) for (const act of Object.keys(RUN) as Act[]) {
      if (['glide', 'land', 'held', 'farewell', 'hatch'].includes(act)) continue;
      const p = make(70, 3);
      p.life.stage = stage;
      p.life.bornAt = T0 - { baby: 0, teen: 3, adult: 8 }[stage] * DAY;
      p.begin('glide');
      until(p, () => p.y > 2.5, 20);
      expect(p.y).toBeGreaterThan(2.5);
      p.begin(act);
      for (let i = 0; i < 200; i++) {
        run(p, 0.05);
        // Só quem brinca no vento sai do chão por conta própria.
        if (p.y > 0.5 && !['glide', 'land', 'feel'].includes(p.act)) throw new Error(`${act} a ${p.y} px do chão em ${p.act}`);
      }
    }
  });
  it('um dia inteiro sozinho: se mantém, varia e demonstra', () => {
    const p = make(60, 7), acts = new Set<string>(), poses = new Set<string>();
    for (let i = 0; i < 24 * 3600 * 5; i++) {
      p.hour = (10 + i / 5 / 3600) % 24;
      p.update(0.2);
      p.fx.length = 0;
      acts.add(p.act);
      poses.add(p.pose);
      for (const v of Object.values(p.needs)) if (!(v > 0 && v <= 100)) throw new Error(`necessidade ${v}`);
    }
    for (const a of ['sleep', 'drink', 'hunt', 'coins', 'ball', 'campfire', 'cozy', 'glide', 'express']) expect(acts).toContain(a);
    for (const a of ['belly', 'pant', 'beg', 'yawn']) expect(poses).toContain(a);
    // Com companhia, o tédio aparece no lugar da carência.
    const q = make(70);
    q.needs.fun = 43;
    q.begin('express');
    run(q, 1);
    expect([q.mood, q.pose]).toEqual(['bored', 'bored']);
  });
  it('pausa saudável no intervalo pedido', () => {
    const p = make(80);
    p.pauseEvery = 1;
    until(p, () => p.events.includes('pause'), 200);
    expect(p.act).toBe('drink');
  });
});

describe('tempo e vida', () => {
  it('cresce pelo relógio com a janela fechada, sem pular geração', () => {
    const p = make();
    p.sync(T0 + 3 * DAY, 10);
    expect([p.life.stage, p.egg]).toEqual(['teen', null]);
    p.sync(T0 + 400 * DAY, 10);
    expect([p.life.stage, p.eggReady]).toEqual(['adult', true]);
    run(p, 60);
    expect(p.life.gen).toBe(1);
    expect(p.egg).not.toBeNull();
  });
  it('vida completa até a terceira geração', () => {
    const p = make();
    p.life.name = 'Brasa';
    p.house = ['hat', 'santa', 'tree'];
    p.worn = { hat: 'hat' };
    p.coins = 99;
    for (let g = 1; g < 3; g++) {
      for (const [d, stage] of [[2.1, 'teen'], [7.1, 'adult']] as const) {
        p.now = p.life.bornAt + d * DAY;
        until(p, () => p.life.stage === stage, 90);
        expect(p.life.stage).toBe(stage);
      }
      p.now = p.life.bornAt + 15.1 * DAY;
      until(p, () => !!p.egg, 90);
      expect(p.eggReady).toBe(false);
      expect([p.touchEgg(), p.touchEgg()]).toEqual(['warmed', 'waiting']);
      p.now += 3 * H;
      run(p, 1);
      expect(p.events).toContain('ready');
      expect(p.touchEgg()).toBe('hatching');
      until(p, () => p.life.gen === g + 1, 90);
      expect(p.life).toMatchObject({ gen: g + 1, stage: 'baby' });
      expect(p.egg).toBeNull();
    }
    expect(p.album.map((a) => a.gen)).toEqual([2, 1]);
    expect(p.album[1].name).toBe('Brasa');
    // Nada comprado se perde, nem as moedas; quem partiu volta às visitas com o que vestia.
    expect(p.house).toEqual(['hat', 'santa', 'tree']);
    expect(p.coins).toBeGreaterThanOrEqual(99);
    expect([p.worn, p.album[1].worn, p.album[0].worn]).toEqual([{}, { hat: 'hat' }, undefined]);
    expect(p.cards.length).toBeGreaterThan(0);
  });
  it('para sempre: o adulto nunca bota ovo nem parte, e o ovo que havia some', () => {
    const p = make();
    p.forever = true;
    p.sync(T0 + 30 * DAY, 10);
    expect([p.life.stage, p.egg]).toEqual(['adult', null]);
    run(p, 120);
    expect([p.egg, p.life.gen, p.must.includes('lay')]).toEqual([null, 1, false]);
    // De volta aos ciclos, o ovo vem; e voltar ao "para sempre" o desfaz.
    p.forever = false;
    until(p, () => !!p.egg, 90);
    expect(p.egg).not.toBeNull();
    p.forever = true;
    run(p, 1);
    expect([p.egg, p.eggReady, p.touchEgg()]).toEqual([null, false, null]);
  });
  it('ausências: nunca em apuros, e dá para perceber', () => {
    for (const h of [0.08, 1, 14, 60, 720]) for (const v of [5, 60, 100]) {
      const p = make(v);
      p.sync(T0 + h * H, 9);
      for (const k of ['food', 'water', 'fun'] as const) expect(p.needs[k]).toBeGreaterThanOrEqual(Math.min(v, BAL.awayFloor));
      if (h >= 1) expect(p.act).toBe('greet');
      if (h >= 14) expect([p.needs.energy, p.coins > 0, p.ashes]).toEqual([95, true, true]);
      run(p, 30);
    }
    const n = make();
    n.sync(T0 + 14 * H, 0);
    expect(n.asleep).toBe(true);
  });
  it('relógio voltando não rejuvenesce nem trava', () => {
    const p = make();
    p.sync(T0 + 3 * DAY, 10);
    const { now } = p;
    p.sync(T0, 10);
    expect([p.now, p.life.stage]).toEqual([now, 'teen']);
    p.sync(T0 + 30_000, 10);
    expect(p.now).toBe(now + 30_000);
  });
});

describe('capivara', () => {
  const capi = (seed = 7) => { const p = new Pet(210, rng(seed), T0, capybara); p.needs = { food: 60, water: 60, energy: 60, fun: 60 }; p.pauseEvery = 0; return p; };
  it('um dia inteiro no chão, sem sopro nem poder, pastando e sem saltos', () => {
    const p = capi(), seen = new Set<string>();
    p.sky = 'snow';
    for (let s = 0; s < 9 * 3600; s++) {
      p.hour = 9 + s / 3600;
      if (s === 3000) p.ask('feed');
      if (s === 6000) p.ask('water');
      if (s === 9000) { p.patience.fury = true; p.leave(); }
      run(p, 1);
      seen.add(p.act);
      if (p.act !== 'held' && p.act !== 'land') expect(p.y).toBe(0);
      expect(p.jet).toBeNull();
    }
    for (const a of ['graze', 'meat', 'drink', 'scorch', 'feel']) expect(seen).toContain(a);
    for (const a of ['ritual', 'campfire', 'cozy', 'hunt', 'glide', 'breathe', 'smoke', 'sneeze']) expect(seen).not.toContain(a);
    expect(p.weather).toBeNull();
  });
  it('toda ação começa e termina sem salto, a partir de qualquer lugar', () => {
    for (const act of ['walk', 'sleep', 'drink', 'graze', 'bathe', 'coins', 'ball', 'scorch', 'greet', 'feel', 'perch', 'court'] as Act[]) {
      const p = capi(3);
      p.sky = 'rain';
      p.furnish(['rock']);
      p.begin(act);
      run(p, 30);
    }
  });
  it('o capim cresce com o tempo, ela pasta o tufo maduro, e sem capim a fome espera', () => {
    const p = capi(5);
    p.tufts = [0, 0, 0];
    run(p, 3600);
    const dry = p.tufts[0];
    expect(dry).toBeGreaterThan(0.3);
    expect(dry).toBeLessThan(0.5);
    const wet = capi(5);
    wet.tufts = [0, 0, 0];
    wet.sky = 'rain';
    run(wet, 600);
    // Na chuva, 10 minutos valem meia hora.
    expect(wet.tufts[0]).toBeGreaterThan(0.15);
    // Sem tufo maduro, ela não pasta.
    p.tufts = [0.2, 0.1, 0.3];
    p.needs.food = 20;
    expect(p.decide()).not.toBe('graze');
    // Com um tufo maduro, vai até ele e o deixa baixinho.
    p.tufts = [0.2, 0.9, 0.3];
    expect(p.decide()).toBe('graze');
    p.leave();
    until(p, () => p.act === 'graze', 30);
    until(p, () => p.act !== 'graze', 60);
    expect(p.tufts[1]).toBeLessThan(0.15);
    expect(p.needs.food).toBeGreaterThan(40);
    // Os tufos voltam com o salvamento.
    const q = capi(5);
    q.load(JSON.parse(JSON.stringify(p.save())));
    expect(q.tufts).toEqual(p.tufts);
  });
  it('come a fruta no chão, onde ela caiu, e as migalhas saem dali', () => {
    const p = capi(9);
    p.needs.food = 40;
    p.ask('feed');
    until(p, () => p.pose === 'eat', 30);
    expect(p.pose).toBe('eat');
    const m = p.meat!;
    expect([m.y, p.crumbs]).toEqual([0, { x: m.x, y: 4 }]);
    // O dragão, que segura a comida, solta as migalhas na altura da boca.
    const d = make();
    d.needs.food = 40;
    d.ask('feed');
    until(d, () => d.pose === 'eat', 30);
    expect(d.crumbs.y).toBeGreaterThan(10);
  });
  it('toma banho na lagoa: entra, fica de molho, sai e se sacode; o dragão nunca', () => {
    const p = capi(11);
    p.sky = 'hot';
    p.begin('bathe');
    until(p, () => p.wading, 30);
    expect(p.wading).toBe(true);
    until(p, () => p.pose === 'lie', 20);
    expect(p.pose).toBe('lie');
    // Um pedido a tira da água antes do fim, andando.
    p.ask('play');
    until(p, () => p.act === 'ball', 30);
    expect([p.wading, p.x < p.shore]).toEqual([false, true]);
    // Sem pote: com sede, sempre bebe, e na beira.
    p.needs.water = 20;
    p.begin('drink');
    until(p, () => p.pose === 'drink', 30);
    expect(Math.abs(p.x - (p.sip - p.stretch))).toBeLessThan(2);
    const d = make();
    d.sky = 'hot';
    const seen = new Set<string>();
    for (let s = 0; s < 2 * 3600; s++) { run(d, 1); seen.add(d.act); expect(d.wading).toBe(false); }
    expect(seen).not.toContain('bathe');
  });
  it('tem sexo, e os textos dela saem no feminino', () => {
    const sexes = new Set([1, 2, 3, 4, 5, 6].map((s) => capi(s * 271_828_183).life.sex));
    expect(sexes).toEqual(new Set(['m', 'f']));
    expect(fit(capybara.stages.adult, 'f')).toBe('adulta');
    expect(fit(capybara.tempers.playful.name, 'f')).toBe('brincalhona');
  });
});

describe('lojinha', () => {
  it('compra só com moedas, e só uma vez', () => {
    const p = make();
    expect(p.buy('hat')).toBe(false);
    p.coins = 40;
    expect([p.buy('hat'), p.buy('hat'), p.buy('santa'), p.coins]).toEqual([true, false, true, 5]);
    expect([p.house, p.worn]).toEqual([['hat', 'santa'], { hat: 'santa' }]);
    p.use('santa');
    expect(p.worn).toEqual({});
    p.coins = 200;
    expect([p.buy('tree'), p.buy('rock'), p.buy('lantern')]).toEqual([true, true, true]);
    // Os três cabem ao mesmo tempo, cada um no seu canto.
    expect(p.yard.map((o) => o.id)).toEqual(['tree', 'rock', 'lantern']);
    p.use('rock');
    expect([p.inUse('rock'), p.owns('rock'), p.yard.length]).toEqual([false, true, 2]);
  });
  it('todo item tem nome, arte e lugar, e volta do salvamento', () => {
    const p = make(70, 1, BAL.world.w);
    p.coins = 9999;
    for (const i of ITEMS) {
      if (!i.level) expect(TXT.items[i.id], i.id).toBeTruthy();
      for (const sp of SPECIES) { expect(() => draw(itemArt(i, sp.id))).not.toThrow(); if (i.level) { expect(sp.dens[i.level - 1].name).toBeTruthy(); expect(() => draw(`${itemArt(i, sp.id)}-front`)).not.toThrow(); } }
      if (i.spot) expect(TXT.shop.spots[i.spot]).toBeTruthy();
      if (!isTreat(i)) { expect(p.buy(i.id), i.id).toBe(true); expect(p.inUse(i.id), i.id).toBe(true); }
    }
    const q = make(70, 1, BAL.world.w);
    q.load(JSON.parse(JSON.stringify(p.save())));
    expect([q.house, q.worn, q.decor, q.yard]).toEqual([p.house, p.worn, p.decor, p.yard]);
    expect(Object.keys(q.decor).sort()).toEqual(['bed', 'book', 'den']);
  });
  it('a moradia cresce um nível por vez, fica para o filhote e dá para voltar a um nível anterior', () => {
    const p = make();
    p.coins = 9999;
    expect([p.den, p.buy('den-2'), p.buy('den-3')]).toEqual([0, false, false]);
    for (const n of [1, 2, 3]) { expect(p.buy(`den-${n}`)).toBe(true); expect(p.den).toBe(n); }
    p.use('den-1');
    expect(p.den).toBe(1);
    p.x = p.bedX;
    expect(p.indoors).toBe(true);
    p.x += 60;
    expect(p.indoors).toBe(false);
  });
  it('os enfeites de um pet salvo antes vão para a casa, sem repetir', () => {
    const p = make();
    p.load({ ...JSON.parse(JSON.stringify(p.save())), items: ['hat', 'scarf', 'nada'], house: ['hat', 'rug'], worn: { neck: 'scarf' } });
    expect([p.house, p.worn]).toEqual([['hat', 'rug', 'scarf'], { neck: 'scarf' }]);
  });
  it('de dia, o telescópio serve para seguir um pássaro ao longe; com neblina ou chuva, não', () => {
    const p = make(80);
    p.hour = 11; p.sky = 'cloudy';
    p.furnish(['telescope']);
    expect([p.scopes, playOf(p, 'telescope')]).toEqual([true, 'stargaze']);
    p.begin('stargaze');
    until(p, () => p.act === 'stargaze' && p.step === 1 && p.t > 3, 60);
    const a = p.bird!, up = p.gaze!.up;
    run(p, 4);
    expect(p.bird!.x).toBeGreaterThan(a.x + 20);
    expect(up).toBeGreaterThan(p.build.mouth);
    until(p, () => p.act !== 'stargaze', 40);
    expect([p.stamps['toys:telescope'] !== undefined, p.bird]).toEqual([true, null]);
    for (const sky of ['rain', 'fog', 'snow'] as const) { p.sky = sky; expect(playOf(p, 'telescope'), sky).toBeNull(); }
  });
  it('à noite, de céu aberto, usa o telescópio', () => {
    const p = make(80);
    p.house = ['telescope'];
    p.use('telescope');
    expect(p.starry).toBe(false);
    p.hour = 21;
    expect(p.starry).toBe(true);
    p.begin('stargaze');
    until(p, () => p.act === 'stargaze' && p.step === 1 && p.pose === 'gaze', 60);
    expect(p.x).toBeLessThan(p.yard[0].x);
    p.sky = 'rain';
    expect(p.starry).toBe(false);
  });
});

describe('quintal', () => {
  const yard = () => make(80, 1, BAL.world.w);
  it('nada se sobrepõe, sai do quintal, entra na água ou fecha o que é fixo', () => {
    const p = yard();
    p.furnish(ITEMS.filter(isYard).map((i) => i.id));
    expect(p.yard.length).toBe(ITEMS.filter(isYard).length);
    for (const o of p.yard) expect(fits(p, o.id, o.x, o.z, o), o.id).toBe(true);
    // Em cima da moradia, do tesouro, do ovo, da fogueira, da água e do caminho até ela, não.
    for (const [x, z] of [[32, 24], [p.hoardX, 16], [p.eggX, 12], [p.fireX, 12], [p.shore + 10, 24], [p.shore - 20, 8], [-8, 24], [200, 44]]) expect(fits(p, 'lantern', x, z), `${x},${z}`).toBe(false);
    // O barquinho só na lagoa, e fora da fileira do banho.
    expect([fits(p, 'boat', 200, 24), fits(p, 'boat', p.shore + 30, 8), fits(p, 'boat', p.shore + 30, 20, p.yard.find((o) => o.id === 'boat'))]).toEqual([false, false, true]);
  });
  it('quem já jogava abre com tudo no lugar', () => {
    const p = yard(), ids = ['castle', 'fountain', 'fence', 'boat', 'lights'];
    const old = JSON.parse(JSON.stringify(p.save()));
    delete old.yard;
    p.load({ ...old, house: [...ids, 'tree', 'den-1', 'bed-leaf'], decor: { back: 'castle', side: 'fountain', floor: 'fence', pond: 'boat', sky: 'lights', den: 'den-1', bed: 'bed-leaf' } });
    expect(p.yard.map((o) => o.id).sort()).toEqual([...ids].sort());
    expect(p.decor).toEqual({ den: 'den-1', bed: 'bed-leaf' });
    // Perto de onde ficavam: a um passo da grade, ou logo ao lado se dois disputam o lugar.
    for (const [id, x] of [['castle', 193], ['fountain', 336], ['fence', 210], ['boat', p.shore + 28], ['lights', 193]] as const) expect(Math.abs(p.yard.find((o) => o.id === id)!.x - x), id).toBeLessThan(30);
  });
  it('os pequenos têm cópias, mais baratas, cada uma com o seu lugar e a sua brincadeira', () => {
    const p = yard();
    p.coins = 1000;
    for (const i of ITEMS.filter((x) => x.copies && isYard(x))) {
      const was = p.coins, bought = [p.buy(i.id), p.buy(i.id), p.buy(i.id), p.buy(i.id)];
      expect(bought, i.id).toEqual([true, true, true, false]);
      expect(was - p.coins, i.id).toBe(i.price + 2 * Math.round(i.price * BAL.world.again));
      expect(p.yard.filter((o) => o.id === i.id).map((o) => o.n), i.id).toEqual([0, 1, 2]);
    }
    for (const o of p.yard) expect(fits(p, o.id, o.x, o.z, o), `${o.id} ${o.n}`).toBe(true);
    // O resto continua único.
    expect([p.buy('tree'), p.buy('tree')]).toEqual([true, false]);
    // Vai à cópia que você pediu, e guardar uma não mexe nas outras.
    p.playWith('rock', 2);
    expect(p.aim).toMatchObject({ id: 'rock', n: 2 });
    p.store(p.yard.find((o) => o.id === 'rock' && o.n === 1)!);
    expect([p.spare('rock'), p.yard.filter((o) => o.id === 'rock').map((o) => o.n)]).toEqual([1, [0, 2]]);
    const q = yard();
    q.load(JSON.parse(JSON.stringify(p.save())));
    expect([q.house, q.yard.length]).toEqual([p.house, p.yard.length]);
  });
  it('o lugar automático espalha: enquanto há espaço, nada novo fica na frente nem atrás de outro', () => {
    const p = yard();
    p.coins = 1e6;
    for (const id of ['castle', 'tree', 'fountain', 'toadstool', 'telescope']) p.buy(id);
    for (const a of p.yard) for (const b of p.yard) if (a !== b) expect(Math.abs(a.x - b.x), `${a.id} e ${b.id}`).toBeGreaterThanOrEqual((itemById(a.id)!.base![0] + itemById(b.id)!.base![0]) / 2);
  });
  it('há um limite de objetos na cena; o que passa fica guardado, e não se perde', () => {
    const p = yard(), all = ITEMS.filter(isYard);
    p.coins = 1e6;
    for (const i of all) for (let n = 0; n < (i.copies ?? 1); n++) expect(p.buy(i.id), i.id).toBe(true);
    expect(p.house.length).toBeGreaterThan(BAL.world.most);
    expect(p.yard.length).toBeLessThanOrEqual(BAL.world.most);
    expect(p.yard.length).toBeGreaterThan(BAL.world.most - 3);
    for (const i of all) expect(p.owned(i.id), i.id).toBe(i.copies ?? 1);
    p.store(p.yard[0]);
    const spare = all.find((i) => p.spare(i.id) >= 0 && i.id !== p.yard[0].id)!;
    expect(p.place(spare.id) !== null || p.yard.length < BAL.world.most).toBe(true);
  });
  it('um salvamento estragado não perde o item nem o põe em lugar errado', () => {
    const p = yard(), old = JSON.parse(JSON.stringify(p.save()));
    p.load({ ...old, house: ['tree', 'rock'], yard: [{ id: 'tree', n: 0, x: 20, z: 24 }, { id: 'tree', n: 0, x: 200, z: 24 }, { id: 'rock', x: 'nada' }, { id: 'castle', x: 200, z: 24 }, null] });
    expect(p.yard.length).toBe(1);
    expect(fits(p, 'tree', p.yard[0].x, p.yard[0].z, p.yard[0])).toBe(true);
    expect(p.inUse('rock')).toBe(false);
    expect(p.owns('rock')).toBe(true);
  });
  it('mudar ou guardar o que ele está usando o faz parar com calma', () => {
    const p = yard();
    p.furnish(['rock', 'fountain']);
    p.playWith('rock');
    until(p, () => p.act === 'perch' && p.y > 5, 90);
    const o = p.aim!, to = next(p, o, -1, 0)!;
    expect(p.shift(o, to.x, to.z)).toBe(true);
    expect(p.act).toBe('land');
    until(p, () => p.y === 0, 5);
    p.playWith('fountain');
    until(p, () => p.act === 'toy' && p.step > 1, 90);
    p.store(p.aim!);
    run(p, 1);
    expect([p.act === 'toy', p.yard.length]).toEqual([false, 1]);
  });
  it('com o objeto encostado na moradia, ele chega pelo outro lado, em toda idade', () => {
    for (const stage of ['baby', 'teen', 'adult'] as const) {
      const p = yard();
      Object.assign(p, { traveler: true, coinWait: 1e9, sceneWait: 1e9 });
      p.life.stage = stage;
      p.life.bornAt = T0 - { baby: 0.1, teen: 3, adult: 9 }[stage] * DAY;
      p.house = ['toadstool'];
      const o = p.place('toadstool', { x: 80, z: 28 })!;
      p.x = 200;
      p.playWith('toadstool');
      until(p, () => p.act === 'toy' && p.pose === 'bow', 60);
      expect(p.pose, stage).toBe('bow');
      expect(Math.sign(o.x - p.x), stage).toBe(p.facing);
    }
  });
});

describe('álbum', () => {
  it('cada espécie tem só o que consegue ter, com nome, dica e arte', () => {
    for (const sp of SPECIES) {
      const all = pagesOf(sp, false, {}).flatMap((g) => stampsOf(sp, g, false, {}));
      expect(new Set(all).size).toBe(all.length);
      for (const id of all) expect(isStamp(sp, id), id).toBe(true);
      expect(all.includes('moments:fly')).toBe(sp.moves === 'fly');
      expect(all.includes('moments:ritual')).toBe(Object.values(sp.variants).some((v) => v.power));
      expect(all.includes('sky:spring')).toBe(Object.values(sp.variants).some((v) => v.power === 'bloom'));
      expect(all.filter((i) => i.startsWith('ways:element')).length).toBe(Object.keys(sp.variants).length > 1 ? Object.keys(sp.variants).length : 0);
      for (const id of all.filter((i) => i.startsWith('sky:'))) expect(() => draw(`stamp/sky-${id.slice(4)}`)).not.toThrow();
      for (const id of all.filter((i) => i.startsWith('moments:'))) expect(TXT.stamps.moments[id.slice(8) as Moment].length).toBe(2);
      for (const t of Object.values(sp.tempers)) expect(() => draw(`${sp.id}/teen/${t.face}`)).not.toThrow();
    }
    expect([isStamp(dragon, 'sky:nada'), isStamp(dragon, 'nada'), isStamp(capybara, 'moments:fly')]).toEqual([false, false, false]);
  });
  it('em "para sempre", nada depende de outras gerações, e o que já se tem continua', () => {
    const list = (have: Record<string, number>) => pagesOf(dragon, true, have).flatMap((g) => stampsOf(dragon, g, true, have));
    for (const id of ['moments:egg', 'moments:goodbye', 'sky:spring', 'places:0']) { expect(list({})).not.toContain(id); expect(list({ [id]: 1 })).toContain(id); }
    expect(pagesOf(dragon, true, {})).not.toContain('places');
  });
  it('a figurinha vem uma vez, e completar a página rende moedas uma vez', () => {
    const p = make(), page = stampsOf(p.sp, 'toys', false, {});
    for (const id of page) { p.stamp(id); p.stamp(id); }
    expect(p.coins).toBe(BAL.stamps.page);
    expect(p.events.filter((e) => e === 'stamp').length).toBe(page.length - 1);
    expect(p.events.filter((e) => e === 'page').length).toBe(1);
  });
  it('o que ele vive vira figurinha', () => {
    const p = make(90, 4, BAL.world.w);
    Object.assign(p, { traveler: true, coinWait: 1e9 });
    p.sky = 'rain';
    run(p, 1);
    expect(p.stamps).toHaveProperty('sky:rain');
    // No colo, ele acompanha a mão, e não anda.
    p.grab(100, 10);
    for (let i = 0; i < 20; i++) p.update(0.05);
    p.drop();
    expect(p.stamps).toHaveProperty('moments:held');
    until(p, () => p.y === 0, 5);
    p.furnish(['fountain']);
    p.sky = 'clear';
    p.playWith('fountain');
    until(p, () => 'toys:fountain' in p.stamps, 90);
    expect(p.stamps).toHaveProperty('toys:fountain');
  });
  it('quem já jogava recebe o que já viveu, sem aviso nem moeda, e tudo volta do salvamento', () => {
    const p = make(), old = JSON.parse(JSON.stringify(p.save()));
    delete old.stamps;
    p.coins = 0;
    p.load({ ...old, coins: 7, house: ['den-1', 'den-2', 'den-3'], album: [{ name: 'A', element: 'ice', temper: 'hot', gen: 1, bornAt: 0, leftAt: 1 }], cards: [{ gen: 1, place: 3, at: 5 }], life: { ...old.life, gen: 2, element: 'fire', temper: 'calm', stage: 'baby' } });
    for (const id of ['ways:element-ice', 'ways:element-fire', 'ways:temper-hot', 'ways:temper-calm', 'moments:adult', 'moments:goodbye', 'moments:den', 'places:3']) expect(p.stamps, id).toHaveProperty(id);
    expect([p.events.includes('stamp'), p.coins]).toEqual([false, 7]);
    const q = make();
    q.load(JSON.parse(JSON.stringify(p.save())));
    expect([q.stamps, q.stampsSeen]).toEqual([p.stamps, p.stampsSeen]);
    q.load({ ...JSON.parse(JSON.stringify(p.save())), stamps: { 'sky:sun': 5, 'sky:nada': 6, 'toys:rug': 'x' } });
    expect(q.stamps).toEqual({ 'sky:sun': 5 });
  });
  it('em "para sempre", os viajantes continuam vindo, e a coleção de jeitos anda', () => {
    let visits = 0;
    const p = make(85, 6);
    p.forever = true;
    p.life.bornAt = T0 - 30 * DAY;
    p.rnd = Math.random;
    for (let i = 0; i < 40; i++) { p.traveler = true; startVisit(p); visits += p.visitors.length; p.visitors = []; }
    expect(visits).toBe(40);
    expect(Object.keys(p.stamps).filter((i) => i.startsWith('ways:')).length).toBeGreaterThan(6);
  });
});

describe('missões do começo', () => {
  it('cada uma rende uma vez, em qualquer ordem, e a última rende mais', () => {
    const done: string[] = [], b = BAL.steps;
    expect(nextStep(done)).toBe('name');
    expect([complete(done, 'feed', b.each, b.all), complete(done, 'feed', b.each, b.all)]).toEqual([b.each, 0]);
    expect(nextStep(done)).toBe('name');
    const rest = STEPS.filter((s) => s !== 'feed').map((s) => complete(done, s, b.each, b.all));
    expect(rest).toEqual([b.each, b.each, b.each, b.each, b.each + b.all]);
    expect(nextStep(done)).toBeNull();
    for (const s of STEPS) expect(TXT.steps.ask[s]).toBeTruthy();
  });
});

describe('moedas', () => {
  /** Pede e espera ele atender. */
  const care = (p: Pet, req: 'feed' | 'water' | 'play', level: number) => { p.needs = { food: level, water: level, energy: 90, fun: level }; p.begin('rest'); p.ask(req); };
  it('um cuidado de que ele precisava rende, até um limite por dia; insistir, não', () => {
    const p = make(90), b = BAL.coins;
    care(p, 'feed', b.useful);
    expect(p.coins).toBe(0);
    for (let i = 0; i < b.careMax + 3; i++) { p.meat = null; p.ball = null; p.patience = new Patience(); care(p, (['feed', 'water', 'play'] as const)[i % 3], 40); }
    expect(p.coins).toBe(b.care * b.careMax);
    // Guardado e reaberto no mesmo dia, o limite continua; no outro dia, recomeça.
    const q = make(90);
    q.load(JSON.parse(JSON.stringify(p.save())));
    q.meat = null; q.ball = null; q.queue = null;
    care(q, 'feed', 40);
    expect(q.coins).toBe(b.care * b.careMax);
    q.now += DAY; q.meat = null;
    care(q, 'water', 40);
    expect(q.coins).toBe(b.care * (b.careMax + 1));
  });
  it('o foco rende pelo tempo do dia: ligar e desligar não muda nada', () => {
    const read = (parts: number[]) => { const p = make(90); for (const m of parts) { p.startFocus(); p.now += m * 60_000; p.stopFocus(); } return p.coins; };
    expect([read([14]), read([15]), read([60]), read([15, 15, 15, 15]), read([5, 5, 5, 5, 5, 5])]).toEqual([0, 1, 4, 4, 2]);
    expect([read([600]), read([300, 300])]).toEqual([BAL.coins.focusMax, BAL.coins.focusMax]);
  });
  it('cuidar nunca rende menos do que ignorar, nas duas espécies', () => {
    for (const sp of SPECIES) {
      const day = (care: number) => [1, 2].reduce((a, seed) => a + week({ seed, care, sp }).coins / 2, 0), none = day(0);
      expect(none).toBeGreaterThan(4);
      expect(day(2)).toBeGreaterThan(none + 2);
      expect(day(8)).toBeGreaterThan(none + 2);
    }
  }, 400_000);
});

describe('salvamento', () => {
  const mem = (): Store => {
    const m = new Map<string, string>();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
  };
  const coins = (s: Store) => (new Save(s).read()?.pets.dragon as { coins: number } | undefined)?.coins;
  it('recarrega no meio de cada ação e continua igual', () => {
    for (const act of ['walk', 'glide', 'sleep', 'drink', 'hunt', 'coins', 'ball', 'campfire', 'scorch', 'greet', 'breathe', 'ritual', 'feel', 'farewell'] as Act[]) {
      const p = make(40);
      if (act === 'farewell') { p.life.bornAt = T0 - 20 * DAY; p.away(1); p.away(1); }
      p.begin(act);
      run(p, 1.5);
      const q = new Pet(210, rng(5), T0);
      q.load(JSON.parse(JSON.stringify(p.save())));
      expect(JSON.parse(JSON.stringify(q.save()))).toEqual(JSON.parse(JSON.stringify(p.save())));
      run(q, 20);
    }
  });
  it('converte o formato antigo sem perder moedas', () => {
    const s = mem();
    s.setItem('work-companion', JSON.stringify({ v: 1, needs: { food: 33, water: 44, energy: 55, fun: 66 }, love: 77, coins: 42, bowl: 2, quiet: false }));
    const p = new Pet(210, rng(), T0);
    p.load(new Save(s).read()!.pets.dragon);
    expect([p.needs.food, p.love, p.coins, p.life.element, p.life.stage, p.act]).toEqual([33, 77, 42, 'normal', 'baby', 'rest']);
  });
  it('usa a outra cópia se uma estragar', () => {
    const s = mem(), a = new Save(s);
    for (const c of [1, 2]) a.write('dragon', { dragon: { coins: c } }, null);
    expect(coins(s)).toBe(2);
    s.setItem('work-companion:a', s.getItem('work-companion:a')!.slice(0, -3));
    expect(coins(s)).toBe(1);
    s.setItem('work-companion:b', 'lixo');
    expect(coins(s)).toBeUndefined();
  });
  it('uma aba no comando por vez', () => {
    const s = mem(), a = new Save(s), b = new Save(s);
    expect([a.claim(0), b.claim(1000), b.claim(9000), a.claim(9500), a.claim(9500, true)]).toEqual([true, false, true, false, true]);
    a.release();
    expect(b.claim(9600)).toBe(true);
  });
  it('dados ruins não quebram', () => {
    const odd = { needs: { food: 'a', water: 999 }, love: NaN, act: 'nada', life: { element: 'x', name: 5 }, drops: [null, 3], album: [null, {}], worn: { hat: 'nope' }, egg: {}, patience: { broken: 3 } };
    for (const bad of [null, 'x', {}, odd]) {
      const p = make();
      p.load(bad);
      run(p, 5);
      for (const v of Object.values(p.needs)) expect(v >= 0 && v <= 100).toBe(true);
    }
  });
});

describe('vista de costas', () => {
  it('peças simétricas em torno do eixo do corpo, nas três idades', () => {
    for (const [l, r] of [[BACK.legL, BACK.legR], [BACK.wingL, BACK.wingR]]) expect([-l[0], l[1]]).toEqual([...r]);
    for (const k of ['body', 'neck', 'head', 'tail'] as const) expect(BACK[k][0]).toBe(0);
    for (const stage of ['baby', 'teen', 'adult'] as const) for (const p of [body(stage, true), headBack(stage)]) {
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!p.get(x, y) !== !p.get(p.w - 1 - x, y)) throw new Error(`${stage}: ${x},${y}`);
    }
  });
});

describe('calendário', () => {
  it('Páscoa e Carnaval de 2026 a 2036', () => {
    const f = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`, years = Array.from({ length: 11 }, (_, i) => 2026 + i);
    expect(years.map((y) => f(easter(y)))).toEqual(['5/4', '28/3', '16/4', '1/4', '21/4', '13/4', '28/3', '17/4', '9/4', '25/3', '13/4']);
    expect(years.slice(0, 4).map((y) => f(carnival(y)))).toEqual(['17/2', '9/2', '29/2', '13/2']);
    for (const y of years) expect(carnival(y).getDay()).toBe(2);
  });
  it('épocas', () => {
    const s = (m: number, d: number) => season(new Date(2026, m - 1, d, 23, 59));
    expect([s(2, 17), s(4, 5), s(6, 24), s(10, 12), s(12, 17), s(12, 31), s(1, 1), s(8, 1)]).toEqual(['carnaval', 'pascoa', 'junina', 'criancas', 'natal', 'anonovo', 'anonovo', null]);
  });
});

describe('raros e pelagens', () => {
  const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const share = (born: () => Traits) => { const n = { albino: 0, shiny: 0 }, all = 100_000; for (let i = 0; i < all; i++) { const r = born().rare; if (r) n[r]++; } return [n.albino / all, n.shiny / all]; };
  it('em 100 mil nascimentos, a chance é a prevista, e maior com um raro na família', () => {
    const rnd = dice(7), of = (rare: Rare): Traits => ({ element: 'capybara', temper: 'calm', size: 1, sex: 'm', rare });
    for (const [a, s] of [share(() => anyTraits(dragon, rnd)), share(() => inherit(dragon, { ...of(null), element: 'fire' }, rnd)), share(() => inherit2(capybara, of(null), of(null), rnd, [null, null]))]) {
      expect(a).toBeGreaterThan(0.0235); expect(a).toBeLessThan(0.0265);
      expect(s).toBeGreaterThan(0.009); expect(s).toBeLessThan(0.011);
    }
    // De um dos dois, ou de um avô: 1 em 8, mais a chance de todo mundo.
    for (const t of [() => inherit2(capybara, of('shiny'), of(null), rnd), () => inherit2(capybara, of(null), of('shiny'), rnd), () => inherit2(capybara, of(null), of(null), rnd, [null, 'shiny'])]) {
      const [a, s] = share(t);
      expect(s).toBeGreaterThan(0.128); expect(s).toBeLessThan(0.14);
      expect(a).toBeLessThan(0.0265);
    }
  });
  it('a pelagem passa de pai para filho, e todas aparecem', () => {
    const rnd = dice(3), a: Traits = { element: 'dark', temper: 'calm', size: 1, sex: 'm', rare: null }, b: Traits = { ...a, element: 'golden', sex: 'f' };
    for (let i = 0; i < 300; i++) expect(['dark', 'golden']).toContain(inherit2(capybara, a, b, rnd).element);
    expect(new Set(Array.from({ length: 300 }, () => anyTraits(capybara, rnd).element)).size).toBe(5);
  });
  it('o raro vai do ovo ao pet, ao álbum e ao que se salva, e o avô conta', () => {
    for (const sp of SPECIES) {
      const p = make(80, 5); p.life.name = 'Ana';
      const q = new Pet(420, dice(9), p.now, sp);
      q.traveler = true;
      q.life = { ...q.life, rare: 'albino', stage: 'adult', bornAt: q.now - 20 * DAY };
      const mate = sp.family === 'pair' ? { ...anyTraits(sp, dice(4)), name: 'Bia', x: 90, here: true, sex: 'f' as const, rare: 'shiny' as const } : null;
      q.egg = { ...anyTraits(sp, dice(4)), rare: 'shiny', x: 60, laidAt: q.now - 9 * DAY, bonusMin: 0, warmedAt: 0, mate };
      const again = new Pet(420, dice(1), q.now, sp);
      again.load(JSON.parse(JSON.stringify(q.save())));
      expect([again.life.rare, again.egg?.rare, again.egg?.mate?.rare ?? null]).toEqual(['albino', 'shiny', mate?.rare ?? null]);
      q.touchEgg();
      until(q, () => q.life.gen === 2, 120);
      expect([q.life.gen, q.life.rare, q.album[0].rare]).toEqual([2, 'shiny', 'albino']);
      if (mate) expect(q.album[0].mate?.rare).toBe('shiny');
      expect(q.stamps['ways:rare-shiny']).toBeDefined();
    }
  });
  it('quem foi salvo antes de haver raros abre igual, sem raridade, e um valor estranho é ignorado', () => {
    for (const sp of SPECIES) {
      const p = new Pet(420, dice(2), T0, sp), old = JSON.parse(JSON.stringify(p.save()));
      delete old.life.rare;
      const q = new Pet(420, dice(3), T0, sp);
      q.load(old);
      expect(q.life).toEqual({ ...p.life, rare: null });
      q.load({ ...old, life: { ...old.life, rare: 'dourado' } });
      expect(q.life.rare).toBe(null);
    }
  });
  it('figurinha de raro é extra: some para quem não tem, não falta para completar e não paga de novo', () => {
    for (const sp of SPECIES) for (const forever of [false, true]) {
      const p = new Pet(420, dice(2), T0, sp);
      p.forever = forever;
      const page = stampsOf(sp, 'ways', forever, {});
      expect(page.some((i) => i.includes('rare'))).toBe(false);
      p.stamps = {};
      const before = p.coins;
      for (const id of page) p.stamp(id);
      expect(p.coins - before).toBe(BAL.stamps.page);
      p.stamp('ways:rare-albino');
      expect(p.coins - before).toBe(BAL.stamps.page);
      expect(stampsOf(sp, 'ways', forever, p.stamps)).toContain('ways:rare-albino');
      p.stamps = {}; p.stamp('ways:rare-shiny');
      const mid = p.coins;
      for (const id of page) p.stamp(id);
      expect(p.coins - mid).toBe(BAL.stamps.page);
    }
  });
});
