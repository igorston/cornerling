// Quanto o jogo pesa no computador, no uso real: Edge com janela, janelinha solta e a aba minimizada.
// npm run build && node scripts/cost.mjs [segundos por cena]
// Mede o tempo de processador e a memória de todos os processos deste navegador. 100% = um núcleo inteiro.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { cpus } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const secs = Number(process.argv[2] ?? 12), file = pathToFileURL(resolve(process.env.APP_FILE ?? 'Cornerling.html')).href;
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge', headless: false, args: [`--window-position=${process.env.PW_WINDOW ?? '-1880,40'}`], ignoreDefaultArgs: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
const root = await browser.newBrowserCDPSession(), page = await (await browser.newContext({ viewport: null })).newPage();
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const usage = async () => (await root.send('SystemInfo.getProcessInfo')).processInfo;
async function measure(name) {
  const frames = () => page.evaluate(() => window.__frames ?? 0), n = await frames(), a = await usage(), t = Date.now();
  await wait(secs);
  const drawn = (await frames()) - n, b = await usage(), s = (Date.now() - t) / 1000, by = {};
  for (const p of b) { const was = a.find((q) => q.id === p.id)?.cpuTime ?? 0, k = { browser: 'navegador', renderer: 'página', GPU: 'vídeo' }[p.type] ?? 'outros'; by[k] = (by[k] ?? 0) + ((p.cpuTime - was) / s) * 100; }
  const ids = b.map((p) => p.id).join(','), mb = Number(execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${ids} -ErrorAction SilentlyContinue | Measure-Object PrivateMemorySize64 -Sum).Sum/1MB`]).toString().trim().replace(',', '.'));
  const all = Object.values(by).reduce((x, y) => x + y, 0);
  console.log(`${name.padEnd(30)} ${all.toFixed(1).padStart(5)}% de um núcleo  (${(all / cpus().length).toFixed(2)}% do computador)  ${(drawn / s).toFixed(1).padStart(4)} quadros/s  memória ${mb.toFixed(0)} MB  | ${Object.entries(by).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
}
console.log(`${cpus()[0].model.trim()}, ${cpus().length} núcleos lógicos, ${secs} s por cena\n`);
await page.goto('about:blank');
await wait(4);
await measure('navegador vazio');
await page.goto(`${file}?debug=1`);
await page.waitForFunction(() => window.__pet);
await page.evaluate(() => { const a = window.__scene.app, r = a.render.bind(a); window.__frames = 0; a.render = () => { window.__frames++; r(); }; });
await Promise.all([page.context().waitForEvent('page'), page.getByRole('button', { name: 'Soltar a janelinha' }).click()]);
const cdp = await page.context().newCDPSession(page), { windowId } = await cdp.send('Browser.getWindowForTarget');
await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'minimized' } });
await wait(3);
const set = (o) => page.evaluate((o) => {
  const p = window.__pet;
  p.life.name = 'P'; p.life.stage = 'adult'; p.life.bornAt = p.now - 9 * 864e5; p.traveler = true; p.coinWait = 9e9;
  p.house = []; p.decor = {}; p.furnish(Object.values(o.decor ?? {})); if (o.act === 'sleep') { p.x = p.bedX; p.z = p.tz = 20; }
  p.needs = { food: 85, water: 85, energy: o.act === 'sleep' ? 20 : 85, fun: 85 };
  if (o.many) { p.coins = 9e5; for (const i of ['castle', 'tree', 'toadstool', 'toadstool', 'fence', 'rock', 'rock', 'lantern', 'lantern', 'lantern', 'windmill', 'telescope']) p.buy(i); p.must = []; }
  if (o.zoom !== undefined) window.__scene.setZoom(o.zoom);
  window.__scene.hour = p.hour = o.hour ?? 12; window.__sky(o.sky ?? 'clear'); p.begin(o.act ?? 'rest');
  // Já deitado, na caminha de dentro, e a vista com ele: o caminho até lá não é o que se mede.
  if (o.act === 'sleep') { if (p.den && p.where) { p.where = 'home'; p.z = p.tz = 21; window.__scene.jump('home'); } p.x = p.bedX; p.step = 1; }
}, o);
const full = { back: 'swing', side: 'fountain', floor: 'fence', pond: 'boat', sky: 'lights', den: 'den-3', bed: 'bed-cloud' };
for (const [name, o] of [['dia claro, sem casa', {}], ['dia claro, casa cheia', { decor: full }], ['tempestade, casa cheia', { decor: full, sky: 'storm' }], ['noite, casa cheia', { decor: full, hour: 21 }], ['quintal inteiro, 16 objetos', { decor: full, zoom: -9, many: true }], ['dormindo', { decor: full, act: 'sleep', zoom: 0 }]]) { await set(o); await wait(4); await measure(name); }
const heap = await cdp.send('Runtime.getHeapUsage');
console.log(`\nmemória só do jogo (JavaScript): ${(heap.usedSize / 1e6).toFixed(0)} MB`);
await browser.close();
