import { Container, Sprite } from 'pixi.js';
import { coat } from '../core/life';
import { artDef } from '../art/manifest';
import { drape } from './drape';
import { pieceAt } from './hit';
import { Gait } from './gait';
import { tex } from '../art/textures';
import type { Mood } from '../core/mood';
import type { Part as Touched } from '../core/acts/touch';
import type { Pose } from '../core/pet';
import type { Slot } from '../core/shop';
import type { View } from './rigs';
import type { Stage } from './species';

/** As peças que todo quadrúpede tem. Cada espécie pode ter outras (rabo, orelhas, pescoço). */
export type Part = 'legBB' | 'legFB' | 'body' | 'legB' | 'legF' | 'head' | 'neck' | 'tail' | 'earF' | 'earB';
export type Spot = [x: number, y: number, rot: number];
export type Tweak = Partial<Record<Part, [dx: number, dy: number, rot?: number]>>;
export type Place = readonly (readonly [Part, readonly [number, number]])[];
export type Face = '' | 'happy' | 'sad' | 'closed' | 'open' | 'angry' | 'sleepy' | 'tongue';
export interface Shape { w: Tweak; face: Face; drop: number; tilt: number; seen: Seen }
/** O corpo de uma espécie de quatro patas: a posição de descanso de cada peça, da mais longe à mais perto de quem vê, nas medidas do filhote. A origem fica no chão, entre as patas; y negativo é para cima. */
export interface Kit {
  id: string;
  /** Do quadril ao chão, nas medidas do filhote. */
  leg(stage: Stage): number;
  grow: Record<Stage, number>;
  side: Place;
  /** O que cada idade muda no lugar de uma peça. */
  grown?(p: Part, stage: Stage, seen: Seen): readonly [number, number];
  /** De costas e de frente. O que não está na lista some. */
  behind: Place;
  ahead: Place;
  /** Onde os enfeites ficam na cabeça, a partir da nuca. */
  wear: Record<Slot, [number, number]>;
  mouth(stage: Stage): [number, number];
  /** A cabeça de perfil: `head`, ou outra peça, quando as orelhas são à parte. */
  face: string;
  front(face: Face): string;
  /** As outras peças, na vista de agora. */
  art(part: Part, seen: Seen): string;
}

export type Seen = 'side' | 'back' | 'front';
/** Duração do giro rápido entre as vistas. */
const SPIN = 0.22;
const MOOD_FACE: Partial<Record<Mood, Face>> = { needy: 'sad', sleepy: 'sleepy', nervous: 'angry', furious: 'angry', sulky: 'closed', gloomy: 'sad' };
export const BLEND = 0.25;
/** Baixar a cabeça até a água e erguê-la são movimentos calmos. */
const SLOW: Partial<Record<Pose, number>> = { drink: 0.55, gulp: 0.5, lie: 0.45, sleep: 0.45 };
const sin = Math.sin, abs = Math.abs;

/** Um bicho de quatro patas, montado em peças e animado por código. Cada troca de pose mistura a anterior com a nova. */
export class Quad {
  readonly root = new Container();
  protected spots = {} as Record<Part, Container>;
  protected art = {} as Record<Part, Sprite>;
  protected extras = {} as Record<Slot, Sprite>;
  protected now = {} as Record<Part, Spot>;
  protected from = {} as Record<Part, Spot>;
  private shown = new Map<Sprite, string>();
  protected t = 0;
  protected poseT = 0;
  private pose: Pose = 'idle';
  protected turn = 1;
  protected tilt = 0;
  private nod = 0;
  protected behind = false;
  private headTurn = 1;
  private dip = 0;
  protected stage: Stage = 'baby';
  private caped = false;
  protected gait = new Gait();
  protected seen: Seen = 'side';
  private spin = 1;
  /** Fora do perfil: de costas ou de frente. */
  get back(): boolean { return this.seen !== 'side'; }
  get changing(): boolean { return this.poseT < 0.4 || this.spin < 1; }
  private bite: { x: number; y: number } | null = null;

  private readonly parts: Part[];
  constructor(public calm: boolean, protected readonly kit: Kit) {
    this.parts = kit.side.map(([p]) => p);
    for (const [name, at] of kit.side) {
      const spot = new Container(), s = new Sprite();
      if (name.endsWith('B') && name !== 'legB') s.tint = 0x9a9ab0;
      spot.addChild(s);
      this.spots[name] = spot;
      this.art[name] = s;
      this.now[name] = [...at, 0];
      this.from[name] = [...at, 0];
      this.root.addChild(spot);
    }
    for (const slot of ['neck', 'eyes', 'hat'] as Slot[]) {
      this.extras[slot] = new Sprite();
      this.spots.head.addChild(this.extras[slot]);
    }
  }

  update(v: View, dt: number): void {
    this.t += dt;
    this.poseT += dt;
    if (v.pose !== this.pose) {
      this.pose = v.pose;
      this.poseT = 0;
      for (const p of this.parts) this.from[p] = [...this.now[p]];
    }
    const { w, face, drop, tilt, seen } = this.shape(v), { stage, size } = v.life, k = this.kit.grow[stage];
    this.stage = stage;
    this.face(seen, dt);
    // A cabeça se volta aos poucos para o que ele observa, sem sair do lugar. O que está atrás, ele não vê.
    const g = seen === 'side' && v.gaze && v.gaze.ahead > 2 ? v.gaze : null, brow = -this.rest('head')[1] * k * size;
    const want = g ? Math.max(-0.5, Math.min(0.34, -Math.atan2(g.up - brow, Math.max(12, g.ahead)) * 0.62)) : 0;
    this.nod += (want - this.nod) * Math.min(1, dt * 4);
    if (Math.abs(this.nod) > 0.01) { const [hx, hy, hr = 0] = w.head ?? [0, 0]; w.head = [hx, hy, hr + this.nod]; }
    const place = seen !== 'side';
    const m = Math.min(1, this.poseT / ((SLOW[v.pose] ?? BLEND) * (0.5 + 0.5 * k))), mix = m * m * (3 - 2 * m);
    for (const p of this.parts) {
      const [bx, by] = this.rest(p), [dx, dy, r = 0] = w[p] ?? [0, 0], a = this.from[p];
      const to: Spot = [(bx + dx) * k, (by + dy + drop) * k, r];
      const cur = this.now[p] = [a[0] + (to[0] - a[0]) * mix, a[1] + (to[1] - a[1]) * mix, a[2] + (to[2] - a[2]) * mix];
      this.spots[p].position.set(Math.round(cur[0]), Math.round(cur[1]));
      this.spots[p].rotation = cur[2];
    }
    const f = `${this.kit.id}/${stage}`, look = coat(this.kit, v.life), front = this.kit.front(face);
    this.put(this.art.head, `${f}/${seen === 'back' ? 'head-back' : seen === 'front' ? `head-front${front && `-${front}`}` : `${this.kit.face}${face && `-${face}`}`}`, look);
    this.art.head.tint = v.flush ? 0xff9a9a : 0xffffff;
    this.put(this.art.body, `${f}/body${place ? `-${seen}` : ''}`, look);
    for (const p of this.parts) if (p !== 'head' && p !== 'body') this.put(this.art[p], `${f}/${this.kit.art(p, seen)}`, look);
    // Esperando filhote, a barriga cresce.
    this.spots.body.scale.set(v.expecting ? 1.05 : 1, v.expecting ? 1.14 : 1);
    for (const slot of ['hat', 'eyes', 'neck'] as Slot[]) {
      const s = this.extras[slot], id = v.worn[slot];
      s.visible = !!id && !(seen === 'back' && slot === 'eyes');
      if (!id) continue;
      this.put(s, `item/${id}`);
      if (slot === 'neck') { this.caped = id === 'cape'; s.rotation = 0; }
      s.scale.set(slot === 'hat' ? Math.min(k, 1.2) : k);
      s.position.set(place ? (slot === 'eyes' ? -2 : 0) : Math.round(this.kit.wear[slot][0] * k), Math.round(this.kit.wear[slot][1] * k));
    }
    // A cabeça desce até a boca encostar no que ela come ou bebe, em qualquer idade.
    this.dip += ((v.bite ? 1 : 0) - this.dip) * Math.min(1, dt * 10);
    this.bite = v.bite ?? this.bite;
    // Olhar para trás: a cabeça gira sobre o pescoço, sem o corpo se mexer.
    this.headTurn += ((this.behind && seen === 'side' ? -1 : 1) - this.headTurn) * Math.min(1, dt * 7);
    this.spots.head.scale.x = abs(this.headTurn) < 0.35 ? 0.35 * Math.sign(this.headTurn || 1) : this.headTurn;
    // Vira de lado em vez de espelhar de uma vez.
    this.turn += (v.facing - this.turn) * Math.min(1, dt * 14);
    const side = abs(this.turn) < 0.45 ? 0.45 * Math.sign(this.turn || 1) : this.turn;
    this.root.scale.set((abs(side) > 0.95 ? Math.sign(side) : side) * size, size);
    this.root.scale.x *= 0.3 + 0.7 * Math.sin((this.spin * Math.PI) / 2);
    // Rolando na lama, tomba de lado em torno do meio do corpo.
    this.tilt += (tilt - this.tilt) * Math.min(1, dt * 9);
    if (abs(this.tilt) < 0.01) { this.root.rotation = 0; this.root.pivot.set(0, 0); this.reachDown(); return this.settle(v); }
    const sgn = Math.sign(this.root.scale.x) || 1, a = this.tilt * sgn, high = 10 * k, sunk = Math.min(1, abs(this.tilt) / 2.8) * 3.5 * k * size;
    this.root.rotation = a;
    // De costas, o corpo desce até encostar no chão.
    this.root.pivot.set((Math.sin(a) * high - sunk * Math.sin(a)) * sgn, -high + Math.cos(a) * high - sunk * Math.cos(a));
    this.settle(v);
  }
  private get places(): Place { return this.seen === 'side' ? this.kit.side : this.seen === 'back' ? this.kit.behind : this.kit.ahead; }
  /** O lugar de descanso de uma peça, na vista de agora. */
  protected rest(p: Part): readonly [number, number] { const [x, y] = (this.places.find(([q]) => q === p) ?? this.kit.side.find(([q]) => q === p))![1], [dx, dy] = this.kit.grown?.(p, this.stage, this.seen) ?? [0, 0]; return [x + dx, y + dy]; }
  /** As peças que pendem de outras (rabo, orelhas, pescoço) vão para o lugar por último, já com o corpo e a cabeça parados. */
  protected settle(_v: View): void {}
  /** Troca de vista com um giro rápido: as peças já entram no lugar, sem atravessar o corpo. */
  private face(seen: Seen, dt: number): void {
    this.spin = Math.min(1, this.spin + dt / SPIN);
    if (seen === this.seen) return;
    this.seen = seen;
    this.spin = 0;
    this.poseT = BLEND;
    const here = this.places.map(([q]) => q);
    for (const p of here) this.root.addChild(this.spots[p]);
    for (const p of this.parts) this.spots[p].visible = here.includes(p);
    // As patas mais longe de quem vê ficam na sombra.
    const far: Part[] = seen === 'side' ? ['legBB', 'legFB'] : seen === 'back' ? ['legFB', 'legF'] : ['legBB', 'legB'];
    for (const p of ['legBB', 'legFB', 'legB', 'legF'] as const) this.art[p].tint = far.includes(p) ? 0x9a9ab0 : 0xffffff;
  }
  protected reachDown(): void {
    this.dipHead();
    // De quatro patas, a capa cai para trás, sobre as costas, e se deita mais quando ela se abaixa. Não acompanha a cabeça.
    const s = this.extras.neck, h = this.spots.head;
    if (this.caped) s.rotation = Math.max(0.95, drape(-h.y - s.y * Math.cos(h.rotation) - s.x * Math.sin(h.rotation), s.scale.y)) - h.rotation;
  }
  /** Encosta a boca no que bebe ou come do chão: mede onde ela está e move a cabeça pela diferença. */
  private dipHead(): void {
    if (this.dip < 0.02 || !this.bite) return;
    const m = this.mouth(), s = this.root.scale, cap = (v: number) => Math.max(-9, Math.min(9, v)) * this.dip;
    this.spots.head.x += Math.round(cap((this.bite.x - m.x) / s.x));
    this.spots.head.y += Math.round(cap((this.bite.y - m.y) / s.y));
  }
  /** Que parte está neste ponto da tela. De quatro, a barriga é embaixo e as costas, em cima; o traseiro faz as vezes do rabo que ela não tem. */
  part(x: number, y: number): Touched {
    const p = pieceAt(['head', 'legF', 'legB', 'body', 'legFB', 'legBB'] as const, this.spots, this.art, x, y);
    if (p.name === 'head') return 'head';
    if (this.seen === 'back') return y > p.y ? 'tail' : 'back';
    if (p.name !== 'body' || this.seen === 'front') return 'belly';
    return (x - p.x) * (Math.sign(this.root.scale.x) || 1) < -p.w * 0.3 ? 'tail' : y > p.y + p.h * 0.1 ? 'belly' : 'back';
  }
  mouth(): { x: number; y: number } {
    const [x, y] = this.kit.mouth(this.stage), a = artDef(`${this.kit.id}/${this.stage}/${this.kit.face}`);
    const at = this.spots.head.toGlobal({ x: x - a.w * a.ox, y: y - a.h * a.oy });
    return this.root.parent!.toLocal(at);
  }
  protected put(s: Sprite, id: string, look = ''): void {
    const key = `${id}@${look}`;
    if (this.shown.get(s) === key) return;
    this.shown.set(s, key);
    const a = artDef(id);
    s.texture = tex(id, look);
    s.anchor.set(a.ox, a.oy);
  }

  /** Posição das peças, rosto, altura e tombo para a pose de agora. */
  protected shape(v: View): Shape {
    const t = this.t, k = this.calm ? 0.35 : 1, mood = v.mood, pt = this.poseT;
    let face: Face = MOOD_FACE[mood] ?? '', drop = 0, tilt = 0, seen: Seen = 'side';
    this.behind = false;
    if ((mood === 'happy' || mood === 'playful') && t % 9 < 2.5) face = 'happy';
    const blink = !face && t % 4.7 < 0.14;
    if (blink) face = 'closed';
    const breath = sin(t * 2) * 0.5 * k;
    let w: Tweak = { head: [0, breath * 0.6, 0], body: [0, breath * 0.2] };
    // Sentada: garupa no chão, patas da frente esticadas e cabeça erguida.
    const sitting = (): Tweak => ({ body: [-1, 1, -0.3], legB: [1, -1, -1.35], legBB: [3, -1, -1.35], legF: [-1, -2, 0], legFB: [-1, -2, 0], head: [-2, -3 + breath * 0.4, -0.12] });
    // Deitada: barriga no chão, patas recolhidas e cabeça baixa.
    const lying = (): Tweak => ({ body: [0, 4.5, 0], legB: [2, 3.5, -1.45], legBB: [3, 3.5, -1.45], legF: [-2, 3.5, 1.45], legFB: [-1, 3.5, 1.45], head: [1, 6.5 + breath * 0.3, 0.08] });
    // Cabeça ao chão, para beber, pastar e comer: o corpo inclina, as patas da frente dobram e o pescoço desce.
    const low = (s: number, chew: number): Tweak => ({ body: [0, s, 0.12 * s], head: [1 * s, 6 * s + chew, 0.55 * s], legF: [-1 * s, 1 * s, 0.2 * s], legFB: [-1 * s, 1 * s, 0.2 * s], legB: [0, 0, -0.04 * s], legBB: [0, 0, -0.04 * s] });
    const legs = (s: number, a: number): Tweak => ({ legF: [0, 0, s * a], legBB: [0, 0, s * a], legB: [0, 0, -s * a], legFB: [0, 0, -s * a] });

    switch (v.pose) {
      case 'walk': case 'run': case 'glide': {
        const run = v.pose === 'run', low = mood === 'sleepy' || mood === 'needy' ? 1.5 : 0, g = this.gait;
        g.step((v.gone ?? 0) / (this.kit.grow[v.life.stage] * v.life.size), this.kit.leg(v.life.stage), run ? 0.7 : 0.42, run ? 0.48 : 0.64);
        // Andando, uma pata de cada vez; correndo, em diagonal, como todo quadrúpede.
        const [b, f, bb, fb] = (run ? [0, 0.5, 0.5, 0] : [0, 0.25, 0.5, 0.75]).map((o) => g.leg(o)), lift = run ? 2.5 : 1.6;
        if (v.way) {
          // Para o fundo ou para a frente: a pata de apoio fica parada, e a garupa balança.
          const go = -v.way, s = g.wave(), step = (q: { turn: number; up: number }): [number, number] => [0, -Math.sin(q.turn) * this.kit.leg(v.life.stage) * go - q.up * lift], bob = -abs(s) * 0.7;
          seen = v.way > 0 ? 'back' : 'front';
          w = { legB: step(b), legF: step(f), legBB: step(bb), legFB: step(fb), body: [s * 0.6, bob, s * 0.04], head: [-s * 0.5, bob + low, -s * 0.03] };
          break;
        }
        const up = run ? -abs(g.wave()) * 1.4 : -abs(g.wave(2)) * 0.6;
        w = { legB: [0, -b.up * lift, b.turn], legF: [0, -f.up * lift, f.turn], legBB: [0, -bb.up * lift, bb.turn], legFB: [0, -fb.up * lift, fb.turn], body: [0, up], head: [run ? 1 : 0, up + low, run ? 0.06 : low * 0.04] };
        break;
      }
      case 'sit': case 'beg': case 'yawn': case 'read': case 'gather': case 'summon': case 'inhale':
        w = sitting();
        if (v.pose === 'beg') { w.head = [-2, -4 + breath * 0.4, -0.22]; face = mood === 'needy' ? 'sad' : face; }
        if (v.pose === 'yawn') { const y = t % 4; face = y < 1.6 ? 'open' : 'sleepy'; w.head = y < 1.6 ? [-3, -4, -0.3] : [-2, -2, 0.05]; }
        if (v.pose === 'read') { const line = (t % 3.2) / 3.2; w.head = [-2 + line, -2, 0.08 + line * 0.05]; face = t % 47 > 41 ? 'sleepy' : blink ? 'closed' : ''; }
        if (v.pose === 'gather' || v.pose === 'inhale') face = 'closed';
        if (v.pose === 'summon') { face = 'open'; w.head = [-3, -4, -0.4]; }
        break;
      case 'eat': {
        // Come do chão: baixa a cabeça até a comida e mastiga.
        const bite = pt > 0.45 && sin(t * 9) > 0;
        face = bite ? 'open' : 'closed';
        w = low(Math.min(1, pt / 0.4), bite ? -0.5 : 0);
        break;
      }
      case 'lie': w = lying(); drop = 0; face = t % 6 < 3.5 ? 'closed' : face; break;
      case 'sleep': case 'hide': w = lying(); face = 'closed'; w.head = [1, 7.5, 0.16]; break;
      case 'bored': w = lying(); face = t % 6 < 1 ? '' : 'sleepy'; break;
      case 'sulk': w = { ...lying(), head: [-1, 6, -0.3] }; face = 'closed'; break;
      case 'look': case 'smoke': case 'sneeze': case 'breathe': case 'spit': w.head = [1, -2 + breath, -0.2]; break;
      case 'gaze': w.head = [-1, -3 + breath, -0.5]; break;
      // Baixa o pescoço até a água, sem soltar a cabeça do corpo.
      case 'drink': {
        // Suga a água com o focinho encostado: o corpo se inclina, as patas da frente cedem e a bochecha mexe.
        face = 'closed';
        w = low(1, sin(t * 6) * 0.35 * k);
        w.body = [1, 1.5, 0.17]; w.legF = [1, 0.5, 0.12]; w.legFB = [2, 0.5, 0.02];
        break;
      }
      case 'gulp': { const q = abs(sin(pt * 5)) * k; face = pt < 0.9 ? 'closed' : 'happy'; w = { body: [0, 0.5, 0.05], head: [1.5, -q * 0.7, -0.16 - q * 0.04] }; break; }
      case 'front': case 'back': seen = v.pose; w = { head: [0, breath], body: [0, breath * 0.3] }; break;
      // No carinho: a cabeça se esfrega na mão, de olhos fechados.
      case 'nuzzle': { const s = sin(t * 4) * k; face = 'closed'; w = { body: [0.6, 0, 0.02], head: [1.5 + s * 0.7, s * 0.6, -0.1 + s * 0.06] }; break; }
      // Rola de costas e mostra a barriga, com as patas moles no ar.
      case 'roll': { const s = sin(t * 2.6) * k; face = t % 3 < 2.2 ? 'happy' : 'closed'; tilt = 2.85 + s * 0.06; w = { body: [0, 0, 0], head: [0.5, 5, -0.35 + s * 0.05], legF: [0, -1, 0.35 + s * 0.16], legFB: [0, -1, 0.1 - s * 0.16], legB: [0, -1, -0.35 - s * 0.14], legBB: [0, -1, -0.1 + s * 0.14] }; break; }
      case 'arch': { const s = Math.min(1, pt / 0.4); face = 'closed'; w = { body: [0, -1.5 * s, 0.04 * s], head: [1.5 * s, 2 * s + breath, 0.18 * s], legF: [-1 * s, 0, 0.08 * s], legB: [1 * s, 0, -0.08 * s] }; break; }
      case 'startle': { const s = Math.max(0, 1 - pt / 0.5); drop = -3 * s * (pt < 0.12 ? pt / 0.12 : 1); face = ''; w = { body: [-1 * s, 0, -0.05 * s], head: [-1.5 * s, -2 * s, -0.16 * s] }; break; }
      case 'chase': { const s = sin(t * 5) * k; this.behind = true; face = 'happy'; w = { body: [s * 0.5, 0, 0], head: [1, 1.5 + s * 0.4, -0.2 + s * 0.05], legF: [0, Math.min(0, s * -2)], legB: [0, Math.min(0, s * 2)] }; break; }
      // De quatro patas, o aceno é com a cabeça e uma pata da frente.
      case 'wave': { const s = sin(t * 5) * k; face = 'happy'; w = { body: [-0.5, 0, -0.05], head: [0, -1 + s * 1.2, -0.12 + s * 0.06], legF: [2, -3, -0.9 + s * 0.2] }; break; }
      // Parada: movimentos lentos e pequenos, que mal se notam.
      case 'shift': { const s = sin(t * 0.9) * k; w = { body: [s * 0.8, abs(s) * 0.3, s * 0.02], head: [s * 0.6, breath * 0.6, 0], legB: [0, s > 0.55 ? -1 : 0], legF: [0, s < -0.55 ? -1 : 0] }; break; }
      case 'around': { const q = (t % 7) / 7, s = q < 0.12 ? 0 : q < 0.45 ? 1 : q < 0.58 ? 0 : q < 0.9 ? -1 : 0; this.behind = s < 0; w.head = [s < 0 ? 1 : s, breath * 0.6 - abs(s), s * 0.06]; break; }
      case 'doze': { const q = (t % 5) / 5, dip = q < 0.8 ? q / 0.8 : (1 - q) / 0.2; face = 'closed'; w = { body: [0, 0.3, 0.02], head: [0.5, 0.5 + dip * 3, 0.05 + dip * 0.2] }; break; }
      case 'preen': { this.behind = true; const s = sin(t * 5) * k * (t % 3 < 1.8 ? 1 : 0.1); face = 'closed'; w = { body: [0, 0, -0.03], head: [1, 2.5 + s * 0.7, -0.38 + s * 0.05] }; break; }
      case 'wiggle': { const s = sin(t * 7) * k; face = blink ? 'closed' : 'happy'; w = { body: [s * 0.7, 0.5, 0.06], head: [1, 1.5 + breath, 0.06], legB: [s * 0.4, 0], legBB: [s * 0.4, 0] }; break; }
      case 'tap': { const s = Math.max(0, sin(t * 8)) * k; w = { ...w, legF: [0.5, -s * 1.6, -s * 0.14] }; break; }
      case 'wipe': { const s = sin(t * 8) * k; face = 'closed'; w = { body: [s * 0.4, 0, 0.05], head: [1, 3 + breath, 0.3], legF: [0, Math.min(0, -s * 2.4)], legFB: [0, Math.min(0, s * 2.4)] }; break; }
      case 'hop':
        face = 'happy';
        drop = -abs(sin(t * 6)) * 4 * k;
        w = { ...legs(sin(t * 12), 0.3), head: [0, -1, -0.08] };
        break;
      case 'bow': face = 'happy'; drop = -abs(sin(t * 5)) * 1.2 * k; w = { body: [1, 1, 0.16], head: [2, 4, 0.12], legF: [2, -1, -0.7], legFB: [2, -1, -0.7] }; break;
      case 'proud': face = t % 3 < 2 ? 'closed' : 'happy'; w = { body: [0, -1, -0.06], head: [-1, -3 + breath, -0.3] }; break;
      case 'angry': {
        const s = sin(t * 12) > 0 ? -1.5 : 0;
        face = 'angry';
        w = { body: [1, 0, 0.05], head: [2, 1 + sin(t * 24) * 0.4 * k, 0.1], legF: [0, s, 0], legFB: [0, -1.5 - s, 0] };
        break;
      }
      case 'belly': w = { ...w, head: [1, 3, 0.45] }; break;
      case 'pant': face = 'open'; w.head = [1, 1 + abs(sin(t * 7)) * 1.2 * k, 0.05]; w.body = [0, abs(sin(t * 7)) * 0.5 * k]; break;
      case 'stretch': {
        const s = Math.min(1, pt / 0.6);
        face = pt < 1.3 ? 'open' : 'closed';
        w = { body: [0, 1, 0.2 * s], legF: [5 * s, -1, -0.9 * s], legFB: [5 * s, -1, -0.9 * s], head: [3 * s, 4 * s, 0.12] };
        break;
      }
      case 'refuse': face = t % 1.9 < 1.2 ? 'closed' : ''; w.head = [sin(t * 9) * 1.5, -1, -0.18]; break;
      case 'lick': case 'taste': case 'fan': face = t % 0.7 < 0.4 ? 'open' : 'happy'; w.head = [0, -1 + breath, -0.25]; break;
      case 'dig': { const s = sin(t * 16); face = 'closed'; w = { body: [1, 1, 0.2], head: [3, 4 + s * 0.4, 0.2], legF: [2 + s * 2, -1 + s, -0.6 + s * 0.6], legFB: [2 - s * 2, -1 - s, -0.6 - s * 0.6] }; break; }
      case 'tidy': { const s = sin(t * 6); face = 'closed'; w = { body: [0, 0, 0.05], head: [-2, 3 + s * 0.6 * k, 0.55] }; break; }
      case 'scratch': face = 'closed'; w = { ...sitting(), legB: [6, -7 + sin(t * 18) * 1.2 * k, -2.5], head: [-1, -4, 0.2] }; break;
      case 'held': {
        const s = sin(t * 5);
        face = mood === 'nervous' || mood === 'furious' ? 'angry' : t % 3 < 2 ? '' : 'happy';
        w = { body: [0, 1], head: [0, 1 + s * 0.4 * k, -0.06], legF: [0, 1, 0.3 + s * 0.25 * k], legFB: [0, 1, 0.2 - s * 0.25 * k], legB: [0, 1, -0.3 - s * 0.25 * k], legBB: [0, 1, -0.2 + s * 0.25 * k] };
        break;
      }
      case 'wallow': {
        // Deitada na lama, rebolando o corpo e batendo as patas.
        const s = sin(t * 7) * k;
        face = t % 2 < 1.3 ? 'happy' : 'closed';
        w = { ...lying(), body: [s * 0.6, 4.5, s * 0.08], head: [1, 6, 0.08 + s * 0.06], legF: [-2, 3.5, 1.2 + s * 0.4], legB: [2, 3.5, -1.2 - s * 0.4] };
        break;
      }
      case 'shake': { const s = sin(t * 34); face = 'closed'; w = { body: [s * 0.8, 0, s * 0.05], head: [s * -1.4, 0, s * 0.12] }; break; }
      case 'shiver': { const s = sin(t * 38) * 0.7 * k; face = 'closed'; w = { body: [s, 0], head: [-s, 1, 0.06], legF: [s, 0], legB: [-s, 0] }; break; }
    }
    if (v.react?.kind === 'wag') { if (!face) face = 'happy'; }
    else if (v.react) face = v.react.kind === 'angry' ? 'angry' : 'sleepy';
    return { w, face, drop, tilt, seen };
  }
}
