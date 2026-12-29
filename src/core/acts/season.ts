import { BAL } from '../../data/balance';
import { openLane } from '../path';
import type { Season4 } from '../sky';
import type { Pet } from '../pet';

/**
 * O que cada estação põe no quintal, e o que ele faz com isso: segue um vaga-lume no verão, brinca nas folhas do outono,
 * estranha a geada do inverno e cheira as flores da primavera. É um gosto dele: não enche nada e não pede nada.
 */
export const SEASONS: Season4[] = ['summer', 'autumn', 'winter', 'spring'];
/** Os montinhos de folhas do outono: posição, como fração do que há entre a moradia e a água, e fileira. */
export const PILES: readonly (readonly [f: number, z: number])[] = [[0.14, 27], [0.44, 5], [0.76, 33]];
export const pileX = (p: Pet, i: number): number => Math.round(84 + PILES[i][0] * (p.shore - 60 - 84));

/** Há algo da estação para ver agora? */
export function seasonal(p: Pet): boolean {
  if (p.raining || p.pack > 0.1 || p.weather) return false;
  const h = p.hour, day = h >= 7 && h < 18.5;
  // Ao fim da tarde, para quem encerra o dia às 18 h também ver.
  return { summer: h >= 17.3 || h < 5, autumn: day, winter: h >= 5 && h < 10, spring: day }[p.season];
}
export function season(p: Pet, dt: number): void {
  if (!seasonal(p) && p.step === 0) return p.finish();
  if (p.step === 0) {
    if (!p.count) {
      p.count = 1;
      // Vai ao montinho mais perto; nas outras estações, a um canto qualquer.
      const near = PILES.map((_, i) => i).sort((a, b) => Math.abs(pileX(p, a) - p.x) - Math.abs(pileX(p, b) - p.x))[0];
      p.pile = p.season === 'autumn' ? near : -1;
      p.target = p.pile >= 0 ? pileX(p, near) : p.somewhere();
      p.tz = openLane(p, p.target, p.pile >= 0 ? PILES[near][1] : 2 + p.rnd() * (BAL.world.deep - 4));
    }
    return p.settle(p.target, p.facing, dt);
  }
  const t = p.t, done = (stamp: boolean, long: number) => { if (stamp) p.stamp(`sky:${p.season === 'spring' ? 'blossom' : p.season}`); if (t > long) p.finish('sit'); };
  switch (p.season) {
    case 'autumn':
      // Pula, cava e se espalha: as folhas voam baixo e caem em volta.
      p.pose = t < 2.6 ? 'hop' : t < 5 ? 'dig' : t < 7.5 ? 'wiggle' : 'proud';
      if (t < 5) { p.every(0.16, dt, () => { const s = p.rnd() < 0.5 ? -1 : 1; p.emit('leaf', p.x + s * (8 + p.rnd() * 12), 3 + p.rnd() * 6, s * (18 + p.rnd() * 34), 34 + p.rnd() * 24); }); p.kicked = 1; }
      return done(t > 3, 9.5);
    case 'spring':
      p.pose = t < 3.6 ? 'tidy' : p.count === 2 && t < 5 ? 'sneeze' : t < 7 ? 'gaze' : 'look';
      if (p.count === 1 && t > 3) p.count = p.rnd() < 0.35 ? 2 : 3;
      return done(t > 2, 8.5);
    case 'summer':
      // Só acompanha com os olhos, e a luzinha vai embora sozinha.
      p.pose = t < 10 ? 'idle' : 'gaze';
      return done(t > 3, 13);
    default:
      // Fareja a grama branca, se arrepia, e o ar sai em fumacinha.
      p.pose = t < 2.4 ? 'tidy' : t < 4.4 ? 'shiver' : 'look';
      if (t > 4.4) p.every(1.3, dt, () => p.emit('smoke', p.x + p.facing * p.reach, p.build.mouth * p.life.size * 0.9));
      return done(t > 2, 9);
  }
}
