import type { Px } from '../../art/px';
import { rim, soften } from '../../art/texture';
import { fold, hairs } from '../pelt';

/**
 * O acabamento das peças da capivara: pelo curto, penteado para trás, e as dobras onde uma peça encosta na outra.
 * Entra por cima do desenho pronto e nunca muda o contorno, para poses, enfeites e a boca continuarem no lugar.
 */
/** `name`: a peça, como `head-happy` ou `body-back`. */
export function finish(p: Px, name: string): Px {
  soften(p);
  if (name.startsWith('head-front')) { /* O rosto de frente fica limpo. */ }
  else if (name.startsWith('head')) {
    // Pelo só na nuca e na bochecha: olho, focinho e boca ficam limpos.
    const q = [...p.d];
    hairs(p, 3, 5);
    if (name !== 'head-back') for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (x > p.w * 0.4) p.set(x, y, q[y * p.w + x]);
    fold(p, (x, y) => x < 0.3 && y > 0.45);
  } else if (name.startsWith('body')) hairs(p, 1, 5, name === 'body' ? -1 : 1);
  else if (name === 'leg') { hairs(p, 2, 4); fold(p, (_, y) => y < 0.42); }
  return rim(p);
}
