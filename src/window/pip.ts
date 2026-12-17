/**
 * Leva o palco para uma janelinha sempre visível e traz de volta quando ela fecha.
 * O navegador só permite abrir em resposta a um clique ou tecla.
 */
export class Floating {
  win: Window | null = null;
  private opening = false;
  constructor(private stage: HTMLElement, private home: HTMLElement, private onMove: (w: Window) => void) {}

  get supported(): boolean { return !!window.documentPictureInPicture; }

  async open(): Promise<boolean> {
    if (this.win || this.opening) return true;
    const api = window.documentPictureInPicture;
    if (!api) return false;
    this.opening = true;
    try {
      const w = await api.requestWindow({ width: 420, height: 190, disallowReturnToOpener: true });
      for (const s of document.querySelectorAll('style')) w.document.head.append(s.cloneNode(true));
      w.document.title = document.title;
      w.document.documentElement.lang = document.documentElement.lang;
      w.document.body.className = 'floating';
      w.document.body.append(this.stage);
      this.win = w;
      w.addEventListener('pagehide', () => { this.win = null; this.home.append(this.stage); this.onMove(window); }, { once: true });
      this.onMove(w);
      return true;
    } catch (e) {
      console.warn('Janelinha não abriu:', e);
      return false;
    } finally { this.opening = false; }
  }
}

/**
 * Laço comandado pela janela em que o palco está: o da aba de origem para quando ela é minimizada.
 * O navegador às vezes segura o quadro por meio segundo; nesse caso, um temporizador da mesma janela assume.
 */
export class Loop {
  private turn = 0;
  constructor(private fps: () => number, private tick: (dt: number) => void) {}
  attach(w: Window): void {
    // Cada janela tem a sua vez; trocar de janela encerra o laço anterior.
    const turn = ++this.turn;
    let last = 0, raf = 0, timer = 0;
    const next = () => {
      w.cancelAnimationFrame(raf); w.clearTimeout(timer);
      raf = w.requestAnimationFrame(frame);
      timer = w.setTimeout(frame, 150);
    };
    const frame = () => {
      if (this.turn !== turn) return;
      next();
      const now = performance.now(), dt = (now - last) / 1000;
      if (last && dt < 1 / this.fps() - 0.004) return;
      // Depois de uma pausa longa (computador suspenso), o tempo perdido não conta.
      this.tick(last ? Math.min(dt, 0.5) : 0);
      last = now;
    };
    next();
  }
}
