/**
 * As missões do começo: ensinam cada cuidado uma única vez e rendem moedas. Valem para o jogo inteiro, e não por pet.
 * Podem ser cumpridas em qualquer ordem; a interface mostra a primeira que falta.
 */
export const STEPS = ['name', 'float', 'feed', 'water', 'play', 'pet'] as const;
export type Step = (typeof STEPS)[number];
export const nextStep = (done: readonly string[]): Step | null => STEPS.find((s) => !done.includes(s)) ?? null;
/** Cumpre uma missão. Devolve quantas moedas ela rende: 0 se já estava cumprida, e mais na última. */
export function complete(done: string[], step: Step, each: number, all: number): number {
  if (done.includes(step)) return 0;
  done.push(step);
  return each + (nextStep(done) ? 0 : all);
}
