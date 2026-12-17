import { Application, Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import { BED_X, type Body, type Fx, type FxKind, type Pet } from '../core/pet';
import { SPOT_AT } from '../core/shop';
import { seasonOf, type Sky } from '../core/sky';
import { RIGS, type Rig } from '../species/rigs';
import { artDef } from './manifest';
import { tex } from './textures';

/** Altura do chão com a barra escondida. */
const FLOOR = 13;
/** Altura da cena em pixels do jogo; a ampliação se ajusta a ela. */
const HEIGHT = 100;
interface Bit { s: Container; kind: FxKind; vx: number; vy: number; g: number; life: number; max: number; }
const BREATHS = new Set<FxKind>(['flame', 'frost', 'dust', 'zap']);
/** Efeitos que contam algo, e por isso aparecem também com menos movimento. */
const KEPT = new Set<FxKind>([...BREATHS, 'heart', 'zzz']);
type Amount = 'snow' | 'rain' | 'bloom' | 'cloud' | 'wind' | 'fog' | 'rainbow';
/** Quanto de cada coisa há em cada tempo. */
const SKY: Record<Sky, Partial<Record<Amount, number>>> = {
  clear: {}, cloudy: { cloud: 0.5 }, drizzle: { cloud: 0.6, rain: 0.3 }, rain: { cloud: 1, rain: 0.75 }, storm: { cloud: 1, rain: 1 }, wind: { wind: 1 }, fog: { fog: 1, cloud: 0.2 },
};
/** Cada período de foco é um livro de capa diferente. */
const COVERS = [0xffffff, 0xa8ccff, 0xb8f0b0, 0xffd08a, 0xe2b8ff];
const RAINBOW = [0xb13e53, 0xef7d57, 0xffcd75, 0x38b764, 0x41a6f6, 0x3b5dc9];

/** Quanto há de noite e de crepúsculo em cada hora (0 a 1). */
export function light(h: number): { night: number; dusk: number } {
  const bell = (c: number, w: number) => Math.max(0, 1 - Math.abs(h - c) / w);
  const night = h >= 18.5 ? h - 18.5 : h < 5.5 ? 1 : h < 6.5 ? 6.5 - h : 0;
  return { night: Math.min(1, night), dusk: Math.min(1, 1.4 * Math.max(bell(6.4, 1.1), bell(18, 1.4))) };
}
/** Tom das montanhas no verão, outono, inverno e primavera. */
const TINTS = [[255, 255, 255], [255, 225, 190], [225, 232, 255], [240, 255, 225]];

/** Desenha o Pet. Só lê o estado dele; nunca muda as regras. */
export class Scene {
  private night = new TilingSprite({ texture: tex('bg/sky-night') });
  private dusk = new TilingSprite({ texture: tex('bg/sky-dusk') });
  private day = new TilingSprite({ texture: tex('bg/sky-day') });
  private clouds = new Graphics();
  private far = new Graphics();
  private horizon = new Container();
  private hills = new TilingSprite({ texture: tex('bg/hills') });
  private ground = new TilingSprite({ texture: tex('bg/ground') });
  private soil = new Graphics();
  private world = new Container();
  private backs = new Container();
  private glow = new Graphics();
  private things = new Container();
  private shade = new Graphics();
  private reading = new Graphics();
  private front = new Container();
  private air = new Graphics();
  private rig: Rig;
  private chick: Rig;
  private guests: Rig[];
  private sprites = new Map<string, Sprite>();
  private bits: Bit[] = [];
  private t = 0;
  private w = 210;
  private h = 95;
  private floor = FLOOR;
  private puff = 1;
  /** Intensidade de cada clima, que chega e vai embora aos poucos. */
  private amount: Record<Amount, number> = { snow: 0, rain: 0, bloom: 0, cloud: 0, wind: 0, fog: 0, rainbow: 0 };
  private bolt: { pts: number[]; t: number } | null = null;
  private nextBolt = 5;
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
    this.guests = [new Kind(calm), new Kind(calm)];
    this.calm = calm;
    app.stage.addChild(this.day, this.dusk, this.night, this.clouds, this.far, this.horizon, this.hills, this.soil, this.ground, this.world, this.air);
    this.world.addChild(this.backs, this.glow, this.things, this.shade, ...this.guests.map((g) => g.root), this.chick.root, this.rig.root, this.front, this.reading);
    this.soil.rect(0, 0, 4000, 60).fill(0x5d275d);
  }
  set calm(v: boolean) { this.isCalm = v; for (const r of [this.rig, this.chick, ...this.guests]) r.calm = v; }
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
    for (const s of [this.day, this.dusk, this.night]) { s.width = this.w; s.height = this.h; }
    this.hills.width = this.ground.width = this.w;
    this.hills.height = 48;
    this.ground.height = 20;
    this.place();
  }
  private place(): void {
    const y = Math.round(this.h - this.floor);
    for (const s of [this.day, this.dusk, this.night]) s.tilePosition.y = Math.min(0, this.h - FLOOR - 100);
    this.hills.y = y - 41;
    this.ground.y = y - 3;
    this.soil.y = y + 10;
    this.world.y = y;
    this.pet.headroom = y;
  }

  /** Da posição na caixa para a cena. `y` é a altura acima do chão. */
  toWorld(cssX: number, cssY: number): { x: number; y: number } { return { x: cssX / this.scale, y: this.world.y - cssY / this.scale }; }
  /** O que há neste ponto. */
  at(cssX: number, cssY: number): 'pet' | 'egg' | null {
    const { x, y } = this.toWorld(cssX, cssY), p = this.pet, tall = p.build.tall;
    if (p.egg && p.act !== 'farewell' && Math.abs(x - p.egg.x) < 11 && y > -4 && y < 26) return 'egg';
    return Math.abs(x - p.x) < p.build.reach * 1.3 && y > p.y - 4 && y < p.y + tall ? 'pet' : null;
  }

  update(dt: number): void {
    this.t += dt;
    const now = new Date(), month = this.month ?? now.getMonth(), { night, dusk } = light(this.hour ?? now.getHours() + now.getMinutes() / 60);
    const goal = this.barHeight ? Math.max(FLOOR, this.barHeight / this.scale + 3) : FLOOR;
    if (Math.abs(goal - this.floor) > 0.2) { this.floor += (goal - this.floor) * (this.calm ? 1 : Math.min(1, dt * 9)); this.place(); }
    this.weatherAmounts(dt);

    const gray = this.amount.cloud * 0.42, [sr, sg, sb] = TINTS[seasonOf(month)];
    this.dusk.alpha = dusk;
    this.night.alpha = night;
    this.clouds.clear();
    if (gray > 0) this.clouds.rect(0, 0, this.w, this.h).fill({ color: 0x333c57, alpha: gray });
    const tone = (full: number, a: number, b: number) => Math.round((full - (full - a) * night - (full - b) * dusk * (1 - night)) * (1 - gray * 0.4));
    this.hills.tint = (tone(sr, 105, 235) << 16) | (tone(sg, 110, 175) << 8) | tone(sb, 165, 175);
    this.ground.tint = this.soil.tint = this.backs.tint = (tone(255, 150, 255) << 16) | (tone(255, 155, 215) << 8) | tone(255, 205, 205);
    if (!this.calm) this.day.tilePosition.x = Math.round(this.t * 0.6);

    this.furniture(dt);
    this.pets(dt);
    this.lights(night);
    this.book(night);
    this.particles(dt);
    this.climate(dt, night);
  }

  /** Junta o tempo lá fora com o que o sopro trouxe. */
  private weatherAmounts(dt: number): void {
    const p = this.pet, want: Record<Amount, number> = { snow: 0, rain: 0, bloom: 0, cloud: 0, wind: 0, fog: 0, rainbow: p.rainbowT > 0 ? 1 : 0, ...SKY[p.sky] };
    if (p.weather) { want[p.weather.kind] = 1; if (p.weather.kind === 'rain') want.cloud = 1; }
    for (const k of Object.keys(want) as Amount[]) this.amount[k] += Math.max(-dt / 8, Math.min(dt / 5, want[k] - this.amount[k]));
  }

  private furniture(dt: number): void {
    const p = this.pet, e = p.egg, { back, side, floor } = p.decor, at = (s: keyof typeof SPOT_AT) => Math.round(this.w * SPOT_AT[s]);
    this.show('rug', 'home/rug', floor === 'rug' ? { x: at('floor'), y: -4 } : null, 1, '', this.backs);
    this.show('tree', 'home/tree', back === 'tree' ? { x: at('back'), y: -1 } : null, 1, '', this.backs);
    this.show('pole', 'home/windmill', back === 'windmill' ? { x: at('back'), y: -1 } : null, 1, '', this.backs);
    const blades = this.show('blades', 'home/blades', back === 'windmill' ? { x: at('back'), y: 46 } : null, 1, '', this.backs);
    if (blades) { blades.anchor.set(0.5); blades.rotation += dt * (this.calm ? 0.15 : 0.5 + this.amount.wind * 3 + this.amount.rain); }
    this.show('rock', 'home/rock', side === 'rock' ? { x: at('side'), y: -2 } : null, 1, '', this.backs);
    this.show('lantern', 'home/lantern', side === 'lantern' ? { x: at('side'), y: -1 } : null, 1, '', this.backs);

    this.show('bed', 'thing/bed', { x: BED_X, y: -3 });
    this.show('hoard', `thing/hoard-${Math.max(1, p.hoard)}`, p.hoard ? { x: p.hoardX, y: -2 } : null);
    this.show('bowl', p.bowl > 0 ? 'thing/bowl-full' : 'thing/bowl-empty', { x: p.bowlX, y: -1 });
    const lit = p.fire > 0, wood = lit || (p.act === 'campfire' && p.step === 1);
    this.show('logs', wood ? 'thing/logs' : 'thing/ashes', wood || p.ashes ? { x: p.fireX, y: -2 } : null);
    const flame = this.show('fire', `thing/fire-${1 + (Math.floor(this.t * (this.calm ? 3 : 7)) % 3)}`, lit ? { x: p.fireX, y: 2 } : null);
    if (flame) flame.scale.y = Math.min(1, p.fire / 40 + 0.3);
    for (let i = 0; i < 7; i++) {
      const s = this.show(`flower${i}`, 'thing/flower', this.amount.bloom > 0.02 ? { x: 14 + ((i * 61 + 23) % Math.max(40, this.w - 28)), y: -1 - (i % 3) } : null);
      if (s) s.scale.set(Math.min(1, Math.max(0, this.amount.bloom * 1.6 - i * 0.09)));
    }
    const hatched = p.act === 'farewell' && p.step > 0;
    const egg = this.show('egg', p.eggReady ? 'thing/egg-cracked' : 'thing/egg', e && !hatched ? { x: e.x, y: -2 } : null, 1, e ? `${p.sp.id}:${e.element}` : '');
    // Mexe de vez em quando; perto de abrir, mais.
    if (egg) egg.rotation = !this.calm && this.t % (p.eggReady ? 2.5 : 9) < 0.6 ? Math.sin(this.t * 22) * 0.09 : 0;
    const m = p.mouse;
    this.show('mouse', Math.floor(this.t * 9) % 2 ? 'thing/mouse-1' : 'thing/mouse-2', m, m && m.vx < 0 ? -1 : 1);
    const ball = this.show('ball', 'thing/ball', p.ball && { x: p.ball.x, y: p.ball.y + 6 });
    if (ball && p.ball) ball.rotation += (p.ball.vx * dt) / 6;
    this.show('meat', p.meat?.cooked ? 'thing/meat' : 'thing/meat-raw', p.meat);
    this.show('treat', `treat/${p.treat || 'chili'}`, p.act === 'treat' && p.step === 0 && p.t < 1.5 ? { x: p.x + p.facing * (p.reach + 2), y: 3 } : null);
    for (let i = 0; i < 8; i++) this.show(`coin${i}`, 'thing/coin', p.drops[i] ?? null);
    this.show('bug', Math.floor(this.t * (this.calm ? 3 : 8)) % 2 ? 'thing/bug-1' : 'thing/bug-2', p.bug, 1, '', this.front);
  }

  private pets(dt: number): void {
    const p = this.pet, f = p.farness, root = this.rig.root;
    // Ao partir, encolhe rumo às montanhas, por trás delas.
    const parent = f > 0.35 ? this.horizon : this.world;
    if (root.parent !== parent) parent.addChildAt(root, parent === this.world ? this.world.getChildIndex(this.front) : 0);
    this.rig.update({ pose: p.pose, facing: p.facing, mood: p.mood, act: p.act, worn: p.worn, react: p.react, life: p.life, prey: p.mouse ? Math.abs(p.mouse.x - p.x) : undefined, trickOk: p.trickOk, flush: p.flushT > 0 }, dt);
    const ease = f * f * (3 - 2 * f), x = p.x + (this.w * 0.82 - p.x) * ease, y = p.y + ease * 52;
    root.position.set(Math.round(x), Math.round(-y + (parent === this.horizon ? this.world.y : 0)));
    this.puff += ((p.puffy?.to ?? 1) - this.puff) * Math.min(1, dt * 2.5);
    const far = (1 - 0.86 * ease) * (Math.abs(this.puff - 1) < 0.01 ? 1 : this.puff);
    if (far !== 1) root.scale.set(root.scale.x * far, root.scale.y * far);

    const born = p.act === 'farewell' && p.step > 0 && p.egg;
    this.chick.root.visible = !!born;
    if (born) {
      this.chick.update({ pose: p.step === 1 ? 'hop' : 'look', facing: 1, mood: 'happy', act: 'rest', worn: {}, react: null, life: { stage: 'baby', element: born.element, size: born.size } }, dt);
      this.chick.root.position.set(born.x, 0);
    }
    this.shade.clear();
    const wide = (p.build.tall / 48) * 13 * this.puff;
    if (f < 0.3) this.shade.ellipse(Math.round(p.x), 0, Math.max(4, wide - p.y * 0.2), 2).fill({ color: 0x1a1c2c, alpha: 0.3 * (1 - f * 3) });
    this.guests.forEach((g, i) => {
      const v = p.visitors[i];
      g.root.visible = !!v;
      if (!v) return;
      g.update({ pose: v.pose, facing: v.facing, mood: 'happy', act: 'rest', worn: {}, react: null, life: v.life }, dt);
      g.root.position.set(Math.round(v.x), -Math.round(v.y));
      if (v.y < 20) this.shade.ellipse(Math.round(v.x), 0, 16, 2).fill({ color: 0x1a1c2c, alpha: 0.25 });
    });
  }

  private lights(night: number): void {
    const p = this.pet, g = this.glow.clear();
    const halo = (x: number, y: number, size: number, k: number) => { for (const [r, a] of [[48, 0.035], [40, 0.04], [32, 0.05], [24, 0.06], [15, 0.08]]) g.circle(x, y, r * size + Math.sin(this.t * 2) * 1.5).fill({ color: 0xffcd75, alpha: a * k }); };
    if (p.fire > 0) halo(p.fireX, -8, 1, 0.4 + night * 0.6);
    if (p.decor.side === 'lantern' && night > 0.1) halo(Math.round(this.w * SPOT_AT.side), -24, 0.75, night);
    // Vaga-lumes fazem companhia à noite a quem não acende fogueira.
    if (night > 0.5 && !p.cooks) for (let i = 0; i < 6; i++) {
      const a = Math.max(0, Math.sin(this.t * 0.7 + i * 1.9));
      const fx = (i * 47 + Math.sin(this.t * 0.23 + i) * 18 + 30) % this.w, fy = -16 - i * 6 - Math.sin(this.t * 0.4 + i * 2) * 7;
      g.circle(fx, fy, 3).fill({ color: 0xa7f070, alpha: a * 0.18 }).rect(Math.round(fx), Math.round(fy), 1, 1).fill({ color: 0xffcd75, alpha: a });
    }
  }

  /** O livro que flutua e a vela que mostra quanto falta do foco. */
  private book(night: number): void {
    const p = this.pet, g = this.reading.clear(), here = p.act === 'read' && p.step === 1;
    const x = p.readX + p.reach + 12, bob = this.calm ? 0 : Math.sin(this.t * 1.3) * 1.5, y = Math.round(here ? 22 + bob : 10), cx = x + 27;
    const book = this.show('book', 'thing/book', p.focus ? { x, y } : null, 1, '', this.front);
    this.show('candle', 'thing/candle', p.focus ? { x: cx, y: -1 } : null);
    if (!p.focus || !book) return;
    book.tint = COVERS[p.focus.book % COVERS.length];
    const left = 1 - p.focusPart, wax = 2 + Math.round(17 * left), f = Math.floor(this.t * (this.calm ? 2 : 6)) % 2;
    for (const [r, a] of [[26, 0.04], [18, 0.06], [10, 0.1]]) g.circle(cx, -7 - wax, r).fill({ color: 0xffcd75, alpha: a * (0.5 + night * 0.5) });
    g.rect(cx - 2, -4 - wax, 4, wax).fill(0xf4f4f4).rect(cx + 1, -4 - wax, 1, wax).fill(0x94b0c2);
    g.rect(cx, -6 - wax, 1, 2).fill(0x1a1c2c).rect(cx - 1, -9 - wax, 2, 3).fill(0xef7d57).rect(cx - (f ? 1 : 0), -11 - wax, 1, 3).fill(0xffcd75);
    // As páginas lidas passam da direita para a esquerda.
    const done = Math.round((1 - left) * 4);
    for (let i = 0; i < 4; i++) g.rect(i < done ? x - 11 - i : x + 10 + (i - done), -y - 6, 1, 11).fill(i % 2 ? 0x94b0c2 : 0xf4f4f4);
    // Uma página vira sozinha de tempos em tempos.
    const turn = (this.t % 9.6) / 0.8;
    if (!here || turn >= 1) return;
    const px = Math.cos(turn * Math.PI) * 10, lift = Math.sin(turn * Math.PI) * 5;
    g.poly([x, -y - 5, x + px, -y - 7 - lift, x + px, -y + 4 - lift, x, -y + 6]).fill(0xffffff).stroke({ width: 1, color: 0x94b0c2 });
  }

  /** Neve, chuva, raios, vento, neblina e arco-íris. O clarão fica só em volta do raio e nunca pisca. */
  private climate(dt: number, night: number): void {
    const { snow, rain, wind, fog, rainbow } = this.amount, g = this.air.clear(), y0 = this.world.y, t = this.t, slow = this.calm ? 0.4 : 1;
    const wrap = (v: number) => ((v % this.w) + this.w) % this.w;
    if (snow > 0.02) {
      g.rect(0, y0 - 3, this.w, 3).fill({ color: 0xf4f4f4, alpha: snow * 0.9 });
      for (let x = 0; x < this.w; x += 5) g.rect(x, y0, 3, (x * 7) % 3).fill({ color: 0xf4f4f4, alpha: snow * 0.9 });
      for (let i = 0; i < 34 * snow; i++) g.rect(Math.round(wrap(i * 53 + Math.sin(t * 0.6 + i) * 6)), Math.round((i * 37 + t * (9 + (i % 4) * 3) * slow) % y0), i % 3 ? 1 : 2, i % 3 ? 1 : 2).fill({ color: 0xf4f4f4, alpha: 0.85 });
    }
    if (rain > 0.02) for (let i = 0; i < 40 * rain; i++) {
      const y = (i * 41 + t * (95 + (i % 3) * 15) * slow) % y0;
      g.rect(Math.round(wrap(i * 59 - y * 0.2)), Math.round(y), 1, 4).fill({ color: night > 0.5 ? 0x94b0c2 : 0x3b5dc9, alpha: 0.45 });
    }
    if (wind > 0.05 && !this.calm) for (let i = 0; i < 5; i++) {
      const lx = Math.round(wrap(i * 71 + t * (26 + i * 4))), ly = Math.round(y0 - 18 - i * 11 + Math.sin(t * 1.7 + i * 2) * 7);
      g.rect(lx, ly, 3, 1).rect(lx + 1, ly + (Math.floor(t * 4 + i) % 2 ? 1 : -1), 2, 1).fill({ color: i % 2 ? 0xef7d57 : 0x38b764, alpha: wind });
    }
    if (fog > 0.02) for (let i = 0; i < 4; i++) g.ellipse(wrap(i * 77 + t * (1.5 + i * 0.5) * slow), y0 - 12 - i * 9, 70, 9).fill({ color: 0xf4f4f4, alpha: fog * 0.16 });

    this.far.clear();
    if (rainbow > 0.02) RAINBOW.forEach((color, i) => { const r = 74 - i * 2, cx = this.w * 0.62, cy = y0 - 4; this.far.moveTo(cx - r, cy).arc(cx, cy, r, Math.PI, 0).stroke({ width: 2, color, alpha: rainbow * 0.5 }); });
    const stormy = this.pet.sky === 'storm' || this.pet.weather?.kind === 'rain';
    if (stormy && rain > 0.7 && !this.bolt && (this.nextBolt -= dt) < 0) {
      this.nextBolt = 10 + Math.random() * 14;
      const pts: number[] = [];
      let x = 20 + Math.random() * (this.w - 40);
      for (let y = 4; y < y0 - 24; y += 7) { pts.push(Math.round(x), y); x += (Math.random() - 0.5) * 12; }
      this.bolt = { pts, t: 0 };
    }
    if (!this.bolt) return;
    this.bolt.t += dt;
    const a = Math.sin(Math.min(1, this.bolt.t / 1.1) * Math.PI), pts = this.bolt.pts;
    const trace = (width: number, color: number, alpha: number) => { this.far.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) this.far.lineTo(pts[i], pts[i + 1]); this.far.stroke({ width, color, alpha, cap: 'round', join: 'round' }); };
    trace(16, 0x94b0c2, a * 0.08);
    trace(8, 0x73eff7, a * 0.14);
    trace(3, 0xffcd75, a * 0.35);
    trace(1, 0xf4f4f4, a);
    if (this.bolt.t > 1.1) this.bolt = null;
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
      if (!BREATHS.has(b.kind)) b.s.y = Math.min(0, b.s.y);
      else {
        b.s.scale.set(0.5 + (1 - left) * 1.1);
        if (b.kind === 'flame') (b.s as Sprite).texture = tex(`fx/flame-${1 + (Math.floor(Math.max(0, b.life) * 12) % 2)}`);
        // Sopro para o chão espalha ao chegar nele.
        if (b.s.y > -2 && b.vy > 0 && b.g === 0 && this.pet.act !== 'scorch') { b.vy = -6; b.vx *= 0.3; }
      }
      b.s.alpha = Math.min(1, left * 2);
      if (b.life <= 0) b.s.destroy();
      return b.life > 0;
    });
  }
  private spawn(f: Fx): void {
    const { kind } = f, dots: Partial<Record<FxKind, number>> = { spark: 0xffcd75, crumb: 0xef7d57, drop: 0x73eff7, dirt: 0x5d275d };
    let s: Container;
    if (dots[kind] !== undefined) s = new Graphics().rect(0, 0, 2, 2).fill(dots[kind]!);
    else {
      const i = new Sprite(tex(kind === 'flame' ? 'fx/flame-1' : kind === 'rune' ? `fx/rune-${1 + Math.floor(Math.random() * 3)}` : `fx/${kind}`));
      i.anchor.set(0.5);
      if (kind === 'rune') i.tint = { flame: 0xffcd75, frost: 0x73eff7, dust: 0xa7f070, zap: 0xffcd75 }[this.pet.breath];
      s = i;
    }
    s.position.set(f.x, -f.y);
    const r = Math.random() - 0.5, face = this.pet.facing;
    const [vx, vy, g, life] = ({
      heart: [r * 8, -12, 0, 1.6], smoke: [face * 13 + r * 6, -8, 0, 1.7], zzz: [5, -7, 0, 2.6], crumb: [r * 50, -30, 160, 0.6], drop: [r * 34, -32, 160, 0.5], spark: [r * 60, -30, 60, 0.7],
      flame: [0, 0, 0, 0.75], frost: [0, 0, 0, 0.95], dust: [0, 0, 40, 0.8], zap: [0, 0, 0, 0.5], rune: [r * 4, -7, 0, 3.2], dirt: [r * 40, -34, 150, 0.6],
    } as Record<FxKind, number[]>)[kind];
    this.bits.push({ s, kind, vx: f.vx ?? vx, vy: f.vy !== undefined ? -f.vy : vy, g, life, max: life });
    this.front.addChild(s);
  }
}
