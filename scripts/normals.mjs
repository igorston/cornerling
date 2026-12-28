// Calcula a temperatura normal de cada cidade, mês a mês: média das máximas e das mínimas diárias de 2011 a 2020,
// pelo arquivo histórico do Open-Meteo. Roda só aqui, na hora de desenvolver; o jogo leva a tabela pronta.
// npx tsx scripts/normals.mjs  →  imprime a tabela em JSON, que vai para `NORMALS`, em src/data/normals.ts
import { CITIES } from '../src/data/cities.ts';

const out = {};
for (const c of CITIES) {
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${c.lat}&longitude=${c.lon}&start_date=2011-01-01&end_date=2020-12-31&daily=temperature_2m_max,temperature_2m_min&timezone=America%2FSao_Paulo`;
  let d = null;
  for (let tries = 0; tries < 4 && !d; tries++) {
    const r = await fetch(url);
    if (r.ok) d = (await r.json()).daily;
    else await new Promise((ok) => setTimeout(ok, 15000));
  }
  if (!d) throw new Error(`sem dados para ${c.id}`);
  const sum = Array.from({ length: 12 }, () => [0, 0, 0]);
  d.time.forEach((t, i) => {
    const m = Number(t.slice(5, 7)) - 1, hi = d.temperature_2m_max[i], lo = d.temperature_2m_min[i];
    if (Number.isFinite(hi) && Number.isFinite(lo)) { sum[m][0] += hi; sum[m][1] += lo; sum[m][2]++; }
  });
  out[c.id] = [sum.map(([h, , n]) => Math.round((h / n) * 10) / 10), sum.map(([, l, n]) => Math.round((l / n) * 10) / 10)];
  console.error(c.id, out[c.id][0][11], out[c.id][1][6]);
  await new Promise((ok) => setTimeout(ok, 1200));
}
console.log(JSON.stringify(out));
