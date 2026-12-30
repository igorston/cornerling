/** Quanto tempo leva para comprar a lojinha inteira, com o jogo de verdade: npm run economy. Cada caso roda em um processo. */
import { spawn } from 'node:child_process';
import { Pet } from '../src/core/pet';
import type { Req } from '../src/core/requests';
import { isRoom, isTreat, itemById, ITEMS } from '../src/core/shop';
import { imagined } from '../src/core/sky';
import { BAL } from '../src/data/balance';
import { SPECIES, speciesById } from '../src/species';
import { rng } from './sim';

/** Tudo o que é permanente, com as cópias depois da primeira de cada. */
const catalog = () => ITEMS.filter((i) => !isTreat(i) && !i.season).flatMap((i) => Array.from({ length: i.copies ?? 1 }, (_, n) => ({ id: i.id, n, cost: n ? Math.round(i.price * BAL.world.again) : i.price }))).sort((a, b) => key(a) - key(b));
/** Do mais barato ao mais caro; as cópias, um pouco depois, e os móveis só com a moradia. */
const key = (a: { id: string; n: number; cost: number }) => Math.max(a.cost + (a.n ? 60 : 0), isRoom(itemById(a.id)!) ? 101 : 0);
/** Cuidados por dia, horas de foco por dia e petiscos por semana. */
const CASES: [string, number, number, number][] = [['ninguém cuida', 0, 0, 0], ['2 cuidados', 2, 0, 1], ['4 cuidados e 2 h de foco', 4, 2, 2]];
const DAYS = 330;

function live(sp: string, care: number, focus: number, treats: number, seed: number): object {
  const H = 9, step = 0.25, n = (H * 3600) / step, base = new Date(2026, 1, 2), asks: Req[] = ['feed', 'play', 'water', 'pet'];
  const at = (d: number, h: number) => { const x = new Date(base); x.setDate(x.getDate() + d + Math.floor(d / 5) * 2); x.setHours(Math.floor(h), (h % 1) * 60, 0, 0); return x; };
  const p = new Pet(210, rng(seed * 7919), at(0, 9).getTime(), speciesById(sp));
  const want = catalog(), total = want.length;
  let asked = 0, earned = 0, half = 0, gap = 0, last = 0, d = 0;
  for (; d < DAYS && want.length; d++) {
    let was = p.coins;
    p.sync(at(d, 9).getTime(), 9);
    for (let i = 0; i < n; i++) {
      p.hour = 9 + (i * step) / 3600;
      if (i % 2400 === 0) p.sky = imagined(at(d, p.hour));
      if (focus && i === 3600 / step) p.startFocus();
      if (focus && i === (3600 * (1 + focus)) / step) p.stopFocus();
      if (care && !p.focus && i % Math.floor(n / care) === 1800 / step) p.ask(asks[asked++ % 4]);
      // Abre o ovo e forma o casal assim que pode: o ciclo mais curto, o pior caso.
      if (i % 240 === 0) { if (p.suitor) p.court(); if (p.eggReady) p.touchEgg(); }
      p.update(step);
      p.fx.length = p.events.length = 0;
    }
    earned += p.coins - was;
    if (d % 5 < treats && p.coins >= 6) p.coins -= 6;
    // Compra no fim do dia, do mais barato ao mais caro.
    while (want.length && p.buy(want[0].id)) { want.shift(); gap = Math.max(gap, d + 1 - last); last = d + 1; if (!half && want.length <= total / 2) half = d + 1; }
  }
  return { day: +(earned / d).toFixed(1), gen: p.life.gen, half, all: want.length ? null : d, gap, left: want.length };
}

const [sp, ...rest] = process.argv.slice(2);
if (sp) console.log(JSON.stringify(live(sp, ...(rest.map(Number) as [number, number, number, number]))));
else {
  const price = catalog();
  console.log(`${price.length} itens permanentes, ${price.reduce((a, i) => a + i.cost, 0)} moedas. Dias úteis de 9 h.\n`);
  const run = (args: string[]) => new Promise<string>((done, fail) => { const c = spawn(process.execPath, [...process.execArgv, process.argv[1], ...args]); let out = ''; c.stdout.on('data', (x) => (out += x)); c.stderr.pipe(process.stderr); c.on('close', (code) => (code ? fail(new Error(args.join(' '))) : done(out))); });
  // Quatro de cada vez, para não ocupar o computador inteiro.
  const jobs = SPECIES.flatMap((s) => CASES.map((c) => ({ s, c }))), lines: string[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (next < jobs.length) { const i = next++, { s, c: [name, ...c] } = jobs[i], r = JSON.parse(await run([s.id, ...c.map(String), '1']));
    lines[i] = `${s.name.padEnd(13)} ${name.padEnd(26)} ${String(r.day).padStart(5)} por dia   metade: dia ${r.half}   tudo: ${r.all ? `dia ${r.all}` : `faltam ${r.left} após ${DAYS} dias`}   maior espera: ${r.gap} dias   ${r.gen} gerações`;
  } }));
  console.log(lines.join('\n'));
}
