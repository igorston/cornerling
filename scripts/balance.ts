/** Mostra como fica uma semana de trabalho com os números atuais: npm run balance */
import { dragon } from '../src/species/dragon';
import { GOOD, share, still, week, type Week } from './sim';

const pct = (v: number) => `${(v * 100).toFixed(0).padStart(3)}%`;
function row(name: string, list: Week[]): void {
  const avg = (f: (w: Week) => number) => list.reduce((a, w) => a + f(w), 0) / list.length;
  const top = Object.entries(list.reduce<Record<string, number>>((a, w) => { for (const [k, v] of Object.entries(w.mood)) a[k] = (a[k] ?? 0) + v! / list.length; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  console.log(`${name.padEnd(22)} bem ${pct(avg((w) => share(w, GOOD)))}  carente ${pct(avg((w) => w.mood.needy ?? 0))}  parado ${pct(avg(still))}  cenas ${avg((w) => w.scenes).toFixed(1)}  fogueira ${avg((w) => w.starts.campfire ?? 0).toFixed(1)}  moedas ${avg((w) => w.coins).toFixed(0)}  | ${top.map(([k, v]) => `${k}${pct(v)}`).join(' ')}`);
}
const seeds = [1, 2, 3, 4];
console.log('Por dia de 9 h, média de 4 semanas\n');
for (const care of [0, 1, 2, 3, 8]) row(`${care} cuidado(s) por dia`, seeds.map((seed) => week({ seed, care })));
console.log();
for (const temper of Object.keys(dragon.tempers)) row(`temperamento ${temper}`, seeds.map((seed) => week({ seed, temper })));
console.log();
for (const month of [0, 3, 6, 9]) row(`mês ${month + 1}`, seeds.map((seed) => week({ seed, month })));
const one = week({ seed: 2 });
console.log('\nO que ele faz, com 2 cuidados:', Object.entries(one.act).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v * 100).toFixed(1)}%`).join(', '));
