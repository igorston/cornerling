import type { ArtDef } from '../../art/manifest';
import type { Px } from '../../art/px';
import type { Stage } from '../species';
import { den, DEN_ART } from './den';
import { room, ROOM_ART } from './room';
import { finish } from './fur';
import { body, bodyTurned, FACES, FRONTS, GROW, HEAD, head, headBox, headTurned, leg, nest, type Face, type Front } from './parts';

/** Lista e desenho das peças da capivara. Não importa Pixi. */
const LOOK: Record<Stage, [prompt: string, note: string]> = {
  baby: ['cute chubby baby capybara, reddish brown fur, darker snout, tiny round ear', 'filhote'],
  teen: ['cute young capybara, reddish brown fur, darker snout, small round ear', 'jovem'],
  adult: ['calm friendly adult capybara, reddish brown fur, big square snout, small round ear', 'adulta'],
};
const EXPRESSIONS: Record<Exclude<Face, ''>, [prompt: string, note: string]> = {
  happy: ['happy closed eye, small smile', 'feliz'],
  sad: ['sad teary eye, drooping eyebrow', 'carente'],
  closed: ['sleeping, closed eye, peaceful', 'olhos fechados: dormir e piscar'],
  open: ['open eye, mouth open chewing', 'boca aberta: comer e bocejar'],
  angry: ['angry eye, slanted eyebrow', 'brava'],
  sleepy: ['half closed sleepy eye', 'sonolenta'],
};
function pieces(stage: Stage): ArtDef[] {
  const f = `capybara/${stage}`, [look, who] = LOOK[stage], { w, h } = headBox(stage), k = GROW[stage];
  const headOf = `only the head of a ${look}, side view facing right, blunt rectangular snout, one small eye high on the head`;
  const area = [Math.round(6 * k), Math.round(2 * k), w - Math.round(6 * k), h - Math.round(2 * k)] as const;
  return [
    { id: `${f}/head`, w, h, ox: HEAD.ox, oy: HEAD.oy, prompt: `${headOf}, calm closed mouth`, note: `cabeça normal; as outras saem dela (${who})` },
    ...FACES.filter((x): x is Exclude<Face, ''> => !!x).map((x): ArtDef => ({ id: `${f}/head-${x}`, w, h, ox: HEAD.ox, oy: HEAD.oy, from: { id: `${f}/head`, area }, prompt: `${headOf}, ${EXPRESSIONS[x][0]}`, note: `cabeça: ${EXPRESSIONS[x][1]} (${who})` })),
    ...FRONTS.map((x): ArtDef => ({ id: `${f}/head-front${x && `-${x}`}`, w: Math.round(16 * k), h: Math.round(15 * k), ox: 0.5, oy: 0.9, prompt: `only the head of a ${look}, front view facing the viewer, symmetrical, ${{ '': 'open eyes', closed: 'closed eyes', sad: 'sad eyes' }[x]}`, note: `cabeça de frente${x && `, ${{ closed: 'olhos fechados', sad: 'triste' }[x]}`} (${who})` })),
    { id: `${f}/head-back`, w: Math.round(16 * k), h: Math.round(15 * k), ox: 0.5, oy: 0.9, prompt: `only the head of a ${look}, seen from behind, two small ears, no face`, note: `cabeça de costas (${who})` },
    ...(['back', 'front'] as const).map((x): ArtDef => ({ id: `${f}/body-${x}`, w: Math.round(19 * k), h: Math.round(17 * k), ox: 0.5, oy: 1, prompt: `only the round barrel body of a ${look}, ${x === 'back' ? 'seen from behind' : 'front view'}, no head, no legs`, note: `corpo de ${x === 'back' ? 'costas' : 'frente'} (${who})` })),
    { id: `${f}/body`, w: Math.round(30 * k), h: Math.round(17 * k), ox: 0.5, oy: 1, prompt: `only the barrel shaped body of a ${look}, side view, rump at the left slightly higher, no head, no legs`, note: `corpo (${who})` },
    { id: `${f}/leg`, w: Math.round(6 * k), h: Math.round(9 * k), ox: 0.5, oy: 0.15, prompt: `only one short thick leg of a ${look}, dark foot at the bottom`, note: `perna; usada quatro vezes (${who})` },
  ];
}
export const ART: ArtDef[] = [
  ...(['baby', 'teen', 'adult'] as const).flatMap(pieces),
  ...DEN_ART,
  ...ROOM_ART,
  { id: 'capybara/egg', w: 30, h: 11, ox: 0.5, oy: 1, prompt: 'a low round nest of soft green grass, side view, empty', note: 'ninho de capim, onde o filhote nasce' },
  { id: 'capybara/egg-cracked', w: 30, h: 11, ox: 0.5, oy: 1, from: { id: 'capybara/egg', area: [0, 0, 30, 6] }, prompt: 'a low round nest of soft green grass with three tiny yellow flowers, side view', note: 'ninho pronto: o filhote vai nascer' },
];

/** `path`: idade e peça, como `baby/head-happy`, ou o ninho. */
export function draw(path: string): Px {
  if (path.startsWith('den-')) return den(path);
  if (path.startsWith('room-')) return room(path);
  if (path === 'egg' || path === 'egg-cracked') return nest(path === 'egg-cracked');
  const [stage, name] = path.split('/') as [Stage, string];
  return finish(piece(stage, name), name);
}
/** A peça ainda lisa, sem o acabamento. */
export function piece(stage: Stage, name: string): Px {
  if (name === 'body') return body(stage);
  if (name === 'body-back' || name === 'body-front') return bodyTurned(stage);
  if (name === 'head-back') return headTurned(stage, null);
  if (name.startsWith('head-front')) return headTurned(stage, name.slice(11) as Front);
  if (name === 'leg') return leg(stage);
  return head(stage, (name === 'head' ? '' : name.slice(5)) as Face);
}
