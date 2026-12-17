import { BAL, DAY } from '../data/balance';
import { BUILD, ELEMENTS, TEMPERS, type Breath, type Weather } from '../data/traits';
import { ageDays, eggReadyAt, inherit, stageAt, type Egg, type Life, type Postcard, type Relative } from './life';
import { MOOD_POSE, moodOf, type Mood } from './mood';
import { Patience, REQS, type Req, type Verdict } from './requests';
import { itemById, type Worn } from './shop';

export type Need = 'food' | 'water' | 'energy' | 'fun';
export type Needs = Record<Need, number>;
export type Pose =
  | 'idle' | 'walk' | 'run' | 'sit' | 'look' | 'lie' | 'sleep' | 'eat' | 'drink' | 'glide' | 'smoke' | 'hop'
  | 'breathe' | 'inhale' | 'spit' | 'stretch' | 'lick' | 'refuse' | 'angry' | 'sulk' | 'belly' | 'pant' | 'yawn' | 'beg' | 'bored' | 'bow' | 'proud';
const ACTS = [
  'rest', 'walk', 'sit', 'look', 'glide', 'smoke', 'express', 'sleep', 'drink', 'hunt', 'coins', 'ball', 'meat', 'pet', 'quiet',
  'land', 'stretch', 'lick', 'refuse', 'scorch', 'breathe', 'campfire', 'cozy', 'greet', 'pause', 'grow', 'lay', 'brood', 'farewell',
] as const;
export type Act = (typeof ACTS)[number];
export type FxKind = 'heart' | 'smoke' | 'spark' | 'crumb' | 'drop' | 'zzz' | Breath;
/** `vx`/`vy` em pixels por segundo; sem eles, cada efeito usa o próprio jeito de voar. */
export interface Fx { kind: FxKind; x: number; y: number; vx?: number; vy?: number; }
export interface Body { x: number; y: number; vx: number; vy: number; }
/** Fatos que a interface narra para leitores de tela. */
export type Event = 'scorch' | 'healed' | 'grew' | 'egg' | 'ready' | 'hatched' | 'left' | 'fire' | 'weather' | 'pause' | 'coin';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const KEYS: Need[] = ['food', 'water', 'energy', 'fun'];
const NEED_OF: Record<Exclude<Req, 'pet'>, Need> = { feed: 'food', water: 'water', play: 'fun', sleep: 'energy' };
const ACT_OF: Record<Req, Act> = { feed: 'meat', water: 'drink', play: 'ball', sleep: 'sleep', pet: 'pet' };
/** Ações que ele larga com calma para atender um pedido. As outras, termina antes. */
const CASUAL = new Set<Act>(['rest', 'walk', 'sit', 'look', 'glide', 'smoke', 'express', 'lick', 'pet', 'greet', 'cozy', 'brood', 'sleep', 'quiet']);
export const BED_X = 28;
export const EGG_X = 72;

/**
 * O dragão e o que existe em volta dele. Não conhece tela nem navegador.
 * `y` é a altura acima do chão (0 = no chão). `now` é o relógio dele, em milissegundos, que nunca anda para trás.
 */
export class Pet {
  needs: Needs = { ...BAL.start };
  love: number = BAL.startLove;
  coins = 0;
  bowl: number = BAL.bowlMax;
  quiet = false;

  now: number;
  hour = 12;
  life: Life;
  egg: Egg | null = null;
  album: Relative[] = [];
  cards: Postcard[] = [];
  items: string[] = [];
  house: string[] = [];
  worn: Worn = {};

  x = 90;
  y = 0;
  facing: 1 | -1 = 1;
  pose: Pose = 'idle';
  act: Act = 'rest';
  /** Tempo na etapa atual da ação. */
  t = 0;
  step = 0;
  sinceCare = 0;
  patience = new Patience();
  queue: Req | null = null;
  serving: Req | null = null;
  /** Reação que aparece por cima do que ele estiver fazendo. */
  react: { kind: 'glare' | 'angry'; t: number } | null = null;
  sulkT = 0;
  prideT = 0;

  mouse: (Body & { fled: boolean }) | null = null;
  ball: Body | null = null;
  meat: (Body & { cooked: boolean }) | null = null;
  drops: Body[] = [];
  /** Segundos de fogueira acesa, e se sobraram cinzas. */
  fire = 0;
  ashes = false;
  weather: { kind: Weather; t: number } | null = null;
  fx: Fx[] = [];
  events: Event[] = [];

  /** Minutos entre pausas; 0 desliga. */
  pauseEvery = 50;
  /** Espaço livre acima do chão, para não sair da tela ao planar. */
  headroom = 80;

  /** Diferença entre o relógio dele e o do computador. */
  private skew = 0;
  /** Acontecimentos que passam na frente dos pedidos. */
  private must: Act[] = [];
  private wait = 4;
  private target = 0;
  private byUser = false;
  private noGain = false;
  private count = 0;
  private v = 0;
  private moved = false;
  private coinWait = 0;
  private breathWait = 300;
  private fireWait = 0;
  private bowlT = 0;
  private fxT = 0;
  private sincePause = 0;
  private lastIdle: Act = 'rest';
  private wokeAgo = 99;
  private cardAt = 0;
  private wasReady = false;

  constructor(public width = 210, private rnd: () => number = Math.random, now = Date.now()) {
    this.now = now;
    this.life = { name: '', element: 'normal', temper: 'calm', size: 1, gen: 1, bornAt: now, stage: 'baby' };
  }

  /** Onde ele deita: os maiores ficam mais para a direita, para caberem na tela. */
  get bedX(): number { return BED_X + Math.round((this.reach - BUILD.baby.reach) * 1.7); }
  get bowlX(): number { return this.width - 18; }
  get fireX(): number { return Math.round(Math.max(EGG_X + 34, this.width * 0.62)); }
  get reach(): number { return Math.round(BUILD[this.life.stage].reach * this.life.size); }
  get mood(): Mood {
    return moodOf({ needs: this.needs, love: this.love, stress: this.patience.stress, sulk: this.sulkT, pride: this.prideT, sinceCare: this.sinceCare });
  }
  get asleep(): boolean { return this.act === 'sleep' && this.step === 1; }
  get breath(): Breath { return ELEMENTS[this.life.element].breath; }
  get spitsFire(): boolean { return this.breath === 'flame'; }
  get eggReady(): boolean { return !!this.egg && this.now >= eggReadyAt(this.egg); }
  get night(): boolean { return this.hour >= 19 || this.hour < 5; }
  /** 0 a 1: quanto ele já se afastou rumo ao horizonte. */
  get farness(): number { return this.act === 'farewell' && this.step === 2 ? clamp(this.t / 7, 0, 1) : 0; }
  private get temper() { return TEMPERS[this.life.temper]; }
  private get slow(): boolean { return ['needy', 'sleepy', 'sulky', 'bored'].includes(this.mood); }
  private get top(): number { return BUILD[this.life.stage].tall * 0.75; }

  // ---------- o que você faz ----------

  ask(req: Req, at?: number): Verdict {
    const p = this.patience;
    if (p.broken[req] > 0) return 'broken';
    if (this.act === 'farewell' || p.bounced(req)) return 'ignored';
    this.sinceCare = 0;
    if (req === 'pet') return this.stroke();
    if (req === 'sleep' && this.asleep) { this.wokeAgo = 0; this.leave(); return 'woke'; }
    // Jogar a bolinha de novo durante a brincadeira faz parte dela.
    if (req === 'play' && at !== undefined && this.act === 'ball') { this.throwBall(at); return 'ok'; }
    if (this.serving === req || this.queue === req) { this.bother(BAL.stress.repeat); return 'repeat'; }
    if (req === 'sleep' && this.wokeAgo < 12) this.bother(BAL.stress.flipSleep);

    const need = NEED_OF[req], full = this.needs[need] >= BAL.full;
    if (full && (p.extra[need] ?? 0) >= 1) {
      this.bother(BAL.stress.refuse);
      if (CASUAL.has(this.act) && !this.asleep && !this.quiet && this.y === 0) this.begin('refuse');
      return 'refused';
    }
    if (full) p.extra[need] = 1;
    this.queue = req;
    const lying = this.quiet;
    this.quiet = false;
    if (!CASUAL.has(this.act)) return 'queued';
    if (lying) this.begin('stretch'); else this.leave();
    // Com moeda no chão, por exemplo, ele cata primeiro.
    return this.queue ? 'queued' : 'ok';
  }
  toggleQuiet(): void {
    this.sinceCare = 0;
    const lying = this.act === 'quiet' && this.step === 1;
    this.quiet = !this.quiet;
    if (this.quiet) this.queue = null;
    if (lying) this.begin('stretch');
    else if (CASUAL.has(this.act)) this.leave();
  }
  /** Clique no ovo: aquece ou, se estiver na hora, abre. */
  touchEgg(): 'warmed' | 'hatching' | 'waiting' | null {
    const e = this.egg;
    if (!e || this.act === 'farewell' || this.must.includes('farewell')) return null;
    this.sinceCare = 0;
    if (this.eggReady) {
      this.must.unshift('farewell');
      this.quiet = false;
      if (CASUAL.has(this.act)) this.leave();
      return 'hatching';
    }
    if (this.now - e.warmedAt < BAL.warmAgainMin * 60_000) return 'waiting';
    e.warmedAt = this.now;
    e.bonusMin = Math.min(BAL.warmMaxMin, e.bonusMin + BAL.warmMin);
    for (let i = 0; i < 3; i++) this.emit('heart', e.x + (i - 1) * 7, 20 + (i % 2) * 4);
    return 'warmed';
  }
  owns(id: string): boolean { return this.items.includes(id) || this.house.includes(id); }
  buy(id: string): boolean {
    const it = itemById(id);
    if (!it || this.owns(id) || this.coins < it.price) return false;
    this.coins -= it.price;
    (it.season ? this.house : this.items).push(id);
    this.worn[it.slot] = id;
    this.prideT = 60;
    return true;
  }
  /** Veste ou tira. */
  wear(id: string): void {
    const it = itemById(id);
    if (!it || !this.owns(id)) return;
    if (this.worn[it.slot] === id) delete this.worn[it.slot]; else this.worn[it.slot] = id;
  }

  // ---------- passagem do tempo ----------

  /** Acerta o relógio dele pelo do computador. Uma diferença grande é ausência. */
  sync(real: number, hour: number): void {
    this.hour = hour;
    const n = real + this.skew, gap = n - this.now;
    if (gap < -5000) this.skew -= gap;
    else if (gap > 60_000) this.away(gap / 1000);
    else if (gap > 0) this.now = n;
  }

  update(dt: number): void {
    this.now += dt * 1000;
    this.t += dt;
    this.sinceCare += dt;
    this.wokeAgo += dt;
    this.sincePause += dt;
    const down = (v: number) => Math.max(0, v - dt);
    this.coinWait = down(this.coinWait);
    this.breathWait = down(this.breathWait);
    this.fireWait = down(this.fireWait);
    this.sulkT = down(this.sulkT);
    this.prideT = down(this.prideT);
    if (this.fire > 0 && (this.fire = down(this.fire)) === 0) this.ashes = true;
    if (this.ashes && this.hour >= 11 && !this.night) this.ashes = false;
    if (this.weather && (this.weather.t -= dt) <= 0) this.weather = null;
    if (this.react && (this.react.t -= dt) <= 0) this.react = null;
    const hurt = this.patience.isBroken;
    this.patience.update(dt);
    if (hurt && !this.patience.isBroken) this.events.push('healed');
    if (!this.quiet) this.decay(dt);
    if (this.bowl < BAL.bowlMax && (this.bowlT += dt) > BAL.bowlRefill) { this.bowl++; this.bowlT = 0; }
    this.x = clamp(this.x, 16, this.width - 16);
    this.advance(true);
    this.moveThings(dt);
    this.moved = false;
    this.run(dt);
    if (!this.moved) this.v = 0;
  }

  /** Idade, ovo e cartões-postais. `present` diz se você está vendo. */
  private advance(present: boolean): void {
    const days = ageDays(this.life, this.now), stage = stageAt(days);
    if (stage !== this.life.stage) {
      if (!present) this.life.stage = stage;
      else if (!this.must.includes('grow') && this.act !== 'grow') this.must.push('grow');
    }
    if (days >= BAL.eggAt && !this.egg && this.life.stage === 'adult') {
      if (!present) this.layEgg(this.life.bornAt + BAL.eggAt * DAY);
      else if (!this.must.includes('lay') && this.act !== 'lay') this.must.push('lay');
    }
    if (this.eggReady && !this.wasReady) { this.wasReady = true; this.events.push('ready'); }
    if (this.album.length && this.cardAt && this.now > this.cardAt) {
      const every = BAL.postcardDays * DAY, n = Math.min(3, 1 + Math.floor((this.now - this.cardAt) / every));
      for (let i = 0; i < n; i++) this.cards.unshift({ gen: this.album[Math.floor(this.rnd() * this.album.length)].gen, place: Math.floor(this.rnd() * 1000), at: this.now });
      this.cards.length = Math.min(this.cards.length, 12);
      this.cardAt = this.now + every;
    }
  }
  private layEgg(at: number): void {
    this.egg = { ...inherit(this.life, this.rnd), x: EGG_X, laidAt: Math.min(at, this.now), bonusMin: 0, warmedAt: 0 };
    this.wasReady = false;
    this.events.push('egg');
  }

  /** O que mudou enquanto a janela estava fechada ou o computador, suspenso. */
  away(s: number): void {
    this.now += s * 1000;
    const h = s / 3600, floor = BAL.awayFloor;
    for (const k of KEYS) {
      const n = this.needs[k], d = BAL.decay[k] * h;
      this.needs[k] = n > floor ? Math.max(floor, n - d) : Math.min(floor, n + d);
    }
    this.love = Math.min(this.love, Math.max(BAL.awayLoveFloor, this.love - h * 3));
    this.patience.update(s);
    this.sulkT = 0;
    this.prideT = 0;
    this.weather = null;
    this.react = null;
    if (this.fire > 0 && (this.fire = Math.max(0, this.fire - s)) === 0) this.ashes = true;
    if (s >= BAL.awayMin && this.act !== 'farewell') {
      if (h >= 5) this.needs.energy = 95;
      // Uma noite fora deixa cinzas da fogueira que ele acendeu.
      if (h >= 6) { this.fire = 0; this.ashes = this.spitsFire && this.hour >= 5 && this.hour < 11; }
      this.bowl = 1 + Math.floor(this.rnd() * BAL.bowlMax);
      this.coins += Math.min(6, Math.floor(h / 6)) + this.drops.length;
      this.drops = [];
      this.meat = null;
      this.mouse = null;
      if (this.ball) this.ball = { x: 20 + this.rnd() * (this.width - 40), y: 0, vx: 0, vy: 0 };
      this.queue = null;
      this.must = [];
      this.y = 0;
      this.sinceCare = 0;
      this.sincePause = 0;
      this.x = 30 + this.rnd() * (this.width - 60);
      if (this.quiet) this.begin('quiet');
      else if (this.hour >= 22 || this.hour < 6) {
        this.x = this.bedX;
        this.needs.energy = Math.min(this.needs.energy, 70);
        this.begin('sleep');
        this.step = 1;
      } else { this.begin('greet'); this.count = h > 60 ? 5 : h > 8 ? 4 : 2; }
    }
    this.advance(false);
  }

  /** A próxima coisa que ele faria por conta própria. */
  decide(): Act {
    const n = this.needs, low = BAL.low;
    if (this.quiet) return 'quiet';
    if (n.energy < low.energy) return 'sleep';
    if (n.water < low.water && this.bowl > 0) return 'drink';
    if (n.food < low.food) return 'hunt';
    if (n.fun < low.fun) return this.sinceCare >= BAL.ignoredAfter && this.coinWait <= 0 ? 'coins' : 'ball';
    if (this.sulkT > 0) return 'express';
    if (this.pauseEvery > 0 && this.sincePause > this.pauseEvery * 60) return 'pause';
    if (this.night && this.spitsFire && this.fire <= 0 && this.fireWait <= 0) return 'campfire';
    const w: Partial<Record<Act, number>> = { walk: 3, sit: 1.6, look: 1.4, smoke: 0.8, glide: 1, express: 3.2 };
    if (this.fire > 0) w.cozy = 5;
    if (this.egg) w.brood = 5;
    if (this.breathWait <= 0 && n.energy > 55 && ['happy', 'playful', 'proud'].includes(this.mood)) w.breathe = 3;
    for (const [k, m] of Object.entries(this.temper.likes)) if (w[k as Act]) w[k as Act]! *= m;
    // Não repete a última, para o dia variar.
    if (w[this.lastIdle]) w[this.lastIdle] = 0;
    const list = Object.entries(w) as [Act, number][];
    let r = this.rnd() * list.reduce((a, [, v]) => a + v, 0);
    return list.find(([, v]) => (r -= v) < 0)?.[0] ?? 'walk';
  }

  // ---------- troca de ações ----------

  /** Larga a ação atual com calma: pousa, se levanta, e só então vai para a próxima. */
  private leave(): void {
    if (this.y > 0) this.begin('land');
    else if (this.asleep) this.begin('stretch');
    else this.finish();
  }
  /** Fim de uma ação. Decide o que vem agora; `then` é a continuação natural dela. */
  private finish(then: Act = 'rest'): void {
    if (this.mouse) this.mouse.fled = true;
    if (this.patience.fury) return this.begin('scorch');
    const must = this.must.shift();
    if (must) return this.begin(must);
    if (this.quiet) return this.begin('quiet');
    if (this.drops.length) return this.begin('coins');
    if (this.queue) { const r = this.queue; this.queue = null; return this.serve(r); }
    this.begin(then);
  }
  private serve(r: Req): void {
    const gain = r === 'pet' || this.needs[NEED_OF[r]] < BAL.full;
    this.begin(ACT_OF[r]);
    this.serving = r;
    this.byUser = true;
    this.noGain = !gain;
    if (r === 'feed') {
      const side = this.x > this.width / 2 ? -1 : 1;
      this.meat = { x: clamp(this.x + side * (this.reach + 20), 12, this.width - 12), y: 70, vx: 0, vy: 0, cooked: false };
    }
    if (r === 'water') this.bowl = BAL.bowlMax;
    if (r === 'play') this.throwBall();
  }
  begin(act: Act): void {
    this.act = act;
    this.t = 0;
    this.step = 0;
    this.count = 0;
    this.byUser = false;
    this.noGain = false;
    this.serving = null;
    const [a, b] = BAL.rest;
    if (act === 'rest') this.wait = a + this.rnd() * (b - a);
    if (act === 'walk' || act === 'glide') this.target = this.somewhere();
    if (act === 'hunt') {
      const left = this.x > this.width / 2;
      this.mouse = { x: left ? -8 : this.width + 8, y: 0, vx: (left ? 1 : -1) * BAL.speed.mouse, vy: 0, fled: false };
    }
    if (act === 'ball' && !this.ball) this.throwBall();
    if (act === 'coins' && !this.drops.length) {
      this.coinWait = BAL.coinCooldown;
      const n = 3 + Math.floor(this.rnd() * 3);
      for (let i = 0; i < n; i++) this.drops.push({ x: 20 + ((i + this.rnd() * 0.8) / n) * (this.width - 44), y: 50 + i * 16, vx: 0, vy: 0 });
    }
  }
  /** Um lugar a pelo menos 30 px, para não ficar dando passinhos. */
  private somewhere(): number {
    const to = 24 + this.rnd() * (this.width - 48);
    if (Math.abs(to - this.x) >= 30) return to;
    const dir = this.x < this.width / 2 ? 1 : -1;
    return clamp(this.x + dir * (30 + this.rnd() * 40), 20, this.width - 20);
  }

  // ---------- ações ----------

  private run(dt: number): void {
    const t = this.t;
    switch (this.act) {
      case 'rest':
        this.pose = 'idle';
        if (this.patience.fury || this.must.length) return this.finish();
        if (t > this.wait) { const next = this.decide(); this.lastIdle = next; this.begin(next); }
        return;
      case 'walk':
        this.pose = 'walk';
        if (this.go(this.target, this.slow ? BAL.speed.slowWalk : BAL.speed.walk, dt)) this.finish();
        return;
      case 'sit': return this.hold('sit', 12);
      case 'look':
        this.pose = 'look';
        if (this.step === 0 && t > 2.5) { this.facing = -this.facing as 1 | -1; this.step = 1; }
        if (t > 5) this.finish();
        return;
      case 'express': {
        // A postura escolhida não muda no meio, mesmo que o humor mude.
        if (this.step === 0) { this.step = 1; this.pose = MOOD_POSE[this.mood]; }
        const long = this.pose === 'sulk' || this.pose === 'bored' ? 14 : this.pose === 'hop' ? 1.6 : 6;
        if (this.pose === 'angry') this.every(0.9, dt, () => this.puff());
        if (t > long) this.finish(this.pose === 'bow' ? 'glide' : 'rest');
        return;
      }
      case 'smoke':
        this.pose = t < 0.6 ? 'inhale' : t < 2.4 ? 'smoke' : 'idle';
        if (t > 0.6 && t < 2.2) this.every(0.18, dt, () => this.puff());
        if (t > 3) this.finish();
        return;
      case 'glide': {
        this.pose = 'glide';
        const top = clamp(this.headroom - BUILD[this.life.stage].tall - 4, 3, 14);
        if (this.step === 0 && this.go(this.target, 24, dt)) this.step = 1;
        this.y = this.step ? Math.max(0, this.y - 14 * dt) : Math.min(top, this.y + 12 * dt);
        if (this.step && this.y <= 0) this.finish();
        return;
      }
      case 'land':
        this.pose = 'glide';
        this.y = Math.max(0, this.y - 26 * dt);
        if (this.y <= 0) this.finish();
        return;
      case 'stretch': return this.hold('stretch', 1.8);
      case 'lick': return this.hold('lick', 1.8, 'sit');
      case 'refuse': return this.hold('refuse', 1.9);
      case 'pet': return this.hold('hop', 1.6);
      case 'sleep': return this.sleep(dt);
      case 'drink': return this.drink(dt);
      case 'hunt': return this.hunt(dt);
      case 'coins': return this.collect(dt);
      case 'ball': return this.playBall(dt);
      case 'meat': return this.eat(dt);
      case 'quiet':
        if (!this.quiet) return this.leave();
        if (this.step === 0) { this.pose = 'walk'; if (this.go(this.bedX, BAL.speed.walk, dt)) { this.step = 1; this.facing = 1; } }
        else this.pose = 'lie';
        return;
      case 'scorch': return this.scorch(dt);
      case 'breathe':
        this.pose = t < 0.9 ? 'inhale' : t < 2.6 ? 'breathe' : 'proud';
        if (t > 0.9 && t < 2.5) this.blow(dt, 0);
        if (t > 2.6 && this.step === 0) {
          this.step = 1;
          this.prideT = 20;
          this.breathWait = BAL.breathAgain;
          this.add('energy', -3);
          const w = ELEMENTS[this.life.element].weather;
          if (w) { this.weather = { kind: w, t: BAL.weatherFor }; this.events.push('weather'); }
        }
        if (t > 4) this.finish();
        return;
      case 'campfire': return this.campfire(dt);
      case 'cozy':
        if (this.fire <= 0) return this.finish();
        if (this.step === 0) return this.settle(this.fireX - this.reach - 16, 1, dt);
        return this.hold('lie', 30);
      case 'brood':
        if (!this.egg) return this.finish();
        if (this.step === 0) return this.settle(this.egg.x + this.reach + 4, -1, dt);
        return this.hold('lie', 25);
      case 'greet':
        if (this.step === 0) { this.pose = 'run'; if (this.go(this.width / 2, BAL.speed.run * 0.8, dt)) { this.step = 1; this.t = 0; } return; }
        this.every(0.7, dt, () => this.emit('heart', this.x + (this.rnd() - 0.5) * 24, this.top));
        return this.hold('hop', this.count, 'sit');
      case 'pause':
        // Olha para você, se espreguiça e vai beber água: um convite sem palavras.
        this.pose = t < 2 ? 'beg' : 'stretch';
        if (t > 4.5) { this.sincePause = 0; this.events.push('pause'); this.finish('drink'); }
        return;
      case 'grow':
        this.pose = t < 1.5 ? 'inhale' : 'proud';
        if (t < 2.5) this.every(0.12, dt, () => this.emit('spark', this.x + (this.rnd() - 0.5) * 40, this.rnd() * this.top));
        if (t > 1.5 && this.step === 0) {
          this.step = 1;
          this.life.stage = stageAt(ageDays(this.life, this.now));
          this.prideT = 120;
          this.events.push('grew');
        }
        if (t > 4) this.finish();
        return;
      case 'lay':
        if (this.step === 0) return this.settle(EGG_X, this.facing, dt);
        this.pose = 'sit';
        if (t > 3) { if (!this.egg) this.layEgg(this.now); this.finish('brood'); }
        return;
      case 'farewell': return this.farewell(dt);
    }
  }
  private hold(pose: Pose, s: number, then: Act = 'rest'): void { this.pose = pose; if (this.t > s) this.finish(then); }
  /** Vai andando até um lugar e, ao chegar, passa para a etapa 1. */
  private settle(to: number, facing: 1 | -1, dt: number, speed: number = BAL.speed.walk): void {
    this.pose = 'walk';
    if (this.go(to, speed, dt)) { this.step = 1; this.t = 0; this.facing = facing; }
  }

  private sleep(dt: number): void {
    if (this.step === 0) {
      if (this.needs.energy < 60 && this.t < 1.6) this.pose = 'yawn';
      else this.settle(this.bedX, 1, dt);
      return;
    }
    this.pose = 'sleep';
    if (!this.noGain) this.add('energy', (BAL.sleepPerHour * dt) / 3600);
    this.every(3.2, dt, () => this.emit('zzz', this.x + 18, 18));
    const rested = this.noGain ? this.t > 20 : this.needs.energy >= (this.byUser ? 99 : BAL.wakeAt);
    if (rested || this.must.length || this.patience.fury) this.leave();
  }
  private drink(dt: number): void {
    if (this.step === 0) return this.settle(this.bowlX - this.reach - 2, 1, dt, BAL.speed.walk * 1.5);
    this.pose = 'drink';
    this.every(0.7, dt, () => this.emit('drop', this.bowlX - 2, 7));
    if (this.t > 4.5) {
      this.bowl = Math.max(0, this.bowl - 1);
      this.bowlT = 0;
      this.reward('water', BAL.careLove.water, 'sit');
    }
  }
  private hunt(dt: number): void {
    const m = this.mouse;
    if (this.step === 1) return this.chew(0, dt);
    if (!m || m.fled) return this.finish();
    const d = m.x - this.x;
    if (this.t < 1.2) { this.pose = 'look'; this.facing = d > 0 ? 1 : -1; return; }
    this.pose = 'run';
    this.go(m.x, this.t > 7 ? BAL.speed.pounce : BAL.speed.run, dt, 1.5, false);
    if (Math.abs(m.x - this.x) > 13) return;
    // Nos primeiros botes o ratinho escapa, dando meia-volta por baixo do dragão.
    if (this.count < 2 && this.t < 7) { this.count++; m.vx = -Math.sign(m.vx || 1) * BAL.speed.mouse * 2.4; return; }
    this.mouse = null;
    this.step = 1;
    this.t = 0;
    this.burst('spark', 4);
  }
  private eat(dt: number): void {
    const m = this.meat;
    if (this.step === 2) return this.chew(BAL.careLove.feed, dt);
    if (!m) return this.finish();
    const side = m.x >= this.x ? 1 : -1;
    // Quem cospe fogo para um pouco antes, para assar.
    const far = this.reach + (this.spitsFire && !m.cooked ? 9 : 0);
    if (this.step === 0) {
      this.pose = 'run';
      if (!this.go(clamp(m.x - side * far, 16, this.width - 16), BAL.speed.run * 0.8, dt)) return;
      this.facing = side;
      this.pose = 'look';
      if (m.y <= 0 && m.vy === 0) { this.step = this.spitsFire && !m.cooked ? 1 : 2; this.t = 0; }
      return;
    }
    this.pose = this.t < 0.5 ? 'inhale' : 'spit';
    if (this.t > 0.5) this.blow(dt, 1);
    if (this.t > 1.8) {
      m.cooked = true;
      this.step = 0;
      this.t = 0;
      for (let i = 0; i < 3; i++) this.emit('smoke', m.x, 12 + i * 3, 0, 8);
    }
  }
  /** Mastiga por uns segundos e recebe o ganho. */
  private chew(love: number, dt: number): void {
    this.pose = 'eat';
    this.every(0.35, dt, () => this.emit('crumb', this.x + this.facing * this.reach, 5));
    if (this.t > 2.8) { this.meat = null; this.reward('food', love, 'lick'); }
  }
  private collect(dt: number): void {
    if (!this.drops.length) {
      if (this.step === 0) { this.step = 1; this.t = 0; this.prideT = 25; this.events.push('coin'); }
      return this.hold('hop', 1.3);
    }
    const c = this.drops.filter((d) => d.y <= 1).sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0];
    if (!c) { this.pose = 'look'; return; }
    this.pose = 'run';
    if (!this.go(c.x, BAL.speed.run * 0.7, dt)) return;
    this.drops.splice(this.drops.indexOf(c), 1);
    this.coins++;
    this.add('fun', BAL.coinFun);
    this.emit('spark', c.x, 8);
    this.emit('spark', c.x + 4, 12);
  }
  private playBall(dt: number): void {
    const b = this.ball;
    if (!b || this.step === 1) return this.hold('hop', 1.4, 'sit');
    this.pose = 'run';
    const near = this.go(b.x, this.byUser ? BAL.speed.run : BAL.speed.run * 0.75, dt, 12);
    if (near) this.pose = 'look';
    if (!near || b.y > 14 || this.t < 0.6) return;
    this.t = 0;
    const dir = b.x < 45 ? 1 : b.x > this.width - 45 ? -1 : this.facing;
    if (++this.count >= 5) {
      // Último toque: a bolinha rola e fica por ali.
      this.step = 1;
      b.vx = dir * 30;
      this.add('energy', -2);
      if (!this.noGain) this.add('fun', this.byUser ? BAL.care.fun : BAL.alone.fun);
      if (this.byUser) { if (!this.noGain) this.addLove(BAL.careLove.play); this.burst('heart', 3); }
      return;
    }
    b.vx = dir * (34 + this.rnd() * 36);
    b.vy = 60 + this.rnd() * 45;
  }
  private scorch(dt: number): void {
    const t = this.t;
    this.pose = t < 0.5 ? 'angry' : t < 1.2 ? 'inhale' : t < 3 ? 'spit' : 'angry';
    if (t > 1.2 && t < 2.9) this.blow(dt, 2);
    if (t > 1.8 && this.step === 0) {
      this.step = 1;
      this.queue = null;
      this.patience.scorch(this.rnd);
      this.events.push('scorch');
    }
    if (t > 3.8) { this.sulkT = BAL.sulk; this.finish('express'); }
  }
  private campfire(dt: number): void {
    if (this.step === 0) {
      this.settle(this.fireX - this.reach - 14, 1, dt);
      if ((this.step as number) === 1) { this.ashes = false; this.fireWait = BAL.campfireAgain; }
      return;
    }
    this.pose = this.t < 0.8 ? 'inhale' : 'spit';
    if (this.t > 0.8) this.blow(dt, 1);
    if (this.t > 1.8) { this.fire = BAL.campfireFor; this.events.push('fire'); this.finish('cozy'); }
  }
  /** Etapas: 0 abre o ovo, 1 se despede, 2 voa para o horizonte. */
  private farewell(dt: number): void {
    const e = this.egg;
    if (!e) return this.finish();
    if (this.step === 0) {
      const there = this.go(e.x + this.reach + 14, BAL.speed.walk, dt);
      this.pose = there ? 'look' : 'walk';
      if (there) this.facing = -1; else this.t = 0;
      if (this.t > 2) {
        this.step = 1;
        this.t = 0;
        this.events.push('hatched');
        for (let i = 0; i < 8; i++) this.emit('spark', e.x + (i - 4) * 3, 10 + (i % 3) * 5);
      }
    } else if (this.step === 1) {
      this.pose = this.t < 3 ? 'hop' : 'beg';
      this.every(0.5, dt, () => this.emit('heart', e.x + 10 + this.rnd() * 16, 30));
      if (this.t > 5.5) { this.step = 2; this.t = 0; }
    } else {
      this.pose = 'glide';
      this.facing = 1;
      if (this.t > 7) this.nextGeneration(e);
    }
  }
  private nextGeneration(e: Egg): void {
    const l = this.life;
    this.album.unshift({ name: l.name, element: l.element, temper: l.temper, gen: l.gen, bornAt: l.bornAt, leftAt: this.now });
    this.life = { name: '', element: e.element, temper: e.temper, size: e.size, gen: l.gen + 1, bornAt: this.now, stage: 'baby' };
    if (!this.cardAt) this.cardAt = this.now + BAL.postcardDays * DAY;
    this.x = e.x;
    this.y = 0;
    this.facing = 1;
    this.egg = null;
    this.wasReady = false;
    this.needs = { ...BAL.start };
    this.love = BAL.startLove;
    this.patience = new Patience();
    this.items = [];
    this.coins = BAL.giftCoins;
    this.queue = null;
    this.must = [];
    this.sulkT = 0;
    this.worn = Object.fromEntries(Object.entries(this.worn).filter(([, id]) => this.house.includes(id)));
    this.events.push('left');
    this.begin('look');
  }

  // ---------- apoio ----------

  private add(k: Need, v: number): void {
    this.needs[k] = clamp(this.needs[k] + v, 0, 100);
    if (this.needs[k] < BAL.fullReset) this.patience.extra[k] = 0;
  }
  private addLove(v: number): void { this.love = clamp(this.love + v, 0, 100); }
  private decay(dt: number): void {
    const h = dt / 3600, m = this.temper, d = BAL.decay;
    const rate: Needs = { food: d.food * m.food, water: d.water, energy: d.energy * m.energy, fun: d.fun * m.fun };
    for (const k of KEYS) if (!(this.asleep && k === 'energy')) this.add(k, -rate[k] * h * (this.asleep ? 0.4 : 1));
    this.addLove(-BAL.loveDecay * h);
  }
  private stroke(): Verdict {
    const p = this.patience;
    p.pets++;
    if (p.pets > BAL.pets + 0.5) { this.bother(BAL.stress.overPet); return 'tooMuch'; }
    const lying = this.asleep || this.quiet, top = lying ? 20 : this.top;
    for (let i = 0; i < 3; i++) this.emit('heart', this.x + this.facing * 8 + (i - 1) * 9, top + (i % 2) * 5);
    this.sulkT = Math.max(0, this.sulkT - 15);
    if (lying) { this.addLove(BAL.careLove.petAsleep); return 'ok'; }
    this.addLove(BAL.careLove.pet / p.pets);
    this.add('fun', 6 / p.pets);
    p.stress = Math.max(0, p.stress - 6);
    // Um carinho não interrompe uma refeição nem corta um voo no ar.
    if (['rest', 'walk', 'sit', 'look', 'express', 'lick'].includes(this.act)) this.begin('pet');
    return 'ok';
  }
  /** Ele se irrita um pouco e mostra, sem largar o que está fazendo. */
  private bother(v: number): void {
    const p = this.patience;
    p.annoy(v, this.temper.patience);
    this.react = { kind: p.stress >= BAL.stress.angry ? 'angry' : 'glare', t: 1.6 };
    if (p.stress >= BAL.stress.huff) this.puff();
    if (p.fury && CASUAL.has(this.act)) this.leave();
  }
  private reward(k: 'food' | 'water', love: number, then: Act): void {
    if (!this.noGain) this.add(k, this.byUser ? BAL.care[k] : BAL.alone[k]);
    if (this.byUser && !this.noGain) { this.addLove(love); this.burst('heart', 2); }
    this.finish(then);
  }
  private throwBall(at?: number): void {
    const b = this.ball ?? { x: this.x + this.facing * 8, y: 60, vx: 0, vy: 0 };
    const to = clamp(at ?? (b.x > this.width / 2 ? 30 : this.width - 40), 14, this.width - 14);
    this.ball = { ...b, vx: clamp((to - b.x) * 0.8, -110, 110), vy: 70 };
  }
  private moveThings(dt: number): void {
    const m = this.mouse, run = BAL.speed.mouse;
    if (m) {
      if (m.fled) {
        m.vx = (m.x > this.width / 2 ? 1 : -1) * run * 2;
        if (m.x < -10 || m.x > this.width + 10) this.mouse = null;
      } else {
        if ((m.x < 10 && m.vx < 0) || (m.x > this.width - 10 && m.vx > 0)) m.vx *= -1;
        // Depois do susto, volta à corrida normal.
        m.vx += (Math.sign(m.vx) * run - m.vx) * Math.min(1, dt * 1.5);
      }
      m.x += m.vx * dt;
    }
    for (const b of [this.ball, this.meat, ...this.drops]) if (b) this.fall(b, dt);
  }
  private fall(b: Body, dt: number): void {
    if (b.y > 0 || b.vy !== 0) b.vy -= BAL.gravity * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y <= 0) {
      b.y = 0;
      b.vy = b.vy < -22 ? -b.vy * 0.55 : 0;
      b.vx *= b.vy ? 0.75 : Math.exp(-2.2 * dt);
      if (Math.abs(b.vx) < 1) b.vx = 0;
    }
    if (b.x < 8 || b.x > this.width - 8) { b.x = clamp(b.x, 8, this.width - 8); b.vx *= -0.7; }
  }
  /** Anda até lá, acelerando na saída e freando na chegada. */
  private go(to: number, speed: number, dt: number, near = 1.5, brake = true): boolean {
    to = clamp(to, 16, this.width - 16);
    const d = to - this.x, dir = d > 0 ? 1 : -1, a = BAL.speed.accel;
    if (Math.abs(d) <= near) return true;
    this.moved = true;
    if (dir !== this.facing) { this.facing = dir; this.v = 0; }
    this.v += clamp(speed - this.v, -a * dt, a * dt);
    if (brake) this.v = Math.min(this.v, Math.sqrt(2 * a * Math.max(0, Math.abs(d) - near)) + 4);
    this.x += dir * Math.min(Math.abs(d), this.v * dt);
    return false;
  }
  private every(s: number, dt: number, f: () => void): void {
    this.fxT += dt;
    if (this.fxT >= s) { this.fxT = 0; f(); }
  }
  private emit(kind: FxKind, x: number, y: number, vx?: number, vy?: number): void {
    if (this.fx.length < 60) this.fx.push({ kind, x, y: y + this.y, vx, vy });
  }
  private burst(kind: FxKind, n: number): void {
    for (let i = 0; i < n; i++) this.emit(kind, this.x + this.facing * 8 + (i - (n - 1) / 2) * 9, this.top + (i % 2) * 5);
  }
  private puff(): void { this.emit('smoke', this.x + this.facing * (this.reach + 3), BUILD[this.life.stage].mouth * this.life.size); }
  /** Sopro do elemento. `aim`: 0 para a frente, 1 para o chão à frente, 2 para a barra. */
  private blow(dt: number, aim: 0 | 1 | 2): void {
    this.every(0.05, dt, () => {
      const y = BUILD[this.life.stage].mouth * this.life.size - (aim ? 8 : 0), x = this.x + this.facing * (this.reach + 3);
      const [vx, vy] = [[62, 4], [34, -40], [16, -62]][aim];
      const n = this.life.element === 'fire' ? 2 : 1;
      for (let i = 0; i < n; i++) this.emit(this.breath, x, y, this.facing * vx + (this.rnd() - 0.5) * (aim === 2 ? 130 : 16), vy + (this.rnd() - 0.5) * 16);
    });
  }

  // ---------- salvamento ----------

  save(): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const k of SAVED) out[k] = (this as any)[k];
    const { stress, broken, extra, pets, scorchWait, fury } = this.patience;
    out.patience = { stress, broken, extra, pets, scorchWait, fury };
    return out;
  }
  /** Restaura o que reconhecer; campo ausente ou estranho fica com o valor atual. */
  load(data: unknown): void {
    if (!data || typeof data !== 'object') return;
    const d = data as Record<string, any>, self = this as any;
    for (const k of SIMPLE) self[k] = like(self[k], d[k]);
    for (const k of KEYS) this.needs[k] = clamp(this.needs[k], 0, 100);
    this.love = clamp(this.love, 0, 100);
    this.coins = clamp(Math.floor(this.coins), 0, 1e9);
    this.bowl = clamp(Math.floor(this.bowl), 0, BAL.bowlMax);
    const l = this.life;
    if (!ELEMENTS[l.element]) l.element = 'normal';
    if (!TEMPERS[l.temper]) l.temper = 'calm';
    if (!BUILD[l.stage]) l.stage = 'baby';
    l.size = clamp(l.size, 0.9, 1.1);
    l.name = l.name.slice(0, 16);

    const body = { x: 0, y: 0, vx: 0, vy: 0 };
    this.ball = d.ball ? like(body, d.ball) : null;
    this.meat = d.meat ? like({ ...body, cooked: false }, d.meat) : null;
    this.mouse = d.mouse ? like({ ...body, fled: false }, d.mouse) : null;
    this.drops = this.drops.slice(0, 8).map((b) => like(body, b));
    const known = (r: any) => !!r && !!ELEMENTS[r.element as keyof typeof ELEMENTS] && !!TEMPERS[r.temper as keyof typeof TEMPERS];
    this.album = this.album.filter(known).map((r) => like({ name: '', element: r.element, temper: r.temper, gen: 1, bornAt: 0, leftAt: 0 }, r));
    this.egg = known(d.egg) ? like({ element: d.egg.element, temper: d.egg.temper, size: 1, x: EGG_X, laidAt: this.now, bonusMin: 0, warmedAt: 0 }, d.egg) : null;
    this.cards = this.cards.filter((c) => c && Number.isFinite(c.gen) && Number.isFinite(c.place) && Number.isFinite(c.at));
    this.items = this.items.filter((i) => itemById(i));
    this.house = this.house.filter((i) => itemById(i));
    this.worn = Object.fromEntries(Object.entries(d.worn ?? {}).filter(([s, id]) => this.owns(id as string) && itemById(id as string)?.slot === s));
    this.weather = ['snow', 'rain', 'bloom'].includes(d.weather?.kind) && d.weather.t > 0 ? { kind: d.weather.kind, t: Math.min(d.weather.t, BAL.weatherFor) } : null;
    this.queue = REQS.includes(d.queue) ? d.queue : null;
    this.serving = REQS.includes(d.serving) ? d.serving : null;
    this.must = Array.isArray(d.must) ? d.must.filter((a: Act) => ['grow', 'lay', 'farewell'].includes(a)) : [];
    this.lastIdle = ACTS.includes(d.lastIdle) ? d.lastIdle : 'rest';
    this.facing = d.facing === -1 ? -1 : 1;
    if (d.patience) {
      const p = this.patience;
      Object.assign(p, like({ stress: 0, broken: p.broken, pets: 0, scorchWait: 0, fury: false }, d.patience));
      p.stress = clamp(p.stress, 0, 100);
      for (const r of REQS) p.broken[r] = clamp(p.broken[r], 0, BAL.broken[1]);
      p.extra = Object.fromEntries(Object.entries(d.patience.extra ?? {}).filter(([, v]) => typeof v === 'number')) as Record<string, number>;
    }
    if (ACTS.includes(d.act)) { this.act = d.act; if (typeof d.pose === 'string') this.pose = d.pose as Pose; }
    else this.begin(this.quiet ? 'quiet' : 'rest');
    this.wasReady = this.eggReady;
  }
}

/** Campos que voltam só conferindo o tipo. Os de `SAVED` a mais têm regra própria em `load`. */
const SIMPLE = [
  'needs', 'love', 'coins', 'bowl', 'quiet', 'now', 'skew', 'life', 'x', 'y', 't', 'step', 'sinceCare', 'sulkT', 'prideT', 'fire', 'ashes',
  'wait', 'target', 'byUser', 'noGain', 'count', 'coinWait', 'breathWait', 'fireWait', 'bowlT', 'sincePause', 'cardAt', 'album', 'cards', 'items', 'house', 'drops',
];
const SAVED = [...SIMPLE, 'facing', 'pose', 'act', 'queue', 'serving', 'mouse', 'ball', 'meat', 'egg', 'worn', 'weather', 'must', 'lastIdle'];
/** Copia só valores do mesmo tipo do modelo; números precisam ser finitos. */
function like(model: any, v: any): any {
  if (typeof model === 'number') return Number.isFinite(v) ? v : model;
  if (Array.isArray(model)) return Array.isArray(v) ? v : model;
  if (model && typeof model === 'object') return Object.fromEntries(Object.entries(model).map(([k, m]) => [k, like(m, v?.[k])]));
  return typeof v === typeof model ? v : model;
}
