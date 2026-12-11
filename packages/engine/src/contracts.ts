/**
 * Module contracts for the engine and predict packages (spec v1.1.0-draft, M0b).
 * Source of truth from M1 on; docs/spec/contracts.ts is the reviewed spec snapshot.
 * Predict-side types (RuleMatch, FamilyVerdict, DomainVerdict, Report) move to
 * packages/predict in M3.
 *
 * Refines plan section 5. Type definitions only: no runtime code, no imports
 * (the single `declare const` below is a type-level brand and emits nothing).
 * Every boundary returns Result<T>. All data is immutable (readonly everywhere).
 *
 * Conventions: longitudes are sidereal (Lahiri, profile north-indian@1) in
 * degrees [0, 360); sign indices 0 = Aries .. 11 = Pisces; houses 1..12
 * (whole-sign from the lagna); nakshatra indices 0 = Ashwini .. 26 = Revati;
 * instants are ISO-8601 strings in UTC with a trailing 'Z' (IsoUtc) unless the
 * type says IsoLocal.
 *
 * Time uncertainty (plan section 7): any fact that can change inside the
 * possible birth-time window is a Segmented<T>, an ordered list of
 * {fromUtc, toUtc, value} covering the whole window. Exact time gives one
 * segment with fromUtc == toUtc. There is no special two-valued case: a
 * window may hold any number of changes (Moon sign, nakshatra, pada, lagna...).
 *
 * Check (uses the repo's tsconfig.base.json options via docs/spec/tsconfig.json):
 *   npx -p typescript@5.9 tsc --noEmit -p docs/spec/tsconfig.json
 */

// ---------------------------------------------------------------- primitives

declare const brand: unique symbol;
/** Nominal type: a plain string/number is not assignable without a checked constructor. */
export type Brand<T, B extends string> = T & { readonly [brand]: B };

export type IsoUtc = Brand<string, 'IsoUtc'>; // e.g. "1889-11-14T17:36:00Z"
export type IsoLocal = Brand<string, 'IsoLocal'>; // e.g. "1889-11-14T23:06:00" (no offset)
export type IsoDate = Brand<string, 'IsoDate'>; // e.g. "2026-10-20"
export type LocalClock = Brand<string, 'LocalClock'>; // "HH:MM" or "HH:MM:SS"
export type Degrees = Brand<number, 'Degrees'>;

export type Graha =
  'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';
export type SignIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type HouseNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type NakshatraIndex =
  | 0
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20
  | 21
  | 22
  | 23
  | 24
  | 25
  | 26;
export type Pada = 1 | 2 | 3 | 4;
/** The sixteen vargas of BPHS 6.3-4 (varga/shodasha.ts); Facts.vargas carries D1, D7, D9, D10. */
export type VargaId =
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'D7'
  | 'D9'
  | 'D10'
  | 'D12'
  | 'D16'
  | 'D20'
  | 'D24'
  | 'D27'
  | 'D30'
  | 'D40'
  | 'D45'
  | 'D60';

/** One stretch of the birth-time window over which a fact is constant. */
export interface TimeSegment<T> {
  readonly fromUtc: IsoUtc; // inclusive
  readonly toUtc: IsoUtc; // exclusive, except the last segment (inclusive window end)
  readonly value: T;
}

/**
 * Non-empty, ordered, contiguous segments: seg[0].fromUtc = window start,
 * seg[i].toUtc = seg[i+1].fromUtc, last.toUtc = window end. Adjacent segments
 * have different values. Exact birth time: exactly one segment.
 */
export type Segmented<T> = readonly [TimeSegment<T>, ...TimeSegment<T>[]];

/** Earliest and latest value of a continuously varying instant over a segment (equal for exact time). */
export interface TimeBounds {
  readonly earliest: IsoUtc;
  readonly latest: IsoUtc;
}

export type NonEmpty<T> = readonly [T, ...T[]];

export type Result<T> =
  | { readonly ok: true; readonly value: T; readonly diagnostics: readonly Diagnostic[] }
  | { readonly ok: false; readonly diagnostics: NonEmpty<Diagnostic> }; // a failure always says why

// ---------------------------------------------------------------- diagnostics

export type DiagnosticCode =
  // input and time
  | 'INVALID_INPUT' // malformed date/time/coordinates
  | 'TIME_UNKNOWN' // timeAccuracy 'unknown': lagna frame absent, dependent families insufficient
  | 'TZ_UNKNOWN_ZONE' // tz name not in the pinned tzdata
  | 'TZ_AMBIGUOUS' // local time occurs twice (DST fold); ambiguityChoice required
  | 'TZ_GAP' // local time does not exist (DST/war-time gap); ambiguityChoice required
  | 'TZDATA_KNOWN_GAP' // tzdata known not to model this place/period (e.g. Bombay Time)
  | 'OFFSET_OVERRIDE_USED' // offsetOverrideSec replaced the tzdb offset
  | 'LMT_USED' // local mean time (lon/15 h) used
  | 'ASOF_BEFORE_BIRTH'
  // ephemeris
  | 'MOSHIER_NOT_USED' // returned flags lack SEFLG_MOSEPH: hard error, never a silent fallback
  | 'SE_VERSION_MISMATCH' // WASM/oracle SE version differs from the pinned one
  | 'DATE_OUT_OF_RANGE' // outside the Moshier range (3000 BCE - 3000 CE) or the tested range
  | 'ASOF_BEYOND_DASHA' // asOf lies beyond the computed Vimshottari periods (hard error)
  | 'HIGH_LATITUDE' // ascendant numerically unstable near the polar circles
  | 'SE_ERROR' // Swiss Ephemeris returned an error (swe-wasm SweDiagnosticCode)
  | 'SE_WARNING' // Swiss Ephemeris returned a warning string (swe-wasm SweDiagnosticCode)
  // facts
  | 'BOUNDARY_NEAR' // a fact's margin is under the time-sensitive threshold (5 min)
  | 'FACT_SEGMENTED' // a fact has more than one segment inside the possible time range
  | 'PLANET_STATIONARY' // |speed| under the station threshold; retro flag is boundary-sensitive
  | 'FACT_NOT_COMPUTED' // a required fact is not implemented yet (e.g. Shadbala before M5)
  | 'PROFILE_MISMATCH' // fact computed under a different convention profile
  // predict
  | 'RULE_CONFLICT'; // two non-independent matches disagree on the deciding rung (decision-tables.md section 2.1)

export type Severity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  readonly code: DiagnosticCode;
  readonly severity: Severity;
  readonly message: string; // English; UI localises by code
  readonly path?: string; // JSON-pointer-like path into the input or facts
  readonly data?: Readonly<Record<string, string | number | boolean>>;
}

// ---------------------------------------------------------------- engine: inputs

/** Birth time, discriminated on timeAccuracy: a clock time exists iff the accuracy is not 'unknown'. */
export type BirthTime =
  | { readonly timeAccuracy: 'exact'; readonly localTime: LocalClock }
  | {
      readonly timeAccuracy: 'window';
      readonly localTime: LocalClock;
      readonly plusMinusMin: number;
    }
  | { readonly timeAccuracy: 'unknown'; readonly localTime?: never };

export type TimeAccuracy = BirthTime['timeAccuracy'];

export interface BirthPlace {
  readonly lat: Degrees; // north positive
  readonly lon: Degrees; // east positive
  readonly tz?: string; // IANA zone name; absent -> resolved from coordinates
  readonly offsetOverrideSec?: number; // fixed offset, east positive; wins over tz
  readonly lmt?: boolean; // use local mean time (lon/15 h)
  readonly label?: string;
}

export type BirthInput = BirthTime & {
  readonly localDate: IsoDate;
  readonly place: BirthPlace;
  readonly ambiguityChoice?: 'earlier' | 'later'; // required when TZ_AMBIGUOUS or TZ_GAP
  readonly asOf: IsoDate; // drives current dasha (and later transits); never "today" implicitly
  readonly gender?: 'male' | 'female' | 'unspecified';
};

export interface Resolved {
  readonly utc: IsoUtc; // stated instant; for unknown time the local-noon instant, used ONLY to anchor the window
  readonly jdUt: number;
  readonly offsetSec: number;
  readonly offsetSource: 'tzdb' | 'override' | 'lmt';
  readonly tzdbVersion: string; // e.g. "2025b"
  readonly window: readonly [IsoUtc, IsoUtc]; // possible instants: [utc, utc] for exact, +-window, or the whole local day
  readonly warnings: readonly Diagnostic[];
}

// ---------------------------------------------------------------- engine: facts

/** Distance to the nearest boundary of a discrete fact, in arc and in birth time. */
export interface Margin {
  readonly deg: Degrees;
  readonly minutes: number; // birth-time minutes until the fact would change (either direction)
  readonly boundary:
    | 'sign'
    | 'nakshatra'
    | 'pada'
    | 'navamsa'
    | 'saptamsa'
    | 'dasamsa'
    | 'house'
    // the other shodashavarga divisions (varga/varga.ts VARGA_MARGIN)
    | 'hora'
    | 'drekkana'
    | 'chaturthamsa'
    | 'dvadasamsa'
    | 'shodasamsa'
    | 'vimsamsa'
    | 'siddhamsa'
    | 'bhamsa'
    | 'trimsamsa'
    | 'khavedamsa'
    | 'akshavedamsa'
    | 'shashtyamsa';
}

/** Lagna-independent position. Houses live in LagnaFrame, so a placement never carries one. */
export interface Placement {
  readonly lon: Degrees;
  readonly sign: SignIndex;
  readonly degInSign: Degrees;
  readonly nakshatra: NakshatraIndex;
  readonly pada: Pada;
}

export type DignityState =
  'exalted' | 'moolatrikona' | 'own' | 'friend' | 'neutral' | 'enemy' | 'debilitated' | 'none'; // nodes outside their (contested) exaltation/debilitation signs

/**
 * Raw sign dignity only. Combustion and neecha bhanga are NOT folded in here:
 * they are separate facts (PlanetFact.combust) evaluated by exception rules
 * (decision-tables.md section 2), so there is one encoding of each.
 */
export interface Dignity {
  readonly state: DignityState;
  readonly basis: 'naisargika'; // natural relationship; compound (panchadha) arrives with M5
}

export interface PlanetFact extends Placement {
  readonly graha: Graha;
  readonly speed: number; // deg/day
  readonly retro: boolean;
  readonly combust: boolean;
  readonly dignity: Dignity;
  readonly margin: Margin;
}

export interface House {
  readonly num: HouseNumber;
  readonly sign: SignIndex;
  readonly lord: Graha;
  readonly occupants: readonly Graha[];
}

export type Twelve<T> = readonly [T, T, T, T, T, T, T, T, T, T, T, T];

/**
 * Everything that needs the lagna, tied together: lagna, houses and lordship
 * are all present (Facts.lagnaFrame) or all absent (time unknown).
 */
export interface LagnaFrame {
  readonly lagna: Placement & { readonly margin: Margin };
  readonly houses: Twelve<House>; // index 0 = house 1
  readonly lordship: Readonly<Record<Graha, readonly HouseNumber[]>>; // [] for Rahu/Ketu
  readonly planetHouses: Readonly<Record<Graha, HouseNumber>>;
}

export interface VargaChart {
  readonly varga: VargaId;
  readonly lagnaSign?: SignIndex; // absent when time unknown
  readonly signs: Readonly<Record<Graha, SignIndex>>;
  readonly vargottama: readonly Graha[]; // D9 only: same sign as D1 (one finding, decision-tables.md section 3.3)
  readonly margins: Readonly<Partial<Record<Graha | 'Lagna', Margin>>>;
}

/** An aspect always has exactly one target; signs keep it lagna-independent (houses are per frame). */
export type AspectTarget =
  | { readonly kind: 'sign'; readonly sign: SignIndex }
  | { readonly kind: 'graha'; readonly graha: Graha };

export interface Aspect {
  readonly from: Graha;
  readonly target: AspectTarget;
  readonly kind: 7 | 4 | 8 | 5 | 9 | 3 | 10; // full aspect: 7th all; Mars 4/8, Jupiter 5/9, Saturn 3/10
}

export type DashaLevel = 'MD' | 'AD' | 'PD';

export interface Period {
  readonly level: DashaLevel;
  readonly lord: Graha;
  readonly start: TimeBounds; // over the segment's birth instants; equal bounds for exact time
  readonly end: TimeBounds; // exclusive; Vimshottari year = 365.25 days (profile)
  readonly parentLords: readonly Graha[]; // [] for MD; [MD] for AD; [MD, AD] for PD
}

export interface DashaFacts {
  /** Segments change where the birth nakshatra lord (MD at birth) changes. */
  readonly balance: Segmented<{
    readonly lord: Graha;
    readonly yearsMin: number;
    readonly yearsMax: number;
  }>;
  readonly periods: Segmented<readonly Period[]>;
  /** MD, AD, PD covering BirthInput.asOf; segments change where any of the three lords changes. */
  readonly currentAsOf: Segmented<readonly [Period, Period, Period]>;
}

export type Paksha = 'shukla' | 'krishna';
export type Vara =
  'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

/**
 * The 11 karanas over the 60 half-tithis of a lunar month (plan R-8):
 * half-tithi 1 = Kimstughna; 2..57 = the 7 movable karanas cycling 8 times
 * (Bava, Balava, Kaulava, Taitila, Gara, Vanija, Vishti); 58 = Shakuni,
 * 59 = Chatushpada, 60 = Naga. The type ties each name to its half-tithis.
 */
export type MovableKarana =
  'Bava' | 'Balava' | 'Kaulava' | 'Taitila' | 'Gara' | 'Vanija' | 'Vishti';
export type FixedKarana = 'Shakuni' | 'Chatushpada' | 'Naga' | 'Kimstughna';
export type KaranaName = MovableKarana | FixedKarana;

export type Karana =
  | { readonly halfTithi: 1; readonly name: 'Kimstughna' }
  | { readonly halfTithi: 2 | 9 | 16 | 23 | 30 | 37 | 44 | 51; readonly name: 'Bava' }
  | { readonly halfTithi: 3 | 10 | 17 | 24 | 31 | 38 | 45 | 52; readonly name: 'Balava' }
  | { readonly halfTithi: 4 | 11 | 18 | 25 | 32 | 39 | 46 | 53; readonly name: 'Kaulava' }
  | { readonly halfTithi: 5 | 12 | 19 | 26 | 33 | 40 | 47 | 54; readonly name: 'Taitila' }
  | { readonly halfTithi: 6 | 13 | 20 | 27 | 34 | 41 | 48 | 55; readonly name: 'Gara' }
  | { readonly halfTithi: 7 | 14 | 21 | 28 | 35 | 42 | 49 | 56; readonly name: 'Vanija' }
  | { readonly halfTithi: 8 | 15 | 22 | 29 | 36 | 43 | 50 | 57; readonly name: 'Vishti' }
  | { readonly halfTithi: 58; readonly name: 'Shakuni' }
  | { readonly halfTithi: 59; readonly name: 'Chatushpada' }
  | { readonly halfTithi: 60; readonly name: 'Naga' };

/** Panchang at one birth instant; Facts.panchang segments it over the window. */
export interface Panchang {
  readonly tithi: { readonly index: number; readonly paksha: Paksha; readonly endsUtc: IsoUtc }; // index 1..30
  readonly vara: Vara; // by sunrise-to-sunrise civil day (profile sunrise definition)
  readonly nakshatra: { readonly index: NakshatraIndex; readonly endsUtc: IsoUtc };
  readonly yoga: { readonly index: number; readonly endsUtc: IsoUtc }; // index 0..26
  readonly karana: Karana & { readonly endsUtc: IsoUtc };
  readonly sunriseUtc: IsoUtc;
  readonly sunriseDefinition:
    | 'upper-limb-refracted'
    | 'upper-limb-geometric' // M2b: completes the profile's {disc, refraction} product
    | 'centre-refracted'
    | 'centre-geometric';
}

/** Moon-based summary; also the koota (Ashtakoota) input of one partner. */
export interface Avakhada {
  readonly rashi: SignIndex; // Moon sign
  readonly nakshatra: NakshatraIndex;
  readonly pada: Pada;
  readonly rashiLord: Graha;
  readonly nakshatraLord: Graha;
  readonly varna: 'Brahmin' | 'Kshatriya' | 'Vaishya' | 'Shudra';
  readonly vashya: 'Chatushpada' | 'Manava' | 'Jalachara' | 'Vanachara' | 'Keeta';
  readonly yoni: string; // one of 14 animals (koota table)
  readonly gana: 'Deva' | 'Manushya' | 'Rakshasa';
  readonly nadi: 'Adi' | 'Madhya' | 'Antya';
}

export type KootaInputs = Avakhada;

/** Matching input: each partner's koota inputs over their own birth-time window. */
export interface MatchInput {
  readonly groom: Segmented<KootaInputs>;
  readonly bride: Segmented<KootaInputs>;
}

export type BoundaryKind =
  | 'lagna-sign'
  | 'moon-sign'
  | 'moon-nakshatra'
  | 'moon-pada'
  | 'saptamsa-sign'
  | 'navamsa-sign'
  | 'dasamsa-sign'
  | 'dasha-lord' // MD/AD lord at birth
  | 'dasha-current' // MD/AD/PD lords covering BirthInput.asOf (DashaFacts.currentAsOf)
  | 'planet-sign'
  | 'planet-nakshatra' // nakshatra or pada of a graha other than the Moon
  | 'retrograde' // PlanetFact.retro (a station inside the window)
  | 'combustion' // PlanetFact.combust
  | 'dignity' // PlanetFact.dignity.state
  | 'tithi'
  | 'karana'
  | 'yoga'
  | 'vara'
  | 'moon-vashya' // Avakhada Vashya group (sign edges and 15 deg Sagittarius / Capricorn)
  | 'shadbala-minimum' // PlanetShadbala.meetsMinimum of a graha (M5)
  | 'varga-sign' // a sign in one of the twelve vargas outside D1, D7, D9, D10 (bphs-extensions.ts)
  | 'bphs-day' // ghati, special lagna sign, day/night or twilight of the vara day (bphs-extensions.ts)
  | 'baladi' // a graha's baladi avastha (6 deg bands)
  | 'chara-karaka' // the chara karaka order (BPHS 32)
  | 'dasha-other-current'; // MD/AD at asOf of Ashtottari, Yogini, Chara or Narayana (dasha-extensions.ts)

/** A change of a discrete fact inside the uncertainty window, found by bisection; segment edges come from these. */
export interface BoundaryEvent {
  readonly kind: BoundaryKind;
  readonly graha?: Graha | 'Lagna';
  readonly atUtc: IsoUtc;
  readonly atLocal: IsoLocal;
  readonly from: string; // previous value (e.g. "Cancer", "Pushya-3")
  readonly to: string;
}

export interface Facts {
  readonly provenance: Provenance;
  readonly resolved: Resolved;
  readonly lagnaFrame?: Segmented<LagnaFrame>; // absent iff timeAccuracy is 'unknown' -> 'insufficient'
  readonly planets: Readonly<Record<Graha, Segmented<PlanetFact>>>; // usually one segment except the Moon
  readonly vargas: Readonly<Partial<Record<VargaId, Segmented<VargaChart>>>>;
  readonly aspects: Segmented<readonly Aspect[]>;
  readonly conjunctions: Segmented<readonly (readonly Graha[])[]>;
  readonly paksha: Segmented<Paksha>;
  readonly dasha: DashaFacts;
  readonly panchang: Segmented<Panchang>; // M2 basic only
  readonly avakhada: Segmented<Avakhada>;
  /**
   * M5 (docs/handoff/M5.md). Absent when the birth time is unknown (no lagna): the strength
   * family is then 'insufficient'. Mirrored in docs/spec/contracts.ts.
   */
  readonly strength?: StrengthFacts;
  readonly changes: readonly BoundaryEvent[]; // [] for exact time
}

/** Build/version metadata of a Facts or Report object; part of the memo fingerprint. */
export interface Provenance {
  readonly fingerprint: string; // hash(normalised input + every version below)
  readonly engineVersion: string;
  readonly seVersion: string; // e.g. "2.10.03"
  readonly ephemeris: 'moshier'; // asserted from returned flags
  readonly ayanamsa: 'lahiri' | 'raman' | 'krishnamurti' | 'yukteshwar'; // profile.ayanamsa.name; lahiri (SE_SIDM_LAHIRI, 1) by default
  readonly node: 'mean' | 'true';
  readonly tzdbVersion: string;
  readonly profile: 'north-indian@1';
  readonly contentVersion?: string; // Report only
}

// ---------------------------------------------------------------- predict

export type FamilyId = 'bhava' | 'bhavesh' | 'karaka' | 'yoga' | 'strength';
export type Frame = 'lagna' | 'moon' | 'D7' | 'D9' | 'D10';
export type Domain =
  'marriage' | 'personality' | 'career' | 'wealth' | 'health' | 'children' | 'education';
export type FamilyState = 'favourable' | 'challenging' | 'mixed' | 'insufficient' | 'n/a';
/**
 * Domain states (decision-tables.md section 1.1). 'mixed' means a real
 * contradiction; one-sided or absent evidence has its own states.
 */
export type DomainState =
  Exclude<FamilyState, 'n/a'> | 'leans-favourable' | 'leans-challenging' | 'no-indication';
export type ReviewStatus = 'draft' | 'verse-checked' | 'reviewed';
export type Precedence = 'exception' | 'dignity' | 'placement' | 'aspect'; // plan section 6.2, highest first

/** Pointer from a match back to the facts it used. */
export interface FactRef {
  readonly path: string; // e.g. "planets.Venus.dignity"
  readonly value: string | number | boolean;
}

/**
 * The unit of evidence independence (decision-tables.md section 2.1): the
 * position of one graha (or the lagna) in one varga. The frame anchor is not
 * a base fact of a match in that frame.
 */
export interface BaseFact {
  readonly graha: Graha | 'Lagna';
  readonly varga: VargaId;
}

/** Runtime reference to a provenance record (provenance.schema.json). */
export interface ProvenanceRef {
  readonly ruleId: string;
  readonly ruleVersion: number;
  readonly locator: string; // e.g. "BPHS 18.1 (etext:sanskrit/raw_etexts@1ee0342b)"
  readonly reviewStatus: ReviewStatus;
}

export type RuleMatch = {
  readonly ruleId: string;
  readonly ruleVersion: number;
  readonly family: FamilyId | 'popular';
  readonly frame: Frame;
  readonly direction: 'supports' | 'afflicts' | 'modifies';
  readonly facts: readonly FactRef[];
  readonly baseFacts: NonEmpty<BaseFact>;
  readonly provenance: ProvenanceRef;
} & (
  | { readonly precedence: 'exception'; readonly exceptionOf: string } // ruleId this match cancels or modifies
  | { readonly precedence: Exclude<Precedence, 'exception'>; readonly exceptionOf?: never }
);

/** A rule that could not be evaluated because a fact it needs is absent. */
export interface UnevaluatedRule {
  readonly ruleId: string;
  readonly precedence: Precedence; // the rung the rule would have matched on (declared statically)
  readonly missing: NonEmpty<string>; // fact paths
  readonly code: 'FACT_NOT_COMPUTED' | 'TIME_UNKNOWN';
}

export interface FamilyVerdict {
  readonly family: FamilyId;
  readonly frame: Frame;
  readonly mergedFrames: readonly Frame[]; // e.g. ['moon'] when the Moon frame merged into lagna
  readonly state: FamilyState;
  readonly because: readonly RuleMatch[];
  readonly overriddenBy?: readonly RuleMatch[];
  readonly unevaluated?: readonly UnevaluatedRule[];
  readonly countedUnder?: readonly RuleMatch[]; // dropped here because another family counts the same base facts (section 2.2)
  readonly vargottama?: readonly Graha[]; // D1/D9 findings counted once (decision-tables.md section 3.3)
}

export interface TimingWindow {
  readonly startUtc: IsoUtc;
  readonly endUtc: IsoUtc;
  readonly period: Period;
  readonly direction: 'supports' | 'afflicts' | 'mixed';
  readonly reason: readonly ('owns' | 'occupies')[]; // the lord owns or occupies the domain house
}

export interface DomainVerdict {
  readonly domain: Domain;
  readonly state: DomainState; // the state at the stated birth instant
  readonly decisionRow: string; // id of the decision-table row that fired, e.g. "MAR-03"
  readonly tableVersion: string; // e.g. "marriage@0.2.0-draft"
  readonly families: readonly FamilyVerdict[];
  readonly timing: readonly TimingWindow[];
  readonly certainty: 'stable' | 'time-sensitive'; // time-sensitive iff bySegment has segments with different states
  readonly bySegment: Segmented<{ readonly state: DomainState; readonly decisionRow: string }>;
}

export interface Report {
  readonly asOf: IsoDate; // echoes BirthInput.asOf
  readonly domains: readonly DomainVerdict[];
  readonly popular: readonly RuleMatch[]; // "Popular tradition, not in classical texts"; never in decision tables
  readonly provenance: Provenance;
  readonly contentVersion: string;
}

// ---- Strength (M5): Shadbala (strength/shadbala.ts) and Ashtakavarga (strength/ashtakavarga.ts)

/** The seven grahas that take part in Shadbala and Ashtakavarga (no nodes). */
export type StrengthGraha = Exclude<Graha, 'Rahu' | 'Ketu'>;

export interface SthanaBala {
  readonly uchcha: number;
  readonly saptavargaja: number;
  readonly ojayugma: number;
  readonly kendradi: number;
  readonly drekkana: number;
  readonly total: number;
}

export interface KalaBala {
  readonly natonnata: number;
  readonly paksha: number;
  readonly tribhaga: number;
  readonly abda: number;
  readonly masa: number;
  readonly vara: number;
  readonly hora: number;
  readonly ayana: number;
  readonly yuddha: number;
  readonly total: number;
}

/** One graha's Shadbala; every bala in virupas (60 virupas = 1 rupa). */
export interface PlanetShadbala {
  readonly sthana: SthanaBala;
  readonly dig: number;
  readonly kala: KalaBala;
  readonly chesta: number;
  readonly naisargika: number;
  readonly drik: number;
  /** Sum of the six balas, virupas. */
  readonly virupas: number;
  /** virupas / 60, rounded to 0.01. */
  readonly rupas: number;
  /** The classical minimum in rupas (Sun 6.5, Moon 6, Mars 5, Mercury 7, Jupiter 6.5, Venus 5.5, Saturn 5). */
  readonly requiredRupas: number;
  /** rupas (rounded) / requiredRupas, rounded down to 0.01: 1.00 or more iff meetsMinimum. */
  readonly ratio: number;
  /** rupas (the rounded value shown) >= requiredRupas; false: the graha lacks strength (ADR 0013). */
  readonly meetsMinimum: boolean;
}

export type Shadbala = Readonly<Record<StrengthGraha, PlanetShadbala>>;

export type AshtakavargaContributor = StrengthGraha | 'Lagna';

/** Twelve bindu counts, index = sign (0 = Aries). */
export type SignPoints = readonly number[];

export interface Ashtakavarga {
  /** Bhinnashtakavarga per graha: bindus per sign (0-8); each graha's total is fixed. */
  readonly bav: Readonly<Record<StrengthGraha, SignPoints>>;
  /** Per graha and contributor: 1 where that contributor gives a bindu (prastara rows). */
  readonly prastara: Readonly<
    Record<StrengthGraha, Readonly<Record<AshtakavargaContributor, SignPoints>>>
  >;
  /** Sarvashtakavarga: the BAV sums per sign (total 337). */
  readonly sav: SignPoints;
}

export interface StrengthFacts {
  /** Shadbala variant id (profile.shadbala.variant). */
  readonly variant: string;
  readonly shadbala: Segmented<Shadbala>;
  readonly ashtakavarga: Segmented<Ashtakavarga>;
}
