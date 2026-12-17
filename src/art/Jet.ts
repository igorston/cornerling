import { type Container, Graphics, Sprite } from 'pixi.js';
import type { Pet } from '../core/pet';
import { tex } from './textures';

interface Puff { s: Sprite; kind: string; vx: number; vy: number; life: number; max: number; from: number; to: number; alpha: number; }
interface Point { x: number; y: number; }

/**
 * O sopro de todos os elementos. Sai da boca desenhada, começa estreito, alarga, e cresce com o tamanho de quem sopra.
 * Quem decide quando e para onde é o Pet (`pet.jet`).
 */
export class Jet {
  private puffs: Puff[] = [];
  private arc = new Graphics();
  private due = 0;
  private t = 0;
  /** Onde o sopro começou neste quadro, só para testes. */
  start: Point | null = null;

  constructor(private layer: Container) { layer.addChild(this.arc); }

  /** `k`: tamanho de quem sopra (1 = filhote). `ceiling`: altura em que o que sobe entra na nuvem. */
  update(dt: number, pet: Pet, mouth: Point, k: number, ceiling: number, calm: boolean): void {
    this.t += dt;
    this.arc.clear();
    const { jet } = pet;
    this.start = jet ? mouth : null;
    if (jet) {
      const { aim, power } = jet, to = jet.to && { x: jet.to.x, y: -jet.to.y };
      const way = to ? { x: to.x - mouth.x, y: to.y - mouth.y } : { front: { x: pet.facing, y: 0.02 }, ground: { x: pet.facing * 0.8, y: 0.6 }, bar: { x: pet.facing * 0.35, y: 1 }, sky: { x: pet.facing * 0.12, y: -1 } }[aim];
      const far = Math.hypot(way.x, way.y), dir = { x: way.x / far, y: way.y / far }, range = (to ? far * 1.08 : 34 + 24 * k) * power ** 0.4;
      if (pet.breath === 'zap') this.bolt(mouth, to ?? { x: mouth.x + dir.x * range, y: mouth.y + dir.y * range }, k * power ** 0.5, calm);
      const speed = 46 + 22 * k, wide = aim === 'bar' ? 0.55 : 0.06 + 0.07 * k;
      this.due += dt * (pet.breath === 'zap' ? 9 : pet.breath === 'dust' ? 55 : 30) * power * (calm ? 0.5 : 1);
      for (; this.due >= 1; this.due--) {
        const a = Math.atan2(dir.y, dir.x) + (Math.random() - 0.5) * 2 * wide, v = speed * (0.85 + Math.random() * 0.3), ahead = Math.random() * dt * v;
        this.add(pet.breath, mouth.x + Math.cos(a) * ahead, mouth.y + Math.sin(a) * ahead, Math.cos(a) * v, Math.sin(a) * v, range / v, 0.35 * k, 1.25 * k * power ** 0.3, 1, pet.breath === 'dust' ? 0xe8b888 : 0xffffff);
        // Névoa fria em volta dos flocos, e terra solta em volta da poeira.
        if (pet.breath === 'frost' || pet.breath === 'dust') this.add('mist', mouth.x, mouth.y, Math.cos(a) * v * 0.85, Math.sin(a) * v * 0.85, range / v, 0.4 * k, 1.7 * k, pet.breath === 'dust' ? 0.65 : 0.4, pet.breath === 'frost' ? 0x73eff7 : 0xc08a6a);
      }
    } else this.due = 0;

    this.puffs = this.puffs.filter((b) => {
      b.life -= dt;
      b.s.x += b.vx * dt;
      b.s.y += b.vy * dt;
      const left = Math.max(0, b.life / b.max);
      b.s.scale.set(b.from + (b.to - b.from) * (1 - left));
      b.s.alpha = Math.min(1, left * 2.2) * b.alpha;
      if (b.kind === 'flame') b.s.texture = tex(`fx/flame-${1 + (Math.floor(b.max * 9 + Math.max(0, b.life) * 12) % 2)}`);
      // Ao bater no chão, espalha para os lados. O sopro na barra passa direto.
      if (b.vy > 0 && b.s.y > -2 && pet.act !== 'scorch') { b.vy = -5; b.vx = (Math.random() - 0.5) * 60 + b.vx * 0.3; }
      if (b.vy < 0 && b.s.y < -ceiling) b.life -= dt * 7;
      if (b.life <= 0) b.s.destroy();
      return b.life > 0;
    });
  }
  private add(kind: string, x: number, y: number, vx: number, vy: number, life: number, from: number, to: number, alpha: number, tint = 0xffffff): void {
    if (this.puffs.length > 130) return;
    const s = new Sprite(tex(kind === 'flame' ? 'fx/flame-1' : kind === 'mist' ? 'fx/smoke' : `fx/${kind}`));
    s.anchor.set(0.5);
    s.tint = tint;
    s.position.set(x, y);
    s.scale.set(from);
    this.puffs.push({ s, kind, vx, vy, life, max: life, from, to, alpha });
    this.layer.addChildAt(s, 0);
  }
  /** Um arco contínuo da boca ao alvo. Muda de forma devagar, para não piscar. */
  private bolt(a: Point, b: Point, k: number, calm: boolean): void {
    const seed = Math.floor(this.t * (calm ? 3 : 6)), rnd = (i: number) => (((seed * 31 + i * 17) * 73) % 97) / 97 - 0.5;
    const nx = -(b.y - a.y), ny = b.x - a.x, len = Math.hypot(nx, ny) || 1, n = 7, wave = 4 + 4 * k;
    const path = Array.from({ length: n + 1 }, (_, i) => { const p = i / n, off = i % n ? rnd(i) * wave : 0; return { x: a.x + (b.x - a.x) * p + (nx / len) * off, y: a.y + (b.y - a.y) * p + (ny / len) * off }; });
    const lines = [path];
    for (let i = 0; i < Math.min(4, Math.round(k * 1.6)); i++) {
      const from = path[2 + ((i * 2) % (n - 2))], side = i % 2 ? 1 : -1, long = (5 + 4 * k) * (0.8 + rnd(i + 9));
      const tip = { x: from.x + ((b.x - a.x) / len) * long * 0.7 + (nx / len) * side * long * 0.7, y: from.y + ((b.y - a.y) / len) * long * 0.7 + (ny / len) * side * long * 0.7 };
      lines.push([from, { x: (from.x + tip.x) / 2 + rnd(i + 20) * 3, y: (from.y + tip.y) / 2 + rnd(i + 30) * 3 }, tip]);
    }
    lines.forEach((line, i) => {
      for (const [width, color, alpha] of i ? [[2, 0xffcd75, 0.5], [1, 0xf4f4f4, 0.9]] : [[5 * k + 2, 0x73eff7, 0.14], [2 * k + 1, 0xffcd75, 0.45], [Math.max(1, Math.round(k * 0.9)), 0xf4f4f4, 1]]) {
        this.arc.moveTo(line[0].x, line[0].y);
        for (const q of line.slice(1)) this.arc.lineTo(q.x, q.y);
        this.arc.stroke({ width, color, alpha, join: 'round', cap: 'round' });
      }
    });
  }
}
