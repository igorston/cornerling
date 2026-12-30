import type { Part } from '../core/acts/touch';
import type { Mood } from '../core/mood';
import type { Needs, Pet } from '../core/pet';
import type { Req } from '../core/requests';
import type { Seen } from '../core/sky';
import type { Step } from '../core/steps';
import type { Reading, Source } from '../net/weather';
import { cityById } from '../data/cities';
import { fit, TXT } from '../data/strings';
import { NEWS } from '../data/news';
import type { Placed } from '../core/yard';
import type { Sex } from '../core/life';
import type { Breath } from '../species/species';
import type { CopyState } from '../window/copy';

export interface Prefs {
  pinned: boolean; big: boolean; calm: boolean; keys: boolean; plain: boolean; /** Zoom: 0 é de perto, negativo mostra mais quintal. */ zoom: number; pause: number;
  /** Cidade do tempo real; vazio = imaginário, sem rede. */
  city: string;
  /** A última resposta da cidade, com a previsão, para já abrir com o tempo dela. */
  reading: Reading | null;
  /** Dicas já vistas. */
  seen: string[];
  /** Missões do começo já cumpridas. */
  steps: string[];
  /** Ciclos de gerações, ou o mesmo pet para sempre. */
  life: Life;
  /** Quando foi feita a última cópia de segurança; 0 é nunca. */
  copied: number;
  /** A última lista de novidades que a pessoa já viu. */
  news: number;
}
export const LIVES = ['cycles', 'forever'] as const;
export type Life = (typeof LIVES)[number];
export const SCREENS = ['pet', 'shop', 'album', 'settings'] as const;
export type Screen = (typeof SCREENS)[number];
export const PAUSES = [0, 30, 50, 90];

/** O que a interface mostra. Atualizado pelo laço, algumas vezes por segundo. */
export const ui = $state({
  needs: { food: 0, water: 0, energy: 0, fun: 0 } as Needs,
  mood: 'calm' as Mood,
  coins: 0,
  asleep: false,
  queue: null as Req | null,
  serving: null as Req | null,
  /** 0 = inteiro, 1 = acabou de levar o sopro. */
  hurt: { feed: 0, water: 0, play: 0, pet: 0, sleep: 0 } as Record<Req, number>,
  breath: 'flame' as Breath,
  egg: null as 'warm' | 'cold' | 'ready' | null,
  /** Há uma pretendente esperando o clique. */
  suitor: false,
  /** Sexo do pet, para os textos (`fit`). */
  sex: null as Sex,
  named: true,
  /** O humor, de 0 a 100. */
  spirit: 70,
  /** Minutos de foco, ou nulo fora dele. */
  focusFor: null as number | null,
  /** Barra à vista. */
  open: false,
  /** Lista suspensa aberta, e a tela escolhida nela. */
  menu: false,
  /** Tela de início: menu, confirmação, escolha do animal, ovo e nascimento. Nulo durante o jogo. */
  title: null as 'menu' | 'news' | 'wipe' | 'pick' | 'egg' | 'born' | null,
  hasSave: false,
  /** Quem está salvo, em uma linha, abaixo de Continuar. */
  saveLine: '',
  canFloat: false,
  /** A cópia automática: sem suporte, desligada, ligada, ou esperando a permissão de novo. E o nome do arquivo. */
  copy: 'none' as CopyState,
  copyName: '',
  /** Figurinhas que você ainda não viu no álbum. */
  fresh: 0,
  /** Arrumando a casa? E um contador que muda quando a vista se mexe, para os botões acompanharem. */
  arrange: false,
  /** O objeto na mão não cabe onde está. */
  bad: false,
  frame: 0,
  /** O tempo que se vê agora, se ele gosta (1), detesta (-1) ou não liga, e de onde vem: da cidade, imaginário ou trazido por ele. */
  sky: 'clear' as Seen,
  skyLike: 0,
  skyFrom: 'dream' as Source | 'dream' | 'power',
  /** Vendo o quintal inteiro? */
  /** A vista está dentro da casinha, e ele tem uma? */
  inside: false,
  den: false,
  wide: false,
  /** Missão mostrada agora. */
  step: null as Step | null,
  screen: null as Screen | null,
  last: 'pet' as Screen,
  /** Dica mostrada agora, uma única vez cada. */
  tip: '',
  say: '',
  /** A última interação foi pelo teclado? */
  byKeys: false,
  /** Muda quando algo que as telas leem direto do pet mudou. */
  rev: 0,
});
export const prefs = $state<Prefs>({ pinned: false, big: false, calm: false, keys: true, plain: false, zoom: 0, pause: 50, city: '', reading: null, seen: [], steps: [], life: 'cycles', copied: 0, news: NEWS[0].n });

/** O tempo de agora por extenso: o nome, de onde vem e o que ele acha. */
export function skyLine(): string {
  const T = TXT.weather, city = cityById(prefs.city)?.name.replace(/ \(.*/, '') ?? '';
  return fit(`${T.names[ui.sky]}, ${T.from[ui.skyFrom](city)}.${ui.skyLike ? ` ${T.like[ui.skyLike]}` : ''}`, ui.sex);
}

/** "hoje, às 14:32", "12 de dezembro" ou "nenhuma". */
export function copiedLine(): string {
  if (!prefs.copied) return TXT.copy.never;
  const d = new Date(prefs.copied), now = new Date();
  if (d.toDateString() === now.toDateString()) return TXT.copy.today(d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
}

/** O que a interface pode pedir ao jogo. */
export interface Actions {
  pet: Pet;
  /** `part`: onde a mão tocou, no carinho. */
  ask(req: Req, part?: Part): void;
  egg(): void;
  /** Apresenta o pet à pretendente. */
  court(): void;
  /** Liga ou desliga o foco. */
  focus(on: boolean): void;
  /** Aproxima (+1) ou afasta (-1); 0 alterna entre perto e o quintal inteiro. */
  /** Troca a vista: do quintal para dentro da casinha, ou de volta. */
  door(): void;
  zoom(by: number): void;
  /** Entra ou sai do modo de arrumar a casa. */
  arrange(on: boolean): void;
  /** Põe um objeto na mão, em um lugar; nulo solta. */
  hold(o: Placed | null, x?: number, z?: number): void;
  /** Arrasta a partir de um lugar, pela distância do ponteiro em pixels da página. */
  dragTo(o: Placed, x: number, z: number, dx: number, dy: number): void;
  /** Solta: fica se couber, e senão volta. */
  letGo(o: Placed): boolean;
  /** Anda até o próximo lugar em que cabe. */
  nudge(o: Placed, dx: number, dz: number): boolean;
  boxOf(o: Placed): { x: number; y: number; w: number; h: number };
  /** Manda o pet brincar com uma coisa da casa que está na cena. */
  play(id: string): void;
  treat(id: string): ReturnType<Pet['giveTreat']>;
  /** Põe outra espécie na janelinha. */
  swap(species: string): void;
  /** Continua de onde parou: abre a janelinha, ou volta ao ovo que ainda não abriu. */
  resume(): void;
  /** Sai da tela de início para o jogo, na janelinha ou nesta página. */
  enter(float: boolean): void;
  nameIt(name: string): void;
  skipSteps(): void;
  /** Começa do zero com este animal, sem guardar o de agora. As opções ficam. */
  choose(species: string): void;
  /** Apaga todos os pets e ajustes e recomeça. */
  reset(): void;
  tipSeen(): void;
  /** Guarda e redesenha depois de uma mudança feita pelas telas. */
  changed(): void;
  backup(): void;
  /** Cópia automática em um arquivo: escolhe, volta a gravar ou para. Falso quando o navegador não deixa. */
  autoCopy(what: 'choose' | 'resume' | 'stop'): Promise<boolean>;
  /** Lê uma cópia; devolve o nome do pet e a função que a aplica, ou nulo se for inválida. */
  restore(text: string): { name: string; apply: () => void } | null;
}
/** O ícone de cada tela, no menu e nas abas. */
export const ICONS: Record<Screen, string> = { pet: 'card', shop: 'shop', album: 'album', settings: 'settings' };
