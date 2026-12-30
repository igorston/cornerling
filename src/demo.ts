import type { Scene } from './art/Scene';
import { SKIES, type Sky } from './core/sky';
import { RARES, type Rare } from './core/life';
import { fit, TXT } from './data/strings';
import type { Act, Pet } from './core/pet';
import { DAY } from './data/balance';
import { SPECIES } from './species';
import type { Stage } from './species/species';

/**
 * Demonstração: `Cornerling.html?demo`. Escolhe variação, idade e cena, sem ler nem gravar o pet de verdade.
 */
export function demo(pet: Pet, scene: Scene, host: HTMLElement, setSky: (s: Sky) => void): void {
  const days: Record<Stage, number> = { baby: 0.1, teen: 3, adult: 9 };
  /** Deixa o pet bem, sem nada pendente, e começa uma ação. */
  const ready = (act?: Act) => {
    Object.assign(pet, { needs: { food: 78, water: 78, energy: 80, fun: 78 }, traveler: true, egg: null, fire: 0, ashes: false, focus: null, boltWait: 0, sceneWait: 900, powerWait: 900, mega: false, must: [] });
    pet.queue = null;
    pet.meat = null;
    pet.mouse = null;
    pet.tuft = -1;
    if (act) pet.begin(act);
  };
  const weather = (on: boolean) => { if (!on) { pet.weather = null; pet.cloud = null; } };
  // Cada espécie mostra só o que sabe fazer.
  const can = { breath: !!pet.variant.breath, power: !!pet.variant.power, night: !!pet.variant.night, fly: pet.flies };
  const all: [string, () => void, boolean?][] = [
    ['Soprar', () => ready('breathe'), can.breath],
    ['Mudar o clima', () => { weather(false); ready('ritual'); }, can.power],
    ['Reagir ao clima', () => { if (pet.climate) ready('feel'); }],
    ['Anoitecer', () => { weather(false); scene.hour = 20; ready('campfire'); }, can.night],
    ['Voar', () => ready('glide'), can.fly],
    ['Caçar', () => { ready(); pet.needs.food = 40; pet.begin('hunt'); }, pet.sp.diet === 'hunt'],
    ['Desenterrar', () => { ready(); pet.needs.food = 40; pet.begin('unearth'); }, pet.sp.diet === 'dig'],
    ['Buscar a bolinha', () => { ready(); pet.ask('play'); }, pet.sp.habits.includes('fetch')],
    ['Pastar', () => { ready(); pet.needs.food = 40; pet.tufts[1] = 1; pet.begin('graze'); }, pet.sp.diet === 'graze'],
    ['Comer', () => { ready(); pet.needs.food = 40; pet.patience.stress = 0; pet.ask('feed'); }],
    ['Beber', () => { ready(); pet.needs.water = 40; if (pet.weather?.kind === 'snow') { pet.iced = true; pet.thawed = false; } pet.begin('drink'); }],
    ['Entrar em casa', () => { ready(); pet.decor = { ...pet.decor, den: 'den-1' }; pet.begin(pet.where === 'home' ? 'exit' : 'inside'); }],
    ['Voltar ao dia', () => { weather(false); scene.hour = 12; ready('sit'); }],
  ];
  const scenes = all.filter(([, , ok]) => ok !== false);

  const box = document.createElement('section');
  box.className = 'demo';
  box.setAttribute('aria-label', 'Demonstração');
  const note = document.createElement('p');
  note.textContent = 'Demonstração: nada aqui é salvo, e o seu pet não é alterado.';
  const row = document.createElement('div');
  const select = (label: string, options: [string, string][], change: (v: string) => void) => {
    const l = document.createElement('label'), s = document.createElement('select');
    l.textContent = `${label} `;
    for (const [v, t] of options) s.add(new Option(t, v));
    s.onchange = () => change(s.value);
    l.append(s);
    row.append(l);
  };
  select('Pet', SPECIES.map((s) => [s.id, s.name]), (v) => { const u = new URL(location.href); u.searchParams.set('pet', v); location.href = u.href; });
  row.querySelector('select')!.value = pet.sp.id;
  if (Object.keys(pet.sp.variants).length > 1) select('Tipo', Object.entries(pet.sp.variants).map(([id, v]) => [id, v.name]), (v) => { pet.life.element = v; ready('sit'); weather(false); });
  select('Raro', [['', 'comum'], ...RARES.map((r): [string, string] => [r, fit(TXT.rares[r], 'm')])], (v) => { pet.life.rare = (v || null) as Rare; ready('sit'); });
  select('Idade', Object.entries(pet.sp.stages) as [string, string][], (v) => { pet.life.stage = v as Stage; pet.life.bornAt = pet.now - days[v as Stage] * DAY; ready('sit'); });
  select('Tempo lá fora', SKIES.map((s) => [s, TXT.skies[s]]), (v) => setSky(v as Sky));
  const buttons = document.createElement('div');
  for (const [text, run] of scenes) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.onclick = run;
    buttons.append(b);
  }
  box.append(note, row, buttons);
  host.after(box);
  scene.hour = 12;
  ready('sit');
}
