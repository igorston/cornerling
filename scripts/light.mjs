// A luz de cada hora, o fundo e as sombras: npm run build && node scripts/light.mjs saida.png [dragon|capybara] [céu] [mês]
import { chromium } from '@playwright/test'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const [out, kind = 'dragon', sky = 'clear', month] = process.argv.slice(2), errs = [], shots = [];
const b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' }), p = await b.newPage({ viewport: { width: 457, height: 700 } });
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`${pathToFileURL(path.resolve('Cornerling.html')).href}?debug=1&pet=${kind}`); await p.waitForFunction(() => window.__pet);
const box = await p.locator('.stage').boundingBox();
for (const [zoom, hours] of [[0, [6.3, 7.5, 9, 12, 15, 17, 18.2, 19, 22]], [-1, [7.5, 12, 17, 22]]]) for (const hour of hours) {
  await p.evaluate(([hour, zoom, sky, month]) => { const q = window.__pet, s = window.__scene; window.__speed(0); q.update = () => {}; window.__sky(sky); q.sky = sky; q.traveler = true; q.coins = 90; q.life.name = 'P'; q.life.stage = 'teen'; if (!q.yard.length) q.furnish(['den-2', 'tree', 'lantern', 'fence', 'castle', 'fountain', 'boat', 'lights']); Object.assign(q, { act: 'sit', pose: 'sit', x: 205, y: 0, z: 9, tz: 9, facing: 1, pack: sky === 'snow' ? 1 : 0 }); s.hour = q.hour = hour; if (month) s.month = Number(month); s.sky.first = true; if (s.zoom !== zoom) s.setZoom(zoom - s.zoom); s.camera.reset(); for (let i = 0; i < 80; i++) s.update(0.05); s.app.render(); }, [hour, zoom, sky, month]);
  shots.push([`${kind} ${sky} ${Math.floor(hour)}h${String(Math.round((hour % 1) * 60)).padStart(2, '0')}${zoom ? ', inteiro' : ''}`, (await p.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: 190 } })).toString('base64')]);
}
const s = await b.newPage({ viewport: { width: 1300, height: 300 } });
await s.setContent(`<body style="margin:0;background:#777;font:12px sans-serif;display:grid;grid-template-columns:repeat(3,425px);gap:4px">${shots.map(([n, d]) => `<div>${n}<br><img style="width:425px" src="data:image/png;base64,${d}"></div>`).join('')}`);
await s.screenshot({ path: out, fullPage: true }); await b.close(); console.log(errs.length ? errs : 'sem erros');
