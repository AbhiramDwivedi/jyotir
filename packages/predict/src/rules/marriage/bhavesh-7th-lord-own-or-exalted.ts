/**
 * marriage.bhavesh.7th-lord-own-or-exalted@1 (BPHS 18.1). The one example rule
 * of M3a, proving the plumbing end to end; record:
 * packages/predict/provenance/marriage.bhavesh.7th-lord-own-or-exalted@1.json.
 */
import type { DignityState } from '@jyotir/engine';
import type { Rule } from '../../types.js';
import { insufficient } from '../../types.js';
import { matchOf } from '../match.js';

/** Moolatrikona counts as own sign (the record's interpretation). */
const FIRES: ReadonlySet<DignityState> = new Set(['own', 'moolatrikona', 'exalted']);

export const SEVENTH_LORD_OWN_OR_EXALTED: Rule = {
  id: 'marriage.bhavesh.7th-lord-own-or-exalted',
  version: 1,
  domain: 'marriage',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: {
    ruleId: 'marriage.bhavesh.7th-lord-own-or-exalted',
    ruleVersion: 1,
    locator: 'BPHS 18.1 (etext:sanskrit/raw_etexts@1ee0342b)',
    reviewStatus: 'draft',
  },
  evaluate: (facts, frame) => {
    const lord = facts.houseLord(frame, 7);
    if (lord === undefined)
      return insufficient('TIME_UNKNOWN', [frame === 'lagna' ? 'lagnaFrame' : `frame.${frame}`]);
    const { dignity } = facts.planet(lord);
    if (!FIRES.has(dignity)) return [];
    return [
      matchOf(
        SEVENTH_LORD_OWN_OR_EXALTED,
        frame,
        [
          { path: `frames.${frame}.houses.7.lord`, value: lord },
          { path: `planets.${lord}.dignity`, value: dignity },
        ],
        [{ graha: lord, varga: 'D1' }],
      ),
    ];
  },
};
