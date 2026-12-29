// O quintal em cada estação, e o que ele faz nela: npm run build && node scripts/seasons.mjs saida.png
import { chromium } from '@playwright/test'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' }), errs = [], url = pathToFileURL(path.resolve('Cornerling.html')).href;
const J = [['verão', 0, 12], ['outono', 3, 12], ['inverno', 6, 12], ['primavera', 9, 12]];
const rows = await Promise.all(['dragon', 'capybara', 'dog'].map(async (kind) => {
  const p = await b.newPage({ viewport: { width: 457, height: 700 } }), out = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${url}?debug=1&pet=${kind}`); await p.waitForFunction(() => window.__pet);
  const box = await p.locator('.stage').boundingBox();
  for (const [name, month] of J) for (const [what, hour, zoom, act] of [['inteiro', 12, -1, 0], ['de perto', 12, 0, 0], ['o que ele faz', month === 0 ? 18 : month === 6 ? 8 : 12, 0, 1]]) {
    await p.evaluate(([month, hour, zoom, act]) => { const q = window.__pet, s = window.__scene; window.__speed(0); window.__sky('clear'); q.sky = 'clear'; q.traveler = true; q.coins = 0; q.coinWait = q.sceneWait = 9e9; q.life.stage = 'teen'; q.life.name = 'P'; if (!q.yard.length) q.furnish(['tree', 'fence', 'den-1']); s.month = q.month = month; s.hour = q.hour = hour; q.needs = { food: 85, water: 85, energy: 85, fun: 85 }; q.kicked = 0; q.x = 200; q.y = 0; q.z = q.tz = 8; q.begin(act ? 'season' : 'sit'); s.sky.first = true; s.setZoom(zoom < 0 ? -9 : 0); s.camera.reset(); let n = 0; for (let i = 0; i < 900; i++) { q.must = []; q.update(0.05); s.update(0.05); if (!act && i > 60) break; if (act && q.act === 'season' && q.step === 1 && ++n > (month === 0 ? 100 : 36)) break; } s.app.render(); }, [month, hour, zoom, act]);
    out.push([`${kind}: ${name}, ${what}`, (await p.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: 190 } })).toString('base64')]);
  }
  await p.close(); return out;
}));
const s = await b.newPage({ viewport: { width: 1300, height: 300 } });
await s.setContent(`<body style="margin:0;background:#777;font:12px sans-serif;display:grid;grid-template-columns:repeat(3,425px);gap:4px">${rows.flat().map(([n, d]) => `<div>${n}<br><img style="width:425px" src="data:image/png;base64,${d}"></div>`).join('')}`);
await s.screenshot({ path: process.argv[2], fullPage: true }); await b.close(); console.log(errs.length ? errs : 'sem erros');
