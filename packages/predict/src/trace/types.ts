/**
 * The reasoning trace: what the engine weighed to reach each reading, as plain data. It is
 * built for a language model that reads Jyotir's output (the MCP server), and for any prose
 * layer that wants to name the planets, houses and rules behind a sentence. Nothing here is
 * new astrology: every value is read from Facts, the domain evaluation, the timing lines or
 * the yoga report that the report itself is built from.
 *
 * Versioned by TRACE_SCHEMA. A field is only ever added within one schema version; renaming or
 * removing one bumps it.
 */
import type {
  DomainState,
  FamilyId,
  FamilyState,
  Frame,
  Graha,
  HouseNumber,
  Precedence,
  ReviewStatus,
} from '@jyotir/engine';
import type { FunctionalClass } from '../functional-nature/types.js';

export const TRACE_SCHEMA = 'jyotir-trace@1';

/**
 * 'compact': what decided each verdict, the running and coming periods, the yogas present.
 * 'full': also the findings that did not decide (lower rungs), the rows of the decision table
 * that were checked before the one that fired, every period of the life, and the yogas checked
 * and absent.
 */
export type TraceDetail = 'compact' | 'full';

/** The conventions behind every number, so a reader never mixes in another system's values. */
export interface TraceConventions {
  readonly zodiac: 'sidereal';
  readonly ayanamsa: string;
  readonly ephemeris: string;
  readonly houses: 'whole-sign';
  readonly nodes: string;
  readonly dasha: 'vimshottari';
  readonly profile: string;
  readonly engineVersion: string;
  readonly swissEphemeris: string;
  readonly contentVersion?: string;
}

/**
 * How far one chart point is from changing, in degrees and in minutes of birth time. A small
 * `minutes` means a birth time that far off would give another value, so a reading built on it
 * should say so.
 */
export interface Sensitivity {
  readonly point: Graha | 'Lagna';
  readonly boundary: 'sign' | 'nakshatra' | 'navamsa';
  readonly value: string;
  /** Degrees to the nearer edge. */
  readonly degToEdge: number;
  /** Minutes of birth time until the value changes at that edge (rounded to 0.1). */
  readonly minutes: number;
  /** The value on the other side of the nearer edge. */
  readonly becomes: string;
  /** Whether an earlier or a later birth time reaches that edge. */
  readonly ifBorn: 'earlier' | 'later';
  /** minutes < 15: treat readings resting on this point as time-sensitive. */
  readonly fragile: boolean;
  /** The given birth-time window reaches an edge of this division (false for an exact time). */
  readonly ambiguous: boolean;
}

/**
 * Per field: true when the given birth-time window crosses a boundary of that field, so its
 * value differs inside the window. Always false for an exact time.
 */
export interface GrahaAmbiguity {
  readonly sign: boolean;
  readonly nakshatra: boolean;
  readonly pada: boolean;
  readonly navamsa: boolean;
  readonly house: boolean;
  readonly dignity: boolean;
  readonly retro: boolean;
}

export interface LagnaAmbiguity {
  readonly sign: boolean;
  readonly nakshatra: boolean;
  readonly navamsa: boolean;
}

/** A point a reader should treat with care, with the figure behind it. */
export interface BirthWarning {
  readonly code:
    | 'lagna-near-sign-edge'
    | 'navamsa-lagna-near-edge'
    | 'moon-near-sign-edge'
    | 'moon-near-nakshatra-edge'
    | 'moon-gandanta'
    | 'window-crosses-boundary';
  readonly point: Graha | 'Lagna';
  /** One plain sentence. */
  readonly text: string;
  /** Minutes of birth time to the edge, where that is the measure. */
  readonly minutes?: number;
  /** Degrees to the edge or junction. */
  readonly degToEdge?: number;
  readonly ambiguous: boolean;
}

/** A value that changes inside the given birth-time window (engine boundary event). */
export interface WindowChange {
  readonly kind: string;
  readonly point?: string;
  /** Local clock time of the change. */
  readonly at: string;
  readonly from: string;
  readonly to: string;
}

export interface GrahaTrace {
  readonly graha: Graha;
  readonly sign: string;
  readonly deg: number;
  readonly house?: HouseNumber;
  readonly nakshatra: string;
  readonly pada: number;
  readonly navamsa?: string;
  readonly dignity: string;
  readonly retro?: true;
  readonly combust?: true;
  readonly vargottama?: true;
  /** Houses it rules from the lagna. */
  readonly rules?: readonly number[];
  /** Functional nature for this lagna (BPHS 34). */
  readonly functional?: {
    readonly class: FunctionalClass;
    readonly yogakaraka?: true;
    readonly maraka?: true;
    readonly why: readonly string[];
  };
  /** Shadbala in rupas against the classical minimum (BPHS 27); absent for the nodes. */
  readonly strength?: {
    readonly rupas: number;
    readonly required: number;
    readonly strong: boolean;
  };
  readonly conjunct?: readonly Graha[];
  /** Grahas casting graha drishti on it (BPHS 26). */
  readonly aspectedBy?: readonly Graha[];
  /** Houses (from the lagna) it casts graha drishti on. */
  readonly aspectsHouses?: readonly number[];
  readonly ambiguous: GrahaAmbiguity;
}

export interface DashaTrace {
  readonly level: 'MD' | 'AD' | 'PD';
  readonly lord: Graha;
  readonly start: string;
  readonly end: string;
  /** The period running on asOf differs inside the birth-time window. */
  readonly ambiguous: boolean;
}

export interface ChartTrace {
  readonly schema: typeof TRACE_SCHEMA;
  readonly conventions: TraceConventions;
  readonly birthTime: {
    readonly accuracy: 'exact' | 'window' | 'unknown';
    /** Width of the birth-time window in minutes (0 for an exact time). */
    readonly windowMinutes: number;
    /** What changes inside the window, in time order; absent for an exact time. */
    readonly changes?: readonly WindowChange[];
  };
  /** Lagna or Moon near an edge, Moon in gandanta, or a window that crosses an edge. */
  readonly warnings: readonly BirthWarning[];
  readonly lagna?: {
    readonly sign: string;
    readonly deg: number;
    readonly nakshatra: string;
    readonly pada: number;
    readonly lord: Graha;
    readonly navamsa?: string;
    readonly ambiguous: LagnaAmbiguity;
  };
  readonly sensitivity: readonly Sensitivity[];
  readonly grahas: readonly GrahaTrace[];
  readonly yogakarakas?: readonly Graha[];
  /** The periods running on asOf. */
  readonly dashaNow: readonly DashaTrace[];
}

/** How one rule match took part in its family's verdict. */
export type TraceRole =
  /** On the deciding rung: it set the family's state. */
  | 'decided'
  /** Fired, but a higher rung (exception > dignity > placement > aspect) decided. */
  | 'lower-rung'
  /** Fired, and was set aside by an exception rule (named in `overriddenBy`). */
  | 'overridden'
  /** Fired, but is counted once under another family or the vargottama finding. */
  | 'counted-elsewhere'
  /** Modifies the reading without deciding it. */
  | 'modifier';

export interface FindingTrace {
  /** `<domain>.<family>.<slug>@<version>`. */
  readonly rule: string;
  readonly role: TraceRole;
  readonly direction: 'supports' | 'afflicts' | 'modifies';
  /** The precedence rung of the rule. */
  readonly rung: Precedence;
  /** For an exception: the rule key it cancels or modifies. */
  readonly cancels?: string;
  /** For 'overridden': the exception rule that set it aside. */
  readonly overriddenBy?: string;
  /** For 'counted-elsewhere': why ('vargottama' or 'same-graha') and, if known, where. */
  readonly countedUnder?: { readonly reason: string; readonly by?: string };
  /** The graha positions the finding rests on, as `Graha@varga`. */
  readonly grahas: readonly string[];
  /** The fact values the rule read, by path. */
  readonly facts: Readonly<Record<string, string | number | boolean>>;
  /** The classical verse, e.g. "BPHS 21.2". */
  readonly source: string;
  readonly review: ReviewStatus;
}

export interface FamilyTrace {
  readonly family: FamilyId;
  readonly frame: Frame;
  /** The domain house this family reads, in a domain with several houses. */
  readonly house?: HouseNumber;
  /** Frames merged into this one (the Moon frame into the lagna when they coincide). */
  readonly merged?: readonly Frame[];
  readonly state: FamilyState;
  /** The rung that decided the state. */
  readonly decidedOn?: Precedence;
  readonly findings: readonly FindingTrace[];
  /** Rules that could not be checked, and the fact they lacked. */
  readonly unevaluated?: readonly { readonly rule: string; readonly missing: readonly string[] }[];
  readonly vargottama?: readonly Graha[];
}

export interface TableInputTrace {
  readonly input: string;
  readonly meaning: string;
  readonly state: FamilyState;
  /** The input reads differently within the birth-time window. */
  readonly timeSensitive?: true;
}

export interface RowTrace {
  readonly row: string;
  readonly verdict: DomainState;
  /** The row's condition, as the spec states it. */
  readonly when: string;
}

export interface PeriodTrace {
  readonly level: 'MD' | 'AD' | 'PD';
  readonly lord: Graha;
  /** Lords of the enclosing periods, outermost first. */
  readonly within?: readonly Graha[];
  readonly start: string;
  readonly end: string;
  readonly reads: 'supports' | 'afflicts' | 'mixed';
  /** How the lord touches the domain: owns or occupies its house, or is its karaka. */
  readonly activates: readonly string[];
  readonly lordHouse: number;
  readonly lordRules: readonly number[];
  readonly functional: string;
  readonly for: readonly string[];
  readonly against: readonly string[];
  readonly weak?: true;
  readonly now?: true;
  readonly rules: readonly string[];
}

export interface DomainTrace {
  readonly domain: string;
  readonly verdict: DomainState;
  /** 'time-sensitive': another instant of the birth-time window gives another verdict. */
  readonly certainty: 'stable' | 'time-sensitive';
  /** certainty === 'time-sensitive', as a flag. */
  readonly ambiguous: boolean;
  /** Verdicts at other instants of the birth-time window. */
  readonly otherVerdicts?: readonly { readonly verdict: DomainState; readonly row: string }[];
  readonly decision: {
    readonly table: string;
    readonly row: string;
    readonly when: string;
    readonly principle: string;
    /** 'classical': verse-stated; 'editorial': Jyotir's own, with a reason; 'structural': fallback. */
    readonly basis: 'classical' | 'editorial' | 'structural';
    readonly verses: readonly string[];
    readonly inputs: readonly TableInputTrace[];
    /** Rows checked before the one that fired; their conditions did not hold (full detail). */
    readonly notMatched?: readonly RowTrace[];
  };
  readonly families: readonly FamilyTrace[];
  readonly periods: readonly PeriodTrace[];
  /** Periods left out of `periods` at compact detail. */
  readonly periodsOmitted?: number;
}

export interface YogaTrace {
  readonly yoga: string;
  readonly name: string;
  readonly frame: string;
  readonly tradition: string;
  readonly grahas: readonly Graha[];
  readonly houses: readonly number[];
  readonly via: readonly string[];
  readonly source: string;
  /** Present for part of the birth-time window only. */
  readonly timeDependent?: true;
}

export interface YogasTrace {
  readonly present: readonly YogaTrace[];
  /** Yogas checked and not present. Do not claim these for the chart. */
  readonly absent?: readonly string[];
  readonly checked: number;
}

/** The classical mangal dosha check (BPHS 80.47) and what sets it aside. */
export interface MangalTrace {
  readonly classical: 'present' | 'absent' | 'insufficient';
  readonly marsHouse?: number;
  readonly inMangalHouse?: boolean;
  /** Benefics whose conjunction or aspect cancels it (BPHS 80.47). */
  readonly cancelledBy?: readonly Graha[];
  /** Popular tradition (Moon and Venus frames too); not a classical finding. */
  readonly popular: { readonly present: boolean; readonly frames: readonly string[] };
  readonly source: string;
}

/** One domain in the overview: its verdict, the row that fired and the findings that decided it. */
export interface OverviewDomainTrace {
  readonly domain: string;
  readonly verdict: DomainState;
  readonly certainty: 'stable' | 'time-sensitive';
  readonly ambiguous: boolean;
  readonly row: string;
  readonly when: string;
  readonly inputs: Readonly<Record<string, FamilyState>>;
  /** `rule (source): grahas, direction` for each deciding or overriding finding. */
  readonly decidedBy: readonly string[];
}
