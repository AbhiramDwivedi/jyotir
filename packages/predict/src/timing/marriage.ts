/**
 * Marriage timing (plan section 6.5): Vimshottari periods (MD, AD) whose lord
 * activates the 7th house, by owning or occupying it
 * (marriage.bhava.dasha-of-7th-lord-or-occupant@1, BPHS 48.1, 48.5), or is
 * Venus, its karaka (marriage.karaka.dasha-of-venus@1, BPHS 32.34, 70.3).
 *
 * Direction, per period lord (editorial combination; both records spell it out).
 * Leans, each +, - or 0:
 * - functional nature for the lagna (BPHS 34): benefic +, malefic -, otherwise 0
 * - natal house from the lagna: kendra or trikona + (BPHS 32.37, 48.12); the
 *   2nd, 3rd, 6th, 8th, 11th, 12th - (BPHS 32.35-36, 48.18b-20). For Venus as
 *   karaka the 11th is + (BPHS 60.1 'lābhe vā').
 * - joined (same D1 sign) by a lord of the 3rd, 6th or 11th: - (BPHS 48.18b
 *   'triṣaḍāyādhipair yujām')
 * - the lord lacking strength (debilitated, an enemy's sign or combust, the
 *   pre-M5 proxy also used for BPHS 18.18): - . For Venus as karaka BPHS 60.1
 *   'balasaṃyukte'; for the 7th lord BPHS 18.5; for an occupant BJ 20.11's
 *   grades (R1a S1: every period ruler, not only Venus).
 * - a natural malefic (BPHS 3.11) other than the nodes occupying the 7th: -
 *   (BPHS 18.16, as the malefic-in-7th finding; R1a S1). The nodes give the
 *   results of the house they occupy (BPHS 34.16), so for them the place decides.
 * 'śubhānām api' (BPHS 48.19, even of benefics): a 3rd/6th/8th/11th placement
 * or a 3rd/6th/11th lord's company cancels a functional-benefic lean.
 * The lagna lord is never a functional malefic here: when the table classes it
 * otherwise (Taurus: Venus, also the 6th lord) its lean is 0, a mixed role
 * (BPHS 34.3: the lagna is especially good; R1a S2).
 * Then any + with any - gives mixed; only + or only - gives that direction;
 * all 0 gives mixed.
 *
 * Windows are periods with a direction and the rules behind them. They are not
 * events, and the dates are the period bounds, never a claimed date of marriage.
 * BPHS 48.5's 'strīpīḍā' is carried as `caution` on every 7th-lord period and
 * worded only as care in married life; its 'fear of death' and the maraka
 * clauses are not used (plan section 2).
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
import { isNode } from '@jyotir/engine';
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
  /** Verses a period line of this rule may cite, all among its record's sources (its Why? opens them). */
  readonly cites: readonly string[];
}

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

/**
 * How the functional nature of a period ruler arises for the lagna (BPHS 34.2-7, 34.13), from
 * the houses it rules and its class in docs/spec/functional-nature.json (R1a S2): said in the
 * period's line, so a reader sees the actual rule rather than a stock gloss.
 */
export type FunctionalRule =
  | 'lagna'
  | 'lagnamixed'
  | 'yogakaraka'
  | 'trikona'
  | 'kendrabenefic'
  | 'kendramalefic'
  | 'trishadaya'
  | 'eighth'
  | 'eighthexempt'
  | 'association'
  | 'mixed'
  | 'named'
  | 'node'
  | 'other';

/** Why a period leans one way: the reader-facing reasons, in the order they are said. */
export type TimingReason = 'functional' | 'house' | 'venus11' | 'malefic7' | 'company' | 'weak';

export type Activation = 'owns' | 'occupies' | 'karaka';
export type Lean = -1 | 0 | 1;

/** A TimingWindow plus what the report needs to say why. */
export interface TimingReading extends TimingWindow {
  readonly ruleIds: readonly string[];
  readonly activates: readonly Activation[];
  /**
   * The lord's functional class for the lagna (BPHS 34); 'conditional' for the nodes; 'mixed'
   * for a lagna lord the table classes otherwise than benefic (never a functional malefic).
   */
  readonly functional: FunctionalClass | 'conditional';
  /** How that class arises from the houses it rules. */
  readonly functionalRule: FunctionalRule;
  /** The houses the lord rules from the lagna. */
  readonly ruledHouses: readonly number[];
  /** The lord's natal house from the lagna. */
  readonly house: HouseNumber;
  /** Lords of the 3rd, 6th or 11th sharing the lord's D1 sign (BPHS 48.18b). */
  readonly joinedBy: readonly Graha[];
  /** The houses each of joinedBy rules from the lagna, in the same order. */
  readonly joinedHouses: readonly (readonly number[])[];
  /** Why the lord lacks strength (debilitated, an enemy's sign, combust), or false. */
  readonly weak: Weakness | false;
  /** The leans of the period, as reasons for and against (both rules' leans when both apply). */
  readonly reasons: {
    readonly for: readonly TimingReason[];
    readonly against: readonly TimingReason[];
  };
  /** A functional benefic whose lean BPHS 48.19 'śubhānām api' set aside. */
  readonly evenBenefic: boolean;
  /** The lord owns the 7th: BPHS 48.5 asks for care in married life in its period. */
  readonly caution: boolean;
  /** True when the birth-time window makes the start or end uncertain. */
  readonly approximate: boolean;
}

export interface MarriageTiming {
  readonly windows: readonly TimingReading[];
  readonly diagnostics: readonly Diagnostic[];
}

export type TimingSource = FactsSource & Pick<Facts, 'dasha'>;

const GOOD_HOUSES: readonly number[] = [1, 4, 5, 7, 9, 10];
/** BPHS 48.18b-20: places whose period is ill 'even of benefics'. */
const API_HOUSES: readonly number[] = [3, 6, 8, 11];
/** BPHS 48.18b: lords of the 3rd, 6th and 11th. */
const TRISHADAYA: readonly HouseNumber[] = [3, 6, 11];

const KENDRA: readonly number[] = [4, 7, 10];
const KONA: readonly number[] = [5, 9];
/** BPHS 34.10: the natural benefics whose kendra lordship is a fault. */
const KENDRA_DOSHA: readonly Graha[] = ['Moon', 'Mercury', 'Jupiter', 'Venus'];

/** The class used for a period: a lagna lord is never a functional malefic (R1a S2). */
export function functionalClass(view: FactsView, g: Graha): FunctionalClass | 'conditional' {
  const fn = view.functionalNature(g);
  if (!fn) return 'neutral';
  if (fn.conditional) return 'conditional';
  if (fn.houses.includes(1) && fn.class !== 'benefic') return 'mixed';
  return fn.class;
}

/** How the lord's class arises from the houses it rules (functional-nature.md rules G1-G9). */
export function functionalRule(view: FactsView, g: Graha): FunctionalRule {
  const fn = view.functionalNature(g);
  if (!fn) return 'other';
  if (fn.conditional) return 'node';
  const h = fn.houses;
  const kendraOnly = h.length > 0 && h.every((x) => KENDRA.includes(x));
  if (h.includes(1)) return fn.class === 'benefic' ? 'lagna' : 'lagnamixed';
  if (fn.class === 'benefic') {
    if (h.some((x) => KENDRA.includes(x)) && h.some((x) => KONA.includes(x))) return 'yogakaraka';
    if (h.some((x) => KONA.includes(x))) return 'trikona';
    if (kendraOnly && !KENDRA_DOSHA.includes(g)) return 'kendramalefic';
    return 'other';
  }
  if (fn.class === 'mixed') return 'mixed';
  if (fn.class === 'malefic') {
    if (h.some((x) => TRISHADAYA.includes(x as HouseNumber))) return 'trishadaya';
    if (kendraOnly && KENDRA_DOSHA.includes(g)) return 'kendrabenefic';
    if (h.includes(8)) return 'eighth';
    return 'named';
  }
  if (kendraOnly) return KENDRA_DOSHA.includes(g) ? 'kendrabenefic' : 'kendramalefic';
  if (h.includes(8) && (g === 'Sun' || g === 'Moon')) return 'eighthexempt';
  if (h.length > 0 && h.every((x) => x === 2 || x === 12)) return 'association';
  return 'other';
}

export function functionalLean(view: FactsView, g: Graha): Lean {
  const c = functionalClass(view, g);
  return c === 'benefic' ? 1 : c === 'malefic' ? -1 : 0;
}

export function placementLean(house: number, venusAsKaraka: boolean): Lean {
  if (GOOD_HOUSES.includes(house)) return 1;
  if (venusAsKaraka && house === 11) return 1;
  return -1;
}

/** Grahas sharing g's D1 sign that lord the 3rd, 6th or 11th from the lagna (BPHS 48.18b). */
export function trishadayaCompany(view: FactsView, g: Graha): readonly Graha[] {
  const lords = new Set(TRISHADAYA.map((h) => view.houseLord('lagna', h)));
  return view.conjunctWith(g).filter((x) => lords.has(x));
}

export type Weakness = 'debilitated' | 'enemy' | 'combust';

/** Pre-M5 proxy for a lack of strength (as for BPHS 18.18): debilitated, an enemy's sign, combust. */
export function lacksStrength(view: FactsView, g: Graha): Weakness | false {
  const p = view.planet(g);
  if (p.dignity === 'debilitated' || p.dignity === 'enemy') return p.dignity;
  return p.combust ? 'combust' : false;
}

export interface Leans {
  readonly functional: Lean;
  readonly placement: Lean;
  /** Placement in a 48.18b-20 house (3, 6, 8, 11; not the 11th for Venus as karaka). */
  readonly apiPlace: boolean;
  readonly joined: Lean;
  readonly strength: Lean;
  /** A natural malefic occupying the 7th (BPHS 18.16); 0 when absent (older callers). */
  readonly malefic7?: Lean;
}

/** 48.19 'śubhānām api': the placement or the company prevails over a functional benefic. */
const functionalAfter = (l: Leans): Lean =>
  (l.apiPlace || l.joined < 0) && l.functional > 0 ? 0 : l.functional;

export function combineLeans(l: Leans): TimingWindow['direction'] {
  const all = [functionalAfter(l), l.placement, l.joined, l.strength, l.malefic7 ?? 0];
  const pos = all.some((x) => x > 0);
  const neg = all.some((x) => x < 0);
  return pos && !neg ? 'supports' : neg && !pos ? 'afflicts' : 'mixed';
}

/** The leans as reasons for and against, in reading order. */
export function leanReasons(
  l: Leans,
  house: number,
  venusAsKaraka: boolean,
): { for: TimingReason[]; against: TimingReason[] } {
  const f = functionalAfter(l);
  const pos: TimingReason[] = [];
  const neg: TimingReason[] = [];
  if (f > 0) pos.push('functional');
  if (f < 0) neg.push('functional');
  if (l.placement > 0) pos.push(venusAsKaraka && house === 11 ? 'venus11' : 'house');
  if (l.placement < 0) neg.push('house');
  if ((l.malefic7 ?? 0) < 0) neg.push('malefic7');
  if (l.joined < 0) neg.push('company');
  if (l.strength < 0) neg.push('weak');
  return { for: pos, against: neg };
}
function leansFor(view: FactsView, g: Graha, house: number, venusAsKaraka: boolean): Leans {
  const placement = placementLean(house, venusAsKaraka);
  return {
    functional: functionalLean(view, g),
    placement,
    apiPlace: placement < 0 && API_HOUSES.includes(house),
    joined: trishadayaCompany(view, g).length > 0 ? -1 : 0,
    strength: lacksStrength(view, g) !== false ? -1 : 0,
    // The nodes give the results of the house they occupy (BPHS 34.16), so the place decides.
    malefic7: house === 7 && !isNode(g) && view.nature(g) === 'malefic' ? -1 : 0,
  };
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
    const directions: TimingWindow['direction'][] = [];
    const ruleIds: string[] = [];
    const pos = new Set<TimingReason>();
    const neg = new Set<TimingReason>();
    let evenBenefic = false;
    const read = (asKaraka: boolean) => {
      const l = leansFor(view, g, house, asKaraka);
      directions.push(combineLeans(l));
      const r = leanReasons(l, house, asKaraka);
      r.for.forEach((x) => pos.add(x));
      r.against.forEach((x) => neg.add(x));
      if (l.functional > 0 && functionalAfter(l) === 0) evenBenefic = true;
    };
    if (activates.includes('owns') || activates.includes('occupies')) {
      ruleIds.push(DASHA_OF_7TH_LORD);
      read(false);
    }
    if (activates.includes('karaka')) {
      ruleIds.push(DASHA_OF_VENUS);
      read(true);
    }
    const [first] = directions;
    const direction = directions.every((d) => d === first) && first ? first : 'mixed';
    const joinedBy = trishadayaCompany(view, g);
    const order: readonly TimingReason[] = [
      'functional',
      'house',
      'venus11',
      'malefic7',
      'company',
      'weak',
    ];
    windows.push({
      startUtc: period.start.earliest,
      endUtc: period.end.latest,
      period,
      direction,
      reason: activates.filter((a): a is 'owns' | 'occupies' => a !== 'karaka'),
      ruleIds,
      activates,
      functional: functionalClass(view, g),
      functionalRule: functionalRule(view, g),
      ruledHouses: view.functionalNature(g)?.houses ?? [],
      house,
      joinedBy,
      joinedHouses: joinedBy.map((x) => view.functionalNature(x)?.houses ?? []),
      weak: lacksStrength(view, g),
      reasons: {
        for: order.filter((x) => pos.has(x)),
        against: order.filter((x) => neg.has(x)),
      },
      evenBenefic,
      caution: activates.includes('owns'),
      approximate:
        period.start.earliest !== period.start.latest || period.end.earliest !== period.end.latest,
    });
  }
  return { windows, diagnostics: [] };
}
