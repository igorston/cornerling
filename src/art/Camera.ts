/**
 * Mostra um pedaço do quintal. Fica quieta enquanto ele está no meio da vista, e só então desliza até ele,
 * acelerando e freando: câmera que balança o tempo todo distrai.
 */
export class Camera {
  /** Canto esquerdo da vista, no quintal. */
  x = 0;
  private v = 0;
  private goal = 0;
  private fresh = true;
  /** Largura da vista e do quintal. */
  private w = 210;
  private world = 420;

  resize(w: number, world: number): void { this.w = w; this.world = world; this.fresh = true; }
  /** Um quintal mais estreito que a vista fica no meio dela. */
  private bound(x: number): number { const over = this.world - this.w; return over <= 0 ? over / 2 : Math.min(over, Math.max(0, x)); }

  /** `facing`: olha um pouco à frente dele. `still`: sem movimento de câmera, vai direto. */
  follow(px: number, facing: number, dt: number, still: boolean): void {
    const off = px - (this.goal + this.w / 2), band = this.w * 0.2;
    if (this.fresh || Math.abs(off) > band) this.goal = this.bound(px + facing * this.w * 0.12 - this.w / 2);
    if (this.fresh || still) { this.x = this.goal; this.v = 0; this.fresh = false; return; }
    // Mola amortecida: a velocidade nunca salta, nem quando o destino muda no caminho.
    for (let left = dt; left > 0; left -= 0.02) {
      const h = Math.min(left, 0.02);
      this.v += ((this.goal - this.x) * 7 - this.v * 5.3) * h;
      this.x += this.v * h;
    }
    // O último ajuste é menor que um décimo de pixel, para não contar como tranco se ele voltar a andar em seguida.
    if (Math.abs(this.goal - this.x) < 0.1 && Math.abs(this.v) < 0.6) { this.x = this.goal; this.v = 0; }
  }
  get moving(): boolean { return this.v !== 0; }
  /** Vai direto ao pet no próximo quadro. */
  reset(): void { this.fresh = true; }
}
