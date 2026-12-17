import type { Mood } from '../core/mood';
import type { Needs, Pet } from '../core/pet';
import type { Req } from '../core/requests';
import type { Breath } from '../species/species';

export interface Prefs {
  pinned: boolean; big: boolean; calm: boolean; keys: boolean; pause: number;
  /** Cidade do tempo real; vazio = imaginário, sem rede. */
  city: string;
  /** Último período de foco escolhido, usado pelo atalho. */
  focus: number;
  /** Dicas já vistas. */
  seen: string[];
}
export const SCREENS = ['together', 'shop', 'album', 'settings'] as const;
export type Screen = (typeof SCREENS)[number];
export const PAUSES = [0, 30, 50, 90];

/** O que a interface mostra. Atualizado pelo laço, algumas vezes por segundo. */
export const ui = $state({
  needs: { food: 0, water: 0, energy: 0, fun: 0 } as Needs,
  mood: 'calm' as Mood,
  coins: 0,
  asleep: false,
  quiet: false,
  queue: null as Req | null,
  serving: null as Req | null,
  /** 0 = inteiro, 1 = acabou de levar o sopro. */
  hurt: { feed: 0, water: 0, play: 0, pet: 0, sleep: 0 } as Record<Req, number>,
  breath: 'flame' as Breath,
  egg: null as 'warm' | 'cold' | 'ready' | null,
  named: true,
  /** Minutos que faltam do foco, ou nulo. */
  focusLeft: null as number | null,
  /** Barra à vista. */
  open: false,
  /** Lista suspensa aberta, e a tela escolhida nela. */
  menu: false,
  screen: null as Screen | null,
  last: 'together' as Screen,
  /** Dica mostrada agora, uma única vez cada. */
  tip: '',
  say: '',
  /** A última interação foi pelo teclado? */
  byKeys: false,
  /** Muda quando algo que as telas leem direto do pet mudou. */
  rev: 0,
});
export const prefs = $state<Prefs>({ pinned: false, big: false, calm: false, keys: true, pause: 50, city: '', focus: 25, seen: [] });

/** O que a interface pode pedir ao jogo. */
export interface Actions {
  pet: Pet;
  ask(req: Req): void;
  quiet(): void;
  egg(): void;
  /** Começa um período de foco; 0 encerra. */
  focus(min: number): void;
  train(id: string): ReturnType<Pet['train']>;
  treat(id: string): ReturnType<Pet['giveTreat']>;
  /** Põe outra espécie na janelinha. */
  swap(species: string): void;
  tipSeen(): void;
  /** Guarda e redesenha depois de uma mudança feita pelas telas. */
  changed(): void;
  backup(): void;
  /** Lê uma cópia; devolve o nome do pet e a função que a aplica, ou nulo se for inválida. */
  restore(text: string): { name: string; apply: () => void } | null;
}
