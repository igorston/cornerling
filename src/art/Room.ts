import { Container, Graphics, Sprite } from 'pixi.js';
import { roomW } from '../core/room';
import type { Pet } from '../core/pet';
import { BAL } from '../data/balance';
import { doorHole, WALL, windowHole, type Hole } from '../species/room';
import { tex } from './textures';

const { deep } = BAL.world, INK = 0x1a1c2c;
/** Altura, na tela, da linha em que a parede encontra o chão. */
const LINE = deep + 2;

/**
 * O lado de dentro da moradia: a parede, o chão e a luz. Fica entre o céu e os bichos; o quintal de verdade aparece pela porta e pela janela.
 * Desenha só o cômodo: quem está nele continua sendo da cena.
 */
export class Room {
  readonly back = new Container();
  /** Os vãos, em medidas da cena: a chuva e a neve só se veem por eles. */
  readonly holes = new Graphics();
  private dark = new Graphics();
  private wall = new Sprite();
  private floor = new Sprite();
  private glow = new Graphics();
  private is = '';
  constructor() {
    this.back.visible = this.holes.visible = false;
    this.wall.anchor.set(0, 1);
    this.floor.anchor.set(0, 1);
    this.wall.y = -LINE + 2;
    this.floor.y = 3;
    this.back.addChild(this.dark, this.wall, this.floor, this.glow);
  }
  /** Onde a lanterna da parede fica. */
  lamp(p: Pet): { x: number; y: number } { return { x: Math.round((BAL.room.door + 16 + windowHole(Math.max(1, p.den)).x) / 2), y: LINE + 24 }; }
  draw(p: Pet, night: number, day: number, tint: number, t: number, calm: boolean): void {
    const n = Math.max(1, p.den), w = roomW(n), key = `${p.sp.id}/room-${n}`;
    if (key !== this.is) {
      this.is = key;
      this.wall.texture = tex(key);
      this.floor.texture = tex(`${key}-floor`);
      // Em volta do cômodo, só o escuro.
      this.dark.clear().rect(-1200, -900, 1200, 1800).rect(w, -900, 1200, 1800).rect(0, -900, w, 900 - LINE - WALL + 2).rect(0, 3, w, 400).fill(INK);
      this.holes.clear();
      for (const h of [doorHole(), windowHole(n)]) this.holes.rect(h.x, -LINE + 2 - h.y - h.h, h.w, h.h).fill(0xffffff);
    }
    this.wall.tint = this.floor.tint = tint;
    const g = this.glow.clear();
    // De dia, a luz de fora entra e se deita no chão, inclinada.
    if (day > 0.03) for (const h of [doorHole(), windowHole(n)]) this.beam(g, h, day);
    // A lanterna da parede: apagada de dia, acesa e quieta à noite.
    const { x, y } = this.lamp(p), k = Math.max(0.12, night), breath = calm ? 0 : Math.sin(t * 1.6) * 0.8;
    g.rect(x, -y - 9, 1, 4).rect(x - 2, -y - 5, 5, 1).fill(INK).rect(x - 2, -y - 4, 5, 6).fill(night > 0.1 ? 0xffcd75 : 0x94b0c2).rect(x - 2, -y - 4, 1, 6).rect(x + 2, -y - 4, 1, 6).rect(x - 2, -y + 2, 5, 1).fill(INK);
    if (night > 0.05) for (const [r, a] of [[46, 0.035], [34, 0.045], [22, 0.06], [11, 0.1]]) g.circle(x + 0.5, -y - 1, r + breath).fill({ color: 0xffe6b0, alpha: a * k });
  }
  /** Um facho da largura do vão, do pé da parede para a frente. */
  private beam(g: Graphics, h: Hole, k: number): void {
    const from = h.y ? 6 : 0, long = h.y ? 16 : 13, slant = 10, y = -LINE + 2 + from;
    for (const [grow, a] of [[2, 0.05], [0, 0.08]]) g.poly([h.x - grow, y, h.x + h.w + grow, y, h.x + h.w + slant + grow * 2, y + long, h.x + slant - grow, y + long]).fill({ color: 0xffcd75, alpha: a * k });
  }
}
