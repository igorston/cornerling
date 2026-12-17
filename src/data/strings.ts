import type { Event } from '../core/pet';
import type { Mood } from '../core/mood';
import type { Req, Verdict } from '../core/requests';
import type { Season } from './calendar';

/**
 * Textos da interface. O pet nunca fala: `did`, `events` e `mood` são a interface narrando para leitores de tela.
 * O que é próprio de uma espécie (nomes de variações, idades, truques) fica em `src/species/`.
 */
export const TXT = {
  float: 'Soltar a janelinha',
  hint: 'Ela fica sempre visível, por cima dos outros programas. Clicar na página também solta.',
  away: 'Seu pet está na janelinha. Pode minimizar esta aba, mas não a feche.',
  noPip: 'Este navegador não abriu a janelinha sempre visível. Seu pet continua aqui na página.',
  crash: 'Não foi possível desenhar o pet neste navegador. Tente abrir no Edge ou no Chrome atualizado.',
  noSave: 'O navegador não está guardando os dados. Use a cópia de segurança, em Ajustes.',
  other: 'Seu pet já está aberto em outra aba ou janela.',
  takeOver: 'Cuidar dele aqui',
  toolbar: 'Cuidar do pet',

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
  held: 'Você pegou ele no colo.',
  dropped: 'Você soltou ele.',
  called: 'Ele está vindo.',
  events: {
    scorch: 'Ele perdeu a paciência e soprou na barra. Os botões vão se recuperar aos poucos.', healed: 'A barra se recuperou.', grew: 'Ele cresceu!',
    egg: 'Há um ovo na cena.', ready: 'O ovo está pronto para abrir. Use o botão Abrir o ovo.', hatched: 'O filhote nasceu!', left: 'O adulto voou para o horizonte. Dê um nome ao filhote em Ajustes.',
    fire: 'Ele acendeu uma fogueira.', weather: 'O sopro dele mudou o tempo.', pause: 'Ele se espreguiça e vai beber água.', coin: 'Ele juntou todas as moedas.',
    rainbow: 'Apareceu um arco-íris.', visit: 'Chegou uma visita.', gift: 'A visita deixou uma moeda.', focusOn: 'Ele abriu um livro e começou a ler.', focusDone: 'O período de foco terminou.',
    learned: 'Ele aprendeu o truque!', tried: 'Ele está aprendendo o truque.',
  } as Record<Event, string>,
  mood: {
    happy: 'feliz', calm: 'tranquilo', playful: 'brincalhão', needy: 'carente', bored: 'entediado', hungry: 'com fome', thirsty: 'com sede',
    sleepy: 'com sono', nervous: 'nervoso', furious: 'furioso', sulky: 'emburrado', proud: 'orgulhoso',
  } as Record<Mood, string>,

  screens: { together: 'Juntos', shop: 'Lojinha', album: 'Álbum', settings: 'Ajustes' },
  back: 'Voltar',
  close: 'Fechar',
  name: 'Nome',
  swap: 'Pet na janelinha',
  prefs: {
    pinned: 'Barra sempre visível', big: 'Texto e botões maiores', calm: 'Menos movimento', keys: 'Atalhos de teclado (1 a 6, F, M e setas)',
    pause: 'Pausa para se espreguiçar', pauseOff: 'Desligada', pauseMin: (n: number) => `A cada ${n} min`,
  },
  sky: {
    label: 'Tempo lá fora', off: 'Imaginário, sem internet',
    note: 'Ao escolher uma cidade, o jogo passa a consultar o tempo dela uma vez por hora pela internet. Só a localização aproximada da cidade é enviada. No trabalho, confirme antes com a TI. Dados:',
  },
  backup: 'Cópia de segurança',
  save: 'Baixar cópia',
  load: 'Abrir cópia',
  loadAsk: (name: string) => `Trocar os pets atuais pelos da cópia${name ? ` (${name})` : ''}? Os atuais serão perdidos.`,
  loadYes: 'Trocar',
  loadNo: 'Cancelar',
  loadBad: 'Este arquivo não é uma cópia válida.',
  loadDone: 'Cópia restaurada.',

  focus: {
    title: 'Foco', about: 'Ele lê um livro ao seu lado até o tempo acabar. A vela mostra quanto falta.',
    start: (n: number) => `${n} min`, stop: 'Parar', left: (n: number) => (n <= 1 ? 'Falta menos de 1 min.' : `Faltam ${n} min.`), key: 'Foco',
  },
  tricks: {
    title: 'Truques', about: 'Ele aprende errando. Três treinos bastam.', train: 'Treinar', ask: 'Pedir', later: 'Só mais velho',
    progress: (n: number, of: number) => (n >= of ? 'Ele já sabe' : `${n} de ${of} treinos`),
  },
  trained: { busy: 'Ele está ocupado agora. Tente daqui a pouco.', bored: 'Ele cansou de treinar. Dê um tempo.', young: 'Ele ainda é novo para este truque.' },
  tips: {
    drag: 'Arraste para pegar no colo. Clique no chão para chamar.',
    focus: 'Hora de se concentrar? Veja Foco, em Menu, Juntos.',
    tricks: 'Ele aprende truques. Veja em Menu, Juntos.',
  } as Record<string, string>,
  gotIt: 'Ok',

  shop: {
    treats: 'Petiscos', treatsNote: 'Um a cada meia hora.',
    wear: 'Enfeites', wearNote: 'São dele, e vão embora com ele. Os de época ficam na casa.',
    home: 'Casa', homeNote: 'Ficam para as próximas gerações.',
  },
  buy: (n: number) => `Comprar por ${n}`,
  give: (n: number) => `Dar por ${n}`,
  short: (n: number) => `Faltam ${n} moedas`,
  wear: 'Vestir',
  place: 'Colocar',
  takeOff: 'Tirar',
  treated: { short: 'Faltam moedas.', busy: 'Ele está ocupado agora. Tente daqui a pouco.', wait: 'Ele acabou de comer um petisco, e não gostou da insistência.' },
  items: {
    hat: 'Cartola', scarf: 'Cachecol', glasses: 'Óculos', mask: 'Máscara de Carnaval', bunny: 'Orelhas de coelho', straw: 'Chapéu de palha',
    propeller: 'Boné de hélice', santa: 'Gorro de Natal', party: 'Chapéu de festa',
    rug: 'Tapete', rock: 'Pedra com musgo', lantern: 'Lanterna', windmill: 'Catavento', tree: 'Árvore',
    chili: 'Pimenta', icecream: 'Sorvete', mushroom: 'Cogumelo', cheesebread: 'Pão de queijo',
  } as Record<string, string>,
  season: { carnaval: 'Carnaval', pascoa: 'Páscoa', junina: 'Festa Junina', criancas: 'Dia das Crianças', natal: 'Natal', anonovo: 'Ano-Novo' } as Record<Season, string>,

  noName: 'Sem nome',
  gen: (n: number) => `${n}ª geração`,
  age: (days: number) => (days < 1 ? 'nasceu hoje' : days < 2 ? '1 dia' : `${Math.floor(days)} dias`),
  now: 'Com você agora',
  family: 'Já partiram',
  lone: 'Quem partir aparece aqui, com notícias de vez em quando. Quanto maior a família, mais visitas.',
  cards: 'Cartões-postais',
  seen: (name: string, place: string) => `${name} foi visto ${place}.`,
  places: [
    'sobrevoando a Chapada Diamantina', 'dormindo nas dunas dos Lençóis Maranhenses', 'tomando banho nas Cataratas do Iguaçu', 'pescando no Pantanal',
    'no alto do Pico da Neblina', 'passeando por Ouro Preto', 'brincando nas ondas de Fernando de Noronha', 'comendo pão de queijo na Serra da Canastra',
    'entre as araucárias da Serra Gaúcha', 'descansando no Jalapão', 'seguindo um barco no rio Amazonas', 'tomando sol no Pão de Açúcar',
  ],
} as const;
