import { mid, Px, type Color, type Ramp } from './px';
import { bricks, leaves, rim, soften, wood } from './texture';

/** Os móveis de dentro da casinha. A luz, o fogo e os ponteiros são da cena; aqui fica o que não se mexe. */
const WOOD: Ramp = ['plum', 'red', 'orange'];
/** Uma tábua com a luz em cima e a sombra embaixo. */
const board = (p: Px, x: number, y: number, w: number, h: number): Px => p.rect(x, y, w, h, 'red').rect(x, y, w, 1, 'orange').rect(x, y + h - 1, w, 1, 'plum');

function raw(id: string): Px {
  switch (id) {
    case 'hearth': {
      const p = new Px(38, 44);
      // A chaminé sobe, a cornija avança, e a boca fica escura para o fogo se destacar.
      p.rect(9, 0, 20, 14, 'slate').rect(2, 14, 34, 4, 'red').rect(2, 14, 34, 1, 'orange').rect(2, 17, 34, 1, 'plum').rect(4, 18, 30, 25, 'slate').rect(1, 40, 36, 4, 'silver').rect(1, 43, 36, 1, 'slate');
      p.outline();
      p.blob(18.5, 28, 9.5, 8, ['ink', 'ink', 'ink'], true).rect(9, 28, 20, 12, 'ink').rect(8, 39, 22, 1, 'dusk');
      // Lenha cruzada.
      p.line(12, 38, 25, 36, 'red').line(12, 37, 25, 35, 'orange').line(12, 35, 25, 38, 'plum').line(12, 36, 25, 39, 'red');
      return p;
    }
    case 'shelf': {
      const p = new Px(34, 42).rect(1, 0, 32, 41, 'red').rect(1, 0, 2, 41, 'plum').rect(31, 0, 2, 41, 'orange').rect(1, 0, 32, 2, 'orange').rect(3, 41, 4, 1, 'plum').rect(27, 41, 4, 1, 'plum');
      p.outline();
      const spines: Color[] = ['blue', 'yellow', 'green', 'silver', 'sky', 'orange', 'teal', 'white', 'plum'];
      for (const [row, y] of [3, 15, 27].entries()) {
        p.rect(3, y, 28, 11, mid('ink', 'plum')).rect(3, y + 10, 28, 1, 'orange');
        for (let x = 4, i = row * 4; x < 29; i++) {
          const w = 2 + ((i * 5 + row) % 3 === 0 ? 1 : 0), h = 6 + ((i * 7 + row * 3) % 4);
          // Um livro caído e um vasinho quebram a fila.
          if (row === 1 && i === 8) { p.rect(x, y + 8, 7, 2, 'red').rect(x, y + 8, 7, 1, 'orange'); x += 8; continue; }
          if (row === 2 && i === 11) { p.rect(x + 1, y + 6, 4, 4, 'orange').blob(x + 2.5, y + 4, 2.6, 2.4, ['teal', 'green', 'lime']); x += 7; continue; }
          p.rect(x, y + 10 - h, w, h, spines[i % 9]).rect(x, y + 12 - h, w, 1, 'yellow');
          x += w + ((i + row) % 4 === 0 ? 1 : 0);
        }
      }
      return p;
    }
    case 'pouf': {
      const p = new Px(30, 17).blob(14.5, 10, 14, 7, ['navy', 'blue', 'sky']).blob(14.5, 6, 9, 4, ['blue', 'sky', 'cyan']).outline();
      for (const x of [5, 10, 19, 24]) p.line(14, 4, x, 15, mid('blue', 'navy'));
      return p.rect(13, 3, 3, 2, 'yellow');
    }
    case 'table': {
      const p = new Px(32, 22);
      board(p, 1, 8, 30, 3).rect(4, 11, 3, 10, 'plum').rect(25, 11, 3, 10, 'red').rect(7, 15, 18, 1, 'plum').outline();
      // Caneca com vapor parado e um prato de biscoitos.
      p.rect(6, 3, 5, 5, 'white').rect(6, 7, 5, 1, 'silver').rect(11, 4, 2, 1, 'white').rect(12, 5, 1, 1, 'white').rect(11, 6, 2, 1, 'white').rect(7, 3, 3, 1, 'red');
      return p.rect(17, 7, 10, 1, 'silver').blob(20, 6, 2.4, 1.6, WOOD).blob(24, 6, 2.4, 1.6, ['red', 'orange', 'yellow']).set(20, 5, 'plum').set(24, 5, 'plum');
    }
    case 'lamp': return new Px(18, 42).rect(8, 14, 2, 26, 'slate').rect(9, 14, 1, 26, 'silver').rect(4, 39, 10, 2, 'slate').rect(4, 39, 10, 1, 'silver').poly([[5, 1], [13, 1], [17, 14], [1, 14]], 'yellow').poly([[9, 1], [13, 1], [17, 14], [9, 14]], 'orange').rect(1, 13, 16, 1, 'red').outline();
    case 'vase': {
      const p = new Px(22, 32);
      for (const [x, y, r] of [[6, 10, 5], [15, 9, 5.5], [10.5, 5, 5], [10.5, 13, 6]]) p.blob(x, y, r, r * 0.8, ['teal', 'green', 'lime']);
      return p.line(11, 14, 11, 20, 'teal').poly([[4, 19], [17, 19], [15, 31], [6, 31]], 'orange').poly([[4, 19], [8, 19], [8, 31], [6, 31]], 'red').rect(3, 18, 16, 3, 'orange').rect(3, 18, 16, 1, 'yellow').outline();
    }
    case 'basket': {
      const p = new Px(26, 20);
      // Os brinquedos espiam por cima da beirada.
      p.blob(7, 6, 4, 4, ['plum', 'red', 'orange']).blob(18, 7, 3.6, 3.6, ['navy', 'blue', 'sky']).rect(11, 2, 4, 8, 'yellow').rect(12, 1, 2, 2, 'white');
      p.rect(2, 9, 22, 10, 'orange');
      p.outline();
      for (let y = 10; y < 19; y++) for (let x = 2; x < 24; x++) if ((Math.floor(x / 3) + Math.floor((y - 10) / 2)) % 2) p.set(x, y, y % 2 ? 'red' : mid('orange', 'red'));
      return p.rect(1, 8, 24, 2, 'yellow').rect(1, 10, 24, 1, 'red');
    }
    case 'cushions': {
      const p = new Px(44, 12);
      p.blob(9, 7, 8.6, 4.4, ['plum', 'red', 'orange']).blob(34, 7, 8.6, 4.4, ['teal', 'green', 'lime']).blob(21.5, 6, 9.4, 5, ['orange', 'yellow', 'white']).outline();
      return p.rect(20, 5, 3, 2, 'red').rect(7, 6, 2, 1, 'yellow').rect(34, 6, 2, 1, 'white');
    }
    case 'painting': {
      const p = new Px(26, 20).rect(0, 0, 26, 20, 'orange').rect(0, 0, 26, 1, 'yellow').rect(0, 0, 1, 20, 'yellow').rect(0, 19, 26, 1, 'red').rect(25, 0, 1, 20, 'red');
      // Um pôr do sol no quintal.
      p.rect(3, 3, 20, 14, 'orange').rect(3, 3, 20, 4, mid('orange', 'red')).blob(15, 9, 3.4, 3.4, ['yellow', 'yellow', 'white']).poly([[3, 13], [9, 7], [15, 13]], 'plum').poly([[11, 13], [18, 9], [23, 13]], mid('plum', 'red')).rect(3, 12, 20, 5, 'teal').rect(3, 12, 20, 1, 'green');
      for (let x = 13; x < 18; x++) p.set(x, 14, 'yellow');
      return p.outline();
    }
    case 'clock': {
      const p = new Px(18, 26);
      p.poly([[1, 8], [9, 0], [17, 8]], 'red').rect(3, 8, 12, 12, 'red').rect(3, 8, 1, 12, 'plum').rect(14, 8, 1, 12, 'orange').rect(8, 20, 2, 4, 'yellow').blob(8.5, 23.5, 2, 2, ['orange', 'yellow', 'white']).outline();
      return p.blob(8.5, 13, 4.6, 4.6, ['white', 'white', 'white']).set(8, 9, 'slate').set(9, 9, 'slate').set(8, 17, 'slate').set(9, 17, 'slate').set(4, 13, 'slate').set(13, 13, 'slate');
    }
    default: throw new Error(`Móvel desconhecido: ${id}`);
  }
}
const MATTER: Record<string, (p: Px) => Px> = {
  hearth: (p) => bricks(p, ['slate']), shelf: (p) => wood(p, ['red', 'orange'], true), table: (p) => wood(p, ['red']), vase: (p) => leaves(p), clock: (p) => wood(p, ['red'], true),
};
export const FURNITURE = ['hearth', 'shelf', 'pouf', 'table', 'lamp', 'vase', 'basket', 'cushions', 'painting', 'clock'];
export const furniture = (id: string): Px => { const p = raw(id); return rim(soften(MATTER[id] ? MATTER[id](p) : p)); };
