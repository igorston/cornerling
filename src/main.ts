import { Application } from 'pixi.js';
import { mount } from 'svelte';
import { Scene } from './art/Scene';
import { artUrl, loadArt } from './art/textures';
import { Pet } from './core/pet';
import { REQS, type Req } from './core/requests';
import { pack, Save, unpack } from './core/save';
import { imagined, type Sky } from './core/sky';
import { BAL } from './data/balance';
import { cityById } from './data/cities';
import { fit, TXT } from './data/strings';
import { demo } from './demo';
import { CityWeather } from './net/weather';
import { SPECIES, speciesById } from './species';
import App from './ui/App.svelte';
import { LIVES, PAUSES, prefs, ui, type Actions } from './ui/state.svelte';
import './ui/letter.css';
import './style.css';
import { Floating, Loop } from './window/pip';

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const home = $('home'), stage = $('stage'), hint = $('hint'), button = $<HTMLButtonElement>('float');

function loadPrefs(old: any): void {
  prefs.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const k of ['pinned', 'big', 'calm', 'keys', 'plain'] as const) if (typeof old?.[k] === 'boolean') prefs[k] = old[k];
  if (PAUSES.includes(old?.pause)) prefs.pause = old.pause;
  if (typeof old?.city === 'string' && cityById(old.city)) prefs.city = old.city;
  if (LIVES.includes(old?.life)) prefs.life = old.life;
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
  // Na demonstração e na depuração, `pet=` escolhe a espécie sem passar por Ajustes.
  const chosen = trial || debug ? q.get('pet') : null;
  const pet = new Pet(210, Math.random, Date.now(), speciesById(chosen ?? saved?.active));
  // Antes de o relógio andar: uma ausência longa não pode botar um ovo no modo "para sempre".
  pet.forever = prefs.life === 'forever';
  let pets: Record<string, unknown> = { ...saved?.pets };
  const scene = new Scene(app, pet, prefs.calm);
  // A largura vem antes do estado salvo: é ela que diz onde as coisas cabem.
  scene.fit(stage.clientWidth, stage.clientHeight, devicePixelRatio || 1);
  pet.load(pets[pet.sp.id]);
  // O primeiro de cada espécie nasce de um ovo, com o jeito sorteado. Na depuração, só com `&egg`.
  if (!pets[pet.sp.id] && !trial && (!debug || q.has('egg'))) pet.startAsEgg();

  let speed = debug ? Number(q.get('speed') ?? 1) : 1, running = true, warned = false;
  const city = new CityWeather();
  let fixedSky: Sky | null = null;
  const tell = () => {
    const d = new Date();
    pet.sky = fixedSky ?? city.now(cityById(prefs.city), d.getTime()) ?? imagined(d);
    pet.sync(d.getTime(), scene.hour ?? d.getHours() + d.getMinutes() / 60);
  };
  tell();
  const options = () => JSON.parse(JSON.stringify(prefs));
  const all = () => ({ ...pets, [pet.sp.id]: pet.save() });
  const persist = (active = pet.sp.id) => {
    if (!running || trial) return;
    if (!save.write(active, all(), options()) && !warned) { warned = true; hint.textContent = TXT.noSave; }
  };

  // ---------- interface ----------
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
    ui.open = !carrying && (prefs.pinned || hover || focused || ui.menu || touch > 0 || pet.act === 'scorch' || pet.patience.isBroken);
    // Uma dica por vez, só com a barra aberta, e cada uma uma única vez.
    const tip = played > 240 ? 'focus' : 'drag';
    ui.tip = ui.open && floating.win && !pet.focus && !prefs.seen.includes(tip) ? tip : '';
    stage.classList.toggle('big', prefs.big);
    // A letra vale nas duas janelas: na página e na janelinha.
    for (const b of [document.body, stage.ownerDocument.body]) b.classList.toggle('plain', prefs.plain);
    scene.calm = prefs.calm;
    scene.barHeight = ui.open ? (stage.querySelector<HTMLElement>('.bar')?.offsetHeight ?? 0) : 0;
    pet.pauseEvery = prefs.pause;
    pet.forever = prefs.life === 'forever';
    app.canvas.setAttribute('aria-label', pet.unborn ? TXT.unborn : fit(`${pet.life.name || pet.sp.name}, ${pet.sp.stages[pet.life.stage]}, ${TXT.mood[pet.mood]}${pet.act === 'read' ? ', lendo' : ''}`, pet.life.sex));
  };
  const act: Actions = {
    pet,
    ask(req: Req) { say(TXT.did[pet.ask(req)]); sync(); persist(); },
    egg() { const r = pet.touchEgg(); if (r) say(own(r, TXT.egg[r])); sync(); persist(); },
    court() { if (pet.court()) say(TXT.courted); sync(); persist(); },
    focus(on) { if (on) pet.startFocus(); else pet.stopFocus(); sync(); persist(); },
    treat(id) { const r = pet.giveTreat(id); sync(); persist(); return r; },
    swap(species) { persist(species); running = false; save.release(); location.reload(); },
    choose(species) { pets = {}; if (!trial) save.write(species, {}, options()); running = false; save.release(); location.reload(); },
    reset() { running = false; save.clear(); save.release(); location.reload(); },
    tipSeen() { if (ui.tip) prefs.seen.push(ui.tip); sync(); persist(); },
    changed() { ui.rev++; tell(); sync(); persist(); },
    backup() {
      const a = document.createElement('a');
      const url = URL.createObjectURL(new Blob([pack({ v: 3, n: 0, active: pet.sp.id, pets: all(), prefs: options() })], { type: 'text/plain' }));
      a.href = url;
      a.download = `cornerling-${new Date().toLocaleDateString('sv')}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    },
    restore(text) {
      const s = unpack(text.trim());
      if (!s) return null;
      const name = (s.pets[s.active] as { life?: { name?: unknown } } | undefined)?.life?.name;
      return {
        name: typeof name === 'string' ? name.slice(0, 16) : '',
        apply: () => {
          pets = { ...s.pets };
          pet.load(pets[pet.sp.id]);
          if (speciesById(s.active).id !== pet.sp.id) return act.swap(s.active);
          act.changed();
        },
      };
    },
  };

  // ---------- primeira vez ----------
  // Sem nada salvo, ele já aparece, e abaixo dá para escolher com qual animal começar. O elemento e o temperamento vêm com ele.
  if (!saved && !trial && SPECIES.length > 1) {
    const box = document.createElement('section'), row = document.createElement('div'), note = document.createElement('p');
    box.className = 'start';
    box.setAttribute('aria-label', TXT.start.label);
    note.textContent = TXT.start.ask;
    for (const s of SPECIES) {
      const b = document.createElement('button');
      b.type = 'button';
      const face = document.createElement('img');
      face.src = artUrl(`${s.id}/baby/head-happy`, `${s.id}:${s.first.element}`);
      face.alt = '';
      b.append(face, s.name);
      b.setAttribute('aria-pressed', String(s.id === pet.sp.id));
      b.onclick = () => { if (s.id === pet.sp.id) box.remove(); else act.choose(s.id); };
      row.append(b);
    }
    box.append(note, row);
    hint.after(box);
  }

  // ---------- laço ----------
  let sinceSync = 0, sinceSave = 0, size = '';
  const loop = new Loop(() => (pet.asleep || pet.pose === 'lie' ? 8 : 20), (dt) => {
    if (!running) return;
    const w = floating.win ?? window, key = `${stage.clientWidth}x${stage.clientHeight}@${w.devicePixelRatio}`;
    if (key !== size) { size = key; scene.fit(stage.clientWidth, stage.clientHeight, w.devicePixelRatio || 1); }
    tell();
    for (let left = dt * speed; left > 0; left -= 0.1) pet.update(Math.min(left, 0.1));
    scene.update(dt);
    app.render();
    for (const e of pet.events.splice(0)) { say(own(e, TXT.events[e])); if (['left', 'grew', 'egg', 'paired', 'focusDone', 'hatched'].includes(e)) ui.rev++; if (e === 'hatched') document.querySelector('.start')?.remove(); persist(); }
    touch = Math.max(0, touch - dt);
    if (floating.win) played += dt;
    if (sayT > 0 && (sayT -= dt) <= 0) ui.say = '';
    if ((sinceSync += dt) > 0.2) { sinceSync = 0; sync(); }
    if ((sinceSave += dt) > 3) {
      sinceSave = 0;
      if (save.claim(Date.now())) persist();
      else { running = false; floating.win?.close(); notice(save); }
    }
  });
  const floating = new Floating(stage, home, (w) => {
    const here = w === window;
    hint.textContent = here ? TXT.hint : TXT.away;
    button.hidden = !here;
    document.body.classList.toggle('away', !here);
    persist();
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
  // Durante o arraste o ponteiro passa por cima de outras coisas, e offsetX mudaria de referência.
  const local = (e: PointerEvent) => { const r = app.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  stage.addEventListener('pointerdown', () => { ui.byKeys = false; }, true);
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') { touch = 8; sync(); }
    if (e.target !== app.canvas || e.button !== 0) return;
    const at = local(e), what = scene.at(at.x, at.y), { x } = scene.toWorld(at.x, at.y);
    if (what === 'egg') act.egg();
    else if (what === 'suitor') act.court();
    else if (what === 'pet') { press = at; app.canvas.setPointerCapture(e.pointerId); }
    else if (pet.act === 'ball') { pet.ask('play', x); persist(); }
    else if (pet.call(x)) say(TXT.called);
  });
  stage.addEventListener('pointermove', (e) => {
    const at = local(e), p = scene.toWorld(at.x, at.y);
    // Segura pelo meio do corpo, e não pelos pés.
    const hand = { x: p.x, y: Math.max(0, p.y - pet.build.tall * 0.45) };
    if (press && !carrying && Math.hypot(at.x - press.x, at.y - press.y) > 6 && pet.grab(hand.x, hand.y)) { carrying = true; say(TXT.held); queueMicrotask(sync); }
    if (carrying) pet.drag(hand.x, hand.y);
    const over = e.target === app.canvas ? scene.at(at.x, at.y) : null;
    app.canvas.style.cursor = carrying ? 'grabbing' : over === 'pet' ? 'grab' : over ? 'pointer' : '';
    if (Math.abs(p.x - pet.x) < 46) pet.notice();
  });
  const letGo = (e: PointerEvent) => {
    if (carrying) { pet.drop(); say(TXT.dropped); persist(); } else if (press && e.type === 'pointerup') act.ask('pet');
    press = null;
    carrying = false;
    queueMicrotask(sync);
  };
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
    if (e.key === 'Escape' && (ui.screen || ui.menu)) { ui.screen = null; ui.menu = false; return; }
    const el = e.target as HTMLElement | null;
    if (!prefs.keys || ui.screen || ui.menu || e.ctrlKey || e.altKey || e.metaKey || el?.closest?.('input, select')) return;
    const n = Number(e.key), key = e.key.toLowerCase(), side = key === 'arrowleft' ? -1 : key === 'arrowright' ? 1 : 0;
    if (side) { if (pet.call(pet.act === 'come' ? pet.target + side * 12 : pet.x + side * 40)) say(TXT.called); }
    else if (e.repeat) return;
    else if (n >= 1 && n <= REQS.length) act.ask(REQS[n - 1]);
    else if (n === 6 || key === 'f') act.focus(!pet.focus);
    else if (key === 'm') ui.menu = true;
    else return;
    e.preventDefault();
  }
  addEventListener('keydown', keys);

  // ---------- janelinha ----------
  const release = async () => { if (!(await floating.open())) hint.textContent = TXT.noPip; };
  button.addEventListener('click', (e) => { e.stopPropagation(); void release(); });
  // Clicar na página também solta, menos em botões, telas e no próprio palco.
  document.addEventListener('click', (e) => { if (running && !(e.target as HTMLElement).closest('button, input, select, label, a, .stage')) void release(); });
  addEventListener('pagehide', () => { persist(); if (running) save.release(); });

  button.hidden = !floating.supported;
  hint.textContent = floating.supported ? TXT.hint : TXT.noPip;
  loop.attach(window);
  if (trial) { fixedSky = 'clear'; demo(pet, scene, hint, (s) => { fixedSky = s; }); }
  if (debug) Object.assign(window, { __pet: pet, __scene: scene, __floating: floating, __ui: ui, __prefs: prefs, __sky: (s: Sky | null) => { fixedSky = s; }, __speed: (v: number) => { speed = v; } });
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
