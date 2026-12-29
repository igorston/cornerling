// A lagoa em cada hora e clima, com quem está na margem: npm run build && node scripts/lake.mjs saida.png
import { chromium } from '@playwright/test'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' }), errs = [], url = pathToFileURL(path.resolve('Cornerling.html')).href;
const J = [['parado', 12, 'clear', 'idle'], ['bebendo', 12, 'clear', 'drink'], ['se admira', 12, 'clear', 'proud'], ['tarde', 17.3, 'clear', 'idle'], ['crepúsculo', 18.2, 'clear', 'drink'], ['noite', 22, 'clear', 'idle'], ['chuva', 14, 'rain', 'idle'], ['neve', 12, 'snow', 'idle'], ['banho', 12, 'clear', 'bathe'], ['inteiro, noite', 21, 'clear', 'idle', -1]];
const rows = await Promise.all([['dragon', 'teen'], ['capybara', 'adult']].map(async ([kind, stage]) => {
  const p = await b.newPage({ viewport: { width: 457, height: 700 } }), out = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${url}?debug=1&pet=${kind}`); await p.waitForFunction(() => window.__pet);
  const box = await p.locator('.stage').boundingBox();
  for (const [name, hour, sky, pose, zoom = 0] of J) {
    await p.evaluate(([stage, hour, sky, pose, zoom]) => { const q = window.__pet, s = window.__scene; window.__speed(0); q.update = () => {}; window.__sky(sky); q.traveler = true; q.life = { ...q.life, stage, name: 'P', size: 1 }; if (!q.yard.length) q.furnish(['boat', 'fountain']); const bath = pose === 'bathe'; Object.assign(q, { act: bath ? 'bathe' : pose === 'drink' ? 'drink' : 'sit', step: 1, pose: bath ? 'lie' : pose, facing: 1, y: 0, z: bath ? 12 : pose === 'proud' ? 23 : 9, tz: 9, x: bath ? q.shore + 28 : pose === 'proud' ? q.shore + 11 - q.reach : q.sip - q.stretch, pack: sky === 'snow' ? 1 : 0, iced: sky === 'snow' }); s.hour = q.hour = hour; s.sky.first = true; if (s.zoom !== zoom) s.setZoom(zoom - s.zoom); s.camera.reset(); for (let i = 0; i < 60; i++) { q.sky = sky; s.update(0.05); } s.app.render(); }, [stage, hour, sky, pose, zoom]);
    out.push([`${kind}: ${name}`, (await p.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: 190 } })).toString('base64')]);
  }
  await p.close(); return out;
}));
const s = await b.newPage({ viewport: { width: 1300, height: 300 } });
await s.setContent(`<body style="margin:0;background:#777;font:12px sans-serif;display:grid;grid-template-columns:repeat(3,425px);gap:4px">${rows.flat().map(([n, d]) => `<div>${n}<br><img style="width:425px" src="data:image/png;base64,${d}"></div>`).join('')}`);
await s.screenshot({ path: process.argv[2], fullPage: true }); await b.close(); console.log(errs.length ? errs : 'sem erros');
