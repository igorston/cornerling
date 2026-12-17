/** Todos os números de ajuste. Tempos em segundos (salvo indicação), distâncias em pixels da cena, taxas por hora. */
export const BAL = {
  start: { food: 62, water: 70, energy: 85, fun: 56 },
  startLove: 60,
  /** Quanto cada necessidade cai por hora. */
  decay: { food: 30, water: 36, energy: 18, fun: 34 },
  loveDecay: 14,
  /** Abaixo disto, ele vai se cuidar sozinho. */
  low: { food: 40, water: 40, energy: 25, fun: 45 },
  /** Abaixo disto, ele demonstra. */
  show: { food: 50, water: 50, energy: 36, fun: 52 },
  /** Ganho quando ele se vira sozinho e quando você cuida. */
  alone: { food: 32, water: 32, fun: 22 },
  care: { food: 40, water: 45, fun: 35 },
  careLove: { feed: 12, water: 10, play: 14, pet: 8, petAsleep: 4 },
  sleepPerHour: 170,
  wakeAt: 90,

  /** Acima de `full` ele está satisfeito: aceita uma vez, sem ganho. A conta zera abaixo de `fullReset`. */
  full: 88,
  fullReset: 80,
  /** Paciência: o estresse vai de 0 a 100. */
  stress: { repeat: 14, refuse: 18, overPet: 11, flipSleep: 14, calmPerSec: 0.42, huff: 25, angry: 50, after: 30 },
  /** Cliques iguais mais próximos que isto contam como um só. */
  doubleClick: 0.35,
  /** Carinhos seguidos que fazem bem, e em quanto tempo cada um "passa". */
  pets: 3,
  petForget: 20,
  /** Barra estragada: cada botão se recupera entre estes tempos. */
  broken: [14, 25],
  scorchAgain: 180,
  sulk: 45,

  /** Moedas: só com tédio e sem atenção há este tempo. */
  ignoredAfter: 600,
  coinCooldown: 3600,
  coinFun: 5,
  needyAfter: 3600,
  bowlMax: 3,
  bowlRefill: 900,
  breathAgain: 1200,
  weatherFor: 180,
  campfireFor: 600,
  campfireAgain: 3600,

  speed: { walk: 14, slowWalk: 9, run: 42, pounce: 62, mouse: 36, accel: 110 },
  /** Pausa entre uma ação à toa e outra. */
  rest: [5, 14],
  gravity: 190,

  /** Idade em dias corridos, pelo relógio. */
  teenAt: 2,
  adultAt: 7,
  eggAt: 15,
  eggHours: 3,
  /** Aquecer o ovo adianta `warmMin` minutos, a cada `warmAgainMin`, até `warmMaxMin`. */
  warmAgainMin: 10,
  warmMin: 10,
  warmMaxMin: 60,
  giftCoins: 10,
  postcardDays: 5,

  /** Ausência: abaixo de `awayMin` a cena continua igual; as necessidades param em `awayFloor`. */
  awayMin: 300,
  awayFloor: 50,
  awayLoveFloor: 42,
} as const;
export const DAY = 86_400_000;
