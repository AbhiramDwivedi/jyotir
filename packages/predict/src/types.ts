/**
 * Predict-side types. The match, verdict and report shapes still live in
 * @jyotir/engine contracts.ts (spec v1.1.0-draft) and are re-exported here;
 * they move into this package once the engine's parallel work has landed
 * (see docs/handoff/M3a.md). The Rule interface and FactsView are new here.
 */
import type {
  Aspect,
  DignityState,
  Domain,
  FamilyId,
  Frame,
  Graha,
  HouseNumber,
  NonEmpty,
  Paksha,
  PlanetShadbala,
  Precedence,
  ProvenanceRef,
  RuleMatch,
  SignIndex,
} from '@jyotir/engine';
import type { Nature, NatureScheme } from './facts/nature.js';
import type { FunctionalNatureEntry } from './functional-nature/types.js';

export type { Nature, NatureScheme } from './facts/nature.js';

export type {
  BaseFact,
  Diagnostic,
  Domain,
  DomainState,
  DomainVerdict,
  FactRef,
  FamilyId,
  FamilyState,
  FamilyVerdict,
  Frame,
  Precedence,
  ProvenanceRef,
  Report,
  ReviewStatus,
  RuleMatch,
  TimingWindow,
  UnevaluatedRule,
} from '@jyotir/engine';

/** Rungs of the within-family ladder, highest first (decision-tables.md section 2 step 3). */
export const RUNGS = [
  'exception',
  'dignity',
  'placement',
  'aspect',
] as const satisfies readonly Precedence[];

/** 0 = highest rung. */
export const rungRank = (p: Precedence): number => RUNGS.indexOf(p);

/** One graha's lagna-independent condition in D1, as rules may read it. */
export interface PlanetView {
  readonly graha: Graha;
  readonly sign: SignIndex;
  readonly degInSign: number;
  readonly dignity: DignityState;
  readonly combust: boolean;
  readonly retro: boolean;
}

/**
 * The narrow, read-only view of Facts that rules may read, for ONE time
 * segment (segmentation is handled by the domain evaluator, so rules never see
 * Segmented values). Anything a rule needs and cannot get here is a missing
 * dependency to be added deliberately. `undefined` means the fact is absent
 * (time unknown, or the varga was not computed).
 */
export interface FactsView {
  readonly timeKnown: boolean;
  lagnaSign(): SignIndex | undefined;
  planet(g: Graha): PlanetView;
  vargaSign(varga: 'D7' | 'D9' | 'D10', g: Graha): SignIndex | undefined;
  vargaLagnaSign(varga: 'D7' | 'D9' | 'D10'): SignIndex | undefined;
  /** Grahas whose D9 sign equals their D1 sign. */
  vargottama(): readonly Graha[];
  aspects(): readonly Aspect[];
  conjunctions(): readonly (readonly Graha[])[];
  paksha(): Paksha;
  /** The sign houses are counted from in a frame: lagna, Moon sign, D7/D9/D10 lagna. */
  anchorSign(frame: Frame): SignIndex | undefined;
  houseSign(frame: Frame, house: HouseNumber): SignIndex | undefined;
  houseLord(frame: Frame, house: HouseNumber): Graha | undefined;
  /** Whole-sign house of a graha in a frame (D7/D9/D10 frames use the graha's varga sign). */
  houseOf(frame: Frame, g: Graha): HouseNumber | undefined;
  occupants(frame: Frame, house: HouseNumber): readonly Graha[] | undefined;

  // --- Helpers added for the M3b rules (docs/handoff/M3b.md section 2) ---

  /** A graha's sign in a frame: D1 for lagna/moon, the varga sign for D7/D9/D10. */
  signIn(frame: Frame, g: Graha): SignIndex | undefined;
  /**
   * Dignity in a frame: the D1 dignity (Facts) for lagna/moon, the sign-level
   * dignity of the varga sign for D7/D9/D10 (facts/dignity.ts, engine tables).
   */
  dignityIn(frame: Frame, g: Graha): DignityState | undefined;
  /** Grahas casting graha drishti (D1, BPHS 26) on a sign. */
  aspectorsOfSign(sign: SignIndex): readonly Graha[];
  /** Grahas casting graha drishti (D1) on a graha. */
  aspectorsOfGraha(g: Graha): readonly Graha[];
  /** Other grahas in the same D1 sign. */
  conjunctWith(g: Graha): readonly Graha[];
  /** BPHS 3.11 (default) or BJ 2.5b natural nature, incl. the waning Moon and Mercury's company. */
  nature(g: Graha, scheme?: NatureScheme): Nature | undefined;
  /** krishna paksha: the waning Moon of BPHS 3.11 / BJ 2.5b (profile north-indian@1). */
  moonWaning(): boolean;
  /** Functional nature of a graha for this lagna (BPHS 34); undefined when the time is unknown. */
  functionalNature(g: Graha): FunctionalNatureEntry | undefined;
  /**
   * Shadbala of a graha (M5, ADR 0013); undefined for the nodes, when the birth time is unknown,
   * or when the facts carry no strength.
   */
  shadbala(g: Graha): PlanetShadbala | undefined;
}

/** A rule could not be evaluated because a fact it needs is absent (decision-tables.md section 2 step 1). */
export interface Insufficient {
  readonly kind: 'insufficient';
  readonly missing: NonEmpty<string>;
  readonly code: 'FACT_NOT_COMPUTED' | 'TIME_UNKNOWN';
}

export const insufficient = (
  code: Insufficient['code'],
  missing: NonEmpty<string>,
): Insufficient => ({ kind: 'insufficient', code, missing });

export const isInsufficient = (x: readonly RuleMatch[] | Insufficient): x is Insufficient =>
  !Array.isArray(x);

/**
 * Section 2.2 item 1: the five kinds of finding. A 'combination' (a yoga reading several
 * grahas together) is never moved by the counting rule and never moves anything.
 */
export type RuleKind = 'dignity' | 'combustion' | 'placement' | 'association' | 'combination';
export const RULE_KINDS: readonly RuleKind[] = [
  'dignity',
  'combustion',
  'placement',
  'association',
  'combination',
];

interface RuleBase {
  /** `<domain>.<family>.<slug>`, without the version. */
  readonly id: string;
  readonly version: number;
  readonly domain: Domain;
  readonly family: FamilyId;
  /**
   * A bhava or bhavesh rule of a domain with several houses (decision-tables.md section 2.3):
   * the house whose input the rule feeds. Absent: the domain's primary house.
   */
  readonly house?: HouseNumber;
  /**
   * A karaka rule of a 'per-karaka' domain (section 2.4): the karaka whose slot the rule feeds.
   * Absent: the karaka named in each match's base facts (and every karaka when unevaluated).
   */
  readonly karaka?: Graha;
  readonly frames: NonEmpty<Frame>;
  /**
   * What kind of finding the rule makes (decision-tables.md section 2.2 item 1). With the
   * subject, the graha the finding is about, it is the finding's identity in the 'subject-kind'
   * counting mode. Subject convention: for every rule except a 'combination', the FIRST base
   * fact of each match is its subject (the lord for a bhavesh rule, the karaka for a karaka
   * dignity or combustion rule, the occupant or aspecting graha for a placement or association
   * read from a house). A catalogue test enforces this for subject-kind domains.
   */
  readonly kind: RuleKind;
  readonly direction: 'supports' | 'afflicts' | 'modifies';
  /** Static pointer to the rule's provenance record (`packages/predict/provenance/<id>@<version>.json`). */
  readonly provenanceRef: ProvenanceRef;
  /** Pure. Returns [] when the rule does not fire, Insufficient when it cannot tell. */
  evaluate(facts: FactsView, frame: Frame): readonly RuleMatch[] | Insufficient;
}

/**
 * A prediction rule. The precedence rung is declared statically so an
 * unevaluated rule still knows the rung it would have matched on. Exception
 * rules name the rule key (`<id>@<version>`) they cancel or modify.
 */
export type Rule = RuleBase &
  (
    | { readonly precedence: 'exception'; readonly exceptionOf: string }
    | { readonly precedence: Exclude<Precedence, 'exception'>; readonly exceptionOf?: never }
  );

/** `<id>@<version>`: the key used by provenance records and by `exceptionOf`. */
export const ruleKey = (r: { readonly ruleId: string; readonly ruleVersion: number }): string =>
  `${r.ruleId}@${String(r.ruleVersion)}`;
