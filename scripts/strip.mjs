// Uma ação quadro a quadro, de perto, nas três idades: npm run build && node scripts/strip.mjs saida.png [drink|depth|nest] [dragon|capybara]
import { chromium } from '@playwright/test'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const [out, what = 'drink', only] = process.argv.slice(2), url = pathToFileURL(path.resolve('Cornerling.html')).href;
const b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' }), N = Number(process.env.N ?? 8), errs = [];
async function row(kind, stage, den = '', bed = '') {
  const p = await b.newPage({ viewport: { width: 457, height: 700 } }), shots = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${url}?debug=1&pet=${kind}`); await p.waitForFunction(() => window.__pet);
  await p.evaluate(([stage, what, den, bed]) => { const q = window.__pet, s = window.__scene; window.__prefs.seen = ['drag', 'focus']; q.life.name = 'P'; q.life.stage = stage; q.life.bornAt = q.now - { baby: 0.1, teen: 3, adult: 9 }[stage] * 864e5; q.traveler = true; q.coinWait = 9e9; q.needs = { food: 85, water: 60, energy: 85, fun: 85 }; s.hour = 12; window.__sky('clear');
    if (what === 'nest') { q.house = [den, bed].filter(Boolean); if (den) q.decor.den = den; if (bed) q.decor.bed = bed; q.x = q.bedX + 16; q.z = q.tz = den ? 5 : 14; q.begin('sleep'); } else if (what === 'drink') { q.x = q.sip - q.reach - 10; q.z = q.tz = 9; q.begin('drink'); } else { q.x = 200; q.z = q.tz = 1; q.begin('walk'); q.target = 212; q.tz = 38; }
    s.camera.reset(); }, [stage, what, den, bed]);
  const box = await p.locator('.stage').boundingBox();
  for (let i = 0; i < N; i++) {
    if (what === 'depth' && i === N / 2) await p.evaluate(() => { const q = window.__pet; q.begin('walk'); q.target = 200; q.tz = 1; });
    await p.waitForTimeout(what === 'nest' ? 640 : what === 'drink' ? 420 : 380);
    const at = await p.evaluate(() => { const q = window.__pet, c = window.__scene.toCss(q.x, q.z); return c; });
    shots.push((await p.screenshot({ clip: { x: Math.max(0, Math.min(457 - 170, box.x + at.x - (what === 'drink' ? 70 : 85))), y: box.y, width: 170, height: 190 } })).toString('base64'));
  }
  await p.close(); return [`${kind} ${stage} ${den} ${bed}`, shots];
}
const HOMES = [['', ''], ['', 'bed-leaf'], ['den-1', ''], ['den-2', 'bed-cushion'], ['den-3', 'bed-cloud']];
const rows = await Promise.all(what === 'nest' ? HOMES.map(([d, c], i) => row(only ?? 'dragon', ['baby', 'teen', 'baby', 'teen', 'adult'][i], d, c)) : (only ? [only] : ['dragon', 'capybara']).flatMap((k) => ['baby', 'teen', 'adult'].map((s) => row(k, s))));
const s = await b.newPage({ viewport: { width: N * 172, height: 300 } });
await s.setContent(`<body style="margin:0;background:#777;font:12px sans-serif">${rows.map(([n, f]) => `<div>${n}</div><div style="display:flex;gap:2px">${f.map((d) => `<img style="width:170px" src="data:image/png;base64,${d}">`).join('')}</div>`).join('')}`);
await s.screenshot({ path: out, fullPage: true }); await b.close(); console.log(errs.length ? errs : 'sem erros');
