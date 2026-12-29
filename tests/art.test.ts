import { describe, expect, it } from 'vitest';
import { repaint } from '../src/art/coat';
import { draw } from '../src/art/draw';
import { RARES } from '../src/core/life';
import { ART } from '../src/art/manifest';
import { mid, PAL, rgbOf, type Color } from '../src/art/px';
import { piece as capybara } from '../src/species/capybara/art';
import { piece as dragon } from '../src/species/dragon/art';
import type { Stage } from '../src/species/species';
import { SPECIES } from '../src/species';

const names = Object.keys(PAL) as Color[], pairs = names.flatMap((a, i) => names.slice(i).map((b) => [a, b] as const));
describe('arte', () => {
  it('toda arte tem o tamanho que a lista diz', () => {
    for (const a of ART) { const p = draw(a.id); expect([a.id, p.w, p.h]).toEqual([a.id, a.w, a.h]); }
  });
  it('só usa a paleta e os meios-tons dela, e cada um é único: é o que faz a troca de cores funcionar', () => {
    const tones = new Map(pairs.map(([a, b]) => [rgbOf(mid(a, b)), mid(a, b)]));
    expect(tones.size).toBe(pairs.length);
    for (const a of ART) for (const c of new Set(draw(a.id).d)) if (c) expect(tones.get(rgbOf(c)), a.id).toBe(c);
    // Trocar as cores e misturar dá no mesmo que misturar e trocar, também quando a troca é um meio-tom.
    const half = (x: number, y: number) => (x === y ? x : [16, 8, 0].reduce((n, k) => n | ((((x >> k) & 255) + ((y >> k) & 255)) >> 1) << k, 0));
    for (const sp of SPECIES) for (const v of Object.values(sp.variants)) for (const swap of [v.swap, v.rares.albino, v.rares.shiny]) for (const [a, b] of pairs) expect(rgbOf(mid(a, b), swap)).toBe(half(rgbOf(a, swap), rgbOf(b, swap)));
  });
  it('o acabamento nunca muda o contorno: poses, enfeites e boca continuam no lugar', () => {
    for (const a of ART) {
      const [kind, stage, name] = a.id.split('/'), raw = { dragon, capybara }[kind];
      if (!raw || !name) continue;
      expect(draw(a.id).d.map((c) => !!c), a.id).toEqual(raw(stage as Stage, name).d.map((c) => !!c));
    }
  });
  it('cada pelagem, marca e raro só troca cores: o contorno fica, e ninguém é igual a ninguém', () => {
    for (const sp of SPECIES) {
      const looks = new Map<string, string>(), of = (v: string, r: string | null) => `${sp.id}:${v}${r ? `:${r}` : ''}`;
      for (const a of ART.filter((x) => x.id.startsWith(`${sp.id}/`))) {
        const base = draw(a.id).rgba();
        for (const v of Object.keys(sp.variants)) for (const r of [null, ...RARES]) {
          const d = base.slice(), key = of(v, r);
          repaint(d, a.w, a.h, a.id, key);
          expect(d.every((n, i) => i % 4 < 3 || n === base[i]), `${a.id} em ${key}`).toBe(true);
          if (/adult\/(head|body|leg)$/.test(a.id)) looks.set(key, (looks.get(key) ?? '') + d.join());
        }
      }
      const vs = Object.keys(sp.variants);
      expect(new Set(vs.map((v) => looks.get(of(v, null)))).size).toBe(vs.length);
      for (const v of vs) expect(new Set([null, ...RARES].map((r) => looks.get(of(v, r)))).size, v).toBe(3);
    }
  });
  it('o albino tem os olhos rosados em toda idade, e só ele', () => {
    for (const sp of SPECIES) for (const stage of ['baby', 'teen', 'adult']) for (const v of Object.keys(sp.variants)) for (const r of [null, ...RARES]) {
      const p = draw(`${sp.id}/${stage}/head`), d = p.rgba(), pink = PAL.red;
      repaint(d, p.w, p.h, `${sp.id}/${stage}/head`, `${sp.id}:${v}${r ? `:${r}` : ''}`);
      let n = 0;
      // Só vale onde era escuro: a pupila.
      p.d.forEach((c, i) => { if (c === 'ink' && ((d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]) === pink) n++; });
      if (r === 'albino') expect(n, `${sp.id} ${stage} ${v}`).toBeGreaterThan(1); else expect(n, `${sp.id} ${stage} ${v} ${r}`).toBe(0);
    }
  });
});
