import type { Event, Why } from '../core/pet';
import type { Mood } from '../core/mood';
import type { Req, Verdict } from '../core/requests';
import type { Seen, Sky } from '../core/sky';
import type { Sex } from '../core/life';
import type { Climate } from '../species/species';
import type { Moment, Page } from '../core/stamps';
import type { Step } from '../core/steps';
import type { Slot, Spot } from '../core/shop';
import type { Season } from './calendar';

/** Escolhe a forma de cada marca `{ele|ela}`: a segunda para fêmea, a primeira para os outros. */
export const fit = (s: string, sex: Sex | undefined): string => s.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, m: string, f: string) => (sex === 'f' ? f : m));

/**
 * Textos da interface. Marcas `{o|a}` mudam com o sexo do pet (`fit`); quem não tem sexo fica com a primeira forma. O pet nunca fala: `did`, `events` e `mood` são a interface narrando para leitores de tela.
 * O que é próprio de uma espécie (nomes de variações, idades) fica em `src/species/`.
 */
export const TXT = {
  float: 'Soltar a janelinha',
  hint: 'Ela fica sempre visível, por cima dos outros programas. Clicar na página também solta.',
  away: 'Seu pet está na janelinha. Pode minimizar esta aba, mas não a feche.',
  noPip: 'Este navegador não abriu a janelinha sempre visível. Seu pet continua aqui na página.',
  crash: 'Não foi possível desenhar o pet neste navegador. Tente abrir no Edge ou no Chrome atualizado.',
  noSave: 'O navegador não está guardando os dados. Use a cópia de segurança, em Opções.',
  other: 'Seu pet já está aberto em outra aba ou janela.',
  takeOver: 'Cuidar {dele|dela} aqui',
  toolbar: 'Cuidar do pet',

  needs: { food: 'Comida', water: 'Água', energy: 'Energia', fun: 'Diversão' },
  spirit: 'Humor',
  /** O tempo de agora: nome curto, de onde vem e o que ele acha. */
  weather: {
    now: 'Tempo agora',
    names: { clear: 'Céu limpo', cloudy: 'Nublado', drizzle: 'Garoa', rain: 'Chuva', storm: 'Tempestade', wind: 'Vento', fog: 'Neblina', hot: 'Calor', cold: 'Frio', snow: 'Neve', spring: 'Primavera', night: 'Noite limpa' } as Record<Seen, string>,
    from: { read: (c: string) => `em ${c}`, ahead: (c: string) => `pela previsão de ${c}`, usual: (c: string) => `como de costume em ${c}`, dream: () => 'imaginário', power: () => 'trazido por {ele|ela}' },
    like: { '1': '{Ele|Ela} ama.', '-1': '{Ele|Ela} detesta.' } as Record<string, string>,
  },
  low: 'baixo',
  req: { feed: 'Alimentar', water: 'Levar para beber', play: 'Brincar', pet: 'Fazer carinho', sleep: 'Dormir' } as Record<Req, string>,
  wake: 'Acordar',
  menu: 'Menu', zoomIn: 'Ver de perto', zoomOut: 'Ver o quintal inteiro', goIn: 'Ver dentro da casinha', goOut: 'Ver o quintal',
  coins: 'Moedas',
  queued: 'na fila',
  healing: 'se recuperando',
  warmEgg: 'Aquecer o ovo',
  openEgg: 'Abrir o ovo',
  court: 'Apresentar',
  giveName: 'Dar um nome',

  did: {
    queued: '{Ele|Ela} vai atender quando terminar.', repeat: '{Ele|Ela} já ouviu e ficou impaciente.', refused: '{Ele|Ela} recusou: está satisfeit{o|a}.',
    broken: 'Este botão ainda está se recuperando.', tooMuch: 'Carinho demais: {ele|ela} se irritou.', woke: '{Ele|Ela} acordou e se espreguiça.', ignored: '', ok: '',
  } as Record<Verdict, string>,
  egg: { warmed: 'O ovo ficou mais quentinho.', waiting: 'O ovo ainda está quentinho.', hatching: 'O ovo está abrindo!' },
  held: 'Você pegou {ele|ela} no colo.',
  dropped: 'Você soltou {ele|ela}.',
  called: '{Ele|Ela} está vindo.',
  courted: 'Os dois vão se conhecer.',
  events: {
    scorch: '{Ele|Ela} perdeu a paciência e estragou a barra. Os botões vão se recuperar aos poucos.', healed: 'A barra se recuperou.', grew: '{Ele|Ela} cresceu!',
    egg: 'Há um ovo na cena.', ready: 'O ovo está pronto para abrir. Use o botão Abrir o ovo.', hatched: 'O filhote nasceu!', left: '{O adulto|A adulta} partiu rumo ao horizonte. Dê um nome ao filhote na Ficha.',
    fire: '{Ele|Ela} acendeu uma fogueira.', crystal: '{Ele|Ela} ergueu um cristal de gelo que brilha.', glow: '{Ele|Ela} fez nascer cogumelos que brilham.', weather: '{Ele|Ela} mudou o tempo.', pause: '{Ele|Ela} se espreguiça e vai beber água.', coin: '{Ele|Ela} juntou todas as moedas.',
    stamp: 'Figurinha nova no álbum.', page: 'Página do álbum completa! {Ele|Ela} ganhou moedas.',
    rainbow: 'Apareceu um arco-íris.', visit: 'Chegou uma visita.', gift: 'A visita deixou uma moeda.', focusOn: '{Ele|Ela} abriu um livro e começou a ler.', focusDone: 'O foco terminou. {Ele|Ela} ganhou moedas pela leitura.', focusLong: '{Ele|Ela} está lendo há muito tempo e olha para você: talvez seja hora de encerrar o foco.', focusOff: '{Ele|Ela} fechou o livro.',
    suitor: 'Chegou alguém de fora para {conhecê-lo|conhecê-la}. Use o botão Apresentar.', paired: 'Os dois formaram um casal.',
  } as Record<Event, string>,
  mood: {
    happy: 'feliz', calm: 'tranquil{o|a}', playful: 'brincalh{ão|ona}', needy: 'carente', bored: 'entediad{o|a}', hungry: 'com fome', thirsty: 'com sede',
    sleepy: 'com sono', nervous: 'nervos{o|a}', furious: 'furios{o|a}', sulky: 'emburrad{o|a}', proud: 'orgulhos{o|a}', gloomy: 'abatid{o|a}',
  } as Record<Mood, string>,

  screens: { pet: 'Ficha', shop: 'Lojinha', album: 'Álbum', settings: 'Opções' },
  close: 'Fechar',
  name: 'Nome',
  swap: 'Pet na janelinha',
  card: {
    portrait: 'Retrato', paid: 'Moedas hoje', paidOf: (n: number, max: number, below: number) => `${n} de ${max} cuidados já renderam. Rende quando está abaixo de ${below}%.`, up: 'Alegra', down: 'Abate', even: 'Nada pesa no humor agora.', loves: 'Ama', hates: 'Detesta',
    why: { food: 'fome', water: 'sede', energy: 'sono', fun: 'tédio', love: 'carinho', joy: 'bons momentos', pride: 'orgulho', climate: 'o clima', stress: 'irritação' } as Record<Why, string>,
    climates: { sun: 'sol', heat: 'calor', cold: 'frio', rain: 'chuva', storm: 'tempestade', snow: 'neve', wind: 'vento', fog: 'neblina', spring: 'primavera' } as Record<Climate, string>,
  },
  prefs: {
    comfort: 'Tela e conforto', company: 'Companhia', plain: 'Letra comum em títulos e botões',
    pinned: 'Barra sempre visível', big: 'Texto e botões maiores', calm: 'Menos movimento', keys: 'Atalhos de teclado (1 a 6, F, M, C, + e -, setas)',
    life: 'Vida', lives: { cycles: 'Ciclos: cresce, deixa filhote e parte', forever: 'Para sempre: fica com você' },
    pause: 'Pausa para se espreguiçar', pauseOff: 'Desligada', pauseMin: (n: number) => `A cada ${n} min`,
  },
  sky: {
    label: 'Tempo lá fora', city: 'Cidade', off: 'Imaginário, sem internet',
    note: 'Ao escolher uma cidade, o jogo passa a consultar o tempo e a temperatura dela uma vez por hora pela internet, e compara com o normal da cidade para saber se é calor ou frio fora do comum. Guarda também a previsão, para quando não houver resposta. Só a localização aproximada da cidade é enviada. No trabalho, confirme antes com a TI. Dados:',
  },
  skies: { clear: 'Céu limpo', cloudy: 'Nublado', drizzle: 'Garoa', rain: 'Chuva', storm: 'Tempestade', wind: 'Vento', fog: 'Neblina', hot: 'Calor', cold: 'Frio', snow: 'Neve' } as Record<Sky, string>,
  backup: 'Cópia de segurança',
  save: 'Baixar cópia',
  load: 'Abrir cópia',
  loadAsk: (name: string) => `Trocar os pets atuais pelos da cópia${name ? ` (${name})` : ''}? Os atuais serão perdidos.`,
  loadYes: 'Trocar',
  loadNo: 'Cancelar',
  idea: { title: 'Sugestões', link: 'Conte o que achou, no GitHub', note: 'Abre em outra aba. É preciso ter uma conta gratuita lá, e o que você escrever fica público: não inclua dados pessoais nem do trabalho.' },
  copy: {
    choose: 'Guardar também em um arquivo', note: 'O jogo atualiza sozinho um arquivo no seu computador, a cada 10 minutos. Nada é enviado. Escolha um nome novo: um arquivo que já existe é substituído.',
    on: (file: string) => `Guardando em ${file}.`, paused: (file: string) => `A cópia em ${file} está parada: o navegador precisa da sua permissão.`,
    resume: 'Voltar a guardar', stop: 'Parar', last: 'Última cópia', never: 'nenhuma', today: (time: string) => `hoje, às ${time}`,
    fail: 'O navegador não deixou. Tente na página, com a janelinha fechada, ou use Baixar cópia.', open: 'Abrir uma cópia',
  },
  loadBad: 'Este arquivo não é uma cópia válida.',
  loadDone: 'Cópia restaurada.',
  unborn: 'Um ovo, pronto para abrir. Use o botão Abrir o ovo.',
  stamps: {
    family: 'Família', pages: { ways: 'Jeitos', sky: 'Céu', moments: 'Momentos', places: 'Cartões', toys: 'Brincadeiras', rooms: 'Móveis' } as Record<Page, string>,
    next: 'Próxima página', back: 'Página anterior', total: (n: number, all: number) => `${n} de ${all} figurinhas`, fresh: 'nova', missing: 'falta encontrar', secret: '???', on: (day: string) => `Desde ${day}.`, full: 'Página completa!',
    rainbow: 'arco-íris',
    hints: { rare: 'Raridade de família.', element: 'Nasce assim, ou chega de visita.', temper: 'É de nascença, ou vem de visita.', places: 'Vem nos cartões de quem partiu.', toys: 'Deixe no quintal.', rooms: 'Deixe na casinha.', sky: 'Espere um dia assim.', spring: 'Só com o poder das asas.', rainbow: 'Às vezes, depois da chuva.' },
    seasons: { summer: ['Vaga-lumes', 'Fim de tarde de verão.'], autumn: ['Folhas secas', 'Um dia de outono.'], winter: ['Geada', 'Manhã cedo, no inverno.'], blossom: ['Flores do campo', 'Um dia de primavera.'] } as Record<string, [name: string, hint: string]>,
    moments: {
      born: ['Nasceu', 'Abra o ovo.'], teen: ['Cresceu', 'Com 2 dias de vida.'], adult: ['Adulto', 'Com 7 dias de vida.'], held: ['No colo', 'Arraste para pegar.'], fly: ['Voou', 'Ele voa quando quer.'], bath: ['Na lagoa', 'Toma banho em dias secos.'],
      hunt: ['O ratinho', 'Caça quando tem fome.'], graze: ['Capim fresco', 'Pasta quando tem fome.'], bone: ['O osso', 'Cava quando tem fome.'], visit: ['Uma visita', 'Chega sem avisar.'], play: ['Brincaram juntos', 'Com uma visita.'], nap: ['Soneca a dois', 'Com uma visita.'], focus: ['Lemos juntos', 'Fique 15 min no foco.'], light: ['Luz da noite', 'Prepara ao anoitecer.'], ritual: ['Ritual das asas', 'Muda o tempo sozinho.'],
      treasure: ['Tesouro grande', 'Junte 160 moedas.'], den: ['Casa dos sonhos', 'Moradia no nível 3.'], egg: ['O ovo', 'O adulto bota um.'], nest: ['O ninho', 'Apresente o par.'], goodbye: ['Até logo', 'O adulto parte um dia.'],
    } as Record<Moment, [name: string, hint: string]>,
  },
  arrange: {
    title: 'Arrumar a casa', how: (n: number, most: number) => `Arraste, ou use as setas. ${n} de ${most}.`, pick: 'Escolha o que colocar.', none: 'Compre algo para o quintal, na Lojinha.', noneIn: 'Compre móveis, na Lojinha.', titleIn: 'Arrumar a casinha', shelf: 'Guardados', put: 'Colocar', store: 'Guardar', done: 'Pronto',
    now: (x: number, z: number) => `Coluna ${x}, fileira ${z}.`,
    at: (x: number, xs: number, z: number, zs: number) => `Coluna ${x} de ${xs}, fileira ${z} de ${zs}.`, no: 'Não cabe aí.', edge: 'Sem lugar desse lado.', full: 'O quintal está cheio.', stored: (name: string) => `${name}: guardado.`,
  },
  title: {
    label: 'Começo', news: 'Novidades', resume: 'Continuar', again: 'Começar de novo', begin: 'Começar', options: 'Opções', here: 'Jogar nesta página', back: 'Voltar', play: 'Jogar',
    wipe: 'Seus pets, moedas, compras e álbum serão apagados quando você escolher o novo animal. As opções ficam como estão. Não dá para desfazer: se quiser guardar, baixe uma cópia antes. A cópia automática para, e o arquivo dela fica como está.', wipeYes: 'Escolher outro',
    pick: 'Quem vai nascer?', egg: 'Seu ovo está pronto!', nest: 'O ninho está pronto!', born: 'Nasceu!', name: 'Que nome {ele|ela} vai ter?',
  },
  steps: {
    title: (n: number, all: number) => `Missão ${n} de ${all}`, skip: 'Pular missões', done: (n: number) => `Missão cumprida: ${n} moedas.`, last: (n: number) => `Todas as missões cumpridas: ${n} moedas!`,
    ask: { name: 'dê um nome, na Ficha', float: 'solte a janelinha, pela página', feed: 'dê algo para comer', water: 'leve para beber água', play: 'brinque com a bolinha', pet: 'faça um carinho' } as Record<Step, string>,
  },
  reset: { button: 'Recomeçar do zero', ask: 'Apagar todos os pets, moedas, enfeites, álbum e ajustes, e recomeçar? Não dá para desfazer. Se quiser guardar, baixe uma cópia antes.', yes: 'Apagar e recomeçar', no: 'Cancelar' },

  focus: {
    button: 'Foco', begin: 'Começar o foco', stop: 'Encerrar o foco',
    since: (n: number) => (n < 1 ? 'Lendo há menos de 1 min.' : n < 60 ? `Lendo há ${Math.floor(n)} min.` : `Lendo há ${Math.floor(n / 60)} h${n % 60 >= 1 ? ` ${Math.floor(n % 60)} min` : ''}.`),
  },
  tips: {
    drag: 'Arraste para pegar no colo. Clique no chão para chamar.',
    focus: 'Hora de se concentrar? Clique no botão do livro.',
  } as Record<string, string>,
  gotIt: 'Ok',

  shop: {
    kinds: 'Categorias', purse: 'Suas moedas', yours: 'já é seu',
    treats: 'Petiscos', treatsNote: 'Um a cada 30 min', wear: 'Enfeites', home: 'Quintal', room: 'Móveis', nook: 'Cantinho',
    spots: { land: 'No quintal', pond: 'Na lagoa', floor: 'Dentro da casinha', wall: 'Na parede, dentro', den: 'Moradia', bed: 'Caminha', book: 'Livro' } as Record<Spot, string>,
    slots: { hat: 'Na cabeça', neck: 'No pescoço', eyes: 'Nos olhos' } as Record<Slot, string>,
    about: {
      chili: 'Arde muito!', icecream: 'Gela a cabeça!', mushroom: 'Muda de tamanho.', cheesebread: 'Alegra por horas.',
      den: 'Abriga do tempo ruim.', tree: 'Dá sombra para descansar.', rock: 'Para subir e olhar longe.', telescope: 'Para ver ao longe.', lantern: 'Acende à noite.', lights: 'Acende à noite.', windmill: 'Gira com o vento.', swing: 'Balança com o vento.', boat: 'Flutua na água.',
      hearth: 'Aquece o cochilo.', shelf: 'Livros para folhear.', pouf: 'Afunda e abraça.', table: 'Tem um lanchinho.', lamp: 'Acende à noite.', vase: 'Às vezes dá espirro.', basket: 'Para revirar.', cushions: 'Para rolar e dormir.', painting: 'Para admirar.', clock: 'Mostra a hora certa.',
    } as Record<string, string>,
    have: (n: number, all: number) => `Você tem ${n} de ${all}.`,
    play: 'Usar', locked: 'Depois', lockedNote: 'Cresce um nível por vez. Compre antes o anterior.', lockedRoom: 'Antes, compre uma moradia, no Cantinho.', noRoomIn: 'Sem lugar na casinha. Arrume a casa, no menu, ou compre o próximo nível.',
    noRoom: 'Sem lugar no quintal. Arrume a casa, no menu.',
    earn: 'Ganhe moedas cuidando {dele|dela} e com o foco.',
  },
  buy: 'Comprar', more: 'Mais',
  bought: 'Comprado! É para sempre.',
  inUse: 'Em uso',
  give: 'Dar',
  short: (n: number) => `Faltam ${n}`,
  wear: 'Vestir',
  place: 'Colocar',
  takeOff: 'Tirar',
  treated: { busy: '{Ele|Ela} está ocupad{o|a} agora. Tente daqui a pouco.', wait: '{Ele|Ela} acabou de comer um petisco, e não gostou da insistência.' },
  items: {
    hat: 'Cartola', scarf: 'Cachecol', glasses: 'Óculos', mask: 'Máscara de Carnaval', bunny: 'Orelhas de coelho', straw: 'Chapéu de palha',
    propeller: 'Boné de hélice', santa: 'Gorro de Natal', party: 'Chapéu de festa',
    bow: 'Laço', beret: 'Boina', crown: 'Coroa de flores', bowtie: 'Gravatinha', shades: 'Óculos escuros', cape: 'Capa',
    fence: 'Cerca florida', toadstool: 'Cogumelo gigante', lights: 'Varal de luzes', boat: 'Barquinho', swing: 'Balanço', fountain: 'Fonte', castle: 'Mini castelo', telescope: 'Telescópio',
    'bed-leaf': 'Ninho de folhas', 'bed-cushion': 'Almofadão', 'bed-cloud': 'Nuvem', 'book-blue': 'Capa azul', 'book-green': 'Capa verde', 'book-plum': 'Capa roxa', 'book-grey': 'Capa cinza',
    hearth: 'Lareira', shelf: 'Estante', pouf: 'Pufe', table: 'Mesinha', lamp: 'Luminária', vase: 'Vaso de planta', basket: 'Cesto de brinquedos', cushions: 'Almofadas', painting: 'Quadro', clock: 'Relógio de parede',
    rug: 'Tapete', rock: 'Pedra com musgo', lantern: 'Lanterna', windmill: 'Catavento', tree: 'Árvore',
    chili: 'Pimenta', icecream: 'Sorvete', mushroom: 'Cogumelo', cheesebread: 'Pão de queijo',
  } as Record<string, string>,
  season: { carnaval: 'Carnaval', pascoa: 'Páscoa', junina: 'Festa Junina', criancas: 'Dia das Crianças', natal: 'Natal', anonovo: 'Ano-Novo' } as Record<Season, string>,

  noName: 'Sem nome',
  rares: { albino: 'albin{o|a}', shiny: 'brilhante' },
  sexes: { m: 'macho', f: 'fêmea' },
  gen: (n: number) => `${n}ª geração`,
  age: (days: number) => (days < 1 ? 'nasceu hoje' : days < 2 ? '1 dia' : `${Math.floor(days)} dias`),
  family: 'Já partiram',
  lone: 'Quem partir aparece aqui, com notícias de vez em quando. Quanto maior a família, mais visitas.',
  cards: 'Cartões-postais',
  seen: (name: string, place: string) => `${name} foi vist{o|a} ${place}.`,
} as const;
