import { BAL } from '../data/balance';
import type { Pose } from './pet';

export type Mood = 'happy' | 'calm' | 'playful' | 'needy' | 'bored' | 'hungry' | 'thirsty' | 'sleepy' | 'nervous' | 'furious' | 'sulky' | 'proud';
export interface Feelings {
  needs: { food: number; water: number; energy: number; fun: number };
  love: number; stress: number; sulk: number; pride: number; sinceCare: number;
}
/** O humor que mais pesa agora, do mais urgente ao mais tranquilo. */
export function moodOf(f: Feelings): Mood {
  const n = f.needs, s = BAL.show;
  if (f.stress >= 80) return 'furious';
  if (f.sulk > 0) return 'sulky';
  if (f.stress >= BAL.stress.angry) return 'nervous';
  if (n.energy < s.energy) return 'sleepy';
  if (n.water < s.water) return 'thirsty';
  if (n.food < s.food) return 'hungry';
  if (f.pride > 0) return 'proud';
  if (f.love < 35 || f.sinceCare > BAL.needyAfter) return 'needy';
  if (n.fun < s.fun) return 'bored';
  if (n.fun > 78 && n.energy > 60) return 'playful';
  return ((n.food + n.water + n.energy + n.fun) / 4) * 0.6 + f.love * 0.4 >= 64 ? 'happy' : 'calm';
}
/** Como ele mostra cada humor quando para um pouco. */
export const MOOD_POSE: Record<Mood, Pose> = {
  happy: 'hop', calm: 'sit', playful: 'bow', needy: 'beg', bored: 'bored', hungry: 'belly', thirsty: 'pant',
  sleepy: 'yawn', nervous: 'angry', furious: 'angry', sulky: 'sulk', proud: 'proud',
};
