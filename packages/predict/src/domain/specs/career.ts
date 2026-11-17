import { CAREER_TABLE } from '../../decision/tables/career.js';
import { CAREER_TIMING } from '../../timing/career.js';
import type { DomainSpec } from '../spec.js';
import { vargottamaRef } from '../spec.js';

export const CAREER: DomainSpec = {
  domain: 'career',
  houses: [10],
  // PD 15.17 (jīva-bhānu-jña-mandāḥ); BPHS 32.34 and 70.2b agree on Mercury.
  karakas: ['Sun', 'Mercury', 'Jupiter', 'Saturn'],
  // Section 2.4: each kāraka is judged on its own, then the slots combine.
  karakaMode: 'per-karaka',
  frames: ['lagna', 'moon', 'D10'],
  table: CAREER_TABLE,
  vargottama: {
    L: vargottamaRef('career.bhavesh.vargottama'),
    K: vargottamaRef('career.karaka.vargottama'),
  },
  timing: CAREER_TIMING,
  report: {
    bridgeRoles: {
      'career.bhavesh.10th-lord-own-or-exalted@1': 'lordown',
      'career.bhavesh.10th-lord-in-good-house@1': 'lordgood',
      'career.bhavesh.10th-lord-with-benefic@1': 'lordstrong',
      'career.karaka.dignified@1': 'karaka',
      'career.karaka.with-benefic@1': 'karakastrong',
      'career.bhavesh.vargottama@1': 'vargottama',
      'career.karaka.vargottama@1': 'vargottama',
      'career.yoga.10th-and-lagna-lords-exchange@1': 'yoga',
      'career.yoga.10th-lord-with-lagna-lord-in-lagna@1': 'yoga',
      'career.yoga.raja-yoga-strong@1': 'yoga',
      'career.yoga.yogakaraka-strong@1': 'yoga',
      'career.yoga.adhi@1': 'yoga',
      'career.yoga.raja-lords-watching-lagna@1': 'yoga',
      'career.yoga.raja-lords-meeting@1': 'yoga',
      'career.yoga.raja-sambandha@1': 'yoga',
      'career.yoga.raja-exalted-and-benefics@1': 'yoga',
      'career.yoga.neecha-bhanga-raja@1': 'yoga',
    },
    summaryByKaraka: true,
    moonOwnSignNote: true,
  },
};
