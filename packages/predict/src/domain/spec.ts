/**
 * Per-domain configuration: the houses, the karakas and how they combine, the counting order,
 * the frames, the table, the vargottama rules, the period lines and the report's data. A new
 * domain is a new DomainSpec in domain/registry.ts (with its rules, table and content); the
 * evaluation and report code read only these fields.
 */
import type { Domain, FamilyId, Frame, Graha, HouseNumber, NonEmpty } from '@jyotir/engine';
import type { DecisionTable } from '../decision/types.js';
import { MARRIAGE_TABLE } from '../decision/tables/marriage.js';
import { PERSONALITY_TABLE } from '../decision/tables/personality.js';
import type { VargottamaRuleRef } from '../frames/dedupe.js';
import { draftRef } from '../rules/common.js';
import { MARRIAGE_TIMING } from '../timing/marriage.js';
import type { PeriodLineSpec } from '../timing/period-lines.js';

/** BJ 1.14a: the D1 vargottama finding of one (domain, input) (decision-tables.md section 3.3). */
const vargottamaRef = (ruleId: string): VargottamaRuleRef => ({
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
 * The counting order (review-M6a D1): a graha's condition counts once per domain, in the
 * highest input by this order; a match in a lower input whose base facts overlap a match of a
 * higher input in the same frame goes to `countedUnder`, and one overlapping nothing stays.
 * `bhavesh` stands for every lord input, the primary house's first (section 2.3(a)). Families
 * not listed are never moved. The full order is DEFAULT_COUNTING; marriage and personality list
 * only bhavesh > karaka (section 2.2), which is their behaviour.
 */
export type CountingOrder = readonly Extract<FamilyId, 'bhavesh' | 'karaka' | 'yoga' | 'bhava'>[];
export const DEFAULT_COUNTING: CountingOrder = ['bhavesh', 'karaka', 'yoga', 'bhava'];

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
  readonly counting: CountingOrder;
  /** Frames evaluated for this domain (D7, D9, D10 among them when its table reads a varga). */
  readonly frames: readonly Frame[];
  readonly table: DecisionTable<S>;
  /**
   * Rules that emit the section 3.3 vargottama match, keyed by the table input (a lord input
   * or the karaka input) whose graha they read; content (M3b) supplies them.
   */
  readonly vargottama: Readonly<Record<string, VargottamaRuleRef>>;
  /** Section 10 period lines; absent when the domain has none. */
  readonly timing?: PeriodLineSpec;
  readonly report: DomainPresentation;
}

export const MARRIAGE: DomainSpec = {
  domain: 'marriage',
  houses: [7],
  karakas: ['Venus'], // BPHS 32.34; for a female native see OQ-DT-3
  karakaMode: 'ladder',
  counting: ['bhavesh', 'karaka'],
  frames: ['lagna', 'moon', 'D9'],
  table: MARRIAGE_TABLE,
  vargottama: {
    L: vargottamaRef('marriage.bhavesh.vargottama'),
    K: vargottamaRef('marriage.karaka.vargottama'),
  },
  timing: MARRIAGE_TIMING,
  report: {
    lordAsOccupant: {
      lord: 'marriage.bhava.lord-in-or-aspecting-7th@1',
      occupant: 'marriage.bhava.benefic-in-7th@1',
    },
    bridgeRoles: {
      'marriage.bhavesh.7th-lord-own-or-exalted@1': 'lordown',
      'marriage.bhavesh.d9-7th-lord-own-or-exalted@1': 'lordown',
      'marriage.bhava.lord-in-or-aspecting-7th@1': 'lordin7',
      'marriage.bhavesh.7th-lord-with-benefic@1': 'lordstrong',
      'marriage.karaka.venus-dignified@1': 'karaka',
      'marriage.bhavesh.vargottama@1': 'vargottama',
      'marriage.karaka.vargottama@1': 'vargottama',
    },
    summaryByKaraka: false,
    moonOwnSignNote: false,
  },
};

export const PERSONALITY: DomainSpec = {
  domain: 'personality',
  houses: [1],
  karakas: ['Sun', 'Moon'], // BPHS 32.34 (Sun), BJ 2.1 (Moon, the mind)
  // Section 7.2: one ladder over the Sun and the Moon until review-M6a O14 lands.
  karakaMode: 'ladder',
  counting: ['bhavesh', 'karaka'],
  frames: ['lagna', 'moon'],
  table: PERSONALITY_TABLE,
  vargottama: {
    L: vargottamaRef('personality.bhavesh.vargottama'),
    K: vargottamaRef('personality.karaka.vargottama'),
  },
  report: {
    bridgeRoles: {
      'personality.bhavesh.lord-own-or-exalted@1': 'lordown',
      'personality.bhavesh.lord-in-kendra-or-trikona@1': 'lordkendra',
      'personality.karaka.sun-or-moon-dignified@1': 'karaka',
      'personality.bhavesh.vargottama@1': 'vargottama',
      'personality.karaka.vargottama@1': 'vargottama',
      'personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1': 'yoga',
    },
    summaryByKaraka: true,
    moonOwnSignNote: true,
  },
};
