// Uma batida de asa, quadro a quadro, nas três idades e dos dois lados: node scripts/flight.mjs saida.png
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const BEAT = { baby: 0.4, teen: 0.56, adult: 0.82 }, N = 10;
const b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' });
const p = await b.newPage({ viewport: { width: 900, height: 620 } });
await p.goto(`${pathToFileURL(resolve('Cornerling.html')).href}?debug=1`);
await p.waitForFunction(() => window.__pet);
await p.evaluate(() => { window.__speed(0); window.__pet.update = () => {}; window.__sky('clear'); window.__scene.hour = 12; });
const shots = [];
for (const stage of ['baby', 'teen', 'adult']) for (const facing of [1, -1]) for (let i = 0; i < N; i++) {
  // As últimas são planando, entre as batidas.
  const at = i < N - 1 ? (i / (N - 1)) * BEAT[stage] + 0.001 : BEAT[stage] * 4 + 0.6;
  await p.evaluate(([stage, facing, at]) => {
    const q = window.__pet, s = window.__scene;
    Object.assign(q, { x: 105, y: 12, pose: 'glide', facing, act: 'glide', worn: {} });
    q.life = { ...q.life, stage, element: 'normal', size: 1 };
    s.rig.poseT = 9;
    for (let k = 0; k < 8; k++) { s.rig.t = at; s.update(0.0001); }
    s.rig.turn = facing;
    s.rig.t = at;
    s.update(0.0001);
    s.app.render();
  }, [stage, facing, at]);
  await p.waitForTimeout(60);
  const box = await p.locator('.stage canvas').boundingBox();
  shots.push({ label: `${stage} ${i}`, png: (await p.screenshot({ clip: { x: box.x + box.width * 0.5 - 180, y: box.y, width: 360, height: box.height } })).toString('base64') });
}
await p.setViewportSize({ width: N * 172, height: 600 });
await p.setContent(`<body style="margin:0;background:#222;color:#fff;font:11px sans-serif;display:grid;grid-template-columns:repeat(${N},170px);gap:2px">${shots.map((s) => `<div>${s.label}<br><img width=170 src="data:image/png;base64,${s.png}"></div>`).join('')}`);
await p.screenshot({ path: process.argv[2], fullPage: true });
await b.close();
