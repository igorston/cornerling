import { Application } from 'pixi.js';
import { mount } from 'svelte';
import { Scene } from './art/Scene';
import { loadArt } from './art/textures';
import { Pet } from './core/pet';
import { REQS, type Req } from './core/requests';
import { pack, Save, unpack } from './core/save';
import { BAL } from './data/balance';
import { TXT } from './data/strings';
import App from './ui/App.svelte';
import { PAUSES, prefs, ui, type Actions } from './ui/state.svelte';
import './style.css';
import { Floating, Loop } from './window/pip';

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const home = $('home'), stage = $('stage'), hint = $('hint'), button = $<HTMLButtonElement>('float');

async function start(): Promise<void> {
  const q = new URLSearchParams(location.search), debug = q.has('debug');
  let store: Storage | null = null;
  try { store = localStorage; } catch { /* navegador sem armazenamento */ }
  const save = new Save(store);
  if (!save.claim(Date.now())) return waitTurn(save);

  await loadArt();
  const app = new Application();
  await app.init({ width: 210, height: 95, autoStart: false, sharedTicker: false, antialias: false, roundPixels: true, resolution: 1, preference: 'webgl' });
  app.ticker.stop();
  app.canvas.setAttribute('role', 'img');
  stage.prepend(app.canvas);

  // ---------- estado ----------
  const pet = new Pet(), saved = save.read();
  prefs.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const old = saved?.prefs as Partial<typeof prefs> | null | undefined;
  for (const k of ['pinned', 'big', 'calm', 'keys'] as const) if (typeof old?.[k] === 'boolean') prefs[k] = old[k];
  if (PAUSES.includes(old?.pause as number)) prefs.pause = old!.pause!;
  const scene = new Scene(app, pet, prefs.calm);
  // A largura vem antes do estado salvo: é ela que diz onde as coisas cabem.
  scene.fit(stage.clientWidth, stage.clientHeight, devicePixelRatio || 1);
  pet.load(saved?.pet);

  let speed = debug ? Number(q.get('speed')) || 1 : 1, running = true, warned = false;
  const hourNow = () => { const d = new Date(); return scene.hour ?? d.getHours() + d.getMinutes() / 60; };
  pet.sync(Date.now(), hourNow());
  const persist = () => {
    if (!running) return;
    if (!save.write(pet.save(), options()) && !warned) { warned = true; hint.textContent = TXT.noSave; }
  };
  const options = () => ({ pinned: prefs.pinned, big: prefs.big, calm: prefs.calm, keys: prefs.keys, pause: prefs.pause });

  // ---------- interface ----------
  let hover = false, focused = false, touch = 0, sayT = 0;
  const say = (s: string) => { if (s) { ui.say = s; sayT = 6; } };
  const sync = () => {
    Object.assign(ui.needs, pet.needs);
    for (const r of REQS) ui.hurt[r] = Math.min(1, pet.patience.broken[r] / BAL.broken[0]);
    Object.assign(ui, { mood: pet.mood, quiet: pet.quiet, asleep: pet.asleep, queue: pet.queue, serving: pet.serving, breath: pet.breath, named: !!pet.life.name || pet.act === 'farewell' });
    if (ui.coins !== pet.coins) { ui.coins = pet.coins; ui.rev++; }
    ui.egg = !pet.egg || pet.act === 'farewell' ? null : pet.eggReady ? 'ready' : pet.now - pet.egg.warmedAt > BAL.warmAgainMin * 60_000 ? 'cold' : 'warm';
    ui.open = prefs.pinned || hover || focused || ui.menu || touch > 0 || pet.act === 'scorch' || pet.patience.isBroken;
    stage.classList.toggle('big', prefs.big);
    scene.calm = prefs.calm;
    scene.barHeight = ui.open ? (stage.querySelector<HTMLElement>('.bar')?.offsetHeight ?? 0) : 0;
    pet.pauseEvery = prefs.pause;
    app.canvas.setAttribute('aria-label', `${pet.life.name || 'Dragãozinho'}, ${TXT.stage[pet.life.stage]}, ${TXT.mood[pet.mood]}`);
  };
  const act: Actions = {
    pet,
    ask(req: Req) { say(TXT.did[pet.ask(req)]); sync(); persist(); },
    quiet() { pet.toggleQuiet(); sync(); persist(); },
    egg() { const r = pet.touchEgg(); if (r) say(TXT.egg[r]); sync(); persist(); },
    changed() { ui.rev++; sync(); persist(); },
    backup() {
      const a = document.createElement('a'), url = URL.createObjectURL(new Blob([pack({ v: 2, n: 0, pet: pet.save(), prefs: options() })], { type: 'text/plain' }));
      a.href = url;
      a.download = `dragao-${new Date().toLocaleDateString('sv')}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    },
    restore(text) {
      const s = unpack(text.trim());
      if (!s) return null;
      const name = (s.pet as { life?: { name?: unknown } }).life?.name;
      return { name: typeof name === 'string' ? name.slice(0, 16) : '', apply: () => { pet.load(s.pet); pet.sync(Date.now(), hourNow()); act.changed(); } };
    },
  };

  // ---------- laço ----------
  let sinceSync = 0, sinceSave = 0, size = '';
  const loop = new Loop(() => (pet.asleep || pet.pose === 'lie' ? 8 : 20), (dt) => {
    if (!running) return;
    const w = floating.win ?? window, key = `${stage.clientWidth}x${stage.clientHeight}@${w.devicePixelRatio}`;
    if (key !== size) { size = key; scene.fit(stage.clientWidth, stage.clientHeight, w.devicePixelRatio || 1); }
    pet.sync(Date.now(), hourNow());
    for (let left = dt * speed; left > 0; left -= 0.1) pet.update(Math.min(left, 0.1));
    scene.update(dt);
    app.render();
    for (const e of pet.events.splice(0)) { say(TXT.events[e]); if (['left', 'grew', 'egg'].includes(e)) ui.rev++; persist(); }
    touch = Math.max(0, touch - dt);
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

  // ---------- mouse, toque e teclado ----------
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') { touch = 8; sync(); }
    if (e.target !== app.canvas || e.button !== 0) return;
    const what = scene.at(e.offsetX, e.offsetY);
    if (what === 'egg') act.egg();
    else if (what === 'pet') act.ask('pet');
    else if (pet.act === 'ball') { pet.ask('play', scene.toWorld(e.offsetX, e.offsetY).x); persist(); }
  });
  stage.addEventListener('pointermove', (e) => { app.canvas.style.cursor = e.target === app.canvas && scene.at(e.offsetX, e.offsetY) ? 'pointer' : ''; });
  stage.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { hover = true; queueMicrotask(sync); } });
  stage.addEventListener('pointerleave', () => { hover = false; queueMicrotask(sync); });
  // O foco também muda quando o Svelte remove um painel, e aí o estado só pode mudar depois.
  stage.addEventListener('focusin', (e) => { focused = (e.target as HTMLElement).matches(':focus-visible'); queueMicrotask(sync); });
  stage.addEventListener('focusout', () => { focused = false; queueMicrotask(sync); });
  function keys(e: KeyboardEvent): void {
    if (e.key === 'Escape' && (ui.screen || ui.menu)) { ui.screen = null; ui.menu = false; return; }
    const el = e.target as HTMLElement | null;
    if (!prefs.keys || ui.screen || ui.menu || e.repeat || e.ctrlKey || e.altKey || e.metaKey || el?.closest?.('input, select')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= REQS.length) act.ask(REQS[n - 1]);
    else if (n === 6) act.quiet();
    else if (e.key.toLowerCase() === 'm') ui.menu = true;
    else return;
    e.preventDefault();
  }
  addEventListener('keydown', keys);

  const release = async () => { if (!(await floating.open())) hint.textContent = TXT.noPip; };
  button.addEventListener('click', (e) => { e.stopPropagation(); void release(); });
  // Clicar na página também solta, menos em botões e painéis.
  document.addEventListener('click', (e) => { if (running && !(e.target as HTMLElement).closest('button, input, select, label, .sheet, .outside, .menu')) void release(); });
  addEventListener('pagehide', () => { persist(); if (running) save.release(); });

  button.hidden = !floating.supported;
  hint.textContent = floating.supported ? TXT.hint : TXT.noPip;
  loop.attach(window);
  if (debug) Object.assign(window, { __pet: pet, __scene: scene, __floating: floating, __ui: ui, __speed: (v: number) => { speed = v; } });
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
  button.textContent = TXT.takeOver;
  button.onclick = () => { save.claim(Date.now(), true); location.reload(); };
}

button.textContent = TXT.float;
start().catch((e) => { console.error(e); hint.textContent = TXT.crash; });
