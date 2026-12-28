/** Guarda o estado em duas cópias alternadas com verificação, e garante que só uma aba comande. */
export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void; }
// O nome antigo do projeto fica nas chaves, para ninguém perder o pet.
const KEY = 'work-companion', SLOTS = [`${KEY}:a`, `${KEY}:b`], LOCK = `${KEY}:lock`;

function sum(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
/** Um estado por espécie; `active` é quem está na janelinha. */
export interface Saved { v: 3; n: number; active: string; pets: Record<string, unknown>; prefs: unknown; }
export const pack = (s: Saved): string => { const j = JSON.stringify(s); return `${sum(j)}|${j}`; };
/** Lê também a versão 2, que só conhecia o dragão. */
export function unpack(raw: string | null): Saved | null {
  if (!raw) return null;
  const i = raw.indexOf('|'), j = raw.slice(i + 1);
  if (i < 1 || sum(j) !== raw.slice(0, i)) return null;
  try {
    const s = JSON.parse(j);
    if (!Number.isFinite(s?.n)) return null;
    if (s.v === 2 && s.pet) return { v: 3, n: s.n, active: 'dragon', pets: { dragon: s.pet }, prefs: s.prefs };
    return s.v === 3 && typeof s.active === 'string' && s.pets && typeof s.pets === 'object' ? s : null;
  } catch { return null; }
}

export class Save {
  private n = 0;
  readonly id = Math.random().toString(36).slice(2);
  constructor(private store: Store | null) {}

  read(): Saved | null {
    const got = SLOTS.map((k) => unpack(this.get(k))).filter((s): s is Saved => !!s).sort((a, b) => b.n - a.n)[0];
    if (got) { this.n = got.n; return got; }
    // Primeira versão: só o estado do dragão, sem verificação.
    try { const old = JSON.parse(this.get(KEY) ?? 'null'); return old?.v === 1 ? { v: 3, n: 0, active: 'dragon', pets: { dragon: old }, prefs: null } : null; } catch { return null; }
  }
  write(active: string, pets: Record<string, unknown>, prefs: unknown): boolean {
    this.n++;
    return this.set(SLOTS[this.n % 2], pack({ v: 3, n: this.n, active, pets, prefs }));
  }

  /** Assume o comando se nenhuma outra aba estiver ativa (ou à força). */
  claim(now: number, force = false): boolean {
    let l: { id: string; at: number } | null = null;
    try { l = JSON.parse(this.get(LOCK) ?? 'null'); } catch { /* trava estragada conta como livre */ }
    if (!force && l && l.id !== this.id && Math.abs(now - l.at) < 6000) return false;
    this.set(LOCK, JSON.stringify({ id: this.id, at: now }));
    return true;
  }
  /** Apaga tudo: pets, ajustes e a versão antiga. A trava fica com quem apagou. */
  clear(): void {
    for (const k of [...SLOTS, KEY]) try { this.store?.removeItem(k); } catch { /* nada a apagar */ }
    this.n = 0;
  }
  release(): void {
    try { if (JSON.parse(this.get(LOCK) ?? 'null')?.id === this.id) this.store?.removeItem(LOCK); } catch { /* nada a soltar */ }
  }
  private get(k: string): string | null { try { return this.store?.getItem(k) ?? null; } catch { return null; } }
  private set(k: string, v: string): boolean { try { this.store?.setItem(k, v); return !!this.store; } catch { return false; } }
}
