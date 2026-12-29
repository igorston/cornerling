import type { Climate, Weather } from '../species/species';

/** O tempo lá fora. Sem rede: é sorteado pela data e pela estação, e o mesmo dia dá sempre o mesmo tempo. */
export type Sky = 'clear' | 'cloudy' | 'drizzle' | 'rain' | 'storm' | 'wind' | 'fog' | 'hot' | 'cold' | 'snow';
export const SKIES: Sky[] = ['clear', 'cloudy', 'drizzle', 'rain', 'storm', 'wind', 'fog', 'hot', 'cold', 'snow'];
export const isWet = (s: Sky): boolean => s === 'drizzle' || s === 'rain' || s === 'storm';

const OUTSIDE: Record<Sky, Climate | null> = { clear: 'sun', cloudy: null, drizzle: 'rain', rain: 'rain', storm: 'storm', wind: 'wind', fog: 'fog', hot: 'heat', cold: 'cold', snow: 'snow' };
const POWER: Record<Weather, Climate> = { sun: 'sun', heat: 'heat', snow: 'snow', bloom: 'spring', rain: 'storm' };
/** O clima a que ele reage. O poder toma o lugar do tempo de fora; à noite não há sol. */
export function climateOf(sky: Sky, power: Weather | undefined, night: boolean): Climate | null {
  const c = power ? POWER[power] : OUTSIDE[sky];
  return c === 'sun' && night ? null : c;
}

/** O tempo que se vê agora, para dizer o nome: o do poder no lugar do de fora, e a lua no lugar do sol. */
export type Seen = Sky | 'spring' | 'night';
export const SEEN: Seen[] = [...SKIES, 'spring', 'night'];
const SHOWN: Record<Weather, Seen> = { sun: 'clear', heat: 'hot', snow: 'snow', bloom: 'spring', rain: 'storm' };
export function seenOf(sky: Sky, power: Weather | undefined, night: boolean): Seen {
  const s = power ? SHOWN[power] : sky;
  return s === 'clear' && night ? 'night' : s;
}

/** Sorteio fixo de 0 a 1 para cada número. */
function roll(n: number): number {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 2 ** 32;
}
/** Estações do hemisfério sul: verão 0, outono 1, inverno 2, primavera 3. */
export const seasonOf = (month: number): number => Math.floor(((month + 1) % 12) / 3);

export type Season4 = 'summer' | 'autumn' | 'winter' | 'spring';
const NAMES: Season4[] = ['summer', 'autumn', 'winter', 'spring'];
/** A estação de um dia, e a de antes: nos primeiros 12 dias, uma toma o lugar da outra aos poucos (`k`, de 0 a 1). */
export function seasonAt(d: Date): { now: Season4; from: Season4; k: number } {
  const s = seasonOf(d.getMonth()), starts = (d.getMonth() + 1) % 3 === 0;
  return { now: NAMES[s], from: NAMES[(s + 3) % 4], k: starts ? Math.min(1, d.getDate() / 12) : 1 };
}
/** Qual das duas vale para a coisa de número `i` do quintal: cada planta muda no seu dia, e nada muda de uma vez. */
export const turned = (s: { now: Season4; from: Season4; k: number }, i: number): Season4 => (((i * 0.618034 + 0.31) % 1) < s.k ? s.now : s.from);

export function imagined(d: Date): Sky {
  const day = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000), season = seasonOf(d.getMonth()), hour = d.getHours();
  const r = roll(day * 31 + Math.floor(hour / 2)), wet = roll(day * 7 + 1) < [0.5, 0.3, 0.15, 0.4][season], other = roll(day * 13 + 5);
  // No inverno, uma neve de vez em quando.
  if (wet && season === 2 && other < 0.3) return 'snow';
  if (wet) return r < 0.28 ? (season === 0 && hour >= 14 ? 'storm' : 'rain') : r < 0.5 ? 'drizzle' : r < 0.75 ? 'cloudy' : 'clear';
  // Até as 10 h, para quem começa o dia às 9 também ver.
  if (season === 2 && hour < 10 && r < 0.35) return 'fog';
  // Dias inteiros mais quentes ou mais frios, conforme a estação.
  if (season === 0 && other < 0.45 && hour >= 11 && hour < 17) return 'hot';
  if (season === 2 && other < 0.45 && (hour < 11 || hour >= 17)) return 'cold';
  return r < (season === 2 || season === 3 ? 0.22 : 0.1) ? 'wind' : r < 0.45 ? 'cloudy' : 'clear';
}
