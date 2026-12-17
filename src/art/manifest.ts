import type { Stage } from '../data/traits';
import { GROW } from './dragon';

/** Lista de todas as artes: tamanho final em pixels, ponto de apoio e descrição para a IA. Não importa Pixi. */
export interface ArtDef {
  id: string; w: number; h: number;
  /** Ponto que o jogo usa para posicionar e girar (0,0 = alto à esquerda; 1,1 = baixo à direita). */
  ox: number; oy: number;
  opaque?: true;
  /** Só por código: pequena ou técnica demais para valer a pena gerar por IA. */
  code?: true;
  /** Redesenha só esta região (x, y, largura, altura) de outra arte. */
  from?: { id: string; area: readonly [number, number, number, number] };
  prompt: string;
  note: string;
}

/** Pasta de cada idade. A do filhote manteve o nome original. */
export const FOLDER: Record<Stage, string> = { baby: 'dragon', teen: 'teen', adult: 'adult' };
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
];

function dragon(stage: Stage): ArtDef[] {
  const f = FOLDER[stage], [look, who] = LOOK[stage], { w, h, area } = HEADS[stage], k = GROW[stage];
  const head = `only the head of a ${look}, round head, short snout, one big eye`;
  const part = (id: string, pw: number, ph: number, ox: number, oy: number, prompt: string, note: string, s = k): ArtDef =>
    ({ id: `${f}/${id}`, w: Math.round(pw * s), h: Math.round(ph * s), ox, oy, prompt, note: `${note} (${who})` });
  return [
    { id: `${f}/head`, w, h, ox: 0.4, oy: 0.85, prompt: `${head}, calm closed mouth`, note: `cabeça normal; as outras saem dela (${who})` },
    ...EXPRESSIONS.map(([id, prompt, note]): ArtDef => ({ id: `${f}/head-${id}`, w, h, ox: 0.4, oy: 0.85, from: { id: `${f}/head`, area }, prompt: `${head}, ${prompt}`, note: `cabeça: ${note} (${who})` })),
    { id: `${f}/head-back`, w, h, ox: 0.5, oy: 0.85, prompt: `only the head of a ${look}, seen from behind, no face visible, orange crest down the middle`, note: `cabeça de costas (${who})` },
    part('body', 26, 24, 0.5, 0.9, `only the torso of a ${look}, pear shaped, small orange spikes on the back at the left, belly at the right, no head, no arms, no legs, no tail, no wings`, 'tronco'),
    part('body-back', 26, 24, 0.5, 0.9, `only the torso of a ${look}, seen from behind, orange spikes down the middle, no belly, no head, no arms, no legs, no wings`, 'tronco de costas'),
    part('tail', 26, 18, 0.8, 0.72, `only the tail of a ${look}, thick base at the right, thin at the left, orange leaf shaped tip`, 'cauda; a base fica à direita'),
    part('tail-back', 19, 14, 0.5, 0.15, `only the tail of a ${look}, seen from behind, starting at the top center, hanging down and curling to the right, orange leaf shaped tip`, 'cauda de costas; a base fica no alto, no meio'),
    part('wing', 26, 24, 0.85, 0.85, 'only one dragon wing, orange membrane with red shading, green bones, shoulder joint at the bottom right', 'asa; a junta fica embaixo, à direita', stage === 'adult' ? 1.6 : k),
    part('arm', 11, 11, 0.3, 0.3, `only one short arm of a ${look}, shoulder at the top left, small white claws at the bottom right`, 'braço; usado duas vezes'),
    part('leg', 15, 13, 0.4, 0.3, `only one short chubby leg of a ${look}, round thigh at the top, foot pointing right, small white claws`, 'perna; usada duas vezes'),
    part('leg-back', 13, 12, 0.45, 0.3, `only one short chubby leg of a ${look}, seen from behind, foot pointing slightly right, no claws`, 'perna de costas; usada duas vezes, uma espelhada'),
  ];
}
const thing = (id: string, w: number, h: number, prompt: string, note: string, oy = 1): ArtDef => ({ id: `thing/${id}`, w, h, ox: 0.5, oy, prompt, note });
const item = (id: string, w: number, h: number, ox: number, oy: number, prompt: string, note: string): ArtDef => ({ id: `item/${id}`, w, h, ox, oy, prompt, note });
const icon = (id: string, prompt: string, note: string): ArtDef => ({ id: `icon/${id}`, w: 16, h: 16, ox: 0.5, oy: 0.5, prompt: `simple game icon, ${prompt}`, note });
const bg = (id: string, w: number, h: number, prompt: string, note: string, opaque = true): ArtDef =>
  ({ id: `bg/${id}`, w, h, ox: 0, oy: 0, ...(opaque ? { opaque: true as const } : {}), prompt, note });
const code = (id: string, w: number, h: number, note: string): ArtDef => ({ id, w, h, ox: 0.5, oy: 0.5, code: true, prompt: '', note });

export const ART: ArtDef[] = [
  ...dragon('baby'), ...dragon('teen'), ...dragon('adult'),

  thing('mouse-1', 20, 12, 'cute small grey mouse running to the right, side view, long pink tail', 'ratinho, quadro 1'),
  { ...thing('mouse-2', 20, 12, 'cute small grey mouse running to the right, side view, legs apart, long pink tail', 'ratinho, quadro 2'), from: { id: 'thing/mouse-1', area: [0, 3, 20, 9] } },
  thing('coin', 10, 10, 'one shiny gold coin, front view, no text, no symbol', 'moeda'),
  thing('ball', 12, 12, 'one red rubber ball with a yellow stripe', 'bolinha', 0.5),
  thing('meat', 18, 14, 'cartoon roasted meat on a bone, bone at the right', 'carne assada'),
  thing('meat-raw', 18, 14, 'cartoon raw pink meat on a bone, bone at the right', 'carne crua'),
  thing('bowl-full', 24, 12, 'blue pet bowl full of water, side view, no text', 'pote cheio'),
  { ...thing('bowl-empty', 24, 12, 'blue pet bowl, empty, side view, no text', 'pote vazio'), from: { id: 'thing/bowl-full', area: [0, 0, 24, 5] } },
  thing('bed', 50, 16, 'round red pet bed with a cream cushion, side view, low and wide', 'caminha'),
  thing('egg', 20, 24, 'one white dragon egg with green spots', 'ovo; as manchas verdes mudam de cor com o elemento'),
  { ...thing('egg-cracked', 20, 24, 'one white dragon egg with green spots, cracked across the middle', 'ovo rachando'), from: { id: 'thing/egg', area: [0, 9, 20, 8] } },
  thing('logs', 24, 9, 'small pile of two crossed wooden logs for a campfire, no fire', 'lenha'),
  thing('ashes', 24, 9, 'small pile of grey ashes of a burnt out campfire', 'cinzas'),
  thing('fire-1', 18, 22, 'one campfire flame, red orange and yellow, no logs', 'fogueira, quadro 1'),
  thing('fire-2', 18, 22, 'one campfire flame leaning right, red orange and yellow, no logs', 'fogueira, quadro 2'),
  thing('fire-3', 18, 22, 'one campfire flame leaning left, red orange and yellow, no logs', 'fogueira, quadro 3'),
  thing('flower', 9, 12, 'one small orange flower with a green stem', 'flor'),

  item('hat', 22, 13, 0.5, 0.9, 'one dark grey top hat with a red band, side view', 'chapéu'),
  item('scarf', 22, 13, 0.5, 0.3, 'one red winter scarf with yellow stripes, wrapped, one end hanging at the left', 'cachecol'),
  item('glasses', 17, 8, 0.5, 0.5, 'one pair of round glasses with light blue lenses, side view', 'óculos'),
  item('mask', 21, 14, 0.52, 0.62, 'one purple carnival eye mask with green and yellow feathers at the left', 'máscara de Carnaval'),
  item('bunny', 20, 20, 0.5, 0.9, 'headband with two white bunny ears', 'orelhas de coelho, Páscoa'),
  item('straw', 28, 12, 0.5, 0.85, 'one yellow straw hat with a red ribbon', 'chapéu de palha, Festa Junina'),
  item('propeller', 20, 14, 0.5, 0.85, 'one colorful beanie with a propeller on top', 'boné de hélice, Dia das Crianças'),
  item('santa', 22, 17, 0.5, 0.85, 'one red santa hat with white trim, pompom at the left', 'gorro de Natal'),
  item('party', 16, 18, 0.5, 0.9, 'one blue cone party hat with colored stripes and a yellow pompom', 'chapéu de festa, Ano-Novo'),

  { id: 'fx/heart', w: 7, h: 6, ox: 0.5, oy: 0.5, prompt: 'one simple red heart', note: 'coração' },
  { id: 'fx/smoke', w: 5, h: 5, ox: 0.5, oy: 0.5, prompt: 'one small round puff of white smoke', note: 'fumacinha' },
  { id: 'fx/zzz', w: 5, h: 5, ox: 0.5, oy: 0.5, prompt: 'one white letter Z', note: 'letra do sono; prefira manter o desenho do jogo' },
  code('fx/flame-1', 7, 7, 'sopro de fogo'), code('fx/flame-2', 7, 7, 'sopro de fogo'), code('fx/frost', 5, 5, 'sopro de gelo'), code('fx/dust', 4, 4, 'sopro de terra'), code('fx/zap', 3, 5, 'sopro de trovão'),
  code('hurt/flame', 16, 16, 'botão queimado'), code('hurt/frost', 16, 16, 'botão congelado'), code('hurt/dust', 16, 16, 'botão coberto de terra'), code('hurt/zap', 16, 16, 'botão em curto'),

  icon('feed', 'roasted meat on a bone', 'Alimentar'),
  icon('water', 'one blue water drop', 'Água'),
  icon('play', 'red ball with a yellow stripe', 'Brincar'),
  icon('pet', 'red heart', 'Carinho'),
  icon('sleep', 'yellow crescent moon', 'Dormir'),
  icon('quiet', 'grey loudspeaker muted with a red cross', 'Modo quieto'),
  code('icon/menu', 16, 16, 'Menu'), code('icon/alert', 16, 16, 'Aviso'),

  bg('sky-day', 256, 112, 'clear blue sky with two small fluffy clouds, empty, no ground, seamless horizontally', 'céu de dia'),
  bg('sky-dusk', 256, 112, 'sunset sky gradient from dark blue to orange and yellow, empty, no ground, seamless horizontally', 'céu do amanhecer e do entardecer'),
  bg('sky-night', 256, 112, 'dark blue night sky with small stars, empty, no moon, no ground, seamless horizontally', 'céu da noite'),
  bg('hills', 256, 48, 'distant rolling hills, grey blue mountains behind green hills, seamless horizontally, plain empty sky above', 'montanhas; fundo transparente no alto', false),
  bg('ground', 64, 20, 'side view of a grass strip on top of dark purple soil, seamless horizontally', 'chão; a grama fica nos 4 pixels do alto'),
];
const byId = new Map(ART.map((a) => [a.id, a]));
export const artDef = (id: string): ArtDef => {
  const a = byId.get(id);
  if (!a) throw new Error(`Arte fora do manifesto: ${id}`);
  return a;
};
