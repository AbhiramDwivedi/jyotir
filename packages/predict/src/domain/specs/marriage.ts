import { MARRIAGE_TABLE } from '../../decision/tables/marriage.js';
import { MARRIAGE_TIMING } from '../../timing/marriage.js';
import type { DomainSpec } from '../spec.js';
import { vargottamaRef } from '../spec.js';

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
