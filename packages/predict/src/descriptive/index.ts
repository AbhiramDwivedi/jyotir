/**
 * The descriptive readings of one chart (group D, ADRs 0028-0032): what the texts read of the
 * panchang at birth, each graha in its sign and house, and each house lord in its house, plus
 * the stri jataka readings (BPHS 80) when the chart is marked a woman's. The entries carry ids
 * only; the text is catalogue content (content/<locale>/descriptive/<module>.json), rendered
 * through report/content.ts like every other entry.
 */
import type { Panchang, Segmented } from '@jyotir/engine';
import type { FactsView } from '../types.js';
import { withDomains } from './domains.js';
import { describeGrahaInHouse } from './graha-in-house.js';
import type { GrahaInHouseId } from './graha-in-house.js';
import { describeGrahaInSign } from './graha-in-sign.js';
import type { GrahaInSignId } from './graha-in-sign.js';
import { describeLordInHouse } from './lord-in-house.js';
import type { LordInHouseId } from './lord-in-house.js';
import { describePanchangBirth } from './panchang-birth.js';
import type { PanchangBirthId } from './panchang-birth.js';
import { describeStriJataka } from './stri-jataka.js';
import type { StriJatakaId } from './stri-jataka.js';
import type { DescriptiveEntry } from './types.js';

export type {
  DescriptiveEntry,
  DescriptiveLean,
  DescriptiveSource,
  DescriptiveText,
} from './types.js';
export type { GrahaInHouseId, GrahaInSignId, LordInHouseId, PanchangBirthId, StriJatakaId };

/** The modules in the order the report shows them. */
export const DESCRIPTIVE_MODULES = [
  'panchangBirth',
  'grahaInSign',
  'grahaInHouse',
  'lordInHouse',
  'striJataka',
] as const;
export type DescriptiveModule = (typeof DESCRIPTIVE_MODULES)[number];

/** The readings of one chart, grouped by module. */
export interface DescriptiveReadings {
  readonly panchangBirth: readonly DescriptiveEntry<PanchangBirthId>[];
  readonly grahaInSign: readonly DescriptiveEntry<GrahaInSignId>[];
  readonly grahaInHouse: readonly DescriptiveEntry<GrahaInHouseId>[];
  readonly lordInHouse: readonly DescriptiveEntry<LordInHouseId>[];
  /** Empty unless the chart is marked a woman's (DescribeOptions.gender 'female'). */
  readonly striJataka: readonly DescriptiveEntry<StriJatakaId>[];
}

export interface DescribeOptions {
  /** BirthInput.gender. Stri jataka is read only for 'female'; unset or any other value leaves it out. */
  readonly gender?: 'male' | 'female' | 'unspecified' | undefined;
}

/**
 * Every descriptive reading of the chart. `facts` supplies the panchang over the birth-time
 * window (FullFacts.panchang; without it there are no panchang readings); `view` is one
 * segment of the window, which the other four modules read. Each entry carries the report
 * domains its text speaks to (domains.ts, ADR 0033).
 */
export function describeChart(
  facts: { readonly panchang?: Segmented<Panchang> | undefined },
  view: FactsView,
  opts: DescribeOptions = {},
): DescriptiveReadings {
  return {
    panchangBirth: withDomains(
      facts.panchang ? describePanchangBirth({ panchang: facts.panchang }) : [],
    ),
    grahaInSign: withDomains(describeGrahaInSign(view)),
    grahaInHouse: withDomains(describeGrahaInHouse(view)),
    lordInHouse: withDomains(describeLordInHouse(view)),
    striJataka: withDomains(opts.gender === 'female' ? describeStriJataka(view) : []),
  };
}
