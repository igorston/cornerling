import type { Pet } from '../pet';
import { ball, coins, drink, graze, hunt, lick, meat, refuse, sleep } from './care';
import { brood, court, farewell, greet, grow, hatch, lay, unborn } from './family';
import { bathe, count, dig, express, glide, hoard, land, look, mirror, perch, rest, scratch, shade, shelter, sit, smoke, sneeze, stargaze, stretch, tidy, walk } from './idle';
import { dry, unearth } from './habits';
import { exit, inside } from './home';
import { host } from './company';
import { breathe, butterfly, campfire, cozy, pause, rainbow, ritual, scorch } from './scenes';
import { season } from './season';
import { pet } from './touch';
import { toy } from './toys';
import { feel, sigh } from './weather';
import { cheer, come, held, nag, read, treat } from './together';

/** Uma função por ação, chamada a cada passo enquanto ela durar. `p.t` é o tempo na etapa e `p.step`, a etapa. */
const ALL = {
  rest, walk, sit, look, glide, smoke, express, scratch, sneeze, dig, tidy, mirror, count, hoard, shade, perch, stargaze, shelter, inside, exit, land, stretch, bathe,
  sleep, drink, hunt, graze, unearth, dry, coins, ball, meat, pet, lick, refuse,
  scorch, breathe, ritual, campfire, cozy, butterfly, rainbow, pause,
  greet, grow, lay, brood, court, farewell, unborn, hatch,
  feel, sigh, toy, season,
  held, come, read, cheer, nag, treat, host,
  /** Só a entrada: `begin` transforma em `meat`. */
  snack: meat,
};
export type Act = keyof typeof ALL;
export const RUN: Record<Act, (p: Pet, dt: number) => void> = ALL;
