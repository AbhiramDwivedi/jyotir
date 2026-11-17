/**
 * Career timing (decision-tables.md sections 10 and 11.5) as a PeriodLineSpec: Vimshottari
 * periods (MD, AD) whose lord owns or occupies the 10th (career.bhava.dasha-of-10th-lord-or-
 * occupant@1, BPHS 48.6b) or is a career kāraka, the Sun, Mercury, Jupiter or Saturn
 * (career.karaka.dasha-of-karaka@1, PD 15.17; BPHS 32.34 and 70.2b for Mercury). A lord that is
 * only a kāraka is labelled "kāraka period only". The leans are those of timing/period-lines.ts
 * plus career's two (section 10.2 item 2): the 10th lord joined by the 5th or 9th lord is +
 * (BPHS 48.9), and the 10th lord in the lagna with the lagna lord in the 10th is + for both
 * (BPHS 48.17b-18a, joint). There is no malefic-occupant lean for career and no caution.
 */
import { draftRef } from '../rules/common.js';
import type { PeriodLineSpec, PeriodLines, TimingRule, TimingSource } from './period-lines.js';
import { lordJoinedByLords, lordsExchange, periodLines } from './period-lines.js';
import { yogaFormer } from './yoga-former.js';
import { CAREER_YOGA_RULES } from '../rules/career/yogas.js';

export const DASHA_OF_10TH_LORD = 'career.bhava.dasha-of-10th-lord-or-occupant@1';
export const DASHA_OF_CAREER_KARAKA = 'career.karaka.dasha-of-karaka@1';

/** Career's timing rules. */
export const TIMING_RULES: readonly TimingRule[] = [
  {
    key: DASHA_OF_10TH_LORD,
    family: 'bhava',
    provenanceRef: draftRef('career.bhava.dasha-of-10th-lord-or-occupant', 'BPHS', '48.6'),
    cites: ['BPHS 48.6', 'BPHS 48.9', 'BPHS 48.17b-18a', 'BPHS 48.18b-20', 'BJ 20.11'],
  },
  {
    key: DASHA_OF_CAREER_KARAKA,
    family: 'karaka',
    provenanceRef: draftRef('career.karaka.dasha-of-karaka', 'BPHS', '32.34'),
    cites: ['BPHS 32.34', 'BPHS 70.2b', 'BPHS 48.9', 'BPHS 48.17b-18a', 'BJ 20.11'],
  },
];

export const CAREER_TIMING: PeriodLineSpec = {
  domain: 'career',
  houses: [10],
  houseRules: { 10: DASHA_OF_10TH_LORD },
  karakas: ['Sun', 'Mercury', 'Jupiter', 'Saturn'],
  karakaRule: DASHA_OF_CAREER_KARAKA,
  rules: TIMING_RULES,
  leans: {},
  leanHooks: [
    lordJoinedByLords({ lord: 10, joinedBy: [5, 9], reason: 'trikonaLordJoins' }),
    lordsExchange({ houses: [10, 1], reason: 'lagnaExchange' }),
    yogaFormer({ rules: CAREER_YOGA_RULES, reason: 'rajaYoga', lean: 1 }),
  ],
  cautionHouses: [],
};

export type CareerTiming = PeriodLines;

export function careerTiming(facts: TimingSource): CareerTiming {
  return periodLines(facts, CAREER_TIMING);
}
