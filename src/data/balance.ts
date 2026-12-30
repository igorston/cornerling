/**
 * Todos os números de ajuste. Tempos em segundos (salvo indicação), distâncias em pixels da cena, taxas por hora.
 * Depois de mexer, rode `npm run balance` para ver como fica uma semana de trabalho.
 */
export const BAL = {
  start: { food: 72, water: 78, energy: 85, fun: 70 },
  startLove: 60,
  /** Quanto cada necessidade cai por hora. */
  decay: { food: 24, water: 28, energy: 16, fun: 24 },
  loveDecay: 2.2,
  /** Abaixo disto, ele vai se cuidar sozinho. */
  low: { food: 38, water: 38, energy: 25, fun: 42 },
  /** Abaixo disto, ele dá sinais de vez em quando, sem mudar de humor. */
  hint: { food: 52, water: 52, energy: 40, fun: 52 },
  /** Abaixo disto, a necessidade vira o humor dele. */
  show: { food: 39, water: 39, energy: 27, fun: 44 },
  /** Ganho quando ele se vira sozinho e quando você cuida. */
  alone: { food: 36, water: 36, fun: 28 },
  care: { food: 42, water: 45, fun: 38 },
  careLove: { feed: 12, water: 10, play: 14, pet: 8, petAsleep: 4 },
  /** Bom humor que cada cuidado deixa, e o máximo acumulado. */
  joy: 7200,
  joyMax: 14400,
  sleepPerHour: 170,
  wakeAt: 90,

  /** Acima de `full` ele está satisfeito: aceita uma vez, sem ganho. A conta zera abaixo de `fullReset`. */
  full: 88,
  fullReset: 80,
  /** Paciência: o estresse vai de 0 a 100. */
  stress: { repeat: 14, refuse: 18, overPet: 11, flipSleep: 14, shake: 16, calmPerSec: 0.42, huff: 25, angry: 50, after: 30 },
  /** Cliques iguais mais próximos que isto contam como um só. */
  doubleClick: 0.35,
  /** Raros, a cada nascimento: albino 1 em 40, brilhante 1 em 100. Com um pai ou avô raro, 1 em 8. */
  rare: { albino: 1 / 40, shiny: 1 / 100, kin: 1 / 8 },
  /** Afeto a partir do qual ele já conhece a sua mão, e a partir do qual confia nela. */
  bond: [35, 70],
  /** Carinhos seguidos que fazem bem, e em quanto tempo cada um "passa". */
  pets: 3,
  petForget: 20,
  /** Barra estragada: cada botão se recupera entre estes tempos. */
  broken: [14, 25],
  scorchAgain: 180,
  sulk: 45,

  /** Moedas: só com tédio e sem atenção há este tempo. */
  /** Brincar com as coisas da casa: vontade, diversão, goles da fonte, e as medidas do balanço (altura do eixo e corda). */
  toy: { pull: 2.2, fun: 6, sip: 8, swing: { pivot: 43, rope: 27 } },
  /** Álbum: moedas ao completar uma página. */
  stamps: { page: 15 },
  /** Missões do começo: moedas por missão, e a mais na última. */
  steps: { each: 2, all: 10 },
  /** Moradia: ajuda, sem anular o clima ruim. Lá dentro, o clima que ele detesta para de incomodar, e o incômodo some `ease` vezes mais rápido que o tempo, por nível. `stay` é quanto fica abrigado, em segundos, e `pull`, a vontade de entrar. */
  den: { ease: [0.6, 1.2, 2], stay: [40, 70] },
  /** Moedas. Do chão, a cada `every` segundos, com ou sem cuidado. Cada cuidado de que ele precisava (abaixo de `useful`) rende `care`, até `careMax` vezes por dia. O foco rende 1 a cada `focusPaid` minutos, até `focusMax` por dia. */
  coins: { every: 16_200, first: 600, drop: [3, 5], care: 2, careMax: 4, useful: 75, focusMax: 6 },
  coinFun: 5,
  /** Carência: tanto tempo de janela aberta sem nenhum cuidado. */
  needyAfter: 30000,
  needyLove: 25,
  /** Segundos para um tufo de capim crescer de nada até inteiro, e a altura a partir da qual ele já serve. */
  grassGrow: 9000,
  grassRipe: 0.5,

  /**
   * Humor, de 0 a 100: busca um alvo feito das necessidades (com o peso de cada uma no temperamento), do carinho e da irritação.
   * `tau`: segundos para percorrer boa parte do caminho (dividido pelo `swing` do temperamento).
   * `joy` e `pride`: o quanto os bons momentos somam ao alvo. `lift`: o empurrão de cada cuidado.
   * Clima: `liked` soma enquanto dura; o detestado tira `hated` por hora de exposição, sem limite.
   * Cada cuidado acalma `soothe` segundos desse incômodo, e o ritual, `relief`.
   * Abaixo de `gloomy`, ele fica abatido; a partir de `happy`, feliz.
   */
  spirit: { start: 70, tau: 900, love: 0.4, stress: 0.45, joy: 14, pride: 6, lift: 5, coin: 1, liked: 6, hated: 14, soothe: 2400, relief: 5400, gloomy: 32, happy: 66 },

  /** Tempo da cidade: calor quando a máxima do dia passa `above` graus do normal do mês, frio quando a mínima fica `below` abaixo. Sem o normal, `hot` e `cold` valem para a temperatura de agora. */
  heat: { above: 4, below: 4, hot: 31, cold: 13 },

  /** Cenas especiais: a primeira, e o intervalo entre elas (mínimo e o quanto pode variar). */
  firstScene: 2400,
  scene: [8400, 5400],
  weatherFor: 180,
  /** Poder do clima: o intervalo mínimo entre dois, e quanto ele aguenta um clima que detesta antes de usar. */
  powerAgain: 7200,
  powerSpread: 3600,
  endure: 900,
  markFor: 45,
  /** Neve e poças: segundos para juntar e para sumir. */
  pack: [40, 60],
  wet: [50, 90],
  /** Segurança visual: nunca dois raios com menos que isto entre eles. */
  boltAgain: 9,
  boltSpread: 14,
  campfireFor: 600,
  campfireAgain: 14400,
  campfireFrom: 17,
  afterRain: 1800,
  rainbowFor: 90,

  /** O quintal: largura e profundidade, em pixels, e a fileira de cada coisa (0 na frente, `deep` no fundo). Maior que a janelinha; quem mostra um pedaço é a câmera. */
  /** `most`: objetos na cena ao mesmo tempo, para não pesar nem poluir. `again`: quanto custa uma cópia, em relação à primeira. */
  world: { w: 420, deep: 40, grid: { x: 8, z: 4 }, most: 16, again: 0.6, lane: { den: 25, bed: 21, hoard: 15, egg: 12, fire: 12, drink: 9, mirror: 23 }, tufts: [30, 7, 34], near: 110, inward: 0.35 },
  /** Dentro da moradia: a largura de cada nível, onde fica a porta, a folga da caminha até a parede, a fileira dela e a do tesouro, e quanto demora passar a porta. `stay` é quanto ele fica lá dentro e `away`, quanto passa fora antes de entrar de novo por vontade própria, em segundos; `bad` é o mesmo, no clima que detesta. Poucas idas por dia, porque cada uma troca a cena. */
  room: { wide: [212, 268, 324], door: 36, edge: 10, bed: 22, gold: 31, cross: 0.7, most: [6, 9, 12], pull: 3, stay: [360, 620], away: [3400, 6000], bad: { stay: [480, 760], away: [1500, 2200] } },
  /** Largura e altura da caminha em cada idade: o corpo deitado cabe nela. `left` é onde ela começa. */
  bed: { left: 3, baby: [50, 16], teen: [60, 18], adult: [74, 21] },
  /** Onde fica o tesouro em cada idade: logo depois da caminha. */
  hoardAt: { baby: 68, teen: 79, adult: 94 },
  /** `trot`: o passo de quem tem mais de `world.near` pela frente. */
  speed: { trot: 28, walk: 15, slowWalk: 10, run: 45, glide: 30, pounce: 62, mouse: 36, accel: 110, brake: 275, lift: 90, fall: 38 },
  /** Pausa entre uma ação à toa e outra. */
  rest: [5, 14],
  gravity: 190,

  /** Foco: só termina quando você encerra. Cada `focusPaid` minutos valem 1 moeda, ao encerrar. Esquecido por `focusForget` segundos, ele reclama, e de novo a cada `focusNag`. */
  focusPaid: 15,
  focusForget: 7200,
  focusNag: 1200,
  treatAgain: 1800,
  mushroomFor: 240,

  /** Visitas por dia de 9 h: começa em `base` com um parente e cresce `grow` vezes a cada outro, até `max`. */
  visits: { base: 0.25, grow: 1.6, max: 3, last: 300, bye: 3.4, pairFrom: 4, pairChance: 0.35, coinChance: 0.4, travelerDay: 5 },

  /** Idade em dias corridos, pelo relógio. */
  teenAt: 2,
  adultAt: 7,
  eggAt: 15,
  eggHours: 3,
  /** Aquecer o ovo adianta `warmMin` minutos, a cada `warmAgainMin`, até `warmMaxMin`. */
  warmAgainMin: 10,
  warmMin: 10,
  warmMaxMin: 60,
  postcardDays: 5,

  /** Ausência: abaixo de `awayMin` a cena continua igual; as necessidades param em `awayFloor`. */
  awayMin: 300,
  awayFloor: 55,
  awayLove: 0.7,
  awayLoveFloor: 35,
} as const;
export const DAY = 86_400_000;
