import { CHILDREN_TABLE } from '../../decision/tables/children.js';
import { CHILDREN_TIMING } from '../../timing/children.js';
import type { DomainSpec } from '../spec.js';
import { vargottamaRef } from '../spec.js';

/**
 * Children (decision-tables.md section 14): the 5th house, Jupiter the only kāraka (BPHS 32.23,
 * 32.34), the D7 as the varga input N (7.2, 6.10). Vargottama per section 3.3 item 2 for L and K,
 * as career (BJ 1.14a).
 */
export const CHILDREN: DomainSpec = {
  domain: 'children',
  houses: [5],
  karakas: ['Jupiter'],
  // Section 2.4 (owner O14): every domain; with one kāraka it is the one-slot case.
  karakaMode: 'per-karaka',
  counting: 'subject-kind',
  frames: ['lagna', 'moon', 'D7'],
  table: CHILDREN_TABLE,
  vargottama: {
    L: vargottamaRef('children.bhavesh.vargottama'),
    K: vargottamaRef('children.karaka.vargottama'),
  },
  timing: CHILDREN_TIMING,
  report: {
    bridgeRoles: {
      'children.bhavesh.5th-lord-own-or-exalted@1': 'lordown',
      'children.bhavesh.5th-lord-in-5th-kendra-or-trikona@1': 'lordplaced',
      'children.karaka.jupiter-dignified@1': 'karaka',
      'children.bhavesh.vargottama@1': 'vargottama',
      'children.karaka.vargottama@1': 'vargottama',
    },
    summaryByKaraka: false,
    moonOwnSignNote: false,
  },
};
