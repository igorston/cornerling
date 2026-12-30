import { BAL, DAY } from '../data/balance';
import { SPECIES } from '../species';
import { CLIMATES } from '../species/species';
import type { Breath, Climate, Meal, Night, Species, Temper, Variant, Weather } from '../species/species';
import { RUN, type Act } from './acts';
import { ageDays, anySex, anyTraits, eggReadyAt, inherit, inherit2, pick, SEXES, stageAt, type Egg, type Life, type Postcard, type Rare, RARES, type Relative } from './life';
import { moodOf, type Mood } from './mood';
import { Patience, REQS, type Req, type Verdict } from './requests';
import { answer, type Part } from './acts/touch';
import { playOf, toysOf } from './acts/toys';
import { hoardSize, isTreat, isPut, isRoom, isYard, itemById, type Decor, type Worn } from './shop';
import { isStamp, stampsOf, type Page } from './stamps';
import { fits, freeSpot, usual, type Placed, rack } from './yard';
import { seasonal } from './acts/season';
import { gnatAt, nextStill, STILLS } from './acts/still';
import { HOME, homely, roomBed, roomGold, roomW, type Place } from './room';
import { openLane, route, type Spot2 } from './path';
import { climateOf, isWet, seasonAt, seenOf, type Season4, type Seen, type Sky } from './sky';
import { send, updateVisits, type Visitor } from './visit';
export type { Sex } from './life';

export type { Act } from './acts';
export type Need = 'food' | 'water' | 'energy' | 'fun';
/** O que mexe com o humor, para a ficha. */
export type Why = Need | 'love' | 'joy' | 'pride' | 'climate' | 'stress';
export type Needs = Record<Need, number>;
export type Pose =
  | 'idle' | 'walk' | 'run' | 'sit' | 'look' | 'lie' | 'sleep' | 'eat' | 'drink' | 'glide' | 'smoke' | 'hop'
  | 'breathe' | 'inhale' | 'spit' | 'stretch' | 'lick' | 'refuse' | 'angry' | 'sulk' | 'belly' | 'pant' | 'yawn' | 'beg' | 'bored' | 'bow' | 'proud'
  | 'gaze' | 'gather' | 'summon' | 'hide' | 'fan' | 'taste' | 'wallow' | 'shake' | 'scratch' | 'sneeze' | 'dig' | 'tidy' | 'held' | 'read' | 'shiver'
  // Engolindo, de frente ou de costas para nós, e amassando ou limpando com as patas.
  | 'gulp' | 'front' | 'back' | 'wipe' | 'wave'
  // No carinho: encosta a cabeça na mão, vira a barriga, arqueia as costas, se assusta e procura o próprio rabo.
  | 'nuzzle' | 'roll' | 'arch' | 'startle' | 'chase'
  // Parado: o peso de uma pata para a outra, olhar em volta, cochilar em pé, ajeitar asa ou pelo, rebolar e bater a pata.
  | 'shift' | 'around' | 'doze' | 'preen' | 'wiggle' | 'tap';
export type FxKind = 'heart' | 'smoke' | 'spark' | 'crumb' | 'drop' | 'zzz' | 'rune' | 'dirt' | 'flake' | 'chip' | 'leaf';
/** `vx`/`vy` em pixels por segundo; sem eles, cada efeito usa o próprio jeito de voar. */
export interface Fx { kind: FxKind; x: number; y: number; z: number; vx?: number; vy?: number; }
/** `y` é a altura acima do chão, e `z`, a distância até o fundo do quintal. */
export interface Body { x: number; y: number; z: number; vx: number; vy: number; /** Para o fundo, só na bolinha arremessada. */ vz?: number; }
/** Fatos que a interface narra para leitores de tela. */
export type Event =
  | 'scorch' | 'healed' | 'grew' | 'egg' | 'ready' | 'hatched' | 'left' | Night | 'weather' | 'pause' | 'coin'
  | 'stamp' | 'page' | 'rainbow' | 'visit' | 'gift' | 'focusOn' | 'focusDone' | 'focusOff' | 'focusLong' | 'suitor' | 'paired';
/** Ele lê ao seu lado. `end` é 0 quando não há hora para acabar. */
/** Para onde ele sopra agora. A cena sabe onde fica a boca; `to` é o alvo, se houver um. */
export interface JetState { aim: 'front' | 'ground' | 'bar'; power: number; to: { x: number; y: number } | null; }
export interface Focus { start: number; end: number; }
/** A nuvem que o ritual forma. `want` é o tamanho que ela busca. */
export interface Cloud { x: number; size: number; want: number; kind: 'snow' | 'rain'; }
/** Um raio ao longe, que dura `BOLT` segundos. */
export interface Bolt { x: number; t: number; }
export const BOLT = 1.1;
/** Como a comida está: crua, preparada pelo sopro, ou um osso desenterrado. */
export type Prep = '' | Meal | 'bone';
export interface Bug { x: number; y: number; t: number; }

export const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const KEYS: Need[] = ['food', 'water', 'energy', 'fun'];
const NEED_OF: Record<Exclude<Req, 'pet'>, Need> = { feed: 'food', water: 'water', play: 'fun', sleep: 'energy' };
const ACT_OF: Record<Req, Act> = { feed: 'meat', water: 'drink', play: 'ball', sleep: 'sleep', pet: 'pet' };
/** Ações que ele larga com calma para atender um pedido. As outras, termina antes. */
const CASUAL = new Set<Act>([
  'rest', 'walk', 'sit', 'look', 'glide', 'smoke', 'express', 'lick', 'pet', 'greet', 'cozy', 'brood', 'sleep', 'read', 'come', 'host', 'cheer', 'nag',
  'scratch', 'sneeze', 'dig', 'tidy', 'mirror', 'count', 'hoard', 'shade', 'perch', 'stargaze', 'shelter', 'inside', 'exit', 'toy', 'season', 'butterfly', 'rainbow', 'feel', 'sigh',
]);
/** Ações que podem começar com ele no ar. Qualquer outra pousa antes. */
const AIR = new Set<Act>(['glide', 'land', 'held']);
/** Ações que podem começar com ele dentro da lagoa. Qualquer outra sai antes. */
const WET = new Set<Act>(['bathe', 'walk', 'held', 'land', 'glide', 'farewell']);

/** O meio da caminha do filhote, que é também o meio da porta da moradia. */
export const BED_X = 28;

/**
 * O pet e o que existe em volta dele. Não conhece tela nem navegador.
 * `y` é a altura acima do chão (0 = no chão). `now` é o relógio dele, em milissegundos, que nunca anda para trás.
 * As ações ficam em `acts/`, uma função por ação; os campos da segunda metade são de uso delas.
 */
export class Pet {
  needs: Needs = { ...BAL.start };
  love: number = BAL.startLove;
  coins = 0;

  now: number;
  hour = 12;
  sky: Sky = 'clear';
  /** O tempo de fora é certo, ou só uma previsão? Previsão não dá figurinha. */
  certain = true;
  life: Life;
  egg: Egg | null = null;
  album: Relative[] = [];
  cards: Postcard[] = [];
  /** Figurinhas do álbum e quando cada uma veio; e até quando você já as viu. */
  stamps: Record<string, number> = {};
  stampsSeen = 0;
  house: string[] = [];
  worn: Worn = {};
  /** O cantinho: moradia, caminha e capa do livro. */
  decor: Decor = {};
  /** Os objetos do quintal, cada um no seu lugar. */
  yard: Placed[] = [];
  /** O objeto com que ele está, ou vai estar. */
  aim: Placed | null = null;

  x = 100;
  y = 0;
  facing: 1 | -1 = 1;
  pose: Pose = 'idle';
  act: Act = 'rest';
  /** Tempo na etapa atual da ação. */
  t = 0;
  step = 0;
  sinceCare = 0;
  patience = new Patience();
  queue: Req | null = null;
  serving: Req | null = null;
  /** Reação que aparece por cima do que ele estiver fazendo. */
  react: { kind: 'glare' | 'angry' | 'wag'; t: number } | null = null;
  sulkT = 0;
  prideT = 0;
  joyT = 0;
  neglect = 0;

  mouse: (Body & { fled: boolean }) | null = null;
  /** O tufo de capim de quem pasta. `y` é quanto já comeu, de 0 a 1. */
  /** Altura de cada tufo de capim, de 0 a 1. Crescem sozinhos; só quem pasta come. */
  tufts: number[] = [1, 1, 1];
  /** O tufo que ele está pastando, ou -1. */
  tuft = -1;
  ball: Body | null = null;
  meat: (Body & { prep: Prep }) | null = null;
  drops: Body[] = [];
  bug: Bug | null = null;
  /** Segundos de fogueira acesa, e se sobraram cinzas. */
  fire = 0;
  ashes = false;
  /** O que está aceso: fogueira, cristal ou cogumelos. */
  lit: Night = 'fire';
  /** Marca que o sopro deixa no chão. */
  mark: { x: number; z: number; kind: Breath; t: number } | null = null;
  /** O clima a que ele está reagindo agora. */
  feeling: Climate | null = null;
  /** Há quanto tempo aguenta um clima que detesta. */
  irked = 0;
  powerWait: number = BAL.powerAgain / 2;
  /** Tempo que o poder trouxe: quanto falta, quanto já passou e de onde partiu. */
  weather: { kind: Weather; t: number; age: number; x: number } | null = null;
  jet: JetState | null = null;
  cloud: Cloud | null = null;
  bolt: Bolt | null = null;
  boltWait = 0;
  /** Neve acumulada e chão molhado, de 0 a 1. */
  pack = 0;
  wet = 0;
  /** Pote congelado por cima. Quebrado uma vez, não congela de novo na mesma neve. */
  iced = false;
  thawed = false;
  rainbowT = 0;
  visitors: Visitor[] = [];
  focus: Focus | null = null;
  /** Cogumelo: tamanho temporário. */
  puffy: { to: number; t: number } | null = null;
  /** Pimenta: segundos de rosto vermelho. */
  flushT = 0;
  fx: Fx[] = [];
  events: Event[] = [];

  /** Minutos entre pausas; 0 desliga. */
  pauseEvery = 50;
  /** Modo "para sempre": o adulto nunca parte e não há filhote. Vem das preferências. */
  forever = false;
  /** Espaço livre acima do chão, para não sair da tela ao planar. */
  headroom = 80;

  // ---------- de uso das ações ----------
  /** Diferença entre o relógio dele e o do computador. */
  skew = 0;
  /** Acontecimentos que passam na frente dos pedidos. */
  must: Act[] = [];
  wait = 4;
  target = 0;
  byUser = false;
  /** O humor, de 0 a 100. */
  spirit: number = BAL.spirit.start;
  /** Quanto falta para ele reclamar de ter ficado esquecido no foco. */
  nagWait = 0;
  /** O primeiro pet, ainda no ovo. */
  unborn = false;
  /** O próximo passeio é só para sair da água. */
  private out = false;
  noGain = false;
  count = 0;
  v = 0;
  moved = false;
  /** Quão ao fundo está, e a fileira para onde vai. */
  z = 14;
  tz = 14;
  /** Para onde o corpo aponta ao andar: 0 de lado, 1 para o fundo (de costas para nós), -1 para a frente. */
  way: -1 | 0 | 1 = 0;
  /** Os pontos por onde passar para contornar o que está no caminho, e o destino a que eles levam. */
  private path: Spot2[] = [];
  private pathTo = '';
  /** Mês escolhido na depuração; nulo é o do relógio. */
  month: number | null = null;
  /** O montinho de folhas em que ele está (-1: nenhum), e de 0 a 1, o quanto o espalhou. */
  pile = -1;
  kicked = 0;
  /** A resposta ao carinho de agora, em gestos, e se ele veio da mão (e não de um botão). */
  reply: [Pose, number][] = [];
  private byHand = false;
  /** A bolinha está na mão da pessoa. */
  ballHeld = false;
  /** O jeito de ficar parado agora, e o que ele observa nesse descanso. */
  still = 'stand';
  sight: { x: number; y: number; z: number } | null = null;
  /** O cursor sobre a janelinha: onde está, por quanto tempo ainda interessa, e até quando ele não liga mais. */
  private pointer = { x: 0, y: 0, t: 0, bored: 0 };
  /** De 0 a 1: quanto a caminha está afundada sob ele. */
  squash = 0;
  /** Coisa da casa com que ele brinca, e o que cada brincadeira deixa em movimento: o balanço (abertura atual e a buscada), o catavento, os olhinhos na porta e o barquinho. */
  toy = '';
  sway = 0;
  push = 0;
  private swingT = 0;
  spin = 0;
  peek = 0;
  drift = 0;
  /** Velocidade vertical, e se ele mudou de altura neste passo. */
  vy = 0;
  private rose = false;
  /** Até as próximas moedas do chão. */
  coinWait: number = BAL.coins.first;
  /** O que já rendeu hoje: cuidados pagos, moedas e minutos de foco. */
  purse = { day: 0, care: 0, focus: 0, min: 0 };
  sceneWait: number = BAL.firstScene;
  fireWait = 0;
  afterRain = 0;
  /** Quanto tempo ficou na chuva, em segundos: quem se sacode, se sacode quando ela passa. */
  soaked = 0;
  treatWait = 0;
  treat = '';
  /** Sopro caprichado, depois da pimenta. */
  mega = false;
  fxT = 0;
  sincePause = 0;
  lastIdle: Act = 'rest';
  wokeAgo = 99;
  cardAt = 0;
  wasReady = false;
  traveler = false;
  noticed = 0;
  /** Onde a mão está, enquanto o carrega. */
  hand = { x: 0, y: 0, dir: 0, shakes: 0 };

  constructor(public width = 210, public rnd: () => number = Math.random, now = Date.now(), public readonly sp: Species = SPECIES[0]) {
    this.now = now;
    this.life = { name: '', ...sp.first, size: 1, gen: 1, bornAt: now, stage: 'baby', sex: anySex(sp, rnd), rare: null };
  }

  get build() { return this.sp.build[this.life.stage]; }
  get variant(): Variant { return this.sp.variants[this.life.element]; }
  get temper(): Temper { return this.sp.tempers[this.life.temper]; }
  /** O pedaço do quintal que a câmera mostra; sem câmera, ele todo. O que surge perto dele, ou entra pela borda, usa isto. */
  seen: { x0: number; x1: number } | null = null;
  get view(): { x0: number; x1: number } {
    // A vista só vale para o lugar que ela mostra: longe dela, conta o que está perto dele.
    if (this.seen && this.seenAt === this.where) return this.seen;
    return this.where === 'home' ? { x0: 0, x1: roomW(this.den) } : this.seen ? { x0: clamp(this.x - 105, 0, this.width - 210), x1: clamp(this.x + 105, 210, this.width) } : { x0: 0, x1: this.width };
  }
  /** O lugar que a cena mostra agora. */
  seenAt: Place = 'yard';
  /** Onde ele está: no quintal ou dentro da moradia. `x` e `z` são as medidas de lá. */
  where: Place = 'yard';
  /** Passando a porta agora, e para onde: a cena fecha a cortina enquanto isso. */
  crossing: Place | null = null;
  /** Quanto falta para ele querer passar a porta de novo, por vontade própria. */
  doorWait = 900;
  /** Passa a porta: sai de um lugar e aparece no outro, junto à porta. O que ficou no chão fica para trás. */
  cross(to: Place): void {
    this.crossing = null;
    this.where = to;
    this.ball = null;
    this.path = [];
    this.v = this.y = 0;
    this.x = to === 'home' ? BAL.room.door : this.bedX;
    this.z = this.tz = to === 'home' ? BAL.world.deep - 2 : BAL.world.lane.bed - 1;
    this.way = 0;
    this.facing = 1;
    const c = this.climate, { stay, away, bad } = BAL.room, set = c && this.variant.feels[c].like < 0 ? bad : { stay, away }, [a, b] = to === 'home' ? set.stay : set.away;
    this.doorWait = a + this.rnd() * (b - a);
  }
  /** Os objetos do lugar em que ele está. */
  get around(): Placed[] { return this.where === 'home' ? this.room : this.yard; }
  /** Os móveis de dentro da casinha, no chão e na parede. */
  room: Placed[] = [];
  get middle(): number { const { x0, x1 } = this.view; return (x0 + x1) / 2; }
  /** A fileira em que cada ação acontece; as outras ficam onde ele está. */
  private laneOf(act: Act): number {
    const { lane, deep } = BAL.world;
    switch (act) {
      case 'sleep': case 'tidy': case 'shelter': return (this.where === 'home' ? BAL.room.bed : lane.bed) - 1;
      case 'hoard': case 'count': return (this.where === 'home' ? BAL.room.gold : lane.hoard) - 1;
      case 'lay': case 'brood': case 'farewell': case 'unborn': case 'hatch': return lane.egg - 1;
      case 'campfire': case 'cozy': return lane.fire;
      case 'shade': return (this.aim?.z ?? this.z) - 4;
      case 'perch': return (this.aim?.z ?? this.z) - 1;
      case 'stargaze': return (this.aim?.z ?? this.z) - 2;
      case 'drink': case 'bathe': return lane.drink;
      // Mais ao fundo há mais água à frente dele: é onde se vê inteiro.
      case 'mirror': return lane.mirror;
      case 'come': return this.called;
      case 'walk': case 'glide': return 2 + this.rnd() * (deep - 4);
      default: return this.z;
    }
  }
  /** O cursor passou por aqui. Às vezes ele se interessa por uns segundos, e depois não liga por um bom tempo. */
  glimpse(x: number, y: number): void {
    const h = this.pointer;
    h.x = x; h.y = y;
    if (h.t > 0 || h.bored > 0) return;
    if (this.rnd() < 0.5) h.t = 4 + this.rnd() * 4;
    h.bored = h.t + 20 + this.rnd() * 25;
  }
  /** Para onde a cabeça se volta, a partir das patas: `ahead` à frente, `up` para cima. Nulo é olhar reto. */
  get gaze(): { ahead: number; up: number } | null {
    const from = (x: number, y: number) => ({ ahead: (x - this.x) * this.facing, up: y - this.y - this.z });
    if (this.pointer.t > 0 && (this.act === 'rest' || this.act === 'sit')) return from(this.pointer.x, this.pointer.y);
    // No carinho, a cabeça procura a mão.
    if (this.act === 'pet' && this.byHand && this.pose === 'nuzzle') return from(this.pointer.x, this.pointer.y);
    // O vaga-lume do verão voa como o bichinho do dia.
    if (this.firefly) return from(this.firefly.x, this.firefly.y + this.firefly.z);
    if (this.bird) return from(this.bird.x, this.bird.y + this.bird.z);
    const at = this.act === 'rest' ? STILLS[this.still]?.see?.(this, this.t) : null;
    return at ? from(at.x, at.y + at.z) : null;
  }
  /** O pássaro ao longe que ele acompanha pelo telescópio, de dia: atravessa o céu planando. */
  get bird(): { x: number; y: number; z: number } | null {
    if (this.act !== 'stargaze' || this.step !== 1 || this.night || this.t > 15 || !this.aim) return null;
    return { x: this.aim.x - 20 + this.t * 7, y: 62 + 5 * Math.sin(this.t * 0.7), z: 0 };
  }
  /** O vaga-lume que ele segue com os olhos, no verão. */
  get firefly(): { x: number; y: number; z: number } | null { return this.act === 'season' && this.step === 1 && this.season === 'summer' ? gnatAt(this, this.t * 0.8) : null; }
  /** O bichinho que ele acompanha com os olhos, se houver um. */
  get gnat(): { x: number; y: number; z: number } | null { return this.act === 'rest' && this.still === 'gnat' ? gnatAt(this, this.t) : null; }
  get reach(): number { return Math.round(this.build.reach * this.life.size); }
  /** Até onde a boca vai com o pescoço esticado. */
  get stretch(): number { return Math.round(this.build.stretch * this.life.size); }
  /** Onde ele se deita: com o corpo no meio da caminha, que cresce com ele para a direita. */
  get bedX(): number { return this.where === 'home' ? Math.round(roomBed(this) - this.reach * this.sp.nap) : this.yardBed; }
  /** O lugar dele na caminha, vista do quintal. */
  get yardBed(): number { return BAL.bed.left + Math.round(BAL.bed[this.life.stage][0] / 2 - this.reach * this.sp.nap); }
  get hoardX(): number { return this.where === 'home' ? roomGold(this) : BAL.hoardAt[this.life.stage]; }
  get eggX(): number { return Math.round(Math.min(98, this.width * 0.45)); }
  /** Onde lê: perto de onde estava quando você abriu o livro. */
  get readX(): number { return this.readAt || Math.round(this.width * 0.44); }
  readAt = 0;
  /** Fileira do último chamado. */
  private called = 14;
  /** Força do sopro, e o espaço que ele pede entre a boca e o alvo. */
  get force(): number { return this.sp.force[this.life.stage]; }
  get gap(): number { return Math.round(7 + 6 * this.force); }
  /** Tamanho da fogueira, que acompanha o dele. */
  get hearth(): number { return 1 + (this.force - 1) * 0.5; }
  /** A lagoa: começa na margem e segue para fora da tela, à direita. Não esvazia; congela na neve. */
  get pondW(): number { return clamp(Math.round(this.width * 0.22), 34, 72); }
  /** O meio da parte que se vê. */
  get pondX(): number { return this.width - Math.round(this.pondW / 2); }
  /** Onde a água começa, do lado de quem chega. */
  get shore(): number { return this.width - this.pondW; }
  /** Onde a boca encosta para beber: logo depois da margem. */
  get sip(): number { return this.shore + 4; }
  /** O primeiro da família começa como ovo: o jeito dele é sorteado agora e só aparece quando nasce. */
  startAsEgg(): void {
    const t = anyTraits(this.sp, this.rnd);
    this.unborn = true;
    this.x = this.eggX + this.reach + 14;
    this.y = 0;
    this.egg = { ...t, x: this.eggX, laidAt: this.now - BAL.eggHours * 3_600_000, bonusMin: 0, warmedAt: this.now, mate: null };
    this.wasReady = true;
    this.begin('unborn');
  }
  /** Até onde as coisas rolam e caem: um pouco antes da água. */
  get bank(): number { return this.where === 'home' ? roomW(this.den) - 10 : this.shore - 6; }
  /** Até onde ele anda fora do banho: as patas da frente param na margem. */
  get dry(): number { return this.where === 'home' ? roomW(this.den) - 16 : this.shore - Math.round(this.reach * 0.6); }
  /** Dentro da água, no banho. A cena afunda o corpo conforme ele entra. */
  get wading(): boolean { return this.act === 'bathe' && this.x > this.shore; }
  /** Onde nasce cada tufo: no meio, longe da cama e da água. */
  get tuftsX(): number[] { return [0.36, 0.55, 0.74].map((f) => Math.round(Math.min(this.width * f, this.width - 52))); }
  /** Onde está a comida que ele come agora: o petisco à frente dele, ou a que caiu no chão. */
  get plate(): { x: number } | null {
    if (this.act === 'treat' && this.step === 0) return { x: this.x + this.facing * (this.reach + 2) };
    return this.meat;
  }
  /** De onde saem as migalhas: da boca, para quem segura a comida; da comida no chão, para quem não segura. */
  get crumbs(): { x: number; y: number } {
    const at = this.plate;
    if (!this.sp.holds && at) return { x: at.x, y: 4 };
    return { x: this.x + this.facing * (this.reach + 4), y: this.build.mouth * this.life.size - 5 };
  }
  /** O tufo maduro mais alto, ou -1. */
  get ripeTuft(): number {
    let best = -1;
    this.tufts.forEach((h, i) => { if (h >= BAL.grassRipe && (best < 0 || h > this.tufts[best])) best = i; });
    return best;
  }
  get fireX(): number { return Math.round(Math.min(Math.max(this.eggX + 34, this.width * 0.64), this.shore - 38)); }
  get mood(): Mood {
    return moodOf({ needs: this.needs, love: this.love, stress: this.patience.stress, sulk: this.sulkT, pride: this.prideT, joy: this.joyT, neglect: this.neglect, spirit: this.spirit });
  }
  get asleep(): boolean { return this.act === 'sleep' && this.step === 1; }
  get breath(): Breath | null { return this.variant.breath; }
  /** Voa, ou só anda. */
  get flies(): boolean { return this.sp.moves === 'fly'; }
  /** Está chovendo, lá fora ou por causa dele? */
  get raining(): boolean { return this.weather ? this.weather.kind === 'rain' : isWet(this.sky); }
  /** A estação do ano, com a passagem de uma para a outra. */
  get seasons(): ReturnType<typeof seasonAt> { const d = new Date(this.now); return seasonAt(this.month === null ? d : new Date(d.getFullYear(), this.month, 20)); }
  get season(): Season4 { return this.seasons.now; }
  /** O tempo que se vê agora, com nome para a interface. */
  get seenSky(): Seen { return seenOf(this.sky, this.weather?.kind, this.night); }
  get climate(): Climate | null { return climateOf(this.sky, this.weather?.kind, this.night); }
  /** Molhado demais para cuspir fogo. A pimenta vence a chuva. */
  get doused(): boolean { return this.variant.needsDry && this.raining && this.where === 'yard' && !this.mega; }
  /** Nível da moradia, ou 0 sem ela. */
  get den(): number { return itemById(this.decor.den ?? '')?.level ?? 0; }
  /** Está dentro da moradia, no chão? */
  get indoors(): boolean { return this.where === 'home' || this.den > 0 && this.y < 1 && Math.abs(this.x - this.bedX) < 16 && Math.abs(this.z - BAL.world.lane.bed) < 8; }
  /** Noite de céu aberto, com o telescópio na cena. */
  /** Dá para usar o telescópio: de noite, com estrelas; de dia, com o ar limpo para ver longe. */
  get scopes(): boolean { return this.night ? this.starry : this.has('telescope') && !this.raining && !this.weather && this.sky !== 'fog' && this.sky !== 'snow'; }
  get starry(): boolean { return this.night && this.has('telescope') && !this.raining && !this.weather && !['cloudy', 'fog', 'snow'].includes(this.sky); }
  get stormy(): boolean { return this.weather ? this.weather.kind === 'rain' : this.sky === 'storm'; }
  get puddles(): number[] { return [0.3, 0.5, 0.7].map((f) => Math.min(Math.round(this.width * f), this.shore - 12)); }
  get eggReady(): boolean { return !!this.egg && this.now >= eggReadyAt(this.egg); }
  /** Quem precisa de par já pode formar um casal: adulto, na idade, nos ciclos e sem ninho. */
  get courting(): boolean { return this.sp.family === 'pair' && !this.forever && !this.egg && this.life.stage === 'adult' && ageDays(this.life, this.now) >= BAL.eggAt; }
  get suitor(): Visitor | undefined { return this.visitors.find((v) => v.suitor); }
  /** Está esperando filhote: a fêmea com o ninho, até o nascimento. */
  get expecting(): boolean { return !!this.egg && this.sp.family === 'pair' && this.life.sex === 'f' && !(this.act === 'farewell' && this.step > 0); }
  /** Para onde a parceira vai, se estiver na cena: o ninho, ao lado dele na despedida, e atrás dele ao partir. */
  get mateGoal(): number | null {
    const e = this.egg, m = e?.mate;
    if (!e || !m?.here) return null;
    if (this.act !== 'farewell') return e.x;
    return this.step === 2 ? this.x - 20 : e.x - 18;
  }
  get night(): boolean { return this.hour >= 19 || this.hour < 5; }
  get hoard(): number { return hoardSize(this.coins); }
  /** 0 a 1: quanto do período de foco já passou. */
  /** 0 a 1: quanto ele já se afastou rumo ao horizonte. */
  get farness(): number { return this.act === 'farewell' && this.step === 2 ? clamp(this.t / 7, 0, 1) : 0; }
  get slow(): boolean { return ['needy', 'sleepy', 'sulky', 'bored'].includes(this.mood); }
  get top(): number { return this.build.tall * 0.75; }
  get casual(): boolean { return CASUAL.has(this.act) && !this.crossing; }

  // ---------- o que você faz ----------

  /** `at`: para onde jogar a bolinha. `part`: onde a mão tocou; sem ela, vale a cabeça. */
  ask(req: Req, at?: number, part?: Part): Verdict {
    const p = this.patience;
    if (this.unborn) return 'ignored';
    if (p.broken[req] > 0) return 'broken';
    if (this.act === 'farewell' || this.act === 'held' || p.bounced(req)) return 'ignored';
    this.cared();
    if (req === 'pet') {
      this.byHand = part !== undefined;
      const was = this.love, v = this.stroke(part ?? 'head');
      if (v === 'ok' && p.pets <= 1.2) this.thank(was);
      return v;
    }
    if (req === 'sleep' && this.asleep) { this.wokeAgo = 0; this.leave(); return 'woke'; }
    // Jogar a bolinha de novo durante a brincadeira faz parte dela.
    if (req === 'play' && at !== undefined && this.act === 'ball') { this.throwBall(at); return 'ok'; }
    if (this.serving === req || this.queue === req) { this.bother(BAL.stress.repeat); return 'repeat'; }
    if (req === 'sleep' && this.wokeAgo < 12) this.bother(BAL.stress.flipSleep);

    const need = NEED_OF[req], full = this.needs[need] >= BAL.full;
    if (full && (p.extra[need] ?? 0) >= 1) {
      this.bother(BAL.stress.refuse);
      if (this.casual && !this.asleep && this.y === 0) this.begin('refuse');
      return 'refused';
    }
    if (full) p.extra[need] = 1;
    this.queue = req;
    return this.interrupt() && !this.queue ? 'ok' : 'queued';
  }
  /** Chama até um ponto do chão. */
  call(x: number, z = this.z, to: Place = this.where): boolean {
    if (this.unborn || !this.casual || this.asleep || this.focus) return false;
    this.sinceCare = 0;
    // Do outro lado da porta: primeiro ele passa por ela.
    if (to !== this.where) { if (to === 'home' && !this.den) return false; this.target = clamp(x, 18, to === 'home' ? roomW(this.den) - 16 : this.shore - Math.round(this.reach * 0.6)); this.called = clamp(z, 0, BAL.world.deep); this.must.unshift(to === 'home' ? 'inside' : 'exit', 'come'); this.leave(); return true; }
    this.target = clamp(x, 18, this.dry);
    this.called = clamp(z, 0, BAL.world.deep);
    // Se já estiver vindo, só muda o destino.
    if (this.act === 'come') { this.step = 0; this.tz = this.called; return true; }
    this.must.unshift('come');
    this.leave();
    return true;
  }
  /** O mouse chegou perto: abana o rabo, de vez em quando. */
  notice(): void {
    if (this.noticed > 0 || this.asleep || this.react || this.focus || this.patience.stress > BAL.stress.huff) return;
    this.noticed = 40;
    this.react = { kind: 'wag', t: 2.2 };
  }

  /** Pega no colo. Não dá no meio de uma refeição, de um sopro ou de uma despedida. */
  grab(x: number, y: number): boolean {
    if (this.unborn || !this.casual && this.act !== 'land' && this.act !== 'stretch' && this.act !== 'ball') return false;
    if (this.mouse) this.mouse.fled = true;
    this.cared();
    this.begin('held');
    this.hand = { x, y, dir: 0, shakes: 0 };
    return true;
  }
  drag(x: number, y: number): void {
    const h = this.hand, d = x - h.x;
    if (Math.abs(d) > 3) {
      const dir = Math.sign(d);
      if (h.dir && dir !== h.dir && ++h.shakes % 5 === 0) this.bother(BAL.stress.shake);
      h.dir = dir;
      h.x = x;
    }
    h.y = y;
  }
  /** Solta. Na caminha, dorme; no pote, bebe. */
  drop(): void {
    if (this.act !== 'held') return;
    if (Math.abs(this.x - this.bedX) < BAL.bed[this.life.stage][0] * 0.4 && this.needs.energy < BAL.full) this.queue = 'sleep';
    else if (this.where === 'yard' && Math.abs(this.x - this.pondX) < this.pondW / 2 + 12 && this.needs.water < BAL.full) { this.queue = 'water'; }
    if (this.y > 0) this.begin('land'); else this.finish();
  }

  /** Clique no ovo: aquece ou, se estiver na hora, abre. */
  touchEgg(): 'warmed' | 'hatching' | 'waiting' | null {
    const e = this.egg;
    if (this.unborn) { if (this.act === 'unborn') this.begin('hatch'); return this.act === 'hatch' ? 'hatching' : null; }
    if (!e || this.act === 'farewell' || this.must.includes('farewell')) return null;
    this.cared();
    if (this.eggReady) {
      this.must.unshift('farewell');
      this.focus = null;
      if (this.casual) this.leave();
      return 'hatching';
    }
    if (this.now - e.warmedAt < BAL.warmAgainMin * 60_000) return 'waiting';
    e.warmedAt = this.now;
    e.bonusMin = Math.min(BAL.warmMaxMin, e.bonusMin + BAL.warmMin);
    for (let i = 0; i < 3; i++) this.emit('heart', e.x + (i - 1) * 7, 20 + (i % 2) * 4);
    return 'warmed';
  }

  /** Clique na pretendente: os dois vão se conhecer. */
  court(): boolean {
    if (!this.suitor || !this.courting || this.act === 'court' || this.must.includes('court') || this.act === 'held' || this.act === 'farewell') return false;
    this.cared();
    this.must.unshift('court');
    if (this.casual) this.leave();
    return true;
  }
  /** Formam um casal: surge o ninho. Quem gesta é a fêmea; se for a parceira, ela fica até o parto. */
  pair(v: Visitor): void {
    const t = v.suitor!, stays = this.life.sex === 'm';
    const mate = { ...t, name: v.life.name, x: v.x, here: stays };
    this.egg = { ...inherit2(this.sp, this.life, mate, this.rnd, this.elders), x: this.eggX, laidAt: this.now, bonusMin: 0, warmedAt: 0, mate };
    this.wasReady = false;
    if (stays) this.visitors = this.visitors.filter((o) => o !== v);
    else { v.suitor = undefined; v.left = 0; }
    this.events.push('paired');
    this.stamp('moments:nest');
  }

  owns(id: string): boolean { return this.house.includes(id); }
  /** Quantas cópias tem, e se dá para ter mais uma. As repetidas saem mais barato. */
  owned(id: string): number { return this.house.filter((i) => i === id).length; }
  more(id: string): boolean { return this.owned(id) < (itemById(id)?.copies ?? 1); }
  priceOf(id: string): number { const price = itemById(id)?.price ?? 0; return this.owned(id) ? Math.round(price * BAL.world.again) : price; }
  /** Falta o nível anterior da moradia? */
  locked(id: string): boolean { const it = itemById(id), n = it?.level ?? 1; return it && isRoom(it) ? !this.owns('den-1') : n > 1 && !this.owns(`den-${n - 1}`); }
  buy(id: string): boolean {
    const it = itemById(id);
    if (!it || isTreat(it) || !this.more(id) || this.locked(id) || this.coins < this.priceOf(id)) return false;
    this.coins -= this.priceOf(id);
    this.house.push(id);
    if (isPut(it)) this.place(id); else this.use(id);
    if (id === 'den-3') this.stamp('moments:den');
    // Vê o tesouro diminuir, desconfia, e depois se orgulha da novidade.
    this.react = { kind: 'glare', t: 2.5 };
    this.prideT = 60;
    // Coisa nova da casa: vai experimentar. Roupa nova: vai se olhar na lagoa.
    if (this.casual && !this.asleep && !this.focus) { if (it.slot) this.must.push('mirror'); else if (!this.playWith(id) && this.hoard > 0) this.must.push('count'); }
    return true;
  }
  /** Veste, coloca na casa ou tira. No quintal, vai para o lugar livre mais perto do de costume; falso se não couber. */
  use(id: string): boolean {
    const it = itemById(id);
    if (!it || !this.owns(id)) return false;
    if (isPut(it)) {
      const here = rack(this, id).filter((o) => o.id === id).pop();
      if (here) { this.store(here); return true; }
      return !!this.place(id);
    }
    const [at, key] = it.slot ? [this.worn, it.slot] : [this.decor, it.spot!], map = at as Record<string, string>;
    if (map[key] === id) delete map[key]; else map[key] = id;
    if (it.spot === 'den') this.tidyRoom();
    return true;
  }
  inUse(id: string): boolean { return Object.values(this.worn).includes(id) || Object.values(this.decor).includes(id) || this.has(id); }
  has(id: string): boolean { return rack(this, id).some((o) => o.id === id); }
  /** Quantos objetos cabem no lugar deste item. */
  most(id: string): number { const it = itemById(id); return it && isRoom(it) ? (this.den ? BAL.room.most[this.den - 1] : 0) : BAL.world.most; }
  /** A casinha mudou de tamanho: o que ficou em cima da caminha, do tesouro ou da janela vai para o lugar livre mais perto. O que não couber é guardado. */
  private tidyRoom(): void {
    if (!this.den) return;
    for (const o of [...this.room]) if (!fits(this, o.id, o.x, o.z, o)) { const to = freeSpot(this, o.id, o.x, o.z); if (to) Object.assign(o, to); else this.store(o); }
    while (this.room.length > BAL.room.most[this.den - 1]) this.store(this.room[this.room.length - 1]);
  }
  /** Quantas cópias ele tem, e a primeira guardada, ou -1. */
  spare(id: string): number { const n = this.owned(id); for (let i = 0; i < n; i++) if (!rack(this, id).some((o) => o.id === id && o.n === i)) return i; return -1; }
  /** Põe um item guardado no quintal: onde se pediu, se couber, ou no lugar livre mais próximo. */
  place(id: string, at?: { x: number; z: number }): Placed | null {
    const it = itemById(id), n = this.spare(id);
    if (!it || !isPut(it) || n < 0 || rack(this, id).length >= this.most(id)) return null;
    const want = at ?? usual(this, it), to = freeSpot(this, id, want.x, want.z, !at);
    if (!to) return null;
    const o = { id, n, ...to };
    rack(this, id).push(o);
    return o;
  }
  /** Muda um objeto de lugar. Quem estava usando para com calma. */
  shift(o: Placed, x: number, z: number): boolean {
    if (!rack(this, o.id).includes(o) || !fits(this, o.id, x, z, o)) return false;
    if (this.aim === o) this.drift = 0;
    this.quit(o);
    o.x = x; o.z = z;
    return true;
  }
  /** Guarda um objeto. Continua dele. */
  store(o: Placed): void { this.quit(o); if (this.room.includes(o)) this.room = this.room.filter((i) => i !== o); else this.yard = this.yard.filter((i) => i !== o); }
  private quit(o: Placed): void {
    if (this.aim !== o) return;
    this.push = 0; this.sway = 0; this.peek = 0;
    if (['toy', 'shade', 'perch', 'stargaze'].includes(this.act)) this.leave();
    this.aim = null;
  }
  /** Arruma tudo de uma vez, nos lugares de costume. Para testes, demonstração e imagens. */
  furnish(ids: string[]): void { this.yard = []; this.room = []; this.house = [...new Set([...this.house, ...ids])]; for (const id of [...ids].sort((a, b) => Number(isRoom(itemById(a)!)) - Number(isRoom(itemById(b)!)))) if (isPut(itemById(id)!)) this.place(id); else this.decor[itemById(id)!.spot!] = id; }
  /** Dá um petisco. Um a cada meia hora; insistir irrita. */
  giveTreat(id: string): 'ok' | 'short' | 'busy' | 'wait' {
    const it = itemById(id);
    if (!it || !isTreat(it) || this.coins < it.price) return 'short';
    if (this.unborn) return 'busy';
    if (!this.casual || this.asleep) return 'busy';
    if (this.treatWait > 0) { this.cared(); this.bother(BAL.stress.refuse); if (this.casual && this.y === 0 && !this.focus) this.begin('refuse'); return 'wait'; }
    this.cared();
    this.coins -= it.price;
    this.treatWait = BAL.treatAgain;
    this.treat = id;
    this.must.unshift('treat');
    this.leave();
    return 'ok';
  }

  /** Começa a ler ao seu lado. Não tem hora para acabar: só termina quando você encerra. */
  startFocus(): void {
    if (this.unborn || this.focus) return;
    this.cared();
    this.focus = { start: this.now, end: 0 };
    this.readAt = Math.round(clamp(this.x, 60, this.dry - 70));
    this.nagWait = BAL.focusForget;
    this.visitors.forEach((v) => { v.left = 0; });
    this.events.push('focusOn');
    if (this.casual) { if (this.asleep) this.begin('stretch'); else this.leave(); }
  }
  /** Encerra o foco. Depois de uma boa leitura, ganha moedas e comemora. */
  stopFocus(): void {
    if (!this.focus) return;
    const min = this.focusFor, done = min >= BAL.focusPaid, q = this.today();
    this.focus = null;
    // Os minutos do dia se somam: ligar e desligar não rende mais nem menos.
    q.min += min;
    const due = Math.max(0, Math.min(BAL.coins.focusMax, Math.floor(q.min / BAL.focusPaid)) - q.focus);
    q.focus += due;
    this.coins += due;
    this.events.push(due ? 'focusDone' : 'focusOff');
    if (done) this.stamp('moments:focus');
    if (this.act === 'read' || this.act === 'nag') this.finish(done ? 'cheer' : 'rest');
  }
  /** Cola uma figurinha, se for nova. Completar uma página rende moedas, uma vez. */
  stamp(id: string): void {
    if (id in this.stamps || !isStamp(this.sp, id)) return;
    this.stamps[id] = this.now;
    const page = stampsOf(this.sp, id.slice(0, id.indexOf(':')) as Page, this.forever, this.stamps);
    // Os raros são extras: não completam página, e por isso não a pagam de novo.
    const done = !id.startsWith('ways:rare-') && page.every((s) => s in this.stamps);
    if (done) this.coins += BAL.stamps.page;
    this.events.push(done ? 'page' : 'stamp');
  }
  /** Conheceu alguém: o elemento e o temperamento dele. */
  meet(who: { element: string; temper?: string; rare?: Rare }): void { this.stamp(`ways:element-${who.element}`); if (who.rare) this.stamp(`ways:rare-${who.rare}`); if (who.temper) this.stamp(`ways:temper-${who.temper}`); }
  /** Quem já jogava ganha as figurinhas do que já viveu, sem aviso. */
  private remember(): void {
    const l = this.life, had = this.album.length > 0;
    if (!this.unborn) {
      this.meet(l);
      this.stamp('moments:born');
      if (l.stage !== 'baby') this.stamp('moments:teen');
      if (l.stage === 'adult') this.stamp('moments:adult');
    }
    for (const r of this.album) { this.meet(r); if (r.mate) this.meet({ element: r.mate.element, rare: r.mate.rare }); }
    if (had) for (const m of ['teen', 'adult', 'egg', 'nest', 'goodbye']) this.stamp(`moments:${m}`);
    for (const c of this.cards) this.stamp(`places:${c.place % this.sp.places.length}`);
    if (this.owns('den-3')) this.stamp('moments:den');
    this.events = this.events.filter((e) => e !== 'stamp' && e !== 'page');
    this.stampsSeen = this.now;
  }
  /** As contas de moedas do dia, que recomeçam à meia-noite. */
  private today(): Pet['purse'] {
    const d = new Date(this.now), day = d.getFullYear() * 10_000 + d.getMonth() * 100 + d.getDate();
    if (this.purse.day !== day) this.purse = { day, care: 0, focus: 0, min: 0 };
    return this.purse;
  }
  /** Quantos cuidados já renderam moedas hoje. */
  get paidToday(): number { return this.today().care; }
  /** Um cuidado de que ele precisava rende moedas; insistir com quem está bem, não. */
  private thank(level: number): void {
    const b = BAL.coins, q = this.today();
    if (level >= b.useful || q.care >= b.careMax) return;
    q.care++;
    this.coins += b.care;
    for (let i = 0; i < b.care; i++) this.emit('spark', this.x + (i * 2 - 1) * 7, this.top);
  }
  /** Há quanto tempo está no foco, em minutos. */
  get focusFor(): number { return this.focus ? Math.max(0, (this.now - this.focus.start) / 60_000) : 0; }


  // ---------- passagem do tempo ----------

  /** Acerta o relógio dele pelo do computador. Uma diferença grande é ausência. */
  sync(real: number, hour: number): void {
    this.hour = hour;
    const n = real + this.skew, gap = n - this.now;
    if (gap < -5000) this.skew -= gap;
    else if (gap > 60_000) this.away(gap / 1000);
    else if (gap > 0) this.now = n;
  }

  update(dt: number): void {
    this.now += dt * 1000;
    this.t += dt;
    // No ovo, só o tempo e o céu passam.
    if (this.unborn && this.act === 'unborn') { this.fx.length = 0; this.airs(dt); return; }
    this.sinceCare += dt;
    this.neglect += dt;
    this.wokeAgo += dt;
    if (!this.focus) this.sincePause += dt;
    else this.nagWait = Math.max(0, this.nagWait - dt);
    for (const k of ['doorWait', 'coinWait', 'fireWait', 'sulkT', 'prideT', 'joyT', 'treatWait', 'flushT', 'rainbowT', 'noticed', 'powerWait'] as const) this[k] = Math.max(0, this[k] - dt);
    if (!this.focus) this.sceneWait = Math.max(0, this.sceneWait - dt);
    // Só a chuva de fora conta: a que ele mesmo traz não puxa fogueira nem arco-íris.
    if (this.raining && !this.indoors) this.soaked = Math.min(60, this.soaked + dt);
    this.afterRain = isWet(this.sky) ? BAL.afterRain : Math.max(0, this.afterRain - dt);
    if (this.fire > 0 && (this.fire = Math.max(0, this.fire - dt)) === 0) this.ashes = true;
    if (this.ashes && this.hour >= 11 && this.hour < BAL.campfireFrom) this.ashes = false;
    this.airs(dt);
    if (this.react && (this.react.t -= dt) <= 0) this.react = null;
    if (this.puffy && (this.puffy.t -= dt) <= 0) this.puffy = null;
    if (this.bug) this.bug.t += dt;
    if (this.mark && (this.mark.t -= dt) <= 0) this.mark = null;
    const c = this.climate;
    // O tempo que ele mesmo trouxe é sempre certo.
    const sure = this.certain || !!this.weather;
    if (c && !this.asleep && sure) this.stamp(`sky:${c}`);
    if (this.rainbowT > 0 && sure) this.stamp('sky:rainbow');
    if (this.hoard >= 5) this.stamp('moments:treasure');
    // Dentro de casa, o clima ruim não incomoda, e o incômodo passa.
    const bad = !!c && this.variant.feels[c].like < 0;
    this.irked = bad && !this.indoors ? this.irked + dt : Math.max(0, this.irked - dt * (bad ? BAL.den.ease[this.den - 1] : 2));
    const hurt = this.patience.isBroken;
    this.patience.update(dt);
    if (hurt && !this.patience.isBroken) this.events.push('healed');
    this.decay(dt);
    this.lift(dt);
    this.grow(dt);
    this.x = clamp(this.x, 16, this.where === 'home' ? this.dry : this.width - 16);
    // Sem moradia, não há onde ficar.
    if (this.where === 'home' && !this.den) this.cross('yard');
    this.advance(true);
    this.moveThings(dt);
    updateVisits(this, dt);
    this.moveMate(dt);
    this.moved = false;
    this.jet = null;
    this.rose = false;
    RUN[this.act](this, dt);
    // Largou a corrida no meio: escorrega um pouco até parar.
    if (!this.moved) this.way = 0;
    this.squash = Math.max(0, this.squash - dt * 3);
    // O vento junta as folhas de novo, sem pressa.
    this.kicked = Math.max(0, this.kicked - dt / 90);
    this.pointer.t = Math.max(0, this.pointer.t - dt);
    this.pointer.bored = Math.max(0, this.pointer.bored - dt);
    if (!this.moved) { if (this.v > 8 && this.y === 0 && this.act !== 'held') this.skid(dt); else this.v = 0; }
    if (!this.rose) this.vy = 0;
    this.toys(dt);
  }

  /** O ângulo do balanço agora, em radianos. */
  get swing(): number { return this.sway * Math.sin(this.swingT * 2.4); }
  /** Tudo perde força aos poucos, e nada para de repente. */
  private toys(dt: number): void {
    this.sway = clamp(this.sway + clamp(this.push - this.sway, -0.09 * dt, 0.3 * dt), 0, 0.5);
    // O impulso começa sempre com o balanço no meio.
    this.swingT = this.sway > 0 ? this.swingT + dt : 0;
    if (this.act !== 'toy' || this.life.stage !== 'baby') this.push = Math.max(0, this.push - 0.07 * dt);
    this.spin = Math.max(0, this.spin - 0.12 * dt);
    this.peek = Math.max(0, this.peek - dt);
    this.drift = Math.max(0, this.drift - dt);
  }
  /** Vai brincar com um item da casa, a seu pedido. */
  playWith(id: string, n?: number): boolean {
    const act = playOf(this, id), o = rack(this, id).find((i) => i.id === id && (n === undefined || i.n === n));
    if (!act || !o || this.unborn || !this.casual || this.asleep || this.focus) return false;
    this.sinceCare = 0;
    if (this.act === act && this.aim === o) return false;
    if (act === 'toy') this.toy = id;
    this.aim = o;
    this.chose = true;
    this.must.unshift(act);
    this.leave();
    return true;
  }
  /** Com uma visita em casa: vai mostrar um brinquedo do quintal, e ela assiste de perto. */
  treatToy(): void {
    const all = toysOf(this), id = pick(all, this.rnd), o = id && pick(this.yard.filter((i) => i.id === id), this.rnd);
    if (!o) return;
    this.toy = id;
    this.aim = o;
    this.chose = true;
    const side = o.x > this.shore - 90 ? -1 : 1;
    this.visitors.forEach((v, n) => { if (!v.suitor) send(v, { x: clamp(o.x + side * (48 + n * 30), 24, this.shore - 24), z: openLane(this, clamp(o.x + side * (48 + n * 30), 24, this.shore - 24), clamp(o.z - 6 + n * 8, 0, BAL.world.deep)), face: -side as 1 | -1, cheer: true }); });
    this.begin('toy');
  }
  private chose = false;
  /** O capim cresce devagar; mais na chuva, nada sob a neve. O tufo que está sendo comido espera. */
  private grow(dt: number): void {
    const k = this.pack > 0.3 ? 0 : (dt / BAL.grassGrow) * (this.raining ? 3 : 1);
    if (k) this.tufts = this.tufts.map((h, i) => (this.act === 'graze' && i === this.tuft ? h : Math.min(1, h + k)));
  }
  /** A parceira anda até onde precisa estar. */
  private moveMate(dt: number): void {
    const m = this.egg?.mate, to = this.mateGoal;
    if (m && to !== null) m.x += clamp(to - m.x, -BAL.speed.walk * dt, BAL.speed.walk * dt);
  }
  /** O tempo que ele trouxe, a nuvem, os raios, a neve e as poças. */
  private airs(dt: number): void {
    const w = this.weather, c = this.cloud, snowing = w ? w.kind === 'snow' : this.sky === 'snow', hot = w ? w.kind === 'heat' : this.sky === 'hot';
    if (w) {
      w.age += dt;
      if ((w.t -= dt) <= 0) {
        this.weather = null;
        // O alívio acabou: se o que volta é algo que ele detesta, suspira.
        const back = this.climate;
        if (back && this.variant.feels[back].like < 0 && !this.must.includes('sigh')) this.must.push('sigh');
      }
    }
    if (c) {
      // Sem tempo a sustentar, e sem ele soprando, a nuvem se desfaz.
      if (!this.weather && this.act !== 'ritual') c.want = 0;
      c.size += clamp(c.want - c.size, -dt / 4, dt / 1.3);
      if (c.want === 0 && c.size <= 0.02) this.cloud = null;
    }
    this.boltWait = Math.max(0, this.boltWait - dt);
    if (this.bolt && (this.bolt.t += dt) > BOLT) this.bolt = null;
    if (this.stormy && this.boltWait <= 0) this.strike(this.view.x0 + 20 + this.rnd() * (this.view.x1 - this.view.x0 - 40));
    this.pack = clamp(this.pack + (snowing ? dt / BAL.pack[0] : (-dt / BAL.pack[1]) * (hot ? 6 : 1)), 0, 1);
    this.wet = clamp(this.wet + (this.raining ? dt / BAL.wet[0] : (-dt / BAL.wet[1]) * (hot ? 6 : 1)), 0, 1);
    if (this.pack < 0.12) this.iced = this.thawed = false;
    else if (snowing && this.pack > 0.45 && !this.thawed) this.iced = true;
  }
  /** Solta um raio, se já passou tempo suficiente do último. */
  strike(x: number): boolean {
    if (this.boltWait > 0) return false;
    this.bolt = { x, t: 0 };
    this.boltWait = BAL.boltAgain + this.rnd() * BAL.boltSpread;
    return true;
  }

  /** Idade, ovo e cartões-postais. `present` diz se você está vendo. */
  private advance(present: boolean): void {
    const days = ageDays(this.life, this.now), stage = stageAt(days);
    if (stage !== this.life.stage) {
      if (!present) { this.life.stage = stage; this.stamp(`moments:${stage}`); }
      else if (!this.must.includes('grow') && this.act !== 'grow') this.must.push('grow');
    }
    if (this.forever && this.egg && this.act !== 'farewell' && !this.must.includes('farewell')) this.cancelEgg();
    if (!this.forever && this.sp.family === 'egg' && days >= BAL.eggAt && !this.egg && this.life.stage === 'adult') {
      if (!present) this.layEgg(this.life.bornAt + BAL.eggAt * DAY);
      else if (!this.must.includes('lay') && this.act !== 'lay') this.must.push('lay');
    }
    if (this.eggReady && !this.wasReady) { this.wasReady = true; this.events.push('ready'); }
    if (this.album.length && this.cardAt && this.now > this.cardAt) {
      const every = BAL.postcardDays * DAY, n = Math.min(3, 1 + Math.floor((this.now - this.cardAt) / every));
      for (let i = 0; i < n; i++) { const place = Math.floor(this.rnd() * 1000); this.cards.unshift({ gen: pick(this.album, this.rnd).gen, place, at: this.now }); this.stamp(`places:${place % this.sp.places.length}`); }
      this.cards.length = Math.min(this.cards.length, 12);
      this.cardAt = this.now + every;
    }
  }
  layEgg(at: number): void {
    this.egg = { ...inherit(this.sp, this.life, this.rnd, this.elders), x: this.eggX, laidAt: Math.min(at, this.now), bonusMin: 0, warmedAt: 0, mate: null };
    this.wasReady = false;
    this.events.push('egg');
    this.stamp('moments:egg');
  }

  /** No modo "para sempre", o ovo que havia deixa de existir. */
  cancelEgg(): void {
    this.egg = null;
    this.wasReady = false;
    this.must = this.must.filter((a) => a !== 'lay' && a !== 'farewell');
    if (this.act === 'lay') this.finish();
  }

  /** O que mudou enquanto a janela estava fechada ou o computador, suspenso. */
  away(s: number): void {
    this.now += s * 1000;
    if (this.unborn) { if (this.egg) this.egg.laidAt = this.now - BAL.eggHours * 3_600_000; return; }
    const h = s / 3600, floor = BAL.awayFloor;
    for (const k of KEYS) {
      const n = this.needs[k], d = BAL.decay[k] * h;
      this.needs[k] = n > floor ? Math.max(floor, n - d) : Math.min(floor, n + d);
    }
    this.love = Math.min(this.love, Math.max(BAL.awayLoveFloor, this.love - h * BAL.awayLove));
    this.patience.update(s);
    this.tufts = this.tufts.map((v) => Math.min(1, v + s / BAL.grassGrow));
    for (const k of ['sulkT', 'prideT', 'joyT', 'treatWait', 'coinWait', 'fireWait', 'afterRain', 'powerWait'] as const) this[k] = Math.max(0, this[k] - s);
    this.weather = null;
    this.mark = null;
    this.irked = 0;
    // Na volta, o humor já chegou aonde ia.
    this.spirit = this.spiritGoal;
    this.cloud = null;
    this.bolt = null;
    this.pack = this.wet = 0;
    this.iced = this.thawed = false;
    this.react = null;
    this.rainbowT = 0;
    this.puffy = null;
    this.visitors = [];
    if (this.fire > 0 && (this.fire = Math.max(0, this.fire - s)) === 0) this.ashes = true;
    // Com o livro na mão, ele continua lendo: a tela bloqueada não encerra o foco.
    if (this.focus) {
      if (h <= 8) { this.nagWait = Math.max(0, this.nagWait - s); this.advance(false); return; }
      // De um dia para o outro, o foco acabou.
      this.focus = null;
    }
    if (s >= BAL.awayMin && this.act !== 'farewell') this.resettle(h);
    this.advance(false);
  }
  /** Depois de uma ausência maior, a cena mostra que o tempo passou. */
  private resettle(h: number): void {
    if (h >= 5) this.needs.energy = 95;
    // Uma noite fora deixa cinzas da fogueira que ele acendeu.
    if (h >= 6) { this.fire = 0; this.lit = this.variant.night ?? 'fire';
      this.ashes = this.hour >= 5 && this.hour < 11; }
    this.coins += Math.min(6, Math.floor(h / 6)) + this.drops.length;
    this.drops = [];
    this.meat = null;
    this.mouse = null;
    this.tuft = -1;
    this.bug = null;
    if (this.ball) this.ball = { x: 20 + this.rnd() * (this.bank - 20), y: 0, z: this.z, vx: 0, vy: 0 };
    this.queue = null;
    this.must = [];
    this.y = 0;
    this.sinceCare = 0;
    this.sincePause = 0;
    this.sceneWait = Math.min(this.sceneWait, BAL.firstScene);
    const late = this.hour >= 22 || this.hour < 6;
    this.crossing = null;
    this.where = late && this.den ? 'home' : 'yard';
    this.x = 30 + this.rnd() * (this.dry - 30);
    if (late) {
      this.x = this.bedX;
      this.z = this.laneOf('sleep');
      this.needs.energy = Math.min(this.needs.energy, 70);
      this.begin('sleep');
      this.step = 1;
    } else { this.begin('greet'); this.count = h > 60 ? 5 : h > 8 ? 4 : 2; }
  }

  /** A próxima coisa que ele faria por conta própria. */
  decide(): Act {
    const n = this.needs, low = BAL.low;
    if (this.focus) return this.duringFocus();
    if (n.energy < low.energy) return 'sleep';
    if (n.water < low.water) return 'drink';
    // Quem pasta só come o capim que já cresceu; sem capim, a fome espera você.
    if (n.food < low.food && (this.sp.diet !== 'graze' || this.ripeTuft >= 0)) return ({ graze: 'graze', hunt: 'hunt', dig: 'unearth' } as const)[this.sp.diet];
    if (this.soaked > 15 && !this.raining && this.sp.habits.includes('shake')) return 'dry';
    if (this.coinWait <= 0) return 'coins';
    if (n.fun < low.fun) return 'ball';
    if (this.sulkT > 0) return 'express';
    if (this.visitors.some((v) => !v.suitor)) return 'host';
    if (this.pauseEvery > 0 && this.sincePause > this.pauseEvery * 60) return 'pause';
    if (this.where === 'home') return this.draw(this.fresh(homely(this)));
    const wet = this.raining, c = this.climate, feel = c && this.variant.feels[c];
    // O clima que ele detesta provoca o poder. O alívio é passageiro, e o intervalo, longo.
    const able = !!this.variant.power && this.powerWait <= 0 && !this.weather && n.energy > 40;
    if (able && feel && feel.like < 0 && this.irked > BAL.endure) return 'ritual';
    // No alívio da chuva que ele mesmo abriu, só se já for hora.
    if (this.variant.night && this.fire <= 0 && this.fireWait <= 0 && !wet && (this.hour >= BAL.campfireFrom || this.hour < 5 || (this.afterRain > 0 && !isWet(this.sky)))) return 'campfire';
    if (this.sceneWait <= 0 && n.energy > 45 && !this.weather) {
      this.sceneWait = BAL.scene[0] + this.rnd() * BAL.scene[1];
      return this.draw({ breathe: this.doused || !this.breath ? 0 : 4, ritual: able ? (feel?.like === 1 ? 0.6 : 3) : 0, butterfly: wet || this.night ? 0 : 3, rainbow: this.afterRain > 0 && !wet && !this.night ? 8 : 0 });
    }
    const blows = this.breath ? 0.5 : 0;
    const w: Partial<Record<Act, number>> = { walk: 3, sit: 1.5, look: 1.2, smoke: blows, glide: this.flies ? 0.8 : 0, express: 2.4, scratch: 1, sneeze: blows, dig: 0.6, tidy: 0.5, mirror: 0.5 };
    // Quem nada toma banho na lagoa, e muito mais no calor. Congelada, não.
    if (this.sp.swims && !this.iced && !this.raining) w.bathe = c === 'heat' ? 3 : c === 'sun' ? 0.8 : 0.3;
    // Reage ao clima; mais, se ele mesmo o trouxe.
    if (feel) w.feel = (this.weather ? 9 : feel.like ? 1.4 : 0.8) * (c === 'sun' && !this.weather ? 0.5 : 1);
    if (this.fire > 0) w.cozy = 5;
    if (this.egg) w.brood = 4;
    if (this.hoard > 0) { w.count = 0.7; w.hoard = this.hoard * 0.5; }
    if (seasonal(this)) w.season = 0.9;
    if (this.has('tree')) w.shade = 1.6;
    if (this.has('rock')) w.perch = 1.4;
    if (this.scopes) w.stargaze = this.night ? 3 : 1.2;
    const toys = toysOf(this);
    if (toys.length) w.toy = BAL.toy.pull * (1 + 0.25 * (toys.length - 1)) * (c === 'heat' && toys.includes('fountain') ? 1.6 : 1);
    // De vez em quando entra em casa: para se abrigar do que detesta, ou sem motivo nenhum.
    if (this.den && this.doorWait <= 0) w[feel && feel.like < 0 ? 'shelter' : 'inside'] = BAL.room.pull;
    return this.draw(this.fresh(w));
  }
  /** O gosto de cada um, e sem repetir a última, para o dia variar. */
  private fresh(w: Partial<Record<Act, number>>): Partial<Record<Act, number>> {
    for (const [k, m] of Object.entries(this.temper.likes)) if (w[k as Act]) w[k as Act]! *= m;
    if (w[this.lastIdle]) w[this.lastIdle] = 0;
    return w;
  }
  private draw(w: Partial<Record<Act, number>>): Act {
    const list = Object.entries(w) as [Act, number][];
    let r = this.rnd() * list.reduce((a, [, v]) => a + v, 0);
    return list.find(([, v]) => (r -= v) < 0)?.[0] ?? 'walk';
  }
  /** No foco, só fome, sede e sono tiram ele do livro. Esquecido no foco, reclama de vez em quando. */
  duringFocus(): Act {
    if (this.needs.energy < BAL.low.energy) return 'sleep';
    if (this.needs.water < BAL.low.water) return 'drink';
    if (this.needs.food < BAL.low.food) return 'snack';
    return this.nagWait <= 0 ? 'nag' : 'read';
  }

  // ---------- troca de ações ----------

  /** Larga o que estiver fazendo, se der. Devolve falso quando ele precisa terminar antes. */
  private interrupt(): boolean {
    if (!this.casual) return false;
    this.leave();
    return true;
  }
  /** Larga a ação atual com calma: pousa, se levanta, e só então vai para a próxima. */
  leave(): void {
    if (this.y > 0) this.begin('land');
    else if (this.asleep) this.begin('stretch');
    else this.finish();
  }
  /** Fim de uma ação. Decide o que vem agora; `then` é a continuação natural dela. */
  finish(then: Act = 'rest'): void {
    if (this.mouse) this.mouse.fled = true;
    if (this.patience.fury) return this.begin('scorch');
    // Nunca deixa comida nem moeda para trás.
    if (this.meat) { const own = this.byUser; this.begin('meat'); this.byUser = own; return; }
    const must = this.must.find((a) => !this.focus || !['grow', 'lay'].includes(a));
    if (must) { this.must.splice(this.must.indexOf(must), 1); return this.begin(must); }
    if (this.drops.length) return this.begin('coins');
    if (this.queue) { const r = this.queue; this.queue = null; return this.serve(r); }
    this.begin(this.focus ? this.duringFocus() : then);
  }
  private serve(r: Req): void {
    // O que se faz lá fora espera ele sair de casa.
    if (this.where === 'home' && !HOME.has(ACT_OF[r])) { this.queue = r; return this.begin('exit'); }
    const level = r === 'pet' ? 100 : this.needs[NEED_OF[r]], gain = r === 'pet' || level < BAL.full;
    this.begin(ACT_OF[r]);
    this.thank(level);
    this.serving = r;
    this.byUser = true;
    this.noGain = !gain;
    if (r === 'feed') {
      const side = this.x > Math.min(this.middle, this.bank - 40) ? -1 : 1;
      this.meat = { x: clamp(this.x + side * (this.reach + 20), 12, this.bank), y: 70, z: this.z, vx: 0, vy: 0, prep: '' };
    }
    if (r === 'play') this.throwBall();
  }
  /** De que lado da porta uma ação acontece. Um móvel se usa lá dentro; um objeto do quintal, lá fora. */
  private side(act: Act): Place {
    if (act === 'toy') { const it = this.chose && this.aim ? itemById(this.aim.id) : null; return it ? (isRoom(it) && this.den ? 'home' : 'yard') : this.where; }
    return this.where === 'home' && !HOME.has(act) ? 'yard' : this.where;
  }
  begin(act: Act): void {
    // Ninguém faz nada de chão no ar, venha o pedido de onde vier: primeiro pousa.
    if (this.y > 0.5 && !AIR.has(act)) { this.must.unshift(act); act = 'land'; }
    // Fora do banho, ninguém fica na água: primeiro sai para a margem.
    else if (this.y <= 0.5 && this.x > this.dry + 2 && !WET.has(act)) { this.must.unshift(act); act = 'walk'; this.out = true; }
    else if (this.y <= 0.5 && this.side(act) !== this.where) { this.must.unshift(act); act = this.where === 'home' ? 'exit' : 'inside'; }
    this.crossing = null;
    this.act = act;
    this.t = 0;
    this.step = 0;
    this.count = 0;
    this.byUser = false;
    this.noGain = false;
    this.serving = null;
    const [a, b] = BAL.rest;
    if (act === 'rest') { this.wait = a + this.rnd() * (b - a); this.still = nextStill(this); }
    // O que se faz com um objeto precisa de um: o que você pediu, ou um sorteado.
    const kind = ({ shade: 'tree', perch: 'rock', stargaze: 'telescope' } as Partial<Record<Act, string>>)[act];
    if (kind && !(this.chose && this.aim?.id === kind)) this.aim = pick(this.yard.filter((o) => o.id === kind), this.rnd) ?? null;
    if (kind) this.chose = false;
    this.tz = clamp(this.laneOf(act), 0, BAL.world.deep);
    if (act === 'walk' || act === 'glide') this.target = this.out ? this.dry - 4 : this.somewhere();
    // Alguns passeios são para o fundo, ou de lá para a frente, e não para o lado.
    if (act === 'walk' && !this.out && this.rnd() < BAL.world.inward) {
      this.target = clamp(this.x + (this.rnd() - 0.5) * 16, 20, this.dry);
      this.tz = this.z < BAL.world.deep / 2 ? BAL.world.deep - 2 - this.rnd() * 8 : 2 + this.rnd() * 8;
    }
    this.out = false;
    if (act === 'graze') this.tuft = this.ripeTuft;
    if (act === 'unearth') { this.target = this.somewhere(); this.tz = openLane(this, this.target, 3 + this.rnd() * (BAL.world.deep - 8)); }
    if (act === 'hunt') {
      // Vem sempre pela esquerda da vista: do outro lado pode estar a lagoa.
      this.mouse = { x: this.view.x0 - 8, y: 0, z: this.z, vx: BAL.speed.mouse, vy: 0, fled: false };
    }
    if (act === 'snack') {
      // Lanche guardado: sai de trás do livro, já pronto.
      this.act = 'meat';
      this.meat = { x: clamp(this.x + this.facing * this.reach, 10, this.bank), y: 10, z: this.z, vx: 0, vy: 0, prep: this.variant.meal ? 'roast' : '' };
    }
    if (act === 'ball' && !this.ball) this.throwBall();
    // Sem pedido, escolhe um, de preferência outro que não o da última vez.
    if (act === 'toy' && !this.chose) { const all = toysOf(this), other = all.filter((i) => i !== this.toy); this.toy = pick(other.length ? other : all, this.rnd) ?? ''; this.aim = pick(this.around.filter((o) => o.id === this.toy), this.rnd) ?? null; }
    if (act === 'toy') this.chose = false;
    if (act === 'feel') { this.feeling = this.climate; this.target = this.somewhere(); }
    if (act === 'butterfly') this.bug = { x: this.x < this.middle ? this.view.x1 + 6 : this.view.x0 - 6, y: 44, t: 0 };
    if (act === 'coins' && !this.drops.length) {
      const [a, b] = BAL.coins.drop, n = a + Math.floor(this.rnd() * (b - a + 1));
      this.coinWait = BAL.coins.every;
      // Caem à vista, espalhadas também para o fundo.
      const from = Math.min(Math.max(20, this.view.x0 + 14), this.bank - 80), wide = Math.min(this.bank - 4, this.view.x1 - 14) - from;
      for (let i = 0; i < n; i++) this.drops.push({ x: from + ((i + this.rnd() * 0.8) / n) * Math.max(60, wide), y: 50 + i * 16, z: 2 + this.rnd() * (BAL.world.deep - 4), vx: 0, vy: 0 });
    }
  }
  /** Um lugar a pelo menos 30 px, para não ficar dando passinhos. */
  somewhere(): number {
    // Passeia por perto: o quintal é grande, e ele não passa o dia andando.
    const far = BAL.world.near, to = clamp(24 + this.rnd() * (this.dry - 24), this.x - far, this.x + far);
    if (Math.abs(to - this.x) >= 30) return to;
    const dir = this.x < this.width / 2 ? 1 : -1;
    // Passeando, não entra na lagoa.
    return clamp(this.x + dir * (30 + this.rnd() * 40), 20, this.dry);
  }
  hold(pose: Pose, s: number, then: Act = 'rest'): void { this.pose = pose; if (this.t > s) this.finish(then); }
  /** Vai andando até um lugar e, ao chegar, passa para a etapa 1. */
  settle(to: number, facing: 1 | -1, dt: number, speed: number = BAL.speed.walk): void {
    this.pose = 'walk';
    const there = this.go(to, speed, dt);
    if (this.v > BAL.speed.walk * 1.5 + 1) this.pose = 'run';
    if (there) { this.step = 1; this.t = 0; if (facing !== this.facing) { this.facing = facing; this.v = 0; } }
  }

  // ---------- apoio ----------

  /** Registra um cuidado: zera a carência e deixa um bom humor. */
  cared(): void { this.sinceCare = 0; this.neglect = 0; }
  please(): void { this.joyT = Math.min(BAL.joyMax, this.joyT + BAL.joy); this.cheerUp(BAL.spirit.lift); this.irked = Math.max(0, this.irked - BAL.spirit.soothe); }
  /** Um empurrão no humor, já com o jeito de cada um. */
  cheerUp(v: number): void { this.spirit = clamp(this.spirit + v, 0, 100); }
  /** Para onde o humor caminha agora. */
  get spiritGoal(): number {
    const b = BAL.spirit, n = this.needs, w = this.temper.cares, sum = w.food + w.water + w.energy + w.fun;
    const needs = (n.food * w.food + n.water * w.water + n.energy * w.energy + n.fun * w.fun) / sum;
    let goal = needs * (1 - b.love) + this.love * b.love - (this.patience.stress * b.stress) / this.temper.patience;
    if (this.joyT > 0) goal += b.joy;
    if (this.prideT > 0) goal += b.pride;
    // O clima de cada elemento: o que ele ama alegra; o que detesta abate, e pesa mais quanto mais dura.
    const c = this.climate, like = c ? this.variant.feels[c].like : 0;
    if (like > 0) goal += b.liked;
    goal -= (this.irked / 3600) * b.hated;
    return clamp(goal, 0, 100);
  }
  /** O que mais pesa no humor agora, para a ficha: o que alegra e o que abate. */
  get spiritWhy(): { up: Why[]; down: Why[] } {
    const c = this.climate, like = c ? this.variant.feels[c].like : 0, up: Why[] = [], down: Why[] = [];
    if (this.love > 60) up.push('love');
    if (this.joyT > 0) up.push('joy');
    if (this.prideT > 0) up.push('pride');
    if (like > 0) up.push('climate');
    for (const k of ['food', 'water', 'energy', 'fun'] as const) if (this.needs[k] < BAL.low[k]) down.push(k);
    // O incômodo do clima demora a passar, mesmo depois que o tempo muda.
    if (like < 0 || this.irked > 900) down.push('climate');
    if (this.patience.stress > 30) down.push('stress');
    return { up, down };
  }
  private lift(dt: number): void {
    const k = Math.min(1, (dt * this.temper.swing) / BAL.spirit.tau);
    this.spirit = clamp(this.spirit + (this.spiritGoal - this.spirit) * k, 0, 100);
  }
  add(k: Need, v: number): void {
    this.needs[k] = clamp(this.needs[k] + v, 0, 100);
    if (this.needs[k] < BAL.fullReset) this.patience.extra[k] = 0;
  }
  addLove(v: number): void { this.love = clamp(this.love + v, 0, 100); }
  private decay(dt: number): void {
    const h = dt / 3600, m = this.temper, d = BAL.decay;
    const rate: Needs = { food: d.food * m.food, water: d.water, energy: d.energy * m.energy, fun: d.fun * m.fun };
    for (const k of KEYS) if (!(this.asleep && k === 'energy')) this.add(k, -rate[k] * h * (this.asleep ? 0.4 : 1));
    this.addLove(-BAL.loveDecay * h);
  }
  private stroke(part: Part): Verdict {
    const p = this.patience;
    p.pets++;
    if (p.pets > BAL.pets + 0.5) { this.bother(BAL.stress.overPet); return 'tooMuch'; }
    const top = this.asleep ? 20 : this.top;
    // Os corações saem de onde a mão está; onde ele não gosta, não saem.
    const at = { head: 0.8, belly: 0.1, back: -0.3, tail: -1.1 }[part] * this.reach * this.facing, reply = answer(this, part);
    if (this.asleep || part !== this.temper.touch.worst) for (let i = 0; i < 3; i++) this.emit('heart', this.x + at + (i - 1) * 9, top * (part === 'head' ? 1 : 0.7) + (i % 2) * 5);
    this.sulkT = Math.max(0, this.sulkT - 15);
    if (p.pets <= 1.2) this.please();
    // Dormindo, só se ajeita, sem acordar.
    if (this.asleep) { this.addLove(BAL.careLove.petAsleep); this.react = { kind: 'wag', t: 1.4 }; return 'ok'; }
    this.addLove(BAL.careLove.pet / p.pets);
    this.add('fun', 6 / p.pets);
    p.stress = Math.max(0, p.stress - 6);
    // Um carinho não interrompe uma refeição, uma leitura nem um voo.
    if (['rest', 'walk', 'sit', 'look', 'express', 'lick', 'come', 'scratch', 'mirror', 'count', 'host', 'pet'].includes(this.act)) { this.begin('pet'); this.reply = reply; this.pose = reply[0][0]; }
    return 'ok';
  }
  /** Ele se irrita um pouco e mostra, sem largar o que está fazendo. */
  bother(v: number): void {
    const p = this.patience;
    p.annoy(v, this.temper.patience);
    this.react = { kind: p.stress >= BAL.stress.angry ? 'angry' : 'glare', t: 1.6 };
    if (p.stress >= BAL.stress.huff) this.puff();
    if (p.fury && this.casual) this.leave();
  }
  reward(k: 'food' | 'water', love: number, then: Act): void {
    if (!this.noGain) this.add(k, this.byUser ? BAL.care[k] : BAL.alone[k]);
    if (this.byUser && !this.noGain) { this.addLove(love); this.please(); this.burst('heart', 2); }
    this.finish(then);
  }
  /** Segura a bolinha durante a brincadeira, se a mão estiver sobre ela. `y` é a altura na tela, com a fileira. */
  holdBall(x: number, y: number, first = false): boolean {
    const b = this.ball;
    if (!b || this.act !== 'ball' || (this.step !== 0 && this.step !== 3) || (first ? Math.hypot(x - b.x, y - b.y - b.z - 5) > 12 : !this.ballHeld)) return false;
    this.ballHeld = true;
    b.x = clamp(x, 8, this.bank);
    b.y = clamp(y - b.z, 0, 80);
    b.vx = b.vy = b.vz = 0;
    return true;
  }
  /** Solta com a velocidade do gesto: para os lados, para cima, e um pouco para o fundo ou para a frente. */
  flingBall(vx: number, vy: number): void {
    if (!this.ballHeld) return;
    this.ballHeld = false;
    if (!this.ball) return;
    Object.assign(this.ball, { vx: clamp(vx, -140, 140), vy: clamp(vy * 0.7, -30, 95), vz: clamp(vy * 0.18, -22, 22) });
    this.step = this.t = 0;
  }
  /** Está trazendo a bolinha na boca? */
  get carrying(): boolean { return this.act === 'ball' && this.step === 2 && !!this.ball; }
  /** Fim da brincadeira: o que ela rende é igual para todos, tragam a bolinha ou não. */
  played(): void {
    this.add('energy', -2);
    if (!this.noGain) this.add('fun', this.byUser ? BAL.care.fun : BAL.alone.fun);
    if (this.byUser) { if (!this.noGain) { this.addLove(BAL.careLove.play); this.please(); } this.burst('heart', 3); }
  }
  throwBall(at?: number): void {
    if (this.act === 'ball' && this.step !== 1) this.step = 0;
    const b = this.ball ?? { x: this.x + this.facing * 8, y: 60, z: this.z, vx: 0, vy: 0 };
    const { x0, x1 } = this.view, to = clamp(at ?? (b.x > this.middle ? x0 + 30 : x1 - 30), Math.max(14, this.x - 100), Math.min(this.bank, this.x + 100));
    this.ball = { ...b, vx: clamp((to - b.x) * 0.8, -110, 110), vy: 70 };
  }
  private moveThings(dt: number): void {
    const m = this.mouse, run = BAL.speed.mouse;
    if (m) {
      if (m.fled) {
        // Foge pela esquerda: do outro lado, só há a lagoa.
        m.vx = -run * 2;
        if (m.x < Math.max(-10, this.view.x0 - 10) || m.x > this.width + 10) this.mouse = null;
      } else {
        if ((m.x < this.view.x0 + 10 && m.vx < 0) || (m.x > this.bank && m.vx > 0)) m.vx *= -1;
        // Depois do susto, volta à corrida normal.
        m.vx += (Math.sign(m.vx) * run - m.vx) * Math.min(1, dt * 1.5);
      }
      m.x += m.vx * dt;
    }
    if (this.act !== 'ball') this.ballHeld = false;
    for (const b of [this.ball, this.meat, ...this.drops]) if (b && !(b === this.ball && (this.ballHeld || this.carrying))) this.fall(b, dt);
  }
  private fall(b: Body, dt: number): void {
    if (b.y > 0 || b.vy !== 0) b.vy -= BAL.gravity * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.vz) { b.z = clamp(b.z + b.vz * dt, 0, BAL.world.deep); b.vz *= Math.exp(-(b.y > 0 ? 0.6 : 3) * dt); }
    if (b.y <= 0) {
      b.y = 0;
      b.vy = b.vy < -22 ? -b.vy * 0.55 : 0;
      b.vx *= b.vy ? 0.75 : Math.exp(-2.2 * dt);
      if (Math.abs(b.vx) < 1) b.vx = 0;
    }
    if (b.x < 8 || b.x > this.bank) { b.x = clamp(b.x, 8, this.bank); b.vx *= -0.7; }
  }
  /** Anda até lá, acelerando na saída e freando na chegada. */
  go(to: number, speed: number, dt: number, near = 1.5, brake = true): boolean {
    // Só o banho entra na lagoa.
    to = clamp(to, 16, this.act === 'bathe' ? this.width - 16 : this.dry);
    let tz = this.tz;
    if (Math.abs(to - this.x) <= near && Math.abs(tz - this.z) <= 1.5) { this.path = []; this.pathTo = ''; return true; }
    // Andando para um lugar que não muda, contorna os objetos em vez de passar por dentro deles.
    const goal = `${Math.round(to)} ${Math.round(tz)}`;
    if (goal !== this.pathTo) { this.pathTo = goal; this.path = []; this.planned = false; }
    else if (!this.planned) { this.planned = true; if (this.y === 0 && this.act !== 'bathe') this.path = route(this, { x: to, z: tz }); }
    const end = to, close = near, total = Math.abs(to - this.x), stop = this.path[0];
    if (stop) {
      // Chegando embalado, passa um pouco do canto em vez de parar em cima dele.
      if (Math.abs(stop.x - this.x) <= 3 && Math.abs(stop.z - this.z) <= 1) this.path.shift();
      else { to = stop.x; tz = stop.z; near = 0.5; }
    }
    const d = to - this.x, far = Math.abs(d), a = BAL.speed.accel, dz = tz - this.z;
    const dir = far <= (stop ? 3 : 1.5) ? this.facing : d > 0 ? 1 : -1;
    // Com muito chão pela frente, vai no trote, e volta ao passo perto do fim.
    if (speed <= BAL.speed.walk * 1.5 && this.act !== 'bathe' && (total > BAL.world.near + 10 || (this.v > speed + 2 && total > 40))) speed = BAL.speed.trot;
    this.moved = true;
    // Correndo para o outro lado, freia antes de virar.
    if (dir !== this.facing && this.v > 10) { this.skid(dt); return false; }
    if (dir !== this.facing) { this.facing = dir; this.v = 0; }
    const was = this.v;
    this.v += clamp(speed - this.v, -a * dt, a * dt);
    // Para os lados e para o fundo ao mesmo tempo, chegando nos dois juntos. Cada direção freia por conta própria.
    const left = Math.max(far - near, 0), hurry = Math.max(this.v, BAL.speed.walk);
    // Se o alvo vem ao encontro dele, freia forte, mas nunca de uma vez.
    // Em um canto do desvio, só freia se ali vai virar, ou se ainda falta ir para o fundo: senão, passa direto.
    const after = this.path[1]?.x ?? end, corner = !!stop && (Math.abs(dz) > left || (after - to) * dir - (this.path[1] ? 0 : close) < 24);
    if ((brake && !stop) || corner) this.v = Math.min(this.v, Math.max(Math.sqrt(2 * a * left) + (corner ? 1 : 4), this.v - BAL.speed.brake * dt));
    if (left > 0) this.x += dir * Math.min(far, this.v * dt);
    // Só para o fundo: o impulso de lado se perde freando, e não de uma vez.
    else {
      this.v = Math.max(0, was - BAL.speed.brake * dt);
      this.x = clamp(this.x + this.facing * this.v * dt, 16, Math.max(this.x, this.dry));
    }
    const deep = Math.abs(dz), pace = left > 1 ? Math.min(hurry, (hurry * deep) / left) : Math.min(hurry, Math.sqrt(2 * a * deep) + 2);
    this.z += Math.sign(dz) * Math.min(deep, pace * dt);
    // Vira de costas ou de frente quando anda mais para o fundo do que para o lado, e só volta ao perfil quando isso muda de vez.
    const side = left > 0 ? this.v : 0, inward = deep > 0.5 ? pace : 0;
    if (this.y === 0 && this.act !== 'bathe') this.way = inward > side * (this.way ? 1 : 1.5) && (this.way || deep > 5) ? (dz > 0 ? 1 : -1) : 0;
    return false;
  }
  private planned = false;
  /** Freia com as patas no chão, sem parar de uma vez. */
  private skid(dt: number): void {
    this.v = Math.max(0, this.v - BAL.speed.brake * dt);
    this.x = clamp(this.x + this.facing * this.v * dt, 16, Math.max(this.x, this.dry));
  }
  /** Sobe ou desce até uma altura, acelerando na saída e freando na chegada. */
  fly(to: number, speed: number, dt: number): boolean {
    const d = to - this.y, a = BAL.speed.lift, want = Math.sign(d) * Math.min(speed, Math.sqrt(a * Math.abs(d)) + 2);
    this.rose = true;
    this.vy += clamp(want - this.vy, -a * dt, a * dt);
    const next = this.y + this.vy * dt;
    if (Math.abs(d) < 0.3 || (to - next) * d <= 0) { this.y = to; this.vy = 0; return true; }
    this.y = Math.max(0, next);
    return false;
  }
  /** Cai com o próprio peso. */
  sink(dt: number): void {
    this.rose = true;
    this.vy = Math.max(-BAL.speed.fall, this.vy - BAL.gravity * dt);
    this.y = Math.max(0, this.y + this.vy * dt);
  }
  every(s: number, dt: number, f: () => void): void {
    this.fxT += dt;
    if (this.fxT >= s) { this.fxT = 0; f(); }
  }
  emit(kind: FxKind, x: number, y: number, vx?: number, vy?: number): void {
    if (this.fx.length < 60) this.fx.push({ kind, x, y: y + this.y, z: this.z, vx, vy });
  }
  burst(kind: FxKind, n: number): void {
    for (let i = 0; i < n; i++) this.emit(kind, this.x + this.facing * 8 + (i - (n - 1) / 2) * 9, this.top + (i % 2) * 5);
  }
  puff(): void { if (this.breath) this.emit('smoke', this.x + this.facing * (this.reach + 3), this.build.mouth * this.life.size); }
  /** Sopra neste passo. Chamado a cada passo enquanto durar. */
  blow(aim: JetState['aim'], to: JetState['to'] = null): void {
    if (!this.breath) return;
    // Na chuva, do dragão de fogo só sai fumaça.
    if (this.doused) { if (this.rnd() < 0.18) this.puff(); return; }
    this.jet = { aim, to, power: this.variant.might * (this.mega ? 1.7 : 1) };
  }

  /** Os raros entre os avós do próximo filhote: quem veio antes dele, e o par, se houve. */
  private get elders(): Rare[] { const a = this.album[0]; return [a?.rare ?? null, a?.mate?.rare ?? null]; }
  // ---------- salvamento ----------

  save(): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const k of SAVED) out[k] = (this as any)[k];
    const { stress, broken, extra, pets, scorchWait, fury } = this.patience;
    out.patience = { stress, broken, extra, pets, scorchWait, fury };
    return out;
  }
  /** Restaura o que reconhecer; campo ausente ou estranho fica com o valor atual. */
  load(data: unknown): void {
    if (!data || typeof data !== 'object') return;
    const d = data as Record<string, any>, self = this as any, sp = this.sp;
    for (const k of SIMPLE) self[k] = like(self[k], d[k]);
    for (const k of KEYS) this.needs[k] = clamp(this.needs[k], 0, 100);
    this.love = clamp(this.love, 0, 100);
    this.coins = clamp(Math.floor(this.coins), 0, 1e9);
    const l = this.life;
    if (!sp.variants[l.element]) l.element = sp.first.element;
    if (!sp.tempers[l.temper]) l.temper = sp.first.temper;
    if (!sp.build[l.stage]) l.stage = 'baby';
    l.size = clamp(l.size, 0.9, 1.1);
    l.name = l.name.slice(0, 16);
    l.sex = this.sexOf(d.life?.sex);
    l.rare = rareOf(d.life);

    const body = { x: 0, y: 0, z: 6, vx: 0, vy: 0 };
    if (this.where !== 'home' || !itemById(d.decor?.den ?? '')) this.where = 'yard';
    this.z = clamp(this.z, 0, BAL.world.deep);
    this.tz = clamp(this.tz, 0, BAL.world.deep);
    this.ball = d.ball ? like(body, d.ball) : null;
    this.meat = d.meat ? { ...like(body, d.meat), prep: ['roast', 'freeze', 'toast', 'herbs', 'bone'].includes(d.meat.prep) ? d.meat.prep : d.meat.cooked ? 'roast' : '' } : null;
    this.mouse = d.mouse ? like({ ...body, fled: false }, d.mouse) : null;
    this.tufts = this.tufts.length === 3 ? this.tufts.map((h) => clamp(Number(h) || 0, 0, 1)) : [1, 1, 1];
    if (!(this.tuft >= -1 && this.tuft < 3)) this.tuft = -1;
    this.bug = d.bug ? like({ x: 0, y: 0, t: 0 }, d.bug) : null;
    this.drops = this.drops.slice(0, 8).map((b) => like(body, b));
    const known = (r: any) => !!r && !!sp.variants[r.element] && !!sp.tempers[r.temper];
    this.album = this.album.filter(known).map((r: any) => {
      const out: Relative = { ...like({ name: '', element: r.element, temper: r.temper, gen: 1, bornAt: 0, leftAt: 0 }, r), sex: this.sexOf(r.sex), rare: rareOf(r) };
      if (r.mate && typeof r.mate.name === 'string' && sp.variants[r.mate.element]) out.mate = { name: r.mate.name, element: r.mate.element, rare: rareOf(r.mate) };
      const worn = Object.entries(r.worn ?? {}).filter(([s, id]) => itemById(id as string)?.slot === s);
      if (worn.length) out.worn = Object.fromEntries(worn);
      return out;
    });
    this.egg = known(d.egg) ? { ...like({ element: d.egg.element, temper: d.egg.temper, size: 1, x: this.eggX, laidAt: this.now, bonusMin: 0, warmedAt: 0 }, d.egg), sex: this.sexOf(d.egg.sex), rare: rareOf(d.egg), mate: null } : null;
    // A parceira volta junto com o ninho, onde estava.
    if (this.egg && sp.family === 'pair' && known(d.egg.mate)) {
      const m = d.egg.mate;
      this.egg.mate = { ...like({ element: m.element, temper: m.temper, size: 1, name: '', x: this.eggX, here: false }, m), sex: this.sexOf(m.sex), rare: rareOf(m) };
    }
    // Na versão 2 o ovo ficava onde hoje está o tesouro.
    if (this.egg) this.egg.x = this.eggX;
    this.cards = this.cards.filter((c) => c && Number.isFinite(c.gen) && Number.isFinite(c.place) && Number.isFinite(c.at));
    // Antes, os enfeites eram só do pet; agora tudo o que se compra fica na casa.
    const kept = [...this.house, ...(Array.isArray(d.items) ? d.items.filter((i: string) => !this.house.includes(i)) : [])];
    this.house = kept.filter((id, i) => !!itemById(id) && kept.slice(0, i).filter((x) => x === id).length < (itemById(id)!.copies ?? 1));
    const mine = (o: any, key: 'slot' | 'spot') => Object.fromEntries(Object.entries(o ?? {}).filter(([s, id]) => this.owns(id as string) && itemById(id as string)?.[key] === s));
    this.worn = mine(d.worn, 'slot');
    this.decor = mine(d.decor, 'spot');
    // A lagoa também era um lugar marcado, e agora é do quintal.
    delete this.decor.pond;
    this.yard = [];
    this.aim = null;
    if (Array.isArray(d.yard)) {
      for (const o of d.yard) {
        const it = itemById(o?.id);
        if (!it || !isYard(it) || this.spare(it.id) < 0 || !Number.isFinite(o.x) || !Number.isFinite(o.z)) continue;
        // Se o lugar deixou de servir, vai para o mais próximo.
        this.place(it.id, { x: o.x, z: o.z });
      }
    // Antes, a casa tinha lugares marcados: cada item em uso vai para onde ficava.
    } else for (const id of Object.values(d.decor ?? {})) if (typeof id === 'string' && this.owns(id) && isYard(itemById(id)!)) this.place(id, usual(this, itemById(id)!));
    this.room = [];
    if (this.den && Array.isArray(d.room)) for (const o of d.room) { const it = itemById(o?.id); if (it && isRoom(it) && Number.isFinite(o.x) && Number.isFinite(o.z)) this.place(it.id, { x: o.x, z: o.z }); }
    this.focus = d.focus && Number.isFinite(d.focus.start) && (d.focus.end === 0 || (d.focus.end > d.focus.start && d.focus.end - d.focus.start < DAY)) ? { ...like({ start: 0, end: 0 }, d.focus), end: 0 } : null;
    // O antigo modo quieto virou um foco sem hora para acabar.
    if (d.quiet === true && !this.focus) this.focus = { start: this.now, end: 0 };
    // Salvo antes de haver reclamação: conta a partir de quando o foco começou.
    if (this.focus && typeof d.nagWait !== 'number') this.nagWait = Math.max(0, BAL.focusForget - (this.now - this.focus.start) / 1000);
    this.weather = ['sun', 'heat', 'snow', 'rain', 'bloom'].includes(d.weather?.kind) && d.weather.t > 0 ? { ...like({ t: 0, age: 0, x: this.x }, d.weather), kind: d.weather.kind } : null;
    if (this.weather) this.weather.t = Math.min(this.weather.t, BAL.weatherFor * 2);
    this.cloud = ['snow', 'rain'].includes(d.cloud?.kind) ? { ...like({ x: this.x, size: 0, want: 0 }, d.cloud), kind: d.cloud.kind } : null;
    this.lit = ['fire', 'crystal', 'glow'].includes(d.lit) ? d.lit : this.variant.night ?? 'fire';
    this.mark = d.mark && ['flame', 'frost', 'dust', 'zap'].includes(d.mark.kind) ? { ...like({ x: 0, z: 6, t: 0 }, d.mark), kind: d.mark.kind } : null;
    this.feeling = CLIMATES.includes(d.feeling) ? d.feeling : null;
    this.pack = clamp(this.pack, 0, 1);
    this.wet = clamp(this.wet, 0, 1);
    this.puffy = d.puffy ? like({ to: 1, t: 0 }, d.puffy) : null;
    this.queue = REQS.includes(d.queue) ? d.queue : null;
    this.serving = REQS.includes(d.serving) ? d.serving : null;
    this.must = Array.isArray(d.must) ? d.must.filter((a: Act) => ['grow', 'lay', 'farewell', 'treat', 'sigh'].includes(a)) : [];
    this.lastIdle = d.lastIdle in RUN ? d.lastIdle : 'rest';
    this.facing = d.facing === -1 ? -1 : 1;
    if (d.patience) {
      const p = this.patience;
      Object.assign(p, like({ stress: 0, broken: p.broken, pets: 0, scorchWait: 0, fury: false }, d.patience));
      p.stress = clamp(p.stress, 0, 100);
      for (const r of REQS) p.broken[r] = clamp(p.broken[r], 0, BAL.broken[1]);
      p.extra = Object.fromEntries(Object.entries(d.patience.extra ?? {}).filter(([, v]) => typeof v === 'number')) as Record<string, number>;
    }
    // Ninguém continua no colo depois de fechar a janela.
    if (d.act === 'held') this.begin(this.y > 0 ? 'land' : 'rest');
    else if (d.act in RUN) { this.act = d.act; if (typeof d.pose === 'string') this.pose = d.pose as Pose; }
    else this.begin('rest');
    this.stamps = Object.fromEntries(Object.entries(d.stamps ?? {}).filter(([id, at]) => isStamp(sp, id) && Number.isFinite(at))) as Record<string, number>;
    if (!d.stamps) this.remember();
    this.wasReady = this.eggReady;
    // No ovo só fica quem tem ovo.
    if (this.unborn && !this.egg) this.unborn = false;
    if (this.unborn && this.act !== 'hatch') this.begin('unborn');
  }
  /** O sexo salvo, se fizer sentido para a espécie; quem precisa de par e não tinha, ganha um sorteio. */
  private sexOf(v: unknown): Life['sex'] {
    if (this.sp.family !== 'pair') return null;
    return SEXES.includes(v as 'm') ? (v as 'm' | 'f') : anySex(this.sp, this.rnd);
  }
}

/** Campos que voltam só conferindo o tipo. Os de `SAVED` a mais têm regra própria em `load`. */
const SIMPLE = [
  'where', 'doorWait', 'needs', 'love', 'coins', 'now', 'skew', 'life', 'x', 'y', 't', 'step', 'sinceCare', 'sulkT', 'prideT', 'joyT', 'neglect', 'fire', 'ashes',
  'wait', 'target', 'unborn', 'z', 'tz', 'readAt', 'nagWait', 'spirit', 'byUser', 'noGain', 'count', 'coinWait', 'sceneWait', 'fireWait', 'afterRain', 'soaked', 'treatWait', 'treat', 'mega', 'powerWait', 'irked', 'boltWait', 'pack', 'wet', 'iced', 'thawed', 'flushT', 'rainbowT',
  'sincePause', 'cardAt', 'traveler', 'album', 'cards', 'stampsSeen', 'house', 'purse', 'drops', 'tufts', 'tuft',
];
const SAVED = [...SIMPLE, 'facing', 'pose', 'act', 'queue', 'serving', 'mouse', 'ball', 'meat', 'bug', 'egg', 'worn', 'decor', 'yard', 'room', 'stamps', 'focus', 'weather', 'cloud', 'lit', 'mark', 'feeling', 'puffy', 'must', 'lastIdle'];
/** Copia só valores do mesmo tipo do modelo; números precisam ser finitos. */
/** O raro salvo, se for um que o jogo conhece. Quem nasceu antes de haver raros não é nenhum. */
const rareOf = (o: any): Rare => (RARES.includes(o?.rare) ? o.rare : null);
function like(model: any, v: any): any {
  if (typeof model === 'number') return Number.isFinite(v) ? v : model;
  if (Array.isArray(model)) return Array.isArray(v) ? v : model;
  if (model && typeof model === 'object') return Object.fromEntries(Object.entries(model).map(([k, m]) => [k, like(m, v?.[k])]));
  return typeof v === typeof model ? v : model;
}
