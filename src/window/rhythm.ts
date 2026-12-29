import type { Pet, Pose } from '../core/pet';

/** Posturas em que quase nada se mexe: só a respiração, um piscar de olhos. */
const STILL = new Set<Pose>(['idle', 'sit', 'look', 'lie', 'sleep', 'read', 'bored', 'sulk', 'proud', 'gaze', 'beg', 'front', 'back', 'shift', 'around', 'doze', 'preen', 'wiggle', 'tap', 'gather']);
const FAST = new Set<Pose>(['run', 'glide', 'held', 'hop', 'fan', 'shake', 'summon']);
/**
 * Quantos quadros por segundo a cena pede agora. Cada quadro acorda o navegador e a placa de vídeo, então o ritmo segue o movimento:
 * liso quando ele corre, voa ou está no colo, e baixo quando está quieto, que é a maior parte do dia.
 * Todos dividem 60, para cada quadro durar sempre o mesmo. Andando, 15 quadros a 15 px/s dão um pixel por quadro, sem tremor.
 * `lively` é a cena com troca de postura, partículas ou algo se movendo; o Z do sono, lento, não conta.
 */
export function rhythm(p: Pet, lively: boolean): number {
  if (FAST.has(p.pose) || p.y > 0 || p.ball || p.mouse || p.jet || p.sway > 0.02 || p.visitors.some((v) => v.pose === 'glide')) return 30;
  // Andando, só 15 ou 30: um pixel ou meio por quadro. A 20, os passos sairiam desiguais.
  if (p.pose === 'walk' && (lively || p.bolt || p.drops.length || p.bug || p.meat)) return 30;
  if (lively || p.bolt || !(STILL.has(p.pose) || p.pose === 'walk') || p.drops.length || p.bug || p.meat) return 20;
  if (p.pose === 'walk' || p.raining || p.sky === 'snow' || p.weather || p.visitors.some((v) => v.pose === 'walk') || p.act === 'court') return 15;
  return p.pose === 'sleep' || p.pose === 'lie' ? 6 : 10;
}
