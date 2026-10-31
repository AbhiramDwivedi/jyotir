import { WEALTH_TABLE } from '../../decision/tables/wealth.js';
import { WEALTH_TIMING } from '../../timing/wealth.js';
import type { DomainSpec } from '../spec.js';
import { vargottamaRef } from '../spec.js';

/** decision-tables.md section 12: the 2nd (primary) and 11th houses, kāraka Jupiter. */
export const WEALTH: DomainSpec = {
  domain: 'wealth',
  houses: [2, 11],
  karakas: ['Jupiter'], // BPHS 32.34, 70.3a
  karakaMode: 'per-karaka',
  counting: 'subject-kind',
  frames: ['lagna', 'moon'],
  table: WEALTH_TABLE,
  // Section 2.3(b): a graha lording both houses and kāraka gets one vargottama match, in the
  // highest input where it has a role (L2, then L11, then K).
  vargottama: {
    L2: vargottamaRef('wealth.bhavesh.2nd-lord-vargottama'),
    L11: vargottamaRef('wealth.bhavesh.11th-lord-vargottama'),
    K: vargottamaRef('wealth.karaka.vargottama'),
  },
  timing: WEALTH_TIMING,
  report: {
    bridgeRoles: {
      'wealth.bhavesh.2nd-lord-own-or-exalted@1': 'lordown',
      'wealth.bhavesh.11th-lord-own-or-exalted@1': 'lordown',
      'wealth.bhavesh.2nd-lord-in-2nd-kendra-or-kona@1': 'lordkendra',
      'wealth.bhavesh.11th-lord-in-11th-kendra-or-trikona@1': 'lordkendra',
      'wealth.bhavesh.2nd-lord-in-11th@1': 'lordexchange',
      'wealth.bhavesh.11th-lord-in-2nd@1': 'lordexchange',
      'wealth.bhavesh.2nd-lord-with-benefic@1': 'lordstrong',
      'wealth.karaka.jupiter-dignified@1': 'karaka',
      'wealth.bhavesh.2nd-lord-vargottama@1': 'vargottama',
      'wealth.bhavesh.11th-lord-vargottama@1': 'vargottama',
      'wealth.karaka.vargottama@1': 'vargottama',
    },
    summaryByKaraka: false,
    moonOwnSignNote: false,
  },
};
