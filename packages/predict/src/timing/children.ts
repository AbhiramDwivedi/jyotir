/**
 * Children timing (decision-tables.md section 10, 14.5) as a PeriodLineSpec: Vimshottari periods
 * (MD, AD) whose lord owns or occupies the 5th (children.bhava.dasha-of-5th-lord-or-occupant@1,
 * BPHS 48.4a 'putrajaṃ sukham'; the occupant activation is editorial, 10.2) or is Jupiter, the
 * kāraka (children.karaka.dasha-of-jupiter@1, BPHS 32.34, 70.3a). The leans are those of
 * timing/period-lines.ts (section 10.2, owner O4); children has none of its own: no malefic
 * occupant lean (the bhava input has no malefic-occupant rule), no career-only hooks, no caution.
 * Wording (decided D5): a window says only that children's matters come to the fore, never
 * birth, conception, a child's arrival, an age or an event.
 */
import { draftRef } from '../rules/common.js';
import type { PeriodLineSpec, TimingRule } from './period-lines.js';

export const DASHA_OF_5TH_LORD = 'children.bhava.dasha-of-5th-lord-or-occupant@1';
export const DASHA_OF_JUPITER = 'children.karaka.dasha-of-jupiter@1';

/** Children's timing rules. */
export const CHILDREN_TIMING_RULES: readonly TimingRule[] = [
  {
    key: DASHA_OF_5TH_LORD,
    family: 'bhava',
    provenanceRef: draftRef('children.bhava.dasha-of-5th-lord-or-occupant', 'BPHS', '48.4a'),
    cites: ['BPHS 48.4a', 'BPHS 48.8', 'BPHS 48.18b-20', 'BJ 20.11'],
  },
  {
    key: DASHA_OF_JUPITER,
    family: 'karaka',
    provenanceRef: draftRef('children.karaka.dasha-of-jupiter', 'BPHS', '32.34'),
    cites: ['BPHS 32.34', 'BPHS 70.3', 'BPHS 48.18b-20', 'BJ 20.11'],
  },
];

export const CHILDREN_TIMING: PeriodLineSpec = {
  domain: 'children',
  houses: [5],
  houseRules: { 5: DASHA_OF_5TH_LORD },
  karakas: ['Jupiter'],
  karakaRule: DASHA_OF_JUPITER,
  rules: CHILDREN_TIMING_RULES,
  leans: {},
  cautionHouses: [],
};
