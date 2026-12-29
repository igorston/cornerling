import type { Px } from '../../art/px';
import { rim, soften } from '../../art/texture';
import { fold, hairs } from '../pelt';

/** O acabamento das peças do cachorro: pelo curto e as dobras das junções. Entra por cima do desenho e nunca muda o contorno. */
export function finish(p: Px, name: string): Px {
  soften(p);
  if (/^(head|perk)-front/.test(name)) { /* O rosto de frente fica limpo. */ }
  else if (/^(head|perk|bare)/.test(name)) {
    // Pelo só na nuca: olho, focinho e boca ficam limpos.
    const q = [...p.d];
    hairs(p, 5, 4);
    if (!name.endsWith('-back')) p.d.forEach((_, i) => { if (i % p.w > p.w * 0.36) p.d[i] = q[i]; });
    if (name.startsWith('bare')) fold(p, (x, y) => x < 0.42 && y > 0.74);
  } else if (name.startsWith('body')) hairs(p, 1, 4, name === 'body' ? -1 : 1);
  else if (name === 'neck') fold(p, () => true, 'orange+red');
  else if (name === 'leg' || name === 'hind') { hairs(p, 2, 3); fold(p, (_, y) => y < 0.4); }
  else if (name === 'tail') fold(p, (x, y) => x > 0.7 && y > 0.6);
  return rim(p);
}
