/** Per-domain configuration: the house, the karakas, the frames and the table. */
import type { Domain, Frame, Graha, HouseNumber } from '@jyotir/engine';
import type { DecisionTable } from '../decision/types.js';
import { MARRIAGE_TABLE } from '../decision/tables/marriage.js';
import { PERSONALITY_TABLE } from '../decision/tables/personality.js';
import type { VargottamaRuleRef } from '../frames/dedupe.js';
import { draftRef } from '../rules/common.js';
import type { FamilyId } from '../types.js';

/** BJ 1.14a: the D1 vargottama finding of one (domain, family) (decision-tables.md section 3.3). */
const vargottamaRef = (ruleId: string): VargottamaRuleRef => ({
  ruleId,
  ruleVersion: 1,
  provenance: draftRef(ruleId, 'BJ', '1.14a'),
});

export interface DomainSpec<S extends string = string> {
  readonly domain: Domain;
  /** The domain house, counted in each frame (7 for marriage, 1 for personality). */
  readonly house: HouseNumber;
  readonly karakas: readonly Graha[];
  /** Frames evaluated for this domain. */
  readonly frames: readonly Frame[];
  readonly table: DecisionTable<S>;
  /** Rules that emit the section 3.3 vargottama match; content (M3b) supplies them. */
  readonly vargottama: Readonly<Partial<Record<FamilyId, VargottamaRuleRef>>>;
}

export const MARRIAGE: DomainSpec = {
  domain: 'marriage',
  house: 7,
  karakas: ['Venus'], // BPHS 32.34; for a female native see OQ-DT-3
  frames: ['lagna', 'moon', 'D9'],
  table: MARRIAGE_TABLE,
  vargottama: {
    bhavesh: vargottamaRef('marriage.bhavesh.vargottama'),
    karaka: vargottamaRef('marriage.karaka.vargottama'),
  },
};

export const PERSONALITY: DomainSpec = {
  domain: 'personality',
  house: 1,
  karakas: ['Sun', 'Moon'], // BPHS 32.34 (Sun), BJ 2.1 (Moon, the mind)
  frames: ['lagna', 'moon'],
  table: PERSONALITY_TABLE,
  vargottama: {
    bhavesh: vargottamaRef('personality.bhavesh.vargottama'),
    karaka: vargottamaRef('personality.karaka.vargottama'),
  },
};
