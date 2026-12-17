import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Pet } from '../src/core/pet';
import { pack, Save, unpack, type Store } from '../src/core/save';
import { imagined, isWet, SKIES } from '../src/core/sky';
import { startVisit, visitRate } from '../src/core/visit';
import { BAL, DAY } from '../src/data/balance';
import { CITIES } from '../src/data/cities';
import { CityWeather, fromCode, HOUR } from '../src/net/weather';
import type { Species } from '../src/species/species';
import { GOOD, rng, share, still, week } from '../scripts/sim';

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
  it('com 2 ou 3 cuidados por dia, passa quase todo o tempo bem', () => {
    for (const care of [2, 3]) for (const seed of [1, 2, 3]) {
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
    expect(ice.starts.campfire).toBeUndefined();
    for (const element of ['thunder', 'earth']) { const w = week({ element, days: 3 }); expect(share(w, GOOD)).toBeGreaterThan(0.6); expect(w.scenes).toBeLessThan(5.2); }
  });
  it('sem nenhum cuidado, só fica carente depois de um dia útil', () => {
    expect(week({ care: 0, days: 1 }).mood.needy ?? 0).toBeLessThan(0.12);
    expect(week({ care: 0 }).mood.needy).toBeGreaterThan(0.5);
  });
});

describe('foco', () => {
  it('lê até o fim, comemora e ganha moedas', () => {
    const p = make(90);
    p.startFocus(15);
    until(p, () => p.act === 'read' && p.step === 1, 30);
    run(p, 0.1);
    expect(p.pose).toBe('read');
    run(p, 600, 0.1);
    expect(p.act).toBe('read');
    until(p, () => p.act === 'cheer', 400);
    run(p, 2);
    expect([p.focus, p.coins]).toEqual([null, BAL.focusCoins]);
    expect(p.events).toContain('focusDone');
  });
  it('só fome e sede o tiram do livro, e ele volta para o mesmo', () => {
    const p = make(90), seen = new Set<string>();
    p.startFocus(50);
    const book = p.focus!.book;
    p.needs = { food: 39, water: 39, energy: 5, fun: 5 };
    for (let i = 0; i < 12_000; i++) { p.update(0.1); p.fx.length = 0; seen.add(p.act); }
    expect([...seen].sort()).toEqual(expect.arrayContaining(['drink', 'meat', 'read']));
    for (const a of ['sleep', 'ball', 'coins', 'hunt', 'breathe', 'butterfly', 'pause']) expect(seen).not.toContain(a);
    expect(p.needs.food).toBeGreaterThan(45);
    expect([p.act, p.focus?.book]).toEqual(['read', book]);
    p.stopFocus();
    until(p, () => p.act === 'sleep', 60);
    expect([p.act, p.coins]).toEqual(['sleep', 0]);
  });
  it('conta com a tela bloqueada, e sobrevive a recarregar e ao relógio voltando', () => {
    const p = make(90);
    p.startFocus(25);
    until(p, () => p.act === 'read' && p.step === 1, 30);
    p.sync(p.now + 10 * 60_000, 10);
    expect([p.act, p.focusPart > 0.4]).toEqual(['read', true]);
    const q = new Pet(210, rng(3), T0);
    q.load(JSON.parse(JSON.stringify(p.save())));
    expect(q.focus).toEqual(p.focus);
    const part = q.focusPart;
    q.sync(T0 - DAY, 10);
    expect(q.focusPart).toBe(part);
    q.sync(T0 - DAY + 20 * 60_000, 10);
    run(q, 3);
    expect([q.focus, q.coins]).toEqual([null, BAL.focusCoins]);
  });
  it('atende um pedido no meio e volta ao livro', () => {
    const p = make(60);
    p.startFocus(25);
    until(p, () => p.act === 'read' && p.step === 1, 30);
    expect(p.ask('feed')).toBe('ok');
    until(p, () => p.needs.food > 90, 30);
    until(p, () => p.act === 'read', 30);
    expect(p.needs.food).toBeGreaterThan(90);
  });
});

describe('foco sem hora para acabar', () => {
  it('lê o dia todo, e só fome, sede e sono o tiram do livro', () => {
    const p = make(90), seen = new Set<string>();
    p.startFocus(0);
    const { book } = p.focus!;
    for (let i = 0; i < 8 * 36_000; i++) { p.update(0.1); p.fx.length = 0; seen.add(p.act); for (const v of Object.values(p.needs)) if (v > 100 || v < 0) throw new Error('necessidade'); }
    for (const a of ['read', 'drink', 'meat', 'sleep']) expect(seen).toContain(a);
    for (const a of ['ball', 'coins', 'hunt', 'breathe', 'butterfly', 'pause', 'cheer', 'glide', 'host']) expect(seen).not.toContain(a);
    expect(p.needs.food > 30 && p.needs.water > 30 && p.needs.energy > 20).toBe(true);
    expect([p.focus?.book, p.focusPart, p.coins]).toEqual([book, 0, 0]);
    p.stopFocus();
    expect(p.events).toContain('focusOff');
    until(p, () => p.act !== 'read', 5);
    expect([p.focus, p.coins]).toEqual([null, 0]);
  });
  it('sobrevive a recarregar, mas não a uma noite fora', () => {
    const p = make(90);
    p.startFocus(0);
    run(p, 5);
    const q = new Pet(210, rng(3), T0);
    q.load(JSON.parse(JSON.stringify(p.save())));
    expect(q.focus).toEqual(p.focus);
    q.sync(T0 + 2 * HOUR, 12);
    expect(q.focus).not.toBeNull();
    q.sync(T0 + 24 * HOUR, 10);
    expect([q.focus, q.act]).toEqual([null, 'greet']);
  });
  it('quem estava no antigo modo quieto continua em foco', () => {
    const p = make(90);
    p.load({ ...JSON.parse(JSON.stringify(p.save())), quiet: true, act: 'quiet', step: 1, pose: 'lie' });
    expect(p.focus?.end).toBe(0);
    until(p, () => p.act === 'read' && p.step === 1, 30);
    expect(p.act).toBe('read');
  });
});

describe('sopro e clima', () => {
  const as = (element: string, v = 80, seed = 1) => { const p = make(v, seed); p.life.element = element; return p; };
  it('gelo e trovão sopram para o céu, e o tempo só muda depois que a nuvem se forma', () => {
    for (const el of ['ice', 'thunder']) {
      const p = as(el);
      p.begin('breathe');
      const aims = new Set<string>();
      for (let i = 0; i < 70; i++) {
        p.update(0.1);
        if (p.jet) aims.add(p.jet.aim);
        if (p.weather && p.weather.age < 0.15) expect(p.cloud!.size).toBeGreaterThan(0.6);
      }
      expect([...aims]).toEqual(['sky']);
      expect(p.weather?.kind).toBe(el === 'ice' ? 'snow' : 'rain');
      run(p, BAL.weatherFor + 20, 0.1);
      expect([p.weather, p.cloud]).toEqual([null, null]);
    }
  });
  it('fogo sopra para a frente, e terra, para o chão, onde nasce a primeira flor', () => {
    const aim = (el: string) => { const p = as(el); p.begin('breathe'); run(p, 1.5); return [p.jet?.aim, p] as const; };
    expect([aim('fire')[0], aim('normal')[0], aim('earth')[0]]).toEqual(['front', 'front', 'ground']);
    const p = aim('earth')[1];
    run(p, 1);
    expect(Math.abs(p.weather!.x - p.x)).toBeGreaterThan(20);
  });
  it('com a pimenta, o tempo dura mais', () => {
    const p = as('ice');
    p.coins = 20;
    p.giveTreat('chili');
    until(p, () => !!p.weather, 30);
    expect(p.weather!.t).toBeGreaterThan(BAL.weatherFor * 1.4);
  });
  it('cada um prepara a carne do seu jeito, com o mesmo ganho', () => {
    const gain: number[] = [];
    for (const [el, prep] of [['normal', 'roast'], ['fire', 'roast'], ['ice', 'freeze'], ['thunder', 'toast'], ['earth', '']]) {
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
    for (const el of ['ice', 'earth']) { const q = as(el); q.hour = 21; run(q, 400, 0.1); expect(q.fire).toBe(0); }
  });
  it('a neve congela o pote, e ele quebra o gelo antes de beber', () => {
    const p = as('ice', 60);
    p.begin('breathe');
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
  it('a chuva de fora também faz poças e enche o pote', () => {
    const p = make(90);
    p.sky = 'rain';
    p.bowl = 0;
    run(p, 180, 0.1);
    expect([p.wet, p.bowl > 0]).toEqual([1, true]);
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
    for (const [el, acts] of [['ice', ['taste', 'wallow', 'shake']], ['thunder', ['splash', 'shake']], ['earth', ['sniff', 'sneeze']]] as const) {
      const seen = new Set<string>();
      for (const seed of [1, 2, 3, 4]) { const p = as(el, 90, seed); p.begin('breathe'); for (let i = 0; i < 1700; i++) { p.update(0.1); p.fx.length = 0; seen.add(p.act); } }
      for (const a of acts) expect(seen).toContain(a);
    }
    const p = as('ice', 90);
    p.begin('breathe');
    run(p, 8);
    p.startFocus(0);
    const seen = new Set<string>();
    run(p, 8);
    for (let i = 0; i < 1500; i++) { p.update(0.1); seen.add(p.act); }
    for (const a of ['taste', 'wallow', 'shake']) expect(seen).not.toContain(a);
  });
  it('recarrega no meio do sopro, com a nuvem e com o pote congelado', () => {
    for (const s of [1, 3, 4.5, 30]) {
      const p = as('ice');
      p.begin('breathe');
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
  it('na caminha dorme, no pote bebe, e sacudir irrita', () => {
    const bed = make(50);
    bed.grab(100, 20);
    for (let i = 0; i < 40; i++) { bed.drag(bed.bedX, 10); run(bed, 0.05); }
    bed.drop();
    until(bed, () => bed.asleep, 10);
    expect(bed.asleep).toBe(true);
    const bowl = make(50);
    bowl.grab(100, 20);
    for (let i = 0; i < 40; i++) { bowl.drag(bowl.bowlX, 10); run(bowl, 0.05); }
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
    expect(Math.abs(p.x - 180)).toBeLessThan(3);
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
      for (const seed of [1, 2, 3, 4]) sum += (week({ seed, setup: (p) => { p.traveler = true; p.album = Array.from({ length: n }, (_, i) => ({ name: 'P' + i, element: 'ice', temper: 'calm', gen: i + 1, bornAt: 0, leftAt: 0 })); } }).events.visit ?? 0) / 4;
      expect(sum).toBeGreaterThan(lo);
      expect(sum).toBeLessThan(hi);
    }
  }, 120_000);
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
    p.startFocus(15);
    until(p, () => !p.visitors.length, 20);
    expect(p.visitors.length).toBe(0);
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
    const w = new CityWeather(async () => { calls++; return answer; }), c = CITIES.find((x) => x.id === 'brasilia-df')!;
    for (let i = 0; i < 100; i++) expect(w.now(undefined, i * HOUR)).toBeNull();
    expect(calls).toBe(0);
    w.now(c, 0);
    await Promise.resolve();
    for (let t = 0; t < HOUR; t += 1000) expect(w.now(c, t)).toBe('rain');
    expect(calls).toBe(1);
    answer = null;
    w.now(c, HOUR);
    await Promise.resolve();
    await Promise.resolve();
    expect([w.now(c, HOUR + 1), calls]).toEqual([null, 2]);
    expect([0, 3, 45, 53, 63, 81, 95].map((k) => fromCode(k, 5))).toEqual(['clear', 'cloudy', 'fog', 'drizzle', 'rain', 'rain', 'storm']);
    expect(fromCode(1, 40)).toBe('wind');
    for (const x of CITIES) expect(x.lat > -34 && x.lat < 6 && x.lon > -75 && x.lon < -34 && !!x.name).toBe(true);
    expect(new Set(CITIES.map((x) => x.id)).size).toBe(CITIES.length);
  });
});

describe('outras espécies', () => {
  /** Uma espécie mínima, que só existe aqui. */
  const blob: Species = {
    id: 'blob', name: 'Bolota', stages: { baby: 'gota', teen: 'poça', adult: 'lago' },
    build: { baby: { reach: 8, mouth: 8, tall: 16 }, teen: { reach: 10, mouth: 10, tall: 20 }, adult: { reach: 12, mouth: 12, tall: 24 } },
    variants: { azul: { name: 'Azul', breath: 'frost', aim: 'front', swap: {} } }, tempers: { zen: { name: 'zen', food: 1, energy: 1, fun: 1, patience: 1, likes: {} } },
    force: { baby: 1, teen: 1, adult: 1 }, first: { element: 'azul', temper: 'zen' }, sizes: [1],
  };
  it('vive um dia, cresce e deixa filhote sem nada de dragão', () => {
    const p = make(60, 4, blob), seen = new Set<string>();
    for (let i = 0; i < 9 * 3600 * 5; i++) { p.hour = 9 + i / 5 / 3600; p.update(0.2); p.fx.length = 0; seen.add(p.act); }
    for (const a of ['hunt', 'drink', 'express', 'sit']) expect(seen).toContain(a);
    expect(seen).not.toContain('campfire');
    p.life.bornAt = p.now - 16 * DAY;
    p.away(4 * 3600);
    p.touchEgg();
    until(p, () => p.life.gen === 2, 90);
    expect(p.life).toMatchObject({ gen: 2, element: 'azul', temper: 'zen' });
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
  it('nada fora de src/species depende do dragão', () => {
    const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]));
    const bad = files('src').filter((f) => !/[\\/]species[\\/]/.test(f) && /species\/dragon|from '[^']*dragon/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});
