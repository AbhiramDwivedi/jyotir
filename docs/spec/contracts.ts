/**
 * Module contracts for the engine and predict packages (spec v1.0.0-draft, M0b).
 *
 * Refines plan section 5. Type definitions only: no runtime code, no imports.
 * Every boundary returns Result<T>. All data is immutable (readonly everywhere).
 *
 * Conventions: longitudes are sidereal (Lahiri, profile north-indian@1) in
 * degrees [0, 360); sign indices 0 = Aries .. 11 = Pisces; houses 1..12
 * (whole-sign from the lagna); nakshatra indices 0 = Ashwini .. 26 = Revati;
 * instants are ISO-8601 strings in UTC with a trailing 'Z' unless the field
 * name says Local.
 *
 * Check: npx -p typescript@5.6.3 tsc --noEmit --strict docs/spec/contracts.ts
 */

// ---------------------------------------------------------------- primitives

export type IsoUtc = string;          // e.g. "1889-11-14T17:36:00Z"
export type IsoLocal = string;        // e.g. "1889-11-14T23:06:00" (no offset)
export type IsoDate = string;         // e.g. "2026-10-20"
export type Degrees = number;

export type Graha =
  | 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';
export type SignIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type HouseNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type NakshatraIndex =
  | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13
  | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26;
export type Pada = 1 | 2 | 3 | 4;
export type VargaId = 'D1' | 'D9' | 'D10';

/** A fact that may take two values when the birth time is unknown or uncertain (plan section 7). */
export type MaybeTwoValued<T> =
  | { readonly kind: 'single'; readonly value: T }
  | { readonly kind: 'two-valued'; readonly before: T; readonly after: T; readonly switchesAtUtc: IsoUtc };

export type Result<T> =
  | { readonly ok: true; readonly value: T; readonly diagnostics: readonly Diagnostic[] }
  | { readonly ok: false; readonly diagnostics: readonly Diagnostic[] };

// ---------------------------------------------------------------- diagnostics

export type DiagnosticCode =
  // input and time
  | 'INVALID_INPUT'            // malformed date/time/coordinates
  | 'TIME_UNKNOWN'             // timeAccuracy 'unknown': lagna/houses absent, dependent families insufficient
  | 'TZ_UNKNOWN_ZONE'          // tz name not in the pinned tzdata
  | 'TZ_AMBIGUOUS'             // local time occurs twice (DST fold); ambiguityChoice required
  | 'TZ_GAP'                   // local time does not exist (DST/war-time gap); ambiguityChoice required
  | 'TZDATA_KNOWN_GAP'         // tzdata known not to model this place/period (e.g. Bombay Time)
  | 'OFFSET_OVERRIDE_USED'     // offsetOverrideSec replaced the tzdb offset
  | 'LMT_USED'                 // local mean time (lon/15 h) used
  | 'ASOF_BEFORE_BIRTH'
  // ephemeris
  | 'MOSHIER_NOT_USED'         // returned flags lack SEFLG_MOSEPH: hard error, never a silent fallback
  | 'SE_VERSION_MISMATCH'      // WASM/oracle SE version differs from the pinned one
  | 'DATE_OUT_OF_RANGE'        // outside the Moshier range (3000 BCE - 3000 CE) or the tested range
  | 'HIGH_LATITUDE'            // ascendant numerically unstable near the polar circles
  // facts
  | 'BOUNDARY_NEAR'            // a fact's margin is under the time-sensitive threshold (5 min)
  | 'MOON_TWO_VALUED'          // Moon changes sign/nakshatra inside the possible time range
  | 'PLANET_STATIONARY'        // |speed| under the station threshold; retro flag is boundary-sensitive
  | 'FACT_NOT_COMPUTED'        // a required fact is not implemented yet (e.g. Shadbala before M5)
  | 'PROFILE_MISMATCH';        // fact computed under a different convention profile

export type Severity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  readonly code: DiagnosticCode;
  readonly severity: Severity;
  readonly message: string;               // English; UI localises by code
  readonly path?: string;                 // JSON-pointer-like path into the input or facts
  readonly data?: Readonly<Record<string, string | number | boolean>>;
}

// ---------------------------------------------------------------- engine: inputs

export type TimeAccuracy = 'exact' | { readonly plusMinusMin: number } | 'unknown';

export interface BirthPlace {
  readonly lat: Degrees;                  // north positive
  readonly lon: Degrees;                  // east positive
  readonly tz?: string;                   // IANA zone name; absent -> resolved from coordinates
  readonly offsetOverrideSec?: number;    // fixed offset, east positive; wins over tz
  readonly lmt?: boolean;                 // use local mean time (lon/15 h)
  readonly label?: string;
}

export interface BirthInput {
  readonly localDate: IsoDate;
  readonly localTime?: string;            // "HH:MM" or "HH:MM:SS"; absent iff timeAccuracy is 'unknown'
  readonly timeAccuracy: TimeAccuracy;
  readonly place: BirthPlace;
  readonly ambiguityChoice?: 'earlier' | 'later';   // required when TZ_AMBIGUOUS or TZ_GAP
  readonly asOf: IsoDate;                 // drives current dasha (and later transits); never "today" implicitly
  readonly gender?: 'male' | 'female' | 'unspecified';
}

export interface Resolved {
  readonly utc: IsoUtc;                   // for unknown time: the local-noon instant, flagged, used ONLY for date-level facts
  readonly jdUt: number;
  readonly offsetSec: number;
  readonly offsetSource: 'tzdb' | 'override' | 'lmt';
  readonly tzdbVersion: string;           // e.g. "2025b"
  readonly range?: readonly [IsoUtc, IsoUtc];        // possible instants (window or whole day)
  readonly warnings: readonly Diagnostic[];
}

// ---------------------------------------------------------------- engine: facts

/** Distance to the nearest boundary of a discrete fact, in arc and in birth time. */
export interface Margin {
  readonly deg: Degrees;
  readonly minutes: number;               // birth-time minutes until the fact would change (either direction)
  readonly boundary: 'sign' | 'nakshatra' | 'pada' | 'navamsa' | 'dasamsa' | 'house';
}

export interface Placement {
  readonly lon: Degrees;
  readonly sign: SignIndex;
  readonly degInSign: Degrees;
  readonly nakshatra: NakshatraIndex;
  readonly pada: Pada;
  readonly house?: HouseNumber;           // absent when the lagna is unknown
}

export type DignityState =
  | 'exalted' | 'moolatrikona' | 'own' | 'friend' | 'neutral' | 'enemy' | 'debilitated'
  | 'none';                               // nodes outside their (contested) exaltation/debilitation signs

export interface Dignity {
  readonly state: DignityState;
  readonly basis: 'naisargika';           // natural relationship; compound (panchadha) arrives with M5
  readonly modifiedBy?: readonly ('combust' | 'neecha-bhanga')[];
}

export interface PlanetFact extends Placement {
  readonly graha: Graha;
  readonly speed: number;                 // deg/day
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

export interface VargaChart {
  readonly varga: VargaId;
  readonly lagnaSign?: SignIndex;         // absent when time unknown
  readonly signs: Readonly<Record<Graha, SignIndex>>;
  readonly vargottama: readonly Graha[];  // D9 only: same sign as D1 (one finding, plan section 6.3)
  readonly margins: Readonly<Partial<Record<Graha | 'Lagna', Margin>>>;
}

export interface Aspect {
  readonly from: Graha;
  readonly toHouse?: HouseNumber;
  readonly toGraha?: Graha;
  readonly kind: 7 | 4 | 8 | 5 | 9 | 3 | 10;   // full aspect: 7th all; Mars 4/8, Jupiter 5/9, Saturn 3/10
}

export type DashaLevel = 'MD' | 'AD' | 'PD';

export interface Period {
  readonly level: DashaLevel;
  readonly lord: Graha;
  readonly startUtc: IsoUtc;
  readonly endUtc: IsoUtc;                // exclusive; Vimshottari year = 365.25 days (profile)
  readonly parentLords: readonly Graha[]; // [] for MD; [MD] for AD; [MD, AD] for PD
  readonly startRange?: readonly [IsoUtc, IsoUtc];   // under time uncertainty
}

export interface DashaFacts {
  readonly balance: { readonly lord: MaybeTwoValued<Graha>; readonly years: number; readonly range?: readonly [number, number] };
  readonly periods: readonly Period[];
  readonly currentAsOf: readonly Period[]; // MD, AD, PD covering BirthInput.asOf
}

export type Paksha = 'shukla' | 'krishna';
export type Vara = 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

/**
 * The 11 karanas over the 60 half-tithis of a lunar month (plan R-8):
 * half-tithi 1 = Kimstughna; 2..57 = the 7 movable karanas cycling 8 times
 * (Bava, Balava, Kaulava, Taitila, Gara, Vanija, Vishti); 58 = Shakuni,
 * 59 = Chatushpada, 60 = Naga.
 */
export type MovableKarana = 'Bava' | 'Balava' | 'Kaulava' | 'Taitila' | 'Gara' | 'Vanija' | 'Vishti';
export type FixedKarana = 'Shakuni' | 'Chatushpada' | 'Naga' | 'Kimstughna';
export type KaranaName = MovableKarana | FixedKarana;

export interface Panchang {
  readonly tithi: { readonly index: number; readonly paksha: Paksha; readonly endsUtc: IsoUtc };   // index 1..30
  readonly vara: Vara;                    // by sunrise-to-sunrise civil day (profile sunrise definition)
  readonly nakshatra: { readonly index: NakshatraIndex; readonly endsUtc: IsoUtc };
  readonly yoga: { readonly index: number; readonly endsUtc: IsoUtc };    // index 0..26
  readonly karana: { readonly halfTithi: number; readonly name: KaranaName; readonly endsUtc: IsoUtc }; // halfTithi 1..60
  readonly sunriseUtc: IsoUtc;
  readonly sunriseDefinition: 'upper-limb-refracted' | 'centre-refracted' | 'centre-geometric';
}

export interface Avakhada {
  readonly rashi: SignIndex;              // Moon sign
  readonly nakshatra: NakshatraIndex;
  readonly pada: Pada;
  readonly nakshatraLord: Graha;
  readonly varna: 'Brahmin' | 'Kshatriya' | 'Vaishya' | 'Shudra';
  readonly vashya: 'Chatushpada' | 'Manava' | 'Jalachara' | 'Vanachara' | 'Keeta';
  readonly yoni: string;                  // one of 14 animals (koota table)
  readonly gana: 'Deva' | 'Manushya' | 'Rakshasa';
  readonly nadi: 'Adi' | 'Madhya' | 'Antya';
}

export type BoundaryKind = 'lagna-sign' | 'moon-sign' | 'moon-nakshatra' | 'moon-pada' | 'navamsa-sign' | 'dasamsa-sign' | 'dasha-lord';

/** A change of a discrete fact inside the uncertainty window, found by bisection. */
export interface BoundaryEvent {
  readonly kind: BoundaryKind;
  readonly graha?: Graha | 'Lagna';
  readonly atUtc: IsoUtc;
  readonly atLocal: IsoLocal;
  readonly from: string;                  // previous value (e.g. "Cancer", "Pushya-3")
  readonly to: string;
}

export interface Facts {
  readonly provenance: Provenance;
  readonly resolved: Resolved;
  readonly lagna?: Placement & { readonly margin: Margin };   // absent when time unknown -> 'insufficient'
  readonly planets: Readonly<Record<Graha, PlanetFact>>;
  readonly houses?: readonly House[];     // length 12; absent when time unknown
  readonly vargas: Readonly<Partial<Record<VargaId, VargaChart>>>;
  readonly lordship?: Readonly<Record<Graha, readonly HouseNumber[]>>;   // absent when time unknown
  readonly aspects: readonly Aspect[];
  readonly conjunctions: readonly (readonly Graha[])[];
  readonly paksha: Paksha;
  readonly dasha: DashaFacts;
  readonly panchang: Panchang;            // M2 basic only
  readonly avakhada: MaybeTwoValued<Avakhada>;
  readonly strength?: { readonly shadbala?: never; readonly ashtakavarga?: never };  // shapes arrive in M5
  readonly uncertainty?: { readonly window: readonly [IsoUtc, IsoUtc]; readonly changes: readonly BoundaryEvent[] };
}

/** Build/version metadata of a Facts or Report object; part of the memo fingerprint. */
export interface Provenance {
  readonly fingerprint: string;           // hash(normalised input + every version below)
  readonly engineVersion: string;
  readonly seVersion: string;             // e.g. "2.10.03"
  readonly ephemeris: 'moshier';          // asserted from returned flags
  readonly ayanamsa: 'lahiri';            // SE_SIDM_LAHIRI (1)
  readonly node: 'mean' | 'true';
  readonly tzdbVersion: string;
  readonly profile: 'north-indian@1';
  readonly contentVersion?: string;       // Report only
}

// ---------------------------------------------------------------- predict

export type FamilyId = 'bhava' | 'bhavesh' | 'karaka' | 'yoga' | 'strength';
export type Frame = 'lagna' | 'moon' | 'D9' | 'D10';
export type Domain = 'marriage' | 'personality' | 'career' | 'wealth' | 'health' | 'children' | 'education';
export type FamilyState = 'favourable' | 'challenging' | 'mixed' | 'insufficient' | 'n/a';
export type DomainState = Exclude<FamilyState, 'n/a'>;
export type ReviewStatus = 'draft' | 'verse-checked' | 'reviewed';

/** Pointer from a match back to the facts it used. */
export interface FactRef {
  readonly path: string;                  // e.g. "planets.Venus.dignity"
  readonly value: string | number | boolean;
}

/** Runtime reference to a provenance record (provenance.schema.json). */
export interface ProvenanceRef {
  readonly ruleId: string;
  readonly ruleVersion: number;
  readonly locator: string;               // e.g. "BPHS 18.1 (etext:sanskrit/raw_etexts@1ee0342b)"
  readonly reviewStatus: ReviewStatus;
}

export interface RuleMatch {
  readonly ruleId: string;
  readonly ruleVersion: number;
  readonly family: FamilyId | 'popular';
  readonly frame: Frame;
  readonly direction: 'supports' | 'afflicts' | 'modifies';
  readonly precedence: 'exception' | 'dignity' | 'placement' | 'aspect';   // plan section 6.2
  readonly exceptionOf?: string;          // ruleId this match cancels or modifies
  readonly facts: readonly FactRef[];
  readonly provenance: ProvenanceRef;
}

export interface FamilyVerdict {
  readonly family: FamilyId;
  readonly frame: Frame;
  readonly mergedFrames: readonly Frame[]; // e.g. ['moon'] when the Moon frame merged into lagna
  readonly state: FamilyState;
  readonly because: readonly RuleMatch[];
  readonly overriddenBy?: readonly RuleMatch[];
  readonly vargottama?: readonly Graha[]; // D1/D9 findings counted once (decision-tables.md section 3)
}

export interface TimingWindow {
  readonly startUtc: IsoUtc;
  readonly endUtc: IsoUtc;
  readonly period: Period;
  readonly direction: 'supports' | 'afflicts' | 'mixed';
  readonly reason: readonly ('owns' | 'occupies')[];   // the lord owns or occupies the domain house
}

export interface DomainVerdict {
  readonly domain: Domain;
  readonly state: DomainState;
  readonly decisionRow: string;           // id of the decision-table row that fired, e.g. "MAR-03"
  readonly tableVersion: string;          // e.g. "marriage@0.1.0-draft"
  readonly families: readonly FamilyVerdict[];
  readonly timing: readonly TimingWindow[];
  readonly certainty: 'stable' | 'time-sensitive';
  readonly alternatives?: readonly { readonly when: string; readonly state: DomainState; readonly decisionRow: string }[]; // two-valued inputs
}

export interface Report {
  readonly domains: readonly DomainVerdict[];
  readonly popular: readonly RuleMatch[]; // "Popular tradition, not in classical texts"; never in decision tables
  readonly provenance: Provenance;
  readonly contentVersion: string;
}
