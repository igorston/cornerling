import { Quad, type Face, type Kit, type Shape, type Tweak } from '../quad';
import type { View } from '../rigs';
import type { Stage } from '../species';
import { dog } from './index';
import { DIMS, EARS, frontOf, lift, GROW, HEAD, mouthOf } from './parts';

const KIT: Kit = {
  id: 'dog', leg: (stage) => 8 + lift(stage), grow: GROW, mouth: mouthOf, face: 'bare', front: frontOf,
  art: (p, seen) => (p === 'legB' || p === 'legBB' ? 'hind' : p === 'legF' || p === 'legFB' ? 'leg' : p === 'tail' ? (seen === 'back' ? 'tail-back' : 'tail') : p === 'neck' ? 'neck' : 'ear'),
  side: [['tail', [-10, -14]], ['legBB', [-5, -8]], ['legFB', [8, -8]], ['earB', [11, -24]], ['body', [0, -5]], ['legB', [-7, -8]], ['legF', [6, -8]], ['neck', [7, -12]], ['head', [9, -17]], ['earF', [7, -24]]],
  behind: [['head', [0, -16]], ['legFB', [-3, -8]], ['legF', [3, -8]], ['body', [0, -5]], ['legBB', [-4, -8]], ['legB', [4, -8]], ['tail', [0, -9]]],
  ahead: [['legBB', [-4, -8]], ['legB', [4, -8]], ['body', [0, -5]], ['legFB', [-3, -8]], ['legF', [3, -8]], ['head', [0, -14]]],
  grown: (p, stage, seen) => {
    const up = -lift(stage), e = longer(stage), [nx, ny] = DIMS[stage].neck;
    if (p === 'head') return seen === 'side' ? [e + nx, up - ny - taller(stage) * 0.5] : [0, up - ny * (seen === 'back' ? 0.1 : 0.3) - taller(stage) * 0.5];
    if (seen !== 'side') return [0, up];
    return p === 'legF' || p === 'legFB' ? [e, up] : p === 'legB' || p === 'legBB' ? [-e, up] : [0, up];
  },
  wear: { hat: [2, -10], eyes: [4, -6], neck: [-1, 3] },
};
const sin = Math.sin, abs = Math.abs;
/** O quanto o corpo de cada idade é mais comprido que o do filhote, para cada lado. */
const longer = (stage: Stage): number => (DIMS[stage].body[0] - DIMS.baby.body[0]) / 2, taller = (stage: Stage): number => DIMS[stage].body[1] - DIMS.baby.body[1];
/** Do meio do chão do corpo até o ombro e até a raiz do rabo; do ombro até a nuca, em repouso. */
const SHOULDER = [6.5, -7.5], RUMP = [-10, -9], NECK = Math.hypot(2.5, 4.5);

/** O cachorro: o que todo quadrúpede faz, mais o rabo, as orelhas soltas e o pescoço. */
export class Rig extends Quad {
  private flop = 0;
  private wag = 0;
  private tuck = 0;
  private lastHead = 0;
  constructor(calm: boolean) { super(calm, KIT); }

  protected override shape(v: View): Shape {
    const s = super.shape(v), t = this.t, k = this.calm ? 0.35 : 1, pt = this.poseT, breath = sin(t * 2) * 0.5 * k, L = lift(v.life.stage), N = DIMS[v.life.stage].neck[1];
    // Sentado: garupa no chão, peito erguido e as patas da frente retas.
    const sit = (head: [number, number, number]): Tweak => ({ body: [-L * 0.3, 2 + L * 0.8, -0.52 - L * 0.05], legB: [4, 1 + L * 0.9, -1.2], legBB: [5, 1 + L * 0.9, -1.2], legF: [-2 - L * 0.4, 0, 0.04], legFB: [-2 - L * 0.4, 0, 0], head: [head[0] - L * 0.6, head[1] + L * 0.1, head[2]] });
    // Deitado como uma esfinge: as patas da frente à frente do peito.
    const lie = (head: [number, number, number]): Tweak => ({ body: [0, 5 + L, 0.02], legB: [2, 5 + L, -1.3], legBB: [3, 5 + L, -1.3], legF: [1 - L * 0.5, 5.6 + L, -1.45], legFB: [2 - L * 0.5, 5.6 + L, -1.45], head: [head[0], head[1] + L, head[2]] });
    // A cabeça vai ao chão com o corpo inclinado e o pescoço esticado, sem se dobrar sobre si.
    const low = (q: number, chew = 0): Tweak => ({ body: [1 * q, 1.5 * q, 0.2 * q], legF: [1.5 * q, 0, -0.1 * q], legFB: [1.5 * q, 0, -0.16 * q], legB: [0, 0, -0.04 * q], legBB: [0, 0, -0.04 * q], head: [(3 + L * 0.4) * q, (12 + L + N * 0.9) * q + chew, (0.5 + L * 0.03) * q] });
    const grin: Face = s.face === 'happy' && t % 9 < 2.5 ? 'tongue' : s.face;
    switch (v.pose) {
      case 'sit': case 'idle': s.face = grin; if (v.pose === 'sit') s.w = sit([-4, -4 + breath * 0.4, -0.06]); break;
      case 'gather': case 'inhale': case 'summon': s.w = sit([-4, -5 + breath * 0.4, v.pose === 'summon' ? -0.5 : -0.16]); break;
      case 'beg': s.w = sit([-4, -5 + breath * 0.4, -0.2 + sin(t * 0.8) * 0.06]); break;
      case 'yawn': s.w = sit(t % 4 < 1.6 ? [-5, -5, -0.36] : [-4, -3, 0.04]); break;
      case 'read': { const line = (t % 3.2) / 3.2; s.w = lie([-1 + line, 3, 0.14 + line * 0.06]); break; }
      case 'scratch': s.w = { ...sit([-5, -3, 0.24]), legB: [6, -5 + sin(t * 18) * 1.2 * k, -2.3] }; break;
      case 'lie': s.w = lie([1, 4 + breath * 0.3, 0]); break;
      case 'bored': s.w = lie([2, 8.5 + N * 0.7, 0.05]); break;
      case 'sulk': s.w = lie([0, 8 + N * 0.7, -0.1]); break;
      case 'sleep': case 'hide': s.w = lie([3, 11 + N * 0.9 + breath * 0.2, 0.06]); break;
      case 'eat': s.w = low(Math.min(1, pt / 0.4), pt > 0.45 && sin(t * 9) > 0 ? -0.6 : 0); break;
      case 'drink': s.face = 'closed'; s.w = low(1, sin(t * 7) * 0.5 * k); break;
      case 'gulp': s.w = { body: [0, 0.5, 0.04], head: [1, -abs(sin(pt * 5)) * 0.7 * k, -0.12] }; break;
      // O convite para brincar: o peito no chão e a garupa para cima.
      case 'bow': { s.face = 'tongue'; const q = Math.min(1, pt / 0.25), b = abs(sin(t * 5)) * k; s.w = { body: [0, (2 + L * 0.5) * q, (0.34 + L * 0.03) * q], legF: [5 * q, (3 + L * 0.9) * q, -1.05 * q], legFB: [6 * q, (3 + L * 0.9) * q, -1.05 * q], head: [2 * q, (7 + L * 0.9) * q - b, 0.02] }; s.drop = 0; break; }
      case 'stretch': { const q = Math.min(1, pt / 0.6); s.w = { body: [0, (2 + L * 0.5) * q, (0.32 + L * 0.03) * q], legF: [6 * q, (3 + L * 0.9) * q, -1.1 * q], legFB: [6 * q, (3 + L * 0.9) * q, -1.1 * q], head: [2 * q, (6 + L * 0.9) * q, -0.2 * q] }; break; }
      // De costas, a cabeça fica na altura do corpo, e as orelhas caem para o chão.
      case 'roll': s.tilt = 3; s.face = t % 3 < 2.2 ? 'tongue' : 'closed'; s.w = { ...s.w, body: [0, 1, 0], head: [1, 15.5 + N * 1.4, -0.12 + sin(t * 2.6) * 0.05 * k] }; break;
      case 'pant': case 'lick': case 'fan': s.face = 'tongue'; break;
      case 'hop': case 'wiggle': s.face = 'tongue'; break;
      case 'run': case 'walk': if (s.face === 'happy') s.face = 'tongue'; break;
      case 'dig': { const q = sin(t * 14) * k; s.w = { body: [1, 1.5, 0.24], head: [3, 9 + L + N * 0.5 + q * 0.4, 0.4], legF: [3 + q * 2, 0, -0.7 + q * 0.5], legFB: [3 - q * 2, 0, -0.7 - q * 0.5] }; break; }
      case 'tidy': s.w = low(0.8, sin(t * 6) * 0.6 * k); s.face = 'closed'; break;
      case 'belly': s.w.head = [1, 4, 0.4]; break;
    }
    // O pescoço, as orelhas e o rabo se ajeitam em `settle`; aqui, só de costas o rabo tem lugar próprio.
    return s;
  }

  protected override settle(v: View): void {
    if (this.seen === 'front') return;
    const k = GROW[this.stage], { body, head, neck, tail, earF, earB } = this.spots, dt = Math.min(0.1, Math.max(0, this.t - this.lastT)), m = v.mood;
    this.lastT = this.t;
    // Rabo: abana contente, em turnos; pende baixo quando está triste ou com medo; quieto ao dormir.
    const glad = v.react?.kind === 'wag' || ['hop', 'bow', 'wiggle', 'nuzzle', 'wave', 'roll', 'chase', 'lick'].includes(v.pose), down = v.pose === 'sleep' || v.pose === 'hide' || v.pose === 'lie' || v.pose === 'bored' || v.pose === 'sulk';
    const low = m === 'needy' || m === 'gloomy' || m === 'nervous' || m === 'sulky', bout = (m === 'happy' || m === 'playful') && !down && this.t % 12 < 3;
    this.wag += ((glad ? 1 : bout ? 0.7 : v.pose === 'walk' || v.pose === 'run' ? 0.3 : 0) - this.wag) * Math.min(1, dt * 4);
    this.tuck += ((down ? 0.85 : low ? 1 : 0) - this.tuck) * Math.min(1, dt * 3);
    const beat = sin(this.t * 10) * this.wag * (this.calm ? 0.35 : 1);
    if (this.seen === 'back') { tail.rotation = beat * 0.5 + body.rotation; tail.scale.y = 1 - this.tuck * 0.3; return; }
    tail.scale.y = 1;
    const at = ([x, y]: number[]): [number, number] => { const c = Math.cos(body.rotation), s = sin(body.rotation); return [body.x + (x * c - y * s) * k, body.y + (x * s + y * c) * k]; };
    const e = longer(this.stage), h = taller(this.stage), [tx, ty] = at([RUMP[0] - e, RUMP[1] - h * 0.6]), [nx, ny] = at([SHOULDER[0] + e, SHOULDER[1] - h * 0.6]);
    tail.position.set(Math.round(tx), Math.round(ty));
    tail.rotation = body.rotation * 0.6 + beat * 0.32 - this.tuck * 1.35;
    // Pescoço: do ombro à nuca, onde quer que ela esteja.
    const dx = head.x - nx, dy = head.y - ny, far = Math.hypot(dx, dy) / k;
    neck.position.set(Math.round(nx), Math.round(ny));
    neck.rotation = Math.atan2(dx, -dy);
    neck.scale.y = Math.max(0.85, Math.min(1.7, 0.45 + (far / NECK) * 0.55));
    // Orelhas: a caída pende sempre para baixo e se atrasa; a em pé acompanha a cabeça e se deita quando ele se abate.
    const up = dog.variants[v.life.element]?.marks.includes('perk'), hr = head.rotation, turn = head.scale.x, speed = (hr - this.lastHead) / Math.max(dt, 0.016);
    this.lastHead = hr;
    const breeze = v.pose === 'run' ? 0.55 + sin(this.t * 11) * 0.22 : v.pose === 'walk' ? 0.08 + this.gait.wave(2) * 0.08 : v.pose === 'hop' || v.pose === 'shake' ? sin(this.t * 12) * 0.3 : 0;
    const want = up ? hr - (low || down ? 0.7 : v.pose === 'run' ? 0.45 : 0) : (v.pose === 'roll' ? -this.tilt * 0.74 : hr * 0.35) + breeze * (this.calm ? 0.4 : 1) - Math.max(-0.5, Math.min(0.5, speed * 0.12));
    this.flop += (want - this.flop) * Math.min(1, dt * 9);
    for (const [e, [x, y]] of [[earF, EARS.near], [earB, EARS.far]] as const) {
      const ex = (x - HEAD.w * HEAD.ox) * k * turn, ey = (y - HEAD.h * HEAD.oy) * k, c = Math.cos(hr), s = sin(hr);
      e.position.set(Math.round(head.x + ex * c - ey * s), Math.round(head.y + ex * s + ey * c));
      e.rotation = this.flop;
      e.scale.x = turn;
    }
  }
  private lastT = 0;
}
