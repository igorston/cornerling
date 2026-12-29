import { Container, Sprite } from 'pixi.js';
import { coat } from '../../core/life';
import { artDef } from '../../art/manifest';
import { drape } from '../drape';
import { pieceAt } from '../hit';
import { Gait } from '../gait';
import { tex } from '../../art/textures';
import type { Mood } from '../../core/mood';
import type { Part as Touched } from '../../core/acts/touch';
import type { Pose } from '../../core/pet';
import type { Slot } from '../../core/shop';
import type { View } from '../rigs';
import type { Stage } from '../species';
import { BACK, frontOf, GROW, mouthOf, wingBox, type Face, type WingForm } from './parts';

const PARTS = ['wingR', 'tail', 'armB', 'legB', 'body', 'legF', 'neck', 'head', 'wing', 'armF'] as const;
type Part = (typeof PARTS)[number];
type Spot = [x: number, y: number, rot: number];
/** Deslocamento e giro de uma peça em relação à posição de descanso, nas medidas do filhote. */
type Tweak = Partial<Record<Part, [dx: number, dy: number, rot?: number]>>;

/** Posição de descanso das peças. A origem fica no chão, entre os pés; y negativo é para cima. */
const BASE: Record<Part, [number, number]> = {
  tail: [-7, -9], armB: [7, -19], legB: [4, -8], body: [0, -5], legF: [-3, -8], neck: [3, -22], head: [3, -23], wing: [-4, -18], armF: [4, -18], wingR: [0, -19],
};
/** Na vista de costas, cada peça vai para o lugar próprio, na ordem de trás para a frente (o rabo é o mais perto de quem vê). */
const BEHIND: [Part, readonly [number, number], mirror: boolean][] = [
  ['legB', BACK.legL, true], ['legF', BACK.legR, false], ['body', BACK.body, false], ['neck', BACK.neck, false], ['head', BACK.head, false],
  ['wing', BACK.wingL, false], ['wingR', BACK.wingR, true], ['tail', BACK.tail, false],
];
/** Na vista de frente, o rabo e as asas ficam atrás, e a cabeça, por cima de tudo. */
const AHEAD: typeof BEHIND = [
  ['tail', BACK.tailF, false], ['wing', BACK.wingL, false], ['wingR', BACK.wingR, true], ['legB', BACK.legL, true], ['legF', BACK.legR, false],
  ['body', BACK.body, false], ['neck', BACK.neck, false], ['armB', BACK.armL, true], ['armF', BACK.armR, false], ['head', BACK.head, false],
];
type Seen = 'side' | 'back' | 'front';
/** Duração do giro rápido entre perfil, costas e frente. */
const SPIN = 0.22;
/** Onde os enfeites ficam na cabeça de cada idade, a partir do pescoço. */
const WEAR: Record<Stage, Record<Exclude<Slot, 'neck'>, [number, number]>> = {
  baby: { hat: [1, -18], eyes: [5, -13] },
  teen: { hat: [0, -19], eyes: [5, -14] },
  adult: { hat: [0, -20], eyes: [6, -15] },
};
const MOOD_FACE: Partial<Record<Mood, Face>> = { needy: 'sad', sleepy: 'sleepy', nervous: 'angry', furious: 'angry', sulky: 'side', gloomy: 'sad' };
const BLEND = 0.25;
/** Baixar a cabeça até a água e erguê-la são movimentos calmos. */
const SLOW: Partial<Record<Pose, number>> = { drink: 0.55, gulp: 0.5, lie: 0.45, sleep: 0.45 };
/** Do quadril ao chão, nas medidas do filhote. */
const LEG = 8;
/** Segundos de uma batida de asa: o filhote se esforça, o adulto é amplo e lento. */
const BEAT: Record<Stage, number> = { baby: 0.4, teen: 0.56, adult: 0.82 };
/** Uma batida: desce rápido e aberta, sobe devagar e recolhida. `lift`: quanto o corpo sobe com ela. */
function beat(t: number, long: number): { form: WingForm; rot: number; lift: number } {
  const f = (((t / long) % 1) + 1) % 1;
  const lift = 1.6 * (1 - Math.cos(2 * Math.PI * (f - 0.12)));
  return f < 0.14 ? { form: 'up', rot: 0.05, lift } : f < 0.24 ? { form: 'half', rot: -0.15, lift } : f < 0.52 ? { form: 'down', rot: -0.1 + (f - 0.24) * 1.1, lift } : f < 0.8 ? { form: 'half', rot: 0.35 - (f - 0.52) * 1.2, lift } : { form: 'up', rot: -0.12, lift };
}
/** Planando: algumas batidas e um descanso com as asas abertas. */
function soar(t: number, stage: Stage, calm: boolean): { form: WingForm; rot: number; lift: number } {
  const long = BEAT[stage] * (calm ? 1.8 : 1), turn = long * 4, rest = 1.2, at = t % (turn + rest);
  return at < turn ? beat(at, long) : { form: 'up', rot: -0.62 + Math.sin(t * 2) * 0.04, lift: 0.8 };
}
/** Giro mínimo da asa enrolada com o ombro a `high` pixels do chão. */
function droop(stage: Stage, high: number): number {
  const b = wingBox(stage, 'wrap'), long = b.h * (1 - b.oy);
  return Math.acos(Math.max(0.2, Math.min(1, (high + 1) / long)));
}
/** Forma da asa em cada postura; as que faltam aqui ficam com ela fechada. */
const WING_POSE: Partial<Record<Pose, [WingForm, number]>> = {
  run: ['half', 0], breathe: ['half', 0.15], spit: ['half', 0.15], inhale: ['half', -0.1], stretch: ['up', -0.1], angry: ['up', 0.05], proud: ['half', 0], bow: ['half', 0.2], summon: ['up', 0.1], sneeze: ['half', 0], gather: ['wrap', 0], hide: ['wrap', 0],
};
const sin = Math.sin, abs = Math.abs;

/** Dragão montado em peças e animado por código. Cada troca de pose mistura a anterior com a nova. */
export class Rig {
  readonly root = new Container();
  private spots = {} as Record<Part, Container>;
  private art = {} as Record<Part, Sprite>;
  private extras = {} as Record<Slot, Sprite>;
  private now = {} as Record<Part, Spot>;
  private from = {} as Record<Part, Spot>;
  private t = 0;
  private poseT = 0;
  private pose: Pose = 'idle';
  private turn = 1;
  private shown = new Map<Sprite, string>();
  private seen: Seen = 'side';
  /** Fora do perfil: de costas ou de frente. */
  get back(): boolean { return this.seen !== 'side'; }
  private spin = 1;
  private peek = false;
  private headSpin = 1;
  private tilt = 0;
  private nod = 0;
  private behind = false;
  private headTurn = 1;
  private stage: Stage = 'baby';
  private dip = 0;
  private caped = false;
  private gait = new Gait();
  get changing(): boolean { return this.poseT < 0.4 || this.spin < 1 || this.headSpin < 1; }
  private bite: { x: number; y: number } | null = null;

  constructor(public calm: boolean) {
    for (const name of PARTS) {
      const spot = new Container(), s = new Sprite();
      if (name === 'armB' || name === 'legB' || name === 'wingR') s.tint = 0x9a9ab0;
      spot.addChild(s);
      this.spots[name] = spot;
      this.art[name] = s;
      this.now[name] = [...BASE[name], 0];
      this.from[name] = [...BASE[name], 0];
      this.root.addChild(spot);
    }
    for (const slot of ['eyes', 'hat', 'neck'] as Slot[]) {
      this.extras[slot] = new Sprite();
      this.spots[slot === 'neck' ? 'neck' : 'head'].addChild(this.extras[slot]);
    }
    this.art.neck.visible = false;
  }

  update(v: View, dt: number): void {
    this.t += dt;
    this.poseT += dt;
    if (v.pose !== this.pose) {
      this.pose = v.pose;
      this.poseT = 0;
      for (const p of PARTS) this.from[p] = [...this.now[p]];
    }
    const { w, face, drop: low, seen, tilt } = this.shape(v), back = seen !== 'side', { stage, size } = v.life, k = GROW[stage];
    // A cabeça se volta aos poucos para o que ele observa, sem sair do lugar. O que está atrás, ele não vê.
    const g = seen === 'side' && v.gaze && v.gaze.ahead > 2 ? v.gaze : null, brow = -(BASE.head[1]) * k * size;
    const want = g ? Math.max(-0.5, Math.min(0.34, -Math.atan2(g.up - brow, Math.max(12, g.ahead)) * 0.62)) : 0;
    this.nod += (want - this.nod) * Math.min(1, dt * 4);
    if (Math.abs(this.nod) > 0.01) { const [hx, hy, hr = 0] = w.head ?? [0, 0]; w.head = [hx, hy, hr + this.nod]; }
    // Asas: a forma de agora, e o corpo que sobe quando elas descem.
    const fly = v.pose === 'glide' || v.pose === 'held' ? soar(this.t, stage, this.calm) : v.pose === 'hop' || v.pose === 'fan' ? beat(this.t, BEAT[stage] * (this.calm ? 2 : 1)) : null;
    const [still, turn] = WING_POSE[v.pose] ?? (v.react?.kind === 'angry' ? ['up', 0] as const : ['fold', 0] as const);
    const form: WingForm = fly?.form ?? (back ? 'half' : still), drop = low - (v.pose === 'glide' ? fly!.lift * 1.5 : 0);
    this.stage = stage;
    if (!back) {
      const [dx, dy, rot = 0] = w.wing ?? [0, 0, 0], a = fly ? fly.rot : form === 'fold' ? (Math.abs(rot) < 0.3 ? 0 : rot * 0.25) : turn + rot * (form === 'wrap' ? 0.25 : 0.4);
      w.wing = [form === 'wrap' ? dx - 1 : dx, dy, a];
      // A asa de trás acompanha, um pouco aberta em relação à da frente.
      w.wingR = [form === 'wrap' ? dx + 1 : form === 'fold' ? dx - 1 : dx, form === 'fold' ? dy - 1 : dy, a + (form === 'wrap' ? 0.06 : form === 'fold' ? 0 : 0.16)];
    }
    this.face(seen, seen === 'back' && face === 'side', dt);
    const place = seen === 'back' ? BEHIND : AHEAD, m = Math.min(1, this.poseT / ((SLOW[v.pose] ?? BLEND) * (0.5 + 0.5 * k))), mix = m * m * (3 - 2 * m);
    for (const p of PARTS) {
      const [bx, by] = this.back ? place.find(([q]) => q === p)?.[1] ?? BASE[p] : BASE[p], [dx, dy, r = 0] = w[p] ?? (p === 'neck' ? w.head ?? [0, 0] : [0, 0]);
      const to: Spot = [(bx + dx) * k, (by + dy + drop) * k, p === 'neck' ? 0 : r], a = this.from[p], spot = this.spots[p];
      const cur = this.now[p] = [a[0] + (to[0] - a[0]) * mix, a[1] + (to[1] - a[1]) * mix, a[2] + (to[2] - a[2]) * mix];
      spot.position.set(Math.round(cur[0]), Math.round(cur[1]));
      // Enrolada, a asa se inclina o bastante para a ponta não atravessar o chão.
      spot.rotation = !back && form === 'wrap' && p.startsWith('wing') ? Math.max(cur[2], droop(stage, -cur[1])) : cur[2];
    }
    const f = `dragon/${stage}`, look = coat({ id: 'dragon' }, v.life);
    for (const p of PARTS) if (p !== 'neck') {
      const front = frontOf(face), id = p === 'head' ? (seen === 'front' ? `head-front${front && `-${front}`}` : back && face !== 'side' ? 'head-back' : face ? `head-${face}` : 'head') : p.startsWith('wing') ? `wing-${form}` : `${p.replace(/[BFR]$/, '')}${!back || p.startsWith('arm') ? '' : seen === 'back' || p === 'tail' ? '-back' : '-front'}`;
      this.put(this.art[p], `${f}/${id}`, v.flush && p === 'head' ? 'dragon:fire' : look);
    }
    for (const slot of ['hat', 'eyes', 'neck'] as Slot[]) {
      const s = this.extras[slot], id = v.worn[slot];
      s.visible = !!id && !(seen === 'back' && slot === 'eyes' && face !== 'side');
      if (!id) continue;
      this.put(s, `item/${id}`, '');
      if (slot === 'neck') { this.caped = id === 'cape'; s.rotation = 0; }
      s.scale.set(slot === 'hat' ? Math.min(k, 1.2) : k);
      const at = slot === 'neck' ? [0, 0] : WEAR[stage][slot];
      // De costas o chapéu fica no meio da nuca; espiando, acompanha o perfil.
      if (back && slot !== 'neck' && face !== 'side') { s.position.set(slot === 'eyes' ? -2 : 0, at[1]); continue; }
      s.position.set(at[0], at[1]);
    }
    // A cabeça desce até a boca encostar no que ele come ou bebe, em qualquer idade.
    this.dip += ((v.bite ? 1 : 0) - this.dip) * Math.min(1, dt * 10);
    this.bite = v.bite ?? this.bite;
    // Vira de lado em vez de espelhar de uma vez.
    this.turn += (v.facing - this.turn) * Math.min(1, dt * 14);
    const side = abs(this.turn) < 0.45 ? 0.45 * Math.sign(this.turn || 1) : this.turn;
    this.root.scale.set((abs(side) > 0.95 ? Math.sign(side) : side) * size, size);
    const turnIn = (v: number) => 0.3 + 0.7 * Math.sin((Math.min(1, v) * Math.PI) / 2);
    this.root.scale.x *= turnIn(this.spin);
    // Olhar para trás: a cabeça gira sobre o pescoço, passando de frente, sem o corpo se mexer.
    this.headTurn += ((this.behind && seen === 'side' ? -1 : 1) - this.headTurn) * Math.min(1, dt * 7);
    this.spots.head.scale.x = turnIn(this.headSpin) * (abs(this.headTurn) < 0.35 ? 0.35 * Math.sign(this.headTurn || 1) : this.headTurn);
    // De costas para o chão, a asa fica escondida embaixo dele.
    this.spots.wing.visible = this.spots.wingR.visible = v.pose !== 'wallow' && v.pose !== 'roll';
    // Vistas de trás ou de frente, as asas recolhidas ficam estreitas; só o emburrado as deixa caídas e largas.
    if (back) { const slim = v.pose === 'sulk' ? 1 : 0.58; this.spots.wing.scale.x = slim; this.spots.wingR.scale.x = -slim; }
    // Tomba o corpo inteiro em torno do meio, e o apoia no chão pelas costas.
    this.tilt += (tilt - this.tilt) * Math.min(1, dt * 9);
    if (Math.abs(this.tilt) < 0.01) { this.root.rotation = 0; this.root.pivot.set(0, 0); return this.reachDown(); }
    const side2 = Math.sign(this.root.scale.x) || 1, a = this.tilt * side2, part = Math.min(1, Math.abs(this.tilt) / 1.5), mid = 20 * k, high = (20 - 8 * part) * k;
    this.root.rotation = a;
    this.root.pivot.set(Math.sin(a) * high * side2, -mid + Math.cos(a) * high);
  }
  /** Troca de vista com um giro rápido: as peças já entram no lugar, sem atravessar o corpo. */
  private face(seen: Seen, peek: boolean, dt: number): void {
    this.spin = Math.min(1, this.spin + dt / SPIN);
    this.headSpin = Math.min(1, this.headSpin + dt / SPIN);
    if (peek !== this.peek) { this.peek = peek; this.headSpin = 0; }
    if (seen === this.seen) return;
    this.seen = seen;
    const back = seen !== 'side', place = seen === 'back' ? BEHIND : AHEAD;
    this.spin = 0;
    this.poseT = BLEND;
    this.spots.armF.visible = this.spots.armB.visible = seen !== 'back';
    this.art.wingR.tint = back ? 0xffffff : 0x9a9ab0;
    for (const p of PARTS) this.spots[p].scale.x = 1;
    this.art.legB.tint = this.art.armB.tint = back ? 0xffffff : 0x9a9ab0;
    for (const p of back ? place.map(([q]) => q) : PARTS) this.root.addChild(this.spots[p]);
    if (back) for (const [p, , mirror] of place) this.spots[p].scale.x = mirror ? -1 : 1;
  }
  private reachDown(): void {
    this.dipHead();
    // Abaixado, a capa se deita sobre as costas em vez de entrar no chão.
    if (this.caped) this.extras.neck.rotation = drape(-this.spots.neck.y, this.extras.neck.scale.y);
  }
  /** Encosta a boca na água: mede onde ela está e move a cabeça pela diferença. */
  private dipHead(): void {
    // Espera o corpo chegar à pose, para a cabeça não disparar na frente dele.
    if (this.dip < 0.02 || !this.bite) return;
    const m = this.mouth(), s = this.root.scale, dx = (this.bite.x - m.x) / s.x, dy = (this.bite.y - m.y) / s.y, cap = (v: number) => Math.max(-16, Math.min(16, v)) * this.dip;
    this.spots.head.x += Math.round(cap(dx));
    this.spots.head.y += Math.round(cap(dy));
    this.spots.neck.x += Math.round(cap(dx) * 0.5);
    this.spots.neck.y += Math.round(cap(dy) * 0.5);
  }
  /** Que parte está neste ponto da tela. Em pé, a barriga é o lado da frente do tronco, e as costas, o de trás. */
  part(x: number, y: number): Touched {
    const p = pieceAt(['armF', 'wing', 'head', 'legF', 'body', 'legB', 'armB', 'tail', 'wingR'] as const, this.spots, this.art, x, y);
    if (p.name === 'head' || p.name === 'tail') return p.name;
    if (p.name.startsWith('wing') || this.seen === 'back') return 'back';
    return p.name !== 'body' || this.seen === 'front' || (x - p.x) * (Math.sign(this.root.scale.x) || 1) > -p.w * 0.1 ? 'belly' : 'back';
  }
  mouth(): { x: number; y: number } {
    const [x, y] = mouthOf(this.stage), a = artDef(`dragon/${this.stage}/head`);
    const at = this.spots.head.toGlobal({ x: x - a.w * a.ox, y: y - a.h * a.oy });
    return this.root.parent!.toLocal(at);
  }
  private put(s: Sprite, id: string, el: string): void {
    const key = `${id}@${el}`;
    if (this.shown.get(s) === key) return;
    this.shown.set(s, key);
    const a = artDef(id);
    s.texture = tex(id, el);
    s.anchor.set(a.ox, a.oy);
  }

  /** Posição das peças, rosto e altura para a pose de agora. */
  private shape(v: View): { w: Tweak; face: Face; drop: number; seen: Seen; tilt: number } {
    const t = this.t, k = this.calm ? 0.35 : 1, mood = v.mood, pt = this.poseT;
    let face: Face = MOOD_FACE[mood] ?? '', drop = 0, seen: Seen = 'side', tilt = 0;
    this.behind = false;
    // Sorrir o tempo todo cansa: o sorriso aparece de vez em quando.
    if ((mood === 'happy' || mood === 'playful') && t % 9 < 2.5) face = 'happy';
    const blink = !face && t % 4.3 < 0.14;
    if (blink) face = 'closed';
    const breath = sin(t * 2) * 0.6 * k, droop = mood === 'sleepy' || mood === 'needy' ? 2 : 0;
    const wag = (speed: number, size: number): [number, number, number] => [0, 0, sin(t * speed) * size * k];
    let w: Tweak = { head: [0, breath + droop, droop * 0.04], tail: wag(1.6, 0.1), wing: [0, breath / 2, sin(t * 1.2) * 0.04 * k] };
    const lying = (): Tweak => ({
      body: [-2, 2 + breath * 0.5, 0.25], head: [9, 14 + sin(t * 1.3) * 0.5, 0.06], legF: [2, 3, -0.9], legB: [1, 3, -0.9],
      armF: [3, 6, 0.6], armB: [3, 6, 0.6], tail: [1, 5, -0.25], wing: [0, 4 + breath * 0.5, -0.1],
    });
    const sitting = (): Tweak => ({ ...w, body: [-2, 0, -0.12], legF: [4, -1, -0.5], legB: [5, -1, -0.5], head: [-1, breath], armF: [0, 2, 0.3] });

    switch (v.pose) {
      case 'walk': case 'run': {
        const run = v.pose === 'run', slow = mood === 'sulky' || mood === 'bored', low = droop + (slow ? 2 : 0);
        this.gait.step((v.gone ?? 0) / (GROW[v.life.stage] * v.life.size), LEG, run ? 0.75 : 0.45, run ? 0.5 : 0.56);
        const F = this.gait.leg(0), B = this.gait.leg(0.5), s = -this.gait.wave(), a = run ? 0.75 : 0.45;
        // O corpo passa por cima da perna de apoio: sobe no meio do passo e baixa quando elas se abrem.
        const dip = LEG * (1 - Math.cos(F.up ? B.turn : F.turn)), up = dip - (mood === 'playful' ? 1.6 : 0.4) * abs(s);
        w = {
          body: [0, up], head: [run ? 3 : 1, up + low, run ? 0.08 : low * 0.04], legF: [0, dip - F.up * (run ? 3 : 2), F.turn], legB: [0, dip - B.up * (run ? 3 : 2), B.turn],
          armF: [0, up, -s * a], armB: [0, up, s * a], tail: [0, up, s * 0.16], wing: [0, up, run ? s * 0.22 : 0],
        };
        if (v.way) {
          // Para o fundo ou para a frente: a pata de apoio continua parada no chão, e o corpo gangorra de um lado para o outro.
          const go = -v.way, step = (g: { turn: number; up: number }): [number, number] => [0, -Math.sin(g.turn) * LEG * go - g.up * (run ? 3 : 2)], roll = s * 0.05;
          seen = v.way > 0 ? 'back' : 'front';
          const bob = -abs(s) * 1.2;
          w = { legF: step(F), legB: step(B), body: [0, bob, roll], neck: [0, bob], head: [-s * 0.8, bob + low, -roll * 0.6], wing: [0, bob, -0.1 + s * 0.05], wingR: [0, bob, 0.1 + s * 0.05], tail: [0, bob, s * 0.16], armF: [-1, bob - s, 0.35 - s * a * 0.4], armB: [1, bob + s, -0.35 - s * a * 0.4] };
          break;
        }
        if (v.prey !== undefined && v.prey < 34) face = 'open';
        break;
      }
      case 'front': case 'back':
        seen = v.pose;
        w = { head: [0, breath], body: [0, breath * 0.3], wing: [0, breath / 2, -0.12], wingR: [0, breath / 2, 0.12], armF: [-1, breath * 0.4, 0.35], armB: [1, breath * 0.4, -0.35], tail: wag(1.6, 0.12) };
        break;
      case 'gulp': {
        // Cabeça erguida, engolindo: a garganta sobe e desce, e o corpo ainda está inclinado sobre a água.
        const q = abs(sin(pt * 5)) * k;
        face = pt < 0.9 ? 'closed' : 'happy';
        w = { body: [-1, 0, 0.42], neck: [4, 5 - q, 0.3], head: [4, 6 - q * 1.2, -0.12 - q * 0.05], armF: [5, 5, 0.1], armB: [5, 5, 0.1], legF: [-3, 0], legB: [-3, 0], tail: [-3, -2, 0.3 + sin(t * 3) * 0.08 * k], wing: [3, 1, 0] };
        break;
      }
      // No carinho: a cabeça se esfrega na mão, de olhos fechados, e o rabo acompanha.
      case 'nuzzle': { const s = sin(t * 5) * k; face = 'closed'; w = { ...w, body: [1, 0, 0.05], head: [2 + s * 0.8, s * 0.7, -0.08 + s * 0.07], armF: [1, 0, 0.1], tail: wag(4, 0.18) }; break; }
      case 'roll': { const s = sin(t * 3) * k; face = t % 3 < 2.2 ? 'happy' : 'closed'; tilt = -1.5 + s * 0.07; w = { body: [0, 0], head: [-1, 2, 0.12 + s * 0.05], legF: [2, 1, -0.5 + s * 0.2], legB: [2, 1, -0.5 - s * 0.2], armF: [2, 0, -0.5 - s * 0.15], armB: [2, 0, -0.5 + s * 0.15], tail: [7, 4, -1.75 + s * 0.1], wing: [3, 5, -0.35] }; break; }
      case 'arch': { const s = Math.min(1, pt / 0.4); face = 'closed'; w = { ...w, body: [0, -1.5 * s, 0.16 * s], head: [3 * s, 3 * s + breath, 0.16 * s], wing: [0, -1 * s, 0.35 * s], tail: [0, -2 * s, 0.5 * s + sin(t * 3) * 0.06 * k], armF: [2 * s, 2 * s, 0], armB: [2 * s, 2 * s, 0] }; break; }
      case 'startle': { const s = Math.max(0, 1 - pt / 0.5); drop = -4 * s * (pt < 0.12 ? pt / 0.12 : 1); face = 'side'; w = { ...w, body: [-1.5 * s, 0, -0.12 * s], head: [-3 * s, -2 * s, -0.16 * s], armF: [1, -2 * s, -0.7 * s], armB: [1, -2 * s, -0.7 * s], tail: [0, -1, 0.4 * s], wing: [0, -1, 0.5 * s] }; break; }
      // Procura o rabo, que foge da vista dele.
      case 'chase': { const s = sin(t * 6) * k; this.behind = true; face = 'happy'; w = { ...w, body: [s * 0.6, 0, -0.05], head: [1, 3 + s * 0.4, -0.3 + s * 0.05], tail: [0, -1, 0.2 + s * 0.34] }; break; }
      // O aceno de quem se despede: a pata no alto, de um lado para o outro.
      case 'wave': { const s = sin(t * 6) * k; face = 'happy'; w = { ...w, body: [-0.5, 0, -0.06], head: [0, -1 + breath, -0.05], armF: [3, -5, -1.7 + s * 0.35], tail: wag(4, 0.2) }; break; }
      // Parado: movimentos lentos e pequenos, que mal se notam.
      case 'shift': { const s = sin(t * 0.9) * k; w = { ...w, body: [s * 0.9, abs(s) * 0.4, s * 0.03], head: [s * 0.6, breath, -s * 0.03], legF: [0, s < -0.55 ? -1 : 0], legB: [0, s > 0.55 ? -1 : 0], tail: [0, 0, s * 0.12] }; break; }
      case 'around': { const q = (t % 7) / 7, s = q < 0.12 ? 0 : q < 0.45 ? 1 : q < 0.58 ? 0 : q < 0.9 ? -1 : 0; this.behind = s < 0; w = { ...w, head: [s < 0 ? 1 : s, breath - abs(s), 0.05 * s] }; break; }
      case 'doze': { const q = (t % 5) / 5, dip = q < 0.8 ? q / 0.8 : (1 - q) / 0.2; face = 'closed'; w = { ...w, body: [0, 0.4, 0.05], head: [1 + dip, 1 + dip * 3.5, 0.06 + dip * 0.2], armF: [0, 1, 0.3], armB: [0, 1, 0.3], tail: [0, 1, -0.06] }; break; }
      case 'preen': { this.behind = true; const s = sin(t * 5) * k * (t % 3 < 1.8 ? 1 : 0.1); face = 'closed'; w = { ...w, body: [-0.5, 0, -0.06], head: [1, 3 + s * 0.8, -0.42 + s * 0.04], wing: [1, -2, 0.9 + s * 0.12], tail: wag(1.6, 0.14) }; break; }
      case 'wiggle': { const s = sin(t * 7) * k; face = blink ? 'closed' : 'happy'; w = { ...w, body: [s * 0.8, 0.5, 0.1], head: [2, 2 + breath, 0.08], tail: [0, -1, 0.15 + s * 0.24], armF: [2, 2, 0], armB: [2, 2, 0] }; break; }
      case 'tap': { const s = Math.max(0, sin(t * 8)) * k; w = { ...w, body: [0, 0, -0.04], legF: [1, -s * 1.8, -s * 0.12], armF: [2, 1, -0.3], armB: [2, 1, -0.3], tail: [0, 0, sin(t * 4) * 0.14 * k] }; break; }
      case 'wipe': { const s = sin(t * 8) * k; face = 'closed'; w = { ...w, legF: [0, Math.min(0, -s * 3)], legB: [0, Math.min(0, s * 3)], body: [s * 0.5, 0, 0.1], head: [2 + s * 0.5, 3 + breath, 0.14], armF: [2, 2, 0.2], armB: [2, 2, 0.2], tail: wag(4, 0.14) }; break; }
      case 'sit': drop = 3; w = sitting(); break;
      case 'look': w.head = [1, -1 + breath, -0.1]; break;
      case 'smoke': face = 'blow'; w.head = [2, breath, 0.04]; break;
      case 'inhale': {
        // Puxa o ar: peito para trás, cabeça para cima.
        const s = Math.min(1, pt / 0.5);
        face = 'closed';
        w = { body: [-1 * s, 0, -0.14 * s], head: [-4 * s, -2 * s, -0.28 * s], wing: [0, -1, 0.3 * s], tail: [0, 0, 0.15], armF: [0, -1, 0.3], armB: [0, -1, 0.3] };
        break;
      }
      case 'breathe': face = 'open'; w = { body: [2, 0, 0.12], head: [5, 1 + sin(t * 30) * 0.4 * k, 0.05], wing: [0, -1, 0.4], tail: [0, 0, -0.15], armF: [-2, 0, 0.5], armB: [-2, 0, 0.5] }; break;
      case 'gaze': face = blink ? 'closed' : ''; w = { ...w, body: [-1, 0, -0.08], head: [-2, -1 + breath, -0.55], armF: [0, 1, 0.3] }; break;
      case 'gather': {
        // Recolhido: cabeça baixa e asas fechadas em volta do corpo.
        const s = Math.min(1, pt / 0.6);
        face = 'closed';
        drop = 2 * s;
        w = { body: [0, 0, 0.08 * s], head: [-1, 4 * s, 0.22 * s], wing: [6 * s, 1, -0.5 * s], armF: [2, 2, -0.6 * s], armB: [2, 2, -0.6 * s], tail: [3 * s, 1, -0.3 * s] };
        break;
      }
      case 'summon': { const s = Math.min(1, pt / 0.18), q = sin(t * 26) * 0.35 * k * (pt < 1.4 ? 1 : 0); face = 'open'; drop = -3 * s; w = { body: [-1, 0, -0.16 * s], head: [-3 * s + q, -3 * s, -0.5 * s], armF: [-2, -3 * s, -1.5 * s], armB: [-2, -3 * s, -1.5 * s], tail: [0, 0, 0.3 * s] }; break; }
      // Se esconde: cabeça baixa, asa por cima.
      case 'hide': face = 'closed'; drop = 4; w = { ...sitting(), head: [0, 8 + sin(t * 20) * 0.3 * k, 0.3], wing: [9, -3, -0.9], tail: [4, 1, -0.4] }; break;
      case 'fan': face = blink ? 'closed' : 'tongue'; w = { ...w, head: [0, -1 + breath, -0.14], armF: [0, 0, 0.4] }; break;
      case 'taste': { const s = sin(t * 2.2) * 2 * k; face = t % 1.6 < 1.1 ? 'tongue' : 'happy'; w = { ...w, body: [s * 0.4, 0, -0.08], head: [-1 + s, -1, -0.7], tail: wag(4, 0.16) }; break; }
      case 'wallow': {
        // De barriga para cima, esfregando as costas e batendo as patas.
        const s = sin(t * 7) * k;
        face = t % 2 < 1.3 ? 'happy' : 'closed';
        tilt = -1.5 + s * 0.16;
        w = { body: [0, 0], head: [-1, 2, 0.12], legF: [2, 1, -0.5 + s * 0.5], legB: [2, 1, -0.5 - s * 0.5], armF: [2, 0, -0.5 - s * 0.4], armB: [2, 0, -0.5 + s * 0.4], tail: [7, 4, -1.75 + s * 0.1], wing: [3, 5, -0.35] };
        break;
      }
      case 'shake': { const s = sin(t * 34); face = 'closed'; w = { body: [s * 0.8, 0, s * 0.05], head: [s * -1.6, 1, s * 0.16], wing: [0, 0, 0.25 + s * 0.22], tail: [0, 0, s * 0.3], armF: [0, 0, 0.3], armB: [0, 0, 0.3] }; break; }
      case 'spit': face = 'open'; w = { body: [2, 0, 0.18], head: [5, 5 + sin(t * 30) * 0.4 * k, 0.42], wing: [0, -1, 0.4], tail: [0, 0, -0.2], armF: [-1, 1, 0.5], armB: [-1, 1, 0.5] }; break;
      case 'eat': {
        // Abaixa-se um pouco para pegar, senta e come com as patas, sem se curvar sobre si.
        const s = Math.min(1, pt / 0.45), low = sin(s * Math.PI), bite = s === 1 && sin(t * 9) > 0;
        face = bite ? 'open' : 'closed';
        drop = 3 * s;
        w = { ...sitting(), body: [low * 2 - 2 * s, 0, low * 0.16 - 0.1 * s], head: [low * 5 - s, low * 5 + (bite ? -0.6 : 0.6), low * 0.16 + 0.05], armF: [4 + low * 2, -1 + low * 5, -1.15 * s], armB: [6 + low * 2, -1 + low * 5, -1.15 * s] };
        break;
      }
      case 'lick': face = t % 0.7 < 0.4 ? 'tongue' : 'happy'; w.head = [1, breath, -0.06]; w.tail = wag(5, 0.15); break;
      // Agacha na margem: dobra as pernas, apoia as mãos à frente, estica o pescoço e aponta o focinho para a água.
      case 'drink': {
        // Apoiado nas quatro patas, com o corpo deitado para a frente e o pescoço esticado até a água; o rabo faz contrapeso.
        const lap = sin(t * 9) * k;
        face = lap > 0 ? 'lap' : 'closed';
        w = { body: [-3, 1, 1.02], neck: [9, 9, 0.8], head: [12, 13 + lap * 0.4, 0.66], armF: [6, 8, 0.45], armB: [7, 8, 0.3], legF: [-5, 0, -0.1], legB: [-6, 0, -0.1], tail: [-5, -2, 0.42 + sin(t * 2) * 0.06 * k], wing: [4, 4, 0] };
        break;
      }
      case 'hop':
        face = 'happy';
        drop = -abs(sin(t * 6)) * 5 * k;
        w = { wing: [0, 0, sin(t * 12) * 0.3 * k], armF: [0, -2, -0.9], armB: [0, -2, -0.9], tail: wag(10, 0.2) };
        break;
      case 'glide': w = { wing: [0, -2, 0.35 + sin(t * 9) * 0.45], legF: [-2, 1, 0.5], legB: [-2, 1, 0.5], tail: wag(3, 0.12), head: [2, 0, 0.05] }; break;
      case 'sleep': face = 'closed'; drop = -3; w = lying(); break;
      case 'lie': face = t % 6 < 3.5 ? 'closed' : face; drop = -1; w = lying(); break;
      case 'stretch': {
        // Patas à frente, traseiro para cima, bocejo.
        const s = Math.min(1, pt / 0.6);
        face = pt < 1.3 ? 'yawn' : 'closed';
        w = { body: [1, 1, 0.34 * s], head: [8 * s, 9 * s, 0], armF: [7 * s, 7 * s, -0.5], armB: [7 * s, 7 * s, -0.5], tail: [0, -3 * s, 0.6 * s], wing: [0, -1, 0.5 * s], legB: [-3, 0], legF: [-3, 0] };
        break;
      }
      case 'refuse': face = t % 1.9 < 1.2 ? 'closed' : 'side'; w.head = [sin(t * 9) * 2, -2, -0.2]; w.armF = [2, 0, -0.5 + sin(t * 9) * 0.2]; break;
      case 'angry': face = 'angry'; w = { head: [3, 2 + sin(t * 24) * 0.4 * k, 0.12], body: [1, 0, 0.1], wing: [0, -2, 0.55], tail: [0, sin(t * 11) > 0 ? -2 : 2, sin(t * 11) * 0.3], armF: [0, 0, -0.3], armB: [0, 0, -0.3] }; break;
      case 'sulk':
        seen = 'back';
        drop = 3;
        // Espia por cima do ombro e vira de novo.
        face = t % 5 > 3.7 ? 'side' : '';
        w = { head: [0, breath * 0.5], wing: [0, 0, -0.12 + breath * 0.02], wingR: [0, 0, 0.12 - breath * 0.02], tail: [0, 0, sin(t * 3) > 0.8 ? 0.12 : 0], legF: [0, -2], legB: [0, -2] };
        break;
      case 'belly': w = { ...w, head: [0, -1 + breath, -0.16], armF: [3 + sin(t * 5) * 2, 6 + sin(t * 5 + 1.5), 0.5], body: [0, 0, -0.06] }; break;
      case 'pant': face = 'tongue'; w.head = [2, 2 + abs(sin(t * 7)) * 1.6 * k, 0.1]; w.body = [0, abs(sin(t * 7)) * 0.6 * k]; break;
      case 'yawn': {
        const y = t % 4;
        face = y < 1.6 ? 'yawn' : 'sleepy';
        drop = 3;
        w = { ...sitting(), head: y < 1.6 ? [-3, -2, -0.25] : [1, 2 + (y - 1.6) * 1.2, 0.05 + (y - 1.6) * 0.05] };
        break;
      }
      case 'beg': face = mood === 'needy' ? 'sad' : blink ? 'closed' : 'side'; drop = 3; w = { ...sitting(), head: [0, -1 + breath, -0.08], tail: wag(9, 0.28) }; break;
      case 'bored': face = t % 6 < 1 ? 'side' : 'sleepy'; drop = -1; w = { ...lying(), armF: [8 + sin(t * 2.4) * 2, 8, -0.2] }; break;
      case 'bow': face = 'happy'; drop = -abs(sin(t * 5)) * 1.5 * k; w = { body: [1, 1, 0.3], head: [7, 8, -0.05], armF: [6, 6, -0.5], armB: [6, 6, -0.5], tail: [0, -3, 0.5 + sin(t * 12) * 0.25 * k], wing: [0, 0, 0.25], legF: [-2, 0], legB: [-2, 0] }; break;
      case 'proud': face = t % 3 < 2 ? 'closed' : 'happy'; w = { ...w, body: [1, -1, -0.12], head: [-1, -3 + breath, -0.24], wing: [0, -1, 0.3], armF: [-2, 1, 0.9] }; break;
    }
    switch (v.pose) {
      case 'scratch': face = 'closed'; w = { ...sitting(), head: [-2, 2 + sin(t * 18) * 0.7 * k, 0.16], legF: [1, -6 + sin(t * 18) * 1.5 * k, -2.1], body: [-1, 0, -0.16] }; drop = 2; break;
      case 'sneeze': face = pt < 0.35 ? 'open' : 'closed'; w = { head: [pt < 0.3 ? 7 : 2, pt < 0.3 ? 6 : 1, pt < 0.3 ? 0.3 : 0], body: [1, 0, 0.1], wing: [0, -1, pt < 0.3 ? 0.4 : 0], tail: [0, 0, pt < 0.3 ? 0.4 : 0] }; break;
      case 'dig': { const s = sin(t * 16); face = 'side'; w = { body: [2, 1, 0.3], head: [8, 10 + s * 0.6, 0.15], armF: [7 + s * 2.5, 9 + s, -0.2], armB: [7 - s * 2.5, 9 - s, -0.2], tail: [0, -3, 0.5 + s * 0.08], wing: [0, 0, 0.1], legF: [-2, 0], legB: [-2, 0] }; break; }
      case 'tidy': { const s = sin(t * 6); w = { body: [1, 0, 0.2], head: [5, 8 + s * 0.8 * k, 0.22], armF: [5 + s * 2, 6, 0.1], armB: [5 - s * 2, 6, 0.1], tail: wag(4, 0.14), wing: [0, 0, 0] }; break; }
      case 'held': { const s = sin(t * 5); face = mood === 'nervous' || mood === 'furious' ? 'angry' : t % 3 < 2 ? 'side' : 'happy'; w = { body: [0, 1], head: [0, 1 + s * 0.5 * k, -0.06], legF: [-1, 3, 0.35 + s * 0.25 * k], legB: [1, 3, 0.2 - s * 0.25 * k], armF: [0, 1, 0.5], armB: [0, 1, 0.5], tail: [0, 2, -0.35 + s * 0.16 * k], wing: [0, -1, 0.3 + sin(t * 14) * 0.35 * (this.calm ? 0.4 : 1)] }; break; }
      case 'read': {
        // Os olhos correm a linha e voltam; às vezes coça o queixo, se surpreende ou cochila.
        const line = (t % 3.2) / 3.2, mode = t % 47;
        drop = 3;
        face = mode > 41 ? 'sleepy' : mode > 24 && mode < 26 ? 'open' : blink ? 'closed' : '';
        w = { ...sitting(), head: [line * 2 - 1, 2 + (mode > 41 ? (mode - 41) * 0.8 : breath * 0.4), 0.1 + line * 0.05], armF: mode > 12 && mode < 18 ? [5, -2 + sin(t * 5) * 0.8, -1.1] : [6, 0, -0.55], armB: [5, 1, -0.5], tail: wag(1.1, 0.08) };
        break;
      }
      case 'shiver': { const s = sin(t * 38) * 0.8 * k; face = 'closed'; w = { body: [s, 0], head: [-s, -1, -0.12], legF: [s, 0], legB: [-s, 0], armF: [2 + s, -5, -1.3], armB: [2 - s, -5, -1.3], wing: [0, 1, -0.2 + s * 0.05], tail: [0, 0, 0.2 + s * 0.06] }; break; }
    }
    if (v.react?.kind === 'wag' && seen === 'side') { w.tail = wag(13, 0.35); if (!face) face = 'happy'; }
    else if (v.react && seen === 'side') {
      face = v.react.kind === 'angry' ? 'angry' : 'side';
      if (v.react.kind === 'angry') w.tail = [0, sin(t * 11) > 0 ? -2 : 2, sin(t * 11) * 0.3];
    }
    return { w, face, drop, seen, tilt };
  }
}
