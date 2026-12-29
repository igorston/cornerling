import type { Container, Sprite } from 'pixi.js';

/** O desenho desta peça cobre este ponto da tela? Lê um pixel só, no clique: caixas se sobrepõem, e desenhos, não. */
function covers(s: Sprite, x: number, y: number): boolean {
  const t = s.texture, p = s.toLocal({ x, y }), i = Math.floor(p.x + s.anchor.x * t.width), j = Math.floor(p.y + s.anchor.y * t.height);
  if (i < 0 || j < 0 || i >= t.width || j >= t.height) return false;
  const c = t.source.resource as HTMLCanvasElement | undefined, g = c?.getContext?.('2d');
  return !g || g.getImageData(i, j, 1, 1).data[3] > 0;
}
/** A peça da frente sob o ponto, ou a mais próxima, com o meio e o tamanho dela. `list` vai da frente para trás. */
export function pieceAt<T extends string>(list: readonly T[], spots: Record<T, Container>, art: Record<T, Sprite>, x: number, y: number): { name: T; x: number; y: number; w: number; h: number } {
  let best = list[0], far = Infinity;
  for (const n of list) {
    if (!spots[n].visible || !art[n].visible) continue;
    if (covers(art[n], x, y)) { best = n; far = 0; break; }
    const b = art[n].getBounds(), d = Math.hypot(Math.max(b.x - x, x - b.x - b.width, 0), Math.max(b.y - y, y - b.y - b.height, 0));
    if (d < far) { far = d; best = n; }
  }
  const b = art[best].getBounds();
  return { name: best, x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height };
}
