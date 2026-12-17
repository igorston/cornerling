import { dragon } from './dragon';
import type { Species } from './species';

/** Todos os pets disponíveis. O primeiro é o de quem está começando. */
export const SPECIES: Species[] = [dragon];
export const speciesById = (id: unknown): Species => SPECIES.find((s) => s.id === id) ?? SPECIES[0];
