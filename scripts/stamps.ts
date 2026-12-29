/** Quanto tempo leva para completar o álbum, com o jogo de verdade: npx tsx scripts/stamps.ts. Cada caso roda em um processo. */
import { spawn } from 'node:child_process';
import { Pet } from '../src/core/pet';
import type { Req } from '../src/core/requests';
import { isYard, ITEMS } from '../src/core/shop';
import { imagined } from '../src/core/sky';
import { pagesOf, stampsOf } from '../src/core/stamps';
import { BAL } from '../src/data/balance';
import { SPECIES, speciesById } from '../src/species';

const DAYS = 130;
/** Um sorteio melhor que o de `sim.ts`: lá, o número seguinte a um evento raro é sempre parecido. */
const rng = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
/** Joga dias úteis de 9 às 20 h, com 3 cuidados e 1 h de foco. Os objetos chegam um por semana e se revezam na cena. */
function live(id: string, forever: boolean, seed: number): object {
  const sp = speciesById(id), H = 11, step = 0.4, n = (H * 3600) / step, base = new Date(2026, 3, 6), asks: Req[] = ['feed', 'play', 'water', 'pet'];
  const at = (d: number, h: number) => { const x = new Date(base); x.setDate(x.getDate() + d + Math.floor(d / 5) * 2); x.setHours(Math.floor(h), (h % 1) * 60, 0, 0); return x; };
  const p = new Pet(BAL.world.w, rng(seed * 7919), at(0, 9).getTime(), sp), things = ITEMS.filter(isYard), when: Record<string, number> = {}, done: Record<string, number> = {};
  p.forever = forever;
  p.startAsEgg();
  let asked = 0;
  for (let d = 0; d < DAYS; d++) {
    p.sync(at(d, 9).getTime(), 9);
    if (d % 5 === 0 && things[d / 5]) { p.coins += 500; p.buy(things[d / 5].id); }
    if (d === 60) for (const i of ['den-1', 'den-2', 'den-3']) { p.coins += 500; p.buy(i); }
    for (let i = 0; i < n; i++) {
      p.hour = 9 + (i * step) / 3600;
      if (i % 1500 === 0) p.sky = imagined(at(d, p.hour));
      if (i === 3600 / step) p.startFocus();
      if (i === 7200 / step) p.stopFocus();
      if (!p.focus && i % Math.floor(n / 3) === 1800 / step) p.ask(asks[asked++ % 4]);
      if (!('moments:held' in p.stamps) && i % 3000 === 0) p.grab(100, 10); else if (p.act === 'held' && p.t > 1) p.drop();
      if (i % 240 === 0) { if (p.suitor) p.court(); if (p.eggReady) p.touchEgg(); }
      p.update(step);
      p.fx.length = p.events.length = 0;
    }
    for (const s of Object.keys(p.stamps)) when[s] ??= d + 1;
    for (const g of pagesOf(sp, forever, p.stamps)) if (stampsOf(sp, g, forever, p.stamps).every((s) => s in p.stamps)) done[g] ??= d + 1;
  }
  const pages = pagesOf(sp, forever, p.stamps), all = pages.flatMap((g) => stampsOf(sp, g, forever, p.stamps)), day = (k: number) => Object.values(when).sort((a, b) => a - b)[Math.ceil(all.length * k) - 1] ?? null;
  return { total: all.length, got: Object.keys(p.stamps).length, first: Object.values(when).filter((d) => d <= 5).length, half: day(0.5), most: day(0.9), done, missing: all.filter((s) => !(s in p.stamps)) };
}
const [id, mode, seed] = process.argv.slice(2);
if (id) console.log(JSON.stringify(live(id, mode === 'forever', Number(seed))));
else {
  const run = (args: string[]) => new Promise<string>((ok, fail) => { const c = spawn(process.execPath, [...process.execArgv, process.argv[1], ...args]); let out = ''; c.stdout.on('data', (x) => (out += x)); c.stderr.pipe(process.stderr); c.on('close', (code) => (code ? fail(new Error(args.join(' '))) : ok(out))); });
  console.log((await Promise.all(SPECIES.flatMap((s) => ['cycles', 'forever'].map(async (m) => {
    const r = JSON.parse(await run([s.id, m, '1']));
    return `${s.name}, ${m === 'cycles' ? 'ciclos' : 'para sempre'}: ${r.got} de ${r.total} em ${DAYS} dias úteis. Na primeira semana ${r.first}, metade no dia ${r.half}, 90% no dia ${r.most}.\n  páginas completas: ${Object.entries(r.done).map(([k, v]) => `${k} dia ${v}`).join(', ') || 'nenhuma'}\n  faltam: ${r.missing.join(', ') || 'nada'}`;
  })))).join('\n'));
}
