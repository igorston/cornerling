import type { Sky } from '../core/sky';
import { BAL } from '../data/balance';
import type { City } from '../data/cities';
import { NORMALS } from '../data/normals';

/**
 * O único arquivo que acessa a rede, e só quando a pessoa liga o tempo da cidade em Ajustes.
 * Envia a coordenada aproximada da cidade escolhida ao Open-Meteo, e mais nada.
 */
export const HOUR = 3_600_000;

/** Calor ou frio fora do comum: a máxima e a mínima do dia, comparadas com o normal da cidade naquele mês. Sem o normal, vale a temperatura de agora. */
export function heatOf(o: { now?: number; max?: number; min?: number; month?: number; city?: string }): 'hot' | 'cold' | null {
  const h = BAL.heat, n = o.city ? NORMALS[o.city] : undefined, m = o.month ?? -1;
  if (n && m >= 0 && m < 12 && Number.isFinite(o.max) && Number.isFinite(o.min)) {
    if (o.max! >= n[0][m] + h.above) return 'hot';
    if (o.min! <= n[1][m] - h.below) return 'cold';
    return null;
  }
  if (!Number.isFinite(o.now)) return null;
  return o.now! >= h.hot ? 'hot' : o.now! <= h.cold ? 'cold' : null;
}
/** Códigos de tempo da OMM, como o Open-Meteo devolve. Chuva, neve, neblina e vento vêm antes do calor e do frio. */
export function fromCode(code: number, wind: number, heat: 'hot' | 'cold' | null = null): Sky {
  if (code >= 95) return 'storm';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (wind >= 30) return 'wind';
  if (heat) return heat;
  return code === 3 ? 'cloudy' : 'clear';
}
/** O tempo na cidade agora, ou nulo se não der para saber. Nunca insiste: quem chama tenta de novo na próxima hora. */
export async function fetchSky(c: City): Promise<Sky | null> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
  try {
    const r = await fetch(skyUrl(c), { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) return null;
    const got = await r.json(), now = got?.current, day = got?.daily;
    if (!Number.isFinite(now?.weather_code)) return null;
    const heat = heatOf({ now: now.temperature_2m, max: day?.temperature_2m_max?.[0], min: day?.temperature_2m_min?.[0], month: Number(String(day?.time?.[0] ?? '').slice(5, 7)) - 1, city: c.id });
    return fromCode(now.weather_code, Number(now.wind_speed_10m) || 0, heat);
  } catch { return null; } finally { clearTimeout(timer); }
}
/** A única consulta: o tempo de agora, e a máxima e a mínima de hoje, na hora local da cidade. */
export const skyUrl = (c: City): string =>
  `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=weather_code,wind_speed_10m,temperature_2m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;

/** Uma resposta da cidade, com a hora em que chegou. É guardada, para o jogo já abrir com ela. */
export interface Reading { city: string; at: number; sky: Sky; }
/** Por quanto tempo uma resposta ainda vale, se não vier outra. */
export const FRESH = 3 * HOUR;
/** Sem notícia da cidade, o céu fica neutro: nublado não agrada, não incomoda e não dá figurinha. */
export const UNKNOWN: Sky = 'cloudy';

/**
 * Guarda a última resposta e decide quando perguntar de novo.
 * Com uma cidade escolhida, o tempo é o dela ou o neutro, nunca o imaginário: uma chuva inventada molharia o pet e colaria uma figurinha que não aconteceu.
 */
export class CityWeather {
  private asked = -Infinity;
  private city = '';
  constructor(private get: (c: City) => Promise<Sky | null> = fetchSky, private last: Reading | null = null, private keep: (r: Reading) => void = () => {}) {}
  private at(ms: number): Reading | null { const r = this.last; return r && r.city === this.city && Math.abs(ms - r.at) < FRESH ? r : null; }
  /** O tempo de agora veio mesmo da cidade? */
  known(ms: number): boolean { return !!this.city && !!this.at(ms); }
  /** O tempo na cidade, ou nulo se nenhuma foi escolhida. */
  now(c: City | undefined, ms: number): Sky | null {
    if (!c) { this.city = ''; this.asked = -Infinity; return null; }
    // A última resposta conta para o intervalo: abrir o jogo de novo na mesma hora não pergunta outra vez.
    if (c.id !== this.city) { this.city = c.id; this.asked = this.at(ms)?.at ?? -Infinity; }
    // Sem rede, espera ela voltar em vez de gastar a consulta da hora.
    if (Math.abs(ms - this.asked) >= HOUR && globalThis.navigator?.onLine !== false) {
      this.asked = ms;
      void this.get(c).then((sky) => { if (sky && this.city === c.id) this.keep((this.last = { city: c.id, at: ms, sky })); });
    }
    return this.at(ms)?.sky ?? UNKNOWN;
  }
}
