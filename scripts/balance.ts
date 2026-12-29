/** Mostra como fica uma semana de trabalho com os números atuais: npm run balance. Cada grupo roda em um processo, para sair em cerca de um minuto. */
import { spawn } from 'node:child_process';
import { SPECIES, speciesById } from '../src/species';
import { GOOD, share, still, week, type Week } from './sim';

const pct = (v: number) => `${(v * 100).toFixed(0).padStart(3)}%`;
function row(name: string, list: Week[]): void {
  const avg = (f: (w: Week) => number) => list.reduce((a, w) => a + f(w), 0) / list.length;
  const top = Object.entries(list.reduce<Record<string, number>>((a, w) => { for (const [k, v] of Object.entries(w.mood)) a[k] = (a[k] ?? 0) + v! / list.length; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  console.log(`${name.padEnd(22)} bem ${pct(avg((w) => share(w, GOOD)))}  carente ${pct(avg((w) => w.mood.needy ?? 0))}  parado ${pct(avg(still))}  cenas ${avg((w) => w.scenes).toFixed(1)}  fogueira ${avg((w) => w.starts.campfire ?? 0).toFixed(1)}  moedas ${avg((w) => w.coins).toFixed(0)}  | ${top.map(([k, v]) => `${k}${pct(v)}`).join(' ')}`);
}
const seeds = [1, 2, 3, 4], GROUPS = ['cuidados', 'temperamentos', 'meses'] as const;
function run(id: string, group: string): void {
  const sp = speciesById(id);
  if (group === 'cuidados') {
    for (const care of [0, 1, 2, 3, 8]) row(`${care} cuidado(s) por dia`, seeds.map((seed) => week({ seed, care, sp })));
    const one = week({ seed: 2, sp });
    console.log('O que faz, com 2 cuidados:', Object.entries(one.act).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v * 100).toFixed(1)}%`).join(', '));
  } else if (group === 'temperamentos') for (const temper of Object.keys(sp.tempers)) row(`temperamento ${temper}`, seeds.map((seed) => week({ seed, temper, sp })));
  else for (const month of [0, 3, 6, 9]) row(`mês ${month + 1}`, seeds.map((seed) => week({ seed, month, sp })));
}

const [id, group] = process.argv.slice(2);
if (id) run(id, group);
else {
  console.log('Por dia de 9 h, média de 4 semanas');
  const child = (args: string[]) => new Promise<string>((done, fail) => { const c = spawn(process.execPath, [...process.execArgv, process.argv[1], ...args]); let out = ''; c.stdout.on('data', (x) => (out += x)); c.stderr.pipe(process.stderr); c.on('close', (code) => (code ? fail(new Error(args.join(' '))) : done(out))); });
  // Quatro de cada vez, para não ocupar o computador inteiro.
  const jobs = SPECIES.flatMap((s) => GROUPS.map((g) => [s.id, g])), out: string[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (next < jobs.length) { const i = next++; out[i] = await child(jobs[i]); } }));
  const all = SPECIES.map((s, i) => [s.name, out.slice(i * GROUPS.length, (i + 1) * GROUPS.length)] as const);
  for (const [name, parts] of all) console.log(`\n${name}\n\n${parts.join('\n')}`);
}
