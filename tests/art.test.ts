import { describe, expect, it } from 'vitest';
import { draw } from '../src/art/draw';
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
    // Trocar as cores e misturar dá no mesmo que misturar e trocar.
    for (const sp of SPECIES) for (const v of Object.values(sp.variants)) for (const [a, b] of pairs) expect(rgbOf(mid(a, b), v.swap)).toBe(rgbOf(mid(v.swap[a] ?? a, v.swap[b] ?? b)));
  });
  it('o acabamento nunca muda o contorno: poses, enfeites e boca continuam no lugar', () => {
    for (const a of ART) {
      const [kind, stage, name] = a.id.split('/'), raw = { dragon, capybara }[kind];
      if (!raw || !name) continue;
      expect(draw(a.id).d.map((c) => !!c), a.id).toEqual(raw(stage as Stage, name).d.map((c) => !!c));
    }
  });
});
