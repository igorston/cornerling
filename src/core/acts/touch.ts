import { BAL } from '../../data/balance';
import type { Pet, Pose } from '../pet';

/**
 * Como ele responde a um carinho: depende de onde a mão está, do temperamento e de quanto afeto já existe entre vocês.
 * É só resposta: o que o carinho rende, e o quanto insistir irrita, fica em `requests.ts` e em `BAL`, igual para toda parte.
 */
export const PARTS = ['head', 'belly', 'back', 'tail'] as const;
export type Part = (typeof PARTS)[number];
/** O gosto de cada temperamento: onde mais gosta, onde não quer a mão (se houver) e o gesto com que agradece. */
export interface Taste { best: Part; worst: Part | null; after: Pose; }

/** 0: ainda se estranham; 1: já se conhecem; 2: confiam um no outro. */
export const bond = (love: number): 0 | 1 | 2 => (love < BAL.bond[0] ? 0 : love < BAL.bond[1] ? 1 : 2);

export function answer(p: Pet, part: Part): [Pose, number][] {
  const { best, worst, after } = p.temper.touch, near = bond(p.love);
  // Onde não gosta, avisa. Com confiança, só recusa com jeito.
  if (part === worst) return near === 2 ? [['startle', 0.4], ['refuse', 1.3]] : [['startle', 0.5], ['angry', 1.1]];
  if (near === 0 && part !== best) return [['startle', 0.6], ['look', 1.5]];
  const how: Record<Part, [Pose, number]> = { head: ['nuzzle', 2], belly: near === 2 ? ['roll', 2.8] : ['wiggle', 1.8], back: ['arch', 2], tail: ['chase', 1.9] };
  return [how[part], ...(near === 2 || part === best ? [[after, 1.4] as [Pose, number]] : []), ...(part === best ? [['hop', 0.9] as [Pose, number]] : [])];
}
export function pet(p: Pet): void {
  if (!p.reply.length) p.reply = answer(p, 'head');
  const now = p.reply[p.step];
  if (!now) { p.reply = []; return p.finish(); }
  p.pose = now[0];
  if (p.t > now[1]) { p.step++; p.t = 0; }
}
/** Quanto tempo leva a resposta inteira. */
export const replyTime = (r: [Pose, number][]): number => r.reduce((a, [, s]) => a + s, 0);
