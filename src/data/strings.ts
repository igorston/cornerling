import type { Event } from '../core/pet';
import type { Mood } from '../core/mood';
import type { Req, Verdict } from '../core/requests';
import type { Season } from './calendar';
import type { Element, Stage, Temper } from './traits';

/** Textos da interface. O dragão nunca fala: `did`, `events` e `mood` são a interface narrando para leitores de tela. */
export const TXT = {
  float: 'Soltar a janelinha',
  hint: 'Ela fica sempre visível, por cima dos outros programas. Clicar na página também solta.',
  away: 'O dragão está na janelinha. Pode minimizar esta aba, mas não a feche.',
  noPip: 'Este navegador não abriu a janelinha sempre visível. O dragão continua aqui na página.',
  crash: 'Não foi possível desenhar o dragão neste navegador. Tente abrir no Edge ou no Chrome atualizado.',
  noSave: 'O navegador não está guardando os dados. Use a cópia de segurança, em Ajustes.',
  other: 'O dragão já está aberto em outra aba ou janela.',
  takeOver: 'Cuidar dele aqui',

  needs: { food: 'Comida', water: 'Água', energy: 'Energia', fun: 'Diversão' },
  low: 'baixo',
  req: { feed: 'Alimentar', water: 'Dar água', play: 'Brincar', pet: 'Fazer carinho', sleep: 'Dormir' } as Record<Req, string>,
  wake: 'Acordar',
  quiet: 'Modo quieto',
  unquiet: 'Sair do modo quieto',
  menu: 'Menu',
  coins: 'Moedas',
  queued: 'na fila',
  healing: 'se recuperando',
  warmEgg: 'Aquecer o ovo',
  openEgg: 'Abrir o ovo',
  giveName: 'Dar um nome',

  did: {
    queued: 'Ele vai atender quando terminar.', repeat: 'Ele já ouviu e ficou impaciente.', refused: 'Ele recusou: está satisfeito.',
    broken: 'Este botão ainda está se recuperando.', tooMuch: 'Carinho demais: ele se irritou.', woke: 'Ele acordou e se espreguiça.', ignored: '', ok: '',
  } as Record<Verdict, string>,
  egg: { warmed: 'O ovo ficou mais quentinho.', waiting: 'O ovo ainda está quentinho.', hatching: 'O ovo está abrindo!' },
  events: {
    scorch: 'Ele perdeu a paciência e soprou na barra. Os botões vão se recuperar aos poucos.', healed: 'A barra se recuperou.', grew: 'Ele cresceu!',
    egg: 'Há um ovo na cena.', ready: 'O ovo está pronto para abrir. Use o botão Abrir o ovo.', hatched: 'O filhote nasceu!', left: 'O adulto voou para o horizonte. Dê um nome ao filhote em Ajustes.',
    fire: 'Ele acendeu uma fogueira.', weather: 'O sopro dele mudou o tempo.', pause: 'Ele se espreguiça e vai beber água.', coin: 'Ele juntou todas as moedas.',
  } as Record<Event, string>,
  mood: {
    happy: 'feliz', calm: 'tranquilo', playful: 'brincalhão', needy: 'carente', bored: 'entediado', hungry: 'com fome', thirsty: 'com sede',
    sleepy: 'com sono', nervous: 'nervoso', furious: 'furioso', sulky: 'emburrado', proud: 'orgulhoso',
  } as Record<Mood, string>,

  element: { normal: 'Normal', fire: 'Fogo', ice: 'Gelo', earth: 'Terra', thunder: 'Trovão' } as Record<Element, string>,
  temper: { calm: 'calmo', playful: 'brincalhão', greedy: 'guloso', sleepy: 'dorminhoco', hot: 'esquentado' } as Record<Temper, string>,
  stage: { baby: 'filhote', teen: 'jovem', adult: 'adulto' } as Record<Stage, string>,

  screens: { shop: 'Lojinha', album: 'Álbum', settings: 'Ajustes' },
  back: 'Voltar',
  close: 'Fechar',
  name: 'Nome',
  prefs: {
    pinned: 'Barra sempre visível', big: 'Texto e botões maiores', calm: 'Menos movimento', keys: 'Atalhos de teclado (1 a 6 e M)',
    pause: 'Pausa para se espreguiçar', pauseOff: 'Desligada', pauseMin: (n: number) => `A cada ${n} min`,
  },
  backup: 'Cópia de segurança',
  save: 'Baixar cópia',
  load: 'Abrir cópia',
  loadAsk: (name: string) => `Trocar o dragão atual pelo da cópia${name ? ` (${name})` : ''}? O atual será perdido.`,
  loadYes: 'Trocar',
  loadNo: 'Cancelar',
  loadBad: 'Este arquivo não é uma cópia válida.',
  loadDone: 'Cópia restaurada.',

  buy: (n: number) => `Comprar por ${n}`,
  short: (n: number) => `Faltam ${n} moedas`,
  wear: 'Vestir',
  takeOff: 'Tirar',
  shopNote: 'Os enfeites são do dragão e vão embora com ele. Os de época ficam na casa.',
  items: {
    hat: 'Cartola', scarf: 'Cachecol', glasses: 'Óculos', mask: 'Máscara de Carnaval', bunny: 'Orelhas de coelho', straw: 'Chapéu de palha',
    propeller: 'Boné de hélice', santa: 'Gorro de Natal', party: 'Chapéu de festa',
  } as Record<string, string>,
  season: { carnaval: 'Carnaval', pascoa: 'Páscoa', junina: 'Festa Junina', criancas: 'Dia das Crianças', natal: 'Natal', anonovo: 'Ano-Novo' } as Record<Season, string>,

  noName: 'Sem nome',
  gen: (n: number) => `${n}ª geração`,
  age: (days: number) => (days < 1 ? 'nasceu hoje' : days < 2 ? '1 dia' : `${Math.floor(days)} dias`),
  now: 'Com você agora',
  family: 'Já partiram',
  lone: 'Os dragões que partirem aparecem aqui, com notícias de vez em quando.',
  cards: 'Cartões-postais',
  seen: (name: string, place: string) => `${name} foi visto ${place}.`,
  places: [
    'sobrevoando a Chapada Diamantina', 'dormindo nas dunas dos Lençóis Maranhenses', 'tomando banho nas Cataratas do Iguaçu', 'pescando no Pantanal',
    'no alto do Pico da Neblina', 'passeando por Ouro Preto', 'brincando nas ondas de Fernando de Noronha', 'comendo pão de queijo na Serra da Canastra',
    'entre as araucárias da Serra Gaúcha', 'descansando no Jalapão', 'seguindo um barco no rio Amazonas', 'tomando sol no Pão de Açúcar',
  ],
} as const;
