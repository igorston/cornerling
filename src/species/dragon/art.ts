import type { ArtDef } from '../../art/manifest';
import { Px } from '../../art/px';
import type { Stage } from '../species';
import { den, DEN_ART } from './den';
import { room, ROOM_ART } from './room';
import { finish } from './skin';
import { arm, body, bodyFront, FRONTS, GROW, head, headBack, headFront, leg, legBack, legFront, tail, tailBack, wing, WING_FORMS, wingBox, type Face, type Front, type WingForm } from './parts';

/** Lista e desenho das peças do dragão. Não importa Pixi. */
const LOOK: Record<Stage, [prompt: string, note: string]> = {
  baby: ['cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns', 'filhote'],
  teen: ['cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns', 'jovem'],
  adult: ['friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns', 'adulto'],
};
const HEADS: Record<Stage, { w: number; h: number; area: readonly [number, number, number, number] }> = {
  baby: { w: 32, h: 30, area: [10, 8, 20, 21] },
  teen: { w: 38, h: 35, area: [13, 12, 23, 22] },
  adult: { w: 46, h: 41, area: [17, 17, 28, 23] },
};
const EXPRESSIONS: [id: string, prompt: string, note: string][] = [
  ['happy', 'happy closed eye, big smile', 'feliz'],
  ['sad', 'sad teary eye, drooping eyebrow, frown', 'carente'],
  ['closed', 'sleeping, closed eye, peaceful', 'olhos fechados: dormir e piscar'],
  ['open', 'open eye, mouth wide open', 'boca aberta: comer e caçar'],
  ['blow', 'open eye, puckered lips blowing', 'soprando'],
  ['angry', 'angry eye, slanted eyebrow, gritted teeth', 'bravo'],
  ['sleepy', 'half closed sleepy eye, small mouth', 'sonolento'],
  ['yawn', 'closed eye, wide open yawning mouth', 'bocejando'],
  ['tongue', 'open eye, red tongue hanging out', 'língua de fora: sede e lamber'],
  ['side', 'eye glancing back over the shoulder', 'olhar de lado'],
  ['lap', 'closed eye, red tongue hanging down to drink', 'bebendo com a língua'],
];

const WING_TEXT: Record<WingForm, { prompt: string; note: string }> = {
  fold: { prompt: 'only one dragon wing neatly folded along the back, wrist joint pointing up, wing tips pointing back to the left, orange membrane with red shading, green bones, shoulder joint at the bottom right', note: 'asa em repouso, dobrada sobre as costas; a junta fica embaixo, à direita' },
  wrap: { prompt: 'only one dragon wing folded and closed, narrow, hanging down, orange membrane with red shading, green bones, shoulder joint at the top right', note: 'asa enrolada no corpo; a junta fica em cima, à direita' },
  half: { prompt: 'only one dragon wing half open, orange membrane with red shading, green bones, shoulder joint at the bottom right', note: 'asa meio aberta; a junta fica embaixo, à direita' },
  up: { prompt: 'only one dragon wing fully open and raised, tall, orange membrane with red shading, green bones, shoulder joint at the bottom right', note: 'asa aberta para cima; a junta fica embaixo, à direita' },
  down: { prompt: 'only one dragon wing fully open on the downstroke, wide, orange membrane with red shading, green bones, shoulder joint at the top right', note: 'asa aberta para baixo; a junta fica em cima, à direita' },
};
function pieces(stage: Stage): ArtDef[] {
  const f = `dragon/${stage}`, [look, who] = LOOK[stage], { w, h, area } = HEADS[stage], k = GROW[stage];
  const head = `only the head of a ${look}, round head, short snout, one big eye`;
  const part = (id: string, pw: number, ph: number, ox: number, oy: number, prompt: string, note: string, s = k): ArtDef =>
    ({ id: `${f}/${id}`, w: Math.round(pw * s), h: Math.round(ph * s), ox, oy, prompt, note: `${note} (${who})` });
  return [
    { id: `${f}/head`, w, h, ox: 0.4, oy: 0.85, prompt: `${head}, calm closed mouth`, note: `cabeça normal; as outras saem dela (${who})` },
    ...EXPRESSIONS.map(([id, prompt, note]): ArtDef => ({ id: `${f}/head-${id}`, w, h, ox: 0.4, oy: 0.85, from: { id: `${f}/head`, area }, prompt: `${head}, ${prompt}`, note: `cabeça: ${note} (${who})` })),
    { id: `${f}/head-back`, w, h, ox: 0.5, oy: 0.85, prompt: `only the head of a ${look}, seen from behind, no face visible, orange crest down the middle`, note: `cabeça de costas (${who})` },
    ...FRONTS.map((x): ArtDef => ({ id: `${f}/head-front${x && `-${x}`}`, w, h, ox: 0.5, oy: 0.85, prompt: `only the head of a ${look}, front view facing the viewer, symmetrical, ${{ '': 'open eyes', closed: 'closed eyes', happy: 'happy closed eyes, smile', sad: 'sad eyes, frown' }[x]}`, note: `cabeça de frente${x && `, ${{ closed: 'olhos fechados', happy: 'feliz', sad: 'triste' }[x]}`} (${who})` })),
    part('body-front', 26, 24, 0.5, 0.9, `only the torso of a ${look}, front view, big belly in the middle, no head, no arms, no legs, no wings`, 'tronco de frente'),
    part('leg-front', 13, 12, 0.45, 0.3, `only one short chubby leg of a ${look}, front view, foot with three small white claws pointing at the viewer`, 'perna de frente; usada duas vezes, uma espelhada'),
    part('body', 26, 24, 0.5, 0.9, `only the torso of a ${look}, pear shaped, small orange spikes on the back at the left, belly at the right, no head, no arms, no legs, no tail, no wings`, 'tronco'),
    part('body-back', 26, 24, 0.5, 0.9, `only the torso of a ${look}, seen from behind, orange spikes down the middle, no belly, no head, no arms, no legs, no wings`, 'tronco de costas'),
    part('tail', 26, 18, 0.8, 0.72, `only the tail of a ${look}, thick base at the right, thin at the left, orange leaf shaped tip`, 'cauda; a base fica à direita'),
    part('tail-back', 19, 14, 0.5, 0.15, `only the tail of a ${look}, seen from behind, starting at the top center, hanging down and curling to the right, orange leaf shaped tip`, 'cauda de costas; a base fica no alto, no meio'),
    ...WING_FORMS.map((form): ArtDef => ({ id: `${f}/wing-${form}`, ...wingBox(stage, form), ...WING_TEXT[form], note: `${WING_TEXT[form].note} (${who})` })),
    part('arm', 11, 11, 0.3, 0.3, `only one short arm of a ${look}, shoulder at the top left, small white claws at the bottom right`, 'braço; usado duas vezes'),
    part('leg', 15, 13, 0.4, 0.3, `only one short chubby leg of a ${look}, round thigh at the top, foot pointing right, small white claws`, 'perna; usada duas vezes'),
    part('leg-back', 13, 12, 0.45, 0.3, `only one short chubby leg of a ${look}, seen from behind, foot pointing slightly right, no claws`, 'perna de costas; usada duas vezes, uma espelhada'),
  ];
}
export const ART: ArtDef[] = [
  ...(['baby', 'teen', 'adult'] as const).flatMap(pieces),
  ...DEN_ART,
  ...ROOM_ART,
  { id: 'dragon/egg', w: 20, h: 24, ox: 0.5, oy: 1, prompt: 'one white dragon egg with green spots', note: 'ovo; as manchas verdes mudam de cor com o elemento' },
  { id: 'dragon/egg-cracked', w: 20, h: 24, ox: 0.5, oy: 1, from: { id: 'dragon/egg', area: [0, 9, 20, 8] }, prompt: 'one white dragon egg with green spots, cracked across the middle', note: 'ovo rachando' },
];

/** O ovo usa as cores de pele, para trocar junto com o elemento do filhote. */
function egg(cracked: boolean): Px {
  const p = new Px(20, 24);
  p.blob(9.5, 14, 8, 8.4, ['silver', 'white', 'white']).blob(9.5, 9, 6, 7.2, ['silver', 'white', 'white']);
  p.blob(5, 15, 2.2, 2.6, ['green', 'green', 'lime'], true).blob(13, 10, 2.4, 2.2, ['green', 'green', 'lime'], true).blob(12, 18.5, 2, 1.8, ['teal', 'green', 'green'], true).blob(8, 5, 1.6, 1.4, ['green', 'green', 'lime'], true);
  p.outline();
  if (cracked) for (const [x, y] of [[2, 12], [3, 11], [4, 12], [5, 13], [6, 12], [7, 11], [8, 12], [9, 13], [10, 12], [11, 11], [12, 12], [13, 13], [14, 12], [15, 11], [16, 12], [9, 14], [9, 15], [5, 10]]) p.set(x, y, 'ink');
  return p;
}
/** `path`: idade e peça, como `baby/head-happy`, ou o ovo. */
export function draw(path: string): Px {
  if (path.startsWith('den-')) return den(path);
  if (path.startsWith('room-')) return room(path);
  if (path === 'egg' || path === 'egg-cracked') return egg(path === 'egg-cracked');
  const [stage, name] = path.split('/') as [Stage, string];
  return finish(piece(stage, name), name, stage);
}
/** A peça ainda lisa, sem o acabamento. */
export function piece(stage: Stage, name: string): Px {
  switch (name) {
    case 'body': return body(stage);
    case 'body-back': return body(stage, true);
    case 'head-back': return headBack(stage);
    case 'body-front': return bodyFront(stage);
    case 'leg-front': return legFront(stage);
    case 'tail': return tail(stage);
    case 'tail-back': return tailBack(stage);
    case 'leg-back': return legBack(stage);
    case 'arm': return arm(stage);
    case 'leg': return leg(stage);
    default:
      if (name.startsWith('wing-')) return wing(stage, name.slice(5) as WingForm);
      if (name.startsWith('head-front')) return headFront(stage, name.slice(11) as Front);
      return head(stage, (name === 'head' ? '' : name.slice(5)) as Face);
  }
}
