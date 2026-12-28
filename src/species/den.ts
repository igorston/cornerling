import type { ArtDef } from '../art/manifest';
import type { Color, Px } from '../art/px';

/** Medidas comuns das moradias. A caminha fica dentro da abertura, e por isso ela é a mesma em toda espécie e nível. */
export const DEN = { w: 66, tall: [54, 62, 72], open: { x: 9, w: 48, h: 40 } } as const;

/** A abertura em arco, escura por dentro para o pet se destacar. */
export function doorway(p: Px, dark: Color = 'ink', rim: Color = 'plum', back: Color = 'dusk'): Px {
  const { x, w, h } = DEN.open, cx = x + w / 2 - 0.5, top = p.h - h, curve = 20;
  const inside = (i: number, j: number, grow: number) => {
    const y = top + curve, rx = w / 2 + grow;
    return j >= y ? Math.abs(i - cx) < rx : ((i - cx) / rx) ** 2 + ((j - y) / (curve + grow)) ** 2 < 1;
  };
  for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) if (inside(i, j, 2)) p.set(i, j, inside(i, j, 0) ? (inside(i, j, -5) && (i * 31 + j * 57) % 131 === 0 ? back : dark) : rim);
  return p;
}
/** As duas peças de cada nível: a moradia, e a beirada esquerda que passa na frente dele. */
export const denArt = (id: string, looks: readonly [prompt: string, note: string][]): ArtDef[] => looks.flatMap(([prompt, note], i): ArtDef[] => {
  const size = { w: DEN.w, h: DEN.tall[i], ox: 0.5, oy: 1 };
  return [
    { id: `${id}/den-${i + 1}`, ...size, prompt: `${prompt}, front view, one wide dark arched opening at the bottom, empty inside`, note: `moradia, nível ${i + 1}: ${note}` },
    { id: `${id}/den-${i + 1}-front`, ...size, code: true, prompt: '', note: `beirada da moradia ${i + 1}, na frente do pet` },
  ];
});
