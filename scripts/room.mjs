// O lado de dentro das casinhas, por espécie, hora e tempo: npm run build && node scripts/room.mjs saida.png [nível]
import { chromium } from '@playwright/test'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const [out, level = '1'] = process.argv.slice(2), b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' }), errs = [];
const CASES = [['dia', 12, 'clear', 'teen', 'rest', 110, 12], ['fim de tarde, chuva', 17.8, 'rain', 'baby', 'sit', 90, 16], ['noite, dormindo', 21, 'clear', 'adult', 'sleep'], ['adulto', 10, 'cloudy', 'adult', 'rest', 100, 10], ['neve', 14, 'snow', 'baby', 'sleep']];
const rows = await Promise.all(['dragon', 'capybara', 'dog'].map(async (kind) => {
  const p = await b.newPage({ viewport: { width: 457, height: 520 } }), shots = []; p.on('pageerror', (e) => errs.push(`${kind}: ${e.message}`));
  await p.goto(`${pathToFileURL(path.resolve(process.env.HTML ?? 'Cornerling.html')).href}?debug=1&pet=${kind}`); await p.waitForFunction(() => window.__pet);
  for (const [name, hour, sky, stage, act, x, z] of CASES) {
    await p.evaluate(([hour, sky, stage, act, x, z, level]) => { const q = window.__pet, s = window.__scene; window.__speed(0); window.__sky(sky); q.sky = sky; s.hour = q.hour = hour; Object.assign(q, { traveler: true, pauseEvery: 0, visitors: [], must: [], needs: { food: 80, water: 80, energy: 60, fun: 80 }, coins: 60, decor: { ...q.decor, den: `den-${level}` } });
      q.life = { ...q.life, name: 'P', stage, size: 1, bornAt: q.now - { baby: .3, teen: 3, adult: 9 }[stage] * 864e5 }; q.where = 'home'; q.crossing = null; q.y = 0; q.v = 0; q.begin(act); if (act === 'sleep') { q.x = q.bedX; q.z = q.tz = 21; q.step = 1; } else { q.x = x; q.z = q.tz = z; } s.jump('home'); s.sky.first = true; s.camera.reset(); q.wait = 99; for (let i = 0; i < 40; i++) { q.update(0.05); s.update(0.05); } s.app.render(); }, [hour, sky, stage, act, x, z, level]);
    shots.push([name, (await p.locator('.stage').screenshot()).toString('base64')]);
  } await p.close(); return [kind, shots]; }));
const s = await b.newPage({ viewport: { width: 5 * 446 + 10, height: 300 } });
await s.setContent(`<body style="margin:0;background:#666;color:#fff;font:14px sans-serif">${rows.map(([k, l]) => `<div style="display:flex;gap:4px">${l.map(([n, d]) => `<div>${k}: ${n}<br><img width=440 src="data:image/png;base64,${d}"></div>`).join('')}</div>`).join('')}`);
await s.screenshot({ path: out, fullPage: true }); await b.close(); console.log(errs.length ? errs : 'sem erros');
