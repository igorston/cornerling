import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const FILE = pathToFileURL(resolve(process.env.APP_FILE ?? 'Cornerling.html')).href;
const shot = (n: string) => `test-results/telas/${n}.png`;
const DAY = 86_400_000;

function watchAll(page: Page) {
  const errors: string[] = [], requests: string[] = [];
  // A janelinha é outra página: os erros do laço aparecem nela.
  const watch = (pg: Page) => {
    pg.on('pageerror', (e) => errors.push(e.message));
    pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    pg.on('request', (r) => { if (!/^(file|data|blob|about):/.test(r.url())) requests.push(r.url()); });
  };
  watch(page);
  page.context().on('page', watch);
  return { errors, requests };
}
async function boot(page: Page) {
  const seen = watchAll(page);
  await page.goto(`${FILE}?debug=1`);
  await ready(page);
  return seen;
}
const ready = (page: Page) => page.waitForFunction(() => (window as any).__pet);
async function float(page: Page): Promise<Page> {
  const [pip] = await Promise.all([page.context().waitForEvent('page'), page.getByRole('button', { name: 'Soltar a janelinha' }).click()]);
  await page.waitForTimeout(600);
  return pip;
}
/** Roda no navegador com o dragão (`p`) e a cena (`s`). */
/** As espécies: os testes que valem para todas rodam uma vez para cada. */
const KINDS = ['dragon', 'capybara', 'dog'];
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
  await expect(pip.getByRole('button', { name: 'Foco' })).not.toHaveAttribute('aria-disabled', 'true');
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
  await expect(pip.getByRole('button', { name: 'Levar para beber, na fila' })).toBeVisible();
  await expect(pip.locator('[aria-live]')).toHaveText(/quando terminar/);
  // O humor aparece como medidor, com o nome do humor.
  await pet(page, (p) => { p.spirit = 22; });
  await expect(pip.getByRole('meter', { name: 'Humor' })).toHaveAttribute('aria-valuenow', '22');
  await pip.keyboard.press('m');
  await expect(pip.getByRole('menuitem', { name: 'Ficha' })).toBeFocused();
  await pip.waitForTimeout(300);
  await pip.screenshot({ path: shot('13-lista') });
  await pip.keyboard.press('ArrowUp');
  await expect(pip.getByRole('menuitem', { name: 'Arrumar a casa' })).toBeFocused();
  await pip.keyboard.press('ArrowUp');
  await expect(pip.getByRole('menuitem', { name: 'Opções' })).toBeFocused();
  await pip.keyboard.press('ArrowUp');
  await pip.keyboard.press('Enter');
  await expect(pip.getByRole('dialog', { name: 'Álbum' })).toBeVisible();
  // O foco cai na aba aberta, e as setas trocam de tela, dando a volta.
  const tab = (name: string) => pip.getByRole('tab', { name });
  await expect(tab('Álbum')).toBeFocused();
  await pip.keyboard.press('ArrowRight');
  await expect(tab('Opções')).toBeFocused();
  await pip.keyboard.press('ArrowRight');
  await expect(tab('Ficha')).toBeFocused();
  await expect(pip.getByRole('dialog', { name: 'Ficha' })).toBeVisible();
  await expect(tab('Ficha')).toHaveAttribute('aria-selected', 'true');
  await expect(tab('Álbum')).toHaveAttribute('aria-selected', 'false');
  await pip.keyboard.press('Escape');
  await expect(pip.getByRole('dialog')).toHaveCount(0);
  await expect(pip.getByRole('menu')).toHaveCount(0);
  await expect(pip.getByRole('button', { name: 'Menu' })).toBeFocused();
  // Digitar no nome não dispara atalhos.
  await pip.keyboard.press('Enter');
  await pip.getByRole('menuitem', { name: 'Ficha' }).click();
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
    if (await page.getByRole('dialog').count()) await page.getByRole('tab', { name }).click();
    else { await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('menuitem', { name }).click(); }
    await expect(page.getByRole('dialog')).toHaveCount(1);
  };
  await page.getByRole('button', { name: 'Menu' }).click();
  await audit('lista');
  // Clicar fora fecha a lista sem fazer carinho no dragão.
  const love = await pet(page, (p) => p.love);
  await page.mouse.click(...(await page.locator('.stage').boundingBox().then((b) => [b!.x + b!.width * 0.45, b!.y + b!.height * 0.6] as const)));
  await expect(page.getByRole('menu')).toHaveCount(0);
  expect(await pet(page, (p) => p.love)).toBeLessThanOrEqual(love);
  await go('Opções');
  await audit('ajustes');
  await page.locator('.stage').screenshot({ path: shot('07-menu') });
  await page.getByLabel('Texto e botões maiores').check();
  await audit('ajustes grande');
  await page.locator('.stage').screenshot({ path: shot('08-menu-grande') });
  await page.getByLabel('Texto e botões maiores').uncheck();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar cópia' }).click()]);
  const copy = readFileSync((await file.path())!);
  await go('Ficha');
  await audit('ficha');
  await page.locator('.stage').screenshot({ path: shot('08-ficha') });
  await go('Lojinha');
  await audit('loja');
  const kind = async (name: string) => { await page.getByRole('button', { name, exact: true }).click(); await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true'); };
  await kind('Enfeites');
  // Primeiro se escolhe na prateleira, e só o botão do painel compra.
  const item = async (name: RegExp) => { await page.getByRole('radio', { name }).click(); await expect(page.getByRole('radio', { name })).toHaveAttribute('aria-checked', 'true'); };
  const deal = (name: RegExp) => page.locator('.detail').getByRole('button', { name });
  await item(/^Cartola: 15 moedas$/);
  expect(await pet(page, (p) => p.coins)).toBe(70);
  await deal(/^Comprar\s+15\s+Cartola$/).click();
  await expect(page.getByRole('radio', { name: 'Cartola: Em uso' })).toBeVisible();
  await expect(deal(/^Tirar\s+Cartola/)).toBeVisible();
  await expect(page.locator('.detail')).toContainText('Comprado! É para sempre.');
  // As setas andam pela prateleira.
  await page.getByRole('radio', { name: /^Cartola/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: /^Cachecol/ })).toBeFocused();
  await expect(page.getByRole('radio', { name: /^Cachecol/ })).toHaveAttribute('aria-checked', 'true');
  await audit('loja, enfeites');
  await page.locator('.stage').screenshot({ path: shot('09-loja') });
  await kind('Quintal');
  await item(/^Tapete/);
  await deal(/^Comprar\s+35/).click();
  expect(await pet(page, (p) => [p.coins, p.has('rug')])).toEqual([20, true]);
  // O que falta não se compra, e a tela diz quanto falta.
  // Dos pequenos, dá para ter mais de um, e o seguinte custa menos.
  await pet(page, (p) => { p.coins = 100; });
  await item(/^Cerca florida/);
  await deal(/^Comprar\s+40/).click();
  await deal(/^Mais\s+24\s+Moedas\s+Cerca florida$/).click();
  // Os dois botões cabem no painel.
  await pet(page, (p) => { p.coins = 60; });
  await page.waitForTimeout(400);
  for (const b of await page.locator('.deals .btn').all()) { const r = (await b.boundingBox())!, d = (await page.locator('.detail').boundingBox())!; expect(r.x + r.width).toBeLessThanOrEqual(d.x + d.width); }
  await pet(page, (p) => { p.coins = 36; });
  expect(await pet(page, (p) => [p.coins, p.owned('fence'), p.yard.filter((o: any) => o.id === 'fence').length])).toEqual([36, 2, 2]);
  await item(/^Cerca florida/);
  await expect(page.locator('.detail')).toContainText('Você tem 2 de 3.');
  await pet(page, (p) => { p.coins = 20; });
  await item(/^Árvore: 90 moedas, faltam 70$/);
  await deal(/^Faltam 70\s+Moedas\s+Árvore$/).click({ force: true });
  await expect(page.locator('.detail')).toContainText('Ganhe moedas');
  // Caminha e livro têm seção própria, e o que se compra fica em uso.
  await kind('Cantinho');
  // A moradia tem o nome da espécie, e cada nível espera o anterior.
  await expect(page.getByRole('radio', { name: /^Toca de pedra/ })).toBeVisible();
  await item(/^Gruta de cristal: Depois/);
  await deal(/^Depois/).click({ force: true });
  await expect(page.locator('.detail')).toContainText('um nível por vez');
  await pet(page, (p) => { p.coins = 100; });
  await item(/^Capa azul/);
  await deal(/^Comprar\s+25/).click();
  await item(/^Nuvem: 80 moedas, faltam 5$/);
  await deal(/^Faltam 5/).click({ force: true });
  await item(/^Ninho de folhas/);
  await deal(/^Comprar\s+50/).click();
  expect(await pet(page, (p) => [p.coins, p.decor.book, p.decor.bed])).toEqual([25, 'book-blue', 'bed-leaf']);
  await audit('loja, cantinho');
  await pet(page, (p) => { p.coins = 20; });
  await kind('Petiscos');
  await item(/^Pão de queijo/);
  await expect(deal(/^Dar\s+12/)).toBeVisible();
  await page.locator('.stage').screenshot({ path: shot('09-loja-petiscos') });
  expect(await pet(page, (p) => [p.coins, p.worn.hat])).toEqual([20, 'hat']);
  await go('Álbum');
  await audit('album');
  await page.locator('.stage').screenshot({ path: shot('10-album') });
  await go('Opções');
  const pick = (name: string, buffer: Buffer) => page.locator('input[type=file]').setInputFiles({ name, mimeType: 'text/plain', buffer });
  await pick('ruim.txt', Buffer.from('nada'));
  await expect(page.getByText('não é uma cópia válida')).toBeVisible();
  await pick('boa.txt', copy);
  await page.getByRole('button', { name: 'Trocar' }).click();
  expect(await pet(page, (p) => [p.coins, p.house, p.life.name])).toEqual([70, [], 'Brasa']);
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

for (const sp of KINDS) test(`bebendo na lagoa, a boca chega à água em toda idade: ${sp}`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${FILE}?debug=1&pet=${sp}`);
  await ready(page);
  for (const stage of ['baby', 'teen', 'adult']) {
    await pet(page, (p, _s, stage: string) => {
      Object.assign(p, { forever: true, visitors: [], egg: null, must: [], queue: null, focus: null, iced: false, meat: null, drops: [], needs: { food: 80, water: 20, energy: 80, fun: 80 } });
      p.life = { ...p.life, stage, bornAt: p.now - ({ baby: 0.1, teen: 3, adult: 9 } as any)[stage] * 864e5 };
      p.x = p.sip - p.reach - 15;
      p.begin('drink');
    }, stage);
    await page.waitForFunction(() => (window as any).__pet.pose === 'drink' && (window as any).__pet.t > 1.2);
    const gap = await pet(page, (p, s) => { const m = s.rig.mouth(); return Math.hypot(m.x - p.sip, m.y - 1 + p.z); });
    expect(gap, `${sp} ${stage}`).toBeLessThan(2.5);
  }
  expect(errors).toEqual([]);
});

test('capturas: ações, humores, idades, elementos e climas', async ({ page }) => {
  test.setTimeout(420_000);
  const { errors } = await boot(page);
  const pip = await float(page);
  const snap = async (name: string, wait: number) => { await pip.waitForTimeout(wait); await pip.screenshot({ path: shot(name) }); };
  const set = (o: { stage?: string; element?: string; act?: string; x?: number; need?: object; hour?: number; love?: number; stress?: number; sulk?: number; pride?: number; joy?: number; worn?: object; decor?: object; coins?: number; sky?: string }) =>
    pet(page, (p, s, o: any) => {
      s.hour = o.hour ?? 12; s.month = 0;
      p.needs = { food: 80, water: 80, energy: 70, fun: 70, ...o.need }; p.love = o.love ?? 60; p.sinceCare = 0; p.y = 0;
      p.patience.stress = o.stress ?? 0; p.sulkT = o.sulk ?? 0; p.prideT = o.pride ?? 0; p.joyT = o.joy ?? 0; p.neglect = 0; p.coins = o.coins ?? 0; p.decor = {}; p.traveler = true; p.visitors = []; p.focus = null; p.puffy = null; p.flushT = 0; p.rainbowT = 0; p.must = []; p.drops = []; p.ball = p.meat = p.mouse = p.queue = p.weather = p.egg = null; p.fire = 0;
      const days = ({ baby: 0.1, teen: 3, adult: 9 } as any)[o.stage ?? 'baby'];
      p.life = { ...p.life, stage: o.stage ?? 'baby', element: o.element ?? 'normal', bornAt: p.now - days * 864e5 };
      (window as any).__sky(o.sky ?? 'clear'); p.house = Object.values(o.worn ?? {}); p.furnish(Object.values(o.decor ?? {})); p.worn = o.worn ?? {};
      p.x = o.x ?? 110; p.facing = 1; p.begin(o.act ?? 'rest');
    }, o);
  const N = (food: number, water: number, energy: number, fun: number) => ({ food, water, energy, fun });
  const moods: [string, Parameters<typeof set>[0]][] = [
    ['feliz', { love: 90 }], ['brincalhao', { joy: 60, need: N(80, 80, 80, 85) }], ['carente', { love: 20 }], ['entediado', { need: N(80, 80, 70, 41) }], ['fome', { need: N(30, 80, 70, 70) }], ['sede', { need: N(80, 30, 70, 70) }],
    ['sono', { need: N(80, 80, 22, 70) }], ['nervoso', { stress: 70 }], ['emburrado', { sulk: 60 }], ['orgulhoso', { pride: 60 }],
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
  for (const element of ['normal', 'fire', 'ice', 'earth', 'thunder']) {
    const stage = element === 'ice' ? 'teen' : element === 'normal' ? 'baby' : 'adult';
    await set({ element, stage, act: 'breathe', x: 70 }); await snap(`elemento-${element}`, 2200); await snap(`elemento-${element}-marca`, 2500);
    await set({ element, stage, act: 'ritual', x: 70 }); await snap(`ritual-${element}-1`, 1300); await snap(`ritual-${element}-2`, 1200);
    await snap(`ritual-${element}-clima`, 12000);
    await set({ element, stage, act: 'campfire', hour: 21, x: 70 }); await page.waitForFunction(() => (window as any).__pet.fire > 0 && (window as any).__pet.pose === 'lie'); await snap(`noite-${element}`, 2500);
  }
  await pet(page, (p) => { p.boltWait = 0; p.strike(150); }); await snap('raio', 300);
  await set({ worn: { hat: 'santa', neck: 'scarf', eyes: 'glasses' } }); await snap('enfeites-filhote', 600);
  await set({ stage: 'adult', worn: { hat: 'straw', neck: 'scarf', eyes: 'mask' } }); await snap('enfeites-adulto', 600);
  await set({ stage: 'adult', x: 130 });
  await pet(page, (p) => { p.life.bornAt = p.now - 16 * 864e5; p.egg = { x: 98, laidAt: p.now - 4 * 36e5, bonusMin: 0, warmedAt: 0, element: 'ice', temper: 'calm', size: 1 }; });
  await snap('ovo', 600);
  await pip.getByRole('button', { name: 'Abrir o ovo' }).click();
  await page.waitForFunction(() => (window as any).__pet.act === 'farewell' && (window as any).__pet.step === 1); await snap('nasce', 1200);
  await page.waitForFunction(() => (window as any).__pet.farness > 0.2); await snap('parte-1', 100);
  await page.waitForFunction(() => (window as any).__pet.farness > 0.6); await snap('parte-2', 100);
  await page.waitForFunction(() => (window as any).__pet.album.length > 0); await snap('filhote-novo', 900);
  expect(await pet(page, (p) => [p.life.element, p.life.stage])).toEqual(['ice', 'baby']);
  expect(errors).toEqual([]);
});

test('a interface cabe em toda largura, com letra comum ou grande, e os alvos têm tamanho', async ({ page }) => {
  const { errors } = await boot(page);
  const set = (code: string) => page.evaluate((c) => new Function('ui', 'prefs', 'pet', c)((window as any).__ui, (window as any).__prefs, (window as any).__pet), code);
  await set("prefs.pinned = true; prefs.seen = ['drag', 'focus']; pet.life.name = 'Brasa'; pet.coins = 188; pet.needs.food = 10");
  for (const width of [300, 420, 900]) for (const big of [false, true]) for (const screen of [null, 'pet', 'shop', 'album', 'settings', 'title:menu', 'title:wipe', 'title:pick', 'title:born', 'arrange']) {
    await page.locator('#home').evaluate((el, w) => { el.style.width = `${w}px`; }, width);
    await set(`prefs.big = ${big}; ui.hasSave = ui.canFloat = true; ui.saveLine = 'Brasa, adulto, 12ª geração'; ui.arrange = ${screen === 'arrange'}; if (ui.arrange) { pet.house = ['tree', 'rug', 'boat', 'rock']; pet.yard = []; pet.place('tree'); pet.place('boat'); ui.rev++; } ui.screen = ${JSON.stringify(screen?.startsWith('title') || screen === 'arrange' ? null : screen)}; ui.title = ${JSON.stringify(screen?.startsWith('title') ? screen.slice(6) : null)}`);
    await page.waitForTimeout(260);
    const bad = await page.evaluate(() => {
      const box = document.querySelector('.stage')!.getBoundingClientRect(), out: string[] = [];
      const open = !!document.querySelector('.sheet'), all = [...document.querySelectorAll<HTMLElement>(open ? '.sheet *' : document.querySelector('.title') ? '.title *' : document.querySelector('.arrange') ? '.arrange .tools *' : '.bar *')];
      const seen = (e: HTMLElement) => e.checkVisibility() && !e.closest('.sr') && e.getBoundingClientRect().width > 1;
      for (const e of all.filter(seen)) { const r = e.getBoundingClientRect(); if (r.right > box.right + 1 || r.left < box.left - 1) out.push(`fora: ${e.className || e.tagName}`); }
      // Alvos de pelo menos 24 px, como pede a WCAG 2.2.
      for (const e of all.filter((x) => seen(x) && x.matches('button, select, .check'))) { const r = e.getBoundingClientRect(); if (r.width < 24 || r.height < 24) out.push(`pequeno: ${e.textContent}`); }
      if (!open) { const kids = [...document.querySelectorAll<HTMLElement>('.bar .slot, .bar > .btn, .bar .hud > *')].filter(seen).map((e) => e.getBoundingClientRect()); kids.forEach((a, i) => kids.slice(i + 1).forEach((b) => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push('sobreposto na barra'); })); }
      return [...new Set(out)];
    });
    expect(bad, `${width} px, ${big ? 'grande' : 'normal'}, ${screen ?? 'barra'}`).toEqual([]);
  }
  await set("ui.screen = ui.title = null; ui.arrange = false; prefs.plain = true");
  await expect(page.locator('body')).toHaveClass(/plain/);
  expect(errors).toEqual([]);
});

test('na janelinha, a lojinha mostra a categoria inteira, sem rolar, e o botão de comprar', async ({ page }) => {
  const { errors } = await boot(page);
  const pip = await float(page);
  await page.evaluate(() => { const w = window as any; w.__pet.life.name = 'Brasa'; w.__pet.coins = 188; w.__pet.house = ['hat', 'tree']; w.__pet.worn = { hat: 'hat' }; w.__ui.screen = 'shop'; w.__ui.rev++; });
  // As cinco categorias ficam à vista, sem rolar.
  expect(await pip.locator('.kinds').evaluate((e) => [e.querySelectorAll('button').length, e.scrollHeight - e.clientHeight <= 1, Math.min(...[...e.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height)) >= 24])).toEqual([5, true, true]);
  for (const name of ['Petiscos', 'Enfeites', 'Quintal', 'Móveis', 'Cantinho']) {
    await pip.getByRole('button', { name, exact: true }).click();
    await pip.waitForTimeout(150);
    const [shelf, detail, body] = await Promise.all(['.shelf', '.detail .about', '.sheet .body'].map((s) => pip.locator(s).evaluate((e) => e.scrollHeight - e.clientHeight)));
    expect([name, shelf <= 1, detail <= 1, body <= 1]).toEqual([name, true, true, true]);
    await expect(pip.locator('.detail .buy')).toBeInViewport({ ratio: 1 });
    await pip.screenshot({ path: shot(`60-loja-${name}`) });
  }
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
  await page.getByRole('menuitem', { name: 'Opções' }).click();
  expect(errors).toEqual([]);
});

test('colo, chamado e foco na janelinha', async ({ page }) => {
  const { errors } = await boot(page);
  const pip = await float(page);
  const where = () => pet(page, (p, s) => { const r = s.app.canvas.getBoundingClientRect(); const at = s.toCss(p.x, p.y + p.z + 22); return { x: r.left + at.x, y: r.top + at.y, px: p.x, py: p.y, act: p.act, love: p.love }; });
  await pet(page, (p) => { p.needs = { food: 80, water: 60, energy: 80, fun: 80 }; p.traveler = true; p.begin('sit'); });
  await pip.mouse.move(380, 30);
  await pip.waitForTimeout(700);
  await pip.screenshot({ path: shot('20-dica') });
  await pip.getByRole('button', { name: 'Ok' }).click();
  await expect(pip.getByText('Arraste para')).toHaveCount(0);
  let a = await where();
  await pip.mouse.move(a.x, a.y);
  await pip.mouse.down();
  await pip.mouse.move(a.x + 40, a.y - 40, { steps: 5 });
  await pip.mouse.move(a.x + 60, a.y - 60, { steps: 5 });
  await pip.waitForTimeout(500);
  await pip.screenshot({ path: shot('21-colo') });
  const b = await where();
  expect(b.act).toBe('held');
  expect(b.py).toBeGreaterThan(10);
  expect(b.px).toBeGreaterThan(a.px + 10);
  expect(b.love).toBeCloseTo(a.love, 0);
  await pip.mouse.up();
  await expect.poll(async () => (await where()).py).toBe(0);
  // Clicar sem mover continua sendo carinho.
  await pet(page, (p) => { p.love = 40; p.begin('sit'); });
  await pip.waitForTimeout(300);
  a = await where();
  await pip.mouse.click(a.x, a.y);
  expect((await where()).love).toBeGreaterThan(45);
  // Clicar no chão chama.
  await pet(page, (p) => { p.x = 60; p.begin('sit'); });
  await pip.mouse.click(300, 128);
  expect((await where()).act).toBe('come');
  // Foco pelo botão do livro, na barra.
  await expect(pip.getByRole('menuitem', { name: 'Foco' })).toHaveCount(0);
  await pip.getByRole('button', { name: 'Foco', exact: true }).click();
  await page.waitForFunction(() => (window as any).__pet.act === 'read' && (window as any).__pet.step === 1);
  await pip.mouse.move(5, 5);
  await pip.waitForTimeout(800);
  await pip.screenshot({ path: shot('23-lendo') });
  // À noite, a vela mágica; na chuva, a redoma.
  await pet(page, (_p, s) => { s.hour = 21; });
  await pip.waitForTimeout(3500);
  await pip.screenshot({ path: shot('24-lendo-noite') });
  await pet(page, (p, s) => { s.hour = 12; (window as any).__sky('rain'); p.sky = 'rain'; });
  await pip.waitForTimeout(4000);
  await pip.screenshot({ path: shot('24-lendo-chuva') });
  expect(await pet(page, (_p, s) => !!s.sky.dome)).toBe(true);
  await pet(page, (p) => { (window as any).__sky('clear'); p.sky = 'clear'; });
  // Esquecido no foco, reclama.
  await pet(page, (p) => { p.nagWait = 0; });
  await page.waitForFunction(() => (window as any).__pet.act === 'nag' && (window as any).__pet.t > 1);
  await pip.screenshot({ path: shot('24-lendo-esquecido') });
  // Pelo atalho e pelo botão da barra, liga e desliga.
  await pip.keyboard.press('f');
  expect(await pet(page, (p) => p.focus)).toBeNull();
  await pip.keyboard.press('f');
  expect(await pet(page, (p) => p.focus.end)).toBe(0);
  const bar = pip.getByRole('button', { name: 'Foco', exact: true });
  await bar.hover();
  await expect(bar).toHaveAttribute('aria-pressed', 'true');
  await bar.click();
  expect(await pet(page, (p) => p.focus)).toBeNull();
  await bar.click();
  expect(await pet(page, (p) => p.focus.end)).toBe(0);
  await bar.click();
  expect(errors).toEqual([]);
});

test('tempo da cidade: só consulta se ligado, e falha em silêncio', async ({ page, context }) => {
  const asked: string[] = [];
  let reply: 'ok' | 'fail' = 'ok';
  await context.route(/^https?:/, (route) => { asked.push(route.request().url()); return reply === 'ok' ? route.fulfill({ json: { current: { weather_code: 63, wind_speed_10m: 4, temperature_2m: 19 }, daily: { time: ['2026-12-28'], temperature_2m_max: [24], temperature_2m_min: [17] } }, headers: { 'access-control-allow-origin': '*' } }) : route.abort(); });
  await page.goto(`${FILE}?debug=1`);
  await ready(page);
  await page.waitForTimeout(800);
  expect(asked).toEqual([]);
  await page.locator('.stage').hover();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('menuitem', { name: 'Opções' }).click();
  await page.getByLabel('Cidade').selectOption({ label: 'Brasília (DF)' });
  await expect.poll(() => pet(page, (p) => p.sky)).toBe('rain');
  await page.locator('.stage').screenshot({ path: shot('25-ajustes') });
  await page.waitForTimeout(1500);
  expect(asked.length).toBe(1);
  expect(asked[0]).toMatch(/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=-15\.8&longitude=-47\.9&current=weather_code,wind_speed_10m,temperature_2m&hourly=weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7$/);
  reply = 'fail';
  await page.getByLabel('Cidade').selectOption({ label: 'Recife (PE)' });
  await page.waitForTimeout(600);
  expect(asked.length).toBe(2);
  expect(await page.evaluate(() => (window as any).__prefs.city)).toBe('recife-pe');
  await page.getByLabel('Cidade').selectOption('');
  await page.waitForTimeout(600);
  expect(asked.length).toBe(2);
});

test('tempo da cidade ao abrir: nunca passa pelo imaginário, e reabrir já traz o último', async ({ page, context }) => {
  // Uma tarde em que o tempo imaginário é de tempestade; na cidade, faz sol. A resposta demora.
  await page.addInitScript(() => { const D = Date, off = new D(2027, 0, 6, 14, 5).getTime() - Number(sessionStorage.t0 ??= D.now()); (window as any).Date = class extends D { constructor(...a: any[]) { super(...((a.length ? a : [D.now() + off]) as [])); } static now() { return D.now() + off; } }; });
  let asked = 0;
  await context.route(/^https?:/, async (route) => { asked++; await new Promise((r) => setTimeout(r, 1500)); await route.fulfill({ json: { current: { weather_code: 0, wind_speed_10m: 4, temperature_2m: 25 }, daily: { time: ['2027-01-06'], temperature_2m_max: [27], temperature_2m_min: [18] } } }).catch(() => {}); });
  // Anota todo tempo pelo qual o pet passa, desde o primeiro quadro.
  const watch = () => page.evaluate(() => { const w = window as any, seen = (w.__skies = new Set([w.__pet.sky])); setInterval(() => seen.add(w.__pet.sky), 20); });
  const state = () => page.evaluate(() => { const w = window as any; return { skies: [...w.__skies], stamps: Object.keys(w.__pet.stamps).filter((k: string) => k.startsWith('sky:')), line: document.querySelector('.sky')?.getAttribute('aria-label') ?? '' }; });
  await page.goto(`${FILE}?debug=1`); await ready(page);
  expect(await pet(page, (p) => p.sky)).toBe('storm');
  await page.evaluate(() => { const w = window as any; w.__prefs.city = 'belo-horizonte-mg'; w.__ui.hasSave = true; w.__pet.stamps = {}; });
  await expect.poll(() => pet(page, (p) => p.sky)).toBe('clear');
  await page.waitForTimeout(3300);
  expect(asked).toBe(1);

  // Reabre: já vem com o sol da cidade, sem perguntar de novo.
  await page.reload(); await ready(page); await watch();
  await page.waitForTimeout(2200);
  expect((await state()).skies).toEqual(['clear']);
  expect(asked).toBe(1);

  // Com uma leitura velha, segue a previsão que veio com ela, de chuva, que não dá figurinha; e a resposta vence.
  await page.evaluate(() => { const w = window as any; const now = Date.now(); w.__prefs.reading = { city: 'belo-horizonte-mg', at: now - 20 * 36e5, sky: 'clear', from: now - 30 * 36e5, ahead: '3'.repeat(48) }; w.__pet.stamps = {}; });
  await page.waitForTimeout(3300);
  await page.reload(); await ready(page); await watch();
  expect((await state()).line).toContain('pela previsão de Belo Horizonte');
  await expect.poll(() => pet(page, (p) => p.sky)).toBe('clear');
  const end = await state();
  expect(end.skies).toEqual(['rain', 'clear']);
  expect(end.stamps.filter((k) => k !== 'sky:sun' && k !== 'sky:summer')).toEqual([]);
});

test('capturas: casa, tesouro, petiscos, visitas e céu', async ({ page }) => {
  test.setTimeout(240_000);
  const { errors } = await boot(page);
  const pip = await float(page);
  const snap = async (name: string, wait: number) => { await pip.waitForTimeout(wait); await pip.screenshot({ path: shot(name) }); };
  const set = (o: any) => pet(page, (p, s, o: any) => {
    s.hour = o.hour ?? 12; s.month = 0; (window as any).__sky(o.sky ?? 'clear');
    p.needs = { food: 80, water: 80, energy: 80, fun: 80 }; p.traveler = true; p.visitors = []; p.bug = null; p.weather = null; p.rainbowT = 0; p.fire = 0; p.must = []; p.patience.stress = 0; p.puffy = null; p.flushT = 0; p.treatWait = 0;
    const days = ({ baby: 0.1, teen: 3, adult: 9 } as any)[o.stage ?? 'teen'];
    p.life = { ...p.life, name: 'Brasa', stage: o.stage ?? 'teen', element: o.element ?? 'normal', bornAt: p.now - days * 864e5 };
    p.coins = o.coins ?? 0; p.house = []; p.decor = {}; p.furnish(Object.values(o.decor ?? {})); p.worn = {};
    p.x = o.x ?? 120; p.y = 0; p.facing = 1; p.begin(o.act ?? 'sit');
  }, o);
  await set({ coins: 6, decor: { back: 'tree', side: 'rock', floor: 'rug' } }); await snap('casa-arvore', 900);
  await set({ coins: 90, decor: { back: 'windmill', side: 'lantern', floor: 'rug' }, hour: 20, act: 'hoard', x: 70 }); await snap('casa-noite-tesouro', 1500);
  await set({ coins: 400, act: 'count', x: 95 }); await snap('tesouro-conta', 1500);
  await set({ coins: 20, decor: { side: 'rock' }, act: 'perch', x: 168 }); await snap('casa-pedra', 2500);
  for (const t of ['chili', 'icecream', 'mushroom']) { await set({ coins: 50 }); await pet(page, (p, _s, t) => p.giveTreat(t), t); await snap(`petisco-${t}`, t === 'chili' ? 2700 : 3000); }
  await snap('petisco-mushroom-efeito', 2500);
  await set({ coins: 50, element: 'fire' }); await pet(page, (p) => p.giveTreat('chili')); await page.waitForFunction(() => (window as any).__pet.act === 'breathe' && (window as any).__pet.t > 1.6); await snap('petisco-pimenta-sopro', 0);
  await set({ stage: 'adult', x: 70 });
  await pet(page, (p) => { p.album = ['ice', 'fire', 'earth', 'thunder'].map((element, i) => ({ name: 'P' + i, element, temper: 'calm', gen: i + 1, bornAt: 0, leftAt: 0 })); });
  await page.evaluate(() => { const p = (window as any).__pet; const mk = (element: string, at: number) => ({ life: { name: '', stage: 'adult', element, size: 0.82 }, x: 240, y: 34, facing: -1, pose: 'glide', from: 1, at, left: 60, t: 0 }); p.visitors = [mk('ice', 125), mk('fire', 165)]; });
  await snap('visita-chega', 2000);
  await snap('visita', 4500);
  await set({ act: 'butterfly' }); await snap('borboleta', 5000);
  await set({ act: 'rainbow' }); await snap('arco-iris', 6000);
  for (const sky of ['cloudy', 'rain', 'wind', 'fog', 'hot', 'cold', 'snow']) { await set({ sky, decor: { back: 'windmill' } }); await snap(`ceu-${sky}`, 7500); }
  for (const act of ['scratch', 'dig', 'mirror']) { await set({ act, x: act === 'mirror' ? 160 : 120 }); await snap(`gesto-${act}`, 1500); }
  expect(errors).toEqual([]);
});

test('capturas: tudo da casa junto, de dia e à noite', async ({ page }) => {
  const { errors } = await boot(page);
  for (const [n, back, side, floor, bed, hour, den] of [['50-casa-dia', 'castle', 'fountain', 'fence', 'bed-cushion', 12, 'den-1'], ['51-casa-noite', 'swing', 'telescope', 'rug', 'bed-cloud', 21, 'den-3'], ['52-casa-cogumelo', 'tree', 'toadstool', 'fence', 'bed-leaf', 12, 'den-2']] as const) {
    await pet(page, (p, s, o) => { p.decor = {}; p.furnish(Object.values(o.decor)); p.life.stage = 'adult'; s.hour = o.hour; p.begin('sit'); }, { decor: { back, side, floor, bed, den, pond: 'boat', sky: 'lights' }, hour });
    await page.waitForTimeout(900);
    await page.locator('.stage').screenshot({ path: shot(n) });
  }
  expect(errors).toEqual([]);
});

test('movimento: patas firmes, passo igual, nada arranca nem para de uma vez', () => {
  const { status, stdout } = spawnSync(process.execPath, ['scripts/motion.mjs', '--check'], { encoding: 'utf8' });
  expect(stdout.split('\n').slice(-3).join('\n')).toContain('Tudo dentro da meta');
  expect(status).toBe(0);
});

test('na lojinha e na cena, dá para mandar brincar com um item', async ({ page }) => {
  const { errors } = await boot(page);
  const pip = await float(page);
  await pet(page, (p) => { p.life.name = 'Brasa'; p.traveler = true; p.coinWait = 9e9; p.needs = { food: 85, water: 85, energy: 85, fun: 85 }; p.furnish(['fountain', 'rug']); p.x = 40; p.begin('sit'); });
  await page.evaluate(() => { (window as any).__ui.screen = 'shop'; });
  await pip.getByRole('button', { name: 'Quintal', exact: true }).click();
  await pip.getByRole('radio', { name: /^Fonte/ }).click();
  await pip.getByRole('button', { name: /^Usar\s+Fonte/ }).click();
  await expect(pip.getByRole('dialog')).toHaveCount(0);
  await expect.poll(() => pet(page, (p) => [p.act, p.toy])).toEqual(['toy', 'fountain']);
  await pet(page, (p) => { p.x = 260; p.begin('sit'); });
  await pip.waitForTimeout(2200);
  const at = await pet(page, (p, s) => { const o = p.yard.find((i: any) => i.id === 'fountain'); return s.toCss(o.x, o.z + 12); });
  await pip.mouse.click(at.x, at.y);
  await expect.poll(() => pet(page, (p) => [p.act, p.toy])).toEqual(['toy', 'fountain']);
  expect(errors).toEqual([]);
});

test('quintal: a câmera segue sem salto, o zoom é sempre inteiro, e quem está na frente cobre quem está atrás', async ({ browser }) => {
  for (const deviceScaleFactor of [1, 1.25, 1.5]) {
    const context = await browser.newContext({ viewport: { width: 457, height: 760 }, deviceScaleFactor }), page = await context.newPage(), errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${FILE}?debug=1`);
    await ready(page);
    const r = await page.evaluate(() => {
      const w = window as any, p = w.__pet, s = w.__scene, dpr = devicePixelRatio, zooms: number[] = [], bad: string[] = [];
      s.app.render = () => {};
      p.traveler = true;
      // Do mais longe ao mais perto: a ampliação é inteira em pixels da tela.
      s.setZoom(-9);
      const far = { w: s.w, all: s.w >= p.width || s.scale * dpr === 1 };
      for (let i = 0; i < 9; i++) { zooms.push(s.scale * dpr); s.setZoom(s.zoom + 1); }
      s.setZoom(0);
      // Passeia por uns minutos: ele nunca sai da vista, e a câmera nunca salta.
      let last = s.camera.x, v = 0, most = 0, still = 0;
      for (let i = 0; i < 30 * 240; i++) {
        p.needs = { food: 80, water: i % 1500 < 40 ? 10 : 80, energy: 80, fun: i % 2300 < 40 ? 10 : 80 };
        p.coinWait = i % 3000 === 10 ? 0 : p.coinWait; p.update(1 / 30); s.update(1 / 30); p.events.length = 0;
        const now = (s.camera.x - last) * 30;
        most = Math.max(most, Math.abs(now - v)); v = now; last = s.camera.x;
        if (p.x < s.camera.x + 6 || p.x > s.camera.x + s.w - 6) bad.push(`${p.act}: fora da vista`);
        if (p.z < -0.01 || p.z > 40.01) bad.push(`${p.act}: fora do quintal`);
        if (p.act !== 'bathe' && p.act !== 'held' && p.x > p.shore) bad.push(`${p.act}: sobre a lagoa`);
        if (p.pose === 'sleep' && now) still++;
      }
      // Ordem de desenho: do fundo para a frente.
      p.furnish(['fence']);
      const order = (z: number) => { p.z = p.tz = z; s.update(0.01); return Math.sign(s.rig.root.zIndex - s.sprites.get('fence').zIndex); };
      return { zooms, far, most, still, bad: [...new Set(bad)], order: [order(38), order(2)] };
    });
    for (const z of r.zooms) expect(Math.abs(z - Math.round(z)), `${deviceScaleFactor}: ${z}`).toBeLessThan(0.001);
    expect(new Set(r.zooms).size).toBeGreaterThanOrEqual(3);
    expect(r.far.all).toBe(true);
    expect(r.most, 'tranco da câmera, em px/s por quadro').toBeLessThan(25);
    expect([r.bad, r.still, r.order]).toEqual([[], 0, [-1, 1]]);
    expect(errors).toEqual([]);
    await context.close();
  }
});

test('zoom: roda, teclas e botão, e volta igual ao reabrir', async ({ page }) => {
  const { errors } = await boot(page);
  const pip = await float(page), zoom = () => pet(page, (_p, s) => s.zoom);
  await page.evaluate(() => { (window as any).__prefs.seen = ['drag', 'focus']; });
  await pip.mouse.move(200, 90);
  await pip.waitForTimeout(400);
  expect(await zoom()).toBe(0);
  await pip.mouse.wheel(0, 120);
  await expect.poll(zoom).toBeLessThan(0);
  await pip.waitForTimeout(500);
  await pip.screenshot({ path: shot('70-quintal-inteiro') });
  await pip.getByRole('button', { name: 'Ver de perto' }).click();
  await expect.poll(zoom).toBe(0);
  await pip.keyboard.press('-');
  await expect.poll(zoom).toBeLessThan(0);
  await page.waitForTimeout(3500);
  await page.reload();
  await ready(page);
  expect(await zoom()).toBeLessThan(0);
  expect(errors).toEqual([]);
});

test('arrumar a casa: com o mouse e só com o teclado, e continua igual ao reabrir', async ({ page }) => {
  const { errors } = await boot(page);
  const pip = await float(page);
  await pet(page, (p) => { p.life.name = 'Brasa'; p.traveler = true; p.coinWait = 9e9; p.needs = { food: 85, water: 85, energy: 85, fun: 85 }; p.furnish(['castle', 'fountain', 'fence', 'boat', 'lantern']); p.house.push('tree', 'rug'); p.begin('sit'); });
  await page.evaluate(() => { (window as any).__prefs.seen = ['drag', 'focus']; });
  const spot = (id: string) => pet(page, (p, _s, id) => { const o = p.yard.find((i: any) => i.id === id); return o && [o.x, o.z]; }, id) as Promise<[number, number]>;
  await pip.mouse.move(200, 60);
  await pip.getByRole('button', { name: 'Menu' }).click();
  await pip.getByRole('menuitem', { name: 'Arrumar a casa' }).click();
  await expect(pip.getByRole('region', { name: 'Arrumar a casa' })).toBeVisible();
  await pip.waitForTimeout(500);
  await expect(pip.locator('.thing').first()).toBeFocused();
  await pip.screenshot({ path: shot('80-arrumar') });
  // Todo objeto tem um botão de pelo menos 24 px, dentro da janela.
  for (const b of await pip.locator('.thing').all()) { const r = (await b.boundingBox())!; expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(24); }
  // Arrasta o castelo para a esquerda, pela torre: a cerca está na frente da base.
  const from = await spot('castle'), box = (await pip.getByRole('button', { name: /^Mini castelo/ }).boundingBox())!, cx = box.x + box.width / 2, cy = box.y + 14;
  await pip.mouse.move(cx, cy);
  await pip.mouse.down();
  await pip.mouse.move(cx - 24, cy + 4, { steps: 4 });
  await pip.waitForTimeout(150);
  await pip.screenshot({ path: shot('81-na-mao') });
  await pip.mouse.up();
  const to = await spot('castle');
  expect(to[0]).toBeLessThan(from[0] - 10);
  expect([to[0] % 8, to[1] % 4]).toEqual([0, 0]);
  // Para dentro da moradia não cabe: volta para onde estava.
  await pip.mouse.move(cx - 24, cy + 4);
  await pip.mouse.down();
  await pip.mouse.move(40, cy + 6, { steps: 5 });
  await pip.waitForTimeout(150);
  await expect(pip.locator('.thing.bad')).toHaveCount(1);
  await pip.screenshot({ path: shot('82-nao-cabe') });
  await pip.mouse.up();
  await expect(pip.getByText('Não cabe aí')).toBeVisible();
  expect(await spot('castle')).toEqual(to);
  // Só com o teclado: anda pela grade, guarda e coloca de volta.
  const fountain = pip.getByRole('button', { name: /^Fonte: Coluna/ });
  await fountain.focus();
  const f0 = await spot('fountain');
  await pip.keyboard.press('ArrowUp');
  await expect.poll(async () => (await spot('fountain'))[1]).toBeGreaterThan(f0[1]);
  await expect(fountain).toBeFocused();
  await pip.keyboard.press('Delete');
  expect(await spot('fountain')).toBeFalsy();
  await pip.getByRole('button', { name: 'Colocar Fonte' }).focus();
  await pip.keyboard.press('Enter');
  expect(await spot('fountain')).toBeTruthy();
  await expect(pip.getByRole('button', { name: /^Fonte: Coluna/ })).toBeFocused();
  await pip.getByRole('button', { name: 'Colocar Árvore' }).click();
  expect(await spot('tree')).toBeTruthy();
  await pip.keyboard.press('Escape');
  await expect(pip.getByRole('region', { name: 'Arrumar a casa' })).toHaveCount(0);
  // De volta ao zoom de antes, e tudo guardado.
  expect(await pet(page, (_p, s) => [s.zoom, s.arranging])).toEqual([0, null]);
  const all = await pet(page, (p) => JSON.stringify(p.yard));
  await page.waitForTimeout(3500);
  await page.reload();
  await ready(page);
  expect(await pet(page, (p) => JSON.stringify(p.yard))).toBe(all);
  // Acessibilidade, com a página, na mesma tela.
  await page.evaluate(() => { (window as any).__ui.arrange = true; (window as any).__scene.arranging = { o: null, x: 0, z: 0, ok: true }; });
  await page.waitForTimeout(500);
  const { violations } = await new AxeBuilder({ page }).include('.arrange').analyze();
  expect(violations.map((v) => `${v.id} ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  expect(errors).toEqual([]);
});

test('álbum: na janelinha, cada página cabe sem rolar, e as novas ficam marcadas até você ver', async ({ page }) => {
  const { errors } = await boot(page);
  const pip = await float(page);
  // Tempo parado em céu limpo: o imaginário muda com a data, e a chuva daria outra figurinha.
  await page.evaluate(() => (window as any).__sky('clear'));
  await pet(page, (p) => { for (const s of Object.keys(p.stamps)) if (s.startsWith('sky:')) delete p.stamps[s]; p.life.name = 'Brasa'; for (const s of ['sky:sun', 'sky:rainbow', 'moments:held', 'toys:swing', 'places:2']) p.stamp(s); });
  await page.evaluate(() => { (window as any).__prefs.seen = ['drag', 'focus']; });
  await pip.mouse.move(200, 60);
  await pip.waitForTimeout(400);
  await pip.getByRole('button', { name: 'Menu' }).click();
  await pip.getByRole('menuitem', { name: /^Álbum\s*\d+\s*nova/ }).click();
  for (const name of ['Família', 'Jeitos', 'Céu', 'Momentos', 'Cartões', 'Brincadeiras', 'Móveis']) {
    await expect(pip.getByRole('heading', { name: new RegExp(`^${name}`) })).toBeVisible();
    if (name !== 'Família') {
      const [grid, body] = await Promise.all(['.grid', '.sheet .body'].map((s) => pip.locator(s).evaluate((e) => e.scrollHeight - e.clientHeight)));
      expect([name, Math.max(0, grid - 1), Math.max(0, body - 1)]).toEqual([name, 0, 0]);
    }
    await pip.screenshot({ path: shot(`90-album-${name}`) });
    await pip.getByRole('button', { name: 'Próxima página' }).click();
  }
  // Deu a volta. Na página do céu, a nova está marcada, e a que falta diz como encontrar.
  await pip.getByRole('button', { name: 'Próxima página' }).click();
  await pip.getByRole('button', { name: 'Próxima página' }).click();
  await expect(pip.getByRole('radio', { name: 'Arco-íris, nova' })).toBeVisible();
  await pip.getByRole('radio', { name: /^Sol/ }).focus();
  await pip.keyboard.press('ArrowRight');
  await expect(pip.locator('.detail')).toContainText('???');
  await pip.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => (window as any).__ui.fresh)).toBe(0);
  // Acessibilidade em cada página, com a tela na aba.
  await page.evaluate(() => (window as any).__floating.win.close());
  await page.waitForTimeout(400);
  await page.evaluate(() => { (window as any).__ui.screen = 'album'; });
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(150);
    const { violations } = await new AxeBuilder({ page }).include('.sheet').analyze();
    expect(violations.map((v) => `${i}: ${v.id} ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    await page.getByRole('button', { name: 'Próxima página' }).click();
  }
  expect(errors).toEqual([]);
});

test('raios: brilho sutil, sem salto de um quadro para o outro', async ({ page }) => {
  const { errors } = await boot(page);
  const light = await page.evaluate(() => {
    const w = window as any, p = w.__pet, s = w.__scene;
    w.__speed(0);
    w.__sky('storm');
    p.sky = 'storm';
    s.hour = 22;
    p.traveler = true;
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!, out: { all: number; bolt: boolean }[] = [];
    c.width = s.app.canvas.width; c.height = s.app.canvas.height;
    // Só o ambiente: o dragão, claro, muda o brilho ao se virar, e isso não é clarão.
    const look = s.rig.update.bind(s.rig);
    s.rig.update = (...a: unknown[]) => { look(...a); s.rig.root.alpha = 0; };
    for (let i = 0; i < 20 * 70; i++) {
      p.update(0.05); s.update(0.05); s.app.render();
      if (i < 20 * 15) continue;
      g.drawImage(s.app.canvas, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let sum = 0;
      for (let k = 0; k < d.length; k += 4) sum += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
      out.push({ all: sum / (d.length / 4) / 255, bolt: !!p.bolt });
    }
    return out;
  });
  const steps = light.slice(1).map((x, i) => Math.abs(x.all - light[i].all));
  expect(light.filter((x) => x.bolt).length).toBeGreaterThan(40);
  // Um clarão perigoso muda pelo menos 10% do brilho; aqui, nem 1%.
  expect(Math.max(...steps)).toBeLessThan(0.01);
  expect(errors).toEqual([]);
});

test('demonstração: não toca no pet salvo', async ({ page }) => {
  const { errors } = await boot(page);
  await pet(page, (p) => { p.coins = 55; p.life.name = 'Brasa'; });
  await page.waitForTimeout(3500);
  const keep = () => page.evaluate(() => JSON.stringify([localStorage.getItem('work-companion:a'), localStorage.getItem('work-companion:b')]));
  await page.goto('about:blank');
  await page.goto(`${FILE}?demo&debug=1`);
  await ready(page);
  const before = await keep();
  await page.getByLabel('Tipo').selectOption('thunder');
  await page.getByLabel('Idade').selectOption('adult');
  await page.getByRole('button', { name: 'Anoitecer' }).click();
  await page.waitForFunction(() => (window as any).__pet.act === 'campfire' && (window as any).__pet.step === 1 && (window as any).__pet.t > 1.2);
  await page.locator('.stage').screenshot({ path: shot('30-raio-na-lenha') });
  await page.getByLabel('Tipo').selectOption('ice');
  await page.getByRole('button', { name: 'Reagir ao clima' }).click();
  await page.waitForTimeout(3500);
  expect(await keep()).toBe(before);
  await page.goto('about:blank');
  await page.goto(`${FILE}?debug=1`);
  await ready(page);
  expect(await pet(page, (p) => [p.coins, p.life.name, p.life.element])).toEqual([55, 'Brasa', 'normal']);
  expect(errors).toEqual([]);
});

test('sopro: sai da boca desenhada, em toda idade, lado e pose', async ({ page }) => {
  const { errors } = await boot(page);
  const bad = await page.evaluate(() => {
    const w = window as any, p = w.__pet, s = w.__scene, out: string[] = [];
    w.__speed(0);
    p.update = () => {};
    // Meio-dia de céu limpo: a luz de outras horas muda a cor da boca, que é o que se procura.
    w.__sky('clear'); p.sky = 'clear'; p.weather = null; s.hour = p.hour = 12; s.sky.first = true;
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
    c.width = s.app.canvas.width; c.height = s.app.canvas.height;
    p.x = 100; p.y = 0; p.act = 'rest';
    for (const stage of ['baby', 'teen', 'adult']) for (const facing of [1, -1]) for (const [pose, aim] of [['breathe', 'front'], ['spit', 'ground']]) {
      p.life = { ...p.life, stage, element: 'normal', size: 1 };
      Object.assign(p, { facing, pose, jet: null });
      for (let i = 0; i < 12; i++) s.update(0.05);
      // Só a montagem na tela, sem a asa: o roxo que sobra é o da boca.
      const hidden = [...s.app.stage.children.filter((x: any) => x !== s.world), ...s.world.children.filter((x: any) => x !== s.yard), ...s.yard.children.filter((x: any) => x !== s.rig.root), s.rig.spots.wing, s.rig.spots.wingR], was = hidden.map((x: any) => x.visible);
      hidden.forEach((x: any) => { x.visible = false; });
      s.app.render();
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(s.app.canvas, 0, 0);
      hidden.forEach((x: any, i: number) => { x.visible = was[i]; });
      const d = g.getImageData(0, 0, c.width, c.height).data, m = s.rig.mouth(), mx = m.x + s.world.x, my = m.y + s.world.y;
      let near = 1e9;
      for (let k = 0; k < d.length; k += 4) if (d[k] === 0x5d && d[k + 1] === 0x27 && d[k + 2] === 0x5d) near = Math.min(near, Math.hypot(((k / 4) % c.width) + 0.5 - mx, Math.floor(k / 4 / c.width) + 0.5 - my));
      if (near > 3) out.push(`${stage} ${facing} ${pose}: ${near.toFixed(1)} px`);
      for (const element of ['fire', 'ice', 'earth', 'thunder']) {
        p.life = { ...p.life, element };
        p.jet = { aim, power: 1, to: null };
        s.update(0.05);
        const now = s.rig.mouth(), at = s.jet.start;
        if (!at || Math.hypot(at.x - now.x, at.y - now.y) > 0.5) out.push(`${element} ${stage} ${pose}: começou fora da boca`);
      }
    }
    return out;
  });
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test('comer e beber: a boca encosta no que ele come, sem se dobrar, em toda idade e lado', async ({ page }) => {
  const { errors } = await boot(page);
  const far = await page.evaluate(() => {
    const w = window as any, p = w.__pet, s = w.__scene, out: string[] = [], act: [string, () => void, number[]][] = [
      ['carne', () => { p.needs.food = 50; p.ask('feed'); }, [1, -1]],
      ['lanche', () => { p.startFocus(0); p.needs.food = 20; }, [1]],
      ['água', () => { p.needs.water = 50; p.ask('water'); }, [1]],
      ['petisco', () => { p.coins = 50; p.giveTreat('cheesebread'); }, [1, -1]],
    ];
    w.__speed(0);
    for (const stage of ['baby', 'teen', 'adult']) for (const size of [0.9, 1.1]) for (const [name, start, sides] of act) for (const side of sides) {
      p.life = { ...p.life, stage, element: 'normal', size, bornAt: p.now - ({ baby: 0.1, teen: 3, adult: 9 } as any)[stage] * 864e5 };
      Object.assign(p, { x: side > 0 ? 60 : 150, y: 0, facing: side, traveler: true, queue: null, meat: null, focus: null, treatWait: 0, must: [], egg: null, weather: null });
      p.needs = { food: 80, water: 80, energy: 80, fun: 80 };
      p.patience.stress = 0; p.patience.extra = {};
      p.begin('rest');
      start();
      let worst = 0, n = 0, held = 0;
      for (let i = 0; i < 20 * 25; i++) {
        p.update(0.05); s.update(0.05);
        const b = s.bite(), food = s.sprites.get('food'), eating = p.pose === 'eat' && food?.visible;
        held = b || eating ? held + 1 : 0;
        // Meio segundo para a cabeça descer.
        if (held < 12) continue;
        const m = s.rig.mouth();
        n++;
        // Distância da boca à água, ou à borda da comida que ele segura.
        const r = eating && food.getBounds(), q = r && s.world.toLocal({ x: r.x, y: r.y }), out1 = (v: number, a: number, l: number) => Math.max(a - v, 0, v - a - l);
        worst = Math.max(worst, b ? Math.hypot(m.x - b.x, m.y - b.y) : Math.hypot(out1(m.x, q.x, r.width), out1(m.y, q.y, r.height)));
        // A cabeça fica sempre à frente do corpo.
        if (s.rig.spots.head.x < s.rig.spots.body.x + 1) out.push(`${stage} ${size} ${name}: dobrado sobre si`);
      }
      if (!n || worst > 2) out.push(`${stage} ${size} ${name} ${side}: ${worst.toFixed(1)} px em ${n} quadros`);
    }
    return out;
  });
  expect(far).toEqual([]);
  expect(errors).toEqual([]);
});

// Um teste por horário, para rodarem lado a lado: cada um mede o brilho quadro a quadro, e isso demora.
for (const at of [12, 18, 23]) test(`clima: o poder muda o céu inteiro às ${at}h, sem salto de brilho, e depois tudo volta`, async ({ page }) => {
  // Mede brilho, e não velocidade: com o computador ocupado, ler a imagem de cada quadro demora.
  test.setTimeout(240_000);
  const { errors } = await boot(page);
  const got = await page.evaluate((hour) => {
    const w = window as any, p = w.__pet, s = w.__scene, out: any[] = [];
    w.__speed(0);
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
    c.width = s.app.canvas.width; c.height = s.app.canvas.height;
    const read = () => {
      s.app.render();
      g.drawImage(s.app.canvas, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data, sky = [0, 0, 0], top = c.width * 45 * 4;
      let sum = 0;
      for (let k = 0; k < d.length; k += 4) { sum += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]; if (k < top) for (const j of [0, 1, 2]) sky[j] += d[k + j]; }
      return { light: sum / (d.length / 4) / 255, sky: sky.map((v) => v / (top / 4)) };
    };
    const pose = s.rig.update.bind(s.rig);
    s.rig.update = (...a: unknown[]) => { pose(...a); s.rig.root.alpha = 0; };
    // Só o céu interessa aqui: a câmera fica parada.
    s.camera.follow = () => {};
    for (const element of ['normal', 'fire', 'ice', 'thunder', 'earth']) {
      s.hour = p.hour = hour; p.sky = 'clear'; p.traveler = true; s.calm = true;
      p.life = { ...p.life, element }; p.weather = p.cloud = null; p.pack = p.wet = 0; p.fire = 0; s.sky.first = true;
      p.begin('sit');
      const step = () => { p.z = p.tz = 4; p.needs = { food: 80, water: 80, energy: 80, fun: 80 }; p.fireWait = p.sceneWait = 999; p.sky = 'clear'; p.update(0.05); s.update(0.05); };
      for (let i = 0; i < 40; i++) step();
      const before = read();
      let last = before.light, jump = 0;
      const go = (n: number) => { for (let i = 0; i < n; i++) { step(); const r = read(); jump = Math.max(jump, Math.abs(r.light - last)); last = r.light; } };
      p.begin('ritual');
      go(20 * 22);
      const during = read();
      p.weather.t = 0.1;
      go(20 * 14);
      for (let i = 0; i < 20 * 100; i++) step();
      const after = read(), far = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));
      out.push({ name: `${element} ${hour}h`, changed: far(before.sky, during.sky), back: far(before.sky, after.sky), jump });
    }
    return out;
  }, at);
  for (const x of got) {
    expect(x.changed, `${x.name}: o céu muda`).toBeGreaterThan(/^(earth|normal)/.test(x.name) ? 2 : /^fire 23/.test(x.name) ? 4 : 12);
    expect(x.back, `${x.name}: o céu volta`).toBeLessThan(6);
    expect(x.jump, `${x.name}: sem salto`).toBeLessThan(0.01);
  }
  expect(errors).toEqual([]);
});

test('tela de início: começar, escolher, chocar, dar nome, cumprir missões, continuar e começar de novo', async ({ page }) => {
  const errors: string[] = [];
  page.context().on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
  page.on('pageerror', (e) => errors.push(e.message));
  const open = async () => { await page.goto('about:blank'); await page.goto(`${FILE}?debug=1&title`); await ready(page); };
  const audit = async (where: string) => { await page.waitForTimeout(600); const { violations } = await new AxeBuilder({ page }).include('body').analyze(); expect(violations.map((v) => `${where}: ${v.id} ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]); await page.screenshot({ path: shot(`40-${where}`) }); };
  const button = (name: string | RegExp) => page.getByRole('button', { name });
  await open();
  await expect(button('Continuar')).toHaveCount(0);
  await expect(button('Começar')).toBeFocused();
  await audit('inicio');
  // Só com o teclado: as opções abrem sem abas, e Esc volta ao menu.
  await page.keyboard.press('ArrowDown');
  await expect(button('Abrir uma cópia')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(button('Opções')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Opções' })).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Opções' })).toBeFocused();
  await expect(button('Fechar')).toBeVisible();
  await audit('opcoes');
  await page.keyboard.press('Escape');
  await expect(button('Começar')).toBeFocused();
  // Enquanto ninguém escolhe, nada é guardado.
  await page.waitForTimeout(3500);
  expect(await page.evaluate(() => localStorage.getItem('work-companion:a') ?? localStorage.getItem('work-companion:b'))).toBeNull();
  await page.keyboard.press('Enter');
  await audit('escolha');
  await button(/^Capivara/).click();
  await ready(page);
  await expect(button('Conhecer o filhote')).toBeVisible();
  expect(await pet(page, (p) => [p.sp.id, p.unborn])).toEqual(['capybara', true]);
  await audit('ovo');
  await button('Conhecer o filhote').click();
  await expect(page.getByRole('heading', { name: 'Nasceu!' })).toBeVisible({ timeout: 15_000 });
  await audit('nasceu');
  await page.getByLabel(/Que nome/).fill('Pipoca');
  // Dar o nome e soltar a janelinha são as duas primeiras missões.
  const [pip] = await Promise.all([page.context().waitForEvent('page'), button('Soltar a janelinha').click()]);
  await pip.waitForTimeout(700);
  expect(await pet(page, (p) => [p.life.name, p.coins])).toEqual(['Pipoca', 4]);
  await pip.mouse.move(200, 60);
  await expect(pip.getByText('Missão 3 de 6:')).toBeVisible();
  await pip.screenshot({ path: shot('40-missao') });
  for (const n of ['Alimentar', 'Levar para beber', 'Brincar', 'Fazer carinho']) { await pip.getByRole('button', { name: new RegExp(`^${n}`) }).click(); await pip.waitForTimeout(150); }
  expect(await page.evaluate(() => (window as any).__prefs.steps.length)).toBe(6);
  await expect(pip.getByText(/^Missão/)).toHaveCount(0);
  // Fechar a janelinha volta ao início, agora com Continuar.
  await page.evaluate(() => (window as any).__floating.win.close());
  await expect(button(/^Continuar\s*Pipoca, filhote/)).toBeFocused();
  await audit('continuar');
  await open();
  const [again] = await Promise.all([page.context().waitForEvent('page'), button(/^Continuar/).click()]);
  await expect(again.locator('canvas')).toBeVisible();
  await page.evaluate(() => (window as any).__floating.win.close());
  // Começar de novo avisa, e até a escolha nada se perde.
  await button('Começar de novo').click();
  await expect(button('Voltar')).toBeFocused();
  await audit('de-novo');
  await button('Escolher outro').click();
  await page.keyboard.press('Escape');
  await expect(button(/^Continuar\s*Pipoca/)).toBeVisible();
  await page.evaluate(() => { (window as any).__prefs.big = true; });
  await button('Começar de novo').click();
  await button('Escolher outro').click();
  await button(/^Dragão/).click();
  await ready(page);
  await expect(button('Abrir o ovo')).toBeVisible();
  expect(await pet(page, (p) => [p.sp.id, p.coins, p.life.gen, p.unborn])).toEqual(['dragon', 0, 1, true]);
  expect(await page.evaluate(() => [(window as any).__prefs.big, (window as any).__prefs.steps])).toEqual([true, []]);
  expect(errors).toEqual([]);
});

test('em Opções, recomeçar do zero apaga tudo', async ({ page }) => {
  const { errors } = await boot(page);
  await pet(page, (p) => { p.coins = 30; });
  await page.locator('.stage').hover();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('menuitem', { name: 'Opções' }).click();
  await page.getByRole('button', { name: 'Recomeçar do zero' }).click();
  await page.locator('.stage').screenshot({ path: shot('41-recomecar') });
  await page.getByRole('button', { name: 'Cancelar' }).last().click();
  expect(await pet(page, (p) => p.coins)).toBe(30);
  await page.getByRole('button', { name: 'Recomeçar do zero' }).click();
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Apagar e recomeçar' }).click()]);
  await ready(page);
  expect(await pet(page, (p) => [p.sp.id, p.coins, p.life.gen])).toEqual(['dragon', 0, 1]);
  expect(errors).toEqual([]);
});

test('o primeiro pet nasce de um ovo, com um clique', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${FILE}?debug=1&egg`);
  await ready(page);
  expect(await pet(page, (p) => [p.unborn, p.act, !!p.egg])).toEqual([true, 'unborn', true]);
  expect(await page.locator('canvas').getAttribute('aria-label')).toMatch(/ovo/);
  await page.getByRole('button', { name: 'Abrir o ovo' }).click();
  await page.waitForFunction(() => !(window as any).__pet.unborn);
  const [element, egg] = await pet(page, (p) => [p.life.element, p.egg]);
  expect(egg).toBeNull();
  expect(Object.keys(await pet(page, (p) => p.sp.variants))).toContain(element);
  await page.locator('.stage').screenshot({ path: shot('42-nasce') });
  expect(errors).toEqual([]);
});

test('clima e cuidados: o ícone do tempo está sempre à vista, e a Ficha diz de onde vem e quantos cuidados renderam', async ({ page }) => {
  const { errors, requests } = await boot(page);
  const sky = page.locator('.sky');
  for (const [now, name] of [['rain', 'Chuva'], ['hot', 'Calor'], ['fog', 'Neblina'], ['clear', 'Céu limpo']]) {
    await page.evaluate((s) => { (window as any).__scene.hour = (window as any).__pet.hour = 12; (window as any).__sky(s); }, now);
    await expect(sky).toHaveAttribute('aria-label', new RegExp(`Tempo agora: ${name}, imaginário`));
    await expect(sky).toBeVisible();
  }
  await pet(page, (p) => { p.x = 150; p.needs = { food: 50, water: 90, energy: 90, fun: 90 }; p.begin('rest'); p.ask('feed'); });
  await page.waitForFunction(() => (window as any).__pet.paidToday === 1);
  await page.evaluate(() => { (window as any).__ui.screen = 'pet'; });
  await expect(page.getByText('1 de 4 cuidados já renderam')).toBeVisible();
  await expect(page.locator('.pips .done')).toHaveCount(1);
  expect((await new AxeBuilder({ page }).include('.sheet').analyze()).violations.map((v) => v.id)).toEqual([]);
  expect([errors, requests]).toEqual([[], []]);
});

for (const kind of KINDS) test(`a caminha cresce com ele: em toda idade, o corpo deitado cabe nela: ${kind}`, async ({ page }) => {
  await page.goto(`${FILE}?debug=1&pet=${kind}`);
  await ready(page);
  for (const stage of ['baby', 'teen', 'adult']) for (const bed of ['', 'bed-leaf', 'bed-cushion', 'bed-cloud']) {
    const out = await pet(page, (p, s, o) => {
      (window as any).__speed(0); p.update = () => {}; p.decor = o.bed ? { bed: o.bed } : {}; p.life = { ...p.life, stage: o.stage, size: 1 };
      Object.assign(p, { act: 'sleep', step: 1, pose: 'sleep', facing: 1, x: p.bedX, y: 0, z: 20, tz: 20 });
      for (let i = 0; i < 90; i++) s.update(0.05);
      // O corpo inteiro; do dragão, o rabo e o focinho podem passar da beirada.
      const nest = s.sprites.get('bed').getBounds(), parts = p.sp.id === 'dragon' ? ['body', 'legF', 'legB'] : ['body', 'legF', 'legB', 'head'];
      return Math.max(...parts.map((n) => { const q = s.rig.spots[n].getBounds(); return Math.max(nest.x - q.x, q.x + q.width - nest.x - nest.width); }));
    }, { stage, bed });
    expect(out, `${kind} ${stage} ${bed}: sobra para fora`).toBeLessThanOrEqual(0);
  }
});

/** Serve o HTML como o GitHub Pages: uma página parada, sem mais nada. */
async function pages(run: (url: string) => Promise<void>) {
  const html = readFileSync(process.env.APP_FILE ?? 'Cornerling.html'), srv = createServer((_, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); });
  await new Promise<void>((ok) => srv.listen(0, '127.0.0.1', ok));
  try { await run(`http://localhost:${(srv.address() as { port: number }).port}/`); } finally { srv.closeAllConnections(); srv.close(); }
}
/** No lugar da janela do sistema, que o teste não alcança: um arquivo de verdade, da área privada do navegador. */
const fakePicker = (page: Page) => page.addInitScript(() => {
  const w = window as any;
  w.showSaveFilePicker = async (o: { suggestedName: string }) => { w.__asked = o.suggestedName; return (await navigator.storage.getDirectory()).getFileHandle('copia.txt', { create: true }); };
  w.__file = async () => (await (await (await navigator.storage.getDirectory()).getFileHandle('copia.txt')).getFile()).text();
});

test('cópia automática: liga, grava, sobrevive a recarregar, para, e recupera tudo depois de apagar o navegador', async ({ page }) => pages(async (url) => {
  const { errors, requests } = watchAll(page);
  await fakePicker(page);
  await page.goto(`${url}?debug=1`); await ready(page);
  await pet(page, (p) => { p.life.name = 'Pingo'; p.coins = 77; });
  await page.evaluate(() => { const w = window as any; w.__ui.hasSave = true; w.__ui.screen = 'settings'; });
  await expect(page.getByText('Última cópia: nenhuma')).toBeVisible();
  await page.getByRole('button', { name: 'Guardar também em um arquivo' }).click();
  await expect(page.getByText('Guardando em copia.txt.')).toBeVisible();
  await expect(page.getByText(/Última cópia: hoje, às \d\d:\d\d/)).toBeVisible();
  const [asked, text] = await page.evaluate(async () => [(window as any).__asked, await (window as any).__file()]);
  expect(asked).toBe('cornerling-Pingo.txt');
  expect(text).toContain('Pingo');
  expect((await new AxeBuilder({ page }).include('.sheet').analyze()).violations.map((v) => v.id)).toEqual([]);

  // Recarrega: a referência ao arquivo continua, e a tela de início mostra a data.
  await page.waitForTimeout(3300);
  await page.goto(`${url}?debug=1&title`); await ready(page);
  await expect(page.getByText(/Última cópia: hoje/)).toBeVisible();
  expect(await page.evaluate(() => (window as any).__ui.copy)).toBe('on');

  // Começar de novo não toca no arquivo do pet que se foi.
  await page.getByRole('button', { name: 'Começar de novo' }).click();
  await page.getByRole('button', { name: 'Escolher outro' }).click();
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: /Capivara/ }).click()]);
  await ready(page);
  await expect.poll(() => page.evaluate(() => (window as any).__ui.copy)).toBe('off');
  // Ao recarregar, o jogo pode ter gravado o pet antigo mais uma vez; o novo, nunca.
  const kept: string = await page.evaluate(() => (window as any).__file());
  expect(kept).toContain('Pingo');
  expect(JSON.parse(kept.slice(kept.indexOf('|') + 1))).toMatchObject({ active: 'dragon', pets: { dragon: { coins: 77 } } });

  // Navegador limpo, como em outro computador: abre a cópia e continua.
  await page.evaluate(() => { localStorage.clear(); });
  await page.goto('about:blank');
  await page.goto(`${url}?debug=1&title`); await ready(page);
  await page.evaluate(() => { localStorage.clear(); (window as any).__ui.hasSave = false; (window as any).__ui.title = 'menu'; });
  await expect(page.getByRole('button', { name: 'Abrir uma cópia' })).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({ name: 'copia.txt', mimeType: 'text/plain', buffer: Buffer.from('não é cópia') });
  await expect(page.getByRole('alert')).toContainText('não é uma cópia válida');
  await page.locator('input[type=file]').setInputFiles({ name: 'copia.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
  await expect(page.getByRole('button', { name: /Continuar/ })).toBeVisible({ timeout: 10_000 });
  await ready(page);
  expect(await pet(page, (p) => [p.sp.id, p.life.name, p.coins])).toEqual(['dragon', 'Pingo', 77]);
  expect([errors, requests.filter((u) => !u.startsWith(url))]).toEqual([[], []]);
}));

test('cópia automática: sem suporte some, bloqueada avisa, e parada espera um clique', async ({ page }) => pages(async (url) => {
  const settings = () => page.evaluate(() => { const w = window as any; w.__ui.hasSave = true; w.__ui.screen = 'settings'; });
  const choose = page.getByRole('button', { name: 'Guardar também em um arquivo' });
  await page.addInitScript(() => { if (location.hash === '#sem') delete (window as any).showSaveFilePicker; else (window as any).showSaveFilePicker = async () => { throw new DOMException('não', (window as any).__why ?? 'NotAllowedError'); }; });
  await page.goto(`${url}?debug=1#sem`); await ready(page); await settings();
  await expect(page.getByRole('button', { name: 'Baixar cópia' })).toBeVisible();
  await expect(choose).toHaveCount(0);
  await page.goto('about:blank');
  await page.goto(`${url}?debug=1`); await ready(page); await settings();
  // Fechar a janela do sistema sem escolher não é erro.
  await page.evaluate(() => { (window as any).__why = 'AbortError'; });
  await choose.click();
  await page.waitForTimeout(200);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.evaluate(() => { (window as any).__why = 'NotAllowedError'; });
  await choose.click();
  await expect(page.getByRole('alert')).toContainText('O navegador não deixou');
  // Um arquivo que deixa de aceitar: a cópia para, o jogo segue, e um clique a retoma.
  await page.evaluate(() => { const w = window as any; w.__ok = true; w.__n = 0; w.showSaveFilePicker = async () => ({ name: 'teste.txt', requestPermission: async () => 'granted', createWritable: async () => { if (!w.__ok) throw new Error('sumiu'); return { write: async () => {}, close: async () => { w.__n++; } }; } }); });
  await choose.click();
  await expect(page.getByText('Guardando em teste.txt.')).toBeVisible();
  await page.evaluate(() => { const w = window as any; w.__ok = false; const now = Date.now; Date.now = () => now() + 11 * 60_000; });
  await expect(page.getByText(/A cópia em teste.txt está parada/)).toBeVisible({ timeout: 8000 });
  await page.evaluate(() => { (window as any).__ok = true; });
  await page.getByRole('button', { name: 'Voltar a guardar' }).click();
  await expect(page.getByText('Guardando em teste.txt.')).toBeVisible();
  expect(await page.evaluate(() => (window as any).__n)).toBe(2);
  await page.getByRole('button', { name: 'Parar' }).click();
  await expect(choose).toBeVisible();
}));

test('novidades: aparecem uma vez para quem já joga, no menu, e nunca para quem começa; e o link de sugestões só abre com clique', async ({ page }) => {
  const { errors, requests } = watchAll(page);
  const open = async () => { await page.goto('about:blank'); await page.goto(`${FILE}?debug=1&title`); await ready(page); };
  await open();
  await expect(page.getByRole('button', { name: 'Começar' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Novidades' })).toHaveCount(0);
  // Um pet salvo antes de haver novidades.
  await page.goto(`${FILE}?debug=1`); await ready(page);
  await pet(page, (p) => { p.life.name = 'Pingo'; });
  await page.evaluate(() => { const w = window as any; w.__ui.hasSave = true; w.__prefs.news = 0; });
  await page.waitForTimeout(3300);
  await open();
  await page.getByRole('button', { name: 'Novidades' }).click();
  await expect(page.getByRole('dialog', { name: 'Novidades' })).toContainText('Estações do ano');
  expect((await new AxeBuilder({ page }).include('.title').analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.screenshot({ path: shot('43-novidades') });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /Continuar/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Novidades' })).toHaveCount(0);
  await open();
  await expect(page.getByRole('button', { name: 'Novidades' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Opções' }).click();
  await expect(page.getByRole('link', { name: 'Conte o que achou, no GitHub' })).toHaveAttribute('rel', 'noreferrer');
  expect([errors, requests]).toEqual([[], []]);
});

for (const kind of KINDS) test(`toque: cada parte do corpo desenhado é a que a mão alcança, em toda idade e lado: ${kind}`, async ({ page }) => {
  await page.goto(`${FILE}?debug=1&pet=${kind}`); await ready(page);
  const bad = await pet(page, (p, s) => {
    (window as any).__speed(0); p.update = () => {};
    const out: string[] = [];
    for (const stage of ['baby', 'teen', 'adult']) for (const facing of [1, -1]) {
      p.life = { ...p.life, stage, size: 1 };
      Object.assign(p, { act: 'rest', pose: 'idle', facing, x: 150, y: 0, z: 9, tz: 9, way: 0 });
      for (let i = 0; i < 40; i++) s.update(0.05);
      const k = s.scale, at = (n: string, fx: number, fy: number) => { const b = s.rig.spots[n].getBounds(); return s.touch((b.x + b.width * (facing > 0 ? fx : 1 - fx)) * k, (b.y + b.height * fy) * k); };
      const got = p.sp.id === 'dragon' ? { head: at('head', 0.55, 0.6), belly: at('body', 0.72, 0.55), back: at('wing', 0.55, 0.4), tail: at('tail', 0.12, 0.35) } : { head: at('head', 0.6, 0.5), belly: at('body', 0.5, 0.85), back: at('body', 0.45, 0.2), tail: at('body', 0.06, 0.5) };
      for (const [want, is] of Object.entries(got)) if (want !== is) out.push(`${stage} ${facing} ${want}: ${is}`);
    }
    return out;
  });
  expect(bad, kind).toEqual([]);
});

test('toque: clicar, afagar sem apertar e arremessar a bolinha com o mouse', async ({ page }) => {
  const { errors } = await boot(page);
  await page.evaluate(() => { const w = window as any; w.__sky('clear'); w.__prefs.seen = ['drag', 'focus']; });
  const box = (await page.locator('canvas').boundingBox())!;
  const place = () => pet(page, (p, s) => { p.traveler = true; p.coinWait = p.sceneWait = 9e9; p.needs = { food: 85, water: 85, energy: 85, fun: 85 }; p.love = 80; p.patience.pets = 0; p.patience.stress = 0; p.begin('rest'); p.wait = 999; p.still = 'stand'; const c = s.toCss(p.x, p.z + p.build.tall * 0.5); return [c.x, c.y]; });
  let [x, y] = await place();
  await page.mouse.click(box.x + x, box.y + y);
  await expect.poll(() => pet(page, (p) => p.act)).toBe('pet');
  await page.waitForFunction(() => (window as any).__pet.act !== 'pet');
  // Só passar por cima não é carinho; ir e voltar, sim, e uma vez só.
  [x, y] = await place();
  await page.mouse.move(box.x + x - 60, box.y + y); await page.mouse.move(box.x + x + 60, box.y + y, { steps: 8 });
  expect(await pet(page, (p) => p.act)).toBe('rest');
  await place();
  for (let i = 0; i < 12; i++) { await page.mouse.move(box.x + x + (i % 2 ? 14 : -14), box.y + y, { steps: 3 }); }
  await expect.poll(() => pet(page, (p) => p.act)).toBe('pet');
  expect(await pet(page, (p) => Math.round(p.patience.pets))).toBe(1);
  await page.waitForFunction(() => (window as any).__pet.act !== 'pet');
  // Segura a bolinha, puxa e solta.
  await pet(page, (p) => { p.x = 130; p.needs.fun = 40; p.begin('rest'); p.ask('play'); });
  await page.waitForFunction(() => { const p = (window as any).__pet; return p.act === 'ball' && p.ball && p.ball.y < 30; });
  const grab = await pet(page, (p, s) => { (window as any).__speed(0); const c = s.toCss(p.ball.x, p.ball.y + p.ball.z + 5); return [c.x, c.y]; });
  await page.mouse.move(box.x + grab[0], box.y + grab[1]);
  await page.mouse.down();
  expect(await pet(page, (p) => p.ballHeld)).toBe(true);
  await page.mouse.move(box.x + grab[0] + 50, box.y + grab[1] - 40, { steps: 6 });
  await page.mouse.up();
  const v = await pet(page, (p) => [p.ballHeld, p.ball.vx > 20, p.ball.vy > 10, p.ball.vz > 0]);
  expect(v).toEqual([false, true, true, true]);
  expect(errors).toEqual([]);
});

test('raros: a Ficha conta, e a centelha do brilhante surge e some devagar', async ({ page }) => {
  await page.goto(`${FILE}?debug=1&pet=capybara`);
  await ready(page);
  await page.evaluate(() => { const w = window as any, p = w.__pet; w.__speed(0); w.__sky('clear'); p.update = () => {}; p.sky = 'clear'; Object.assign(p, { traveler: true, act: 'rest', pose: 'sit', x: 200, z: 9, y: 0 }); p.life = { ...p.life, name: 'Lia', stage: 'adult', size: 1, element: 'patched', rare: null }; });
  /** A luz do corpo dele a cada décimo de segundo, por 12 s, e quantas cores o desenho tem. */
  const look = (rare: string | null) => page.evaluate((rare) => {
    const w = window as any, s = w.__scene, p = w.__pet; p.life.rare = rare; s.hour = p.hour = 12; s.t = 0; s.sky.first = true; s.camera.reset();
    for (let i = 0; i < 20; i++) s.update(0.1);
    const at = [...s.gleams.values()], out: number[] = [];
    for (let i = 0; i < 120; i++) { s.update(0.1); const g = [...s.gleams.values()][0] as any; out.push(g?.visible ? Math.max(...g.context.instructions.map((x: any) => x.data.style?.alpha ?? 0)) : 0); }
    return { out, had: at.length };
  }, rare);
  const none = await look(null), shiny = await look('shiny');
  expect(Math.max(...none.out)).toBe(0);
  expect(Math.max(...shiny.out)).toBeGreaterThan(0.9);
  // Nunca pisca: sobe e desce aos poucos, e fica apagada quase o tempo todo.
  for (let i = 1; i < shiny.out.length; i++) expect(Math.abs(shiny.out[i] - shiny.out[i - 1])).toBeLessThan(0.2);
  expect(shiny.out.filter((a) => a > 0).length / shiny.out.length).toBeLessThan(0.4);
  await page.evaluate(() => { const w = window as any; w.__prefs.calm = true; w.__scene.calm = true; });
  expect(Math.max(...(await look('shiny')).out)).toBe(0);
  await look('albino');
  await page.evaluate(() => { const w = window as any; w.__pet.life.sex = 'f'; w.__ui.screen = 'pet'; });
  await expect(page.getByRole('dialog', { name: 'Ficha' })).toContainText('Malhada');
  await expect(page.getByRole('dialog', { name: 'Ficha' })).toContainText('albina');
  await page.screenshot({ path: shot('44-albina') });
});

test('cachorro: traz a bolinha na boca, desenterra o osso, e a arte de cada um só é desenhada quando aparece', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${FILE}?debug=1&pet=dog`);
  await ready(page);
  const out = await pet(page, (p, s) => {
    const w = window as any; w.__speed(0); w.__sky('clear');
    Object.assign(p, { traveler: true, pauseEvery: 0, visitors: [], egg: null, must: [], queue: null, needs: { food: 80, water: 80, energy: 80, fun: 40 }, x: 150, y: 0 });
    p.life = { ...p.life, name: 'Pipo', stage: 'teen', bornAt: p.now - 3 * 864e5 };
    p.begin('rest'); p.ask('play');
    let far = 0, carried = 0, jump = 0, last: number[] | null = null, dropped = 0, held = false;
    for (let i = 0; i < 1800 && p.act === 'ball' || i < 40; i++) {
      p.update(1 / 30); s.update(1 / 30); p.fx.length = 0;
      const b = s.sprites.get('ball') ?? null, m = s.rig.mouth();
      if (p.carrying && p.t > 0.3) { carried++; if (b) far = Math.max(far, Math.hypot(b.x - m.x, b.y - m.y)); }
      if (p.act === 'ball' && p.step === 3) dropped++;
      // Virando de lado com a bolinha na boca, ela acompanha a cabeça; o que não pode saltar é a hora de pegar e de soltar.
      if (b && last && !(p.carrying && held)) jump = Math.max(jump, Math.hypot(b.x - last[0], b.y - last[1]));
      last = b && p.ball ? [b.x, b.y] : null; held = p.carrying;
    }
    return { far, carried, jump, dropped, fun: p.needs.fun, act: p.act };
  });
  expect(out.carried).toBeGreaterThan(20);
  expect(out.dropped).toBeGreaterThan(30);
  expect(out.far).toBeLessThan(6);
  expect(out.jump).toBeLessThan(16);
  expect(out.fun).toBeGreaterThan(60);
  expect(errors).toEqual([]);
});

for (const kind of KINDS) test(`casinha por dentro: a vista entra e sai com ele, sem salto de brilho, e o quintal não vaza: ${kind}`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${FILE}?debug=1&pet=${kind}`); await ready(page);
  const out = await pet(page, (p, s) => {
    const w = window as any; w.__speed(0); w.__sky('clear');
    Object.assign(p, { traveler: true, pauseEvery: 0, sceneWait: 1e6, coinWait: 1e6, visitors: [], must: [], decor: { den: 'den-1' }, needs: { food: 80, water: 80, energy: 50, fun: 80 }, x: 90, z: 8 });
    s.hour = 12; s.camera.reset();
    const c = document.createElement('canvas'); c.width = 24; c.height = 12; const g = c.getContext('2d', { willReadFrequently: true })!;
    const light = () => { s.app.render(); g.drawImage(s.app.canvas, 0, 0, 24, 12); const d = g.getImageData(0, 0, 24, 12).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; return n / (24 * 12 * 255); };
    let last = light(), jump = 0; const seen: string[] = [];
    const step = (n: number, stop: () => boolean) => { for (let i = 0; i < n && !stop(); i++) { p.hour = 12; p.update(1 / 30); s.update(1 / 30); const l = light(); jump = Math.max(jump, Math.abs(l - last)); last = l; const k = `${p.where}/${s.showing}`; if (seen.at(-1) !== k) seen.push(k); } };
    s.update(1 / 30); last = light();
    p.begin('sleep'); step(1500, () => p.asleep && s.shut === 0);
    const inside = { where: p.where, showing: s.showing, asleep: p.asleep, visible: s.rig.root.visible, yard: ['den', 'tuft0', 'blade3'].some((k) => s.sprites.get(k)?.visible), at: Math.abs(s.rig.root.x - p.x) };
    // A pessoa volta sozinha para o quintal: ele aparece dormindo no vão da porta.
    s.look('yard'); step(120, () => false);
    const arch = { showing: s.showing, visible: s.rig.root.visible, alpha: s.rig.root.alpha, x: s.rig.root.x, den: s.sprites.get('den').visible };
    s.look('home'); step(120, () => false);
    // Com sede, sai, e a vista vai junto.
    p.needs.water = 20; p.ask('water'); step(3000, () => p.act === 'drink' && p.step === 1 && s.shut === 0);
    return { inside, arch, jump, seen, end: [p.where, s.showing, p.act], back: s.sprites.get('den').visible };
  });
  expect(out.inside).toMatchObject({ where: 'home', showing: 'home', asleep: true, visible: true, yard: false });
  expect(out.inside.at).toBeLessThan(3);
  expect(out.arch).toMatchObject({ showing: 'yard', visible: true, alpha: 1, den: true });
  expect(out.arch.x).toBeLessThan(60);
  expect(out.end).toEqual(['yard', 'yard', 'drink']);
  expect(out.back).toBe(true);
  // Um quadro nunca muda mais que isto: a cortina fecha e abre aos poucos.
  expect(out.jump).toBeLessThan(0.075);
  expect(errors).toEqual([]);
});

test('casinha por dentro: porta, botão e tecla trocam a vista; clicar no chão o chama', async ({ page }) => {
  const { errors, requests } = watchAll(page);
  await page.goto(`${FILE}?debug=1&pet=dog`); await ready(page);
  await pet(page, (p) => { Object.assign(p, { traveler: true, pauseEvery: 0, sceneWait: 1e6, coinWait: 1e6, needs: { food: 80, water: 80, energy: 80, fun: 80 }, x: 150, z: 8 }); p.life.name = 'Pipo'; const w = window as any; w.__prefs.steps = ['name', 'float', 'feed', 'water', 'play', 'pet']; w.__prefs.seen = ['drag', 'focus']; });
  await page.locator('.stage').hover();
  // Sem casinha, não há porta.
  await expect(page.getByRole('button', { name: 'Ver dentro da casinha' })).toHaveCount(0);
  await page.keyboard.press('c');
  expect(await pet(page, (_, s) => s.viewing)).toBe('yard');
  await pet(page, (p) => { p.decor = { den: 'den-1' }; p.begin('sit'); });
  await page.getByRole('button', { name: 'Ver dentro da casinha' }).click();
  await expect.poll(() => pet(page, (_, s) => s.showing)).toBe('home');
  await page.waitForTimeout(900);
  await page.locator('.stage').screenshot({ path: shot('45-casinha-vazia') });
  // Chama lá para dentro: ele vem do quintal.
  const box = (await page.locator('canvas').boundingBox())!, floor = await pet(page, (_, s) => s.toCss(100, 10));
  await page.mouse.click(box.x + floor.x, box.y + floor.y);
  await expect.poll(() => pet(page, (p) => p.where), { timeout: 40_000 }).toBe('home');
  await page.keyboard.press('Escape');
  await page.keyboard.press('c');
  await expect.poll(() => pet(page, (_, s) => s.showing)).toBe('yard');
  await page.waitForTimeout(800);
  // Pela porta, com o mouse.
  await pet(page, (_, s) => s.camera.reset());
  await page.waitForTimeout(200);
  const door = await pet(page, (_, s) => s.toCss(44, 58));
  await page.mouse.click(box.x + door.x, box.y + door.y);
  await expect.poll(() => pet(page, (_, s) => s.showing)).toBe('home');
  await page.waitForTimeout(800);
  const out = await pet(page, (_, s) => s.toCss(36, 60));
  await page.mouse.click(box.x + out.x, box.y + out.y);
  await expect.poll(() => pet(page, (_, s) => s.showing)).toBe('yard');
  expect([errors, requests]).toEqual([[], []]);
});

test('arrumar a casinha: compra um móvel, arrasta, move pelo teclado, guarda, e continua igual ao reabrir', async ({ page }) => {
  const { errors } = await boot(page);
  const pip = await float(page);
  await pet(page, (p, s) => { const w = window as any; p.life.name = 'Brasa'; p.traveler = true; p.coinWait = p.sceneWait = 9e9; p.coins = 400; p.needs = { food: 85, water: 85, energy: 85, fun: 85 }; p.furnish(['den-1', 'castle']); p.cross('home'); p.begin('sit'); s.jump('home'); w.__ui.hasSave = true; w.__prefs.seen = ['drag', 'focus']; w.__prefs.steps = ['name', 'float', 'feed', 'water', 'play', 'pet']; });
  const spot = (id: string) => pet(page, (p, _s, id) => { const o = p.room.find((i: any) => i.id === id); return o && [o.x, o.z]; }, id) as Promise<[number, number]>;
  const menu = async (name: string) => { await pip.mouse.move(200, 60); await pip.getByRole('button', { name: 'Menu' }).click(); await pip.getByRole('menuitem', { name }).click(); };
  await menu('Lojinha');
  await pip.getByRole('button', { name: 'Móveis', exact: true }).click();
  for (const name of ['Pufe', 'Quadro']) { await pip.getByRole('radio', { name: new RegExp(`^${name}`) }).click(); await pip.getByRole('button', { name: new RegExp(`Comprar.*${name}`) }).click(); }
  await pip.screenshot({ path: shot('46-moveis-loja') });
  await pip.keyboard.press('Escape');
  await menu('Arrumar a casinha');
  await expect(pip.getByRole('region', { name: 'Arrumar a casinha' })).toBeVisible();
  // Só o que é de dentro: o castelo do quintal não aparece aqui.
  await expect(pip.locator('.thing')).toHaveCount(2);
  await pip.waitForTimeout(400);
  await pip.screenshot({ path: shot('47-arrumar-casinha') });
  for (const b of await pip.locator('.thing').all()) { const r = (await b.boundingBox())!; expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(24); }
  const from = await spot('pouf'), box = (await pip.getByRole('button', { name: /^Pufe/ }).boundingBox())!, cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await pip.mouse.move(cx, cy); await pip.mouse.down(); await pip.mouse.move(cx + 40, cy + 6, { steps: 4 }); await pip.waitForTimeout(150); await pip.mouse.up();
  expect((await spot('pouf'))[0]).toBeGreaterThan(from[0] + 10);
  // O quadro anda só pela parede.
  const wall = await spot('painting');
  await pip.getByRole('button', { name: /^Quadro/ }).focus();
  await pip.keyboard.press('ArrowRight');
  expect(await spot('painting')).toEqual([wall[0] + 8, 40]);
  await pip.keyboard.press('ArrowDown');
  await expect(pip.getByText('Sem lugar desse lado')).toBeVisible();
  await pip.keyboard.press('Delete');
  expect(await spot('painting')).toBeFalsy();
  await pip.getByRole('button', { name: /^Colocar Quadro/ }).click();
  expect((await spot('painting'))[1]).toBe(40);
  await pip.getByRole('button', { name: 'Pronto' }).click();
  expect((await new AxeBuilder({ page }).include('body').analyze()).violations.map((v) => v.id)).toEqual([]);
  const all = await pet(page, (p) => JSON.stringify([p.room, p.yard]));
  await page.waitForTimeout(3300);
  await page.reload(); await ready(page);
  expect(await pet(page, (p) => JSON.stringify([p.room, p.yard]))).toBe(all);
  expect(await pet(page, (p, s) => [p.where, s.viewing])).toEqual(['home', 'home']);
  expect(errors).toEqual([]);
});
