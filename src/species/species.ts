import type { Swap } from '../art/px';
import type { Taste } from '../core/acts/touch';
import type { Event, Pose } from '../core/pet';

/**
 * O contrato de uma espécie. Tudo o que é próprio de um pet mora em `src/species/<nome>/`:
 * os dados aqui descritos (sem Pixi, para testar sem navegador), a arte (`arts.ts`) e a montagem (`rigs.ts`).
 */
export type Stage = 'baby' | 'teen' | 'adult';
/** O que a espécie pode dizer do seu jeito: acontecimentos e o ovo (ou ninho). */
export type Said = Event | 'warmEgg' | 'openEgg' | 'warmed' | 'waiting' | 'hatching';
/** O sopro: sempre para a frente, com a cara de cada elemento. */
export type Breath = 'flame' | 'frost' | 'dust' | 'zap';
/** O tempo que o poder de cada um traz, por alguns minutos. */
export type Weather = 'sun' | 'heat' | 'snow' | 'bloom' | 'rain';
/** O que ele prepara ao anoitecer para descansar perto. */
export type Night = 'fire' | 'crystal' | 'glow';
export type Meal = 'roast' | 'freeze' | 'toast' | 'herbs';

/** Climas a que todos reagem, venham de fora ou de um poder. */
export type Climate = 'sun' | 'heat' | 'cold' | 'rain' | 'storm' | 'snow' | 'wind' | 'fog' | 'spring';
export const CLIMATES: Climate[] = ['sun', 'heat', 'cold', 'rain', 'storm', 'snow', 'wind', 'fog', 'spring'];
/** O que acompanha um gesto. `bolt` espera um raio ao longe; `hover` tira os pés do chão; `breathe` sopra. */
export type Touch = 'smoke' | 'sweat' | 'spark' | 'splash' | 'mud' | 'flake' | 'chip' | 'heart' | 'snooze' | 'breathe' | 'bolt' | 'hover';
export interface Reaction {
  /** 1 ama, 0 tanto faz, -1 detesta: quem detesta usa o próprio poder mais cedo. */
  like: 1 | 0 | -1;
  /** Onde: no lugar em que estiver, na beira da lagoa, na poça ou na flor mais próxima, ou na sombra. */
  at?: 'pond' | 'puddle' | 'flower' | 'shade';
  /** Gestos em sequência: postura, segundos e o que a acompanha. */
  steps: [Pose, number, Touch?][];
}

/**
 * Uma variação (no dragão, o elemento). Nenhum campo é opcional de propósito: ninguém fica sem a sua versão.
 * `null` declara que a espécie não tem aquela habilidade (a capivara não sopra); a ausência é escrita, nunca esquecida.
 */
export interface Variant {
  name: string;
  breath: Breath | null;
  /** Intensidade do sopro. */
  might: number;
  /** A chuva apaga o sopro? */
  needsDry: boolean;
  power: Weather | null;
  night: Night | null;
  /** Como prepara a comida com o sopro; nulo come como veio. */
  meal: Meal | null;
  feels: Record<Climate, Reaction>;
  /** Trocas de cor em relação à variação básica; valem também para imagens de IA, que usam a mesma paleta. */
  swap: Swap;
  /** Marcas naturais por cima das cores, que a espécie sabe pintar (`mark`, em `arts.ts`); lista vazia para nenhuma. */
  marks: readonly string[];
  /** As cores de quando nasce raro: albino, ou brilhante. */
  rares: Record<'albino' | 'shiny', Swap>;
}
/** Multiplicadores: queda das necessidades, paciência, e o que prefere fazer à toa. */
export interface Temper {
  name: string;
  /** A cabeça que mostra este jeito no álbum, como `head-happy`. */
  face: string;
  food: number; energy: number; fun: number; patience: number; likes: Record<string, number>;
  /** Rapidez com que o humor sobe e desce (1 = normal). */
  swing: number;
  /** Onde gosta de carinho, onde não gosta, e como agradece (`core/acts/touch.ts`). */
  touch: Taste;
  /** Os jeitos de ficar parado que são dele (`STILLS`, em `core/acts/still.ts`): pelo menos um. */
  idles: readonly string[];
  /** Peso de cada necessidade no humor, e o quanto petiscos e moedas alegram (1 = normal). */
  cares: { food: number; water: number; energy: number; fun: number; treats: number };
}
/** Um nível da moradia. `light` é a janela que se acende à noite, em pixels a partir do meio do chão dela. */
export interface Den { name: string; light: { x: number; y: number; size: number; color: number } | null; }
export interface Species {
  id: string;
  name: string;
  /** Uma frase para a escolha no começo do jogo. */
  about: string;
  stages: Record<Stage, string>;
  /** Medidas de cada idade, em pixels: onde fica a boca em relação aos pés, a altura, e até onde a boca vai com o pescoço esticado, para beber (`stretch`). */
  build: Record<Stage, { reach: number; mouth: number; tall: number; stretch: number }>;
  /** Deitado, quanto o meio do corpo fica à frente das patas, como fração de `reach`: é o que o centraliza na caminha. */
  nap: number;
  /** Tamanho do sopro em cada idade. */
  force: Record<Stage, number>;
  variants: Record<string, Variant>;
  tempers: Record<string, Temper>;
  /** Variação e temperamento do primeiro da família. */
  first: { element: string; temper: string };
  sizes: readonly number[];
  /** Voa (plana, chega e parte pelo ar) ou só anda. */
  moves: 'fly' | 'walk';
  /** Bota o ovo sozinho, ou precisa de um par para ter filhote. */
  family: 'egg' | 'pair';
  /** Com fome, caça o ratinho, pasta o capim ou desenterra um osso. */
  diet: 'hunt' | 'graze' | 'dig';
  /** Costumes próprios, que o núcleo sabe fazer; lista vazia para nenhum. `fetch`: traz a bolinha de volta. `shake`: se sacode depois da chuva. `circle`: dá voltas antes de deitar. */
  habits: readonly ('fetch' | 'shake' | 'circle')[];
  /** Leva a comida à boca com as patas (em pé), ou come do chão, baixando a cabeça. */
  holds: boolean;
  /** Toma banho na lagoa, ou só bebe e se refresca na beira. */
  swims: boolean;
  /** A arte da comida que você dá, como chega. */
  food: string;
  /** A moradia, em três níveis, da mais simples à melhor. A arte é `<id>/den-1` a `den-3`, com uma beirada `-front`. */
  dens: readonly [Den, Den, Den];
  /** Textos que mudam com a espécie (acontecimentos e o botão do ovo); o resto vem de `TXT`. */
  say: Partial<Record<Said, string>>;
  /** Onde quem partiu é visto, nos cartões-postais. */
  places: readonly string[];
}
