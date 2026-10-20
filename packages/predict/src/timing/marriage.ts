/**
 * Marriage timing (plan section 6.5): Vimshottari periods (MD, AD) whose lord
 * activates the 7th house, by owning or occupying it
 * (marriage.bhava.dasha-of-7th-lord-or-occupant@1, BPHS 48.1, 48.5), or is
 * Venus, its karaka (marriage.karaka.dasha-of-venus@1, BPHS 32.34, 70.3).
 *
 * Direction, per period lord (editorial combination; both records spell it out):
 * - functional nature for the lagna (BPHS 34): benefic +, malefic -, otherwise 0
 * - natal house from the lagna: kendra or trikona + (BPHS 32.37, 48.12); the
 *   2nd, 3rd, 6th, 8th, 11th, 12th - (BPHS 32.35-36, 48.18b-20). For Venus as
 *   karaka the 11th is + (BPHS 60.1 'lābhe vā').
 * Equal leans give that direction; one zero gives the other; opposite give mixed.
 *
 * Windows are periods with a direction and the rules behind them. They are not
 * events, and the dates are the period bounds, never a claimed date of marriage.
 * BPHS 48.5's 'fear of death' and the maraka clauses are not used (plan section 2).
 */
import type {
  Diagnostic,
  Facts,
  Graha,
  HouseNumber,
  Period,
  ProvenanceRef,
  TimingWindow,
} from '@jyotir/engine';
import type { FactsSource } from '../facts/view.js';
import { factsView } from '../facts/view.js';
import { snapshotAt, valueAt } from '../facts/segments.js';
import type { FunctionalClass } from '../functional-nature/types.js';
import { draftRef } from '../rules/common.js';
import type { FactsView } from '../types.js';

export const DASHA_OF_7TH_LORD = 'marriage.bhava.dasha-of-7th-lord-or-occupant@1';
export const DASHA_OF_VENUS = 'marriage.karaka.dasha-of-venus@1';

export interface TimingRule {
  readonly key: string;
  readonly family: 'bhava' | 'karaka';
  readonly provenanceRef: ProvenanceRef;
}

export const TIMING_RULES: readonly TimingRule[] = [
  {
    key: DASHA_OF_7TH_LORD,
    family: 'bhava',
    provenanceRef: draftRef('marriage.bhava.dasha-of-7th-lord-or-occupant', 'BPHS', '48.1'),
  },
  {
    key: DASHA_OF_VENUS,
    family: 'karaka',
    provenanceRef: draftRef('marriage.karaka.dasha-of-venus', 'BPHS', '32.34'),
  },
];

export type Activation = 'owns' | 'occupies' | 'karaka';
export type Lean = -1 | 0 | 1;

/** A TimingWindow plus what the report needs to say why. */
export interface TimingReading extends TimingWindow {
  readonly ruleIds: readonly string[];
  readonly activates: readonly Activation[];
  /** The lord's functional class for the lagna (BPHS 34); 'conditional' for the nodes. */
  readonly functional: FunctionalClass | 'conditional';
  /** The lord's natal house from the lagna. */
  readonly house: HouseNumber;
  /** True when the birth-time window makes the start or end uncertain. */
  readonly approximate: boolean;
}

export interface MarriageTiming {
  readonly windows: readonly TimingReading[];
  readonly diagnostics: readonly Diagnostic[];
}

export type TimingSource = FactsSource & Pick<Facts, 'dasha'>;

const GOOD_HOUSES: readonly number[] = [1, 4, 5, 7, 9, 10];

export function functionalLean(view: FactsView, g: Graha): Lean {
  const fn = view.functionalNature(g);
  if (!fn || fn.conditional) return 0;
  return fn.class === 'benefic' ? 1 : fn.class === 'malefic' ? -1 : 0;
}

export function placementLean(house: number, venusAsKaraka: boolean): Lean {
  if (GOOD_HOUSES.includes(house)) return 1;
  if (venusAsKaraka && house === 11) return 1;
  return -1;
}

export function combineLeans(a: Lean, b: Lean): TimingWindow['direction'] {
  const d = a === b ? a : a === 0 ? b : b === 0 ? a : 0;
  return d > 0 ? 'supports' : d < 0 ? 'afflicts' : 'mixed';
}

export function marriageTiming(facts: TimingSource): MarriageTiming {
  const t = Date.parse(facts.resolved.utc);
  const view = factsView(snapshotAt(facts, t));
  if (!view.timeKnown)
    return {
      windows: [],
      diagnostics: [
        {
          code: 'TIME_UNKNOWN',
          severity: 'info',
          message: 'marriage timing: the lagna is unknown, so no period is read',
        },
      ],
    };
  const lord7 = view.houseLord('lagna', 7);
  const periods = valueAt(facts.dasha.periods, t).filter(
    (p): p is Period & { level: 'MD' | 'AD' } => p.level === 'MD' || p.level === 'AD',
  );
  const windows: TimingReading[] = [];
  for (const period of periods) {
    const g = period.lord;
    const house = view.houseOf('lagna', g);
    if (house === undefined) continue;
    const activates: Activation[] = [];
    if (g === lord7) activates.push('owns');
    if (house === 7) activates.push('occupies');
    if (g === 'Venus') activates.push('karaka');
    if (activates.length === 0) continue;
    const f = functionalLean(view, g);
    const directions: TimingWindow['direction'][] = [];
    const ruleIds: string[] = [];
    if (activates.includes('owns') || activates.includes('occupies')) {
      ruleIds.push(DASHA_OF_7TH_LORD);
      directions.push(combineLeans(f, placementLean(house, false)));
    }
    if (activates.includes('karaka')) {
      ruleIds.push(DASHA_OF_VENUS);
      directions.push(combineLeans(f, placementLean(house, true)));
    }
    const [first] = directions;
    const direction = directions.every((d) => d === first) && first ? first : 'mixed';
    const fn = view.functionalNature(g);
    windows.push({
      startUtc: period.start.earliest,
      endUtc: period.end.latest,
      period,
      direction,
      reason: activates.filter((a): a is 'owns' | 'occupies' => a !== 'karaka'),
      ruleIds,
      activates,
      functional: fn?.conditional ? 'conditional' : (fn?.class ?? 'neutral'),
      house,
      approximate:
        period.start.earliest !== period.start.latest || period.end.earliest !== period.end.latest,
    });
  }
  return { windows, diagnostics: [] };
}
