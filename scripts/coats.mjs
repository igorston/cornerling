// Todas as pelagens, comuns e raras: node scripts/coats.mjs saida.png [espécie] [idade]
import { chromium } from '@playwright/test'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const [out, kind = 'capybara', stage = 'adult'] = process.argv.slice(2), b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' }), errs = [], rows = [];
const POSES = [['sit', 0], ['walk', 0], ['walk', -1], ['walk', 1], ['sleep', 0]], RARES = [null, 'albino', 'shiny'];
const p = await b.newPage({ viewport: { width: 457, height: 700 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`${pathToFileURL(path.resolve(process.env.HTML ?? 'Cornerling.html')).href}?debug=1&pet=${kind}`); await p.waitForFunction(() => window.__pet);
const box = await p.locator('.stage').boundingBox(), els = await p.evaluate(() => Object.entries(window.__pet.sp.variants).map(([id, v]) => [id, v.name]));
for (const [el, name] of els) { const shots = []; for (const rare of RARES) for (const [pose, way] of POSES) {
  const at = await p.evaluate(([el, pose, way, stage, rare]) => { const q = window.__pet, s = window.__scene; window.__speed(0); q.update = () => {}; window.__sky('clear'); q.sky = 'clear'; s.hour = q.hour = 12; q.traveler = true; q.life = { ...q.life, element: el, rare, stage, size: 1, name: 'P' }; Object.assign(q, { act: 'rest', pose, way, facing: 1, x: 200, y: 0, z: 9, tz: 9 }); s.sky.first = true; s.camera.reset(); for (let i = 0; i < 8; i++) s.update(0.15); s.t = 1; s.update(0.001); s.app.render(); return s.toCss(200, 9); }, [el, pose, way, stage, rare]);
  shots.push((await p.screenshot({ clip: { x: box.x + at.x - 70, y: box.y + 30, width: 140, height: 130 } })).toString('base64'));
} rows.push([name, shots]); }
const s = await b.newPage({ viewport: { width: 15 * 142 + 60, height: 300 } });
await s.setContent(`<body style="margin:0;background:#222;color:#fff;font:14px sans-serif">${rows.map(([n, l]) => `<div>${n}: comum, albino e brilhante</div><div style="display:flex;gap:2px">${l.map((d, i) => `<img width=140 style="margin-left:${i % 5 || !i ? 0 : 14}px" src="data:image/png;base64,${d}">`).join('')}</div>`).join('')}`);
await s.screenshot({ path: out, fullPage: true }); await b.close(); console.log(errs.length ? errs : 'sem erros');
