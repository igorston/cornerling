import type { Pet } from '../pet';
import { ball, coins, drink, hunt, lick, meat, pet, refuse, sleep } from './care';
import { brood, farewell, greet, grow, lay } from './family';
import { count, dig, express, glide, hoard, land, look, mirror, perch, quiet, rest, scratch, shade, sit, smoke, sneeze, stretch, tidy, walk } from './idle';
import { breathe, butterfly, campfire, cozy, pause, rainbow, scorch } from './scenes';
import { cheer, come, held, host, read, treat, trick } from './together';

/** Uma função por ação, chamada a cada passo enquanto ela durar. `p.t` é o tempo na etapa e `p.step`, a etapa. */
const ALL = {
  rest, walk, sit, look, glide, smoke, express, scratch, sneeze, dig, tidy, mirror, count, hoard, shade, perch, quiet, land, stretch,
  sleep, drink, hunt, coins, ball, meat, pet, lick, refuse,
  scorch, breathe, campfire, cozy, butterfly, rainbow, pause,
  greet, grow, lay, brood, farewell,
  held, come, read, cheer, treat, trick, host,
  /** Só a entrada: `begin` transforma em `meat`. */
  snack: meat,
};
export type Act = keyof typeof ALL;
export const RUN: Record<Act, (p: Pet, dt: number) => void> = ALL;
