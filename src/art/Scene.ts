import { Application, Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import { itemById } from '../core/shop';
import { BED_X, type Fx, type FxKind, type Pet } from '../core/pet';
import { playOf } from '../core/acts/toys';
import { keyOf, type Placed } from '../core/yard';
import { Camera } from './Camera';
import { DEN } from '../species/den';
import { BAL } from '../data/balance';
import type { Part } from '../core/acts/touch';
import { PILES, pileX } from '../core/acts/season';
import { turned, type seasonAt } from '../core/sky';
import type { Rare } from '../core/life';
import type { Stage } from '../species/species';
import { RIGS, type Rig, type View } from '../species/rigs';
import { Jet } from './Jet';
import { artDef } from './manifest';
import { Room } from './Room';
import { roomBed, roomGold, roomW, type Place } from '../core/room';
import { light, Sky } from './Sky';
import { snowTex, tex } from './textures';

/** Altura do chão com a barra escondida. */
const FLOOR = 13;
/** Quanto o reflexo na água se achata: é o que o faz caber entre ele e a beira da frente. */
const SQUASH = 0.6;
/** O capim do horizonte, no alto do gramado. */
const FRINGE = 9;
/** Altura da cena em pixels do jogo; a ampliação se ajusta a ela. */
const HEIGHT = 100;
/** Onde a peça entra: `home` é da casa e escurece com a noite; `thing` é o que se usa; `flat` fica rente ao chão, sob todos; `front`, na frente de todos. */
type Layer = 'home' | 'thing' | 'flat' | 'front';
/** Lugar no quintal. `over` desempata quem está na mesma fileira. */
type At = { x: number; y: number; z?: number; over?: number };
const { lane: LANE, deep: DEEP } = BAL.world;
interface Bit { s: Container; z: number; kind: FxKind; vx: number; vy: number; g: number; life: number; max: number; }
/** Efeitos que contam algo, e por isso aparecem também com menos movimento. */
const KEPT = new Set<FxKind>(['heart', 'zzz']);

/** O capim em pé do quintal: qual, onde (`x` como fração do que há entre a moradia e a água) e em que fileira. Ele passa por dentro. */
const GRASS: { id: string; f: number; z: number }[] = Array.from({ length: 38 }, (_, i) => ({
  id: ['low', 'wide', 'tall', 'low', 'daisy', 'wide', 'low', 'tall', 'wide', 'stone', 'low', 'wide'][i % 12], f: (i * 0.618034 + 0.07) % 1, z: 1 + ((i * 17 + 5) % 39),
}));
/** A taboa, na beira da água: longe da margem de onde ele bebe. */
const REEDS: [dx: number, z: number][] = [[4, 37], [-3, 33], [7, 30], [1, 26]];

/** A que altura do chão um item pendurado fica. */
const hangOf = (id: string): number => itemById(id)?.hang ?? 0;

/** Desenha o Pet. Só lê o estado dele; nunca muda as regras. */
export class Scene {
  private sky: Sky;
  private jet: Jet;
  private horizon = new Container();
  private ground = new TilingSprite({ texture: tex('bg/ground') });
  private soil = new Graphics();
  private world = new Container();
  /** O quintal: objetos e bichos juntos, do fundo para a frente. */
  private yard = new Container();
  private flat = new Container();
  private meadow = new TilingSprite({ texture: tex('bg/meadow') });
  /** A estação de agora, e a que veste o gramado. */
  private seasons: ReturnType<typeof seasonAt> = { now: 'summer', from: 'spring', k: 1 };
  private lawn = 'summer';
  private pond = new Graphics();
  private sand = new Graphics();
  /** Brilhos da água, e o reflexo de quem está na margem, recortado pela água. */
  private glints = new Graphics();
  private glass = new Container();
  private glassMask = new Graphics();
  private twin: Rig;
  /** O barquinho na água. */
  private hull = new Sprite();
  private pondIs = '';
  private wave = new Graphics();
  private spray = new Graphics();
  private peeks = new Graphics();
  private gnat = new Graphics();
  readonly camera = new Camera();
  /** O lado de dentro da moradia, e o lugar que a cena mostra agora. Para trocar, a cortina fecha, o lugar muda e ela abre. */
  private room = new Room();
  private showing: Place = 'yard';
  private want: Place = 'yard';
  private shut = 0;
  private curtain = new Graphics();
  /** Ele acabou de deitar na caminha e aparece aos poucos no vão da porta, para quem está no quintal. */
  private inArch = 0;
  /** Passos de zoom em relação ao de perto: 0 é o de sempre, negativo mostra mais quintal. */
  private step = 0;
  /** Quanto a vista sobe quando ele está no fundo, para a cabeça caber. */
  private rise = 0;
  /** Brilho translúcido por cima dele, no ritual. */
  private veil = new Graphics();
  private glow = new Graphics();
  private water = new Graphics();
  private ripple = new Graphics();
  private shade = new Graphics();
  /** As sombras dos objetos: o próprio desenho deitado no chão. E as poças de luz das lâmpadas. */
  private casts = new Container();
  private pools = new Graphics();
  /** O chão que recebe sombra e luz: o gramado, ou o piso do cômodo. */
  private carpet = new Graphics();
  private lamps: { x: number; z: number; r: number; k: number; color: number }[] = [];
  private reading = new Graphics();
  private front = new Container();
  private rig: Rig;
  private chick: Rig;
  /** A parceira de quem precisa de par, no ninho e na despedida. */
  private mate: Rig;
  private guests: Rig[];
  private gleams = new Map<Rig, Graphics>();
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
    this.twin = new Kind(calm);
    this.guests = [new Kind(calm), new Kind(calm)];
    this.sky = new Sky(pet);
    this.jet = new Jet(this.front);
    this.calm = calm;
    app.stage.addChild(this.sky.back, this.horizon, this.sky.hills, this.soil, this.ground, this.meadow, this.sky.cover, this.world, this.sky.air, this.curtain);
    this.yard.sortableChildren = true;
    // Sombra e luz só caem no gramado: nem no céu, nem no corte do chão.
    const floor = this.carpet.rect(-20, -DEEP - 2, pet.width + 40, DEEP + 5).fill(0xffffff), low = new Container();
    low.addChild(this.casts, this.pools, this.shade, floor);
    low.mask = floor;
    this.world.addChild(this.room.back, this.room.holes, this.flat, this.grid, this.water, this.ripple, low, this.yard, this.glow, this.veil, this.front, this.reading);
    // Virado de cabeça para baixo em torno do chão, e meio transparente.
    const pane = new Container();
    pane.addChild(this.hull, this.glass, this.glassMask);
    this.hull.alpha = 0.3;
    this.hull.visible = false;
    pane.mask = this.glassMask;
    this.glass.addChild(this.twin.root);
    this.glass.scale.y = -SQUASH;
    this.glass.alpha = 0.52;
    this.flat.addChild(this.sand, this.pond, pane, this.glints);
    this.yard.addChild(this.wave, this.spray, this.peeks, this.gnat, this.clock, ...this.guests.map((g) => g.root), this.mate.root, this.chick.root, this.rig.root);
    this.soil.rect(0, 0, 4000, 60).fill(0x5d275d);
  }
  set calm(v: boolean) { this.isCalm = this.sky.calm = v; for (const r of [this.rig, this.chick, this.mate, this.twin, ...this.guests]) r.calm = v; }
  get calm(): boolean { return this.isCalm; }

  /** Ajusta a cena à caixa visível, com pixels sempre de tamanho inteiro na tela. */
  fit(cssW: number, cssH: number, dpr: number): void {
    if (cssW < 1 || cssH < 1) return;
    this.box = [cssW, cssH, dpr];
    // Outra tela ou outro tamanho pode não ter este passo: fica no mais próximo.
    const [far, near] = this.range(), zoom = this.showing === 'home' ? near : Math.min(near + 1, Math.max(far, near + this.step));
    this.w = Math.ceil((cssW * dpr) / zoom);
    this.h = Math.ceil((cssH * dpr) / zoom);
    this.scale = zoom / dpr;
    this.app.renderer.resize(this.w, this.h);
    this.app.canvas.style.width = `${this.w * this.scale}px`;
    this.app.canvas.style.height = `${this.h * this.scale}px`;
    this.camera.resize(this.w, this.showing === 'home' ? roomW(this.pet.den) : this.pet.width);
    this.curtain.clear().rect(0, 0, this.w + 2, this.h + 2).fill(0x1a1c2c);
    this.sky.resize(this.w, this.h, FLOOR + DEEP);
    this.ground.width = this.meadow.width = this.w;
    this.ground.height = 20;
    this.meadow.height = DEEP + 3 + FRINGE;
    this.place();
  }
  private box: [number, number, number] = [420, 190, 1];
  /** Ampliações inteiras: a que mostra o quintal todo, e a de perto. Só as inteiras mantêm a arte nítida. */
  private range(): [far: number, near: number] {
    const [w, h, dpr] = this.box, near = Math.max(1, Math.round((h * dpr) / HEIGHT));
    return [Math.max(1, Math.min(near, Math.floor((w * dpr) / this.pet.width))), near];
  }
  get zoom(): number { return this.step; }
  /** O zoom com que a cena abre. */
  start(step: number): void { this.step = step; }
  /** Muda o zoom, dentro do que cabe. Devolve quanto a imagem cresceu ou encolheu, para a transição. */
  setZoom(step: number): number {
    const [far, near] = this.range(), was = this.scale;
    this.step = Math.min(1, Math.max(far - near, step));
    this.fit(...this.box);
    return this.scale / was;
  }
  private place(): void {
    const y = Math.round(this.h - this.floor + this.rise);
    this.ground.y = y;
    this.meadow.y = y - DEEP - 2 - FRINGE;
    this.soil.y = y + 10;
    this.world.y = y;
    this.pet.headroom = this.h - this.floor - this.pet.z;
  }

  /** O lugar que se vê, ou que vai se ver assim que a cortina fechar. */
  get viewing(): Place { return this.want; }
  /** Mostra o quintal ou o lado de dentro. */
  look(at: Place): void { if (at === 'yard' || this.pet.den) this.want = at; }
  /** Vai direto, sem cortina: ao abrir o jogo. */
  jump(at: Place): void { this.look(at); if (this.want !== this.showing) this.swap(); this.shut = 0; }
  /** Troca o cenário, com a cortina fechada. O que era do outro lugar some, e cada lugar mostra o seu de novo. */
  private swap(): void {
    this.showing = this.want;
    const home = this.showing === 'home';
    for (const s of this.sprites.values()) s.visible = false;
    for (const g of [this.wave, this.spray, this.peeks, this.gnat, this.glow, this.veil, this.pools, this.water, this.ripple, this.reading, this.glints, this.clock]) g.clear();
    for (const b of this.bits) b.s.destroy();
    this.bits = [];
    this.room.back.visible = this.room.holes.visible = home;
    this.flat.visible = this.casts.visible = !home;
    this.carpet.clear().rect(home ? 0 : -20, -DEEP - 2, home ? roomW(this.pet.den) : this.pet.width + 40, DEEP + 5).fill(0xffffff);
    // Dentro, a chuva e a neve só se veem pela porta e pela janela.
    this.sky.air.mask = home ? this.room.holes : null;
    this.sky.roof = null;
    this.sky.dome = null;
    this.placed.clear();
    this.wasAt.clear();
    this.rise = 0;
    this.fit(...this.box);
    this.camera.reset();
  }
  /** Acompanha quem passa a porta, se a vista já estava com ele, de perto; e move a cortina. */
  private follow(dt: number): void {
    const p = this.pet;
    if (p.crossing && this.showing === p.where && this.want === this.showing && (this.step >= 0 || this.showing === 'home') && !this.arranging) this.want = p.crossing;
    if (this.showing === 'home' && !p.den) this.want = 'yard';
    if (this.want !== this.showing) { this.shut = Math.min(1, this.shut + dt / 0.55); if (this.shut >= 1) this.swap(); }
    else this.shut = Math.max(0, this.shut - dt / 0.7);
    this.curtain.visible = this.shut > 0;
    this.curtain.alpha = this.shut * this.shut * (3 - 2 * this.shut);
  }
  /** Onde ele aparece neste cenário. Dormindo lá dentro, também se vê pelo vão da porta, de fora. Nulo quando está do outro lado. */
  private seat(): { x: number; z: number } | null {
    const p = this.pet;
    if (p.where === this.showing) return p;
    if (this.showing === 'home') return null;
    return Math.abs(p.x - p.bedX) < 14 && Math.abs(p.z - BAL.room.bed) < 8 ? { x: p.x - p.bedX + p.yardBed, z: p.z - BAL.room.bed + LANE.bed } : null;
  }
  /** Da posição na caixa para a cena. `y` é a altura acima do chão. */
  toWorld(cssX: number, cssY: number): { x: number; y: number } { return { x: cssX / this.scale - this.world.x, y: this.world.y - cssY / this.scale }; }
  /** Da cena para a caixa: o contrário de `toWorld`. */
  toCss(x: number, y: number): { x: number; y: number } { return { x: (x + this.world.x) * this.scale, y: (this.world.y - y) * this.scale }; }
  /** O que há neste ponto. */
  at(cssX: number, cssY: number): 'pet' | 'egg' | 'suitor' | 'door' | null {
    const { x, y } = this.toWorld(cssX, cssY), p = this.pet, tall = p.build.tall, s = p.suitor, me = this.seat();
    const on = !!me && Math.abs(x - me.x) < p.build.reach * 1.3 && y > p.y + me.z - 4 && y < p.y + me.z + tall;
    if (this.showing === 'home') return on ? 'pet' : Math.abs(x - BAL.room.door) < 18 && y > DEEP - 2 && y < DEEP + 40 ? 'door' : null;
    if (p.egg && p.act !== 'farewell' && Math.abs(x - p.egg.x) < 11 && y > LANE.egg - 4 && y < LANE.egg + 26) return 'egg';
    if (s && Math.abs(x - s.x) < p.sp.build.adult.reach && y > s.y + s.z - 4 && y < s.y + s.z + p.sp.build.adult.tall * 0.8) return 'suitor';
    return on ? 'pet' : p.den && !this.arranging && Math.abs(x - BED_X - 2) < DEN.open.w / 2 && y > LANE.den - 2 && y < LANE.den + DEN.tall[p.den - 1] ? 'door' : null;
  }

  /** Onde a mão toca nele. */
  touch(cssX: number, cssY: number): Part { return this.rig.part(cssX / this.scale, cssY / this.scale); }
  /** O objeto que está neste ponto, se ele puder brincar com ele. O da frente ganha. */
  thing(cssX: number, cssY: number): Placed | null {
    const { x, y } = this.toWorld(cssX, cssY), p = this.pet;
    for (const o of [...(this.showing === 'home' ? p.room : p.yard)].sort((a, b) => a.z - b.z)) { const a = artDef(`home/${o.id}`), up = o.z + hangOf(o.id); if (y > up && y < up + a.h && Math.abs(x - o.x) < a.w / 2 && playOf(p, o.id)) return o; }
    return null;
  }
  /** Arrumando a casa: o objeto na mão, onde está e se cabe ali. Nulo fora do modo; sem `o`, nada na mão. */
  arranging: { o: Placed | null; x: number; z: number; ok: boolean } | null = null;
  private grid = new Graphics();
  /** Onde um objeto aparece: no lugar dele, ou na mão de quem arruma. */
  private spotOf(o: Placed): { x: number; z: number } { const a = this.arranging; return a?.o === o ? a : o; }
  /** A caixa de um objeto na página, para o botão que o representa. */
  boxOf(o: Placed): { x: number; y: number; w: number; h: number } {
    const a = artDef(`home/${o.id}`), at = this.spotOf(o), c = this.toCss(at.x - a.w / 2, at.z + hangOf(o.id) + a.h - 1);
    return { x: c.x, y: c.y, w: a.w * this.scale, h: a.h * this.scale };
  }
  /** Pontos da grade, e a base do objeto na mão: contorno verde se cabe; vermelho e listrado se não. */
  private drawGrid(): void {
    const g = this.grid.clear(), a = this.arranging, p = this.pet;
    if (!a) return;
    const { grid, deep } = BAL.world;
    for (let z = 0; z <= deep; z += grid.z * 2) for (let x = 0; x <= (this.showing === 'home' ? roomW(p.den) : p.width); x += grid.x * 2) g.rect(x, -z, 1, 1).fill({ color: 0xf4f4f4, alpha: 0.55 });
    if (!a.o) return;
    const [w, d] = itemById(a.o.id)?.base ?? [16, 8], x0 = Math.round(a.x - w / 2), y0 = Math.round(-a.z - d / 2), color = a.ok ? 0xa7f070 : 0xb13e53;
    g.rect(x0, y0, w, d).fill({ color, alpha: 0.45 }).rect(x0 - 1, y0 - 1, w + 2, 1).rect(x0 - 1, y0 + d, w + 2, 1).rect(x0 - 1, y0, 1, d).rect(x0 + w, y0, 1, d).fill(a.ok ? 0xf4f4f4 : 0xffcd75);
    if (!a.ok) for (let i = 0; i < w; i += 6) for (let k = 0; k < d; k++) if (i + k < w) g.rect(x0 + i + k, y0 + k, 2, 1).fill(0xffcd75);
  }

  update(dt: number): void {
    this.t += dt;
    const now = new Date(), hour = this.hour ?? now.getHours() + now.getMinutes() / 60, { night, dusk } = light(hour);
    this.follow(dt);
    const home = this.showing === 'home', me = this.seat();
    const goal = this.barHeight ? Math.max(FLOOR, this.barHeight / this.scale + 3) : FLOOR;
    if (Math.abs(goal - this.floor) > 0.2) { this.floor += (goal - this.floor) * (this.calm ? 1 : Math.min(1, dt * 9)); this.place(); }
    const q = this.pet, up = !me ? 0 : Math.max(0, Math.min(DEEP, me.z + q.y + q.build.tall * q.life.size + this.floor + 8 - this.h));
    if (Math.abs(up - this.rise) > 0.3) { this.rise += (up - this.rise) * (this.calm ? 1 : Math.min(1, dt * 2)); this.place(); }
    const hand = this.arranging;
    // Arrumando, a vista segue o objeto na mão; sem nenhum, fica onde está.
    if (!hand) this.camera.follow(me ? me.x : home ? BAL.room.door : BED_X, me ? q.facing : 0, dt, this.calm); else this.camera.follow(hand.o ? hand.x : this.camera.x + this.w / 2, 0, dt, this.calm);
    this.sky.cam = Math.round(this.camera.x);
    this.world.x = this.horizon.x = -this.sky.cam;
    this.ground.tilePosition.x = this.meadow.tilePosition.x = -this.sky.cam;
    q.seen = { x0: Math.max(0, this.camera.x), x1: Math.min(home ? roomW(q.den) : q.width, this.camera.x + this.w) };
    q.seenAt = this.showing;
    q.month = this.month;
    const seasons = this.seasons = q.seasons, ground = turned(seasons, 5);
    if (ground !== this.lawn) { this.lawn = ground; this.meadow.texture = tex('bg/meadow', ground === 'summer' ? '' : `season:grass-${ground}`); this.ground.texture = tex('bg/ground', ground === 'summer' ? '' : `season:grass-${ground}`); }
    this.sky.update(dt, hour, seasons, this.world.y);
    this.ground.tint = this.soil.tint = this.meadow.tint = this.sky.ground;
    this.bloom += Math.max(-dt / 8, Math.min(dt / 4, (this.pet.weather?.kind === 'bloom' ? 1 : 0) - this.bloom));

    this.water.clear();
    this.drawGrid();
    if (home) this.interior(dt, night); else { this.findLamps(night); this.furniture(dt); }
    this.pets(dt);
    if (home) { this.glow.clear(); this.veil.clear(); for (const [x, up, r, a] of this.halo.splice(0)) this.glow.circle(x, -up, r + (this.calm ? 0 : Math.sin(this.t * 1.7 + x) * 0.8)).fill({ color: 0xffcd75, alpha: a }); } else this.lights(night, dusk);
    if (me === q) this.carried();
    if (q.where === this.showing) this.book(night, dusk, dt); else { this.reading.clear(); this.show('book', 'thing/book', null); this.show('candle', 'thing/candle', null); }
    this.particles(dt);
    if (!home) { this.puddles(); if (q.where === 'yard') { this.aura(); this.dome(); } else this.veil.clear(); this.overhead(); }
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
    const a = Math.min(1, m.t / 12), w = 9 + 6 * p.force, z = Math.round(m.z);
    if (m.kind === 'flame') g.ellipse(m.x, 1 - z, w, 2).fill({ color: 0x1a1c2c, alpha: a * 0.5 });
    if (m.kind === 'frost') { g.ellipse(m.x, 1 - z, w, 2).fill({ color: 0xf4f4f4, alpha: a * 0.8 }); for (let i = -1; i < 2; i++) g.rect(m.x + i * w * 0.5, -1 - z, 1, 2).fill({ color: 0x73eff7, alpha: a }); }
    if (m.kind === 'dust') { g.ellipse(m.x, 1 - z, w, 2).fill({ color: 0x5d275d, alpha: a * 0.8 }); for (let i = -2; i < 3; i++) g.rect(m.x + i * w * 0.35, (i % 2) - 1 - z, 2, 2).fill({ color: 0x94b0c2, alpha: a }); }
    if (m.kind === 'zap') for (let i = -1; i < 2; i++) { const x = m.x + i * w * 0.6, y = this.calm ? 0 : Math.floor(this.t * 2 + i * 3) % 2; g.moveTo(x - 3, 1 + y - z).lineTo(x, -1 - y - z).lineTo(x + 3, 1 - z).stroke({ width: 1, color: 0xffcd75, alpha: a * 0.8 }); }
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
  private snowOn(key: string, id: string, layer: Layer = 'thing'): void {
    const under = this.sprites.get(key), name = `${key}-neve`;
    let s = this.sprites.get(name);
    if (!under?.visible || this.pet.pack < 0.05) { if (s) s.visible = false; return; }
    if (!s) { s = new Sprite(); this.sprites.set(name, s); this.yard.addChild(s); }
    s.zIndex = under.zIndex + 1;
    s.tint = layer === 'home' ? this.sky.ground : 0xffffff;
    s.texture = snowTex(id);
    s.anchor.copyFrom(under.anchor);
    s.position.copyFrom(under.position);
    s.scale.copyFrom(under.scale);
    s.alpha = Math.min(1, this.pet.pack * 1.6);
    s.visible = true;
  }
  /** Poças, que tremem enquanto chove. */
  private puddles(): void {
    const p = this.pet, g = this.water, k = Math.min(1, p.wet * 1.3);
    if (k < 0.08) return;
    p.puddles.forEach((x, i) => {
      const w = (11 + (i % 2) * 5) * k;
      const y = 3 - ((i * 9 + 6) % DEEP);
      g.ellipse(x, y, w, 2.4 * k + 0.4).fill({ color: 0x3b5dc9, alpha: 0.75 }).rect(Math.round(x - w * 0.5), y - 1, Math.max(1, Math.round(w * 0.5)), 1).fill({ color: 0x73eff7, alpha: 0.8 });
      const ring = (this.t * (this.calm ? 0.5 : 1.3) + i * 0.37) % 1;
      if (p.raining) g.ellipse(x + (i - 1) * 3, y, 1 + ring * w * 0.6, 0.6 + ring * 1.4).stroke({ width: 1, color: 0x73eff7, alpha: (1 - ring) * 0.7 });
    });
  }
  /** A nuvem do ritual, no alto da cena. A da tempestade brilha por dentro, devagar. */
  private overhead(): void {
    const c = this.pet.cloud, dark = c?.kind !== 'snow';
    const s = this.show('cloud', dark ? 'thing/cloud-dark' : 'thing/cloud-light', c ? { x: c.x + (this.calm ? 0 : Math.sin(this.t * 0.4) * 2), y: this.cloudY } : null, 1, '', 'front');
    if (!s || !c) return;
    const size = this.calm ? Math.min(1, c.want || 1) : c.size;
    s.scale.set(Math.max(0.12, size), Math.max(0.12, size));
    s.alpha = Math.min(1, c.size * 2.4);
    s.tint = this.sky.cloud;
    if (dark && c.size > 0.4) this.glow.circle(c.x, -this.cloudY, 20 * c.size).fill({ color: 0x73eff7, alpha: 0.05 + 0.05 * Math.sin(this.t * 1.6) });
  }
  /** Altura da nuvem sobre o chão: encostada no alto, sem sair da tela. */
  private get cloudY(): number { return this.world.y - 8; }

  /** O que está nas mãos ou no chão perto dele, seja onde for: a bolinha e a comida. */
  private things(dt: number): void {
    const p = this.pet;
    if (p.where !== this.showing) { this.show('ball', 'thing/ball', null); this.show('food', p.sp.food, null); this.show('food-front', p.sp.food, null, 1, '', 'front'); return; }
    const ball = this.show('ball', 'thing/ball', p.ball && { x: p.ball.x, y: p.ball.y + 6, z: p.ball.z });
    if (ball && p.ball) ball.rotation += (p.ball.vx * dt) / 6;
    const treat = p.act === 'treat' && p.step === 0;
    this.food(treat ? `treat/${p.treat || 'chili'}` : { '': p.sp.food, roast: 'thing/meat', freeze: 'thing/meat-ice', toast: 'thing/meat-toast', herbs: 'thing/meat-herbs', bone: 'thing/bone' }[p.meat?.prep ?? ''], treat ? { x: p.x + p.facing * (p.reach + 2), y: 0, z: p.z } : p.meat, treat ? 1.8 : 2.8);
  }
  /** Lá dentro: a caminha, o tesouro e o que estiver no chão. */
  private interior(dt: number, night: number): void {
    const p = this.pet, { bed } = p.decor, age = p.life.stage, wide = BAL.bed[age][0];
    // De dia, claro e um pouco mais quente que fora; à noite, penumbra, com a luz da lanterna.
    const one = (day: number, late: number) => Math.round(day + (late - day) * night), base = this.inner = (one(255, 176) << 16) | (one(250, 166) << 8) | one(242, 196), lamp = this.room.lamp(p);
    this.lamps = night > 0.05 ? [{ x: lamp.x, z: DEEP - 4, r: 96, k: night * 0.9, color: 0xffcd75 }] : [];
    // A lareira arde sempre, mais viva à noite; a luminária acende ao escurecer.
    for (const o of p.room) { const { x, z } = this.spotOf(o); if (o.id === 'hearth') this.lamps.push({ x, z: z - 6, r: 70, k: 0.25 + 0.65 * night, color: 0xffb060 }); if (o.id === 'lamp' && night > 0.05) this.lamps.push({ x, z: z - 6, r: 74, k: night, color: 0xffcd75 }); }
    this.pools.clear();
    // A luz dela também se deita no chão.
    for (const l of this.lamps) for (const [k, a] of [[1, 0.05], [0.72, 0.06], [0.46, 0.08]]) this.pools.ellipse(l.x, -Math.min(l.z, DEEP - 16) + 2, l.r * k * 0.8, 18 * k).fill({ color: l.color, alpha: a * l.k });
    this.room.draw(p, night, this.sky.rays.alpha > 0 && night < 0.5 ? Math.min(1, this.sky.rays.alpha * 5) : 0, base, this.t, this.calm);
    this.bedW = !this.bedW || this.calm ? wide : this.bedW + Math.max(-30 * dt, Math.min(30 * dt, wide - this.bedW));
    const grown = this.bedW / wide, light = (s: Sprite | null, x: number, z: number) => { if (s) s.tint = this.lit(base, x, z); };
    const pillow = this.show('bed', `${bed ? `home/${bed}` : 'thing/bed'}${age === 'baby' ? '' : `-${age}`}`, { x: roomBed(p), y: -3 + this.float, z: BAL.room.bed });
    pillow?.scale.set(grown * (1 + 0.08 * p.squash), grown * (1 - 0.3 * p.squash));
    light(pillow, roomBed(p), BAL.room.bed);
    light(this.show('hoard', `thing/hoard-${Math.max(1, p.hoard)}`, p.hoard ? { x: roomGold(p), y: -2, z: BAL.room.gold } : null), roomGold(p), BAL.room.gold);
    this.movables(dt, night, light);
    this.things(dt);
  }
  /** Os móveis, e o que neles se mexe: o fogo, a luz, os ponteiros e o que afunda sob ele. */
  private movables(dt: number, night: number, light: (s: Sprite | null, x: number, z: number) => void): void {
    const p = this.pet, seen = new Set<string>(), g = this.clock.clear();
    for (const o of p.room) {
      const key = `room-${keyOf(o)}`, { x, z } = this.spotOf(o), loose = o.id === 'cushions', s = this.show(key, `home/${o.id}`, { x, y: hangOf(o.id) - 1, z, over: loose ? -2 : 0 });
      seen.add(key);
      light(s, x, z);
      const used = p.aim === o && p.act === 'toy';
      s?.scale.set(used && (loose || o.id === 'pouf') ? 1 + 0.08 * p.squash : 1, used && (loose || o.id === 'pouf') ? 1 - 0.3 * p.squash : 1);
      if (o.id === 'hearth') { const f = this.show(`${key}-fogo`, `thing/fire-${1 + (Math.floor(this.t * (this.calm ? 2 : 5)) % 3)}`, { x, y: 4, z, over: 1 }); f?.scale.set(0.62, 0.55); seen.add(`${key}-fogo`); }
      if (o.id === 'lamp' && night > 0.05) for (const [r, a] of [[30, 0.04], [21, 0.06], [12, 0.09]]) this.halo.push([x, z + 34, r, a * night]);
      if (o.id === 'hearth') for (const [r, a] of [[26, 0.035], [17, 0.05]]) this.halo.push([x, z + 12, r, a * (0.5 + 0.5 * night)]);
      // A hora de verdade: o ponteiro grande e o pequeno, em passos de um pixel.
      if (o.id === 'clock') {
        const h = p.hour, cx = Math.round(x), cy = -Math.round(z) - hangOf(o.id) - 12;
        g.zIndex = this.order(z, 1);
        for (const [turn, long, color] of [[(h % 12) / 12, 2.4, 0x5d275d], [h % 1, 3.8, 0x1a1c2c]] as const) { const a = turn * 2 * Math.PI; for (let i = 0; i <= long; i += 0.5) g.rect(Math.round(cx + Math.sin(a) * i) - 1, Math.round(cy - Math.cos(a) * i), 1, 1).fill(color); }
      }
    }
    for (const key of this.placed) if (!seen.has(key)) { const s = this.sprites.get(key); if (s) s.visible = false; }
    this.placed = seen;
    void dt;
  }
  private clock = new Graphics();
  private halo: [x: number, up: number, r: number, a: number][] = [];
  private inner = 0xffffff;

  private placed = new Set<string>();
  private furniture(dt: number): void {
    const p = this.pet, e = p.egg, { bed } = p.decor, seen = new Set<string>();
    const put = (key: string, id: string, x: number, y: number, z: number, over = 0, layer: Layer = 'home') => { seen.add(key); return this.show(key, `home/${id}`, { x, y, z, over }, 1, '', layer)!; };
    let float: { x: number; z: number } | null = null;
    // O barquinho sai de lado para o banho, devagar, e volta.
    this.aside += (Number(p.act === 'bathe' || p.drift > 0) - this.aside) * Math.min(1, dt * 0.8);
    for (const o of p.yard) {
      const key = keyOf(o), { x, z } = this.spotOf(o);
      if (o.id !== 'rug' && o.id !== 'boat' && o.id !== 'lights') this.cast(key, `home/${{ swing: 'swing-frame', windmill: 'windmill-pole' }[o.id] ?? o.id}`, x, z);
      if (o.id === 'swing') {
        // O assento balança devagar, e mais com o vento.
        const mine = p.aim === o, seat = put(`${key}-seat`, 'seat', x, 43, z);
        seat.rotation = (mine ? p.swing : 0) + (this.calm || p.y > 0 ? 0 : Math.sin(this.t * 1.1) * (0.03 + 0.16 * this.sky.amount.wind) * Math.max(0, 1 - p.sway * 6));
        put(key, 'swing-frame', x, -1, z, 1);
      } else if (o.id === 'windmill') {
        put(key, 'windmill-pole', x, -1, z);
        const blades = put(`${key}-blades`, 'blades', x, 46, z, 1);
        blades.anchor.set(0.5);
        blades.rotation += dt * (this.calm ? 0.15 : 0.5 + this.sky.amount.wind * 3 + this.sky.amount.rain + (p.aim === o ? p.spin * 7 : 0));
      } else if (o.id === 'boat') {
        // Congelada a lagoa, ele fica parado.
        const rock = this.calm || p.iced ? 0 : Math.sin(this.t * 1.2);
        float = { x: Math.round(x + this.aside * 60), z };
        put(key, 'boat', float.x, -3 + Math.round(rock * 0.8), z).rotation = rock * 0.04;
      } else if (o.id === 'rug') put(key, 'rug', x, -4, z, 0, 'flat');
      else {
        const s = put(key, o.id, x, o.id === 'rock' ? -2 : -1, z);
        if (o.id === 'tree') { const v = turned(this.seasons, 9); if (v !== 'summer') s.texture = tex('home/tree', `season:trees-${v}`); }
        // O vento balança a copa.
        if (o.id === 'tree') s.skew.x = this.calm ? 0 : Math.sin(this.t * 2.2) * 0.05 * this.sky.amount.wind;
        if (o.id !== 'lights') { seen.add(`${key}-neve`); this.snowOn(key, `home/${o.id}`, 'home'); }
      }
    }
    // O que foi guardado some.
    for (const key of this.placed) if (!seen.has(key)) for (const k of [key, `${key}-sombra`]) { const s = this.sprites.get(k); if (s) s.visible = false; }
    this.placed = seen;

    const home = p.den ? `${p.sp.id}/den-${p.den}` : '', x = BED_X + 2;
    this.show('den', home || `${p.sp.id}/den-1`, home ? { x, y: -1, z: LANE.den } : null, 1, '', 'home');
    if (home) this.cast('den', home, x, LANE.den); else { const s = this.sprites.get('den-sombra'); if (s) s.visible = false; }
    this.snowOn('den', home || `${p.sp.id}/den-1`, 'home');
    // A beirada passa na frente dele: é o que o põe do lado de dentro.
    this.show('den-front', `${home || `${p.sp.id}/den-1`}-front`, home ? { x, y: LANE.den - LANE.bed - 2, z: LANE.bed - 2 } : null, 1, '', 'home');
    const { w, open } = DEN;
    this.sky.roof = home ? { x0: x - w / 2 + open.x - 4, x1: x - w / 2 + open.x + open.w + 4, h: open.h + LANE.den } : null;
    const age = p.life.stage, nest = `${bed ? `home/${bed}` : 'thing/bed'}${age === 'baby' ? '' : `-${age}`}`, wide = BAL.bed[age][0];
    // Quando ele cresce, a caminha se alarga aos poucos, em vez de trocar de uma vez.
    this.bedW = !this.bedW || this.calm ? wide : this.bedW + Math.max(-30 * dt, Math.min(30 * dt, wide - this.bedW));
    const pillow = this.show('bed', nest, { x: BAL.bed.left + this.bedW / 2, y: -3 + this.float, z: LANE.bed });
    // O almofadão e a nuvem cedem sob o peso, e voltam.
    const grown = this.bedW / wide;
    pillow?.scale.set(grown * (1 + 0.08 * p.squash), grown * (1 - 0.3 * p.squash));
    this.snowOn('bed', nest);
    this.goldX = !this.goldX || this.calm ? p.hoardX : this.goldX + Math.max(-15 * dt, Math.min(15 * dt, p.hoardX - this.goldX));
    this.show('hoard', `thing/hoard-${Math.max(1, p.hoard)}`, p.hoard ? { x: this.goldX, y: -2, z: LANE.hoard } : null);
    this.snowOn('hoard', `thing/hoard-${Math.max(1, p.hoard)}`);
    this.lake(float);
    this.blades(dt);
    this.corner();
    // A primeira flor nasce onde o poder surgiu, e as outras em onda, para os dois lados.
    if (p.weather?.kind === 'bloom') this.bloomAt = { x: p.weather.x, age: p.weather.age };
    for (let i = 0; i < 8; i++) {
      const x = i ? 14 + ((i * 61 + 23) % Math.max(40, p.shore - 28)) : Math.round(this.bloomAt.x);
      const s = this.show(`flower${i}`, 'thing/flower', this.bloom > 0.02 ? { x, y: -1, z: 2 + ((i * 7) % (DEEP - 3)) } : null);
      const wave = (this.bloomAt.age * 26 - Math.abs(x - this.bloomAt.x)) / 26;
      if (s) s.scale.set(Math.min(1, Math.max(0, wave), this.bloom * 3));
    }
    const hatched = p.act === 'farewell' && p.step > 0;
    const egg = this.show('egg', p.eggReady ? `${p.sp.id}/egg-cracked` : `${p.sp.id}/egg`, e && !hatched ? { x: e.x, y: -2, z: LANE.egg } : null, 1, e ? `${p.sp.id}:${e.element}` : '');
    // O ovo mexe de vez em quando, e perto de abrir, mais. O ninho fica quieto.
    if (egg) egg.rotation = p.sp.family === 'egg' && !this.calm && this.t % (p.eggReady ? 2.5 : 9) < 0.6 ? Math.sin(this.t * 22) * 0.09 : 0;
    // Os tufos de capim crescem com o tempo e encolhem quando ele pasta.
    p.tuftsX.forEach((x, i) => {
      const h = p.tufts[i], s = this.show(`tuft${i}`, 'thing/grass', h > 0.04 ? { x, y: -1, z: BAL.world.tufts[i] } : null, 1, '', 'home');
      s?.scale.set(0.55 + 0.45 * h, h);
    });
    this.things(dt);
    const m = p.mouse;
    this.show('mouse', Math.floor(this.t * 9) % 2 ? 'thing/mouse-1' : 'thing/mouse-2', m, m && m.vx < 0 ? -1 : 1);
    for (let i = 0; i < 8; i++) this.show(`coin${i}`, 'thing/coin', p.drops[i] ?? null);
    for (let i = 0; i < 2; i++) {
      // Na primavera, uma borboleta passa de vez em quando, mesmo sem o poder.
      const t = this.t * 0.4 + i * 3, passes = i === 0 && turned(this.seasons, 2) === 'spring' && this.t % 70 < 22 && this.sky.rays.alpha > 0.1 && !p.raining && p.pack < 0.05;
      const on = (this.bloom > 0.5 || passes) && !this.calm;
      this.show(`flutter${i}`, Math.floor(this.t * 7 + i) % 2 ? 'thing/bug-1' : 'thing/bug-2', on ? { x: this.camera.x + this.w * (0.5 + 0.42 * Math.sin(t * 0.7 + i * 2)), y: 30 + 14 * Math.sin(t * 1.9 + i) } : null, 1, '', 'home');
    }
    this.show('bug', Math.floor(this.t * (this.calm ? 3 : 8)) % 2 ? 'thing/bug-1' : 'thing/bug-2', p.bug && { ...p.bug, z: p.z }, 1, '', 'front');
  }

  /** Onde a boca precisa chegar para beber, na fileira em que ele está. */
  private bite(): { x: number; y: number } | null { const at = this.meal(); return at && { x: at.x, y: at.y - this.pet.z }; }
  private meal(): { x: number; y: number } | null {
    const p = this.pet;
    // Quem não segura a comida baixa a cabeça até ela, no chão.
    const plate = p.plate;
    if (p.pose === 'eat' && !p.sp.holds && plate) return { x: plate.x - p.facing * Math.round(this.plate[0] * 0.3), y: -Math.round(this.plate[1] * 0.5) };
    if (p.pose !== 'drink') return null;
    // Pastando, a boca vai ao capim; bebendo, à água, logo depois da margem.
    return p.act === 'graze' && p.tuft >= 0 ? { x: p.tuftsX[p.tuft], y: -2 - 4 * p.tufts[p.tuft] - Math.abs(Math.sin(this.t * 3)) } : { x: p.sip, y: 1 - Math.abs(Math.sin(this.t * 3)) };
  }
  /** Bebendo: anéis se abrem na água a cada lambida; com a cabeça erguida, pingos caem do focinho. */
  private rings: number[] = [];
  private lapT = 0;
  private sipping(dt: number): void {
    const p = this.pet, g = this.ripple.clear(), here = (p.pose === 'drink' || p.pose === 'gulp') && p.act !== 'graze' && !p.iced;
    this.rings = this.rings.map((r) => r + dt).filter((r) => r < 1.5);
    this.lapT += dt;
    if (here && p.pose === 'drink' && p.t > 0.5 && this.lapT > (this.calm ? 1.4 : 0.6)) { this.lapT = 0; this.rings.push(0); }
    if (here && p.pose === 'gulp' && !this.calm && this.lapT > 0.4) { this.lapT = 0; const m = this.rig.mouth(); this.spawn({ kind: 'drop', x: m.x, y: -m.y - p.z, z: p.z, vx: 0, vy: 0 }); }
    for (const r of this.rings) {
      // Só do lado da água: o anel cresce para longe da margem.
      const q = r / 1.5, w = 2 + q * 11, x = p.sip + 1 + w * 0.7, y = -Math.round(p.z) + 1;
      g.ellipse(x, y, w, 0.8 + q * 2.2).stroke({ width: 1, color: 0xf4f4f4, alpha: (1 - q) * 0.75 });
    }
  }
  /** Quanto o corpo está afundado na lagoa, em pixels. */
  private sink = 0;
  /** Largura e altura da comida no chão, para a boca de quem come do chão encostar na beirada dela. */
  private plate: [number, number] = [12, 8];
  /** A comida sobe do chão até as patas, à frente da boca, e some aos bocados. Quem não segura come do chão, onde ela caiu. */
  private food(id: string, from: At | null, long: number): void {
    const p = this.pet, held = p.pose === 'eat' && !!from, ground = held && !p.sp.holds;
    // No chão, a comida fica na frente do focinho, para se ver a mordida.
    this.show('food-front', id, null, 1, '', 'front');
    if (!held) { const s = this.show('food', id, from); s?.scale.set(1); return; }
    const a = artDef(id), k = 1 - 0.14 * Math.floor(4 * Math.max(0, Math.min(0.99, (p.t - 0.45) / (long - 0.45))));
    if (ground) {
      this.plate = [a.w * k, a.h * k];
      this.show('food', id, null);
      this.show('food-front', id, { x: from.x, y: 0, z: p.z }, 1, '', 'front')?.scale.set(p.facing * k, k);
      return;
    }
    const m = this.rig.mouth(), q = Math.min(1, p.t / 0.45), up = q * q * (3 - 2 * q);
    const x = m.x + p.facing * a.w * 0.3 * k, y = -m.y - p.z - a.h * 0.62 * k;
    const s = this.show('food', id, { x: from.x + (x - from.x) * up, y: from.y + (y - from.y) * up, z: p.z, over: 3 });
    s?.scale.set(p.facing * k, k);
  }

  /** Quanto cada um andou desde o último quadro. Um salto grande é troca de lugar, e não passo. */
  private gone(r: Rig, x: number, z = 0): number { const [x0, z0] = this.wasAt.get(r) ?? [x, z], d = Math.hypot(x - x0, z - z0); this.wasAt.set(r, [x, z]); return d > 12 ? 0 : d; }
  private wasAt = new Map<Rig, [number, number]>();
  /** Há algo se mexendo além da respiração? O laço usa para escolher o ritmo. */
  get lively(): boolean { return this.shut > 0 || !!this.arranging?.o || this.rig.changing || this.camera.moving || this.bits.some((b) => b.life > 0 && b.kind !== 'zzz') || Math.abs((this.barHeight ? Math.max(FLOOR, this.barHeight / this.scale + 3) : FLOOR) - this.floor) > 0.2 || Math.abs(Number(this.pet.act === 'bathe' || this.pet.drift > 0) - this.aside) > 0.02; }
  /** A bolinha na boca: quem diz onde ela está é a montagem, e por isso só depois de ela se mexer. */
  private carried(): void {
    const p = this.pet, ball = this.sprites.get('ball');
    if (!ball || !p.carrying) return;
    const m = this.rig.mouth();
    const q = Math.min(1, p.t / 0.3);
    ball.position.set(Math.round(ball.x + (m.x + p.facing * 2 - ball.x) * q), Math.round(ball.y + (m.y + 1 - ball.y) * q));
    ball.zIndex = this.order(p.z, 3);
  }
  private pets(dt: number): void {
    const p = this.pet, f = p.farness, root = this.rig.root, home = this.showing === 'home', me = this.seat(), at = me ?? p, base = home ? this.inner : this.sky.ambient;
    // Ao partir, encolhe rumo às montanhas, por trás delas.
    const parent = f > 0.35 ? this.horizon : this.yard;
    const ease = f * f * (3 - 2 * f);
    const away = (r: Container, x0: number, y0: number, z: number, aim: number, k: number) => {
      if (r.parent !== parent) parent.addChild(r);
      r.zIndex = this.order(z, 2);
      r.position.set(Math.round(x0 + (aim - x0) * ease), Math.round(-(y0 + z + ease * 52) + (parent === this.horizon ? this.world.y : 0)));
      if (k !== 1) r.scale.set(r.scale.x * k, r.scale.y * k);
    };
    const view: View = { way: f > 0 && !p.flies ? 1 : p.way, gaze: p.gaze, gone: this.gone(this.rig, at.x, at.z), pose: p.pose, facing: p.facing, mood: p.mood, act: p.act, worn: p.worn, react: p.react, life: p.life, prey: p.mouse ? Math.abs(p.mouse.x - p.x) : undefined, flush: p.flushT > 0, bite: this.bite(), expecting: p.expecting };
    this.rig.update(view, dt);
    this.puff += ((p.puffy?.to ?? 1) - this.puff) * Math.min(1, dt * 2.5);
    away(root, at.x, p.y, at.z, this.camera.x + this.w * 0.82, (1 - 0.86 * ease) * (Math.abs(this.puff - 1) < 0.01 ? 1 : this.puff));
    // Na lagoa, afunda aos poucos conforme entra, e sobe ao sair.
    const deep = p.wading ? Math.min(1, (p.x - p.shore) / 10) * Math.min(7, p.build.tall * p.life.size * 0.22) : 0;
    this.sink += (deep - this.sink) * Math.min(1, dt * 6);
    if (this.sink > 0.3) root.y += Math.round(this.sink);
    root.y -= Math.round(this.float);
    if (home) this.glass.visible = false; else { this.mirrored(view, dt); this.sipping(dt); }
    // O bichinho: um corpo escuro e uma asa clara, do tamanho de dois pixels.
    const gnat = p.gnat;
    this.gnat.clear();
    // O pássaro: duas asas abertas, que batem de vez em quando.
    const bird = p.bird;
    if (bird) { const x = Math.round(bird.x), y = -Math.round(bird.y), up = !this.calm && this.t % 3 < 0.5 ? 0 : 1, fade = Math.min(1, p.t, (15 - p.t)); this.gnat.zIndex = this.order(p.z, 6); this.gnat.rect(x - 2, y - up, 2, 1).rect(x, y, 1, 1).rect(x + 1, y - up, 2, 1).fill({ color: 0x333c57, alpha: fade }); }
    if (gnat) { this.gnat.zIndex = this.order(p.z, 6); this.gnat.rect(Math.round(gnat.x), -Math.round(gnat.y + gnat.z), 2, 1).fill(0x1a1c2c).rect(Math.round(gnat.x), -Math.round(gnat.y + gnat.z) - 1, 1, 1).fill(0xf4f4f4); }
    this.veil.y = this.reading.y = -at.z;

    // A parceira: deitada no ninho, ao lado na despedida, e atrás dele rumo ao horizonte.
    const m = p.egg?.mate, goal = p.mateGoal;
    this.mate.root.visible = !!m?.here && !home;
    if (m?.here && !home) {
      const moving = goal !== null && Math.abs(goal - m.x) > 1, leaving = p.act === 'farewell';
      const pose = moving || (leaving && p.step === 2) ? 'walk' : leaving ? (p.step === 1 ? 'hop' : 'look') : 'lie';
      // No ninho, fica de frente para quem cuida dela; na despedida, olha para o horizonte.
      const facing = moving ? (goal! > m.x ? 1 : -1) : leaving ? 1 : -1;
      this.mate.update({ way: leaving && p.step === 2 ? 1 : 0, pose, facing, mood: 'happy', act: 'rest', worn: {}, react: null, life: { stage: 'adult', element: m.element, size: m.size, rare: m.rare }, expecting: m.sex === 'f' && !(leaving && p.step > 0) }, dt);
      away(this.mate.root, m.x, 0, LANE.egg + 2, this.camera.x + this.w * 0.82 - 20, 1 - 0.86 * ease);
    }

    const born = p.act === 'farewell' && p.step > 0 && p.egg;
    this.chick.root.visible = !!born;
    if (born) {
      this.chick.update({ pose: p.step === 1 ? 'hop' : 'look', facing: 1, mood: 'happy', act: 'rest', worn: {}, react: null, life: { stage: 'baby', element: born.element, size: born.size, rare: born.rare } }, dt);
      this.chick.root.position.set(born.x, -LANE.egg);
      this.chick.root.zIndex = this.order(LANE.egg, 3);
    }
    // Ainda no ovo: só o ovo aparece.
    root.visible = !!me && !(p.unborn && (p.act === 'unborn' || p.step === 0));
    // No vão da porta, visto de fora, surge e some devagar.
    const arch = !!me && me !== p;
    if (arch) root.alpha = this.inArch = Math.min(1, this.inArch + dt / 0.8);
    else if (this.inArch) { this.inArch = 0; root.alpha = 1; }
    this.shade.clear();
    const wide = (p.build.tall / 48) * 13 * this.puff;
    // Dentro de casa ou na água, só a de contato.
    const high = (q: number) => q * 0.62 * this.puff;
    if (f < 0.3 && root.visible) this.shadow(at.x, p.y, at.z, wide, p.indoors || p.wading ? 0 : high(p.build.tall * p.life.size), 1 - f * 3);
    if (m?.here && !home && f < 0.3) this.shadow(m.x, 0, LANE.egg + 2, wide, high(p.sp.build.adult.tall) * 0.6, 1 - f * 3);
    // Cada bicho recebe a luz da hora e a das lâmpadas por perto.
    root.tint = this.lit(base, at.x, at.z);
    this.mate.root.tint = this.chick.root.tint = this.lit(this.sky.ambient, p.eggX, LANE.egg);
    this.gleam(this.rig, p.life, 0);
    if (m?.here && !home) this.gleam(this.mate, m, 2.5);
    if (born) this.gleam(this.chick, born, 6, 'baby');
    this.guests.forEach((g, i) => {
      const v = p.visitors[i];
      g.root.visible = !!v && !home;
      if (!v || home) return;
      g.update({ way: v.way, gone: this.gone(g, v.x, v.z), pose: v.pose, facing: v.facing, mood: 'happy', act: 'rest', worn: v.worn ?? {}, react: null, life: v.life }, dt);
      this.gleam(g, v.life, 4 + i * 3);
      g.root.position.set(Math.round(v.x), -Math.round(v.y + v.z));
      g.root.zIndex = this.order(v.z, 2);
      g.root.tint = this.lit(this.sky.ambient, v.x, v.z);
      this.shadow(v.x, v.y, v.z, 16, high(p.sp.build.adult.tall * v.life.size));
    });
  }

  /** Quem nasceu brilhante solta uma centelha que surge e some devagar, a cada 10 s. Com menos movimento, fica só a cor. */
  private gleam(rig: Rig, who: { rare?: Rare; size: number; stage?: Stage }, after: number, stage: Stage = who.stage ?? 'adult'): void {
    let g = this.gleams.get(rig);
    const on = who.rare === 'shiny' && !this.calm, t = (this.t + after) / 10, u = (t % 1) * 5;
    if (!on) { if (g) g.visible = false; return; }
    if (!g) { this.gleams.set(rig, (g = new Graphics())); rig.root.addChild(g); }
    g.clear();
    g.visible = u < 1;
    if (u >= 1) return;
    const n = Math.floor(t), k = Math.sin(u * Math.PI), tall = this.pet.sp.build[stage].tall * who.size, x = [-6, 5, -1, 8, -9][n % 5], y = -Math.round(tall * [0.45, 0.3, 0.6, 0.5, 0.25][n % 5]);
    g.rect(x, y, 1, 1).fill({ color: 0xf4f4f4, alpha: k }).rect(x - 1, y, 3, 1).rect(x, y - 1, 1, 3).fill({ color: 0xffffff, alpha: k * 0.5 }).rect(x - 2, y, 5, 1).rect(x, y - 2, 1, 5).fill({ color: 0xffffff, alpha: k * 0.25 });
  }
  private lights(night: number, dusk: number): void {
    const p = this.pet, g = this.glow.clear();
    const halo = (x: number, y: number, size: number, k: number, color = 0xffcd75) => { for (const [r, a] of [[48, 0.035], [40, 0.04], [32, 0.05], [24, 0.06], [15, 0.08]]) g.circle(x, y, r * size + Math.sin(this.t * 2) * 1.5).fill({ color, alpha: a * k }); };
    const shine = 0.4 + Math.max(night, this.sky.gloom * 0.6) * 0.6, color = { fire: 0xffcd75, crystal: 0x73eff7, glow: 0xa7f070 }[p.lit];
    // O cristal respira devagar.
    if (p.fire > 0) halo(p.fireX, -8 * p.hearth - LANE.fire, p.hearth, shine * (p.lit === 'crystal' ? 0.8 + 0.2 * Math.sin(this.t * 0.9) : 1), color);
    const dim = Math.max(night, this.sky.gloom), lit = Math.max(night, this.sky.gloom * 0.8);
    if (dim > 0.1) for (const o of p.yard) if (o.id === 'lantern') { const { x, z } = this.spotOf(o); halo(x, -24 - z, 0.75, lit); }
    this.eyes += Math.max(-0.04, Math.min(0.06, Number(p.peek > 0) - this.eyes));
    this.peeks.clear();
    if (this.eyes > 0.02) {
      const o = p.aim, castle = p.toy === 'castle', x = o?.x ?? 0, z = o?.z ?? 0, y = (castle ? 8 : 6) + z, open = this.t % 2.6 > 0.18 ? 2 : 1;
      this.peeks.zIndex = this.order(z, 1);
      for (const s of [-2, 1]) this.peeks.rect(x + s, -y, 1, open).fill({ color: 0xffcd75, alpha: this.eyes });
    }
    const lamp = p.den ? p.sp.dens[p.den - 1].light : null, late = Math.max(night, this.sky.gloom * 0.8);
    if (lamp && late > 0.1) halo(BED_X + 2 + lamp.x, -lamp.y - LANE.den, lamp.size, late, lamp.color);
    // As luzes do varal acendem ao escurecer, sem piscar.
    if (dim > 0.1) for (const o of p.yard) if (o.id === 'lights') {
      const k = lit, { x: mid, z } = this.spotOf(o), x0 = Math.round(mid) - 63;
      [0xb13e53, 0xffcd75, 0x73eff7, 0xa7f070, 0xef7d57].forEach((color, i) => { for (let j = i; j < 9; j += 5) { const x = 14 + j * 12, y = -44 - z + Math.round(Math.sin(((x - 4) / 118) * Math.PI) * 11); for (const [r, a] of [[9, 0.07], [5, 0.14]]) g.circle(x0 + x + 1, y + 3, r).fill({ color, alpha: a * k }); } });
    }
    // A água da fonte cai em dois arcos. Com menos movimento ou no gelo, fica quieta.
    this.spray.clear();
    const jet = p.yard.find((o) => o.id === 'fountain');
    if (jet) this.spray.zIndex = this.order(this.spotOf(jet).z, 1);
    if (jet && !p.iced) for (let i = 0; i < 8; i++) {
      const q = this.calm ? (i % 4) / 4 : (this.t * 0.9 + (i % 4) / 4) % 1, side = i < 4 ? -1 : 1;
      const { x, z } = this.spotOf(jet);
      this.spray.rect(Math.round(x + side * q * 11), Math.round(-26 - z - 14 * q * (1 - q) * 2 + q * 16), 1, 2).fill({ color: i % 2 ? 0x73eff7 : 0xf4f4f4, alpha: 0.9 });
    }
    // Vaga-lumes: no verão, ao anoitecer, e sempre para quem faz cogumelos de luz. Acendem e apagam bem devagar.
    const warm = this.seasons.now === 'summer' ? this.seasons.k : this.seasons.from === 'summer' ? 1 - this.seasons.k : 0, dry = p.raining || p.pack > 0.1 ? 0 : 1;
    const flies = Math.max(night > 0.5 && p.variant.night === 'glow' ? 1 : 0, warm * dry * Math.max(night, Math.min(1, dusk * 1.2)));
    const lead = p.firefly;
    if (lead) { const x = Math.round(lead.x), y = -Math.round(lead.y + lead.z), k = 0.55 + 0.45 * Math.sin(this.t * 0.9); g.circle(x, y, 5).fill({ color: 0xa7f070, alpha: 0.18 * k }).circle(x, y, 2.5).fill({ color: 0xa7f070, alpha: 0.3 * k }).rect(x, y, 1, 1).fill(0xffcd75); }
    if (flies > 0.05) for (let i = 0; i < 6; i++) {
      const a = flies * Math.max(0, Math.sin(this.t * 0.7 + i * 1.9));
      const fx = this.camera.x + ((i * 47 + Math.sin(this.t * 0.23 + i) * 18 + 30) % this.w), fy = -16 - i * 6 - Math.sin(this.t * 0.4 + i * 2) * 7;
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
    const book = this.show('book', 'thing/book', p.focus ? { x, y, z: p.z } : null, 1, `cover:${p.decor.book ?? ''}`, 'front');
    const holder = this.show('candle', 'thing/candle', p.focus && this.dim > 0.01 ? { x: cx, y: -1, z: p.z } : null);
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
    this.sky.dome = { x, y: -p.z, rx: rx + 2, ry: ry + 2 };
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
  /** Largura da caminha agora, em pixels. */
  private bedW = 0;
  /** Onde o tesouro está agora: anda aos poucos quando a caminha cresce. */
  private goldX = 0;
  /** Na nuvem, ele e a caminha flutuam juntos, bem devagar. */
  private get float(): number { const p = this.pet; return p.decor.bed === 'bed-cloud' && p.asleep && !this.calm ? 1 + Math.sin(this.t * 0.9) : 0; }
  /** O capim em pé: balança com o vento, se abre quando ele passa, some sob os objetos e baixa com a neve. */
  private bent: number[] = [];
  private blades(dt: number): void {
    const p = this.pet, wind = this.sky.amount.wind, left = 74, wide = p.shore - 10 - left, low = 1 - 0.55 * Math.min(1, p.pack);
    const one = (i: number, id: string, x: number, z: number) => {
      // Cada tufo muda no seu dia. Na primavera, boa parte dá flor.
      const own = turned(this.seasons, i);
      if (own === 'spring' && id !== 'stone' && id !== 'reed' && i % 5 < 2) id = 'daisy';
      const under = p.yard.some((o) => { const at = this.spotOf(o), [w, d] = itemById(o.id)?.base ?? [16, 8]; return Math.abs(at.x - x) < w / 2 + 2 && Math.abs(at.z - z) < d / 2 + 2; });
      const s = this.show(`blade${i}`, `blades/${id}`, under ? null : { x, y: -1, z }, 1, id === 'stone' || own === 'summer' ? '' : `season:grass-${own}`, 'home');
      if (!s || id === 'stone') return;
      // Quem passa por dentro o empurra para o lado, e ele volta aos poucos.
      const dx = x - p.x, wideAs = p.reach * 0.7, near = p.y < 4 && Math.abs(z - p.z) < 5 && Math.abs(dx) < wideAs ? (dx < 0 ? -1 : 1) * (1 - Math.abs(dx) / wideAs) : 0;
      this.bent[i] = (this.bent[i] ?? 0) + (near - (this.bent[i] ?? 0)) * Math.min(1, dt * 6);
      const bend = this.bent[i], sway = this.calm ? 0 : Math.sin(this.t * (0.9 + wind * 1.8) + x * 0.09) * (0.05 + 0.2 * wind) + wind * 0.14;
      s.skew.x = -(sway + bend * 0.7);
      s.scale.y = low * (1 - Math.abs(bend) * 0.35);
    };
    GRASS.forEach((g, i) => one(i, g.id, Math.round(left + g.f * wide), g.z));
    // Os montinhos do outono: baixam quando ele se joga neles, e o vento os refaz.
    PILES.forEach(([, z], i) => {
      const x = pileX(p, i), on = turned(this.seasons, i * 3 + 1) === 'autumn' && p.pack < 0.3 && !p.yard.some((o) => { const at = this.spotOf(o), [w, d] = itemById(o.id)?.base ?? [16, 8]; return Math.abs(at.x - x) < w / 2 + 8 && Math.abs(at.z - z) < d / 2 + 3; });
      const s = this.show(`pile${i}`, 'blades/pile', on ? { x, y: -1, z } : null, 1, '', 'home');
      s?.scale.set(1 + (p.pile === i ? 0.2 * p.kicked : 0), 1 - (p.pile === i ? 0.55 * p.kicked : 0));
    });
    REEDS.forEach(([dx, z], i) => one(GRASS.length + i, 'reed', p.shore + Math.round(z * 0.3) + dx - 6, z));
  }
  /** Quem está mais ao fundo é desenhado antes. */
  private order(z: number, over = 0): number { return -Math.round(z) * 10 + over; }
  /** Onde a água começa em cada fileira: a margem se inclina com a distância e é um pouco irregular. */
  private edge(z: number): number { return this.pet.shore + Math.round(z * 0.3 + Math.sin(z * 1.3) * 1.2); }
  /** A lagoa vista de cima, em perspectiva, e em corte na frente. O fixo só se redesenha quando congela ou descongela. */
  private lake(boat: { x: number; z: number } | null): void {
    const p = this.pet, x0 = p.shore, is = `${p.iced} ${x0}`, wide = 400, edge = (z: number) => this.edge(z);
    if (is !== this.pondIs) {
      this.pondIs = is;
      const g = this.pond.clear(), s = this.sand.clear(), glass = this.glassMask.clear(), dot = (x: number, z: number) => ((x * 7 + z * 13) % 4) / 4;
      for (let z = 0; z <= DEEP; z++) {
        const x = edge(z), far = z / DEEP;
        glass.rect(x + 1, -z, wide, 1).fill(0xffffff);
        // A areia: seca e clara junto à grama, molhada e escura junto à água.
        for (let i = -7; i <= 0; i++) if (i > -5 || dot(x + i, z) < 0.5) s.rect(x + i, -z, 1, 1).fill(i > -2 ? 0xc48a57 : dot(x + i, z * 3) < 0.25 ? 0xef9f5c : 0xffcd75);
        if (p.iced) { g.rect(x + 1, -z, wide, 1).fill(z % 7 < 2 ? 0xf4f4f4 : 0x73eff7); continue; }
        // Rasa na beira, funda no meio, e mais escura ao longe: cada faixa se desfaz em pontos na seguinte.
        g.rect(x + 1, -z, wide, 1).fill(far > 0.93 ? 0x29366f : far > 0.62 ? 0x3b5dc9 : 0x3e7ae0);
        for (const [to, color] of [[26, 0x41a6f6], [9, 0x5accf6], [3, 0x9cf0f6]] as const) {
          const long = Math.round(to * (1 - far * 0.55));
          g.rect(x + 1, -z, long, 1).fill(color);
          for (let i = 0; i < 5; i++) if (dot(x + i * 3, z) < 0.5) g.rect(x + 1 + long + i, -z, 1, 1).fill(color);
        }
      }
      // Pedrinhas na areia.
      for (const [z, off, w] of [[4, -4, 2], [15, -6, 3], [22, -3, 2], [31, -5, 2], [37, -4, 3]]) s.rect(edge(z) + off, -z - 1, w, 2).fill(0x566c86).rect(edge(z) + off, -z - 1, w, 1).fill(0x94b0c2);
      // O corte: a areia desce com a margem, e a água escurece com a profundidade.
      for (let y = 1; y < 40; y++) { const x = x0 + Math.min(22, Math.round(y * 1.5)); g.rect(x, y, wide, 1).fill(p.iced && y < 3 ? 0x41a6f6 : y < 3 ? 0x3e7ae0 : y < 6 ? 0x3b5dc9 : y < 10 ? 0x324a9c : 0x29366f); s.rect(x - 5, y, 5, 1).fill(y < 2 ? 0xffcd75 : 0xc48a57).rect(x - 1, y, 1, 1).fill(0x8a5a4a); }
    }
    this.hull.visible = !!boat && !p.iced;
    if (boat && !p.iced) { const a = artDef('home/boat'); this.hull.texture = tex('home/boat'); this.hull.anchor.set(a.ox, a.oy); this.hull.scale.y = -0.8; this.hull.tint = 0x7fa8e8; this.hull.position.set(Math.round(boat.x) + (this.calm ? 0 : Math.round(Math.sin(this.t * 1.1 + 1))), -Math.round(boat.z) + 1); }
    // A água toma a cor da hora, e a areia some sob a neve.
    this.pond.tint = this.sky.ground;
    this.sand.tint = this.sky.ground;
    this.sand.alpha = 1 - 0.8 * Math.min(1, p.pack);
    this.shine();
    // A água na frente do casco e do corpo de quem toma banho.
    const w = this.wave.clear(), blue = p.iced ? 0x73eff7 : 0x3e7ae0;
    this.wave.tint = this.sky.ground;
    if (this.sink > 0.3) { const y = -Math.round(p.z), s = Math.round(this.sink); w.zIndex = this.order(p.z, 5); w.rect(Math.max(x0 + 4, Math.round(p.x - 40)), y + 1, 90, s + 3).fill({ color: blue, alpha: 0.9 }).rect(Math.max(x0 + 4, Math.round(p.x - 40)), y, 90, 1).fill({ color: 0x73eff7, alpha: 0.7 }); }
    else if (boat !== null) { w.zIndex = this.order(boat.z, 5); w.rect(boat.x - 17, -boat.z + 1, 34, 3).fill(blue).rect(boat.x - 15, -boat.z, 30, 1).fill(0x73eff7); }
  }
  /** Onde há luz acesa agora, e quanta. */
  private findLamps(night: number): void {
    const p = this.pet, dim = Math.max(night, this.sky.gloom * 0.8), list = this.lamps = [] as Scene['lamps'], g = this.pools.clear();
    if (p.fire > 0) list.push({ x: p.fireX, z: LANE.fire, r: 62 * p.hearth, k: (0.35 + 0.65 * dim) * Math.min(1, p.fire / 20, (BAL.campfireFor - p.fire) / 3), color: { fire: 0xffcd75, crystal: 0x73eff7, glow: 0xa7f070 }[p.lit] });
    if (dim > 0.05) {
      for (const o of p.yard) {
        const { x, z } = this.spotOf(o);
        if (o.id === 'lantern') list.push({ x, z, r: 44, k: dim, color: 0xffcd75 });
        // O varal clareia menos, mas por toda a extensão dele.
        if (o.id === 'lights') for (const off of [-40, 0, 40]) list.push({ x: x + off, z: z - 6, r: 34, k: dim * 0.55, color: 0xffcd75 });
      }
      const lamp = p.den ? p.sp.dens[p.den - 1].light : null;
      if (lamp) list.push({ x: BED_X + 2 + lamp.x, z: LANE.den - 6, r: 46 * lamp.size, k: dim * 0.8, color: lamp.color });
    }
    // A luz no chão: círculos achatados, um dentro do outro.
    for (const l of list) for (const [k, a] of [[1, 0.05], [0.72, 0.06], [0.46, 0.08]]) g.ellipse(l.x, -l.z, l.r * k, l.r * k * 0.34).fill({ color: l.color, alpha: a * l.k });
  }
  /** A cor de algo naquele ponto: a da hora, mais clara e quente perto de uma luz. */
  private lit(base: number, x: number, z: number): number {
    let k = 0;
    for (const l of this.lamps) k = Math.max(k, l.k * (1 - Math.hypot(x - l.x, (z - l.z) * 1.6) / l.r));
    if (k <= 0.01) return base;
    k *= 0.8;
    const one = (s: number, to: number) => { const v = (base >> s) & 255; return Math.round(v + (Math.max(v, to) - v) * k) << s; };
    return one(16, 255) | one(8, 238) | one(0, 205);
  }
  /** A sombra de um objeto: o desenho dele, escuro, virado e deitado para a frente, do lado oposto ao do sol. */
  private cast(key: string, id: string, x: number, z: number): void {
    const name = `${key}-sombra`, r = this.sky.rays;
    let s = this.sprites.get(name);
    if (!s) { s = new Sprite(); this.sprites.set(name, s); this.casts.addChild(s); }
    s.visible = r.alpha > 0.01;
    const a = artDef(id);
    s.texture = tex(id);
    s.anchor.set(a.ox, a.oy);
    s.tint = r.color;
    s.alpha = r.alpha;
    s.position.set(Math.round(x), -Math.round(z));
    s.skew.x = Math.atan2(r.dx, r.dy);
    s.scale.y = -Math.hypot(r.dx, r.dy);
  }
  /** A sombra de um bicho: uma mancha que se alonga com o sol baixo e se afasta dele quando ele voa. `k` é o quanto resta dela. */
  private shadow(x: number, y: number, z: number, wide: number, tall: number, k = 1): void {
    const g = this.shade, r = this.sky.rays, bx = Math.round(x + y * r.dx), by = -Math.round(z - y * r.dy), w = Math.max(4, wide - y * 0.2);
    // A de contato existe sempre: é ela que prende as patas ao chão.
    g.ellipse(Math.round(x), -Math.round(z), w, 2).fill({ color: 0x1a1c2c, alpha: 0.2 * k * Math.max(0.25, 1 - y / 40) });
    if (r.alpha < 0.02 || this.showing === 'home') return;
    const tx = tall * r.dx, ty = tall * r.dy, pts: number[] = [];
    for (let i = 0; i <= 8; i++) { const q = Math.PI + (i / 8) * Math.PI; pts.push(bx + Math.cos(q) * w, by + Math.sin(q) * 2); }
    for (let i = 0; i <= 8; i++) { const q = (i / 8) * Math.PI; pts.push(bx + tx + Math.cos(q) * w * 0.62, by + ty + Math.sin(q) * 3); }
    g.poly(pts).fill({ color: r.color, alpha: r.alpha * k * Math.max(0.4, 1 - y / 80) });
  }
  /** O que vive na água: a espuma na beira, os reflexos que andam, a trilha de luz do sol ou da lua. Em passos lentos, nunca piscando. */
  private shine(): void {
    const p = this.pet, g = this.glints.clear(), t = this.calm ? 0 : this.t, x0 = p.shore;
    // Fora da vista, não se desenha nada.
    if (p.iced || this.camera.x + this.w < x0 - 4) return;
    // A espuma vai e volta um pixel, devagar.
    for (let z = 1; z <= DEEP - 2; z += 1) { const lap = Math.sin(t * 0.7 + z * 0.35); if ((z * 5) % 7 < 4) g.rect(this.edge(z) + 1 + Math.round(lap), -z, 2, 1).fill({ color: 0xf4f4f4, alpha: 0.55 }); }
    for (let i = 0; i < 15; i++) {
      const z = 2 + ((i * 17) % (DEEP - 6)), long = z > DEEP * 0.6 ? 4 : 7, x = this.edge(z) + 12 + ((i * 29 + Math.floor(t * (0.5 + (i % 3) * 0.2))) % 130), k = 0.5 + 0.5 * Math.sin(t * 0.5 + i * 1.9);
      g.rect(x, -z, long, 1).fill({ color: 0x9cf0f6, alpha: 0.2 + 0.4 * k });
    }
    // A trilha: riscos embaixo do astro, mais largos perto de nós.
    const star = this.sky.star;
    if (star && star.k > 0.05) for (let z = 3; z < DEEP - 1; z += 3) {
      const x = Math.round(star.x + this.sky.cam + Math.sin(t * 0.6 + z) * 1.6), w = Math.round(3 + (1 - z / DEEP) * 9);
      if (x - w / 2 > this.edge(z) + 3) g.rect(x - (w >> 1), -z, w, 1).fill({ color: star.color, alpha: star.k * (0.35 + 0.25 * Math.sin(t * 0.8 + z * 1.7)) });
    }
    // Chovendo, cada gota abre um anel.
    if (this.sky.amount.rain > 0.1) for (let i = 0; i < 9 * this.sky.amount.rain; i++) { const q = (t * 0.9 + i * 0.37) % 1, z = 2 + ((i * 23) % (DEEP - 6)); const x = x0 + 22 + ((i * 41) % 120), w = Math.round(1 + q * 5); g.rect(x - w, -z, 2, 1).rect(x + w - 1, -z, 2, 1).rect(x - (w >> 1), -z - 1, w, 1).fill({ color: 0xf4f4f4, alpha: (1 - q) * 0.45 }); }
  }
  /** Quem está na margem se vê na água: a própria montagem, virada para baixo, só onde há água. Longe dela, não custa nada. */
  private mirrored(view: View, dt: number): void {
    const p = this.pet, near = p.x > p.shore - 70 && p.y < 30 && !p.iced && !p.wading && p.farness === 0 && this.rig.root.visible;
    this.glass.visible = near;
    if (!near) return;
    const r = this.twin.root;
    this.twin.update({ ...view, bite: view.bite ?? null }, dt);
    // Ondula em passos de um pixel.
    r.position.set(this.rig.root.x + (this.calm ? 0 : Math.round(Math.sin(this.t * 1.1))), this.rig.root.y);
    this.glass.position.y = -Math.round(p.z) * (1 + SQUASH) + 1;
    r.tint = 0xb4d0ff;
  }
  private show(key: string, id: string, at: At | null, flip = 1, el = '', layer: Layer = 'thing'): Sprite | null {
    let s = this.sprites.get(key);
    if (!at) { if (s) s.visible = false; return null; }
    if (!s) { s = new Sprite(); this.sprites.set(key, s); (layer === 'front' ? this.front : layer === 'flat' ? this.flat : this.yard).addChild(s); }
    const a = artDef(id), z = at.z ?? 0;
    s.texture = tex(id, el);
    s.anchor.set(a.ox, a.oy);
    s.visible = true;
    s.scale.x = flip;
    if (layer === 'home' || layer === 'flat') s.tint = this.lit(this.sky.ground, at.x, z);
    s.zIndex = this.order(z, at.over);
    s.position.set(Math.round(at.x), -Math.round(at.y + z));
    return s;
  }

  private particles(dt: number): void {
    for (const f of this.pet.fx.splice(0)) if (this.pet.where === this.showing && (!this.calm || KEPT.has(f.kind))) this.spawn(f);
    this.bits = this.bits.filter((b) => {
      b.life -= dt;
      b.vy += b.g * dt;
      b.s.x += b.vx * dt;
      b.s.y += b.vy * dt;
      const left = Math.max(0, b.life / b.max);
      b.s.y = Math.min(-b.z, b.s.y);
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
    s.position.set(f.x, -f.y - f.z);
    const r = Math.random() - 0.5, face = this.pet.facing;
    const [vx, vy, g, life] = ({
      leaf: [r * 40, -20, 46, 1.1], heart: [r * 8, -12, 0, 1.6], smoke: [face * 13 + r * 6, -8, 0, 1.7], zzz: [5, -7, 0, 2.6], crumb: [r * 50, -30, 160, 0.6], drop: [r * 34, -32, 160, 0.5], spark: [r * 60, -30, 60, 0.7],
      rune: [r * 4, -7, 0, 3.2], dirt: [r * 40, -34, 150, 0.6], flake: [r * 40, -24, 90, 0.8], chip: [r * 50, -28, 170, 0.6],
    } as Partial<Record<FxKind, number[]>>)[kind]!;
    this.bits.push({ s, z: f.z, kind, vx: f.vx ?? vx, vy: f.vy !== undefined ? -f.vy : vy, g, life, max: life });
    this.front.addChild(s);
  }
}
