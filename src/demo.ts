import type { Scene } from './art/Scene';
import type { Act, Pet } from './core/pet';
import { BAL, DAY } from './data/balance';
import type { Stage } from './species/species';

/**
 * Demonstração: `Cornerling.html?demo`. Escolhe variação, idade e cena, sem ler nem gravar o pet de verdade.
 */
export function demo(pet: Pet, scene: Scene, host: HTMLElement): void {
  const days: Record<Stage, number> = { baby: 0.1, teen: 3, adult: 9 };
  /** Deixa o pet bem, sem nada pendente, e começa uma ação. */
  const ready = (act?: Act) => {
    Object.assign(pet, { needs: { food: 78, water: 78, energy: 80, fun: 78 }, traveler: true, egg: null, fire: 0, ashes: false, focus: null, boltWait: 0, sceneWait: 900 });
    pet.queue = null;
    pet.meat = null;
    pet.mouse = null;
    if (act) pet.begin(act);
  };
  const weather = (on: boolean) => {
    const kind = pet.variant.weather;
    if (!on || !kind) { pet.weather = null; return; }
    pet.weather = { kind, t: BAL.weatherFor, age: 60, x: pet.x };
    if (kind !== 'bloom') pet.cloud = { x: pet.width / 2, size: 1, want: 1, kind };
    if (kind === 'snow') pet.pack = Math.max(pet.pack, 0.7);
    if (kind === 'rain') pet.wet = Math.max(pet.wet, 0.7);
  };
  const play: Record<string, Act[]> = { snow: ['taste', 'wallow'], rain: ['awe', 'splash'], bloom: ['sniff'] };
  let turn = 0;
  const scenes: [string, () => void][] = [
    ['Soprar', () => { ready(); weather(false); pet.begin('breathe'); }],
    ['Comer', () => { ready(); pet.needs.food = 40; pet.ask('feed'); }],
    ['Acender a fogueira', () => { ready(); weather(false); scene.hour = 20; if (pet.variant.lights) pet.begin('campfire'); }],
    ['Brincar no clima', () => { ready(); weather(true); const list = play[pet.variant.weather ?? ''] ?? ['glide']; pet.begin(list[turn++ % list.length]); }],
    ['Beber do pote', () => { ready(); pet.needs.water = 40; if (pet.variant.weather === 'snow') { weather(true); pet.iced = true; pet.thawed = false; } pet.begin('drink'); }],
    ['Parar o tempo', () => { ready('sit'); weather(false); scene.hour = 12; }],
  ];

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
  select('Tipo', Object.entries(pet.sp.variants).map(([id, v]) => [id, v.name]), (v) => { pet.life.element = v; ready('sit'); weather(false); });
  select('Idade', Object.entries(pet.sp.stages) as [string, string][], (v) => { pet.life.stage = v as Stage; pet.life.bornAt = pet.now - days[v as Stage] * DAY; ready('sit'); });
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
