/**
 * O passo, guiado pela distância percorrida e não pelo relógio: a pata de apoio fica parada no chão enquanto o corpo passa por cima dela.
 * Por isso o maior dá passos mais longos e mais lentos, a corrida abre mais as pernas, e quem freia para de mexer as patas.
 */
export class Gait {
  /** Onde está no ciclo, de 0 a 1. */
  private u = 0;
  private reach = 0;
  private duty = 0.5;
  /** `gone`: quanto o corpo andou; `leg`: do quadril ao chão; `open`: abertura da perna, em radianos; `duty`: fração do ciclo com a pata no chão. */
  step(gone: number, leg: number, open: number, duty: number): void {
    this.reach = Math.sin(open);
    this.duty = duty;
    this.u = (this.u + (gone * duty) / (2 * leg * this.reach)) % 1;
  }
  /** O giro da perna que está `off` à frente no ciclo, e quanto ela se levanta, de 0 a 1. */
  leg(off: number): { turn: number; up: number } {
    const u = (this.u + off) % 1, d = this.duty, t = (u - d) / (1 - d);
    // Apoiada, a pata vai para trás em linha reta; no ar, volta para a frente em arco.
    return u < d ? { turn: -Math.asin(this.reach * (1 - (2 * u) / d)), up: 0 } : { turn: Math.asin(this.reach * Math.cos(Math.PI * t)), up: Math.sin(Math.PI * t) };
  }
  /** De -1 a 1, duas passadas por ciclo ou uma: para braços, cauda e balanço do corpo. */
  wave(times = 1): number { return Math.sin(this.u * times * 2 * Math.PI); }
}
