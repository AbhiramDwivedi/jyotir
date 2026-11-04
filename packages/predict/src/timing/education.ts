/**
 * Education timing (decision-tables.md section 15.5) as a PeriodLineSpec: Vimshottari periods
 * (MD, AD) whose lord owns or occupies the 5th (BPHS 48.4a, vidyapti; occupants editorial,
 * section 10.2) or is Jupiter or Mercury, the karakas (BPHS 70.3a, 3.13; PD 15.15). The 4th lord
 * does not activate (section 10.3): 48.3b gives the 4th lord's period house and land, not
 * learning. No malefic-occupant lean and no caution house (section 10.2 item 1). BJ 20.11 is
 * cited only for the shared 'lacking strength' lean the reader text grades by it, as in career
 * and children.
 */
import { draftRef } from '../rules/common.js';
import type { PeriodLineSpec, PeriodLines, TimingRule, TimingSource } from './period-lines.js';
import { periodLines } from './period-lines.js';

export const DASHA_OF_5TH_LORD = 'education.bhava.dasha-of-5th-lord-or-occupant@1';
export const DASHA_OF_EDUCATION_KARAKA = 'education.karaka.dasha-of-karaka@1';

/** Education's timing rules. */
export const EDUCATION_TIMING_RULES: readonly TimingRule[] = [
  {
    key: DASHA_OF_5TH_LORD,
    family: 'bhava',
    provenanceRef: draftRef('education.bhava.dasha-of-5th-lord-or-occupant', 'BPHS', '48.4a'),
    cites: ['BPHS 48.4a', 'BJ 20.11'],
  },
  {
    key: DASHA_OF_EDUCATION_KARAKA,
    family: 'karaka',
    provenanceRef: draftRef('education.karaka.dasha-of-karaka', 'BPHS', '70.3a'),
    cites: ['BPHS 70.3a', 'BPHS 3.13', 'BJ 20.11'],
  },
];

export const EDUCATION_TIMING: PeriodLineSpec = {
  domain: 'education',
  houses: [5],
  houseRules: { 5: DASHA_OF_5TH_LORD },
  karakas: ['Jupiter', 'Mercury'],
  karakaRule: DASHA_OF_EDUCATION_KARAKA,
  rules: EDUCATION_TIMING_RULES,
  leans: {},
  cautionHouses: [],
};

export type EducationTiming = PeriodLines;

export function educationTiming(facts: TimingSource): EducationTiming {
  return periodLines(facts, EDUCATION_TIMING);
}
