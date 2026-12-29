import { Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import { BOLT, type Pet } from '../core/pet';
import { turned, type seasonAt, type Season4, type Sky as Outside } from '../core/sky';
import type { Weather } from '../species/species';
import { BAL } from '../data/balance';
import { snowTex, tex } from './textures';

const DEEP = BAL.world.deep;
type Seasons = ReturnType<typeof seasonAt>;

type Amount = 'sunny' | 'haze' | 'snow' | 'rain' | 'wind' | 'fog' | 'petals' | 'rainbow';
/** Como o ambiente inteiro fica em cada tempo. As cores de paisagem multiplicam as normais. */
interface Look {
  /** Quanto de cada céu especial aparece por cima do normal. */
  pale: number; lead: number; warm: number; hot: number;
  /** Nuvens: quantas, quão escuras (0 a 1), tamanho, altura (0 = topo) e velocidade. */
  clouds: number; dark: number; big: number; low: number; speed: number;
  land: [number, number, number];
  amount: Partial<Record<Amount, number>>;
}
const look = (o: Partial<Look>): Look => ({ pale: 0, lead: 0, warm: 0, hot: 0, clouds: 2, dark: 0, big: 0.6, low: 0.3, speed: 1, land: [1, 1, 1], amount: {}, ...o });
const OUTSIDE: Record<Outside, Look> = {
  clear: look({}),
  cloudy: look({ pale: 0.35, lead: 0.15, clouds: 6, dark: 0.1, big: 0.85, land: [0.92, 0.94, 0.97] }),
  drizzle: look({ lead: 0.5, clouds: 7, dark: 0.35, big: 0.9, land: [0.84, 0.88, 0.93], amount: { rain: 0.3 } }),
  rain: look({ lead: 0.75, clouds: 8, dark: 0.65, big: 1, speed: 1.5, land: [0.76, 0.81, 0.88], amount: { rain: 0.75 } }),
  storm: look({ lead: 1, clouds: 10, dark: 1, big: 1.15, speed: 2.6, land: [0.64, 0.69, 0.78], amount: { rain: 1, wind: 0.6 } }),
  wind: look({ clouds: 4, big: 0.6, speed: 7, amount: { wind: 1 } }),
  hot: look({ warm: 1, hot: 0.15, clouds: 1, big: 0.4, low: 0.1, speed: 0.4, land: [1.02, 0.96, 0.78], amount: { haze: 0.7, sunny: 0.7 } }),
  cold: look({ pale: 0.4, clouds: 3, big: 0.7, land: [0.88, 0.94, 1], amount: { fog: 0.25 } }),
  snow: look({ pale: 1, clouds: 10, big: 1.1, low: 0.55, speed: 0.7, land: [0.86, 0.94, 1], amount: { snow: 1, fog: 0.35 } }),
  fog: look({ pale: 0.75, clouds: 3, big: 0.9, low: 0.6, land: [0.93, 0.95, 0.97], amount: { fog: 1 } }),
};
/** O tempo que o poder traz toma o lugar do de fora. */
const POWER: Record<Weather, Look> = {
  sun: look({ clouds: 0, big: 0.4, low: 0.1, land: [1.04, 1.04, 0.94], amount: { sunny: 1 } }),
  heat: look({ hot: 1, clouds: 0, speed: 0.3, land: [1.05, 0.92, 0.66], amount: { haze: 1, sunny: 1 } }),
  snow: OUTSIDE.snow,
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
const soft = (k: number): number => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
/** Por onde vão o sol e a lua: `side` de -1 (nascendo, à esquerda) a 1 (se pondo, à direita), e `up`, a altura, de 0 a 1. */
export function orbit(h: number): { sun: { side: number; up: number }; moon: { side: number; up: number } } {
  const arc = (side: number) => ({ side, up: Math.abs(side) >= 1 ? 0 : Math.cos((side * Math.PI) / 2) });
  return { sun: arc((h - 12.2) / 6.3), moon: arc(((h < 12 ? h + 24 : h) - 24.2) / 5.4) };
}
/** Para onde vai a sombra de cada pixel de altura, para o lado e para a frente (o sol e a lua estão atrás do quintal), e quanto ela escurece. */
export interface Rays { dx: number; dy: number; alpha: number; color: number; }
/** Tom das montanhas no verão, outono, inverno e primavera. */
const TINTS: Record<Season4, readonly number[]> = { summer: [255, 255, 255], autumn: [255, 232, 205], winter: [232, 238, 255], spring: [246, 255, 236] };
const rgb = (r: number, g: number, b: number) => (Math.min(255, Math.round(r)) << 16) | (Math.min(255, Math.round(g)) << 8) | Math.min(255, Math.round(b));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Céu, nuvens, montanhas, o que cai e o que voa. Vai de um tempo a outro aos poucos, a partir da nuvem ou do sol do poder. */
export class Sky {
  /** Atrás das montanhas, as montanhas, e o ar na frente de tudo. */
  readonly back = new Container();
  readonly hills = new Container();
  readonly air = new Graphics();
  private plain = ['bg/sky-day', 'bg/sky-dusk', 'bg/sky-night'].map((id) => new TilingSprite({ texture: tex(id) }));
  private moods = ['bg/sky-pale', 'bg/sky-lead', 'bg/sky-warm', 'bg/sky-hot'].map((id) => new TilingSprite({ texture: tex(id) }));
  private power = new Container();
  private reveal = new Graphics();
  private clouds = Array.from({ length: POOL }, (_, i) => (((form) => ({ light: new Sprite(tex(`thing/cloud-light${form}`)), dark: new Sprite(tex(`thing/cloud-dark${form}`)), a: 0 }))(['', '-2', '-3'][i % 3])));
  /** Caminho já feito pelas nuvens, em larguras de tela. */
  private way = 0.1;
  private lamp = new Graphics();
  private far = new Graphics();
  private sunX = 0;
  /** As camadas do fundo, da mais longe à mais perto: quanto cada uma anda com a vista, onde começa, e a neve em cima. */
  private layers = ([['range', 0.08, 0, 0], ['hills', 0.18, 0, 5], ['woods', 0.36, 8, 2], ['bushes', 0.66, 18, 2]] as const).map(([id, pace, y, snow]) => {
    const land = new TilingSprite({ texture: tex(`bg/${id}`) }), caps = snow ? new TilingSprite({ texture: snowTex(`bg/${id}`, snow) }) : null;
    for (const s of [land, caps]) if (s) { s.y = y; s.height = land.texture.height; }
    return { id, pace, land, caps };
  });
  /** Sombras de agora, e a luz que banha os bichos. */
  rays: Rays = { dx: 0, dy: 0.2, alpha: 0, color: 0x1a1c2c };
  ambient = 0xffffff;
  /** O astro que brilha agora, na vista: onde, com que cor e quanto. A lagoa o reflete. */
  star: { x: number; color: number; k: number } | null = null;
  private now: Look = look({});
  amount: Record<Amount, number> = { sunny: 0, haze: 0, snow: 0, rain: 0, wind: 0, fog: 0, petals: 0, rainbow: 0 };
  /** Desenho do raio de agora; o momento e o lugar quem decide é o Pet. */
  private path: { of: object; pts: number[] } | null = null;
  private t = 0;
  private w = 210;
  private first = true;
  calm = false;
  /** Canto esquerdo da vista: o céu quase não anda com a câmera, e o que é do quintal, sim. */
  cam = 0;
  /** A neve sobre a grama, por baixo de tudo o que está no quintal. */
  readonly cover = new Graphics();
  /** Redoma da cena (nas medidas do chão): o que cai desvia dela. */
  dome: { x: number; y: number; rx: number; ry: number } | null = null;

  /** Vão coberto da moradia: ali dentro não chove nem neva. */
  roof: { x0: number; x1: number; h: number } | null = null;

  constructor(private pet: Pet) {
    this.power.addChild(...this.moods);
    this.back.addChild(...this.plain, this.power, this.reveal, this.lamp);
    this.clouds.forEach((c) => {
      for (const s of [c.light, c.dark]) { s.anchor.set(0.5); this.back.addChild(s); }
    });
    this.back.addChild(this.far);
    for (const l of this.layers) { this.hills.addChild(l.land); if (l.caps) this.hills.addChild(l.caps); }
  }
  resize(w: number, h: number, floor: number): void {
    this.w = w;
    for (const s of [...this.plain, ...this.moods]) { s.width = w; s.height = h; const k = Math.max(1, Math.ceil((h - floor) / 100)); s.tileScale.set(k); s.tilePosition.y = Math.min(0, h - floor - 100 * k); }
    for (const l of this.layers) { l.land.width = w; if (l.caps) l.caps.width = w; }
  }
  /** Escuridão do tempo, de 0 a 1: acende a lanterna mais cedo. */
  get gloom(): number { return this.now.lead; }
  /** Cor do chão e dos objetos da casa, e das nuvens. */
  ground = 0xffffff;
  cloud = 0xffffff;

  /** Troca o verde de uma camada pelo da estação. */
  private dress(s: Seasons): void {
    const is = `${s.now} ${s.from} ${s.k}`;
    if (is === this.season) return;
    this.season = is;
    this.layers.forEach((l, i) => { if (l.id === 'woods' || l.id === 'bushes') { const v = turned(s, i); l.land.texture = tex(`bg/${l.id}`, v === 'summer' ? '' : `season:trees-${v}`); } });
  }
  private season = '';
  /** De 0 a 1: a geada das manhãs de inverno, que some até as 10 h. */
  frost = 0;
  /** De 0 a 1: o outono, quando uma folha cai de vez em quando. */
  private falls = 0;
  update(dt: number, hour: number, seasons: Seasons, horizon: number): void {
    this.dress(seasons);
    this.falls = seasons.now === 'autumn' ? seasons.k : seasons.from === 'autumn' ? 1 - seasons.k : 0;
    const cold = seasons.now === 'winter' ? seasons.k : seasons.from === 'winter' ? 1 - seasons.k : 0;
    this.frost = cold * soft((hour - 4) / 1.5) * soft((10 - hour) / 1.6) * (1 - this.amount.rain) * Math.max(0, 1 - this.pet.pack * 4);
    const p = this.pet, { night, dusk } = light(hour);
    this.t += dt;
    this.blend(dt);
    const n = this.now;
    // O crepúsculo entra por último: antes dele vem o céu dourado, para as duas cores não se misturarem em cinza.
    this.plain[1].alpha = soft(dusk * 1.25 - 0.25);
    this.plain[2].alpha = night;

    // De noite e no crepúsculo, o céu do tempo fica com a luz da hora.
    const r = mix(mix(255, 255, dusk), 66, night), g = mix(mix(255, 196, dusk), 78, night), b = mix(mix(255, 176, dusk), 128, night);
    [n.pale, n.lead, n.warm, n.hot].forEach((a, i) => { this.moods[i].alpha = Math.min(1, i === 2 ? Math.max(a, Math.max(0, 1 - n.lead - n.pale) * soft(1 - Math.abs(hour - 16.9) / 1.6) * 0.85, Math.max(0, 1 - n.lead - n.pale) * soft(1 - Math.abs(hour - 7.4) / 1.1) * 0.6) : a) * (i >= 2 ? 1 - Math.max(night, dusk) * 0.8 : 1); this.moods[i].tint = rgb(r, g, b); });
    // O tempo do poder se abre a partir da nuvem.
    const from = p.weather, wide = from ? from.age * (this.w / 4) + 12 : Infinity;
    if (from && wide < this.w * 2.6) {
      // Borda em gomos, como a de uma nuvem que cresce.
      const fx = from.x - this.cam;
      this.reveal.clear().ellipse(fx, 14, wide * 0.8, wide * 0.6);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; this.reveal.ellipse(fx + Math.cos(a) * wide * 0.72, 14 + Math.sin(a) * wide * 0.52, wide * (0.2 + ((i * 7) % 5) * 0.03), wide * (0.17 + ((i * 3) % 4) * 0.03)); }
      this.reveal.fill(0xffffff);
      this.reveal.visible = true;
      this.power.mask = this.reveal;
    } else { this.power.mask = null; this.reveal.visible = false; }

    const { sun, moon } = orbit(hour), late = Math.max(soft(1 - Math.abs(hour - 17) / 1.7), 0.7 * soft(1 - Math.abs(hour - 7.2) / 1.2)) * (1 - night), clear = Math.max(0, 1 - n.lead * 1.35 - n.pale * 0.45 - this.amount.fog * 0.4);
    this.bodies(sun, moon, clear, night, dusk);
    this.drift(dt, night, dusk);
    const tone = (full: number, a: number, c: number, k: number) => (full - (full - a) * night - (full - c) * dusk * (1 - night)) * k;
    // A sombra se deita para o lado oposto ao da luz, longa quando ela está baixa. Entre o sol e a lua, some.
    const day = soft(sun.up * 4) * (0.12 + 0.88 * clear), lune = soft(moon.up * 3) * clear * 0.6, by = day > 0 ? sun : moon;
    this.rays = { dx: -by.side * (day > 0 ? 1.15 : 0.8), dy: 0.22 + 0.1 * Math.abs(by.side), alpha: 0.28 * (day > 0 ? day : lune), color: day > 0 ? 0x1a1c2c : 0x29366f };
    // A luz dourada, no começo e no fim do dia.
    const gold = clear * late, warm = (r: number, g: number, b: number): [number, number, number] => [r, g * (1 - 0.05 * gold), b * (1 - 0.2 * gold)];
    this.ambient = rgb(...warm(mix(mix(255, 255, dusk), 178, night) * (1 - n.lead * 0.1), mix(mix(255, 232, dusk), 190, night) * (1 - n.lead * 0.08), mix(mix(255, 216, dusk), 242, night) * (1 - n.lead * 0.04)));
    const [sr, sg, sb] = TINTS[seasons.from].map((v, i) => mix(v, TINTS[seasons.now][i], seasons.k)), [lr, lg, lb] = n.land;
    const land = rgb(...warm(tone(sr, 105, 235, lr), tone(sg, 110, 175, lg), tone(sb, 165, 175, lb))), snow = rgb(mix(255, 150, night), mix(255, 165, night), mix(255, 215, night));
    this.ground = rgb(...warm(tone(255, 150, 255, lr), tone(255, 155, 215, lg), tone(255, 205, 205, lb)));
    for (const l of this.layers) {
      // Quanto mais perto, mais a camada tem a cor do quintal; a serra deixa o céu aparecer através dela.
      l.land.tint = l.id === 'bushes' ? this.ground : land;
      l.land.alpha = l.id === 'range' ? 0.62 - 0.12 * night : 1;
      l.land.tilePosition.x = -Math.round(this.cam * l.pace);
      if (l.caps) { l.caps.alpha = Math.min(1, p.pack * 1.4); l.caps.tint = snow; l.caps.tilePosition.x = l.land.tilePosition.x; }
    }
    this.hills.y = horizon - DEEP - 41;
    this.falling(night, horizon);
    this.distance(horizon - DEEP);
  }

  /** Aproxima o ambiente do tempo de agora. */
  private blend(dt: number): void {
    const p = this.pet, n = this.now;
    let want = p.weather ? POWER[p.weather.kind] : OUTSIDE[p.sky];
    // Outras nuvens já chegam enquanto a do ritual se forma. A cor do céu espera, e se abre a partir dela.
    if (!p.weather && p.cloud && p.act === 'ritual') { const w = POWER[p.cloud.kind]; want = { ...want, clouds: mix(want.clouds, w.clouds, 0.35 * p.cloud.size) }; }
    const k = this.first ? 1 : dt / (p.weather ? IN : OUT), go = (a: number, b: number, span = 1) => a + Math.max(-span * k, Math.min(span * k, b - a));
    this.first = false;
    for (const key of ['pale', 'lead', 'warm', 'hot', 'dark', 'big', 'low'] as const) n[key] = go(n[key], want[key]);
    n.clouds = go(n.clouds, want.clouds, 8);
    n.speed = go(n.speed, want.speed, 6);
    n.land = n.land.map((v, i) => go(v, want.land[i], 0.4)) as Look['land'];
    for (const key of Object.keys(this.amount) as Amount[]) this.amount[key] = go(this.amount[key], key === 'rainbow' ? (p.rainbowT > 0 ? 1 : 0) : want.amount[key] ?? 0);
  }

  /** O sol e a lua do dia comum, no caminho deles; o sol grande do calor e do poder, ou a lua cheia; e a aurora do cristal de gelo. */
  private bodies(sun: { side: number; up: number }, moon: { side: number; up: number }, clear: number, night: number, dusk: number): void {
    const g = this.lamp.clear(), plain = clear * (1 - this.amount.sunny);
    this.star = this.amount.sunny > 0.3 ? { x: this.sunX, color: night > 0.5 ? 0xf4f4f4 : 0xffcd75, k: this.amount.sunny } : null;
    for (const [b, lune] of [[sun, false], [moon, true]] as const) {
      const k = plain * soft(b.up * 5);
      if (k < 0.02) continue;
      const px = this.w * (0.5 + 0.43 * b.side);
      this.star ??= { x: px, color: lune ? 0xf4f4f4 : b.up < 0.45 ? 0xffb070 : 0xfff0c0, k };
      const x = Math.round(px), y = Math.round(46 - 35 * b.up), low = !lune && b.up < 0.45;
      for (const [r, a] of [[17, 0.07], [11, 0.1], [8, 0.14]]) g.circle(x, y, r).fill({ color: lune ? 0x94b0c2 : 0xffcd75, alpha: a * k });
      g.circle(x, y, 5).fill({ color: lune ? 0xf4f4f4 : low ? 0xef7d57 : 0xffcd75, alpha: k });
      if (lune) g.circle(x - 2, y - 1, 1.3).circle(x + 1.5, y + 2, 1).fill({ color: 0x94b0c2, alpha: k }); else g.circle(x, y, 3.4).fill({ color: low ? 0xffcd75 : 0xf4f4f4, alpha: k });
    }
    const p = this.pet, a = this.amount.sunny, t = this.t;
    if (p.weather && (p.weather.kind === 'sun' || p.weather.kind === 'heat')) this.sunX = p.weather.x - this.cam; else if (a < 0.02) this.sunX = this.w * 0.78;
    if (a > 0.02) {
      const x = this.sunX, hot = this.now.hot, y = 17 + (1 - a) * 16, r = (8 + hot * 5) * (0.6 + a * 0.4), day = a * (1 - night);
      if (day > 0.02) {
        // Os raios giram devagar; o halo é fraco e largo.
        for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2 + (this.calm ? 0 : t * 0.07), o = 0.13; g.poly([x + Math.cos(q - o) * (r + 3), y + Math.sin(q - o) * (r + 3), x + Math.cos(q) * (r + 26 + hot * 16), y + Math.sin(q) * (r + 26 + hot * 16), x + Math.cos(q + o) * (r + 3), y + Math.sin(q + o) * (r + 3)]).fill({ color: 0xffcd75, alpha: day * 0.2 }); }
        // A luz dourada se espalha por quase todo o céu.
        for (const [k, o] of [[16, 0.05], [12, 0.05], [8.5, 0.06], [5.5, 0.07], [3.4, 0.08], [2.2, 0.1], [1.5, 0.18]]) g.circle(x, y, r * k).fill({ color: 0xffcd75, alpha: day * o });
        g.circle(x, y, r).fill({ color: hot > 0.5 || dusk > 0.4 ? 0xef7d57 : 0xffcd75, alpha: day }).circle(x, y, r * 0.72).fill({ color: hot > 0.5 ? 0xffcd75 : 0xf4f4f4, alpha: day });
      }
      const moon = a * night;
      if (moon > 0.02) {
        for (const [k, o] of [[90, 0.03], [58, 0.04], [34, 0.05], [20, 0.06], [13, 0.08]]) g.circle(x, 18, k).fill({ color: 0x94b0c2, alpha: moon * o });
        g.circle(x, 18, 8).fill({ color: 0xf4f4f4, alpha: moon }).circle(x - 3, 16, 2).circle(x + 3, 20, 1.5).fill({ color: 0x94b0c2, alpha: moon });
        for (let i = 0; i < 26; i++) g.rect((i * 67) % this.w, (i * 29) % 52, 1, 1).fill({ color: 0xf4f4f4, alpha: moon * (0.5 + 0.5 * Math.sin(t * 0.6 + i)) });
      }
    }
    if (p.lit === 'crystal' && p.fire > 0) {
      const k = Math.min(1, p.fire / 20, (600 - p.fire) / 8 + 0.1) * (0.35 + night * 0.65);
      for (const [color, off, high] of [[0x38b764, 0, 22], [0x73eff7, 1.4, 16], [0xa7f070, 2.6, 12]] as const) {
        const up: number[] = [], down: number[] = [];
        for (let x = 0; x <= this.w + 12; x += 12) { const y = 22 + off * 4 + Math.sin(x * 0.03 + t * 0.25 + off) * 7; up.push(x, y - high); down.unshift(x, y); }
        g.poly([...up, ...down]).fill({ color, alpha: k * 0.16 });
      }
    }
  }

  private drift(dt: number, night: number, dusk: number): void {
    const n = this.now, tint = this.cloud = rgb(mix(mix(255, 255, dusk), 92, night), mix(mix(255, 214, dusk), 104, night), mix(mix(255, 200, dusk), 150, night));
    const span = this.w + 90;
    if (!this.calm) this.way = (this.way + (dt * n.speed * 0.8) / span) % 1;
    this.clouds.forEach((c, i) => {
      // Espalhadas pela proporção áurea, todas no mesmo passo: nunca se amontoam.
      const size = n.big * (0.55 + ((i * 37) % 50) / 100), at = (i * 0.618 + this.way + Math.sin(this.t * 0.03 + i * 2) * 0.03 + 1) % 1;
      c.a = Math.max(0, Math.min(1, n.clouds - i));
      const x = at * span - 45 - this.cam * 0.08, y = 6 + ((i * 29) % 26) * (0.5 + n.low) + n.low * 8;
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
    const { snow, rain, wind, fog, petals, haze } = this.amount, p = this.pet, g = this.air.clear(), t = this.t, slow = this.calm ? 0.4 : 1;
    const cam = this.cam, wrap = (v: number) => (((v - cam) % this.w) + this.w) % this.w;
    // Dentro da redoma não chove: a gota some ao tocar nela.
    const d = this.dome, r = this.roof, out = (x: number, y: number) => !(r && x + cam > r.x0 && x + cam < r.x1 && y > y0 - r.h) && (!d || ((x + cam - d.x) / d.rx) ** 2 + ((y - y0 - d.y) / d.ry) ** 2 > 1);
    // O que cai começa embaixo de onde o poder surgiu e depois toma a cena.
    const from = p.weather, reach = from ? 24 + from.age * 20 : Infinity, near = (x: number) => Math.abs(x + cam - (from?.x ?? 0)) < reach, { pack } = p;
    this.cover.clear();
    // Geada: um véu branco e fino, mais denso no fundo, com pontinhos de gelo.
    if (this.frost > 0.02) {
      const f = this.frost;
      this.cover.rect(0, y0 - DEEP - 3, this.w, DEEP + 3).fill({ color: 0xf4f4f4, alpha: 0.24 * f }).rect(0, y0 - DEEP - 3, this.w, DEEP * 0.4).fill({ color: 0xf4f4f4, alpha: 0.14 * f });
      for (let i = Math.floor(cam / 4); i * 4 < cam + this.w; i++) this.cover.rect(i * 4 - cam + ((i * 7) % 3), y0 - 2 - ((i * 23) % (DEEP - 1)), 1, 1).fill({ color: 0xf4f4f4, alpha: 0.75 * f });
    }
    if (pack > 0.02) {
      const deep = pack > 0.6 ? 4 : pack > 0.25 ? 3 : 2, color = rgb(mix(244, 150, night), mix(244, 165, night), mix(244, 215, night)), alpha = Math.min(1, pack * 2) * 0.92;
      // Cobre a grama toda, até a beira da frente.
      this.cover.rect(0, y0 - DEEP - 2, this.w, DEEP + deep).fill({ color, alpha });
      for (let i = Math.floor(cam / 5); i * 5 < cam + this.w; i++) this.cover.rect(i * 5 - cam, y0 - 2 + deep, 3, (i * 35) % 3).fill({ color, alpha });
    }
    if (snow > 0.02) for (let i = 0; i < 44 * snow; i++) {
      const x = wrap(i * 53 + Math.sin(t * 0.6 + i) * 6);
      const fy = (i * 37 + t * (9 + (i % 4) * 3) * slow) % (y0 - ((i * 7) % DEEP));
      if (near(x) && out(x, fy)) g.rect(Math.round(x), Math.round(fy), i % 3 ? 1 : 2, i % 3 ? 1 : 2).fill({ color: 0xf4f4f4, alpha: 0.95 });
    }
    if (rain > 0.02) for (let i = 0; i < 40 * rain; i++) {
      const y = (i * 41 + t * (95 + (i % 3) * 15) * slow) % (y0 - ((i * 11) % DEEP)), x = wrap(i * 59 - y * 0.2);
      if (near(x) && out(x, y + 4)) g.rect(Math.round(x), Math.round(y), 1, 4).fill({ color: 0x94b0c2, alpha: 0.55 });
    }
    if (!this.calm) for (const [k, colors, n, v] of [[wind, [0x38b764, 0xef7d57], 5, 26], [petals, [0xffcd75, 0xf4f4f4, 0xef7d57], 9, 9]] as const) if (k > 0.05) for (let i = 0; i < n; i++) {
      const x = Math.round(wrap(i * 71 + t * (v + i * (v / 6)))), y = Math.round(y0 - 12 - ((i * 23) % 60) + Math.sin(t * 1.7 + i * 2) * 7);
      if (near(x)) g.rect(x, y, 2, 1).rect(x + 1, y + (Math.floor(t * 4 + i) % 2 ? 1 : -1), 1, 1).fill({ color: colors[i % colors.length], alpha: k });
    }
    // Outono: uma folha de cada vez, balançando até o chão, com um bom intervalo entre elas.
    if (this.falls > 0.05 && rain < 0.1 && wind < 0.3 && !this.calm) for (let i = 0; i < 3; i++) {
      const long = 23 + i * 7, q = ((t + i * 11) % long) / 9, turn = Math.floor((t + i * 11) / long);
      if (q > 1.25) continue;
      const end = y0 - 3 - ((turn * 13 + i * 17) % (DEEP - 8)), y = Math.min(end, end - 78 + q * 78), x = wrap(turn * 67 + i * 83 + Math.sin(q * 9 + i) * 9 * Math.min(1, 1.1 - q));
      const color = [0xef7d57, 0xffcd75, 0xb13e53][(turn + i) % 3], alpha = this.falls * Math.min(1, q * 8, (1.25 - q) * 6);
      if (y > 0) g.rect(Math.round(x), Math.round(y), 2, 1).rect(Math.round(x) + (Math.sin(q * 9 + i) > 0 ? 1 : 0), Math.round(y) - 1, 1, 1).fill({ color, alpha });
    }
    // Ar tremendo: faixas claras que ondulam perto do chão. À noite, viram brasas que sobem.
    if (haze > 0.02) {
      for (let i = 0; i < 4; i++) { const y = y0 - 5 - i * 5; g.moveTo(0, y); for (let x = 0; x <= this.w; x += 8) g.lineTo(x, y + Math.sin(x * 0.11 + i * 1.7 + (this.calm ? 0 : t * 1.6)) * 1.5); g.stroke({ width: 2, color: 0xffcd75, alpha: haze * 0.14 * (1 - night) }); }
      if (night > 0.3 && !this.calm) for (let i = 0; i < 8; i++) g.rect(Math.round(wrap(i * 53 + Math.sin(t + i) * 5)), Math.round(y0 - ((i * 31 + t * 9) % 60)), 1, 1).fill({ color: 0xef7d57, alpha: haze * night });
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
      let x = b.x - this.cam + (Math.random() - 0.5) * 8;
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
