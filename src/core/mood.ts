import { BAL } from '../data/balance';
import type { Need, Needs, Pose } from './pet';

export type Mood = 'happy' | 'calm' | 'playful' | 'needy' | 'bored' | 'hungry' | 'thirsty' | 'sleepy' | 'nervous' | 'furious' | 'sulky' | 'proud' | 'gloomy';
export interface Feelings {
  needs: Needs; love: number; stress: number; sulk: number; pride: number;
  /** Segundos de bom humor que os cuidados deixaram. */
  joy: number;
  /** Segundos de janela aberta sem nenhum cuidado. */
  neglect: number;
  /** O humor de 0 a 100, que sobe e desce aos poucos. */
  spirit: number;
}
/** O humor que mais pesa agora, do mais urgente ao mais tranquilo. Necessidade leve não muda o humor: vira só um gesto (`hintOf`). */
export function moodOf(f: Feelings): Mood {
  const n = f.needs, s = BAL.show;
  if (f.stress >= 80) return 'furious';
  if (f.sulk > 0) return 'sulky';
  if (f.stress >= BAL.stress.angry) return 'nervous';
  if (n.energy < s.energy) return 'sleepy';
  if (n.water < s.water) return 'thirsty';
  if (n.food < s.food) return 'hungry';
  if (f.pride > 0) return 'proud';
  if (f.love < BAL.needyLove || f.neglect > BAL.needyAfter) return 'needy';
  if (n.fun < s.fun) return 'bored';
  // Bem cuidado, mas com o humor no chão: o clima ou a irritação o abateram.
  if (f.spirit < BAL.spirit.gloomy) return 'gloomy';
  if (f.spirit < BAL.spirit.happy) return 'calm';
  return f.joy > 0 && n.fun > 62 && n.energy > 50 ? 'playful' : 'happy';
}
/** Como ele mostra cada humor quando para um pouco. */
export const MOOD_POSE: Record<Mood, Pose> = {
  happy: 'hop', calm: 'sit', playful: 'bow', needy: 'beg', bored: 'bored', hungry: 'belly', thirsty: 'pant',
  sleepy: 'yawn', nervous: 'angry', furious: 'angry', sulky: 'sulk', proud: 'proud', gloomy: 'hide',
};
const HINTS: [Need, Pose][] = [['energy', 'yawn'], ['water', 'pant'], ['food', 'belly'], ['fun', 'bored']];
/** Sinal de uma necessidade que está baixando, se houver. */
export const hintOf = (n: Needs): Pose | null => HINTS.find(([k]) => n[k] < BAL.hint[k])?.[1] ?? null;
