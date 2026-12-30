// O lado de dentro das casinhas, por espécie, nível, hora e tempo: npm run build && node scripts/room.mjs saida.png [vazio]
import { chromium } from '@playwright/test'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const [out, empty] = process.argv.slice(2), b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' }), errs = [];
const ALL = ['hearth', 'shelf', 'pouf', 'table', 'lamp', 'vase', 'basket', 'cushions', 'painting', 'clock'], SMALL = ['hearth', 'pouf', 'painting', 'vase', 'cushions', 'clock'];
const CASES = [['nível 1, dia', 1, 12, 'clear', 'teen', 'rest', 110, 12, SMALL], ['nível 1, noite', 1, 21, 'clear', 'adult', 'sleep', 0, 0, SMALL], ['nível 2, chuva', 2, 16, 'rain', 'baby', 'sit', 110, 10, ALL], ['nível 3, dia', 3, 10, 'clear', 'adult', 'rest', 150, 6, ALL], ['nível 3, noite', 3, 21, 'clear', 'teen', 'sit', 120, 8, ALL]];
const rows = await Promise.all(['dragon', 'capybara', 'dog'].map(async (kind) => {
  const p = await b.newPage({ viewport: { width: 720, height: 460 } }), shots = []; p.on('pageerror', (e) => errs.push(`${kind}: ${e.message}`));
  await p.goto(`${pathToFileURL(path.resolve(process.env.HTML ?? 'Cornerling.html')).href}?debug=1&pet=${kind}`); await p.waitForFunction(() => window.__pet);
  await p.addStyleTag({ content: '#home { width: 648px !important; height: 190px !important; }' });
  for (const [name, level, hour, sky, stage, act, x, z, items] of CASES) {
    await p.evaluate(([hour, sky, stage, act, x, z, level, items]) => { const q = window.__pet, s = window.__scene; window.__speed(0); window.__sky(sky); q.sky = sky; s.hour = q.hour = hour; Object.assign(q, { traveler: true, pauseEvery: 0, visitors: [], must: [], needs: { food: 80, water: 80, energy: 60, fun: 80 }, coins: 60 });
      q.life = { ...q.life, name: 'P', stage, size: 1, bornAt: q.now - { baby: .3, teen: 3, adult: 9 }[stage] * 864e5 }; q.decor = {}; q.furnish([`den-${level}`, ...items]); q.where = 'home'; q.crossing = null; q.y = 0; q.v = 0; q.begin(act); if (act === 'sleep') { q.x = q.bedX; q.z = q.tz = 21; q.step = 1; } else { q.x = x; q.z = q.tz = z; } s.jump('home'); s.fit(document.querySelector('.stage').clientWidth, 190, 1); s.sky.first = true; s.camera.reset(); q.wait = 99; for (let i = 0; i < 30; i++) { q.update(0.05); s.update(0.05); } s.app.render(); }, [hour, sky, stage, act, x, z, level, empty ? [] : items]);
    shots.push([name, (await p.locator('.stage').screenshot()).toString('base64')]);
  } await p.close(); return [kind, shots]; }));
const s = await b.newPage({ viewport: { width: 1320, height: 300 } });
await s.setContent(`<body style="margin:0;background:#666;color:#fff;font:14px sans-serif;display:flex;flex-wrap:wrap;gap:6px">${rows.map(([k, l]) => l.map(([n, d]) => `<div>${k}: ${n}<br><img src="data:image/png;base64,${d}"></div>`).join('')).join('')}`);
await s.screenshot({ path: out, fullPage: true }); await b.close(); console.log(errs.length ? errs : 'sem erros');
