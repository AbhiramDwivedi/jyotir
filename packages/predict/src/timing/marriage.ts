/**
 * Marriage timing (plan section 6.5) as a PeriodLineSpec: Vimshottari periods (MD, AD) whose
 * lord activates the 7th house, by owning or occupying it
 * (marriage.bhava.dasha-of-7th-lord-or-occupant@1, BPHS 48.1, 48.5), or is Venus, its karaka
 * (marriage.karaka.dasha-of-venus@1, BPHS 32.34, 70.3). The leans are those of
 * timing/period-lines.ts, plus two of marriage's own: for Venus as karaka the 11th is +
 * (BPHS 60.1 'lābhe vā'), and a natural malefic other than the nodes in the 7th is - (BPHS
 * 18.16). BPHS 48.5's 'strīpīḍā' is carried as `caution` on every 7th-lord period and worded
 * only as care in married life; its 'fear of death' and the maraka clauses are not used (plan
 * section 2).
 */
import { draftRef } from '../rules/common.js';
import type { PeriodLineSpec, PeriodLines, TimingRule, TimingSource } from './period-lines.js';
import { periodLines } from './period-lines.js';

export const DASHA_OF_7TH_LORD = 'marriage.bhava.dasha-of-7th-lord-or-occupant@1';
export const DASHA_OF_VENUS = 'marriage.karaka.dasha-of-venus@1';

/** Marriage's timing rules. */
export const TIMING_RULES: readonly TimingRule[] = [
  {
    key: DASHA_OF_7TH_LORD,
    family: 'bhava',
    provenanceRef: draftRef('marriage.bhava.dasha-of-7th-lord-or-occupant', 'BPHS', '48.1'),
    cites: ['BPHS 48.1', 'BPHS 48.5', 'BPHS 18.5', 'BPHS 18.16', 'BJ 20.11'],
  },
  {
    key: DASHA_OF_VENUS,
    family: 'karaka',
    provenanceRef: draftRef('marriage.karaka.dasha-of-venus', 'BPHS', '32.34'),
    cites: ['BPHS 32.34', 'BPHS 60.1', 'BJ 20.11'],
  },
];

export const MARRIAGE_TIMING: PeriodLineSpec = {
  domain: 'marriage',
  houses: [7],
  houseRules: { 7: DASHA_OF_7TH_LORD },
  karakas: ['Venus'],
  karakaRule: DASHA_OF_VENUS,
  rules: TIMING_RULES,
  leans: { karakaGoodHouses: { Venus: [11] }, maleficOccupied: [7] },
  cautionHouses: [7],
};

export type MarriageTiming = PeriodLines;

export function marriageTiming(facts: TimingSource): MarriageTiming {
  return periodLines(facts, MARRIAGE_TIMING);
}
