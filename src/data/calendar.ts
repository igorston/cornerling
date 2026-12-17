/** Datas do calendário brasileiro em que a lojinha tem algo especial. */
export type Season = 'carnaval' | 'pascoa' | 'junina' | 'criancas' | 'natal' | 'anonovo';

/** Domingo de Páscoa (algoritmo de Meeus, calendário gregoriano). */
export function easter(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}
/** Terça-feira de Carnaval: 47 dias antes da Páscoa. */
export const carnival = (y: number): Date => { const d = easter(y); d.setDate(d.getDate() - 47); return d; };

export function season(now: Date): Season | null {
  const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
  // Dias de calendário, sem depender da hora nem de horário de verão.
  const diff = (to: Date) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(to.getFullYear(), to.getMonth(), to.getDate())) / 86_400_000);
  const c = diff(carnival(y)), p = diff(easter(y));
  if (c >= -10 && c <= 1) return 'carnaval';
  if (p >= -14 && p <= 1) return 'pascoa';
  if (m === 6) return 'junina';
  if (m === 10 && d >= 5 && d <= 14) return 'criancas';
  if (m === 12 && d <= 26) return 'natal';
  if ((m === 12 && d > 26) || (m === 1 && d <= 6)) return 'anonovo';
  return null;
}
