import type { Sky } from '../core/sky';
import type { City } from '../data/cities';

/**
 * O único arquivo que acessa a rede, e só quando a pessoa liga o tempo da cidade em Ajustes.
 * Envia a coordenada aproximada da cidade escolhida ao Open-Meteo, e mais nada.
 */
export const HOUR = 3_600_000;

/** Códigos de tempo da OMM, como o Open-Meteo devolve. */
export function fromCode(code: number, wind: number, temp = 22): Sky {
  if (code >= 95) return 'storm';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (wind >= 30) return 'wind';
  if (temp >= 31) return 'hot';
  if (temp <= 13) return 'cold';
  return code === 3 ? 'cloudy' : 'clear';
}
/** O tempo na cidade agora, ou nulo se não der para saber. Nunca insiste: quem chama tenta de novo na próxima hora. */
export async function fetchSky(c: City): Promise<Sky | null> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=weather_code,wind_speed_10m,temperature_2m`, { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) return null;
    const now = (await r.json())?.current;
    return Number.isFinite(now?.weather_code) ? fromCode(now.weather_code, Number(now.wind_speed_10m) || 0, Number.isFinite(now.temperature_2m) ? now.temperature_2m : undefined) : null;
  } catch { return null; } finally { clearTimeout(timer); }
}

/** Guarda a última resposta e decide quando perguntar de novo. */
export class CityWeather {
  private asked = -Infinity;
  private city = '';
  private sky: Sky | null = null;
  constructor(private get: (c: City) => Promise<Sky | null> = fetchSky) {}
  /** O tempo na cidade, ou nulo para usar o imaginário. */
  now(c: City | undefined, ms: number): Sky | null {
    if (!c) { this.city = ''; this.sky = null; this.asked = -Infinity; return null; }
    if (c.id !== this.city) { this.city = c.id; this.sky = null; this.asked = -Infinity; }
    if (Math.abs(ms - this.asked) >= HOUR) {
      this.asked = ms;
      void this.get(c).then((s) => { if (this.city === c.id) this.sky = s; });
    }
    return this.sky;
  }
}
