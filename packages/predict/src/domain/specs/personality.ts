import { PERSONALITY_TABLE } from '../../decision/tables/personality.js';
import type { DomainSpec } from '../spec.js';
import { vargottamaRef } from '../spec.js';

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
