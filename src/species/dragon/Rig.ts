import { Container, Sprite } from 'pixi.js';
import { artDef } from '../../art/manifest';
import { tex } from '../../art/textures';
import type { Mood } from '../../core/mood';
import type { Pose } from '../../core/pet';
import type { Slot } from '../../core/shop';
import type { View } from '../rigs';
import type { Stage } from '../species';
import { BACK, GROW, mouthOf, type Face } from './parts';

const PARTS = ['tail', 'armB', 'legB', 'body', 'legF', 'neck', 'head', 'wing', 'armF', 'wingR'] as const;
type Part = (typeof PARTS)[number];
type Spot = [x: number, y: number, rot: number];
/** Deslocamento e giro de uma peça em relação à posição de descanso, nas medidas do filhote. */
type Tweak = Partial<Record<Part, [dx: number, dy: number, rot?: number]>>;

/** Posição de descanso das peças. A origem fica no chão, entre os pés; y negativo é para cima. */
const BASE: Record<Part, [number, number]> = {
  tail: [-7, -9], armB: [7, -19], legB: [4, -8], body: [0, -5], legF: [-3, -8], neck: [3, -22], head: [3, -23], wing: [-4, -18], armF: [4, -18], wingR: [-4, -18],
};
/** Na vista de costas, cada peça vai para o lugar próprio, na ordem de trás para a frente (o rabo é o mais perto de quem vê). */
const BEHIND: [Part, readonly [number, number], mirror: boolean][] = [
  ['legB', BACK.legL, true], ['legF', BACK.legR, false], ['body', BACK.body, false], ['neck', BACK.neck, false], ['head', BACK.head, false],
  ['wing', BACK.wingL, false], ['wingR', BACK.wingR, true], ['tail', BACK.tail, false],
];
/** Duração do giro rápido entre perfil e costas. */
const SPIN = 0.22;
/** Onde os enfeites ficam na cabeça de cada idade, a partir do pescoço. */
const WEAR: Record<Stage, Record<Exclude<Slot, 'neck'>, [number, number]>> = {
  baby: { hat: [1, -18], eyes: [5, -13] },
  teen: { hat: [0, -19], eyes: [5, -14] },
  adult: { hat: [0, -20], eyes: [6, -15] },
};
const MOOD_FACE: Partial<Record<Mood, Face>> = { needy: 'sad', sleepy: 'sleepy', nervous: 'angry', furious: 'angry', sulky: 'side' };
const BLEND = 0.25;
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
  private back = false;
  private spin = 1;
  private peek = false;
  private headSpin = 1;
  private tilt = 0;
  private stage: Stage = 'baby';

  constructor(public calm: boolean) {
    for (const name of PARTS) {
      const spot = new Container(), s = new Sprite();
      if (name === 'armB' || name === 'legB') s.tint = 0x9a9ab0;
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
    this.spots.wingR.visible = false;
  }

  update(v: View, dt: number): void {
    this.t += dt;
    this.poseT += dt;
    if (v.pose !== this.pose) {
      this.pose = v.pose;
      this.poseT = 0;
      for (const p of PARTS) this.from[p] = [...this.now[p]];
    }
    const { w, face, drop, back, tilt } = this.shape(v), { stage, element, size } = v.life, k = GROW[stage];
    this.stage = stage;
    this.face(back, back && face === 'side', dt);
    const m = Math.min(1, this.poseT / BLEND), mix = m * m * (3 - 2 * m);
    for (const p of PARTS) {
      const [bx, by] = this.back ? BEHIND.find(([q]) => q === p)?.[1] ?? BASE[p] : BASE[p], [dx, dy, r = 0] = w[p] ?? (p === 'neck' ? w.head ?? [0, 0] : [0, 0]);
      const to: Spot = [(bx + dx) * k, (by + dy + drop) * k, p === 'neck' ? 0 : r], a = this.from[p], spot = this.spots[p];
      const cur = this.now[p] = [a[0] + (to[0] - a[0]) * mix, a[1] + (to[1] - a[1]) * mix, a[2] + (to[2] - a[2]) * mix];
      spot.position.set(Math.round(cur[0]), Math.round(cur[1]));
      spot.rotation = cur[2];
    }
    const f = `dragon/${stage}`;
    for (const p of PARTS) if (p !== 'neck') {
      const id = p === 'head' ? (back && face !== 'side' ? 'head-back' : face ? `head-${face}` : 'head') : `${p.replace(/[BFR]$/, '')}${back && !p.startsWith('wing') && !p.startsWith('arm') ? '-back' : ''}`;
      this.put(this.art[p], `${f}/${id}`, `dragon:${v.flush && p === 'head' ? 'fire' : element}`);
    }
    for (const slot of ['hat', 'eyes', 'neck'] as Slot[]) {
      const s = this.extras[slot], id = v.worn[slot];
      s.visible = !!id && !(back && slot === 'eyes' && face !== 'side');
      if (!id) continue;
      this.put(s, `item/${id}`, '');
      s.scale.set(slot === 'hat' ? Math.min(k, 1.2) : k);
      const at = slot === 'neck' ? [0, 0] : WEAR[stage][slot];
      // De costas o chapéu fica no meio da nuca; espiando, acompanha o perfil.
      if (back && slot === 'hat' && face !== 'side') { s.position.set(0, at[1]); continue; }
      s.position.set(at[0], at[1]);
    }
    // Vira de lado em vez de espelhar de uma vez.
    this.turn += (v.facing - this.turn) * Math.min(1, dt * 14);
    const side = abs(this.turn) < 0.45 ? 0.45 * Math.sign(this.turn || 1) : this.turn;
    this.root.scale.set((abs(side) > 0.95 ? Math.sign(side) : side) * size, size);
    const turnIn = (v: number) => 0.3 + 0.7 * Math.sin((Math.min(1, v) * Math.PI) / 2);
    this.root.scale.x *= turnIn(this.spin);
    this.spots.head.scale.x = turnIn(this.headSpin);
    // De costas para o chão, a asa fica escondida embaixo dele.
    this.spots.wing.visible = v.pose !== 'wallow';
    // Tomba o corpo inteiro em torno do meio, e o apoia no chão pelas costas.
    this.tilt += (tilt - this.tilt) * Math.min(1, dt * 9);
    if (Math.abs(this.tilt) < 0.01) { this.root.rotation = 0; this.root.pivot.set(0, 0); return; }
    const side2 = Math.sign(this.root.scale.x) || 1, a = this.tilt * side2, part = Math.min(1, Math.abs(this.tilt) / 1.5), mid = 20 * k, high = (20 - 8 * part) * k;
    this.root.rotation = a;
    this.root.pivot.set(Math.sin(a) * high * side2, -mid + Math.cos(a) * high);
  }
  /** Troca entre perfil e costas com um giro rápido: as peças já entram no lugar, sem atravessar o corpo. */
  private face(back: boolean, peek: boolean, dt: number): void {
    this.spin = Math.min(1, this.spin + dt / SPIN);
    this.headSpin = Math.min(1, this.headSpin + dt / SPIN);
    if (peek !== this.peek) { this.peek = peek; this.headSpin = 0; }
    if (back === this.back) return;
    this.back = back;
    this.spin = 0;
    this.poseT = BLEND;
    this.spots.armF.visible = this.spots.armB.visible = !back;
    this.spots.wingR.visible = back;
    for (const p of PARTS) this.spots[p].scale.x = 1;
    this.art.legB.tint = back ? 0xffffff : 0x9a9ab0;
    for (const p of back ? BEHIND.map(([q]) => q) : PARTS) this.root.addChild(this.spots[p]);
    if (back) for (const [p, , mirror] of BEHIND) this.spots[p].scale.x = mirror ? -1 : 1;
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
  private shape(v: View): { w: Tweak; face: Face; drop: number; back: boolean; tilt: number } {
    const t = this.t, k = this.calm ? 0.35 : 1, mood = v.mood, pt = this.poseT;
    let face: Face = MOOD_FACE[mood] ?? '', drop = 0, back = false, tilt = 0;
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
        const run = v.pose === 'run', f = run ? 13 : droop || mood === 'sulky' || mood === 'bored' ? 5 : 7, a = run ? 0.75 : 0.45;
        const s = sin(t * f), up = -abs(s) * (mood === 'playful' ? 2.6 : 1.6), low = droop + (mood === 'sulky' || mood === 'bored' ? 2 : 0);
        w = {
          body: [0, up], head: [run ? 3 : 1, up + low, run ? 0.08 : low * 0.04], legF: [0, 0, s * a], legB: [0, 0, -s * a],
          armF: [0, up, -s * a], armB: [0, up, s * a], tail: [0, up, s * 0.16], wing: [0, up, run ? s * 0.22 : 0],
        };
        if (v.prey !== undefined && v.prey < 34) face = 'open';
        break;
      }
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
      // Os maiores se agacham, para o sopro ter espaço até a nuvem.
      case 'skyward': face = 'open'; drop = v.life.stage === 'adult' ? 5 : v.life.stage === 'teen' ? 2 : 0; w = { legF: [4, -drop, -0.7], legB: [4, -drop, -0.7], body: [-1, 0, -0.16], head: [-2, -1 + sin(t * 30) * 0.4 * k, -1], wing: [0, -1, 0.5 + sin(t * 8) * 0.08 * k], tail: [0, 0, 0.12], armF: [-2, 0, 0.9], armB: [-2, 0, 0.9] }; break;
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
        const bite = sin(t * 11) > 0;
        face = bite ? 'open' : 'closed';
        w = { ...w, head: [4, 9 + (bite ? -1 : 0), 0.22], body: [1, 0, 0.14] };
        break;
      }
      case 'lick': face = t % 0.7 < 0.4 ? 'tongue' : 'happy'; w.head = [1, breath, -0.06]; w.tail = wag(5, 0.15); break;
      case 'drink': face = 'closed'; w = { ...w, head: [6, 10 + sin(t * 6) * k, 0.28], body: [1, 0, 0.16] }; break;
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
        back = true;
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
    if (v.react?.kind === 'wag' && !back) { w.tail = wag(13, 0.35); if (!face) face = 'happy'; }
    else if (v.react && !back) {
      face = v.react.kind === 'angry' ? 'angry' : 'side';
      if (v.react.kind === 'angry') w.tail = [0, sin(t * 11) > 0 ? -2 : 2, sin(t * 11) * 0.3];
    }
    return { w, face, drop, back, tilt };
  }
}
