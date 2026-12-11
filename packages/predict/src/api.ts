/**
 * The web app's facade over the engine (M4a1).
 *
 * dependency-cruiser lets packages/web import @jyotir/predict but never
 * @jyotir/engine or @jyotir/swe-wasm directly, so everything the UI needs from
 * the engine is re-exported here. Keep it thin: names and types only, plus
 * createJyotishWorkerApi, which binds the engine to the ephemeris and tzdata
 * loader the worker supplies (the worker is the composition root that loads
 * the swe-wasm artifact and fetches tzdata files).
 */
import {
  computeFactsWith,
  computeTransitsWith,
  NORTH_INDIAN_V1,
  withAyanamsa,
  type AyanamsaName,
  type BirthInput,
  type FullFacts,
  type Result,
  type TransitReport,
  type TransitWindow,
} from '@jyotir/engine';

export {
  computeFactsWith,
  matchFromFacts,
  NORTH_INDIAN_V1,
  AYANAMSAS,
  withAyanamsa,
  ENGINE_VERSION,
  GRAHAS,
  SIGNS,
  SIGN_LORDS,
  NAKSHATRAS,
  nakshatraLord,
  TITHI_NAMES,
  YOGA_NAMES,
  formatOffset,
  parseOffset,
  lmtOffsetSec,
  computeTransits,
  defaultTransitWindow,
  transitNatalFromFacts,
  TRANSIT_GRAHAS,
} from '@jyotir/engine';

export type {
  Avakhada,
  AvakhadaFacts,
  BirthInput,
  BirthPanchang,
  BirthPlace,
  BirthTime,
  BoundaryEvent,
  BoundaryKind,
  ConventionProfile,
  DashaFacts,
  Diagnostic,
  DiagnosticCode,
  DignityState,
  FullFacts,
  Graha,
  House,
  HouseNumber,
  IsoDate,
  IsoLocal,
  IsoUtc,
  LagnaFrame,
  LocalClock,
  Margin,
  Panchang,
  Period,
  PlanetFact,
  Resolved,
  Result,
  Segmented,
  SegmentPairResult,
  SignIndex,
  TimeAccuracy,
  TimeSegment,
  VargaChart,
  VargaId,
  CoreVargaId,
  SadeSatiPhase,
  SaturnMoonKind,
  SaturnMoonSegment,
  SaturnMoonSpan,
  SignIngress,
  SignSegment,
  Station,
  TransitGraha,
  TransitNatal,
  TransitReport,
  TransitWindow,
} from '@jyotir/engine';

// ---- M5 (strength): Shadbala and Ashtakavarga, carried on FullFacts.strength when the time is known.
export { REQUIRED_RUPAS, SEVEN_GRAHAS } from '@jyotir/engine';
export type {
  Ashtakavarga,
  AshtakavargaContributor,
  KalaBala,
  PlanetShadbala,
  Shadbala,
  SignPoints,
  SthanaBala,
  StrengthFacts,
  StrengthGraha,
} from '@jyotir/engine';

// ---- BPHS group A (docs/handoff/bphs-a.md): FullFacts.bphs. Shodashavarga, Vimshopaka,
// chara karakas and aprakasha always; bhava bala, avasthas, special lagnas and Gulika, and
// Ashtakavarga shodhana (FullFacts.bphs.birth) only when the time is known.
export { EXTRA_VARGAS, SHODASHAVARGA, VIMSHOPAKA_SCHEMES } from '@jyotir/engine';
export type {
  AprakashaGrahas,
  Argala,
  ArudhaPadas,
  AshtakavargaApplications,
  AshtakavargaShodhanaValue,
  BhavaBala,
  BhavaStrength,
  BirthBphsValue,
  BirthPeriod,
  BphsFacts,
  CharaKaraka,
  CharaKarakas,
  ExtraVargaId,
  GrahaAvastha,
  GulikaMandi,
  IshtaKashta,
  JaiminiValue,
  KarakaRole,
  ShodashaVargaId,
  ShodashavargaValue,
  ShodhyaPinda,
  SpecialLagnas,
  Vimshopaka,
  VimshopakaGrade,
  VimshopakaScheme,
} from '@jyotir/engine';

// ---- BPHS group B (docs/handoff/bphs-b.md): FullFacts.bphs.ashtottari and .yogini always;
// the Jaimini rashi dashas .chara and .narayana only when the time is known.
export type {
  AshtottariValue,
  OtherDashaSystem,
  OtherDashaValue,
  OtherDashas,
  OtherPeriod,
  RashiDashaValue,
} from '@jyotir/engine';

/** Choices a caller may make instead of the profile's defaults (Lahiri, mean node). */
export interface FactsOptions {
  readonly node?: 'mean' | 'true';
  readonly ayanamsa?: AyanamsaName;
}
export type { AyanamsaName };

/** What the web worker exposes: facts for one birth, computed with the north-indian@1 profile. */
export interface JyotishWorkerApi {
  /** opts picks the true node or another ayanamsa; left out, the profile defaults hold. */
  facts(input: BirthInput, opts?: FactsOptions): Promise<Result<FullFacts>>;
  /**
   * Transits for a chart whose facts came from facts(input): sign segments, ingresses, stations,
   * Sade Sati and the dhaiyas. The window defaults to 1 January of the asOf year through
   * 31 December of the following year, in the chart's time zone. The node and ayanamsa follow
   * the facts' provenance.
   */
  transits(
    input: BirthInput,
    facts: FullFacts,
    window?: TransitWindow,
  ): Promise<Result<TransitReport>>;
}

/** The ephemeris and tzdata loader computeFactsWith needs (types come through the engine). */
export type JyotishWorkerDeps = Pick<Parameters<typeof computeFactsWith>[1], 'swe' | 'loader'>;

/** Binds computeFactsWith to a loaded ephemeris and a tzdata loader (profile north-indian@1). */
export function createJyotishWorkerApi(deps: JyotishWorkerDeps): JyotishWorkerApi {
  return {
    facts: (input, opts = {}) =>
      computeFactsWith(input, {
        swe: deps.swe,
        loader: deps.loader,
        profile:
          opts.ayanamsa === undefined
            ? NORTH_INDIAN_V1
            : withAyanamsa(NORTH_INDIAN_V1, opts.ayanamsa),
        ...(opts.node === undefined ? {} : { node: opts.node }),
      }),
    transits: (input, facts, window) =>
      computeTransitsWith(
        input,
        facts,
        {
          swe: deps.swe,
          loader: deps.loader,
          profile: withAyanamsa(NORTH_INDIAN_V1, facts.provenance.ayanamsa),
        },
        window === undefined ? {} : { window },
      ),
  };
}

/** Report glossary (content/<locale>/glossary.json): AssembledReport.glossary lists the ids its text uses. */
export { glossary } from './report/content.js';
export type { GlossaryEntry } from './report/content.js';

// ---- M4a2 (compatibility page): mangal dosha and match result types for the web app.
export {
  mangalDosha,
  mangalMatch,
  BPHS_80_47,
  BPHS_80_48_49,
  CLASSICAL_MANGAL_HOUSES,
  POPULAR_LABEL,
  DOSHA_RULES,
} from '@jyotir/engine';
export type {
  AshtakootaResult,
  KootaResult,
  KootaException,
  UnevaluatedException,
  MangalDosha,
  MangalInput,
  MangalMatch,
  Aspect,
} from '@jyotir/engine';

// ---- M4b (readings): the assembled report, its glossary and the provenance records behind it.
// buildReport runs in the worker only (the composition root); the page receives the result.
export { buildReport } from './report/build.js';
export { familyLineOrder, isLowerLine } from './report/order.js';
export type {
  AssembledReport,
  DomainReport,
  FamilyReport,
  FindingLine,
  FindingRole,
  ImpactLine,
  PlacementGroup,
  PlacementReading,
  PlacementsReport,
  PopularBlock,
  ReportOptions,
  TimingLine,
  TimingReport,
  WhenLine,
} from './report/build.js';
export type { ContentLocale, TermUse, Text } from './report/content.js';
export type { DescriptiveModule, DescriptiveSource, DescriptiveText } from './descriptive/index.js';
export type { TimingReading } from './timing/period-lines.js';
export type { PopularMangal } from './popular/mangal.js';
export type { PravasaPopularBlock, PravasaReport, PravasaWhenLine } from './report/pravasa.js';
export type { DomainState, FamilyState, ReviewStatus, RuleMatch } from '@jyotir/engine';

/** One located verse of a provenance record (packages/predict/provenance/<rule>@<v>.json). */
export interface ProvenanceSource {
  readonly text: string;
  readonly locator: {
    readonly scheme: string;
    readonly chapter: number | string;
    readonly verse: string;
  };
  readonly verseSa: string;
  /** A faithful translation of only the clause the rule uses (the full one stays in the record). */
  readonly translationShownEn: string;
  /** True when the verse says more than the shown clause: show PROVENANCE_OMITTED_EN after it. */
  readonly omitted?: true;
}

/**
 * The reader-facing part of a provenance record: the Why? panel's data. It is generated
 * (scripts/provenance/gen-provenance.mjs) into provenance-reader/, so the full translations,
 * the developers' interpretation and the uncertain-reading notes never reach the web bundle.
 */
export interface ProvenanceRecord {
  readonly rule: string;
  readonly sources: readonly ProvenanceSource[];
  /** The reader's note on any editorial choice or uncertain reading, in plain English. */
  readonly noteEn: string;
  readonly popularTradition?: boolean;
  readonly review: { readonly status: string };
}

/** Said after a shown translation whose verse has other clauses (ProvenanceSource.omitted). */
export const PROVENANCE_OMITTED_EN = '(The rest of the verse is not used here.)';

const RULE_KEY = /^[a-z0-9-]+(\.[a-z0-9-]+)+@\d+$/;

/**
 * The provenance record of one rule ("marriage.bhava.malefic-in-7th@1"), loaded on demand: a
 * bundler splits each record into its own chunk, so a page ships only the records it opens.
 * Undefined for an unknown key.
 */
export async function loadProvenance(ruleKey: string): Promise<ProvenanceRecord | undefined> {
  if (!RULE_KEY.test(ruleKey)) return undefined;
  try {
    const mod = (await import(`../provenance-reader/${ruleKey}.json`)) as {
      default: ProvenanceRecord;
    };
    return mod.default;
  } catch {
    return undefined;
  }
}

type GlossaryRecord = import('./report/content.js').GlossaryEntry;

/** The whole glossary of a locale, loaded on demand (its own chunk). */
export async function loadGlossary(
  locale: import('./report/content.js').ContentLocale = 'en',
): Promise<readonly GlossaryRecord[]> {
  const mod = (await import(`../content/${locale}/glossary.json`)) as {
    default: { entries: readonly (Omit<GlossaryRecord, 'status'> & { status: string })[] };
  };
  return mod.default.entries.map((e) => ({
    ...e,
    status: e.status === 'reviewed' || e.status === 'verse-checked' ? e.status : 'draft',
  }));
}

// ---- M6c (yogas): the classical yogas present in a chart, for "Yogas in your chart".
// yogaReport(facts) takes the FullFacts from facts(input); detectYogas works on one segment.
export { yogaReport, detectYogas, YOGA_DEFINITIONS, yogaDefinition } from './yogas/index.js';
export type {
  YogaCheck,
  YogaCheckStatus,
  YogaDefinition,
  YogaFinding,
  YogaFrame,
  YogaGroup,
  YogaId,
  YogaLordship,
  YogaReport,
  YogaSource,
  YogaTradition,
} from './yogas/index.js';

// ---- Reasoning trace: the evidence behind each reading as data (rules fired, overrides,
// decision-table rows, period reasons, chart sensitivity), for the MCP server and prose layers.
export {
  TRACE_SCHEMA,
  chartTrace,
  domainTrace,
  overviewTrace,
  mangalTrace,
  yogasTrace,
  TRACE_DOMAINS,
  FRAGILE_MINUTES,
} from './trace/index.js';
export type {
  BirthWarning,
  ChartTrace,
  DomainTrace,
  FamilyTrace,
  FindingTrace,
  GrahaAmbiguity,
  GrahaTrace,
  LagnaAmbiguity,
  MangalTrace,
  OverviewDomainTrace,
  PeriodTrace,
  Sensitivity,
  TraceDetail,
  TraceRole,
  WindowChange,
  YogasTrace,
  YogaTrace,
} from './trace/index.js';
