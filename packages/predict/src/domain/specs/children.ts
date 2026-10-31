import { CHILDREN_TABLE } from '../../decision/tables/children.js';
import { CHILDREN_TIMING } from '../../timing/children.js';
import type { DomainSpec } from '../spec.js';

/**
 * Children (decision-tables.md section 14): the 5th house, Jupiter the only kāraka (BPHS 32.23,
 * 32.34), the D7 as the varga input N (7.2, 6.10). The spec names no vargottama rule for children
 * (section 2.3(b) lists ids for wealth and education only), so none is registered.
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
  vargottama: {},
  timing: CHILDREN_TIMING,
  report: {
    bridgeRoles: {
      'children.bhavesh.5th-lord-own-or-exalted@1': 'lordown',
      'children.bhavesh.5th-lord-in-5th-kendra-or-trikona@1': 'lordplaced',
      'children.karaka.jupiter-dignified@1': 'karaka',
    },
    summaryByKaraka: false,
    moonOwnSignNote: false,
  },
};
