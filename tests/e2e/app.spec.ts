import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const FILE = pathToFileURL(resolve(process.env.APP_FILE ?? 'Cornerling.html')).href;
const shot = (n: string) => `test-results/telas/${n}.png`;
const DAY = 86_400_000;

async function boot(page: Page) {
  const errors: string[] = [], requests: string[] = [];
  // A janelinha é outra página: os erros do laço aparecem nela.
  const watch = (pg: Page) => {
    pg.on('pageerror', (e) => errors.push(e.message));
    pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    pg.on('request', (r) => { if (!/^(file|data|blob|about):/.test(r.url())) requests.push(r.url()); });
  };
  watch(page);
  page.context().on('page', watch);
  await page.goto(`${FILE}?debug=1`);
  await ready(page);
  return { errors, requests };
}
const ready = (page: Page) => page.waitForFunction(() => (window as any).__pet);
async function float(page: Page): Promise<Page> {
  const [pip] = await Promise.all([page.context().waitForEvent('page'), page.getByRole('button', { name: 'Soltar a janelinha' }).click()]);
  await page.waitForTimeout(600);
  return pip;
}
/** Roda no navegador com o dragão (`p`) e a cena (`s`). */
const pet = <T, A>(page: Page, f: (p: any, s: any, a: A) => T, a?: A): Promise<T> =>
  page.evaluate(([code, arg]) => new Function('p', 's', 'a', `return (${code})(p, s, a)`)((window as any).__pet, (window as any).__scene, arg), [f.toString(), a] as const) as Promise<T>;

test('janelinha: solta, anda com a aba minimizada e volta', async ({ page }) => {
  const { errors, requests } = await boot(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: shot('00-pagina') });
  const pip = await float(page);
  // A escala do monitor arredonda alguns pixels.
  const [w, h] = await pip.evaluate(() => [innerWidth, innerHeight]);
  expect(Math.abs(w - 420) + Math.abs(h - 190)).toBeLessThan(8);
  const cdp = await page.context().newCDPSession(page);
  const { windowId } = await cdp.send('Browser.getWindowForTarget');
  await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'minimized' } });
  await page.waitForTimeout(1000);
  const a = await pet(page, (p) => p.sinceCare);
  await page.waitForTimeout(3000);
  const b = await pet(page, (p) => p.sinceCare);
  expect(b - a).toBeGreaterThan(2.5);
  expect(b - a).toBeLessThan(3.6);
  await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } });
  await page.evaluate(() => (window as any).__floating.win.close());
  await expect(page.locator('#home canvas')).toBeVisible();
  // Clicar na página também solta.
  const [again] = await Promise.all([page.context().waitForEvent('page'), page.locator('#hint').click()]);
  await expect(again.locator('canvas')).toBeVisible();
  expect([errors, requests]).toEqual([[], []]);
});

test('insistir até ele soprar na barra, que se recupera à vista', async ({ page }) => {
  const { errors } = await boot(page);
  const pip = await float(page);
  await pet(page, (p) => { p.needs = { food: 30, water: 70, energy: 70, fun: 70 }; p.begin('rest'); });
  await pip.mouse.move(200, 60);
  const feed = pip.getByRole('button', { name: /^Alimentar/ });
  for (let i = 0; i < 40 && (await pet(page, (p) => p.act)) !== 'scorch'; i++) { await feed.click({ force: true }); await pip.waitForTimeout(400); if (i === 7) await pip.screenshot({ path: shot('02-bravo') }); }
  await pip.waitForTimeout(1500);
  await pip.screenshot({ path: shot('03-sopro') });
  await page.waitForFunction(() => (window as any).__pet.patience.isBroken);
  await pip.waitForTimeout(1500);
  await pip.screenshot({ path: shot('04-barra-queimada') });
  await expect(feed).toHaveAttribute('aria-disabled', 'true');
  await expect(feed).toHaveAccessibleName(/se recuperando/);
  await expect(pip.getByRole('button', { name: 'Modo quieto' })).not.toHaveAttribute('aria-disabled', 'true');
  await pip.waitForTimeout(11000);
  await pip.screenshot({ path: shot('05-barra-melhorando') });
  await page.waitForFunction(() => !(window as any).__pet.patience.isBroken);
  await pip.waitForTimeout(400);
  await expect(feed).toHaveAccessibleName('Alimentar');
  expect(errors).toEqual([]);
});

test('só com o teclado, dentro da janelinha', async ({ page }) => {
  const { errors } = await boot(page);
  await page.keyboard.press('Tab');
  while (!(await page.evaluate(() => document.activeElement?.id === 'float'))) await page.keyboard.press('Tab');
  const [pip] = await Promise.all([page.context().waitForEvent('page'), page.keyboard.press('Enter')]);
  await pip.waitForTimeout(500);
  await pet(page, (p) => { p.needs = { food: 50, water: 50, energy: 70, fun: 50 }; p.begin('rest'); });
  await pip.keyboard.press('Tab');
  await expect(pip.getByRole('button', { name: 'Alimentar' })).toBeFocused();
  await pip.waitForTimeout(400);
  await pip.screenshot({ path: shot('06-foco') });
  await pip.keyboard.press('Enter');
  expect(await pet(page, (p) => p.act)).toBe('meat');
  await pip.keyboard.press('2');
  expect(await pet(page, (p) => p.queue)).toBe('water');
  await expect(pip.getByRole('button', { name: 'Dar água, na fila' })).toBeVisible();
  await expect(pip.locator('[aria-live]')).toHaveText(/quando terminar/);
  await pip.keyboard.press('m');
  await expect(pip.getByRole('menuitem', { name: 'Lojinha' })).toBeFocused();
  await pip.waitForTimeout(300);
  await pip.screenshot({ path: shot('13-lista') });
  await pip.keyboard.press('ArrowUp');
  await expect(pip.getByRole('menuitem', { name: 'Ajustes' })).toBeFocused();
  await pip.keyboard.press('ArrowUp');
  await pip.keyboard.press('Enter');
  await expect(pip.getByRole('dialog', { name: 'Álbum' })).toBeVisible();
  await expect(pip.getByRole('heading', { name: 'Álbum' })).toBeFocused();
  await pip.keyboard.press('Escape');
  await expect(pip.getByRole('dialog')).toHaveCount(0);
  await expect(pip.getByRole('menu')).toHaveCount(0);
  await expect(pip.getByRole('button', { name: 'Menu' })).toBeFocused();
  // Digitar no nome não dispara atalhos.
  await pip.keyboard.press('Enter');
  await pip.getByRole('menuitem', { name: 'Ajustes' }).click();
  await pip.getByLabel('Nome').fill('Brasa 12m');
  await pip.getByLabel('Nome').press('3');
  expect(await pet(page, (p) => [p.life.name, p.queue])).toEqual(['Brasa 12m3', 'water']);
  expect(errors).toEqual([]);
});

test('painéis, loja, cópia de segurança e acessibilidade', async ({ page }) => {
  const { errors } = await boot(page);
  await pet(page, (p) => { p.life.name = 'Brasa'; p.coins = 70; p.album = [{ name: 'Faísca', element: 'thunder', temper: 'hot', gen: 1, bornAt: p.now - 2e9, leftAt: p.now - 5e8 }]; p.life.gen = 2; p.cards = [{ gen: 1, place: 3, at: p.now }]; });
  const audit = async (where: string) => {
    const { violations } = await new AxeBuilder({ page }).include('body').analyze();
    expect(violations.map((v) => `${where}: ${v.id} ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  };
  await page.locator('.stage').hover();
  await page.waitForTimeout(400);
  await audit('barra');
  const go = async (name: string) => {
    if (await page.getByRole('dialog').count()) await page.getByRole('button', { name: 'Voltar' }).click();
    else await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('menuitem', { name }).click();
    await expect(page.getByRole('dialog')).toHaveCount(1);
  };
  await page.getByRole('button', { name: 'Menu' }).click();
  await audit('lista');
  // Clicar fora fecha a lista sem fazer carinho no dragão.
  const love = await pet(page, (p) => p.love);
  await page.mouse.click(...(await page.locator('.stage').boundingBox().then((b) => [b!.x + b!.width * 0.45, b!.y + b!.height * 0.6] as const)));
  await expect(page.getByRole('menu')).toHaveCount(0);
  expect(await pet(page, (p) => p.love)).toBeLessThanOrEqual(love);
  await go('Ajustes');
  await audit('ajustes');
  await page.locator('.stage').screenshot({ path: shot('07-menu') });
  await page.getByLabel('Texto e botões maiores').check();
  await audit('ajustes grande');
  await page.locator('.stage').screenshot({ path: shot('08-menu-grande') });
  await page.getByLabel('Texto e botões maiores').uncheck();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar cópia' }).click()]);
  const copy = readFileSync((await file.path())!);
  await go('Lojinha');
  await audit('loja');
  await page.getByRole('button', { name: /Comprar por 15\s+Cartola/ }).click();
  await page.locator('.stage').screenshot({ path: shot('09-loja') });
  expect(await pet(page, (p) => [p.coins, p.worn.hat])).toEqual([55, 'hat']);
  await go('Álbum');
  await audit('album');
  await page.locator('.stage').screenshot({ path: shot('10-album') });
  await go('Ajustes');
  const pick = (name: string, buffer: Buffer) => page.locator('input[type=file]').setInputFiles({ name, mimeType: 'text/plain', buffer });
  await pick('ruim.txt', Buffer.from('nada'));
  await expect(page.getByText('não é uma cópia válida')).toBeVisible();
  await pick('boa.txt', copy);
  await page.getByRole('button', { name: 'Trocar' }).click();
  expect(await pet(page, (p) => [p.coins, p.items, p.life.name])).toEqual([70, [], 'Brasa']);
  expect(errors).toEqual([]);
});

test('continua de onde parou, cresce com a janela fechada e só uma aba comanda', async ({ page, context }) => {
  const { errors } = await boot(page);
  await pet(page, (p) => { p.needs = { food: 30, water: 80, energy: 80, fun: 80 }; p.coins = 42; p.begin('rest'); p.ask('feed'); });
  await page.waitForTimeout(1200);
  const before = await pet(page, (p) => [p.act, p.coins, Math.round(p.x)]);
  await page.reload();
  await ready(page);
  const after = await pet(page, (p) => [p.act, p.coins, Math.round(p.x)]);
  expect(after.slice(0, 2)).toEqual(before.slice(0, 2));
  expect(Math.abs((after[2] as number) - (before[2] as number))).toBeLessThan(25);

  const other = await context.newPage();
  await other.goto(`${FILE}?debug=1`);
  await expect(other.getByText('já está aberto em outra aba')).toBeVisible();
  await other.close();

  // Finge três dias fora.
  await pet(page, (p, _s, d) => { p.life.bornAt -= 3 * d; p.now -= 3 * d; p.life.bornAt += 1000; }, DAY);
  await page.waitForTimeout(300);
  expect(await pet(page, (p) => p.life.stage)).toBe('teen');
  expect(errors).toEqual([]);
});

test('capturas: ações, humores, idades, elementos e climas', async ({ page }) => {
  test.setTimeout(240_000);
  const { errors } = await boot(page);
  const pip = await float(page);
  const snap = async (name: string, wait: number) => { await pip.waitForTimeout(wait); await pip.screenshot({ path: shot(name) }); };
  const set = (o: { stage?: string; element?: string; act?: string; x?: number; need?: object; hour?: number; love?: number; stress?: number; sulk?: number; pride?: number; worn?: object }) =>
    pet(page, (p, s, o: any) => {
      s.hour = o.hour ?? 12; s.month = 0;
      p.needs = { food: 80, water: 80, energy: 70, fun: 70, ...o.need }; p.love = o.love ?? 60; p.sinceCare = 0; p.y = 0;
      p.patience.stress = o.stress ?? 0; p.sulkT = o.sulk ?? 0; p.prideT = o.pride ?? 0; p.drops = []; p.ball = p.meat = p.mouse = p.queue = p.weather = p.egg = null; p.fire = 0;
      const days = ({ baby: 0.1, teen: 3, adult: 9 } as any)[o.stage ?? 'baby'];
      p.life = { ...p.life, stage: o.stage ?? 'baby', element: o.element ?? 'normal', bornAt: p.now - days * 864e5 };
      p.house = Object.values(o.worn ?? {}); p.worn = o.worn ?? {};
      p.x = o.x ?? 110; p.facing = 1; p.begin(o.act ?? 'rest');
    }, o);
  const N = (food: number, water: number, energy: number, fun: number) => ({ food, water, energy, fun });
  const moods: [string, Parameters<typeof set>[0]][] = [
    ['feliz', { love: 90 }], ['brincalhao', { need: N(80, 80, 80, 85) }], ['carente', { love: 20 }], ['entediado', { need: N(80, 80, 70, 48) }], ['fome', { need: N(45, 80, 70, 70) }], ['sede', { need: N(80, 45, 70, 70) }],
    ['sono', { need: N(80, 80, 30, 70) }], ['nervoso', { stress: 70 }], ['emburrado', { sulk: 60 }], ['orgulhoso', { pride: 60 }],
  ];
  for (const [n, o] of moods) { await set({ ...o, act: 'express' }); await snap(`humor-${n}`, 900); }
  await set({ act: 'breathe' }); await snap('acao-fogo', 1900);
  await set({ act: 'stretch' }); await snap('acao-espreguica', 900);
  await set({ act: 'refuse' }); await snap('acao-recusa', 700);
  await set({}); await pet(page, (p) => p.ask('feed')); await page.waitForFunction(() => (window as any).__pet.act === 'meat' && (window as any).__pet.step === 1); await snap('acao-assa', 1000);
  await set({ act: 'campfire', hour: 22, x: 105 }); await page.waitForFunction(() => (window as any).__pet.fire > 0 && (window as any).__pet.pose === 'lie'); await snap('acao-fogueira', 700);
  for (const stage of ['teen', 'adult']) {
    await set({ stage }); await snap(`idade-${stage}`, 700);
    await set({ stage, act: 'glide' }); await snap(`idade-${stage}-plana`, 1300);
    await set({ stage, act: 'sleep', x: 28 }); await snap(`idade-${stage}-dorme`, 1500);
    await set({ stage, act: 'drink', x: 160 }); await snap(`idade-${stage}-bebe`, 1900);
  }
  for (const element of ['fire', 'ice', 'earth', 'thunder']) {
    await set({ element, stage: element === 'ice' ? 'teen' : 'adult', act: 'breathe', x: 70 }); await snap(`elemento-${element}`, 1900);
    await snap(`elemento-${element}-clima`, 8500);
  }
  await pet(page, (_p, s) => { s.nextBolt = 0; }); await snap('raio', 550);
  await set({ worn: { hat: 'santa', neck: 'scarf', eyes: 'glasses' } }); await snap('enfeites-filhote', 600);
  await set({ stage: 'adult', worn: { hat: 'straw', neck: 'scarf', eyes: 'mask' } }); await snap('enfeites-adulto', 600);
  await set({ stage: 'adult', x: 130 });
  await pet(page, (p) => { p.life.bornAt = p.now - 16 * 864e5; p.egg = { x: 72, laidAt: p.now - 4 * 36e5, bonusMin: 0, warmedAt: 0, element: 'ice', temper: 'calm', size: 1 }; });
  await snap('ovo', 600);
  await pip.getByRole('button', { name: 'Abrir o ovo' }).click();
  await page.waitForFunction(() => (window as any).__pet.act === 'farewell' && (window as any).__pet.step === 1); await snap('nasce', 1200);
  await page.waitForFunction(() => (window as any).__pet.farness > 0.2); await snap('parte-1', 100);
  await page.waitForFunction(() => (window as any).__pet.farness > 0.6); await snap('parte-2', 100);
  await page.waitForFunction(() => (window as any).__pet.album.length > 0); await snap('filhote-novo', 900);
  expect(await pet(page, (p) => [p.life.element, p.life.stage])).toEqual(['ice', 'baby']);
  expect(errors).toEqual([]);
});

test('alto contraste e movimento reduzido', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  const { errors } = await boot(page);
  await expect.poll(() => page.evaluate(() => (window as any).__scene.calm)).toBe(true);
  await page.locator('.stage').hover();
  await pet(page, (p) => { p.needs.food = 20; p.begin('breathe'); });
  await page.waitForTimeout(1800);
  await page.locator('.stage').screenshot({ path: shot('11-alto-contraste') });
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.locator('.stage').screenshot({ path: shot('12-alto-contraste-menu') });
  await page.getByRole('menuitem', { name: 'Ajustes' }).click();
  expect(errors).toEqual([]);
});
