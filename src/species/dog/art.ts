import type { ArtDef } from '../../art/manifest';
import type { Px } from '../../art/px';
import type { Stage } from '../species';
import { den, DEN_ART } from './den';
import { room, ROOM_ART } from './room';
import { finish } from './fur';
import { bare, body, bodyTurned, DIMS, ear, EAR_BOX, FACES, FRONTS, GROW, head, HEAD, headBox, headTurned, hind, leg, neck, nest, tail, type Face, type Front } from './parts';

/** Lista e desenho das peças do cachorro. Não importa Pixi. */
const LOOK: Record<Stage, [prompt: string, note: string]> = {
  baby: ['cute chubby puppy, short caramel fur, big round head, short legs', 'filhote'],
  teen: ['cute young mixed breed dog, short caramel fur, long legs', 'jovem'],
  adult: ['friendly adult mixed breed dog, short caramel fur, deep chest', 'adulto'],
};
const EXPRESSIONS: Record<Exclude<Face, ''>, [prompt: string, note: string]> = {
  happy: ['happy closed eye, small smile', 'feliz'], sad: ['sad teary puppy eye, raised inner eyebrow', 'carente'], closed: ['sleeping, closed eye', 'olhos fechados: dormir e piscar'],
  open: ['open eye, mouth open', 'boca aberta: comer e bocejar'], angry: ['angry eye, slanted eyebrow', 'bravo'], sleepy: ['half closed sleepy eye', 'sonolento'], tongue: ['open eye, mouth open, tongue out, joyful', 'língua para fora'],
};
/** As cabeças completas, com as orelhas caídas (`head`) ou em pé (`perk`), e a de perfil sem elas (`bare`), que a montagem usa. */
const KINDS = { bare: ['without ears', 'sem as orelhas, que são peças à parte'], head: ['floppy ears', 'orelhas caídas'], perk: ['pointed ears standing up', 'orelhas em pé'] } as const;
function pieces(stage: Stage): ArtDef[] {
  const f = `dog/${stage}`, [look, who] = LOOK[stage], { w, h } = headBox(stage), D = DIMS[stage], k = GROW[stage], r = (v: number) => Math.round(v * k);
  const area = [r(8), r(9), w - r(8), h - r(9)] as const, turned = { w: r(21), h: r(21), ox: 0.5, oy: 0.88 };
  return [
    ...(Object.keys(KINDS) as (keyof typeof KINDS)[]).flatMap((id): ArtDef[] => {
      const of = `only the head of a ${look}, ${KINDS[id][0]}, side view facing right, short snout, dark nose`;
      return [
        { id: `${f}/${id}`, w, h, ox: HEAD.ox, oy: HEAD.oy, prompt: `${of}, calm closed mouth`, note: `cabeça normal, ${KINDS[id][1]}; as outras saem dela (${who})` },
        ...FACES.filter((x): x is Exclude<Face, ''> => !!x).map((x): ArtDef => ({ id: `${f}/${id}-${x}`, w, h, ox: HEAD.ox, oy: HEAD.oy, from: { id: `${f}/${id}`, area }, prompt: `${of}, ${EXPRESSIONS[x][0]}`, note: `cabeça: ${EXPRESSIONS[x][1]}, ${KINDS[id][1]} (${who})` })),
        ...(id === 'bare' ? [] : [
          ...FRONTS.map((x): ArtDef => ({ id: `${f}/${id}-front${x && `-${x}`}`, ...turned, prompt: `only the head of a ${look}, ${KINDS[id][0]}, front view facing the viewer, symmetrical, ${{ '': 'open eyes', closed: 'closed eyes', sad: 'sad eyes' }[x]}`, note: `cabeça de frente${x && `, ${{ closed: 'olhos fechados', sad: 'triste' }[x]}`}, ${KINDS[id][1]} (${who})` })),
          { id: `${f}/${id}-back`, ...turned, prompt: `only the head of a ${look}, ${KINDS[id][0]}, seen from behind, no face`, note: `cabeça de costas, ${KINDS[id][1]} (${who})` },
        ]),
      ];
    }),
    ...(['ear', 'ear-up'] as const).map((id): ArtDef => ({ id: `${f}/${id}`, w: r(EAR_BOX.w), h: r(EAR_BOX.h), ox: EAR_BOX.ox, oy: EAR_BOX.oy, prompt: `only one ear of a ${look}, ${id === 'ear' ? 'floppy, hanging down from the middle of the image' : 'pointed, standing up from the middle of the image'}`, note: `orelha ${id === 'ear' ? 'caída' : 'em pé'}, com a raiz no meio; usada duas vezes (${who})` })),
    { id: `${f}/body`, w: r(D.body[0]), h: r(D.body[1]), ox: 0.5, oy: 1, prompt: `only the body of a ${look}, side view, chest at the right, no head, no legs, no tail`, note: `corpo (${who})` },
    ...(['back', 'front'] as const).map((x): ArtDef => ({ id: `${f}/body-${x}`, w: r(15), h: r(D.body[1]), ox: 0.5, oy: 1, prompt: `only the round body of a ${look}, ${x === 'back' ? 'seen from behind' : 'front view'}, no head, no legs, no tail`, note: `corpo de ${x === 'back' ? 'costas' : 'frente'} (${who})` })),
    { id: `${f}/neck`, w: r(10), h: r(11), ox: 0.5, oy: 0.68, prompt: `only the short thick neck of a ${look}, vertical`, note: `pescoço (${who})` },
    { id: `${f}/leg`, w: r(7), h: r(D.leg), ox: 0.42, oy: 0.15, prompt: `only one front leg of a ${look}, straight, paw at the bottom pointing right`, note: `pata da frente; usada duas vezes (${who})` },
    { id: `${f}/hind`, w: r(9), h: r(D.leg + 1), ox: 0.46, oy: 0.22, prompt: `only one hind leg of a ${look}, round thigh, paw at the bottom pointing right`, note: `pata de trás; usada duas vezes (${who})` },
    { id: `${f}/tail`, w: r(12), h: r(12), ox: 0.84, oy: 0.82, prompt: `only the tail of a ${look}, curved up to the left, root at the bottom right`, note: `rabo (${who})` },
    { id: `${f}/tail-back`, w: r(6), h: r(9), ox: 0.5, oy: 0.95, prompt: `only the tail of a ${look}, standing up, seen from behind`, note: `rabo visto de costas (${who})` },
  ];
}
export const ART: ArtDef[] = [
  ...(['baby', 'teen', 'adult'] as const).flatMap(pieces),
  ...DEN_ART,
  ...ROOM_ART,
  { id: 'dog/egg', w: 30, h: 13, ox: 0.5, oy: 1, prompt: 'a low wicker basket with a soft blue blanket, side view, empty', note: 'cesta com manta, onde o filhote nasce' },
  { id: 'dog/egg-cracked', w: 30, h: 13, ox: 0.5, oy: 1, from: { id: 'dog/egg', area: [0, 0, 30, 6] }, prompt: 'a low wicker basket, something small under the soft blue blanket, side view', note: 'cesta pronta: o filhote vai nascer' },
];
/** Quem tem as orelhas em pé usa as peças que as mostram assim. */
export const swap = (path: string, marks: readonly string[]): string => (marks.includes('perk') ? path.replace(/\/head(?=-|$)/, '/perk').replace(/\/ear$/, '/ear-up') : path);

/** `path`: idade e peça, como `baby/head-happy`, ou a cesta. */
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
  if (name === 'neck') return neck(stage);
  if (name === 'leg') return leg(stage);
  if (name === 'hind') return hind(stage);
  if (name === 'tail' || name === 'tail-back') return tail(stage, name === 'tail-back');
  if (name === 'ear' || name === 'ear-up') return ear(stage, name === 'ear-up');
  const kind = name.slice(0, 4), rest = name.slice(5), up = kind === 'perk';
  if (rest === 'back') return headTurned(stage, null, up);
  if (rest.startsWith('front')) return headTurned(stage, rest.slice(6) as Front, up);
  return kind === 'bare' ? bare(stage, rest as Face) : head(stage, rest as Face, up);
}
