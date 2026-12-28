// uso: node scripts/ui.mjs pasta  → capturas da interface; tudo.png e tudo2.png juntam todas
import { chromium } from '@playwright/test'; import { pathToFileURL } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const out = process.argv[2], url = pathToFileURL(path.resolve('Cornerling.html')).href; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'msedge' }), errs = [];
const base = `__pet.life.name='Pingo';__pet.coins=23;__prefs.pinned=true;__prefs.seen=['drag','focus'];`;
const low = `Object.assign(__pet.needs,{food:20,water:28,energy:60,fun:80});__pet.spirit=25;`;
const W = { width: 457, height: 700 }, P = { width: 1000, height: 760 };
const album = `__pet.album=[{name:'Faísca',element:'thunder',temper:'hot',gen:1,bornAt:__pet.now-2e9,leftAt:__pet.now-5e8},{name:'Geada',element:'ice',temper:'greedy',gen:2,bornAt:__pet.now-2e9,leftAt:__pet.now-5e8}];__pet.life.gen=3;__pet.cards=[{gen:1,place:3,at:__pet.now}];__ui.rev++;`;
const own = `__pet.house=['hat','scarf'];__pet.worn={hat:'hat'};__ui.rev++;`;
const J = [ // nome, consulta, janela, código, seletor sob o ponteiro, página inteira, alto contraste
  ['primeira', '', P, '', '', 1], ['inicio-pequeno', '?debug=1', W, base + `__ui.hasSave=__ui.canFloat=true;__ui.saveLine='Pingo, adulto, 3ª geração';__ui.title='menu'`], ['escolha-pequena', '?debug=1', W, base + `__ui.title='pick'`], ['nasceu-pequeno', '?debug=1', W, base + `__ui.title='born'`], ['pagina', '?debug=1', P, base + low, '', 1], ['pagina-ficha', '?debug=1', P, base + `__ui.screen='pet'`, '', 1], ['pagina-loja', '?debug=1', P, base + own + `__ui.screen='shop'`, '', 1],
  ['barra', '?debug=1', W, base], ['barra-baixa', '?debug=1', W, base + low + `__pet.queue='water';__pet.life.stage='adult';`, '[data-req=water]'], ['alertas', '?debug=1', W, base + low + `__prefs.pinned=false;__prefs.keys=true`], ['menu', '?debug=1', W, base + `__ui.menu=true`],
  ['ficha', '?debug=1', W, base + low + `__ui.screen='pet'`], ['loja', '?debug=1', W, base + `__ui.screen='shop'`], ['loja-enfeites', '?debug=1', W, base + own + `__ui.screen='shop';setTimeout(()=>document.querySelectorAll('.kinds button')[1].click(),200)`], ['loja-casa', '?debug=1', W, base + `__pet.coins=70;__pet.house=['tree','lights'];__pet.place('tree');__ui.screen='shop';setTimeout(()=>document.querySelectorAll('.kinds button')[2].click(),200)`], ['loja-cantinho-grande', '?debug=1', W, base + `__prefs.big=true;__pet.coins=170;__ui.screen='shop';setTimeout(()=>document.querySelectorAll('.kinds button')[3].click(),200)`], ['loja-cantinho', '?debug=1', W, base + `__pet.coins=70;__ui.screen='shop';setTimeout(()=>document.querySelectorAll('.kinds button')[3].click(),200)`], ['arrumar', '?debug=1', W, base + `__pet.furnish(['castle','fountain','boat','fence']);__pet.house.push('tree','rug','lights');__ui.rev++;__ui.menu=true;setTimeout(()=>[...document.querySelectorAll('[role=menuitem]')].pop().click(),200)`], ['album', '?debug=1', W, base + album + `__ui.screen='album'`], ['ajustes', '?debug=1', W, base + `__ui.screen='settings'`],
  ['ajustes-fim', '?debug=1', W, base + `__ui.screen='settings';setTimeout(()=>{document.querySelector('.body').scrollTop=9999},300)`],
  ['grande', '?debug=1', W, base + low + `__prefs.big=true`], ['grande-ficha', '?debug=1', W, base + `__prefs.big=true;__ui.screen='pet'`], ['grande-loja', '?debug=1', W, base + `__prefs.big=true;__ui.screen='shop'`],
  ['estreita', '?debug=1', { width: 326, height: 700 }, base + low], ['estreita-loja', '?debug=1', { width: 326, height: 700 }, base + `__ui.screen='shop'`], ['contraste', '?debug=1', W, base + low + `__pet.queue='water'`, '[data-req=play]', 0, 1], ['contraste-ajustes', '?debug=1', W, base + `__ui.screen='settings'`, '', 0, 1], ['comum', '?debug=1', W, base + `__prefs.plain=true;__ui.screen='pet'`],
];
async function one([name, q, viewport, code, hover, full, hc]) {
  const c = await b.newContext({ viewport, deviceScaleFactor: 1.5, forcedColors: hc ? 'active' : 'none' }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
  await p.goto(url + q); await p.waitForSelector('.stage .bar, .stage .title'); await p.waitForTimeout(400); if (code) await p.evaluate(code); if (hover) await p.hover(hover, { force: true }); await p.waitForTimeout(900);
  await (full ? p : p.locator('.stage')).screenshot({ path: `${out}/${name}.png` });
  const spill = await p.evaluate(() => [...document.querySelectorAll('.stage button, .stage .hud *, .sheet *')].filter((e) => { const s = document.querySelector('.stage').getBoundingClientRect(), r = e.getBoundingClientRect(); return r.width > 1 && !e.closest('.sr') && (r.right > s.right + 1 || r.left < s.left - 1); }).map((e) => e.className || e.tagName));
  if (spill.length) errs.push(`${name}: sai da janela: ${[...new Set(spill)]}`); await c.close();
}
for (let i = 0; i < J.length; i += 6) await Promise.all(J.slice(i, i + 6).map(one));
const sheet = async (list, file, w) => { const s = await b.newPage({ viewport: { width: w * 2 + 8, height: 600 } }); await s.setContent(`<body style="margin:0;background:#777;display:grid;grid-template-columns:${w}px ${w}px;gap:8px;font:14px sans-serif">` + list.map(([n]) => `<div>${n}<br><img style="max-width:${w}px" src="data:image/png;base64,${fs.readFileSync(`${out}/${n}.png`).toString('base64')}"></div>`).join('')); await s.screenshot({ path: `${out}/${file}`, fullPage: true }); };
const small = J.filter((j) => !j[5]);
await Promise.all([sheet(J.filter((j) => j[5]), 'paginas.png', 750), sheet(small.slice(0, 10), 'tudo.png', 630), sheet(small.slice(10), 'tudo2.png', 630)]);
await b.close(); console.log(errs.length ? errs : 'sem erros');
