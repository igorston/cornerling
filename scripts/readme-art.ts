/** Grava do próprio jogo as imagens do README: npm run build && npx tsx scripts/readme-art.ts */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { apng, png } from './png';

const ZOOM = 3, OUT = 'docs/img';
interface Frame { w: number; h: number; data: string; }
const b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' });
const p = await b.newPage({ viewport: { width: 900, height: 620 } });
await p.goto(`${pathToFileURL(resolve('Cornerling.html')).href}?debug=1&speed=0`);
await p.waitForFunction(() => (window as any).__pet);
await p.evaluate(() => {
  const w = window as any, s = w.__scene, q = w.__pet;
  s.hour = 11; s.month = 0; w.__sky('clear'); q.traveler = true; q.pauseEvery = 0;
  /** Avança o jogo e copia a tela, em pixels originais, com um recorte opcional. */
  w.shoot = (dt: number, x = 0, cw = 0) => {
    q.update(dt); s.update(dt); s.app.render();
    const c = s.app.canvas as HTMLCanvasElement, o = document.createElement('canvas');
    o.width = cw || c.width; o.height = c.height;
    const g = o.getContext('2d')!;
    g.drawImage(c, -x, 0);
    let t = '';
    for (const v of g.getImageData(0, 0, o.width, o.height).data) t += String.fromCharCode(v);
    return { w: o.width, h: o.height, data: btoa(t) };
  };
  w.pose = (o: any) => {
    s.sky.first = true;
    const life = { ...q.life, element: o.element ?? 'normal', stage: o.stage ?? 'baby', bornAt: q.now - ({ baby: 0.1, teen: 3, adult: 9 } as any)[o.stage ?? 'baby'] * 864e5 };
    Object.assign(q, { life, x: 100, y: 0, facing: 1, needs: { food: 80, water: 80, energy: 70, fun: 70, ...o.need }, love: o.love ?? 60, sinceCare: 0, sulkT: o.sulk ?? 0, prideT: o.pride ?? 0, weather: null, cloud: null, jet: null, pack: 0, wet: 0, worn: {}, ball: null, meat: null });
    q.patience.stress = o.stress ?? 0;
    q.begin(o.act ?? 'rest');
  };
});
const big = (f: Frame): { w: number; h: number; px: Uint8Array } => {
  const src = Buffer.from(f.data, 'base64'), w = f.w * ZOOM, h = f.h * ZOOM, px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (Math.floor(y / ZOOM) * f.w + Math.floor(x / ZOOM)) * 4; px.set(src.subarray(s, s + 4), (y * w + x) * 4); }
  return { w, h, px };
};
mkdirSync(OUT, { recursive: true });

// Animação: recebe a carne, assa, come e lambe os beiços.
await p.evaluate(() => { const w = window as any; w.pose({ need: { food: 40 }, love: 85 }); w.__pet.ask('feed'); });
const frames: ReturnType<typeof big>[] = [];
for (let i = 0; i < 96; i++) frames.push(big(await p.evaluate(() => (window as any).shoot(0.11)) as Frame));
writeFileSync(`${OUT}/demo.png`, apng(frames[0].w, frames[0].h, frames.map((f) => f.px), 110));

/** Várias cenas lado a lado, cada uma recortada em volta do pet. */
async function strip(name: string, list: { o: object; steps: number }[], cw = 84): Promise<void> {
  const got: ReturnType<typeof big>[] = [];
  for (const { o, steps } of list) {
    await p.evaluate((o) => (window as any).pose(o), o);
    for (let i = 0; i < steps; i++) await p.evaluate(() => (window as any).shoot(0.1));
    got.push(big(await p.evaluate(([cw]) => (window as any).shoot(0.1, Math.round((window as any).__pet.x - cw / 2 + 2), cw), [cw]) as Frame));
  }
  const gap = 2 * ZOOM, W = got.reduce((a, g) => a + g.w + gap, -gap), H = got[0].h, px = new Uint8Array(W * H * 4);
  let x = 0;
  for (const g of got) { for (let y = 0; y < H; y++) px.set(g.px.subarray(y * g.w * 4, (y + 1) * g.w * 4), (y * W + x) * 4); x += g.w + gap; }
  writeFileSync(`${OUT}/${name}.png`, png(W, H, px));
}
const N = (food: number, water: number, energy: number, fun: number) => ({ food, water, energy, fun });
await strip('idades', [{ o: { stage: 'baby' }, steps: 6 }, { o: { stage: 'teen' }, steps: 6 }, { o: { stage: 'adult' }, steps: 6 }], 110);
await strip('elementos', ['normal', 'fire', 'ice', 'earth', 'thunder'].map((element) => ({ o: { element, act: 'breathe' }, steps: { ice: 34, thunder: 36, earth: 19 }[element] ?? 18 })), 112);
await strip('humores', [
  { o: { act: 'express', love: 90 }, steps: 8 }, { o: { act: 'express', need: N(80, 45, 70, 70) }, steps: 8 }, { o: { act: 'express', need: N(80, 80, 30, 70) }, steps: 12 },
  { o: { act: 'express', stress: 70 }, steps: 8 }, { o: { act: 'express', sulk: 60 }, steps: 8 }, { o: { act: 'express', pride: 60 }, steps: 8 },
]);
/** Uma cena inteira. */
async function scene(name: string, prepare: string, steps: number): Promise<void> {
  await p.evaluate((code) => new Function('q', 's', 'pose', code)((window as any).__pet, (window as any).__scene, (window as any).pose), prepare);
  for (let i = 0; i < steps; i++) await p.evaluate(() => (window as any).shoot(0.1));
  const f = big(await p.evaluate(() => (window as any).shoot(0.1)) as Frame);
  writeFileSync(`${OUT}/${name}.png`, png(f.w, f.h, f.px));
}
await scene('foco', "pose({ stage: 'teen' }); q.startFocus(25); q.focus.start -= 8 * 6e4; q.focus.end -= 8 * 6e4; q.x = q.readX;", 60);
await scene('casa', "pose({ stage: 'teen', act: 'hoard' }); q.focus = null; q.coins = 120; q.house = ['tree', 'rock', 'rug']; q.decor = { back: 'tree', side: 'rock', floor: 'rug' }; q.x = 70;", 14);
await b.close();
