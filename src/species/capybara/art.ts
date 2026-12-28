import type { ArtDef } from '../../art/manifest';
import type { Px } from '../../art/px';
import type { Stage } from '../species';
import { den, DEN_ART } from './den';
import { body, FACES, GROW, HEAD, head, headBox, leg, nest, type Face } from './parts';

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
    { id: `${f}/body`, w: Math.round(30 * k), h: Math.round(17 * k), ox: 0.5, oy: 1, prompt: `only the barrel shaped body of a ${look}, side view, rump at the left slightly higher, no head, no legs`, note: `corpo (${who})` },
    { id: `${f}/leg`, w: Math.round(6 * k), h: Math.round(9 * k), ox: 0.5, oy: 0.15, prompt: `only one short thick leg of a ${look}, dark foot at the bottom`, note: `perna; usada quatro vezes (${who})` },
  ];
}
export const ART: ArtDef[] = [
  ...(['baby', 'teen', 'adult'] as const).flatMap(pieces),
  ...DEN_ART,
  { id: 'capybara/egg', w: 30, h: 11, ox: 0.5, oy: 1, prompt: 'a low round nest of soft green grass, side view, empty', note: 'ninho de capim, onde o filhote nasce' },
  { id: 'capybara/egg-cracked', w: 30, h: 11, ox: 0.5, oy: 1, from: { id: 'capybara/egg', area: [0, 0, 30, 6] }, prompt: 'a low round nest of soft green grass with three tiny yellow flowers, side view', note: 'ninho pronto: o filhote vai nascer' },
];

/** `path`: idade e peça, como `baby/head-happy`, ou o ninho. */
export function draw(path: string): Px {
  if (path.startsWith('den-')) return den(path);
  if (path === 'egg' || path === 'egg-cracked') return nest(path === 'egg-cracked');
  const [stage, name] = path.split('/') as [Stage, string];
  if (name === 'body') return body(stage);
  if (name === 'leg') return leg(stage);
  return head(stage, (name === 'head' ? '' : name.slice(5)) as Face);
}
