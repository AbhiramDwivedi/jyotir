/** Frame merging: decision-tables.md sections 3.1, 3.2 and 3.4. */
import type { FamilyState } from '../types.js';

export const FAMILY_STATES = [
  'favourable',
  'challenging',
  'mixed',
  'n/a',
  'insufficient',
] as const satisfies readonly FamilyState[];

/** Section 3.2, row = lagna, column = moon, transcribed cell by cell. */
export const D1_MERGE: Readonly<Record<FamilyState, Readonly<Record<FamilyState, FamilyState>>>> = {
  favourable: {
    favourable: 'favourable',
    challenging: 'mixed',
    mixed: 'mixed',
    'n/a': 'favourable',
    insufficient: 'favourable',
  },
  challenging: {
    favourable: 'mixed',
    challenging: 'challenging',
    mixed: 'mixed',
    'n/a': 'challenging',
    insufficient: 'challenging',
  },
  mixed: {
    favourable: 'mixed',
    challenging: 'mixed',
    mixed: 'mixed',
    'n/a': 'mixed',
    insufficient: 'mixed',
  },
  'n/a': {
    favourable: 'favourable',
    challenging: 'challenging',
    mixed: 'mixed',
    'n/a': 'n/a',
    insufficient: 'n/a',
  },
  insufficient: {
    favourable: 'insufficient',
    challenging: 'insufficient',
    mixed: 'insufficient',
    'n/a': 'insufficient',
    insufficient: 'insufficient',
  },
};

/** D1(F) from the lagna and Moon frame verdicts (section 3.2). */
export const mergeD1 = (lagna: FamilyState, moon: FamilyState): FamilyState =>
  D1_MERGE[lagna][moon];

/**
 * One varga verdict (e.g. N) from the varga frame's family verdicts (section
 * 3.4). The section 3.2 table is symmetric except for `insufficient`; every
 * family here is a primary input of N, so an insufficient one makes N
 * insufficient (the reading of MAR-01: an insufficient input could change the
 * result). Otherwise the symmetric part of the table folds: n/a is neutral,
 * favourable with challenging or anything with mixed gives mixed.
 */
export function combineVarga(states: readonly FamilyState[]): FamilyState {
  if (states.includes('insufficient')) return 'insufficient';
  return states.reduce<FamilyState>((acc, s) => D1_MERGE[acc][s], 'n/a');
}
