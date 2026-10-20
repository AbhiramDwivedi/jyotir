/** Functional nature of the grahas per lagna (docs/spec/functional-nature.json, profile north-indian@1). */
import type { Graha, SignIndex } from '@jyotir/engine';
import { FUNCTIONAL_NATURE } from '../data/functional-nature.js';
import type { DisputedEntry, FunctionalNatureEntry, LagnaName } from './types.js';
import { LAGNA_NAMES } from './types.js';

export type * from './types.js';
export { LAGNA_NAMES } from './types.js';
export { functionalNatureProblems, isFunctionalNatureTable } from './validate.js';

const lagnaName = (s: SignIndex): LagnaName => LAGNA_NAMES[s];

/** The static functional nature of a graha for a lagna sign. Rahu/Ketu are `conditional` (BPHS 34.16-17). */
export function functionalNature(lagnaSign: SignIndex, graha: Graha): FunctionalNatureEntry {
  return FUNCTIONAL_NATURE[lagnaName(lagnaSign)].grahas[graha];
}

export function yogakarakas(lagnaSign: SignIndex): readonly Graha[] {
  return FUNCTIONAL_NATURE[lagnaName(lagnaSign)].yogakaraka;
}

export interface LocatedDispute extends DisputedEntry {
  readonly lagna: LagnaName;
}

/** Every disputed entry (functional-nature.md section 6), optionally for one lagna. */
export function disputedEntries(lagnaSign?: SignIndex): readonly LocatedDispute[] {
  const lagnas = lagnaSign === undefined ? LAGNA_NAMES : [lagnaName(lagnaSign)];
  return lagnas.flatMap((lagna) => FUNCTIONAL_NATURE[lagna].disputed.map((d) => ({ ...d, lagna })));
}
