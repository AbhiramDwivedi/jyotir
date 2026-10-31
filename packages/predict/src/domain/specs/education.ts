import { EDUCATION_TABLE } from '../../decision/tables/education.js';
import { EDUCATION_TIMING } from '../../timing/education.js';
import type { DomainSpec } from '../spec.js';
import { vargottamaRef } from '../spec.js';

export const EDUCATION: DomainSpec = {
  domain: 'education',
  // Section 15: the 5th leads (BPHS 11.6); the 4th is a supports-only second house (section 2.3).
  houses: [5, 4],
  karakas: ['Jupiter', 'Mercury'], // BPHS 3.13, 3.27; PD 15.15
  // Section 2.4: each kāraka is judged on its own, then the verdicts combine.
  karakaMode: 'per-karaka',
  counting: 'subject-kind',
  frames: ['lagna', 'moon'],
  table: EDUCATION_TABLE,
  vargottama: {
    L5: vargottamaRef('education.bhavesh.5th-lord-vargottama'),
    L4: vargottamaRef('education.bhavesh.4th-lord-vargottama'),
    K: vargottamaRef('education.karaka.vargottama'),
  },
  timing: EDUCATION_TIMING,
  report: {
    bridgeRoles: {
      'education.bhavesh.5th-lord-own-or-exalted@1': 'lordown',
      'education.karaka.dignified@1': 'karaka',
      'education.karaka.with-benefic@1': 'karakastrong',
      'education.bhavesh.5th-lord-vargottama@1': 'vargottama',
      'education.bhavesh.4th-lord-vargottama@1': 'vargottama',
      'education.karaka.vargottama@1': 'vargottama',
    },
    summaryByKaraka: true,
    moonOwnSignNote: false,
  },
};
