// O céu de costume em cada cidade, mês a mês: aberto ou nublado, pelo que foi a maioria dos dias de 2016 a 2020,
// no arquivo histórico do Open-Meteo. Roda só aqui, na hora de desenvolver; o jogo leva a tabela pronta.
// npx tsx scripts/usual.mjs  →  imprime as linhas de `USUAL`, em src/data/normals.ts
import { CITIES } from '../src/data/cities.ts';

for (const c of CITIES) {
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${c.lat}&longitude=${c.lon}&start_date=2016-01-01&end_date=2020-12-31&daily=cloud_cover_mean&timezone=America%2FSao_Paulo`;
  let d = null;
  for (let tries = 0; tries < 5 && !d; tries++) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) d = (await r.json()).daily;
    else await new Promise((ok) => setTimeout(ok, 15000));
  }
  if (!d) throw new Error(`sem dados para ${c.id}`);
  const n = Array.from({ length: 12 }, () => [0, 0]);
  d.time.forEach((t, i) => { const v = d.cloud_cover_mean[i]; if (Number.isFinite(v)) n[Number(t.slice(5, 7)) - 1][v >= 75 ? 1 : 0]++; });
  console.log(`  '${c.id}': '${n.map(([a, b]) => (b > a ? 'n' : 'a')).join('')}',`);
  await new Promise((ok) => setTimeout(ok, 700));
}
