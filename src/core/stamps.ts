import type { Species } from '../species/species';
import { isRoom, isYard, ITEMS } from './shop';
import { climateOf, SKIES } from './sky';

/**
 * As figurinhas do álbum: o que você já viu desta espécie. Sem prazo, sem repetidas e sem cobrança.
 * Cada uma é `página:nome`. As listas saem da própria espécie: ninguém tem uma figurinha impossível.
 */
export const PAGES = ['ways', 'sky', 'moments', 'places', 'toys', 'rooms'] as const;
export type Page = (typeof PAGES)[number];
export const MOMENTS = ['born', 'teen', 'adult', 'held', 'fly', 'bath', 'hunt', 'graze', 'bone', 'visit', 'play', 'nap', 'focus', 'light', 'ritual', 'treasure', 'den', 'egg', 'nest', 'goodbye'] as const;
export type Moment = (typeof MOMENTS)[number];

/** Dependem de outras gerações, ou de um elemento que talvez não seja o dele: quem escolheu "para sempre" não precisa delas para completar a página. */
const CYCLES = new Set(['moments:egg', 'moments:nest', 'moments:goodbye', 'sky:spring']);

const cache = new Map<Species, Record<Page, string[]>>();
function all(sp: Species): Record<Page, string[]> {
  const had = cache.get(sp);
  if (had) return had;
  const kinds = Object.values(sp.variants), elements = Object.keys(sp.variants);
  const skies = [...SKIES.map((s) => climateOf(s, undefined, false)), ...kinds.map((v) => (v.power ? climateOf('clear', v.power, false) : null))];
  const skip: Partial<Record<Moment, boolean>> = {
    fly: sp.moves !== 'fly', bath: !sp.swims, hunt: sp.diet !== 'hunt', graze: sp.diet !== 'graze', bone: sp.diet !== 'dig',
    light: !kinds.some((v) => v.night), ritual: !kinds.some((v) => v.power), egg: sp.family !== 'egg', nest: sp.family !== 'pair',
  };
  const pages: Record<Page, string[]> = {
    // Uma variação só não é coleção.
    ways: [...(elements.length > 1 ? elements.map((e) => `ways:element-${e}`) : []), ...Object.keys(sp.tempers).map((t) => `ways:temper-${t}`), 'ways:rare-albino', 'ways:rare-shiny'],
    sky: [...new Set(skies)].filter((c) => c !== null).map((c) => `sky:${c}`).concat('sky:rainbow', 'sky:summer', 'sky:autumn', 'sky:winter', 'sky:blossom'),
    moments: MOMENTS.filter((m) => !skip[m]).map((m) => `moments:${m}`),
    places: sp.places.map((_, i) => `places:${i}`),
    toys: ITEMS.filter(isYard).map((i) => `toys:${i.id}`),
    rooms: ITEMS.filter(isRoom).map((i) => `rooms:${i.id}`),
  };
  cache.set(sp, pages);
  return pages;
}
/** As figurinhas de uma página. Em "para sempre", ficam de fora as que dependem de outras gerações, a não ser que já as tenha. */
export function stampsOf(sp: Species, page: Page, forever: boolean, have: Record<string, number>): string[] {
  // Os raros só aparecem para quem já viu um: ninguém fica com uma página que talvez nunca complete.
  return all(sp)[page].filter((id) => !id.startsWith('ways:rare-') || id in have).filter((id) => !forever || id in have || !(page === 'places' || CYCLES.has(id)));
}
export const pagesOf = (sp: Species, forever: boolean, have: Record<string, number>): Page[] => PAGES.filter((p) => stampsOf(sp, p, forever, have).length);
export const isStamp = (sp: Species, id: string): boolean => all(sp)[id.slice(0, id.indexOf(':')) as Page]?.includes(id) ?? false;
