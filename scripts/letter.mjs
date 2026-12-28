// A letra pixelada dos títulos e botões, desenhada aqui, ponto a ponto. Rode `node scripts/letter.mjs` para gerar src/ui/letter.css.
// Cada desenho tem 7 linhas da altura das maiúsculas; as que descem (g, j, p, q, y, ç) têm mais.
import opentype from 'opentype.js';
import { writeFileSync } from 'node:fs';

const G = {
  A: '.###. #...# #...# ##### #...# #...# #...#', B: '####. #...# #...# ####. #...# #...# ####.', C: '.###. #...# #.... #.... #.... #...# .###.',
  D: '####. #...# #...# #...# #...# #...# ####.', E: '##### #.... #.... ####. #.... #.... #####', F: '##### #.... #.... ####. #.... #.... #....',
  G: '.###. #...# #.... #.### #...# #...# .####', H: '#...# #...# #...# ##### #...# #...# #...#', I: '### .#. .#. .#. .#. .#. ###',
  J: '..### ...#. ...#. ...#. ...#. #..#. .##..', K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#', L: '#.... #.... #.... #.... #.... #.... #####',
  M: '#...# ##.## #.#.# #.#.# #...# #...# #...#', N: '#...# ##..# #.#.# #..## #...# #...# #...#', O: '.###. #...# #...# #...# #...# #...# .###.',
  P: '####. #...# #...# ####. #.... #.... #....', Q: '.###. #...# #...# #...# #.#.# #..#. .##.#', R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.#### #.... #.... .###. ....# ....# ####.', T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..', U: '#...# #...# #...# #...# #...# #...# .###.',
  V: '#...# #...# #...# #...# #...# .#.#. ..#..', W: '#...# #...# #...# #.#.# #.#.# ##.## #...#', X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', Z: '##### ....# ...#. ..#.. .#... #.... #####',
  a: '.... .... .### ...# .### #..# .###', b: '#... #... ###. #..# #..# #..# ###.', c: '.... .... .### #... #... #... .###', d: '...# ...# .### #..# #..# #..# .###',
  e: '.... .... .##. #..# #### #... .###', f: '.## #.. ### #.. #.. #.. #..', g: '.... .... .### #..# #..# #..# .### ...# .##.', h: '#... #... ###. #..# #..# #..# #..#',
  i: '# . # # # # #', j: '.# .. .# .# .# .# .# .# #.', k: '#... #... #..# #.#. ##.. #.#. #..#', l: '#. #. #. #. #. #. .#', m: '..... ..... ####. #.#.# #.#.# #.#.# #.#.#',
  n: '.... .... ###. #..# #..# #..# #..#', o: '.... .... .##. #..# #..# #..# .##.', p: '.... .... ###. #..# #..# #..# ###. #... #...', q: '.... .... .### #..# #..# #..# .### ...# ...#',
  r: '... ... #.# ##. #.. #.. #..', s: '.... .... .### #... .##. ...# ###.', t: '.#. .#. ### .#. .#. .#. .##', u: '.... .... #..# #..# #..# #..# .###', v: '..... ..... #...# #...# #...# .#.#. ..#..',
  w: '..... ..... #.#.# #.#.# #.#.# #.#.# .#.#.', x: '..... ..... #...# .#.#. ..#.. .#.#. #...#', y: '.... .... #..# #..# #..# #..# .### ...# .##.', z: '.... .... #### ...# .##. #... ####',
  0: '.###. #...# #..## #.#.# ##..# #...# .###.', 1: '.#. ##. .#. .#. .#. .#. ###', 2: '.###. #...# ....# ...#. ..#.. .#... #####', 3: '.###. #...# ....# ..##. ....# #...# .###.',
  4: '...#. ..##. .#.#. #..#. ##### ...#. ...#.', 5: '##### #.... ####. ....# ....# #...# .###.', 6: '.###. #.... #.... ####. #...# #...# .###.', 7: '##### ....# ...#. ..#.. ..#.. ..#.. ..#..',
  8: '.###. #...# #...# .###. #...# #...# .###.', 9: '.###. #...# #...# .#### ....# ....# .###.',
  '.': '. . . . . . #', ',': '.. .. .. .. .. .# .# #.', ':': '. . # . . . #', ';': '.. .. .# .. .. .# .# #.', '!': '# # # # # . #', '?': '.###. #...# ....# ..##. ..#.. ..... ..#..',
  '(': '.# #. #. #. #. #. .#', ')': '#. .# .# .# .# .# #.', '+': '..... ..... ..#.. ..#.. ##### ..#.. ..#..', '-': '... ... ... ... ### ... ...', '/': '...# ...# ..#. ..#. .#.. .#.. #...',
  '%': '#...# #..#. ...#. ..#.. .#... .#..# #...#', "'": '# # . . . . .', '"': '#.# #.# ... ... ... ... ...', '×': '..... ..... #...# .#.#. ..#.. .#.#. #...#', 'ª': '.## #.# .## ... ### ... ...', 'º': '### #.# ### ... ### ... ...',
};
// Os acentos ficam dois pontos acima da letra, com uma linha de folga.
const MARK = { '´': '..# .#.', '`': '#.. .#.', '^': '.#. #.#', '~': '.#.# #.#.' };
const WITH = { á: 'a´', à: 'a`', â: 'a^', ã: 'a~', é: 'e´', ê: 'e^', í: 'i´', ó: 'o´', ô: 'o^', õ: 'o~', ú: 'u´' };

/** Pontos acesos: x para a direita, y para cima, com zero na linha de base. */
const dots = (s) => s.split(' ').flatMap((row, j) => [...row].flatMap((c, i) => (c === '#' ? [[i, 6 - j]] : [])));
const wide = (s) => s.split(' ')[0].length;
const all = Object.fromEntries(Object.entries(G).map(([ch, s]) => [ch, { w: wide(s), d: dots(s) }]));
for (const [ch, [base, m]] of Object.entries(WITH)) for (const up of [false, true]) {
  const b = all[up ? base.toUpperCase() : base], d = dots(MARK[m]), w = Math.max(b.w, wide(MARK[m])), pad = Math.floor((w - b.w) / 2), at = Math.floor((w - wide(MARK[m]) + 1) / 2);
  // O pingo do i dá lugar ao acento.
  const body = base === 'i' && !up ? b.d.filter(([, y]) => y < 5) : b.d, top = up ? 3 : base === 'i' ? 0 : 1;
  all[up ? ch.toUpperCase() : ch] = { w, d: [...body.map(([x, y]) => [x + pad, y]), ...d.map(([x, y]) => [x + at, y + top])] };
}
all['ç'] = { w: 4, d: [...all.c.d, [2, -1], [1, -2]] };
all['Ç'] = { w: 5, d: [...all.C.d, [2, -1], [1, -2]] };

const U = 125;
/** Contorno dos pontos acesos, sem emendas entre vizinhos. */
function path(d) {
  const on = new Set(d.map(String)), next = new Map(), p = new opentype.Path();
  const edge = (a, b) => next.set(String(a), [...(next.get(String(a)) ?? []), b]);
  for (const [x, y] of d) {
    if (!on.has(`${x},${y - 1}`)) edge([x + 1, y], [x, y]);
    if (!on.has(`${x - 1},${y}`)) edge([x, y], [x, y + 1]);
    if (!on.has(`${x},${y + 1}`)) edge([x, y + 1], [x + 1, y + 1]);
    if (!on.has(`${x + 1},${y}`)) edge([x + 1, y + 1], [x + 1, y]);
  }
  while (next.size) {
    const first = next.keys().next().value;
    let at = first, dir = null, begun = false;
    do {
      const [ax, ay] = at.split(',').map(Number), outs = next.get(at);
      // Num canto em que dois pontos se tocam só na quina, vira para a direita: cada ponto fecha o seu contorno.
      let i = 0;
      if (outs.length > 1 && dir) i = Math.max(0, outs.findIndex(([x, y]) => x - ax === dir[1] && y - ay === -dir[0]));
      const [to] = outs.splice(i, 1);
      if (!outs.length) next.delete(at);
      if (!begun) { p.moveTo(ax * U, ay * U); begun = true; }
      p.lineTo(to[0] * U, to[1] * U);
      dir = [to[0] - ax, to[1] - ay];
      at = String(to);
    } while (at !== first);
    p.close();
  }
  return p;
}

const glyph = (name, unicode, w, d) => new opentype.Glyph({ name, unicode, advanceWidth: (w + 1) * U, path: path(d) });
const font = new opentype.Font({
  familyName: 'Cornerling', styleName: 'Regular', unitsPerEm: 8 * U, ascender: 10 * U, descender: -2 * U,
  glyphs: [glyph('.notdef', 0, 4, []), glyph('space', 32, 2, []), ...Object.entries(all).map(([ch, g]) => glyph(`u${ch.codePointAt(0).toString(16).padStart(4, '0')}`, ch.codePointAt(0), g.w, g.d))],
});
const data = Buffer.from(font.toArrayBuffer()).toString('base64');
writeFileSync('src/ui/letter.css', `/* Gerado por scripts/letter.mjs. Nítida em múltiplos de 8 px. */\n@font-face { font-family: Cornerling; font-display: block; src: url(data:font/otf;base64,${data}) format('opentype'); }\n`);
console.log(`src/ui/letter.css: ${Object.keys(all).length} letras, ${Math.round(data.length / 1024)} kB`);
