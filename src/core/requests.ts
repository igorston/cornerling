import { BAL } from '../data/balance';

export type Req = 'feed' | 'water' | 'play' | 'pet' | 'sleep';
export const REQS: Req[] = ['feed', 'water', 'play', 'pet', 'sleep'];
/** O que aconteceu com o pedido. */
export type Verdict = 'ok' | 'queued' | 'repeat' | 'refused' | 'broken' | 'ignored' | 'woke' | 'tooMuch';

/** Paciência do dragão e estado da barra. */
export class Patience {
  stress = 0;
  /** Segundos até cada botão voltar. */
  broken: Record<Req, number> = { feed: 0, water: 0, play: 0, pet: 0, sleep: 0 };
  /** Vezes em que aceitou algo mesmo satisfeito. */
  extra: Record<string, number> = {};
  pets = 0;
  scorchWait = 0;
  /** Vai soprar na barra assim que puder. */
  fury = false;
  private last: { req: Req; ago: number } | null = null;

  update(dt: number): void {
    this.stress = Math.max(0, this.stress - BAL.stress.calmPerSec * dt);
    this.scorchWait = Math.max(0, this.scorchWait - dt);
    this.pets = Math.max(0, this.pets - dt / BAL.petForget);
    for (const r of REQS) this.broken[r] = Math.max(0, this.broken[r] - dt);
    if (this.last) this.last.ago += dt;
  }
  /** Verdadeiro se for o segundo clique de um duplo clique. */
  bounced(req: Req): boolean {
    const b = this.last?.req === req && this.last.ago < BAL.doubleClick;
    if (!b) this.last = { req, ago: 0 };
    return b;
  }
  annoy(v: number, patience: number): void {
    this.stress = Math.min(100, this.stress + v / patience);
    if (this.stress < 100) return;
    if (this.scorchWait > 0) this.stress = 95;
    else this.fury = true;
  }
  scorch(rnd: () => number): void {
    const [a, b] = BAL.broken;
    for (const r of REQS) this.broken[r] = a + rnd() * (b - a);
    this.fury = false;
    this.stress = BAL.stress.after;
    this.scorchWait = BAL.scorchAgain;
  }
  get isBroken(): boolean { return REQS.some((r) => this.broken[r] > 0); }
}
