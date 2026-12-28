/** Do colarinho até a barra da capa, em pixels do desenho, e o ângulo em que ela já nasce inclinada. */
const LONG = 21.6, LEAN = 0.234;
/** Quanto a capa se deita para trás para não entrar no chão, com o pescoço a `high` pixels dele. */
export const drape = (high: number, k: number): number => Math.max(0, Math.acos(Math.max(0, Math.min(1, high / (LONG * k)))) - LEAN);
