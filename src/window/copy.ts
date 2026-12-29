/**
 * Cópia automática em um arquivo do computador, só para quem liga. Quem grava é o próprio navegador, direto no disco: nada sai pela rede.
 * A referência ao arquivo fica no IndexedDB. A cada abertura, o navegador pode pedir a permissão de novo, e aí a cópia espera um clique.
 */
export type CopyState = 'none' | 'off' | 'on' | 'paused';
interface FileRef {
  readonly name: string;
  createWritable(): Promise<{ write(s: string): Promise<void>; close(): Promise<void> }>;
  queryPermission?(o: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission?(o: { mode: 'readwrite' }): Promise<PermissionState>;
}
type Picker = (o: object) => Promise<FileRef>;
const RW = { mode: 'readwrite' } as const, EVERY = 600_000, SOON = 60_000;

/** Uma gaveta com um item só. Sem IndexedDB, a cópia vale até fechar a página. */
function drawer<T>(mode: IDBTransactionMode, use: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return new Promise((done) => {
    try {
      const open = indexedDB.open('cornerling', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('copy');
      open.onerror = () => done(null);
      open.onsuccess = () => {
        try {
          const r = use(open.result.transaction('copy', mode).objectStore('copy'));
          r.onsuccess = () => { open.result.close(); done(r.result); };
          r.onerror = () => { open.result.close(); done(null); };
        } catch { open.result.close(); done(null); }
      };
    } catch { done(null); }
  });
}

export class Copy {
  state: CopyState = 'none';
  private file: FileRef | null = null;
  private at = -Infinity;
  private busy: Promise<boolean> | null = null;
  /** `text` monta a cópia de agora; `done` avisa que uma foi gravada ou que o estado mudou. */
  constructor(private text: () => string, private done: (saved: boolean) => void) {}
  get name(): string { return this.file?.name ?? ''; }
  private get picker(): Picker | undefined { return (window as { showSaveFilePicker?: Picker }).showSaveFilePicker; }

  /** Ao abrir o jogo: procura o arquivo escolhido antes. Nunca pede nada sozinho. */
  async load(): Promise<void> {
    if (!this.picker || !isSecureContext) return;
    this.file = await drawer<FileRef>('readonly', (s) => s.get('file')) ?? null;
    let ok = false;
    try { ok = !!this.file && (await this.file.queryPermission?.(RW) ?? 'granted') === 'granted'; } catch { /* arquivo de outra época do navegador */ }
    this.state = !this.file ? 'off' : ok ? 'on' : 'paused';
    this.done(false);
  }
  /** Escolhe o arquivo na janela do sistema. Devolve falso só quando o navegador não deixa. */
  async choose(name: string): Promise<boolean> {
    try {
      const file = await this.picker!({ id: 'cornerling', suggestedName: name, startIn: 'documents', types: [{ description: 'Cornerling', accept: { 'text/plain': ['.txt'] } }] });
      this.file = file;
      this.state = 'on';
      await drawer('readwrite', (s) => s.put(file, 'file'));
    } catch (e) { return (e as Error)?.name === 'AbortError'; }
    return this.write();
  }
  /** Volta a gravar no mesmo arquivo, depois de um clique. */
  async resume(): Promise<boolean> {
    try { if ((await this.file?.requestPermission?.(RW) ?? 'granted') !== 'granted') return false; } catch { return false; }
    this.state = 'on';
    return this.write();
  }
  /** Para de gravar. O arquivo fica como está. */
  async stop(): Promise<void> {
    if (this.state === 'none') return;
    this.file = null;
    this.state = 'off';
    this.done(false);
    // Quem chama vai recarregar a página: não espera para sempre por um navegador travado.
    await Promise.race([drawer('readwrite', (s) => s.delete('file')), new Promise((ok) => setTimeout(ok, 800))]);
  }
  /** Grava se já for hora; ao fechar a janelinha (`soon`), basta ter passado um minuto. */
  tick(now: number, soon = false): void { if (this.state === 'on' && !this.busy && Math.abs(now - this.at) >= (soon ? SOON : EVERY)) void this.write(); }
  private write(): Promise<boolean> {
    return this.busy ??= (async () => {
      const file = this.file;
      this.at = Date.now();
      try {
        // O navegador escreve ao lado e só troca no fim: uma queda no meio não estraga a cópia anterior.
        const w = await file!.createWritable();
        await w.write(this.text());
        await w.close();
        if (this.file === file) this.done(true);
        return true;
      } catch {
        // Arquivo movido, disco cheio ou permissão retirada: espera a pessoa.
        if (this.file === file) { this.state = 'paused'; this.done(false); }
        return false;
      } finally { this.busy = null; }
    })();
  }
}
