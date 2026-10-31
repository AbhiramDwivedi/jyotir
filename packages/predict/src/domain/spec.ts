/**
 * Per-domain configuration: the houses, the karakas and how they combine, the counting order,
 * the frames, the table, the vargottama rules, the period lines and the report's data. A new
 * domain is a new DomainSpec file in domain/specs/, listed in domain/registry.ts (with its
 * rules, table and content); the evaluation and report code read only these fields.
 */
import type { Domain, Frame, Graha, HouseNumber, NonEmpty } from '@jyotir/engine';
import type { DecisionTable } from '../decision/types.js';
import type { VargottamaRuleRef } from '../frames/dedupe.js';
import { draftRef } from '../rules/common.js';
import type { PeriodLineSpec } from '../timing/period-lines.js';

/** BJ 1.14a: the D1 vargottama finding of one (domain, input) (decision-tables.md section 3.3). */
export const vargottamaRef = (ruleId: string): VargottamaRuleRef => ({
  ruleId,
  ruleVersion: 1,
  provenance: draftRef(ruleId, 'BJ', '1.14a'),
});

/**
 * How the karaka family judges several karakas: 'ladder', one section 2 precedence ladder over
 * all their matches (marriage, personality today); 'per-karaka', a verdict per karaka in each
 * frame, then the section 2.4 combination table (review-M6a D9: before frames merge).
 */
export type KarakaMode = 'ladder' | 'per-karaka';

/**
 * How a domain counts one graha's condition once across its inputs (decision-tables.md 2.2).
 *
 * - 'base-fact': no domain since spec v0.4.0-draft (marriage and personality used it until
 *   OQ-DT-20 closed). In each frame a karaka match sharing any base fact with a match of any
 *   lord input goes to the karaka input's `countedUnder`; nothing else moves.
 * - 'subject-kind': all seven domains. A match is identified by its subject (the first base
 *   fact; see `Rule.kind`) and its rule's `kind`. In each frame the inputs rank: lord of the
 *   primary house > lord of each further house (in `houses` order) > karaka > yoga > bhava of
 *   the primary house > bhava of each further house. A lower match goes to its input's
 *   `countedUnder`, naming the first higher match (in that order) with the same subject and
 *   kind, whatever either direction (OQ-DT-19). 'combination' matches neither move nor are
 *   moved; strength matches are outside the order. The vargottama match (section 2.3(b)) is
 *   then added once per graha, in the highest input where the graha has a role and a ref.
 */
export type CountingMode = 'base-fact' | 'subject-kind';

/** Report data of one domain: rule keys and summary parts the report treats specially. */
export interface DomainPresentation {
  /**
   * R1a S5: the lord's own placement in the house and the occupant line it repeats
   * (a lord in its own house is one placement): the occupant's line of the same graha goes.
   */
  readonly lordAsOccupant?: { readonly lord: string; readonly occupant: string };
  /** Rule key -> how a supporting finding names the planet's role in a bridging clause (S4). */
  readonly bridgeRoles: Readonly<Record<string, string>>;
  /**
   * R1a S3: the summary names the karakas one by one (K<Graha>), and together as K only when
   * all agree; otherwise the karaka input is one part.
   */
  readonly summaryByKaraka: boolean;
  /** S4: the Moon ruling its own sign: the Moon-frame lord lines repeat the Moon's condition. */
  readonly moonOwnSignNote: boolean;
}

export interface DomainSpec<S extends string = string> {
  readonly domain: Domain;
  /**
   * The domain's houses, counted in each frame, primary first (section 2.3): [7] for marriage,
   * [1] for personality, [2, 11] for wealth. A table input with no `house` reads the primary.
   */
  readonly houses: NonEmpty<HouseNumber>;
  readonly karakas: readonly Graha[];
  readonly karakaMode: KarakaMode;
  readonly counting: CountingMode;
  /** Frames evaluated for this domain (D7, D9, D10 among them when its table reads a varga). */
  readonly frames: readonly Frame[];
  readonly table: DecisionTable<S>;
  /**
   * Rules that emit the section 3.3 vargottama match, keyed by the table input symbol (a lord
   * input or the karaka input) whose graha they read, e.g. for wealth
   * `{ L2: vargottamaRef('wealth.bhavesh.2nd-lord-vargottama'),
   *    L11: vargottamaRef('wealth.bhavesh.11th-lord-vargottama'),
   *    K: vargottamaRef('wealth.karaka.vargottama') }`. An input with no ref gets no match.
   */
  readonly vargottama: Readonly<Record<string, VargottamaRuleRef>>;
  /** Section 10 period lines; absent when the domain has none. */
  readonly timing?: PeriodLineSpec;
  readonly report: DomainPresentation;
}
