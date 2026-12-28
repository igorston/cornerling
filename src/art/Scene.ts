import { Application, Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import { BED_X, type Body, type Fx, type FxKind, type Pet } from '../core/pet';
import { playOf } from '../core/acts/toys';
import { SPOT_AT } from '../core/shop';
import { DEN } from '../species/den';
import { BAL } from '../data/balance';
import { RIGS, type Rig } from '../species/rigs';
import { Jet } from './Jet';
import { artDef } from './manifest';
import { light, Sky } from './Sky';
import { snowTex, tex } from './textures';

/** Altura do chão com a barra escondida. */
const FLOOR = 13;
/** Altura da cena em pixels do jogo; a ampliação se ajusta a ela. */
const HEIGHT = 100;
interface Bit { s: Container; kind: FxKind; vx: number; vy: number; g: number; life: number; max: number; }
/** Efeitos que contam algo, e por isso aparecem também com menos movimento. */
const KEPT = new Set<FxKind>(['heart', 'zzz']);

/** Desenha o Pet. Só lê o estado dele; nunca muda as regras. */
export class Scene {
  private sky: Sky;
  private jet: Jet;
  private horizon = new Container();
  private ground = new TilingSprite({ texture: tex('bg/ground') });
  private soil = new Graphics();
  private world = new Container();
  private backs = new Container();
  /** A moradia fica à frente dos enfeites do fundo e atrás de tudo o que se move. */
  private dens = new Container();
  /** Brilho translúcido por cima dele, no ritual. */
  private veil = new Graphics();
  private glow = new Graphics();
  private water = new Graphics();
  private things = new Container();
  private shade = new Graphics();
  private reading = new Graphics();
  private front = new Container();
  private rig: Rig;
  private chick: Rig;
  /** A parceira de quem precisa de par, no ninho e na despedida. */
  private mate: Rig;
  private guests: Rig[];
  private sprites = new Map<string, Sprite>();
  private bits: Bit[] = [];
  private t = 0;
  private w = 210;
  private h = 95;
  private floor = FLOOR;
  private puff = 1;
  private bloomAt = { x: 0, age: 99 };
  private bloom = 0;
  /** De 0 a 1: a vela (escuro) no lugar da ampulheta (dia), e a redoma contra a chuva. */
  private dim = 0;
  private cover = 0;
  /** De 0 a 1: os olhinhos de quem mora ali espiam da porta. */
  private eyes = 0;
  /** De 0 a 1: o barquinho afastado para o banho. */
  private aside = 0;
  private isCalm = false;
  /** Altura do chão pedida pela barra, em pixels da página; 0 = barra escondida. */
  barHeight = 0;
  /** Hora e mês fixos, só para testes. */
  hour: number | null = null;
  month: number | null = null;
  scale = 2;

  constructor(private app: Application, private pet: Pet, calm: boolean) {
    const Kind = RIGS[pet.sp.id];
    this.rig = new Kind(calm);
    this.chick = new Kind(calm);
    this.mate = new Kind(calm);
    this.guests = [new Kind(calm), new Kind(calm)];
    this.sky = new Sky(pet);
    this.jet = new Jet(this.front);
    this.calm = calm;
    app.stage.addChild(this.sky.back, this.horizon, this.sky.hills, this.soil, this.ground, this.world, this.sky.air);
    this.world.addChild(this.backs, this.dens, this.glow, this.water, this.things, this.shade, ...this.guests.map((g) => g.root), this.mate.root, this.chick.root, this.rig.root, this.veil, this.front, this.reading);
    this.soil.rect(0, 0, 4000, 60).fill(0x5d275d);
  }
  set calm(v: boolean) { this.isCalm = this.sky.calm = v; for (const r of [this.rig, this.chick, this.mate, ...this.guests]) r.calm = v; }
  get calm(): boolean { return this.isCalm; }

  /** Ajusta a cena à caixa visível, com pixels sempre de tamanho inteiro na tela. */
  fit(cssW: number, cssH: number, dpr: number): void {
    if (cssW < 1 || cssH < 1) return;
    const zoom = Math.max(1, Math.round((cssH * dpr) / HEIGHT));
    this.w = Math.ceil((cssW * dpr) / zoom);
    this.h = Math.ceil((cssH * dpr) / zoom);
    this.scale = zoom / dpr;
    this.app.renderer.resize(this.w, this.h);
    this.app.canvas.style.width = `${this.w * this.scale}px`;
    this.app.canvas.style.height = `${this.h * this.scale}px`;
    this.pet.width = Math.max(120, this.w);
    this.sky.resize(this.w, this.h, FLOOR);
    this.ground.width = this.w;
    this.ground.height = 20;
    this.place();
  }
  private place(): void {
    const y = Math.round(this.h - this.floor);
    this.ground.y = y - 3;
    this.soil.y = y + 10;
    this.world.y = y;
    this.pet.headroom = y;
  }

  /** Da posição na caixa para a cena. `y` é a altura acima do chão. */
  toWorld(cssX: number, cssY: number): { x: number; y: number } { return { x: cssX / this.scale, y: this.world.y - cssY / this.scale }; }
  /** O que há neste ponto. */
  at(cssX: number, cssY: number): 'pet' | 'egg' | 'suitor' | null {
    const { x, y } = this.toWorld(cssX, cssY), p = this.pet, tall = p.build.tall, s = p.suitor;
    if (p.egg && p.act !== 'farewell' && Math.abs(x - p.egg.x) < 11 && y > -4 && y < 26) return 'egg';
    if (s && Math.abs(x - s.x) < p.sp.build.adult.reach && y > s.y - 4 && y < s.y + p.sp.build.adult.tall * 0.8) return 'suitor';
    return Math.abs(x - p.x) < p.build.reach * 1.3 && y > p.y - 4 && y < p.y + tall ? 'pet' : null;
  }

  /** A coisa da casa que está neste ponto, se ele puder brincar com ela. */
  thing(cssX: number, cssY: number): string | null {
    const { x, y } = this.toWorld(cssX, cssY), p = this.pet, at = { back: Math.round(this.w * SPOT_AT.back), side: p.sideX, floor: Math.round(this.w * SPOT_AT.floor), pond: p.shore + 23 };
    for (const s of ['side', 'pond', 'floor', 'back'] as const) {
      const id = p.decor[s];
      if (id && y > 1 && y < artDef(`home/${id}`).h && Math.abs(x - at[s]) < artDef(`home/${id}`).w / 2 && playOf(p, id)) return id;
    }
    return null;
  }

  update(dt: number): void {
    this.t += dt;
    const now = new Date(), hour = this.hour ?? now.getHours() + now.getMinutes() / 60, { night, dusk } = light(hour);
    const goal = this.barHeight ? Math.max(FLOOR, this.barHeight / this.scale + 3) : FLOOR;
    if (Math.abs(goal - this.floor) > 0.2) { this.floor += (goal - this.floor) * (this.calm ? 1 : Math.min(1, dt * 9)); this.place(); }
    this.sky.update(dt, hour, this.month ?? now.getMonth(), this.world.y);
    this.ground.tint = this.soil.tint = this.backs.tint = this.dens.tint = this.sky.ground;
    this.bloom += Math.max(-dt / 8, Math.min(dt / 4, (this.pet.weather?.kind === 'bloom' ? 1 : 0) - this.bloom));

    this.water.clear();
    this.furniture(dt);
    this.pets(dt);
    this.lights(night);
    this.book(night, dusk, dt);
    this.particles(dt);
    this.puddles();
    this.aura();
    this.dome();
    this.overhead();
    const p = this.pet;
    this.jet.update(dt, p, this.rig.mouth(), p.force * p.life.size * this.puff, this.sky.amount.wind, this.calm);
  }

  /** O canto da noite: fogueira, cristal ou cogumelos, e o que sobra de manhã. */
  private corner(): void {
    const p = this.pet, lit = p.fire > 0, k = p.hearth, making = p.act === 'campfire' && p.step === 1, kind = making ? p.variant.night : p.lit;
    // Cresce ao surgir e encolhe no fim.
    const life = lit ? Math.min(1, p.fire / 40 + 0.3) : 0, age = lit ? BAL.campfireFor - p.fire : 0;
    const fire = kind === 'fire', wood = fire && (lit || making);
    const logs = this.show('logs', wood ? 'thing/logs' : 'thing/ashes', fire && (wood || p.ashes) ? { x: p.fireX, y: -2 } : null);
    logs?.scale.set(k);
    const flame = this.show('fire', `thing/fire-${1 + (Math.floor(this.t * (this.calm ? 3 : 7)) % 3)}`, fire && lit ? { x: p.fireX, y: 2 } : null);
    flame?.scale.set(k, k * life * (1 - 0.4 * Math.max(this.sky.amount.rain, this.sky.amount.snow)));
    const ice = this.show('crystal', `thing/crystal-${age < 0.5 ? 1 : age < 1.2 ? 2 : 3}`, kind === 'crystal' && lit ? { x: p.fireX, y: -2 } : null);
    ice?.scale.set(k * 0.9 * life);
    this.show('melt', 'thing/puddle', kind === 'crystal' && !lit && p.ashes ? { x: p.fireX, y: -3 } : null);
    const many = 3 + Math.round((k - 1) * 4);
    for (let i = 0; i < 5; i++) {
      const on = kind === 'glow' && i < many && (lit || p.ashes), side = (i % 2 ? 1 : -1) * Math.ceil(i / 2);
      const s = this.show(`shroom${i}`, lit ? 'thing/shroom' : 'thing/shroom-off', on ? { x: p.fireX + side * 9 * k, y: -2 - (i % 2) } : null);
      s?.scale.set(k * (1 - Math.abs(side) * 0.18) * (lit ? Math.min(1, Math.max(0, (age - i * 0.25) * 2)) : 0.8));
    }
    const m = p.mark, g = this.water;
    if (!m) return;
    const a = Math.min(1, m.t / 12), w = 9 + 6 * p.force;
    if (m.kind === 'flame') g.ellipse(m.x, 1, w, 2).fill({ color: 0x1a1c2c, alpha: a * 0.5 });
    if (m.kind === 'frost') { g.ellipse(m.x, 1, w, 2).fill({ color: 0xf4f4f4, alpha: a * 0.8 }); for (let i = -1; i < 2; i++) g.rect(m.x + i * w * 0.5, -1, 1, 2).fill({ color: 0x73eff7, alpha: a }); }
    if (m.kind === 'dust') { g.ellipse(m.x, 1, w, 2).fill({ color: 0x5d275d, alpha: a * 0.8 }); for (let i = -2; i < 3; i++) g.rect(m.x + i * w * 0.35, (i % 2) - 1, 2, 2).fill({ color: 0x94b0c2, alpha: a }); }
    if (m.kind === 'zap') for (let i = -1; i < 2; i++) { const x = m.x + i * w * 0.6, y = this.calm ? 0 : Math.floor(this.t * 2 + i * 3) % 2; g.moveTo(x - 3, 1 + y).lineTo(x, -1 - y).lineTo(x + 3, 1).stroke({ width: 1, color: 0xffcd75, alpha: a * 0.8 }); }
  }
  /** Brilho do ritual: um véu translúcido por cima dele, que sobe dos pés e se abre com as asas, na cor do poder. */
  private aura(): void {
    const p = this.pet, g = this.veil.clear();
    const { power } = p.variant;
    if (p.act !== 'ritual' || p.t > 5 || !power) return;
    const color = { sun: 0xffcd75, heat: 0xef7d57, snow: 0x73eff7, bloom: 0xa7f070, rain: 0x41a6f6 }[power], tall = p.build.tall * p.life.size, wide = tall * 0.36;
    const ease = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
    const up = ease(p.t / 1.7), open = ease((p.t - 1.7) / 0.8), fade = ease((5 - p.t) / 1.6), spread = 1 + open * 0.55;
    // O véu: camadas que se somam, mais densas no centro, sem esconder o dragão.
    const h = tall * (0.2 + up * 0.8 + open * 0.2);
    for (const [r, a] of [[1.35, 0.07], [1.05, 0.09], [0.75, 0.1], [0.45, 0.1]]) g.ellipse(p.x, -h * 0.5, wide * r * spread, h * 0.55 * (0.75 + r * 0.25)).fill({ color, alpha: a * up * fade });
    // Anéis que sobem em volta dele.
    for (let i = 0; i < 4; i++) { const q = (this.t * 0.45 + i / 4) % 1, w = wide * (0.95 + open * 0.6) * (1 - q * 0.25); g.ellipse(p.x, -2 - q * tall * up, w, w * 0.17).stroke({ width: 1, color, alpha: Math.sin(q * Math.PI) * up * fade * 0.75 }); }
    // Centelhas: sobem junto ao corpo e, quando as asas se abrem, se espalham.
    if (!this.calm) for (let i = 0; i < 16; i++) {
      const q = (this.t * 0.6 + i * 0.0625 * 7) % 1, a = i * 2.4, x = p.x + Math.cos(a) * wide * (0.5 + 0.35 * (i % 3) / 2 + open * q * 0.9), y = -q * tall * (0.95 + open * 0.35);
      g.rect(Math.round(x), Math.round(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2).fill({ color: i % 4 ? color : 0xf4f4f4, alpha: Math.sin(q * Math.PI) * up * fade * 0.9 });
    }
  }
  /** Neve acumulada em cima de um objeto já mostrado. */
  private snowOn(key: string, id: string, layer = this.things): void {
    const under = this.sprites.get(key), name = `${key}-neve`;
    let s = this.sprites.get(name);
    if (!under?.visible || this.pet.pack < 0.05) { if (s) s.visible = false; return; }
    if (!s) { s = new Sprite(); this.sprites.set(name, s); layer.addChild(s); }
    s.texture = snowTex(id);
    s.anchor.copyFrom(under.anchor);
    s.position.copyFrom(under.position);
    s.alpha = Math.min(1, this.pet.pack * 1.6);
    s.visible = true;
  }
  /** Poças, que tremem enquanto chove. */
  private puddles(): void {
    const p = this.pet, g = this.water, k = Math.min(1, p.wet * 1.3);
    if (k < 0.08) return;
    p.puddles.forEach((x, i) => {
      const w = (11 + (i % 2) * 5) * k;
      g.ellipse(x, 3, w, 2.4 * k + 0.4).fill({ color: 0x3b5dc9, alpha: 0.75 }).rect(Math.round(x - w * 0.5), 2, Math.max(1, Math.round(w * 0.5)), 1).fill({ color: 0x73eff7, alpha: 0.8 });
      const ring = (this.t * (this.calm ? 0.5 : 1.3) + i * 0.37) % 1;
      if (p.raining) g.ellipse(x + (i - 1) * 3, 3, 1 + ring * w * 0.6, 0.6 + ring * 1.4).stroke({ width: 1, color: 0x73eff7, alpha: (1 - ring) * 0.7 });
    });
  }
  /** A nuvem do ritual, no alto da cena. A da tempestade brilha por dentro, devagar. */
  private overhead(): void {
    const c = this.pet.cloud, dark = c?.kind !== 'snow';
    const s = this.show('cloud', dark ? 'thing/cloud-dark' : 'thing/cloud-light', c ? { x: c.x + (this.calm ? 0 : Math.sin(this.t * 0.4) * 2), y: this.cloudY } : null, 1, '', this.front);
    if (!s || !c) return;
    const size = this.calm ? Math.min(1, c.want || 1) : c.size;
    s.scale.set(Math.max(0.12, size), Math.max(0.12, size));
    s.alpha = Math.min(1, c.size * 2.4);
    s.tint = this.sky.cloud;
    if (dark && c.size > 0.4) this.glow.circle(c.x, -this.cloudY, 20 * c.size).fill({ color: 0x73eff7, alpha: 0.05 + 0.05 * Math.sin(this.t * 1.6) });
  }
  /** Altura da nuvem sobre o chão: encostada no alto, sem sair da tela. */
  private get cloudY(): number { return this.world.y - 8; }

  private furniture(dt: number): void {
    const p = this.pet, e = p.egg, { back, side, floor, pond: float, sky, bed } = p.decor, at = (s: keyof typeof SPOT_AT) => Math.round(this.w * SPOT_AT[s]);
    this.show('rug', 'home/rug', floor === 'rug' ? { x: at('floor'), y: -4 } : null, 1, '', this.backs);
    this.show('fence', 'home/fence', floor === 'fence' ? { x: at('floor'), y: -1 } : null, 1, '', this.backs);
    this.show('lights', 'home/lights', sky === 'lights' ? { x: at('back'), y: -1 } : null, 1, '', this.backs);
    this.show('castle', 'home/castle', back === 'castle' ? { x: at('back'), y: -1 } : null, 1, '', this.backs);
    // O assento balança devagar, e mais com o vento.
    const seat = this.show('seat', 'home/seat', back === 'swing' ? { x: at('back'), y: 43 } : null, 1, '', this.backs);
    if (seat) seat.rotation = p.swing + (this.calm || p.y > 0 ? 0 : Math.sin(this.t * 1.1) * (0.03 + 0.16 * this.sky.amount.wind) * Math.max(0, 1 - p.sway * 6));
    this.show('swing', 'home/swing-frame', back === 'swing' ? { x: at('back'), y: -1 } : null, 1, '', this.backs);
    this.show('tree', 'home/tree', back === 'tree' ? { x: at('back'), y: -1 } : null, 1, '', this.backs);
    // O vento balança a copa.
    const tree = this.sprites.get('tree');
    if (tree) tree.skew.x = this.calm ? 0 : Math.sin(this.t * 2.2) * 0.05 * this.sky.amount.wind;
    this.show('pole', 'home/windmill-pole', back === 'windmill' ? { x: at('back'), y: -1 } : null, 1, '', this.backs);
    const blades = this.show('blades', 'home/blades', back === 'windmill' ? { x: at('back'), y: 46 } : null, 1, '', this.backs);
    if (blades) { blades.anchor.set(0.5); blades.rotation += dt * (this.calm ? 0.15 : 0.5 + this.sky.amount.wind * 3 + this.sky.amount.rain + p.spin * 7); }
    this.show('rock', 'home/rock', side === 'rock' ? { x: p.sideX, y: -2 } : null, 1, '', this.backs);
    this.show('lantern', 'home/lantern', side === 'lantern' ? { x: p.sideX, y: -1 } : null, 1, '', this.backs);

    for (const id of ['toadstool', 'fountain', 'telescope']) this.show(id, `home/${id}`, side === id ? { x: p.sideX, y: -1 } : null, 1, '', this.backs);

    for (const [key, id] of ['tree', 'rock', 'lantern', 'toadstool', 'fountain', 'telescope', 'castle', 'fence'].map((k) => [k, `home/${k}`])) this.snowOn(key, id, this.backs);

    const home = p.den ? `${p.sp.id}/den-${p.den}` : '', x = BED_X + 2;
    this.show('den', home || `${p.sp.id}/den-1`, home ? { x, y: -1 } : null, 1, '', this.dens);
    this.snowOn('den', home || `${p.sp.id}/den-1`, this.dens);
    // A beirada passa na frente dele: é o que o põe do lado de dentro.
    const edge = this.show('den-front', `${home || `${p.sp.id}/den-1`}-front`, home ? { x, y: -1 } : null, 1, '', this.front);
    if (edge) edge.tint = this.sky.ground;
    const { w, open } = DEN;
    this.sky.roof = home ? { x0: x - w / 2 + open.x - 4, x1: x - w / 2 + open.x + open.w + 4, h: open.h } : null;
    const nest = bed ? `home/${bed}` : 'thing/bed';
    this.show('bed', nest, { x: BED_X, y: -3 });
    this.snowOn('bed', nest);
    this.show('hoard', `thing/hoard-${Math.max(1, p.hoard)}`, p.hoard ? { x: p.hoardX, y: -2 } : null);
    this.snowOn('hoard', `thing/hoard-${Math.max(1, p.hoard)}`);
    // O barquinho fica atrás da água, que cobre o fundo do casco. Congelada, ele fica parado; no banho, dá licença, devagar.
    this.aside += (Number(p.act === 'bathe' || p.drift > 0) - this.aside) * Math.min(1, dt * 0.8);
    const rock = this.calm || p.iced ? 0 : Math.sin(this.t * 1.2), boat = this.show('boat', 'home/boat', float === 'boat' ? { x: Math.round(p.shore + 23 + this.aside * 44), y: -5 + Math.round(rock * 0.8) } : null, 1, '', this.backs);
    if (boat) boat.rotation = rock * 0.04;
    // A lagoa, rente ao chão. No banho, uma cópia por cima esconde a parte do corpo que está dentro d'água.
    // A lagoa começa na margem e segue para fora da tela, à direita.
    const pond = p.iced ? 'thing/pond-ice' : 'thing/pond';
    this.show('pond', pond, { x: p.shore, y: 0 });
    const over = this.show('pond-over', pond, this.sink > 0.3 ? { x: p.shore, y: 0 } : null, 1, '', this.front);
    if (over) over.alpha = 0.88;
    this.corner();
    // A primeira flor nasce onde o poder surgiu, e as outras em onda, para os dois lados.
    if (p.weather?.kind === 'bloom') this.bloomAt = { x: p.weather.x, age: p.weather.age };
    for (let i = 0; i < 8; i++) {
      const x = i ? 14 + ((i * 61 + 23) % Math.max(40, this.w - 28)) : Math.round(this.bloomAt.x);
      const s = this.show(`flower${i}`, 'thing/flower', this.bloom > 0.02 ? { x, y: -1 - (i % 3) } : null);
      const wave = (this.bloomAt.age * 26 - Math.abs(x - this.bloomAt.x)) / 26;
      if (s) s.scale.set(Math.min(1, Math.max(0, wave), this.bloom * 3));
    }
    const hatched = p.act === 'farewell' && p.step > 0;
    const egg = this.show('egg', p.eggReady ? `${p.sp.id}/egg-cracked` : `${p.sp.id}/egg`, e && !hatched ? { x: e.x, y: -2 } : null, 1, e ? `${p.sp.id}:${e.element}` : '');
    // O ovo mexe de vez em quando, e perto de abrir, mais. O ninho fica quieto.
    if (egg) egg.rotation = p.sp.family === 'egg' && !this.calm && this.t % (p.eggReady ? 2.5 : 9) < 0.6 ? Math.sin(this.t * 22) * 0.09 : 0;
    // Os tufos de capim crescem com o tempo e encolhem quando ele pasta.
    p.tuftsX.forEach((x, i) => {
      const h = p.tufts[i], s = this.show(`tuft${i}`, 'thing/grass', h > 0.04 ? { x, y: -1 } : null, 1, '', this.backs);
      s?.scale.set(0.55 + 0.45 * h, h);
    });
    const m = p.mouse;
    this.show('mouse', Math.floor(this.t * 9) % 2 ? 'thing/mouse-1' : 'thing/mouse-2', m, m && m.vx < 0 ? -1 : 1);
    const ball = this.show('ball', 'thing/ball', p.ball && { x: p.ball.x, y: p.ball.y + 6 });
    if (ball && p.ball) ball.rotation += (p.ball.vx * dt) / 6;
    const treat = p.act === 'treat' && p.step === 0;
    this.food(treat ? `treat/${p.treat || 'chili'}` : { '': p.sp.food, roast: 'thing/meat', freeze: 'thing/meat-ice', toast: 'thing/meat-toast', herbs: 'thing/meat-herbs' }[p.meat?.prep ?? ''], treat ? { x: p.x + p.facing * (p.reach + 2), y: 0 } : p.meat, treat ? 1.8 : 2.8);
    for (let i = 0; i < 8; i++) this.show(`coin${i}`, 'thing/coin', p.drops[i] ?? null);
    for (let i = 0; i < 2; i++) {
      const t = this.t * 0.4 + i * 3, on = this.bloom > 0.5 && !this.calm;
      this.show(`flutter${i}`, Math.floor(this.t * 7 + i) % 2 ? 'thing/bug-1' : 'thing/bug-2', on ? { x: this.w * (0.5 + 0.42 * Math.sin(t * 0.7 + i * 2)), y: 30 + 14 * Math.sin(t * 1.9 + i) } : null, 1, '', this.backs);
    }
    this.show('bug', Math.floor(this.t * (this.calm ? 3 : 8)) % 2 ? 'thing/bug-1' : 'thing/bug-2', p.bug, 1, '', this.front);
  }

  /** Onde a boca precisa chegar para beber. */
  private bite(): { x: number; y: number } | null {
    const p = this.pet;
    // Quem não segura a comida baixa a cabeça até ela, no chão.
    const plate = p.plate;
    if (p.pose === 'eat' && !p.sp.holds && plate) return { x: plate.x - p.facing * Math.round(this.plate[0] * 0.3), y: -Math.round(this.plate[1] * 0.5) };
    if (p.pose !== 'drink') return null;
    // Pastando, a boca vai ao capim; bebendo, à água, logo depois da margem.
    return p.act === 'graze' && p.tuft >= 0 ? { x: p.tuftsX[p.tuft], y: -2 - 4 * p.tufts[p.tuft] - Math.abs(Math.sin(this.t * 3)) } : { x: p.sip, y: 1 - Math.abs(Math.sin(this.t * 3)) };
  }
  /** Quanto o corpo está afundado na lagoa, em pixels. */
  private sink = 0;
  /** Largura e altura da comida no chão, para a boca de quem come do chão encostar na beirada dela. */
  private plate: [number, number] = [12, 8];
  /** A comida sobe do chão até as patas, à frente da boca, e some aos bocados. Quem não segura come do chão, onde ela caiu. */
  private food(id: string, from: Pick<Body, 'x' | 'y'> | null, long: number): void {
    const p = this.pet, held = p.pose === 'eat' && !!from, ground = held && !p.sp.holds;
    // No chão, a comida fica na frente do focinho, para se ver a mordida.
    this.show('food-front', id, null, 1, '', this.front);
    if (!held) { const s = this.show('food', id, from); s?.scale.set(1); return; }
    const a = artDef(id), k = 1 - 0.14 * Math.floor(4 * Math.max(0, Math.min(0.99, (p.t - 0.45) / (long - 0.45))));
    if (ground) {
      this.plate = [a.w * k, a.h * k];
      this.show('food', id, null);
      this.show('food-front', id, { x: from.x, y: 0 }, 1, '', this.front)?.scale.set(p.facing * k, k);
      return;
    }
    const m = this.rig.mouth(), q = Math.min(1, p.t / 0.45), up = q * q * (3 - 2 * q);
    const x = m.x + p.facing * a.w * 0.3 * k, y = -m.y - a.h * 0.62 * k;
    const s = this.show('food', id, { x: from.x + (x - from.x) * up, y: from.y + (y - from.y) * up });
    s?.scale.set(p.facing * k, k);
  }

  /** Quanto cada um andou desde o último quadro. Um salto grande é troca de lugar, e não passo. */
  private gone(r: Rig, x: number): number { const d = Math.abs(x - (this.wasAt.get(r) ?? x)); this.wasAt.set(r, x); return d > 12 ? 0 : d; }
  private wasAt = new Map<Rig, number>();
  /** Há algo se mexendo além da respiração? O laço usa para escolher o ritmo. */
  get lively(): boolean { return this.rig.changing || this.bits.some((b) => b.life > 0 && b.kind !== 'zzz') || Math.abs((this.barHeight ? Math.max(FLOOR, this.barHeight / this.scale + 3) : FLOOR) - this.floor) > 0.2 || Math.abs(Number(this.pet.act === 'bathe' || this.pet.drift > 0) - this.aside) > 0.02; }
  private pets(dt: number): void {
    const p = this.pet, f = p.farness, root = this.rig.root;
    // Ao partir, encolhe rumo às montanhas, por trás delas.
    const parent = f > 0.35 ? this.horizon : this.world;
    const ease = f * f * (3 - 2 * f);
    const away = (r: Container, x0: number, y0: number, aim: number, k: number) => {
      if (r.parent !== parent) parent.addChildAt(r, parent === this.world ? this.world.getChildIndex(r === root ? this.veil : this.chick.root) : 0);
      r.position.set(Math.round(x0 + (aim - x0) * ease), Math.round(-(y0 + ease * 52) + (parent === this.horizon ? this.world.y : 0)));
      if (k !== 1) r.scale.set(r.scale.x * k, r.scale.y * k);
    };
    this.rig.update({ gone: this.gone(this.rig, p.x), pose: p.pose, facing: p.facing, mood: p.mood, act: p.act, worn: p.worn, react: p.react, life: p.life, prey: p.mouse ? Math.abs(p.mouse.x - p.x) : undefined, flush: p.flushT > 0, bite: this.bite(), expecting: p.expecting }, dt);
    this.puff += ((p.puffy?.to ?? 1) - this.puff) * Math.min(1, dt * 2.5);
    away(root, p.x, p.y, this.w * 0.82, (1 - 0.86 * ease) * (Math.abs(this.puff - 1) < 0.01 ? 1 : this.puff));
    // Na lagoa, afunda aos poucos conforme entra, e sobe ao sair.
    const deep = p.wading ? Math.min(1, (p.x - p.shore) / 10) * Math.min(7, p.build.tall * p.life.size * 0.22) : 0;
    this.sink += (deep - this.sink) * Math.min(1, dt * 6);
    if (this.sink > 0.3) root.y += Math.round(this.sink);

    // A parceira: deitada no ninho, ao lado na despedida, e atrás dele rumo ao horizonte.
    const m = p.egg?.mate, goal = p.mateGoal;
    this.mate.root.visible = !!m?.here;
    if (m?.here) {
      const moving = goal !== null && Math.abs(goal - m.x) > 1, leaving = p.act === 'farewell';
      const pose = moving || (leaving && p.step === 2) ? 'walk' : leaving ? (p.step === 1 ? 'hop' : 'look') : 'lie';
      // No ninho, fica de frente para quem cuida dela; na despedida, olha para o horizonte.
      const facing = moving ? (goal! > m.x ? 1 : -1) : leaving ? 1 : -1;
      this.mate.update({ pose, facing, mood: 'happy', act: 'rest', worn: {}, react: null, life: { stage: 'adult', element: m.element, size: m.size }, expecting: m.sex === 'f' && !(leaving && p.step > 0) }, dt);
      away(this.mate.root, m.x, 0, this.w * 0.82 - 20, 1 - 0.86 * ease);
    }

    const born = p.act === 'farewell' && p.step > 0 && p.egg;
    this.chick.root.visible = !!born;
    if (born) {
      this.chick.update({ pose: p.step === 1 ? 'hop' : 'look', facing: 1, mood: 'happy', act: 'rest', worn: {}, react: null, life: { stage: 'baby', element: born.element, size: born.size } }, dt);
      this.chick.root.position.set(born.x, 0);
    }
    // Ainda no ovo: só o ovo aparece.
    root.visible = !(p.unborn && (p.act === 'unborn' || p.step === 0));
    this.shade.clear();
    const wide = (p.build.tall / 48) * 13 * this.puff;
    if (f < 0.3 && root.visible) this.shade.ellipse(Math.round(p.x), 0, Math.max(4, wide - p.y * 0.2), 2).fill({ color: 0x1a1c2c, alpha: 0.3 * (1 - f * 3) });
    if (m?.here && f < 0.3) this.shade.ellipse(Math.round(m.x), 0, Math.max(4, wide), 2).fill({ color: 0x1a1c2c, alpha: 0.3 * (1 - f * 3) });
    this.guests.forEach((g, i) => {
      const v = p.visitors[i];
      g.root.visible = !!v;
      if (!v) return;
      g.update({ gone: this.gone(g, v.x), pose: v.pose, facing: v.facing, mood: 'happy', act: 'rest', worn: v.worn ?? {}, react: null, life: v.life }, dt);
      g.root.position.set(Math.round(v.x), -Math.round(v.y));
      if (v.y < 20) this.shade.ellipse(Math.round(v.x), 0, 16, 2).fill({ color: 0x1a1c2c, alpha: 0.25 });
    });
  }

  private lights(night: number): void {
    const p = this.pet, g = this.glow.clear();
    const halo = (x: number, y: number, size: number, k: number, color = 0xffcd75) => { for (const [r, a] of [[48, 0.035], [40, 0.04], [32, 0.05], [24, 0.06], [15, 0.08]]) g.circle(x, y, r * size + Math.sin(this.t * 2) * 1.5).fill({ color, alpha: a * k }); };
    const shine = 0.4 + Math.max(night, this.sky.gloom * 0.6) * 0.6, color = { fire: 0xffcd75, crystal: 0x73eff7, glow: 0xa7f070 }[p.lit];
    // O cristal respira devagar.
    if (p.fire > 0) halo(p.fireX, -8 * p.hearth, p.hearth, shine * (p.lit === 'crystal' ? 0.8 + 0.2 * Math.sin(this.t * 0.9) : 1), color);
    if (p.decor.side === 'lantern' && Math.max(night, this.sky.gloom) > 0.1) halo(p.sideX, -24, 0.75, Math.max(night, this.sky.gloom * 0.8));
    this.eyes += Math.max(-0.04, Math.min(0.06, Number(p.peek > 0) - this.eyes));
    if (this.eyes > 0.02) {
      const x = p.toy === 'castle' ? Math.round(this.w * SPOT_AT.back) : p.sideX, y = p.toy === 'castle' ? 8 : 6, open = this.t % 2.6 > 0.18 ? 2 : 1;
      for (const s of [-2, 1]) g.rect(x + s, -y, 1, open).fill({ color: 0xffcd75, alpha: this.eyes });
    }
    const lamp = p.den ? p.sp.dens[p.den - 1].light : null, late = Math.max(night, this.sky.gloom * 0.8);
    if (lamp && late > 0.1) halo(BED_X + 2 + lamp.x, -lamp.y, lamp.size, late, lamp.color);
    // As luzes do varal acendem ao escurecer, sem piscar.
    if (p.decor.sky === 'lights' && Math.max(night, this.sky.gloom) > 0.1) {
      const k = Math.max(night, this.sky.gloom * 0.8), x0 = Math.round(this.w * SPOT_AT.back) - 63;
      [0xb13e53, 0xffcd75, 0x73eff7, 0xa7f070, 0xef7d57].forEach((color, i) => { for (let j = i; j < 9; j += 5) { const x = 14 + j * 12, y = -44 + Math.round(Math.sin(((x - 4) / 118) * Math.PI) * 11); for (const [r, a] of [[9, 0.07], [5, 0.14]]) g.circle(x0 + x + 1, y + 3, r).fill({ color, alpha: a * k }); } });
    }
    // A água da fonte cai em dois arcos. Com menos movimento ou no gelo, fica quieta.
    if (p.decor.side === 'fountain' && !p.iced) for (let i = 0; i < 8; i++) {
      const q = this.calm ? (i % 4) / 4 : (this.t * 0.9 + (i % 4) / 4) % 1, side = i < 4 ? -1 : 1;
      g.rect(Math.round(p.sideX + side * q * 11), Math.round(-26 - 14 * q * (1 - q) * 2 + q * 16), 1, 2).fill({ color: i % 2 ? 0x73eff7 : 0xf4f4f4, alpha: 0.9 });
    }
    // Vaga-lumes fazem companhia à noite a quem faz cogumelos de luz.
    if (night > 0.5 && p.variant.night === 'glow') for (let i = 0; i < 6; i++) {
      const a = Math.max(0, Math.sin(this.t * 0.7 + i * 1.9));
      const fx = (i * 47 + Math.sin(this.t * 0.23 + i) * 18 + 30) % this.w, fy = -16 - i * 6 - Math.sin(this.t * 0.4 + i * 2) * 7;
      g.circle(fx, fy, 3).fill({ color: 0xa7f070, alpha: a * 0.18 }).rect(Math.round(fx), Math.round(fy), 1, 1).fill({ color: 0xffcd75, alpha: a });
    }
  }

  /** O livro que flutua e a vela que mostra quanto falta do foco. */
  private book(night: number, dusk: number, dt: number): void {
    const p = this.pet, g = this.reading.clear(), here = p.act === 'read' && p.step === 1;
    // Flutua à altura do focinho, inclinado para ele.
    const x = p.readX + p.reach + 12, bob = this.calm ? 0 : Math.sin(this.t * 1.3) * 1.5, high = Math.round(p.build.mouth * 0.6), y = Math.round(here ? high + bob : 12), cx = x + 27;
    // A vela só acende ao entardecer e à noite, devagar.
    const dark = Math.max(night, dusk * 0.9) > 0.5 ? 1 : 0;
    this.dim = this.calm ? dark : this.dim + Math.max(-dt / 3, Math.min(dt / 3, dark - this.dim));
    const book = this.show('book', 'thing/book', p.focus ? { x, y } : null, 1, `cover:${p.decor.book ?? ''}`, this.front);
    const holder = this.show('candle', 'thing/candle', p.focus && this.dim > 0.01 ? { x: cx, y: -1 } : null);
    if (holder) holder.alpha = this.dim;
    if (!p.focus || !book) return;
    // A vela não marca tempo: é uma luz mágica, azul, que só aparece no escuro.
    const low = 0x3b5dc9, tip = 0x73eff7, d = this.dim;
    if (d > 0.01) {
      const wax = 12, f = Math.floor(this.t * (this.calm ? 2 : 6)) % 2;
      for (const [r, a] of [[26, 0.04], [18, 0.06], [10, 0.1]]) g.circle(cx, -7 - wax, r).fill({ color: tip, alpha: a * (0.5 + night * 0.5) * d });
      g.rect(cx - 2, -4 - wax, 4, wax).fill({ color: 0xf4f4f4, alpha: d }).rect(cx + 1, -4 - wax, 1, wax).fill({ color: 0x94b0c2, alpha: d });
      g.rect(cx, -6 - wax, 1, 2).fill({ color: 0x1a1c2c, alpha: d }).rect(cx - 1, -9 - wax, 2, 3).fill({ color: low, alpha: d }).rect(cx - (f ? 1 : 0), -11 - wax, 1, 3).fill({ color: tip, alpha: d });
    }
    // Uma página vira sozinha de tempos em tempos.
    const turn = (this.t % 9.6) / 0.8;
    if (!here || turn >= 1) return;
    // De perfil, a folha é um traço que sai da lombada e varre o lado dele, de longe para perto.
    const a = -1.2 + turn * 1.5, bx = x - 1, by = -y + 4, tx = bx - Math.cos(a) * 6, ty = by + Math.sin(a) * 11 - 3;
    g.moveTo(bx, by).quadraticCurveTo((bx + tx) / 2 - 2, (by + ty) / 2 - 3, tx, ty).stroke({ width: 2, color: 0xf4f4f4 });
  }

  /** Redoma mágica sobre ele e o livro, enquanto chove ou neva no foco. A água desvia por fora. */
  private dome(): void {
    const p = this.pet, want = p.focus && p.act === 'read' && p.step === 1 && Math.max(this.sky.amount.rain, this.sky.amount.snow) > 0.15 ? 1 : 0;
    this.cover = this.calm ? want : this.cover + Math.max(-0.02, Math.min(0.02, want - this.cover));
    const c = this.cover, g = this.veil;
    if (c < 0.01) { this.sky.dome = null; return; }
    const x0 = p.readX - p.reach - 6, x1 = p.readX + p.reach + 46, x = (x0 + x1) / 2, rx = (x1 - x0) / 2, ry = Math.max(p.build.tall * p.life.size * 1.05, 34) * (0.4 + 0.6 * c);
    this.sky.dome = { x, y: 0, rx: rx + 2, ry: ry + 2 };
    // Uma bolha achatada: a borda é a parte mais visível, e o miolo quase some.
    const arc = (k: number) => { g.moveTo(x - rx * k, 0); for (let i = 1; i <= 24; i++) { const q = Math.PI - (i / 24) * Math.PI; g.lineTo(x + Math.cos(q) * rx * k, -Math.sin(q) * ry * k); } };
    arc(1); g.closePath().fill({ color: 0x73eff7, alpha: 0.1 * c });
    arc(1); g.stroke({ width: 1, color: 0x73eff7, alpha: 0.65 * c });
    arc(0.93); g.stroke({ width: 1, color: 0x41a6f6, alpha: 0.25 * c });
    // Brilho no alto, e as gotas que batem e escorrem.
    g.moveTo(x - rx * 0.55, -ry * 0.72).quadraticCurveTo(x - rx * 0.2, -ry * 0.98, x + rx * 0.1, -ry * 0.96).stroke({ width: 1, color: 0xf4f4f4, alpha: 0.6 * c });
    if (!this.calm && this.sky.amount.rain > 0.15) for (let i = 0; i < 5; i++) {
      const q = (this.t * 1.3 + i * 0.37) % 1, ang = Math.PI * (0.15 + ((i * 0.61) % 0.7)), px = x - Math.cos(ang) * rx, py = -Math.sin(ang) * ry;
      g.circle(px, py, 0.6 + q * 1.8).stroke({ width: 1, color: 0xf4f4f4, alpha: (1 - q) * 0.8 * c });
    }
  }
  private show(key: string, id: string, at: Pick<Body, 'x' | 'y'> | null, flip = 1, el = '', layer = this.things): Sprite | null {
    let s = this.sprites.get(key);
    if (!at) { if (s) s.visible = false; return null; }
    if (!s) { s = new Sprite(); this.sprites.set(key, s); layer.addChild(s); }
    const a = artDef(id);
    s.texture = tex(id, el);
    s.anchor.set(a.ox, a.oy);
    s.visible = true;
    s.scale.x = flip;
    s.position.set(Math.round(at.x), -Math.round(at.y));
    return s;
  }

  private particles(dt: number): void {
    for (const f of this.pet.fx.splice(0)) if (!this.calm || KEPT.has(f.kind)) this.spawn(f);
    this.bits = this.bits.filter((b) => {
      b.life -= dt;
      b.vy += b.g * dt;
      b.s.x += b.vx * dt;
      b.s.y += b.vy * dt;
      const left = Math.max(0, b.life / b.max);
      b.s.y = Math.min(0, b.s.y);
      b.s.alpha = Math.min(1, left * 2);
      if (b.life <= 0) b.s.destroy();
      return b.life > 0;
    });
  }
  private spawn(f: Fx): void {
    const { kind } = f, dots: Partial<Record<FxKind, number>> = { spark: 0xffcd75, crumb: 0xef7d57, drop: 0x73eff7, dirt: 0x5d275d, flake: 0xf4f4f4, chip: 0x73eff7 };
    let s: Container;
    if (dots[kind] !== undefined) s = new Graphics().rect(0, 0, 2, 2).fill(dots[kind]!);
    else {
      const i = new Sprite(tex(kind === 'rune' ? `fx/rune-${1 + Math.floor(Math.random() * 3)}` : `fx/${kind}`));
      i.anchor.set(0.5);
      if (kind === 'rune') i.tint = { flame: 0xffcd75, frost: 0x73eff7, dust: 0xa7f070, zap: 0xffcd75 }[this.pet.breath ?? 'dust'];
      s = i;
    }
    s.position.set(f.x, -f.y);
    const r = Math.random() - 0.5, face = this.pet.facing;
    const [vx, vy, g, life] = ({
      heart: [r * 8, -12, 0, 1.6], smoke: [face * 13 + r * 6, -8, 0, 1.7], zzz: [5, -7, 0, 2.6], crumb: [r * 50, -30, 160, 0.6], drop: [r * 34, -32, 160, 0.5], spark: [r * 60, -30, 60, 0.7],
      rune: [r * 4, -7, 0, 3.2], dirt: [r * 40, -34, 150, 0.6], flake: [r * 40, -24, 90, 0.8], chip: [r * 50, -28, 170, 0.6],
    } as Partial<Record<FxKind, number[]>>)[kind]!;
    this.bits.push({ s, kind, vx: f.vx ?? vx, vy: f.vy !== undefined ? -f.vy : vy, g, life, max: life });
    this.front.addChild(s);
  }
}
