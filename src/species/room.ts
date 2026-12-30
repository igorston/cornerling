import type { ArtDef } from '../art/manifest';
import { Px, type Tone } from '../art/px';
import { BAL } from '../data/balance';

/**
 * O lado de dentro das moradias, nas medidas comuns a toda espécie. A parede do fundo é vazada na porta e na janela:
 * por elas se vê o quintal de verdade, com a hora e o tempo de fora. O chão vai da parede até a frente.
 */
export const WALL = 78, FLOORS = BAL.world.deep + 5;
/** Portas e janelas, a partir do canto de baixo da parede: `y` é a altura. */
export interface Hole { x: number; y: number; w: number; h: number; arch: number }
export const doorHole = (): Hole => ({ x: BAL.room.door - 16, y: 0, w: 32, h: 36, arch: 14 });
export const windowHole = (level: number): Hole => ({ x: Math.round(BAL.room.wide[level - 1] * 0.5) - 14, y: 14, w: 28, h: 18, arch: 4 });
/** O ponto está no vão, ou a menos de `grow` dele? */
export function within(h: Hole, x: number, up: number, grow = 0): boolean {
  if (x < h.x - grow || x >= h.x + h.w + grow || up < h.y - (h.y ? grow : 0) || up >= h.y + h.h + grow) return false;
  // Os cantos de cima se arredondam.
  const r = h.arch, dx = x < h.x + r ? h.x + r - x - 0.5 : x >= h.x + h.w - r ? x + 0.5 - (h.x + h.w - r) : 0, dy = up - (h.y + h.h - r) + 0.5;
  return dx <= 0 || dy <= 0 || dx * dx + dy * dy < (r + grow) ** 2;
}
/** Abre os vãos em uma parede pronta, com um batente da cor pedida e a soleira de baixo mais clara. */
export function open(p: Px, level: number, frame: Tone, light: Tone, bars = true): Px {
  const holes = [doorHole(), windowHole(level)];
  for (const [i, h] of holes.entries()) for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const up = p.h - 1 - y;
    if (within(h, x, up)) {
      const mid = i === 1 && bars && (Math.abs(x + 0.5 - (h.x + h.w / 2)) < 1 || up === h.y + Math.floor(h.h / 2));
      p.set(x, y, mid ? frame : null);
    } else if (within(h, x, up, 3)) p.set(x, y, within(h, x, up, 1) ? 'ink' : (x + y) % 9 === 0 || up > h.y + h.h ? light : frame);
  }
  // O peitoril da janela.
  const w = holes[1];
  return p.rect(w.x - 5, p.h - w.y - 1 + 1, w.w + 10, 2, light).rect(w.x - 5, p.h - w.y + 2, w.w + 10, 1, 'ink');
}
export const roomArt = (id: string, look: string[][]): ArtDef[] => look.flatMap(([wall, floor, note], i): ArtDef[] => {
  const w = BAL.room.wide[i];
  return [
    { id: `${id}/room-${i + 1}`, w, h: WALL, ox: 0, oy: 1, prompt: `${wall}, flat front view of an interior back wall, one arched doorway cut out at the left and one small window cut out in the middle, both transparent`, note: `parede de dentro, nível ${i + 1}: ${note}` },
    { id: `${id}/room-${i + 1}-floor`, w, h: FLOORS, ox: 0, oy: 1, prompt: `${floor}, floor seen from slightly above`, note: `chão de dentro, nível ${i + 1}: ${note}` },
  ];
});
