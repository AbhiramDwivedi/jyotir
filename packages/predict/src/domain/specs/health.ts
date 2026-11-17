import { HEALTH_TABLE } from '../../decision/tables/health.js';
import { HEALTH_TIMING } from '../../timing/health.js';
import type { DomainSpec } from '../spec.js';
import { vargottamaRef } from '../spec.js';

export const HEALTH: DomainSpec = {
  domain: 'health',
  houses: [1], // BPHS 11.2; the 6th is read only inside the 17.13b-14a yoga, the 8th never
  karakas: ['Sun'], // BPHS 32.34, 70.1 (editorial, OQ-DT-15)
  karakaMode: 'per-karaka',
  frames: ['lagna', 'moon'],
  table: HEALTH_TABLE,
  // Section 13.2: L reuses personality's vargottama rule; K has none in the spec.
  vargottama: { L: vargottamaRef('health.bhavesh.vargottama') },
  timing: HEALTH_TIMING,
  report: {
    bridgeRoles: {
      'health.bhavesh.lord-own-or-exalted@1': 'lordown',
      'health.bhavesh.lord-in-kendra-or-trikona@1': 'lordkendra',
      'health.karaka.sun-dignified@1': 'karaka',
      'health.bhavesh.vargottama@1': 'vargottama',
      'health.yoga.benefics-in-kendra-trikona@1': 'yoga',
      'health.yoga.harsha@1': 'yoga',
    },
    summaryByKaraka: false,
    moonOwnSignNote: true,
    careNote: true,
  },
};
