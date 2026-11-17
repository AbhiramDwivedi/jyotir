/**
 * Wealth timing (decision-tables.md section 10, 12.5) as a PeriodLineSpec: Vimshottari periods
 * whose lord owns or occupies the 2nd or the 11th, or is Jupiter, the kāraka (BPHS 32.34,
 * 70.3a). One line per lord lists every role (section 10.3). The 2nd lord's line is editorial
 * (48.2b is cut; 48.20b's method); the 11th lord's rests on 48.7a and carries the caution
 * 'gains may meet obstruction' (draft-flagged). A natural malefic other than the nodes in the
 * 2nd leans - (13.2b). There is no own-house exception (owner O4): a lord of the 2nd or 11th
 * in that house leans - like any other period lord there. The house mapping of the leans
 * (kendra or trikona +; 2, 3, 6, 8, 11, 12 -) is editorial: 48.8 says a period lord in a good
 * house gives good results and defines no good or bad house; 48.18b-20a supports the - for the
 * 3rd, 6th, 8th and 11th, and the - for the 2nd and 12th reads 32.35-36's 'cruel'. 48.12 is not
 * cited (section 12.5 does not list it). The Jupiter cite is the registry key 'BPHS 70.3', whose
 * records show the 70.3a half only.
 */
import { draftRef } from '../rules/common.js';
import type { PeriodLineSpec, PeriodLines, TimingRule, TimingSource } from './period-lines.js';
import { DARIDRA_RULES, DHANA_YOGA, EXALTED_IN_2ND } from '../rules/wealth/catalog.js';
import { periodLines } from './period-lines.js';
import { yogaFormer } from './yoga-former.js';

export const DASHA_OF_2ND_LORD = 'wealth.bhava.dasha-of-2nd-lord-or-occupant@1';
export const DASHA_OF_11TH_LORD = 'wealth.bhava.dasha-of-11th-lord-or-occupant@1';
export const DASHA_OF_JUPITER = 'wealth.karaka.dasha-of-jupiter@1';

export const TIMING_RULES: readonly TimingRule[] = [
  {
    key: DASHA_OF_2ND_LORD,
    family: 'bhava',
    provenanceRef: draftRef('wealth.bhava.dasha-of-2nd-lord-or-occupant', 'BPHS', '48.18b-20'),
    cites: ['BPHS 48.18b-20', 'BPHS 48.8', 'BPHS 11.16', 'BJ 20.11'],
  },
  {
    key: DASHA_OF_11TH_LORD,
    family: 'bhava',
    provenanceRef: draftRef('wealth.bhava.dasha-of-11th-lord-or-occupant', 'BPHS', '48.7a'),
    cites: ['BPHS 48.7a', 'BPHS 48.8', 'BPHS 11.16', 'BPHS 48.18b-20', 'BJ 20.11'],
  },
  {
    key: DASHA_OF_JUPITER,
    family: 'karaka',
    provenanceRef: draftRef('wealth.karaka.dasha-of-jupiter', 'BPHS', '32.34'),
    cites: ['BPHS 32.34', 'BPHS 70.3', 'BJ 20.11'],
  },
];

export const WEALTH_TIMING: PeriodLineSpec = {
  domain: 'wealth',
  houses: [2, 11],
  houseRules: { 2: DASHA_OF_2ND_LORD, 11: DASHA_OF_11TH_LORD },
  karakas: ['Jupiter'],
  karakaRule: DASHA_OF_JUPITER,
  rules: TIMING_RULES,
  leans: { maleficOccupied: [2] },
  leanHooks: [
    yogaFormer({ rules: [DHANA_YOGA, EXALTED_IN_2ND], reason: 'dhanaYoga', lean: 1 }),
    yogaFormer({ rules: DARIDRA_RULES, reason: 'daridraYoga', lean: -1 }),
  ],
  cautionHouses: [11],
};

export type WealthTiming = PeriodLines;

export function wealthTiming(facts: TimingSource): WealthTiming {
  return periodLines(facts, WEALTH_TIMING);
}
