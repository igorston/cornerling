import { SKIES, type Sky } from '../core/sky';
import { BAL } from '../data/balance';
import type { City } from '../data/cities';
import { NORMALS, USUAL } from '../data/normals';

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
/** O que a cidade respondeu: o tempo de agora e, para mais tarde, a previsão hora a hora (uma letra por hora, a posição em `SKIES`). */
export interface Answer { sky: Sky; from: number; ahead: string; }
/** Uma resposta guardada, com a hora em que chegou: é com ela que o jogo já abre. */
export interface Reading extends Answer { city: string; at: number; }

/** O tempo na cidade agora e nos próximos dias, ou nulo se não der para saber. Nunca insiste: quem chama tenta de novo na próxima hora. */
export async function fetchSky(c: City): Promise<Answer | null> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
  try {
    const r = await fetch(skyUrl(c), { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    return r.ok ? read(c, await r.json()) : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
/** Entende a resposta. A previsão é um extra: sem ela, ou com ela estranha, o tempo de agora ainda vale. */
export function read(c: City, got: any): Answer | null {
  const now = got?.current, day = got?.daily, hour = got?.hourly;
  if (!Number.isFinite(now?.weather_code)) return null;
  /** Calor ou frio de um dia da resposta. */
  const heat = (i: number, t?: number) => heatOf({ now: t, max: day?.temperature_2m_max?.[i], min: day?.temperature_2m_min?.[i], month: Number(String(day?.time?.[i] ?? '').slice(5, 7)) - 1, city: c.id });
  const from = Date.parse(`${hour?.time?.[0]}Z`) - Number(got?.utc_offset_seconds) * 1000, codes: unknown = hour?.weather_code;
  const ahead = Number.isFinite(from) && Array.isArray(codes) ? codes.slice(0, 24 * DAYS).map((k, i) => (Number.isFinite(k) ? SKIES.indexOf(fromCode(k, Number(hour.wind_speed_10m?.[i]) || 0, heat(Math.floor(i / 24)))) : '-')).join('') : '';
  return { sky: fromCode(now.weather_code, Number(now.wind_speed_10m) || 0, heat(0, now.temperature_2m)), from: ahead ? from : 0, ahead };
}
/** A única consulta: o tempo de agora, e a previsão dos próximos dias, na hora local da cidade. */
export const DAYS = 7;
export const skyUrl = (c: City): string =>
  `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=weather_code,wind_speed_10m,temperature_2m&hourly=weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=${DAYS}`;

/** Por quanto tempo o tempo lido ainda vale como o de agora. */
export const FRESH = 3 * HOUR;
/** De onde vem o tempo: lido há pouco, previsto na última leitura, ou o de costume na cidade. */
export type Source = 'read' | 'ahead' | 'usual';
/** Uma leitura guardada, se estiver inteira. */
export function readingFrom(r: any): Reading | null {
  if (typeof r?.city !== 'string' || !Number.isFinite(r.at) || !SKIES.includes(r.sky)) return null;
  const good = Number.isFinite(r.from) && typeof r.ahead === 'string' && r.ahead.length <= 24 * DAYS && /^[\d-]*$/.test(r.ahead);
  return { city: r.city, at: r.at, sky: r.sky, from: good ? r.from : 0, ahead: good ? r.ahead : '' };
}
/** O céu da maioria dos dias naquele mês, na cidade: aberto ou nublado. */
export const usual = (c: City, ms: number): Sky => (USUAL[c.id]?.[new Date(ms).getMonth()] === 'a' ? 'clear' : 'cloudy');

/**
 * Guarda a última resposta e decide quando perguntar de novo.
 * Com uma cidade escolhida, o tempo é o dela: o lido há pouco, o previsto na última leitura ou o de costume. Nunca o imaginário, nem por um instante.
 */
export class CityWeather {
  private asked = -Infinity;
  private city = '';
  /** De onde veio o último tempo dado. Só o lido é certo: o resto não dá figurinha. */
  source: Source = 'usual';
  constructor(private get: (c: City) => Promise<Answer | null> = fetchSky, private last: Reading | null = null, private keep: (r: Reading) => void = () => {}) {}
  /** O tempo na cidade, ou nulo se nenhuma foi escolhida. */
  now(c: City | undefined, ms: number): Sky | null {
    if (!c) { this.city = ''; this.asked = -Infinity; return null; }
    const mine = () => (this.last?.city === c.id && ms >= this.last.at - HOUR ? this.last : null);
    // A última resposta conta para o intervalo: abrir o jogo de novo na mesma hora não pergunta outra vez.
    if (c.id !== this.city) { this.city = c.id; this.asked = mine()?.at ?? -Infinity; }
    // Sem rede, espera ela voltar em vez de gastar a consulta da hora.
    if (Math.abs(ms - this.asked) >= HOUR && globalThis.navigator?.onLine !== false) {
      this.asked = ms;
      void this.get(c).then((a) => { if (a && this.city === c.id) this.keep((this.last = { city: c.id, at: ms, ...a })); });
    }
    const r = mine();
    if (r && ms - r.at < FRESH) { this.source = 'read'; return r.sky; }
    const next = r?.ahead ? SKIES[Number(r.ahead[Math.floor((ms - r.from) / HOUR)] ?? NaN)] : undefined;
    this.source = next ? 'ahead' : 'usual';
    return next ?? usual(c, ms);
  }
}
