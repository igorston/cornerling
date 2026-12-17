import { Application, Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import { BED_X, type Body, type Fx, type FxKind, type Pet } from '../core/pet';
import type { Element, Weather } from '../data/traits';
import { GROW } from './dragon';
import { artDef } from './manifest';
import { Rig, type View } from './Rig';
import { tex } from './textures';

/** Altura do chão com a barra escondida. */
const FLOOR = 13;
/** Altura da cena em pixels do jogo; a ampliação se ajusta a ela. */
const HEIGHT = 100;
interface Bit { s: Container; kind: FxKind; vx: number; vy: number; g: number; life: number; max: number; }
const BREATHS = new Set<FxKind>(['flame', 'frost', 'dust', 'zap']);

/** Quanto há de noite e de crepúsculo em cada hora (0 a 1). */
export function light(h: number): { night: number; dusk: number } {
  const bell = (c: number, w: number) => Math.max(0, 1 - Math.abs(h - c) / w);
  const night = h >= 18.5 ? h - 18.5 : h < 5.5 ? 1 : h < 6.5 ? 6.5 - h : 0;
  return { night: Math.min(1, night), dusk: Math.min(1, 1.4 * Math.max(bell(6.4, 1.1), bell(18, 1.4))) };
}
/** Tom das montanhas em cada estação do hemisfério sul. */
const seasonTint = (month: number): [number, number, number] => (month >= 3 && month <= 5 ? [255, 225, 190] : month >= 6 && month <= 8 ? [225, 232, 255] : month >= 9 && month <= 11 ? [240, 255, 225] : [255, 255, 255]);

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
  private glow = new Graphics();
  private things = new Container();
  private shade = new Graphics();
  private front = new Container();
  private sky = new Graphics();
  private rig: Rig;
  private chick: Rig;
  private sprites = new Map<string, Sprite>();
  private bits: Bit[] = [];
  private t = 0;
  private w = 210;
  private h = 95;
  private floor = FLOOR;
  /** Intensidade de cada clima, que chega e vai embora aos poucos. */
  private amount: Record<Weather, number> = { snow: 0, rain: 0, bloom: 0 };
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
    this.rig = new Rig(calm);
    this.chick = new Rig(calm);
    this.calm = calm;
    app.stage.addChild(this.day, this.dusk, this.night, this.clouds, this.far, this.horizon, this.hills, this.soil, this.ground, this.world, this.sky);
    this.world.addChild(this.glow, this.things, this.shade, this.chick.root, this.rig.root, this.front);
    this.soil.rect(0, 0, 4000, 60).fill(0x5d275d);
  }
  set calm(v: boolean) { this.isCalm = v; this.rig.calm = v; this.chick.calm = v; }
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
    const { x, y } = this.toWorld(cssX, cssY), p = this.pet, k = GROW[p.life.stage];
    if (p.egg && p.act !== 'farewell' && Math.abs(x - p.egg.x) < 11 && y > -4 && y < 26) return 'egg';
    return Math.abs(x - p.x) < 22 * k && y > p.y - 4 && y < p.y + 48 * k ? 'pet' : null;
  }

  update(dt: number): void {
    this.t += dt;
    const p = this.pet, now = new Date(), { night, dusk } = light(this.hour ?? now.getHours() + now.getMinutes() / 60);
    const goal = this.barHeight ? Math.max(FLOOR, this.barHeight / this.scale + 3) : FLOOR;
    if (Math.abs(goal - this.floor) > 0.2) { this.floor += (goal - this.floor) * (this.calm ? 1 : Math.min(1, dt * 9)); this.place(); }

    for (const k of ['snow', 'rain', 'bloom'] as Weather[]) {
      const to = p.weather?.kind === k ? 1 : 0, a = this.amount[k];
      this.amount[k] = a + Math.max(-dt / 8, Math.min(dt / 5, to - a));
    }
    const gray = this.amount.rain * 0.45, [sr, sg, sb] = seasonTint(this.month ?? now.getMonth());
    this.dusk.alpha = dusk;
    this.night.alpha = night;
    this.clouds.clear();
    if (gray > 0) this.clouds.rect(0, 0, this.w, this.h).fill({ color: 0x333c57, alpha: gray });
    const tone = (full: number, a: number, b: number) => Math.round((full - (full - a) * night - (full - b) * dusk * (1 - night)) * (1 - gray * 0.4));
    this.hills.tint = (tone(sr, 105, 235) << 16) | (tone(sg, 110, 175) << 8) | tone(sb, 165, 175);
    this.ground.tint = this.soil.tint = (tone(255, 150, 255) << 16) | (tone(255, 155, 215) << 8) | tone(255, 205, 205);
    if (!this.calm) this.day.tilePosition.x = Math.round(this.t * 0.6);

    this.furniture(dt);
    this.dragon(dt, night);
    this.particles(dt);
    this.climate(dt, night);
  }

  private furniture(dt: number): void {
    const p = this.pet, e = p.egg, el = p.life.element;
    this.show('bed', 'thing/bed', { x: BED_X, y: -3 });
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
    const egg = this.show('egg', p.eggReady ? 'thing/egg-cracked' : 'thing/egg', e && !hatched ? { x: e.x, y: -2 } : null, 1, e?.element ?? el);
    // Mexe de vez em quando; perto de abrir, mais.
    if (egg) egg.rotation = !this.calm && this.t % (p.eggReady ? 2.5 : 9) < 0.6 ? Math.sin(this.t * 22) * 0.09 : 0;
    const m = p.mouse;
    this.show('mouse', Math.floor(this.t * 9) % 2 ? 'thing/mouse-1' : 'thing/mouse-2', m, m && m.vx < 0 ? -1 : 1);
    const ball = this.show('ball', 'thing/ball', p.ball && { x: p.ball.x, y: p.ball.y + 6 });
    if (ball && p.ball) ball.rotation += (p.ball.vx * dt) / 6;
    this.show('meat', p.meat?.cooked ? 'thing/meat' : 'thing/meat-raw', p.meat);
    for (let i = 0; i < 8; i++) this.show(`coin${i}`, 'thing/coin', p.drops[i] ?? null);
  }

  private dragon(dt: number, night: number): void {
    const p = this.pet, f = p.farness, root = this.rig.root;
    // Ao partir, encolhe rumo às montanhas, por trás delas.
    const parent = f > 0.35 ? this.horizon : this.world;
    if (root.parent !== parent) parent.addChildAt(root, parent === this.world ? this.world.getChildIndex(this.front) : 0);
    this.rig.update(Object.assign(Object.create(null), { pose: p.pose, facing: p.facing, mood: p.mood, act: p.act, worn: p.worn, react: p.react, life: p.life, prey: p.mouse ? Math.abs(p.mouse.x - p.x) : undefined }) as View, dt);
    const ease = f * f * (3 - 2 * f), x = p.x + (this.w * 0.82 - p.x) * ease, y = p.y + ease * 52;
    root.position.set(Math.round(x), Math.round(-y + (parent === this.horizon ? this.world.y : 0)));
    if (f > 0) root.scale.set(root.scale.x * (1 - 0.86 * ease), root.scale.y * (1 - 0.86 * ease));

    const born = p.act === 'farewell' && p.step > 0 && p.egg;
    this.chick.root.visible = !!born;
    if (born) {
      this.chick.update({ pose: p.step === 1 ? 'hop' : 'look', facing: 1, mood: 'happy', act: 'rest', worn: {}, react: null, life: { stage: 'baby', element: born.element, size: born.size } }, dt);
      this.chick.root.position.set(born.x, 0);
    }
    const k = GROW[p.life.stage];
    this.shade.clear();
    if (f < 0.3) this.shade.ellipse(Math.round(p.x), 0, Math.max(4, 13 * k - p.y * 0.25), 2).fill({ color: 0x1a1c2c, alpha: 0.3 * (1 - f * 3) });

    this.glow.clear();
    if (p.fire > 0) for (const [r, a] of [[48, 0.035], [40, 0.04], [32, 0.05], [24, 0.06], [15, 0.08]]) this.glow.circle(p.fireX, -8, r + Math.sin(this.t * 2) * 1.5).fill({ color: 0xffcd75, alpha: a * (0.4 + night * 0.6) });
    // Vaga-lumes fazem companhia à noite a quem não cospe fogo.
    if (night > 0.5 && !p.spitsFire) for (let i = 0; i < 6; i++) {
      const a = Math.max(0, Math.sin(this.t * 0.7 + i * 1.9));
      const fx = (i * 47 + Math.sin(this.t * 0.23 + i) * 18 + 30) % this.w, fy = -16 - i * 6 - Math.sin(this.t * 0.4 + i * 2) * 7;
      this.glow.circle(fx, fy, 3).fill({ color: 0xa7f070, alpha: a * 0.18 }).rect(Math.round(fx), Math.round(fy), 1, 1).fill({ color: 0xffcd75, alpha: a });
    }
  }

  /** Neve, chuva e raios. O clarão fica só em volta do raio e nunca pisca. */
  private climate(dt: number, night: number): void {
    const { snow, rain } = this.amount, g = this.sky.clear(), y0 = this.world.y, t = this.t, slow = this.calm ? 0.4 : 1;
    if (snow > 0.02) {
      g.rect(0, y0 - 3, this.w, 3).fill({ color: 0xf4f4f4, alpha: snow * 0.9 });
      for (let x = 0; x < this.w; x += 5) g.rect(x, y0, 3, (x * 7) % 3).fill({ color: 0xf4f4f4, alpha: snow * 0.9 });
      for (let i = 0; i < 34 * snow; i++) {
        const y = (i * 37 + t * (9 + (i % 4) * 3) * slow) % y0, x = (((i * 53 + Math.sin(t * 0.6 + i) * 6) % this.w) + this.w) % this.w;
        g.rect(Math.round(x), Math.round(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2).fill({ color: 0xf4f4f4, alpha: 0.85 });
      }
    }
    if (rain > 0.02) for (let i = 0; i < 40 * rain; i++) {
      const y = (i * 41 + t * (95 + (i % 3) * 15) * slow) % y0, x = (((i * 59 - y * 0.2) % this.w) + this.w) % this.w;
      g.rect(Math.round(x), Math.round(y), 1, 4).fill({ color: night > 0.5 ? 0x94b0c2 : 0x3b5dc9, alpha: 0.5 });
    }
    this.far.clear();
    if (rain > 0.9 && !this.bolt && (this.nextBolt -= dt) < 0) {
      this.nextBolt = 8 + Math.random() * 10;
      const pts: number[] = [];
      let x = 20 + Math.random() * (this.w - 40);
      for (let y = 4; y < y0 - 24; y += 7) { pts.push(Math.round(x), y); x += (Math.random() - 0.5) * 12; }
      this.bolt = { pts, t: 0 };
    }
    if (!this.bolt) return;
    this.bolt.t += dt;
    const a = Math.sin(Math.min(1, this.bolt.t / 1.1) * Math.PI), pts = this.bolt.pts;
    const trace = (width: number, color: number, alpha: number) => { this.far.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) this.far.lineTo(pts[i], pts[i + 1]); this.far.stroke({ width, color, alpha, cap: 'round', join: 'round' }); };
    trace(16, 0x94b0c2, a * 0.08); trace(8, 0x73eff7, a * 0.14); trace(3, 0xffcd75, a * 0.35); trace(1, 0xf4f4f4, a);
    if (this.bolt.t > 1.1) this.bolt = null;
  }

  private show(key: string, id: string, at: Pick<Body, 'x' | 'y'> | null, flip = 1, el: Element = 'normal'): Sprite | null {
    let s = this.sprites.get(key);
    if (!at) { if (s) s.visible = false; return null; }
    if (!s) { s = new Sprite(); this.sprites.set(key, s); this.things.addChild(s); }
    const a = artDef(id);
    s.texture = tex(id, el);
    s.anchor.set(a.ox, a.oy);
    s.visible = true;
    s.scale.x = flip;
    s.position.set(Math.round(at.x), -Math.round(at.y));
    return s;
  }

  private particles(dt: number): void {
    for (const f of this.pet.fx.splice(0)) if (!this.calm || BREATHS.has(f.kind) || f.kind === 'heart' || f.kind === 'zzz') this.spawn(f);
    this.bits = this.bits.filter((b) => {
      b.life -= dt;
      b.vy += b.g * dt;
      b.s.x += b.vx * dt;
      b.s.y += b.vy * dt;
      const breath = BREATHS.has(b.kind), left = b.life / b.max;
      if (!breath) b.s.y = Math.min(0, b.s.y);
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
    const { kind } = f;
    let s: Container;
    if (kind === 'spark' || kind === 'crumb' || kind === 'drop') s = new Graphics().rect(0, 0, 2, 2).fill(kind === 'crumb' ? 0xef7d57 : kind === 'drop' ? 0x73eff7 : 0xffcd75);
    else { const i = new Sprite(tex(kind === 'flame' ? 'fx/flame-1' : `fx/${kind}`)); i.anchor.set(0.5); s = i; }
    s.position.set(f.x, -f.y);
    const r = Math.random() - 0.5, face = this.pet.facing;
    const [vx, vy, g, life] = ({
      heart: [r * 8, -12, 0, 1.6], smoke: [face * 13 + r * 6, -8, 0, 1.7], zzz: [5, -7, 0, 2.6], crumb: [r * 50, -30, 160, 0.6], drop: [r * 34, -32, 160, 0.5], spark: [r * 60, -30, 60, 0.7],
      flame: [0, 0, 0, 0.75], frost: [0, 0, 0, 0.95], dust: [0, 0, 40, 0.8], zap: [0, 0, 0, 0.5],
    } as Record<FxKind, number[]>)[kind];
    this.bits.push({ s, kind, vx: f.vx ?? vx, vy: f.vy !== undefined ? -f.vy : vy, g, life, max: life });
    this.front.addChild(s);
  }
}
