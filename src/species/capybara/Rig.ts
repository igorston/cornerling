import { Quad, type Kit } from '../quad';
import { frontOf, GROW, mouthOf } from './parts';

/** A capivara não tem pescoço, rabo nem orelhas à parte: só o que todo quadrúpede tem. */
const KIT: Kit = {
  id: 'capybara', leg: () => 7, grow: GROW, mouth: mouthOf, face: 'head', front: frontOf, art: () => 'leg',
  side: [['legBB', [-7, -7]], ['legFB', [9, -7]], ['body', [0, -3]], ['legB', [-9, -7]], ['legF', [7, -7]], ['head', [10, -13]]],
  // A cabeça aparece por cima da garupa, ou à frente do corpo.
  behind: [['head', [0, -13]], ['legFB', [-4, -8]], ['legF', [4, -8]], ['body', [0, -3]], ['legBB', [-5, -7]], ['legB', [5, -7]]],
  ahead: [['legBB', [-5, -8]], ['legB', [5, -8]], ['body', [0, -4]], ['legFB', [-4, -7]], ['legF', [4, -7]], ['head', [0, -8]]],
  wear: { hat: [3, -8], eyes: [5, -5], neck: [-2, 3] },
};
export class Rig extends Quad { constructor(calm: boolean) { super(calm, KIT); } }
