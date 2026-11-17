/**
 * Health period lines (decision-tables.md sections 10 and 13.5): Vimshottari periods whose lord
 * owns or occupies the lagna (health.bhava.dasha-of-lagna-lord-or-occupant@1, BPHS 48.2a read
 * for the body, editorial by 48.20b and 12.1), or is the Sun, the kāraka
 * (health.karaka.dasha-of-sun@1, BPHS 32.34, 70.1). Leans are those of timing/period-lines.ts
 * plus one of health's own: a natural malefic other than the nodes in the 1st leans - (BPHS
 * 12.3). A dusthana placement leans - with the reason code 'dusthana', worded without the house
 * (decision D4). No caution is defined. Wording is "a period to look after bodily ease", never a
 * disease or a danger (section 13.5).
 */
import { draftRef } from '../rules/common.js';
import { HARSHA } from '../rules/health/catalog.js';
import type { PeriodLineSpec, TimingRule } from './period-lines.js';
import { yogaFormer } from './yoga-former.js';

export const DASHA_OF_LAGNA_LORD = 'health.bhava.dasha-of-lagna-lord-or-occupant@1';
export const DASHA_OF_SUN = 'health.karaka.dasha-of-sun@1';

export const HEALTH_TIMING_RULES: readonly TimingRule[] = [
  {
    key: DASHA_OF_LAGNA_LORD,
    family: 'bhava',
    provenanceRef: draftRef('health.bhava.dasha-of-lagna-lord-or-occupant', 'BPHS', '48.2a'),
    cites: ['BPHS 48.2a', 'BPHS 12.1', 'BPHS 48.18b-20', 'BPHS 12.3', 'BJ 20.11'],
  },
  {
    key: DASHA_OF_SUN,
    family: 'karaka',
    provenanceRef: draftRef('health.karaka.dasha-of-sun', 'BPHS', '32.34'),
    cites: ['BPHS 32.34', 'BPHS 70.1', 'BPHS 48.18b-20', 'BPHS 12.3', 'BJ 20.11'],
  },
];

export const HEALTH_TIMING: PeriodLineSpec = {
  domain: 'health',
  houses: [1],
  houseRules: { 1: DASHA_OF_LAGNA_LORD },
  karakas: ['Sun'],
  karakaRule: DASHA_OF_SUN,
  rules: HEALTH_TIMING_RULES,
  leans: { maleficOccupied: [1] },
  leanHooks: [yogaFormer({ rules: [HARSHA], reason: 'harshaYoga', lean: 1 })],
  cautionHouses: [],
};
