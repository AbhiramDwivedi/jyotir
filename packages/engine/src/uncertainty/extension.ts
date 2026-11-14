/**
 * The extension point of computeFacts (facts.ts): a module adds discrete scan fields, says which
 * field crossings start a new segment of its value, and evaluates the value at a representative
 * instant of each segment. Panchang and Avakhada are built on it (facts-extensions.ts).
 */
import type { Swe } from '@jyotir/swe-wasm';
import type { BirthInput, Graha, Resolved, Result } from '../contracts.js';
import type { ChartFacts } from '../chart/facts.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import type { FactField, FieldContext } from './fields.js';

/** What an extension sees at the representative instant of one of its segments. */
export interface ExtensionInstant {
  readonly utcSec: number;
  readonly jdUt: number;
  readonly input: BirthInput;
  readonly resolved: Resolved;
  /** Chart facts at this instant (one segment each). */
  readonly chart: ChartFacts;
  readonly swe: Swe;
  readonly profile: ConventionProfile;
  /**
   * The segment piece this instant represents: its first instant and its last verified-old
   * instant (UTC s). Lets a value carry bounds over the piece, as DashaFacts.periods does.
   */
  readonly span?: { readonly from: number; readonly endSide: number };
  /** Sidereal longitude (deg) of a graha or the lagna at UTC seconds, from the scan's sampler. */
  readonly lonAt?: (point: Graha | 'Lagna', utcSec: number) => number;
}

export interface FactsExtension<V = unknown> {
  /** Key in CoreFacts.extensions, e.g. 'panchang'. */
  readonly id: string;
  /** Extra discrete fields to scan (ids should be prefixed with the extension id). */
  fields?(ctx: FieldContext): readonly FactField[];
  /** Field ids (core, e.g. 'Moon.nakshatra', or own) whose changes start a new segment. */
  dependsOn(fieldId: string): boolean;
  evaluate(at: ExtensionInstant): Result<V>;
  /** Discrete projection: adjacent segments with equal projections are merged. */
  discrete(v: V): string;
  /** Combines adjacent pieces with equal projections (e.g. widening bounds); default keeps one. */
  merge?(a: V, b: V): V;
}
