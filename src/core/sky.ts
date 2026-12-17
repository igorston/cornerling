/** O tempo lá fora. Sem rede: é sorteado pela data e pela estação, e o mesmo dia dá sempre o mesmo tempo. */
export type Sky = 'clear' | 'cloudy' | 'drizzle' | 'rain' | 'storm' | 'wind' | 'fog';
export const SKIES: Sky[] = ['clear', 'cloudy', 'drizzle', 'rain', 'storm', 'wind', 'fog'];
export const isWet = (s: Sky): boolean => s === 'drizzle' || s === 'rain' || s === 'storm';

/** Sorteio fixo de 0 a 1 para cada número. */
function roll(n: number): number {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 2 ** 32;
}
/** Estações do hemisfério sul: verão 0, outono 1, inverno 2, primavera 3. */
export const seasonOf = (month: number): number => Math.floor(((month + 1) % 12) / 3);

export function imagined(d: Date): Sky {
  const day = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000), season = seasonOf(d.getMonth()), hour = d.getHours();
  const r = roll(day * 31 + Math.floor(hour / 2)), wet = roll(day * 7 + 1) < [0.5, 0.3, 0.15, 0.4][season];
  if (wet) return r < 0.28 ? (season === 0 && hour >= 14 ? 'storm' : 'rain') : r < 0.5 ? 'drizzle' : r < 0.75 ? 'cloudy' : 'clear';
  if (season === 2 && hour < 9 && r < 0.35) return 'fog';
  return r < (season === 2 || season === 3 ? 0.22 : 0.1) ? 'wind' : r < 0.45 ? 'cloudy' : 'clear';
}
