import { Application } from 'pixi.js';
import { mount } from 'svelte';
import { Scene } from './art/Scene';
import { loadArt } from './art/textures';
import { Pet } from './core/pet';
import { REQS, type Req } from './core/requests';
import { pack, Save, unpack } from './core/save';
import { imagined, type Sky } from './core/sky';
import { fits, next, snap } from './core/yard';
import { complete, nextStep, STEPS, type Step } from './core/steps';
import { BAL } from './data/balance';
import { cityById } from './data/cities';
import { fit, TXT } from './data/strings';
import { demo } from './demo';
import { CityWeather, readingFrom } from './net/weather';
import { speciesById } from './species';
import App from './ui/App.svelte';
import { LIVES, PAUSES, prefs, ui, type Actions } from './ui/state.svelte';
import './ui/letter.css';
import './style.css';
import { Copy } from './window/copy';
import { Floating, Loop } from './window/pip';
import { rhythm } from './window/rhythm';

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const home = $('home'), stage = $('stage'), hint = $('hint'), button = $<HTMLButtonElement>('float');

function loadPrefs(old: any): void {
  prefs.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const k of ['pinned', 'big', 'calm', 'keys', 'plain'] as const) if (typeof old?.[k] === 'boolean') prefs[k] = old[k];
  if (Number.isInteger(old?.zoom) && Math.abs(old.zoom) < 9) prefs.zoom = old.zoom;
  if (PAUSES.includes(old?.pause)) prefs.pause = old.pause;
  if (typeof old?.city === 'string' && cityById(old.city)) prefs.city = old.city;
  prefs.reading = readingFrom(old?.reading);
  if (LIVES.includes(old?.life)) prefs.life = old.life;
  // Quem já jogava antes de haver novidades ainda não viu nenhuma; quem começa agora não precisa delas.
  if (old) prefs.news = Number.isInteger(old.news) ? old.news : 0;
  if (Number.isFinite(old?.copied) && old.copied > 0) prefs.copied = old.copied;
  if (Array.isArray(old?.steps)) prefs.steps = STEPS.filter((s) => old.steps.includes(s));
  if (Array.isArray(old?.seen)) prefs.seen = old.seen.filter((x: unknown) => typeof x === 'string');
}

async function start(): Promise<void> {
  const q = new URLSearchParams(location.search), debug = q.has('debug');
  let store: Storage | null = null;
  try { store = localStorage; } catch { /* navegador sem armazenamento */ }
  // A demonstração não lê nem grava nada, e por isso convive com o pet de verdade aberto em outra aba.
  const trial = q.has('demo'), save = new Save(trial ? null : store);
  if (!save.claim(Date.now())) return waitTurn(save);

  await loadArt();
  const app = new Application();
  await app.init({ width: 210, height: 95, autoStart: false, sharedTicker: false, antialias: false, roundPixels: true, resolution: 1, preference: 'webgl' });
  app.ticker.stop();
  app.canvas.setAttribute('role', 'img');
  stage.prepend(app.canvas);

  // ---------- estado ----------
  const saved = save.read();
  loadPrefs(saved?.prefs);
  // A tela de início abre o jogo; na demonstração, nunca, e na depuração, só com `&title`.
  const titled = !trial && (!debug || q.has('title')), hadPets = !!saved && Object.keys(saved.pets).length > 0;
  // Quem já jogava antes de haver missões não precisa delas.
  if (!titled || (hadPets && !Array.isArray((saved.prefs as { steps?: unknown } | null)?.steps))) prefs.steps = [...STEPS];
  // Na demonstração e na depuração, `pet=` escolhe a espécie sem passar por Opções.
  const chosen = trial || debug ? q.get('pet') : null;
  const pet = new Pet(BAL.world.w, Math.random, Date.now(), speciesById(chosen ?? saved?.active));
  // Antes de o relógio andar: uma ausência longa não pode botar um ovo no modo "para sempre".
  pet.forever = prefs.life === 'forever';
  let pets: Record<string, unknown> = { ...saved?.pets };
  const scene = new Scene(app, pet, prefs.calm);
  // A largura vem antes do estado salvo: é ela que diz onde as coisas cabem.
  scene.start(prefs.zoom);
  scene.fit(stage.clientWidth, stage.clientHeight, devicePixelRatio || 1);
  pet.load(pets[pet.sp.id]);
  // O primeiro de cada espécie nasce de um ovo, com o jeito sorteado. Na depuração, só com `&egg`.
  if (!pets[pet.sp.id] && (titled || q.has('egg'))) pet.startAsEgg();
  // Fechou com ele dentro de casa, vendo de perto: abre lá dentro.
  if (pet.where === 'home' && prefs.zoom >= 0) scene.jump('home');

  let speed = debug ? Number(q.get('speed') ?? 1) : 1, running = true, warned = false;
  const city = new CityWeather(undefined, prefs.reading, (r) => { prefs.reading = r; });
  let fixedSky: Sky | null = null;
  const tell = () => {
    const d = new Date();
    pet.sky = fixedSky ?? city.now(cityById(prefs.city), d.getTime()) ?? imagined(d);
    // Uma previsão não é o que aconteceu: não dá figurinha.
    pet.certain = !!fixedSky || !prefs.city || city.source === 'read';
    pet.sync(d.getTime(), scene.hour ?? d.getHours() + d.getMinutes() / 60);
  };
  tell();
  const options = () => JSON.parse(JSON.stringify(prefs));
  const all = () => ({ ...pets, [pet.sp.id]: pet.save() });
  const persist = (active = pet.sp.id) => {
    // Antes da escolha do animal, não há nada a guardar.
    if (!running || trial || (!ui.hasSave && (ui.title === 'menu' || ui.title === 'news' || ui.title === 'pick'))) return;
    if (!save.write(active, all(), options()) && !warned) { warned = true; hint.textContent = TXT.noSave; }
  };

  const bundle = () => pack({ v: 3, n: 0, active: pet.sp.id, pets: all(), prefs: options() });
  const copy = new Copy(bundle, (saved) => { ui.copy = copy.state; ui.copyName = copy.name; if (saved) { prefs.copied = Date.now(); persist(); } });
  if (!trial) void copy.load();

  // ---------- interface ----------
  ui.hasSave = hadPets;
  // Salvo sem nenhum pet: o animal acabou de ser escolhido, e falta abrir o ovo.
  ui.title = !titled ? null : saved && !hadPets ? 'egg' : 'menu';
  let bornT = 0;
  let hover = false, focused = false, touch = 0, sayT = 0, played = 0, carrying = false;
  const say = (s: string) => { if (s) { ui.say = fit(s, pet.life.sex); sayT = 6; } };
  /** Texto da espécie, se ela tiver um próprio. */
  const own = (k: keyof typeof pet.sp.say, s: string) => pet.sp.say[k] ?? s;
  const sync = () => {
    Object.assign(ui.needs, pet.needs);
    ui.spirit = pet.spirit;
    for (const r of REQS) ui.hurt[r] = Math.min(1, pet.patience.broken[r] / BAL.broken[0]);
    Object.assign(ui, { mood: pet.mood, asleep: pet.asleep, queue: pet.queue, serving: pet.serving, breath: pet.breath ?? 'dust', named: !!pet.life.name || pet.act === 'farewell' });
    if (ui.coins !== pet.coins) { ui.coins = pet.coins; ui.rev++; }
    ui.suitor = !!pet.suitor && pet.courting && pet.act !== 'court' && !pet.must.includes('court');
    ui.sex = pet.life.sex;
    ui.egg = !pet.egg || pet.act === 'farewell' ? null : pet.eggReady ? 'ready' : pet.now - pet.egg.warmedAt > BAL.warmAgainMin * 60_000 ? 'cold' : 'warm';
    ui.focusFor = pet.focus ? pet.focusFor : null;
    ui.canFloat = floating.supported;
    ui.wide = scene.zoom < 0;
    ui.inside = scene.viewing === 'home';
    ui.den = pet.den > 0;
    ui.sky = pet.seenSky;
    ui.skyLike = pet.climate ? pet.variant.feels[pet.climate].like : 0;
    ui.skyFrom = pet.weather ? 'power' : fixedSky || !prefs.city ? 'dream' : city.source;
    ui.fresh = Object.values(pet.stamps).filter((at) => at > pet.stampsSeen).length;
    if (ui.title === 'menu') ui.saveLine = pet.unborn ? TXT.title[pet.sp.family === 'pair' ? 'nest' : 'egg'] : fit([pet.life.name || pet.sp.name, pet.sp.stages[pet.life.stage], TXT.gen(pet.life.gen)].join(', '), pet.life.sex);
    ui.open = !ui.title && !ui.arrange && !carrying && (prefs.pinned || hover || focused || ui.menu || touch > 0 || pet.act === 'scorch' || pet.patience.isBroken);
    // Uma dica por vez, só com a barra aberta, e cada uma uma única vez.
    ui.step = ui.open && !pet.unborn && !pet.focus ? nextStep(prefs.steps) : null;
    const tip = played > 240 ? 'focus' : 'drag';
    ui.tip = ui.open && !ui.step && floating.win && !pet.focus && !prefs.seen.includes(tip) ? tip : '';
    stage.classList.toggle('big', prefs.big);
    stage.classList.toggle('calm', prefs.calm);
    document.body.classList.toggle('titled', !!ui.title);
    // A letra vale nas duas janelas: na página e na janelinha.
    for (const b of [document.body, stage.ownerDocument.body]) b.classList.toggle('plain', prefs.plain);
    scene.calm = prefs.calm;
    scene.barHeight = ui.open ? (stage.querySelector<HTMLElement>('.bar')?.offsetHeight ?? 0) : 0;
    pet.pauseEvery = prefs.pause;
    pet.forever = prefs.life === 'forever';
    app.canvas.setAttribute('aria-label', pet.unborn ? TXT.unborn : fit(`${pet.life.name || pet.sp.name}, ${pet.sp.stages[pet.life.stage]}, ${TXT.mood[pet.mood]}${pet.act === 'read' ? ', lendo' : ''}`, pet.life.sex));
  };
  /** Cumpre uma missão do começo, se faltava: moedas, faíscas e o aviso para leitores de tela. */
  const mission = (s: Step) => {
    const n = complete(prefs.steps, s, BAL.steps.each, BAL.steps.all);
    if (!n) return;
    pet.coins += n;
    pet.burst('spark', nextStep(prefs.steps) ? 4 : 10);
    say(nextStep(prefs.steps) ? TXT.steps.done(n) : TXT.steps.last(n));
  };
  /** Troca a ampliação. A nova é sempre inteira; entre uma e outra, a imagem cresce ou encolhe a partir dele. */
  const zoom = (by: number, keep = true) => {
    const at = scene.toCss(pet.x, pet.y + pet.z), k = scene.setZoom(scene.zoom + by);
    if (keep) prefs.zoom = scene.zoom;
    if (k !== 1) {
      scene.update(0);
      app.render();
      const to = scene.toCss(pet.x, pet.y + pet.z), from = 1 / k;
      if (!prefs.calm) app.canvas.animate([{ transformOrigin: '0 0', transform: `translate(${at.x - to.x * from}px, ${at.y - to.y * from}px) scale(${from})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,0,.2,1)' });
      loop.wake();
    }
    sync(); persist();
  };
  const act: Actions = {
    pet,
    ask(req: Req, part) {
      const r = pet.ask(req, undefined, part);
      say(TXT.did[r]);
      if ((r === 'ok' || r === 'queued') && req !== 'sleep') mission(req);
      // Quem pede um cuidado quer ver: a vista vai aonde ele está.
      if (r !== 'broken' && scene.zoom >= 0) scene.look(pet.where);
      sync(); persist();
    },
    resume() { if (pet.unborn) ui.title = 'egg'; else act.enter(true); },
    enter(float) { ui.title = null; ui.hasSave = true; sync(); persist(); if (float && floating.supported) void release(); },
    nameIt(name) { const s = name.trim().slice(0, 16); if (!s) return; pet.life.name = s; mission('name'); act.changed(); },
    skipSteps() { prefs.steps = [...STEPS]; sync(); persist(); },
    egg() { const r = pet.touchEgg(); if (r) say(own(r, TXT.egg[r])); sync(); persist(); },
    court() { if (pet.court()) say(TXT.courted); sync(); persist(); },
    focus(on) { if (on) pet.startFocus(); else pet.stopFocus(); sync(); persist(); },
    arrange(on) {
      if (on === ui.arrange) return;
      ui.menu = false; ui.screen = null;
      ui.arrange = on;
      scene.arranging = on ? { o: null, x: 0, z: 0, ok: true } : null;
      // Mostra o quintal inteiro enquanto arruma, e depois volta à vista que a pessoa usava.
      if (scene.viewing === 'yard') zoom(on ? -9 : prefs.zoom - scene.zoom, false);
      ui.frame++;
      if (!on) stage.querySelector<HTMLElement>('[data-menu]')?.focus();
    },
    hold(o, x = 0, z = 0) { if (scene.arranging) scene.arranging = { o, x, z, ok: true }; loop.wake(); },
    dragTo(o, x, z, dx, dy) {
      const to = snap(x + dx / scene.scale, z - dy / scene.scale, o.id);
      scene.arranging = { o, ...to, ok: fits(pet, o.id, to.x, to.z, o) };
      ui.bad = !scene.arranging.ok;
      ui.frame++;
      loop.wake();
    },
    letGo(o) {
      const a = scene.arranging, ok = !!a?.o && a.ok && ((a.x === o.x && a.z === o.z) || pet.shift(o, a.x, a.z));
      scene.arranging = { o, x: o.x, z: o.z, ok: true };
      ui.bad = false;
      act.changed();
      return ok;
    },
    nudge(o, dx, dz) {
      const to = next(pet, o, dx, dz);
      if (!to || !pet.shift(o, to.x, to.z)) return false;
      scene.arranging = { o, ...to, ok: true };
      act.changed();
      loop.wake();
      return true;
    },
    boxOf: (o) => scene.boxOf(o),
    door() { scene.look(scene.viewing === 'home' ? 'yard' : 'home'); sync(); loop.wake(); },
    // De dentro, afastar a vista é sair para o quintal.
    zoom(by) { if (scene.viewing === 'home') { if (by <= 0) act.door(); return; } zoom(by || (scene.zoom < 0 ? -scene.zoom : -9)); },
    play(id) { if (pet.playWith(id)) { ui.screen = null; say(TXT.called); } sync(); persist(); },
    treat(id) { const r = pet.giveTreat(id); sync(); persist(); return r; },
    swap(species) { persist(species); running = false; save.release(); location.reload(); },
    choose(species) {
      prefs.steps = [];
      // Na primeira vez, o ovo que já está na cena serve, sem recarregar.
      if (!ui.hasSave && pet.unborn && species === pet.sp.id) { ui.title = 'egg'; sync(); persist(); return; }
      pets = {};
      prefs.copied = 0;
      if (!trial) save.write(species, {}, options());
      running = false; save.release();
      // A cópia automática é do pet que se foi: ela para, para o novo não apagar o que está guardado.
      void copy.stop().finally(() => location.reload());
    },
    reset() { running = false; save.clear(); save.release(); void copy.stop().finally(() => location.reload()); },
    tipSeen() { if (ui.tip) prefs.seen.push(ui.tip); sync(); persist(); },
    changed() { ui.rev++; tell(); sync(); persist(); },
    autoCopy: async (what) => (what === 'choose' ? copy.choose(`cornerling${pet.life.name ? `-${pet.life.name.replace(/[^\p{L}\p{N}]+/gu, '-')}` : ''}.txt`) : what === 'resume' ? copy.resume() : (await copy.stop(), true)),
    backup() {
      prefs.copied = Date.now();
      const a = document.createElement('a');
      const url = URL.createObjectURL(new Blob([bundle()], { type: 'text/plain' }));
      a.href = url;
      a.download = `cornerling-${new Date().toLocaleDateString('sv')}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      persist();
    },
    restore(text) {
      const s = unpack(text.trim());
      if (!s) return null;
      const name = (s.pets[s.active] as { life?: { name?: unknown } } | undefined)?.life?.name;
      return {
        name: typeof name === 'string' ? name.slice(0, 16) : '',
        apply: () => {
          // Em um computador novo, as opções e as missões já feitas vêm junto.
          if (!ui.hasSave) { loadPrefs(s.prefs); prefs.steps = [...STEPS]; ui.hasSave = true; }
          pets = { ...s.pets };
          pet.load(pets[pet.sp.id]);
          if (speciesById(s.active).id !== pet.sp.id) return act.swap(s.active);
          act.changed();
        },
      };
    },
  };

  // ---------- laço ----------
  let sinceSync = 0, sinceSave = 0, size = '';
  const loop = new Loop(() => rhythm(pet, scene.lively), (dt) => {
    if (!running) return;
    const w = floating.win ?? window, key = `${stage.clientWidth}x${stage.clientHeight}@${w.devicePixelRatio}`;
    if (key !== size) { size = key; scene.fit(stage.clientWidth, stage.clientHeight, w.devicePixelRatio || 1); }
    tell();
    for (let left = dt * speed; left > 0; left -= 0.1) pet.update(Math.min(left, 0.1));
    scene.update(dt);
    app.render();
    // Na janela estreita, a vista desliza até o objeto na mão, e os botões vão junto.
    if (ui.arrange && scene.camera.moving) ui.frame++;
    for (const e of pet.events.splice(0)) { say(own(e, TXT.events[e])); if (['stamp', 'page', 'left', 'grew', 'egg', 'paired', 'focusDone', 'hatched'].includes(e)) ui.rev++; if (e === 'hatched' && ui.title === 'egg') bornT = 3; persist(); }
    // O filhote aparece, comemora, e só então vem a apresentação dele.
    if (bornT > 0 && (bornT -= dt) <= 0 && ui.title === 'egg') ui.title = 'born';
    touch = Math.max(0, touch - dt);
    if (floating.win) played += dt;
    if (sayT > 0 && (sayT -= dt) <= 0) ui.say = '';
    if ((sinceSync += dt) > 0.2) { sinceSync = 0; sync(); }
    if ((sinceSave += dt) > 3) {
      sinceSave = 0;
      if (save.claim(Date.now())) { persist(); if (ui.hasSave) copy.tick(Date.now()); }
      else { running = false; floating.win?.close(); notice(save); }
    }
  });
  const floating = new Floating(stage, home, (w) => {
    const here = w === window;
    hint.textContent = here ? TXT.hint : TXT.away;
    button.hidden = !here;
    document.body.classList.toggle('away', !here);
    if (!here) mission('float');
    // Fechou a janelinha: de volta à tela de início.
    else if (titled) { act.arrange(false); ui.screen = null; ui.menu = false; ui.title = 'menu'; }
    persist();
    if (here && ui.hasSave) copy.tick(Date.now(), true);
    hover = focused = false;
    size = '';
    if (!here) w.addEventListener('keydown', keys);
    loop.attach(w);
  });

  mount(App, { target: stage, props: { act } });
  sync();

  // ---------- mouse e toque ----------
  /** Onde o botão desceu em cima do pet; vira colo se a mão andar, e carinho se não. */
  let press: { x: number; y: number } | null = null;
  /** Os últimos pontos do gesto com a bolinha na mão, para a força do arremesso. */
  let toss: { x: number; y: number; at: number }[] | null = null;
  /** Afago sem apertar: a mão que vai e volta sobre ele. Conta as viradas, e depois de um carinho descansa. */
  const rub = { x: 0, dir: 0, turns: 0, from: 0, rest: 0 };
  // Durante o arraste o ponteiro passa por cima de outras coisas, e offsetX mudaria de referência.
  const local = (e: PointerEvent) => { const r = app.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  // Qualquer gesto pede um quadro já, mesmo com a cena em ritmo baixo.
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'click']) stage.addEventListener(e, () => loop.wake(), true);
  stage.addEventListener('pointerdown', () => { ui.byKeys = false; }, true);
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') { touch = 8; sync(); }
    if (e.target !== app.canvas || e.button !== 0 || ui.arrange) return;
    const at = local(e), what = scene.at(at.x, at.y), { x, y } = scene.toWorld(at.x, at.y);
    if (what === 'door') act.door();
    else if (what === 'egg') act.egg();
    else if (what === 'suitor') act.court();
    else if (pet.where === scene.viewing && pet.holdBall(x, y, true)) { toss = [{ x, y, at: e.timeStamp }]; app.canvas.setPointerCapture(e.pointerId); }
    else if (what === 'pet') { press = at; app.canvas.setPointerCapture(e.pointerId); }
    else if (pet.act !== 'ball' && scene.thing(at.x, at.y)) { const o = scene.thing(at.x, at.y)!; if (pet.playWith(o.id, o.n)) say(TXT.called); }
    else if (pet.act === 'ball' && pet.where === scene.viewing) { pet.ask('play', x); persist(); }
    else if (pet.call(x, y, scene.viewing)) say(TXT.called);
  });
  stage.addEventListener('pointermove', (e) => {
    const at = local(e), p = scene.toWorld(at.x, at.y);
    if (e.pointerType === 'mouse' && e.target === app.canvas && pet.where === scene.viewing) pet.glimpse(p.x, p.y);
    // Segura pelo meio do corpo, e não pelos pés.
    const hand = { x: p.x, y: Math.max(0, p.y - pet.z - pet.build.tall * 0.45) };
    if (press && !carrying && pet.where === scene.viewing && Math.hypot(at.x - press.x, at.y - press.y) > 6 && pet.grab(hand.x, hand.y)) { carrying = true; say(TXT.held); queueMicrotask(sync); }
    if (carrying) pet.drag(hand.x, hand.y);
    if (toss) { if (pet.holdBall(p.x, p.y)) { toss.push({ x: p.x, y: p.y, at: e.timeStamp }); if (toss.length > 6) toss.shift(); } else toss = null; app.canvas.style.cursor = 'grabbing'; return; }
    const over = e.target === app.canvas ? scene.at(at.x, at.y) : null;
    app.canvas.style.cursor = carrying ? 'grabbing' : over === 'pet' ? 'grab' : over || (e.target === app.canvas && scene.thing(at.x, at.y)) ? 'pointer' : '';
    if (over === 'pet' || (pet.where === scene.viewing && Math.abs(p.x - pet.x) < 46)) pet.notice();
    // Três viradas de uns 8 pixels, em pouco tempo, são um afago. Um só: a mão que continua ali não insiste.
    if (over === 'pet' && !press && !carrying && e.pointerType === 'mouse' && e.timeStamp > rub.rest) {
      const d = at.x - rub.x;
      if (e.timeStamp - rub.from > 1600) { rub.turns = 0; rub.from = e.timeStamp; }
      if (Math.abs(d) > 8) { if (rub.dir && Math.sign(d) !== rub.dir) rub.turns++; rub.dir = Math.sign(d); rub.x = at.x; }
      if (rub.turns >= 3) { rub.turns = 0; rub.rest = e.timeStamp + 20_000; act.ask('pet', scene.touch(at.x, at.y)); }
    } else { rub.x = at.x; rub.dir = 0; rub.turns = 0; }
  });
  const letGo = (e: PointerEvent) => {
    if (toss) {
      // A velocidade vem dos últimos instantes. Um clique parado joga como antes.
      const a = toss[0], b = toss[toss.length - 1], s = Math.max(0.016, (e.timeStamp - a.at) / 1000), still = toss.length < 3 || Math.hypot(b.x - a.x, b.y - a.y) < 3;
      if (still || e.type !== 'pointerup') { pet.flingBall(0, 0); if (e.type === 'pointerup') pet.ask('play', b.x > pet.x ? b.x + 60 : b.x - 60); } else pet.flingBall((b.x - a.x) / s, (b.y - a.y) / s);
      toss = null;
      return persist();
    }
    if (carrying) { pet.drop(); say(TXT.dropped); persist(); } else if (press && e.type === 'pointerup') act.ask('pet', scene.touch(press.x, press.y));
    press = null;
    carrying = false;
    queueMicrotask(sync);
  };
  // A roda afasta e aproxima, um passo por gesto.
  let rolled = 0;
  stage.addEventListener('wheel', (e) => { if (ui.screen || ui.menu || ui.title || ui.arrange) return; e.preventDefault(); if (e.timeStamp - rolled < 220 || Math.abs(e.deltaY) < 4) return; rolled = e.timeStamp; act.zoom(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  stage.addEventListener('pointerup', letGo);
  stage.addEventListener('pointercancel', letGo);
  stage.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { hover = true; queueMicrotask(sync); } });
  stage.addEventListener('pointerleave', () => { hover = false; queueMicrotask(sync); });

  // ---------- teclado ----------
  // O foco também muda quando o Svelte remove uma tela, e aí o estado só pode mudar depois.
  stage.addEventListener('focusin', (e) => { focused = (e.target as HTMLElement).matches(':focus-visible'); queueMicrotask(sync); });
  stage.addEventListener('focusout', () => { focused = false; queueMicrotask(sync); });
  function keys(e: KeyboardEvent): void {
    ui.byKeys = true;
    if (e.key === 'Escape' && ui.arrange) { act.arrange(false); return; }
    if (e.key === 'Escape' && (ui.screen || ui.menu)) { ui.screen = null; ui.menu = false; return; }
    const el = e.target as HTMLElement | null;
    if (!prefs.keys || ui.arrange || ui.title || ui.screen || ui.menu || e.ctrlKey || e.altKey || e.metaKey || el?.closest?.('input, select')) return;
    const n = Number(e.key), key = e.key.toLowerCase(), side = key === 'arrowleft' ? -1 : key === 'arrowright' ? 1 : 0;
    if (side) { if (pet.call(pet.act === 'come' ? pet.target + side * 12 : pet.x + side * 40)) say(TXT.called); }
    else if (e.repeat) return;
    else if (n >= 1 && n <= REQS.length) act.ask(REQS[n - 1]);
    else if (n === 6 || key === 'f') act.focus(!pet.focus);
    else if (key === 'm') ui.menu = true;
    else if (key === 'c' && pet.den) act.door();
    else if (key === '+' || key === '=') act.zoom(1);
    else if (key === '-' || key === '_') act.zoom(-1);
    else return;
    e.preventDefault();
  }
  addEventListener('keydown', keys);

  // ---------- janelinha ----------
  const release = async () => { if (!(await floating.open())) hint.textContent = TXT.noPip; };
  button.addEventListener('click', (e) => { e.stopPropagation(); void release(); });
  // Clicar na página também solta, menos em botões, telas e no próprio palco.
  document.addEventListener('click', (e) => { if (running && !ui.title && !(e.target as HTMLElement).closest('button, input, select, label, a, .stage')) void release(); });
  addEventListener('pagehide', () => { persist(); if (running) save.release(); });

  button.hidden = !floating.supported;
  // Sem janelinha neste navegador, essa missão não existe.
  if (!floating.supported && !prefs.steps.includes('float')) prefs.steps.push('float');
  hint.textContent = floating.supported ? TXT.hint : TXT.noPip;
  loop.attach(window);
  if (trial) { fixedSky = 'clear'; demo(pet, scene, hint, (s) => { fixedSky = s; }); }
  if (debug) Object.assign(window, { __pet: pet, __scene: scene, __floating: floating, __ui: ui, __bal: BAL, __fps: () => rhythm(pet, scene.lively), __prefs: prefs, __sky: (s: Sky | null) => { fixedSky = s; }, __speed: (v: number) => { speed = v; } });
}

/** Outra aba está no comando: avisa, e assume sozinha se a outra fechar. */
function waitTurn(save: Save): void {
  notice(save);
  const id = setInterval(() => { if (save.claim(Date.now())) { clearInterval(id); location.reload(); } }, 2000);
}
function notice(save: Save): void {
  home.hidden = true;
  document.body.classList.remove('away');
  hint.textContent = TXT.other;
  button.hidden = false;
  // A outra aba é que sabe quem é o pet; aqui fica a forma de sempre.
  button.textContent = fit(TXT.takeOver, null);
  button.onclick = () => { save.claim(Date.now(), true); location.reload(); };
}

button.textContent = TXT.float;
start().catch((e) => { console.error(e); hint.textContent = TXT.crash; });
