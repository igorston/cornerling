import { Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import { BOLT, type Pet } from '../core/pet';
import { seasonOf, type Sky as Outside } from '../core/sky';
import type { Weather } from '../species/species';
import { snowTex, tex } from './textures';

type Amount = 'snow' | 'rain' | 'wind' | 'fog' | 'petals' | 'rainbow';
/** Como o ambiente inteiro fica em cada tempo. As cores de paisagem multiplicam as normais. */
interface Look {
  /** Quanto de cada céu especial aparece por cima do normal. */
  pale: number; lead: number; warm: number;
  /** Nuvens: quantas, quão escuras (0 a 1), tamanho, altura (0 = topo) e velocidade. */
  clouds: number; dark: number; big: number; low: number; speed: number;
  land: [number, number, number];
  amount: Partial<Record<Amount, number>>;
}
const look = (o: Partial<Look>): Look => ({ pale: 0, lead: 0, warm: 0, clouds: 2, dark: 0, big: 0.6, low: 0.3, speed: 1, land: [1, 1, 1], amount: {}, ...o });
const OUTSIDE: Record<Outside, Look> = {
  clear: look({}),
  cloudy: look({ pale: 0.35, lead: 0.15, clouds: 6, dark: 0.1, big: 0.85, land: [0.92, 0.94, 0.97] }),
  drizzle: look({ lead: 0.5, clouds: 7, dark: 0.35, big: 0.9, land: [0.84, 0.88, 0.93], amount: { rain: 0.3 } }),
  rain: look({ lead: 0.75, clouds: 8, dark: 0.65, big: 1, speed: 1.5, land: [0.76, 0.81, 0.88], amount: { rain: 0.75 } }),
  storm: look({ lead: 1, clouds: 10, dark: 1, big: 1.15, speed: 2.6, land: [0.64, 0.69, 0.78], amount: { rain: 1, wind: 0.6 } }),
  wind: look({ clouds: 4, big: 0.6, speed: 7, amount: { wind: 1 } }),
  fog: look({ pale: 0.75, clouds: 3, big: 0.9, low: 0.6, land: [0.93, 0.95, 0.97], amount: { fog: 1 } }),
};
/** O tempo que o sopro traz toma o lugar do de fora. */
const POWER: Record<Weather, Look> = {
  snow: look({ pale: 1, clouds: 10, big: 1.1, low: 0.55, speed: 0.7, land: [0.86, 0.94, 1], amount: { snow: 1, fog: 0.35 } }),
  rain: OUTSIDE.storm,
  bloom: look({ warm: 1, clouds: 2, big: 0.4, low: 0.2, land: [0.9, 1, 0.72], amount: { petals: 1 } }),
};
const RAINBOW = [0xb13e53, 0xef7d57, 0xffcd75, 0x38b764, 0x41a6f6, 0x3b5dc9];
const POOL = 10;
/** Segundos para o tempo tomar a cena, e para ela voltar ao normal. */
const IN = 6, OUT = 10;

/** Quanto há de noite e de crepúsculo em cada hora (0 a 1). */
export function light(h: number): { night: number; dusk: number } {
  const bell = (c: number, w: number) => Math.max(0, 1 - Math.abs(h - c) / w);
  const night = h >= 18.5 ? h - 18.5 : h < 5.5 ? 1 : h < 6.5 ? 6.5 - h : 0;
  return { night: Math.min(1, night), dusk: Math.min(1, 1.4 * Math.max(bell(6.4, 1.1), bell(18, 1.4))) };
}
/** Tom das montanhas no verão, outono, inverno e primavera. */
const TINTS = [[255, 255, 255], [255, 225, 190], [225, 232, 255], [240, 255, 225]];
const rgb = (r: number, g: number, b: number) => (Math.min(255, Math.round(r)) << 16) | (Math.min(255, Math.round(g)) << 8) | Math.min(255, Math.round(b));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Céu, nuvens, montanhas, o que cai e o que voa. Vai de um tempo a outro aos poucos, a partir da nuvem do sopro. */
export class Sky {
  /** Atrás das montanhas, as montanhas, e o ar na frente de tudo. */
  readonly back = new Container();
  readonly hills = new Container();
  readonly air = new Graphics();
  private plain = ['bg/sky-day', 'bg/sky-dusk', 'bg/sky-night'].map((id) => new TilingSprite({ texture: tex(id) }));
  private moods = ['bg/sky-pale', 'bg/sky-lead', 'bg/sky-warm'].map((id) => new TilingSprite({ texture: tex(id) }));
  private power = new Container();
  private reveal = new Graphics();
  private clouds = Array.from({ length: POOL }, () => ({ light: new Sprite(tex('thing/cloud-light')), dark: new Sprite(tex('thing/cloud-dark')), a: 0 }));
  /** Caminho já feito pelas nuvens, em larguras de tela. */
  private way = 0.1;
  private far = new Graphics();
  private land = new TilingSprite({ texture: tex('bg/hills') });
  private caps = new TilingSprite({ texture: snowTex('bg/hills', 5) });
  private now: Look = look({});
  amount: Record<Amount, number> = { snow: 0, rain: 0, wind: 0, fog: 0, petals: 0, rainbow: 0 };
  /** Desenho do raio de agora; o momento e o lugar quem decide é o Pet. */
  private path: { of: object; pts: number[] } | null = null;
  private t = 0;
  private w = 210;
  private first = true;
  calm = false;

  constructor(private pet: Pet) {
    this.power.addChild(...this.moods);
    this.back.addChild(...this.plain, this.power, this.reveal);
    this.clouds.forEach((c) => {
      for (const s of [c.light, c.dark]) { s.anchor.set(0.5); this.back.addChild(s); }
    });
    this.back.addChild(this.far);
    this.hills.addChild(this.land, this.caps);
  }
  resize(w: number, h: number, floor: number): void {
    this.w = w;
    for (const s of [...this.plain, ...this.moods]) { s.width = w; s.height = h; s.tilePosition.y = Math.min(0, h - floor - 100); }
    for (const s of [this.land, this.caps]) { s.width = w; s.height = 48; }
  }
  /** Escuridão do tempo, de 0 a 1: acende a lanterna mais cedo. */
  get gloom(): number { return this.now.lead; }
  /** Cor do chão e dos objetos da casa, e das nuvens. */
  ground = 0xffffff;
  cloud = 0xffffff;

  update(dt: number, hour: number, month: number, horizon: number): void {
    const p = this.pet, { night, dusk } = light(hour);
    this.t += dt;
    this.blend(dt);
    const n = this.now;
    this.plain[1].alpha = dusk;
    this.plain[2].alpha = night;

    // De noite e no crepúsculo, o céu do tempo fica com a luz da hora.
    const r = mix(mix(255, 255, dusk), 66, night), g = mix(mix(255, 196, dusk), 78, night), b = mix(mix(255, 176, dusk), 128, night);
    [n.pale, n.lead, n.warm].forEach((a, i) => { this.moods[i].alpha = Math.min(1, a) * (i === 2 ? 1 - Math.max(night, dusk) * 0.8 : 1); this.moods[i].tint = rgb(r, g, b); });
    // O tempo do sopro se abre a partir da nuvem.
    const from = p.weather, wide = from ? from.age * (this.w / 4) + 12 : Infinity;
    if (from && wide < this.w * 2.6) {
      // Borda em gomos, como a de uma nuvem que cresce.
      this.reveal.clear().ellipse(from.x, 14, wide * 0.8, wide * 0.6);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; this.reveal.ellipse(from.x + Math.cos(a) * wide * 0.72, 14 + Math.sin(a) * wide * 0.52, wide * (0.2 + ((i * 7) % 5) * 0.03), wide * (0.17 + ((i * 3) % 4) * 0.03)); }
      this.reveal.fill(0xffffff);
      this.reveal.visible = true;
      this.power.mask = this.reveal;
    } else { this.power.mask = null; this.reveal.visible = false; }

    this.drift(dt, night, dusk);
    const tone = (full: number, a: number, c: number, k: number) => (full - (full - a) * night - (full - c) * dusk * (1 - night)) * k;
    const [sr, sg, sb] = TINTS[seasonOf(month)], [lr, lg, lb] = n.land;
    this.land.tint = rgb(tone(sr, 105, 235, lr), tone(sg, 110, 175, lg), tone(sb, 165, 175, lb));
    this.ground = rgb(tone(255, 150, 255, lr), tone(255, 155, 215, lg), tone(255, 205, 205, lb));
    this.caps.alpha = Math.min(1, p.pack * 1.4);
    this.caps.tint = rgb(mix(255, 150, night), mix(255, 165, night), mix(255, 215, night));
    this.hills.y = horizon - 41;
    this.falling(night, horizon);
    this.distance(horizon);
  }

  /** Aproxima o ambiente do tempo de agora. */
  private blend(dt: number): void {
    const p = this.pet, n = this.now;
    let want = p.weather ? POWER[p.weather.kind] : OUTSIDE[p.sky];
    // Outras nuvens já chegam enquanto a do sopro se forma. A cor do céu espera, e se abre a partir dela.
    if (!p.weather && p.cloud && p.act === 'breathe') { const w = POWER[p.cloud.kind]; want = { ...want, clouds: mix(want.clouds, w.clouds, 0.35 * p.cloud.size) }; }
    const k = this.first ? 1 : dt / (p.weather ? IN : OUT), go = (a: number, b: number, span = 1) => a + Math.max(-span * k, Math.min(span * k, b - a));
    this.first = false;
    for (const key of ['pale', 'lead', 'warm', 'dark', 'big', 'low'] as const) n[key] = go(n[key], want[key]);
    n.clouds = go(n.clouds, want.clouds, 8);
    n.speed = go(n.speed, want.speed, 6);
    n.land = n.land.map((v, i) => go(v, want.land[i], 0.4)) as Look['land'];
    for (const key of Object.keys(this.amount) as Amount[]) this.amount[key] = go(this.amount[key], key === 'rainbow' ? (p.rainbowT > 0 ? 1 : 0) : want.amount[key] ?? 0);
  }

  private drift(dt: number, night: number, dusk: number): void {
    const n = this.now, tint = this.cloud = rgb(mix(mix(255, 255, dusk), 92, night), mix(mix(255, 214, dusk), 104, night), mix(mix(255, 200, dusk), 150, night));
    const span = this.w + 90;
    if (!this.calm) this.way = (this.way + (dt * n.speed * 0.8) / span) % 1;
    this.clouds.forEach((c, i) => {
      // Espalhadas pela proporção áurea, todas no mesmo passo: nunca se amontoam.
      const size = n.big * (0.55 + ((i * 37) % 50) / 100), at = (i * 0.618 + this.way + Math.sin(this.t * 0.03 + i * 2) * 0.03 + 1) % 1;
      c.a = Math.max(0, Math.min(1, n.clouds - i));
      const x = at * span - 45, y = 6 + ((i * 29) % 26) * (0.5 + n.low) + n.low * 8;
      c.light.position.set(Math.round(x), Math.round(y));
      c.dark.position.copyFrom(c.light.position);
      c.light.scale.set(size);
      c.dark.scale.set(size);
      c.light.alpha = c.a * 0.95;
      c.dark.alpha = c.a * n.dark;
      c.light.tint = c.dark.tint = tint;
      c.light.visible = c.a > 0.01 && n.dark < 0.99;
      c.dark.visible = c.a * n.dark > 0.01;
    });
  }

  /** Neve, chuva, vento, pétalas e neblina. */
  private falling(night: number, y0: number): void {
    const { snow, rain, wind, fog, petals } = this.amount, p = this.pet, g = this.air.clear(), t = this.t, slow = this.calm ? 0.4 : 1;
    const wrap = (v: number) => ((v % this.w) + this.w) % this.w;
    // O que cai começa embaixo da nuvem do sopro e depois toma a cena.
    const from = p.weather, reach = from ? 24 + from.age * 20 : Infinity, near = (x: number) => Math.abs(x - (from?.x ?? 0)) < reach, { pack } = p;
    if (pack > 0.02) {
      const deep = pack > 0.6 ? 4 : pack > 0.25 ? 3 : 2, color = rgb(mix(244, 150, night), mix(244, 165, night), mix(244, 215, night)), alpha = Math.min(1, pack * 2) * 0.92;
      g.rect(0, y0 - 3, this.w, deep).fill({ color, alpha });
      for (let x = 0; x < this.w; x += 5) g.rect(x, y0 - 3 + deep, 3, (x * 7) % 3).fill({ color, alpha });
    }
    if (snow > 0.02) for (let i = 0; i < 44 * snow; i++) {
      const x = wrap(i * 53 + Math.sin(t * 0.6 + i) * 6);
      if (near(x)) g.rect(Math.round(x), Math.round((i * 37 + t * (9 + (i % 4) * 3) * slow) % y0), i % 3 ? 1 : 2, i % 3 ? 1 : 2).fill({ color: 0xf4f4f4, alpha: 0.95 });
    }
    if (rain > 0.02) for (let i = 0; i < 40 * rain; i++) {
      const y = (i * 41 + t * (95 + (i % 3) * 15) * slow) % y0, x = wrap(i * 59 - y * 0.2);
      if (near(x)) g.rect(Math.round(x), Math.round(y), 1, 4).fill({ color: 0x94b0c2, alpha: 0.55 });
    }
    if (!this.calm) for (const [k, colors, n, v] of [[wind, [0x38b764, 0xef7d57], 5, 26], [petals, [0xffcd75, 0xf4f4f4, 0xef7d57], 9, 9]] as const) if (k > 0.05) for (let i = 0; i < n; i++) {
      const x = Math.round(wrap(i * 71 + t * (v + i * (v / 6)))), y = Math.round(y0 - 12 - ((i * 23) % 60) + Math.sin(t * 1.7 + i * 2) * 7);
      if (near(x)) g.rect(x, y, 2, 1).rect(x + 1, y + (Math.floor(t * 4 + i) % 2 ? 1 : -1), 1, 1).fill({ color: colors[i % colors.length], alpha: k });
    }
    if (fog > 0.02) for (let i = 0; i < 4; i++) g.ellipse(wrap(i * 77 + t * (1.5 + i * 0.5) * slow), y0 - 12 - i * 9, 70, 9).fill({ color: 0xf4f4f4, alpha: fog * 0.16 * (1 - night * 0.5) });
  }

  /** Arco-íris e raios, atrás das montanhas. O clarão fica só em volta do raio e nunca pisca. */
  private distance(y0: number): void {
    const g = this.far.clear(), { rainbow } = this.amount, b = this.pet.bolt;
    if (rainbow > 0.02) RAINBOW.forEach((color, i) => { const r = 74 - i * 2, cx = this.w * 0.62, cy = y0 - 4; g.moveTo(cx - r, cy).arc(cx, cy, r, Math.PI, 0).stroke({ width: 2, color, alpha: rainbow * 0.5 }); });
    if (!b) { this.path = null; return; }
    if (this.path?.of !== b) {
      const c = this.pet.cloud, top = c && Math.abs(c.x - b.x) < 40 ? 18 : 10, pts: number[] = [];
      let x = b.x + (Math.random() - 0.5) * 8;
      for (let y = top; y < y0 - 24; y += 7) { pts.push(Math.round(x), y); x += (Math.random() - 0.5) * 12; }
      pts.push(Math.round(x), y0 - 24);
      this.path = { of: b, pts };
    }
    // Acende em um quarto de segundo e apaga devagar.
    const { pts } = this.path, a = b.t < 0.25 ? b.t / 0.25 : Math.max(0, 1 - (b.t - 0.25) / (BOLT - 0.25));
    for (const [width, color, alpha] of [[16, 0x94b0c2, 0.08], [8, 0x73eff7, 0.14], [3, 0xffcd75, 0.35], [1, 0xf4f4f4, 1]]) {
      g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.stroke({ width, color, alpha: alpha * a, cap: 'round', join: 'round' });
    }
  }
}
