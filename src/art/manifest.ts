import { BAL } from '../data/balance';
import { ARTS } from '../species/arts';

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

const thing = (id: string, w: number, h: number, prompt: string, note: string, oy = 1): ArtDef => ({ id: `thing/${id}`, w, h, ox: 0.5, oy, prompt, note });
const item = (id: string, w: number, h: number, ox: number, oy: number, prompt: string, note: string): ArtDef => ({ id: `item/${id}`, w, h, ox, oy, prompt, note });
const home = (id: string, w: number, h: number, prompt: string, note: string): ArtDef => ({ id: `home/${id}`, w, h, ox: 0.5, oy: 1, prompt, note });
/** Uma caminha em cada idade: a do filhote sem nada no nome, e as outras com `-teen` e `-adult`. */
const beds = (id: string, prompt: string, note: string): ArtDef[] => (['baby', 'teen', 'adult'] as const).map((age) => ({
  id: `${id}${age === 'baby' ? '' : `-${age}`}`, w: BAL.bed[age][0], h: BAL.bed[age][1], ox: 0.5, oy: 1, prompt: `${prompt}${{ baby: '', teen: ', medium size', adult: ', extra large and wide' }[age]}`, note: `${note} (${{ baby: 'filhote', teen: 'jovem', adult: 'adulto' }[age]})`,
}));
const treat = (id: string, prompt: string, note: string): ArtDef => ({ id: `treat/${id}`, w: 14, h: 14, ox: 0.5, oy: 1, prompt, note });
const icon = (id: string, prompt: string, note: string): ArtDef => ({ id: `icon/${id}`, w: 16, h: 16, ox: 0.5, oy: 0.5, prompt: `simple game icon, ${prompt}`, note });
const bg = (id: string, w: number, h: number, prompt: string, note: string, opaque = true): ArtDef =>
  ({ id: `bg/${id}`, w, h, ox: 0, oy: 0, ...(opaque ? { opaque: true as const } : {}), prompt, note });
const code = (id: string, w: number, h: number, note: string): ArtDef => ({ id, w, h, ox: 0.5, oy: 0.5, code: true, prompt: '', note });

export const ART: ArtDef[] = [
  ...Object.values(ARTS).flatMap((s) => s.art),

  thing('mouse-1', 20, 12, 'cute small grey mouse running to the right, side view, long pink tail', 'ratinho, quadro 1'),
  { ...thing('mouse-2', 20, 12, 'cute small grey mouse running to the right, side view, legs apart, long pink tail', 'ratinho, quadro 2'), from: { id: 'thing/mouse-1', area: [0, 3, 20, 9] } },
  thing('coin', 10, 10, 'one shiny gold coin, front view, no text, no symbol', 'moeda'),
  thing('ball', 12, 12, 'one red rubber ball with a yellow stripe', 'bolinha', 0.5),
  thing('bone', 16, 8, 'one white cartoon bone, side view', 'osso'),
  thing('kibble', 18, 9, 'small blue pet bowl full of brown kibble, side view', 'tigela de ração'),
  thing('meat', 18, 14, 'cartoon roasted meat on a bone, bone at the right', 'carne assada'),
  thing('meat-raw', 18, 14, 'cartoon raw pink meat on a bone, bone at the right', 'carne crua'),
  thing('meat-ice', 18, 14, 'cartoon raw meat frozen inside a light blue ice block', 'carne congelada'),
  thing('meat-toast', 18, 14, 'cartoon very toasted dark meat on a bone, bone at the right', 'carne tostada pelo choque'),
  thing('meat-herbs', 18, 14, 'cartoon roasted meat on a bone covered with green herbs, bone at the right', 'carne temperada com ervas'),
  ...[1, 2, 3].map((n) => thing(`crystal-${n}`, 24, 30, `${['one small', 'a medium cluster of', 'a tall cluster of'][n - 1]} glowing blue ice crystal${n > 1 ? 's' : ''}`, `cristal de gelo, etapa ${n} de 3`)),
  thing('shroom', 13, 14, 'one glowing green mushroom with white dots and white stem', 'cogumelo de luz'),
  thing('shroom-off', 13, 14, 'one small dull grey mushroom', 'cogumelo apagado'),
  thing('puddle', 24, 9, 'one small flat puddle of water, side view', 'poça do cristal derretido'),
  ...([['', 72, 26], ['-2', 54, 20], ['-3', 92, 24]] as const).flatMap(([n, w, h]) => [
    thing(`cloud-light${n}`, w, h, 'one fluffy white cloud with a flat shaded bottom', 'nuvem clara; a primeira é também a da neve', 0.5),
    thing(`cloud-dark${n}`, w, h, 'one dark grey storm cloud with a flat darker bottom', 'nuvem escura; a primeira é também a da chuva', 0.5),
  ]),
  { ...thing('pond', 80, 14, 'edge of a lake of clear blue water sunk into the ground, side cross-section: sloping bank at the left, deep water continuing to the right edge, flat water surface at the top edge', 'lagoa: só a margem esquerda; a direita segue para fora da tela, e a superfície fica rente ao chão', 0), ox: 0 },
  { ...thing('pond-ice', 80, 14, 'thin sheet of light blue ice with white streaks over the edge of a lake, side cross-section, sloping bank at the left, flat top', 'gelo por cima da lagoa', 0), ox: 0 },
  ...beds('thing/bed', 'round red pet bed with a cream cushion, side view, low and wide', 'caminha'),
  thing('melon', 16, 12, 'one slice of watermelon, red with black seeds and green rind, side view', 'fatia de melancia, a comida da capivara'),
  thing('grass', 16, 12, 'one small tuft of fresh green grass, side view', 'tufo de capim; encolhe enquanto ele pasta'),
  thing('logs', 24, 9, 'small pile of two crossed wooden logs for a campfire, no fire', 'lenha'),
  thing('ashes', 24, 9, 'small pile of grey ashes of a burnt out campfire', 'cinzas'),
  thing('fire-1', 18, 22, 'one campfire flame, red orange and yellow, no logs', 'fogueira, quadro 1'),
  thing('fire-2', 18, 22, 'one campfire flame leaning right, red orange and yellow, no logs', 'fogueira, quadro 2'),
  thing('fire-3', 18, 22, 'one campfire flame leaning left, red orange and yellow, no logs', 'fogueira, quadro 3'),
  thing('flower', 9, 12, 'one small orange flower with a green stem', 'flor'),

  ...[1, 2, 3, 4, 5].map((n) => thing(`hoard-${n}`, 40, 22, `${['a few scattered', 'a small pile of', 'a pile of', 'a big pile of', 'a huge treasure pile of'][n - 1]} gold coins${n > 3 ? ' with a red gem' : ''}, side view`, `tesouro, tamanho ${n} de 5`)),
  thing('bug-1', 9, 8, 'one tiny orange butterfly, wings open', 'borboleta, quadro 1', 0.5),
  thing('bug-2', 9, 8, 'one tiny orange butterfly, wings closed', 'borboleta, quadro 2', 0.5),
  thing('book', 20, 22, 'one open magic book in side view, tilted, red cover facing the viewer, white pages facing left, held up for a reader at the left', 'livro aberto de perfil, com as páginas para a esquerda; a capa muda de cor', 0.5),
  thing('candle', 10, 7, 'one small brass candle holder, no candle', 'castiçal; a vela é desenhada pelo jogo'),

  home('tree', 56, 64, 'one round leafy green tree with a short brown trunk', 'árvore'),
  home('windmill', 25, 60, 'one tall garden pinwheel with four colorful blades', 'catavento, na vitrine'),
  home('windmill-pole', 18, 52, 'one tall wooden pole for a pinwheel, no blades', 'mastro do catavento'),
  home('blades', 25, 25, 'four colorful pinwheel blades, front view', 'pás do catavento; giram'),
  home('rock', 34, 15, 'one grey boulder with green moss on top, flat top', 'pedra com musgo'),
  home('lantern', 14, 32, 'one garden lantern on a short pole, warm light', 'lanterna'),
  home('rug', 80, 8, 'one red woven rug with yellow fringe, seen from the side, very flat', 'tapete'),
  home('fence', 84, 17, 'low white picket fence with small colorful flowers, side view', 'cerca florida'),
  home('toadstool', 32, 34, 'one giant red mushroom house with white dots and a small door', 'cogumelo gigante'),
  home('lights', 126, 50, 'string of colorful party lights hanging between two wooden poles', 'varal de luzes; o brilho é do jogo'),
  home('boat', 36, 30, 'one small red sailboat with white and orange sails, side view', 'barquinho da lagoa'),
  home('swing', 48, 48, 'wooden swing set with one yellow seat, front view', 'balanço, na vitrine'),
  home('swing-frame', 48, 48, 'wooden swing set frame without the seat, front view', 'armação do balanço'),
  { ...home('seat', 16, 32, 'one yellow swing seat hanging from two ropes', 'assento do balanço; balança'), oy: 0 },
  home('fountain', 36, 30, 'one small grey stone garden fountain with two basins', 'fonte; a água é do jogo'),
  home('castle', 60, 62, 'one small grey stone castle with three towers, red roofs and a yellow flag', 'mini castelo'),
  home('hearth', 38, 44, 'one small stone fireplace with a wooden mantel and logs, no fire, front view', 'lareira; o fogo é do jogo'),
  home('shelf', 34, 42, 'one wooden bookshelf with three rows of colorful books, front view', 'estante'),
  home('pouf', 30, 17, 'one round blue pouf, side view', 'pufe'),
  home('table', 32, 22, 'one small wooden table with a mug and cookies, side view', 'mesinha'),
  home('lamp', 18, 42, 'one floor lamp with a yellow shade, turned off', 'luminária; a luz é do jogo'),
  home('vase', 22, 32, 'one potted green plant in a clay pot', 'vaso de planta'),
  home('basket', 26, 20, 'one wicker basket full of toys, side view', 'cesto de brinquedos'),
  home('cushions', 44, 12, 'three soft cushions on the floor: red, yellow and green', 'almofadas'),
  home('painting', 26, 20, 'one small framed painting of a sunset over hills', 'quadro'),
  home('clock', 18, 26, 'one wooden wall clock without hands, small pendulum', 'relógio de parede; os ponteiros são do jogo'),
  home('telescope', 30, 32, 'one blue and gold telescope on a wooden tripod pointing up to the right', 'telescópio'),
  ...beds('home/bed-leaf', 'round nest of leaves and twigs, side view, low and wide', 'ninho de folhas, caminha'),
  ...beds('home/bed-cushion', 'big round blue cushion with yellow tassels, side view, low and wide', 'almofadão, caminha'),
  ...beds('home/bed-cloud', 'fluffy white cloud bed, side view, low and wide', 'nuvem, caminha'),
  treat('chili', 'one red chili pepper', 'pimenta'),
  treat('icecream', 'one pink ice cream cone', 'sorvete'),
  treat('mushroom', 'one red mushroom with white dots', 'cogumelo'),
  treat('cheesebread', 'one round golden cheese bread', 'pão de queijo'),

  item('hat', 22, 13, 0.5, 0.9, 'one dark grey top hat with a red band, side view', 'chapéu'),
  item('scarf', 22, 13, 0.5, 0.3, 'one red winter scarf with yellow stripes, wrapped, one end hanging at the left', 'cachecol'),
  item('glasses', 17, 8, 0.5, 0.5, 'one pair of round glasses with light blue lenses, side view', 'óculos'),
  item('bow', 18, 13, 0.5, 0.8, 'one red ribbon bow', 'laço'),
  item('beret', 22, 11, 0.5, 0.85, 'one red beret, side view', 'boina'),
  item('crown', 22, 9, 0.5, 0.75, 'one flower crown with orange, yellow, red and white flowers', 'coroa de flores'),
  item('bowtie', 16, 10, 0.2, 0.2, 'one blue bow tie with a yellow knot', 'gravata-borboleta'),
  item('shades', 17, 8, 0.5, 0.5, 'one pair of black sunglasses, side view', 'óculos escuros'),
  item('cape', 28, 26, 0.72, 0.16, 'one red hero cape flowing to the left, yellow collar', 'capa'),
  item('mask', 21, 14, 0.52, 0.62, 'one purple carnival eye mask with green and yellow feathers at the left', 'máscara de Carnaval'),
  item('bunny', 20, 20, 0.5, 0.9, 'headband with two white bunny ears', 'orelhas de coelho, Páscoa'),
  item('straw', 28, 12, 0.5, 0.85, 'one yellow straw hat with a red ribbon', 'chapéu de palha, Festa Junina'),
  item('propeller', 20, 14, 0.5, 0.85, 'one colorful beanie with a propeller on top', 'boné de hélice, Dia das Crianças'),
  item('santa', 22, 17, 0.5, 0.85, 'one red santa hat with white trim, pompom at the left', 'gorro de Natal'),
  item('party', 16, 18, 0.5, 0.9, 'one blue cone party hat with colored stripes and a yellow pompom', 'chapéu de festa, Ano-Novo'),

  { id: 'fx/heart', w: 7, h: 6, ox: 0.5, oy: 0.5, prompt: 'one simple red heart', note: 'coração' },
  { id: 'fx/smoke', w: 5, h: 5, ox: 0.5, oy: 0.5, prompt: 'one small round puff of white smoke', note: 'fumacinha' },
  { id: 'fx/zzz', w: 5, h: 5, ox: 0.5, oy: 0.5, prompt: 'one white letter Z', note: 'letra do sono; prefira manter o desenho do jogo' },
  code('fx/flame-1', 7, 7, 'sopro de fogo'), code('fx/flame-2', 7, 7, 'sopro de fogo'), code('fx/frost', 5, 5, 'sopro de gelo'), code('fx/dust', 4, 4, 'sopro de terra'), code('fx/zap', 3, 5, 'sopro de trovão'), code('fx/rune-1', 5, 5, 'runa'), code('fx/rune-2', 5, 5, 'runa'), code('fx/rune-3', 5, 5, 'runa'), code('fx/leaf', 4, 3, 'folha ao vento'),
  code('hurt/flame', 16, 16, 'botão queimado'), code('hurt/frost', 16, 16, 'botão congelado'), code('hurt/dust', 16, 16, 'botão coberto de terra'), code('hurt/zap', 16, 16, 'botão em curto'),

  icon('feed', 'roasted meat on a bone', 'Alimentar'),
  icon('water', 'one blue water drop', 'Água'),
  icon('play', 'red ball with a yellow stripe', 'Brincar'),
  icon('pet', 'red heart', 'Carinho'),
  icon('sleep', 'yellow crescent moon', 'Dormir'),
  icon('focus', 'open book with white pages', 'Foco'),
  icon('spirit', 'round yellow smiling face', 'Humor bom'),
  icon('spirit-mid', 'round yellow face with a straight mouth', 'Humor médio'),
  icon('spirit-low', 'round grey sad face with a small tear', 'Humor baixo'),
  ...['sky-sun', 'sky-heat', 'sky-cold', 'sky-rain', 'sky-storm', 'sky-snow', 'sky-wind', 'sky-fog', 'sky-spring', 'sky-summer', 'sky-autumn', 'sky-winter', 'sky-blossom', 'sky-rainbow', 'ritual', 'goodbye', 'card'].map((id) => code(`stamp/${id}`, 26, 20, 'figurinha do álbum')),
  code('icon/indoors', 16, 16, 'Ver dentro da casinha'), code('icon/outdoors', 16, 16, 'Ver o quintal'),
  code('icon/card', 16, 16, 'Ficha'), code('icon/shop', 16, 16, 'Lojinha'), code('icon/album', 16, 16, 'Álbum'), code('icon/settings', 16, 16, 'Ajustes'), code('icon/close', 16, 16, 'Fechar'), code('icon/arrange', 16, 16, 'Arrumar a casa'), code('icon/zoom-in', 16, 16, 'Ver de perto'), code('icon/zoom-out', 16, 16, 'Ver o quintal inteiro'),
  ...([['low', 9, 6, 'tufo baixo'], ['wide', 15, 7, 'tufo espalhado'], ['tall', 12, 13, 'capim alto, com espigas'], ['daisy', 12, 9, 'capim com margaridas'], ['reed', 14, 20, 'taboa da beira da água'], ['stone', 11, 6, 'pedrinha com musgo'], ['pile', 26, 9, 'montinho de folhas de outono']] as const).map(([id, w, h, note]) => ({ ...code(`blades/${id}`, w, h, note), oy: 1 })),
  ...['clear', 'cloudy', 'drizzle', 'rain', 'storm', 'wind', 'fog', 'hot', 'cold', 'snow', 'spring', 'night'].map((id) => code(`icon/sky-${id}`, 16, 16, 'O tempo de agora')),
  code('icon/menu', 16, 16, 'Menu'), code('icon/alert', 16, 16, 'Aviso'),

  bg('sky-day', 256, 112, 'clear blue sky gradient, no clouds, empty, no ground, seamless horizontally', 'céu de dia'),
  bg('sky-pale', 256, 112, 'pale white blue winter sky gradient, no clouds, empty, no ground, seamless horizontally', 'céu de neve e de neblina'),
  bg('sky-lead', 256, 112, 'dark lead grey stormy sky gradient, no clouds, empty, no ground, seamless horizontally', 'céu de chuva e de tempestade'),
  bg('sky-hot', 256, 112, 'very hot orange summer sky gradient, no clouds, no sun, empty, no ground, seamless horizontally', 'céu de calor'),
  bg('sky-warm', 256, 112, 'warm spring sky gradient from light blue to pale yellow, no clouds, empty, no ground, seamless horizontally', 'céu de primavera'),
  bg('sky-dusk', 256, 112, 'sunset sky gradient from dark blue to orange and yellow, empty, no ground, seamless horizontally', 'céu do amanhecer e do entardecer'),
  bg('sky-night', 256, 112, 'dark blue night sky with small stars, empty, no moon, no ground, seamless horizontally', 'céu da noite'),
  bg('range', 256, 48, 'very distant pale mountain range fading into white mist at the bottom, seamless horizontally, plain empty sky above', 'serra distante, a camada que menos anda; fundo transparente no alto', false),
  bg('hills', 256, 48, 'grey blue mountains with lit and shaded slopes, seamless horizontally, plain empty sky above', 'montanhas; fundo transparente no alto', false),
  bg('woods', 256, 30, 'low green hills with groups of small pines and round trees, seamless horizontally, plain empty sky above', 'colinas com bosque; fundo transparente no alto', false),
  bg('bushes', 256, 16, 'a row of round dark green bushes, seamless horizontally, empty above', 'arbustos atrás do gramado; fundo transparente no alto', false),
  bg('meadow', 256, 52, 'green grass field seen from slightly above, soft patches of darker and lighter grass, small grass blades and tiny flowers, uneven tufts of tall grass along the top edge with transparent background above them, seamless horizontally', 'gramado; vai do fundo do quintal até a frente. Os 9 pixels do alto são o capim do horizonte, com fundo vazio', false),
  bg('ground', 128, 20, 'side view of a grass strip on top of dark purple soil, seamless horizontally', 'chão; a grama fica nos 4 pixels do alto'),
];
const byId = new Map(ART.map((a) => [a.id, a]));
export const artDef = (id: string): ArtDef => {
  const a = byId.get(id);
  if (!a) throw new Error(`Arte fora do manifesto: ${id}`);
  return a;
};
/** Pasta da arte de cada item da lojinha. */
/** A arte de um item, e a troca de cores dela: as capas são o mesmo livro. */
export const itemArt = (i: { id: string; slot?: string; spot?: string }, species: string): string => (i.spot === 'book' ? 'thing/book' : i.spot === 'den' ? `${species}/${i.id}` : `${i.slot ? 'item' : i.spot ? 'home' : 'treat'}/${i.id}`);
export const itemTint = (i: { id: string; spot?: string }): string => (i.spot === 'book' ? `cover:${i.id}` : '');
