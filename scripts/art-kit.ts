/** Gera art-kit/prompts.json, prompts.md e os contornos e máscaras de base/, a partir do manifesto e dos desenhos do jogo. */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { draw } from '../src/art/draw';
import { ART, type ArtDef } from '../src/art/manifest';
import { PAL, type Px } from '../src/art/px';
import { png } from './png';

const KIT = 'art-kit';
const STYLE = '16-bit pixel art game sprite, SNES era, crisp large pixels, thick dark outline, two tone cel shading, saturated colors, light from the top right, side view facing right';
const ALONE = 'single isolated object, centered, plain flat magenta background';
const SCENE = '16-bit pixel art game background, SNES era, crisp large pixels, limited palette, side scrolling game';
const NEGATIVE = 'text, letters, watermark, logo, signature, frame, border, multiple objects, sprite sheet, blurry, photo, 3d render, gradient background, shadow on background, realistic';

/** Tamanho de geração: perto de 1 megapixel (o ideal do SDXL), múltiplo de 64 e com folga em volta do desenho. */
function canvas(a: ArtDef): { W: number; H: number; zoom: number; x: number; y: number } {
  const room = a.id.startsWith('bg/') ? 1 : 1.3;
  const ratio = Math.min(2.4, Math.max(1 / 2.4, a.w / a.h));
  const H = Math.round(Math.sqrt(1048576 / ratio) / 64) * 64, W = Math.round((H * ratio) / 64) * 64;
  const zoom = Math.min(W / (a.w * room), H / (a.h * room));
  return { W, H, zoom, x: (W - a.w * zoom) / 2, y: (H - a.h * zoom) / 2 };
}
/** Linhas brancas no preto, onde uma cor encontra outra. */
function lines(p: Px, c: ReturnType<typeof canvas>): Buffer {
  const out = new Uint8Array(c.W * c.H * 4), R = 3;
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  const at = (X: number, Y: number) => p.get(Math.floor((X - c.x) / c.zoom), Math.floor((Y - c.y) / c.zoom)) ?? 'none';
  for (let y = R; y < c.H - R; y++) for (let x = R; x < c.W - R; x++) {
    const k = at(x, y);
    if (k !== at(x + 1, y) || k !== at(x, y + 1)) for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) out.fill(255, ((y + j) * c.W + x + i) * 4, ((y + j) * c.W + x + i) * 4 + 3);
  }
  return png(c.W, c.H, out);
}
/** Branco onde a IA pode redesenhar. */
function mask(a: ArtDef, c: ReturnType<typeof canvas>): Buffer {
  const [x, y, w, h] = a.from!.area, out = new Uint8Array(c.W * c.H * 4);
  for (let j = 0; j < c.H; j++) for (let i = 0; i < c.W; i++) {
    const px = (i - c.x) / c.zoom, py = (j - c.y) / c.zoom, v = px >= x && px < x + w && py >= y && py < y + h ? 255 : 0;
    out.set([v, v, v, 255], (j * c.W + i) * 4);
  }
  return png(c.W, c.H, out);
}
const save = (f: string, b: Buffer | string) => { mkdirSync(dirname(join(KIT, f)), { recursive: true }); writeFileSync(join(KIT, f), b); };

rmSync(join(KIT, 'base'), { recursive: true, force: true });
const entries = ART.filter((a) => !a.code).map((a, i) => {
  const p = draw(a.id), c = canvas(a), [kind] = a.id.split('/');
  if (p.w !== a.w || p.h !== a.h) throw new Error(`${a.id}: desenho ${p.w}x${p.h}, manifesto ${a.w}x${a.h}`);
  let x0 = a.w, y0 = a.h, x1 = 0, y1 = 0;
  p.d.forEach((v, k) => { if (v) { const x = k % a.w, y = Math.floor(k / a.w); x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } });
  // O céu não segue contorno: só o pontilhado do desenho viraria linha.
  const control = !a.id.startsWith('bg/sky');
  if (control) save(`base/${a.id}.png`, lines(p, c));
  if (a.from) save(`base/${a.id}.mask.png`, mask(a, c));
  return {
    name: a.id, kind, note: a.note, width: a.w, height: a.h, render: [c.W, c.H], anchor: [a.ox, a.oy],
    /** Onde o desenho fica dentro do tamanho final (x, y, largura, altura). */
    box: [x0, y0, x1 - x0, y1 - y0],
    background: a.opaque ? 'opaque' : kind === 'bg' ? 'transparent-top' : 'transparent',
    outline: !['bg', 'fx'].includes(kind),
    seed: 5000 + i * 100,
    prompt: `${kind === 'bg' ? SCENE : STYLE}, ${a.prompt}${kind === 'bg' ? '' : `, ${ALONE}`}`,
    negative: NEGATIVE,
    ...(control ? { control: { image: `base/${a.id}.png`, strength: kind === 'bg' ? 0.5 : 0.7, until: 0.7 } } : {}),
    ...(a.from ? { from: { name: a.from.id, mask: `base/${a.id}.mask.png`, strength: 0.85 } } : {}),
  };
});
save('prompts.json', JSON.stringify(entries, null, 1) + '\n');
save('palette.json', JSON.stringify(Object.values(PAL).map((v) => '#' + v.toString(16).padStart(6, '0'))) + '\n');

const groups: Record<string, string> = { 'dragon/baby': 'Dragão filhote (em peças)', 'dragon/teen': 'Dragão jovem (em peças)', 'dragon/adult': 'Dragão adulto (em peças)', item: 'Enfeites', home: 'Casa', treat: 'Petiscos', thing: 'Objetos e ratinho', fx: 'Efeitos', icon: 'Ícones da barra', bg: 'Cenário' };
save('prompts.md', `# Prompts de arte

> Gerado por \`npm run art:kit\`. Não edite à mão: altere \`src/art/manifest.ts\`.

Leia antes o [STYLE.md](STYLE.md). Para usar outra IA, copie o prompt, salve a imagem com o nome da coluna "Arquivo" e rode \`python generate.py --finish pasta\` (veja o [README](README.md)).

- **Estilo** (no começo de cada prompt): ${STYLE}
- **Estilo do cenário:** ${SCENE}
- **Fundo** (no fim de cada prompt, menos no cenário): ${ALONE}
- **Negativo:** ${NEGATIVE}

"Apoio" é o ponto que o jogo usa para posicionar e girar (0,0 = alto à esquerda; 1,1 = baixo à direita).
${Object.entries(groups).map(([k, title]) => `
## ${title}

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
${ART.filter((a) => !a.code && a.id.startsWith(k + '/')).map((a) => `| \`assets/${a.id}.png\` | ${a.note} | ${a.w}x${a.h} | ${a.ox}, ${a.oy} | ${a.opaque ? 'opaco' : 'transparente'} | ${a.from ? `(a partir de \`${a.from.id}\`) ` : ''}${a.prompt} |`).join('\n')}
`).join('')}`);
console.log(`${entries.length} artes em ${KIT}/prompts.json`);
