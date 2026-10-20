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
  NORTH_INDIAN_V1,
  type BirthInput,
  type FullFacts,
  type Result,
} from '@jyotir/engine';

export {
  computeFactsWith,
  matchFromFacts,
  NORTH_INDIAN_V1,
  ENGINE_VERSION,
  GRAHAS,
  SIGNS,
  SIGN_LORDS,
  NAKSHATRAS,
  TITHI_NAMES,
  YOGA_NAMES,
  formatOffset,
  parseOffset,
  lmtOffsetSec,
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
} from '@jyotir/engine';

/** What the web worker exposes: facts for one birth, computed with the north-indian@1 profile. */
export interface JyotishWorkerApi {
  facts(input: BirthInput): Promise<Result<FullFacts>>;
}

/** The ephemeris and tzdata loader computeFactsWith needs (types come through the engine). */
export type JyotishWorkerDeps = Pick<Parameters<typeof computeFactsWith>[1], 'swe' | 'loader'>;

/** Binds computeFactsWith to a loaded ephemeris and a tzdata loader (profile north-indian@1). */
export function createJyotishWorkerApi(deps: JyotishWorkerDeps): JyotishWorkerApi {
  return {
    facts: (input) =>
      computeFactsWith(input, { swe: deps.swe, loader: deps.loader, profile: NORTH_INDIAN_V1 }),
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
