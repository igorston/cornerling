// Antes e depois, montado: node scripts/before.mjs saida.png antes.html [idade] [espécie]
import { chromium } from '@playwright/test'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const [out, old, stage = 'baby', kind = 'dragon'] = process.argv.slice(2), b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' }), rows = [], errs = [];
const POSES = [['sit', 0], ['walk', 0], ['walk', -1], ['walk', 1], ['glide', 0], ['sleep', 0]];
for (const file of [old, 'Cornerling.html']) {
  const p = await b.newPage({ viewport: { width: 457, height: 700 } }); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${pathToFileURL(path.resolve(file)).href}?debug=1&pet=${kind}`); await p.waitForFunction(() => window.__pet);
  const box = await p.locator('.stage').boundingBox(), els = await p.evaluate(() => Object.keys(window.__pet.sp.variants));
  for (const el of els) { const shots = []; for (const [pose, way] of POSES) {
    const at = await p.evaluate(([el, pose, way, stage]) => { const q = window.__pet, s = window.__scene; window.__speed(0); q.update = () => {}; window.__sky('clear'); q.sky = 'clear'; s.hour = q.hour = 12; q.traveler = true; q.life = { ...q.life, element: el, stage, size: 1, name: 'P' }; Object.assign(q, { act: 'rest', pose, way, facing: 1, x: 200, y: pose === 'glide' ? 6 : 0, z: 9, tz: 9 }); s.sky.first = true; s.camera.reset(); for (let i = 0; i < 24; i++) s.update(0.05); s.app.render(); return s.toCss(200, 9); }, [el, pose, way, stage]);
    shots.push((await p.screenshot({ clip: { x: box.x + at.x - 70, y: box.y + 20, width: 140, height: 140 } })).toString('base64'));
  } rows.push([el, file === old ? 0 : 1, shots]); }
  await p.close();
}
const els = [...new Set(rows.map((r) => r[0]))], s = await b.newPage({ viewport: { width: 12 * 142 + 20, height: 300 } });
await s.setContent(`<body style="margin:0;background:#222;color:#fff;font:13px sans-serif">${els.map((e) => `<div>${e}: antes, à esquerda; depois, à direita</div><div style="display:flex;gap:2px">${[0, 1].map((k) => rows.find((r) => r[0] === e && r[1] === k)[2].map((d) => `<img width=140 src="data:image/png;base64,${d}">`).join('')).join('<i style="width:16px"></i>')}</div>`).join('')}`);
await s.screenshot({ path: out, fullPage: true }); await b.close(); console.log(errs.length ? errs : 'sem erros');
