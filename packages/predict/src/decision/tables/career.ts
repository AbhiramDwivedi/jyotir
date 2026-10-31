/** DRAFT table career@0.1.0-draft, transcribed from decision-tables.md section 11.3. Not reviewed. */
import type { DecisionTable } from '../types.js';
import { allIn, and, anyIn, isIn, lagnaUnavailable, noneIn, otherwise } from '../types.js';

export type CareerInput = 'B' | 'L' | 'Y' | 'K' | 'N';
/** G, the house-side inputs. */
const G = ['B', 'L', 'Y'] as const;
const HOUSE_SIDE_BY = ['B', 'Y'] as const;
const NO_K = ['B', 'L', 'Y', 'N'] as const;
const ALL = ['B', 'L', 'Y', 'K', 'N'] as const;

export const CAREER_TABLE: DecisionTable<CareerInput> = {
  domain: 'career',
  version: 'career@0.1.0-draft',
  inputs: {
    // BPHS 11.14 gives benefics on the house; malefics count only inside 21.18's combination (Y). D6.
    B: {
      kind: 'd1',
      family: 'bhava',
      directions: 'supports-only',
      meaning: 'D1(bhava) for the 10th: benefics in or aspecting it',
    },
    L: { kind: 'd1', family: 'bhavesh', meaning: 'D1(bhavesh) for the 10th lord' },
    Y: { kind: 'd1', family: 'yoga', meaning: 'D1(yoga): 21.18, 48.17b-18a, 21.15' },
    K: {
      kind: 'd1',
      family: 'karaka',
      meaning: 'D1(karaka): the Sun, Mercury, Jupiter and Saturn, combined by section 2.4',
    },
    N: {
      kind: 'varga',
      varga: 'D10',
      families: ['bhava', 'bhavesh', 'karaka'],
      meaning: 'D10 combined verdict: the 10th of D10, its lord, each kāraka in D10',
    },
  },
  rows: [
    {
      id: 'CAR-00',
      when: lagnaUnavailable,
      state: 'insufficient',
      spec: '`V3/semantic/career/unknown-time-insufficient-1`',
      principle: ['BPHS 11.11'],
      basis: 'classical',
      principleText: 'lagna frame unavailable, N insufficient',
      fixtures: [
        'V3/semantic/career/unknown-time-1',
        'V3/semantic/career/known-time-silent-1',
        'V3/semantic/career/unknown-time-insufficient-1',
      ],
    },
    {
      id: 'CAR-01',
      when: anyIn(ALL, 'insufficient'),
      state: 'insufficient',
      spec: '`V3/semantic/career/insufficient-karaka-1`',
      principle: [],
      basis: 'structural',
      principleText: 'K insufficient',
      fixtures: [
        'V3/semantic/career/insufficient-d10-1',
        'V3/semantic/career/d10-silent-1',
        'V3/semantic/career/insufficient-karaka-1',
      ],
    },
    {
      id: 'CAR-02',
      when: and(
        isIn('L', 'favourable'),
        anyIn(HOUSE_SIDE_BY, 'favourable'),
        noneIn(HOUSE_SIDE_BY, 'challenging', 'mixed'),
        isIn('K', 'favourable', 'mixed', 'n/a'),
        isIn('N', 'favourable', 'mixed', 'n/a'),
      ),
      state: 'favourable',
      spec: '`V3/semantic/career/lord-and-yoga-1`',
      principle: [
        'BPHS 11.14',
        'BPHS 21.2',
        'BPHS 21.4',
        'BPHS 21.14',
        'BPHS 21.15',
        'BPHS 48.17-18',
      ],
      basis: 'classical',
      principleText: 'L favourable, Y favourable',
      fixtures: [
        'V3/semantic/career/example-c1',
        'V3/semantic/career/karaka-blocks-1',
        'V3/semantic/career/lord-and-yoga-1',
      ],
    },
    {
      id: 'CAR-03',
      when: and(
        isIn('L', 'challenging'),
        anyIn(HOUSE_SIDE_BY, 'challenging'),
        noneIn(HOUSE_SIDE_BY, 'favourable', 'mixed'),
        isIn('K', 'challenging', 'mixed', 'n/a'),
        isIn('N', 'challenging', 'mixed', 'n/a'),
      ),
      state: 'challenging',
      spec: '`V3/semantic/career/mixed-karaka-challenging-1`',
      principle: ['BPHS 21.3', 'BPHS 21.18', 'BPHS 11.15'],
      basis: 'classical',
      principleText: 'L challenging, Y challenging, K mixed',
      fixtures: [
        'V3/semantic/career/both-challenging-1',
        'V3/semantic/career/karaka-blocks-challenging-1',
        'V3/semantic/career/mixed-karaka-challenging-1',
      ],
    },
    {
      id: 'CAR-04',
      when: and(
        anyIn(G, 'favourable'),
        noneIn(G, 'challenging', 'mixed'),
        anyIn(['K', 'N'], 'favourable'),
        isIn('K', 'favourable', 'mixed', 'n/a'),
        isIn('N', 'favourable', 'n/a'),
      ),
      state: 'favourable',
      spec: '`V3/semantic/career/mixed-karaka-1`',
      principle: ['BPHS 11.14', 'BPHS 21.4'],
      basis: 'editorial',
      principleText: 'B favourable, K mixed, N favourable',
      fixtures: [
        'V3/semantic/career/one-house-input-1',
        'V3/semantic/career/d10-mixed-1',
        'V3/semantic/career/mixed-karaka-1',
      ],
    },
    {
      id: 'CAR-05',
      when: and(
        anyIn(G, 'challenging'),
        noneIn(G, 'favourable', 'mixed'),
        anyIn(['K', 'N'], 'challenging'),
        isIn('K', 'challenging', 'mixed', 'n/a'),
        isIn('N', 'challenging', 'n/a'),
      ),
      state: 'challenging',
      spec: '`V3/semantic/career/yoga-only-challenging-1`',
      principle: ['BPHS 21.3', 'BPHS 21.18'],
      basis: 'editorial',
      principleText: 'Y challenging, K mixed, N challenging',
      fixtures: [
        'V3/semantic/career/one-house-input-challenging-1',
        'V3/semantic/career/d10-against-1',
        'V3/semantic/career/yoga-only-challenging-1',
      ],
    },
    {
      id: 'CAR-97',
      when: allIn(ALL, 'n/a'),
      state: 'no-indication',
      spec: '`V3/semantic/career/karaka-mixed-only-1`',
      principle: [],
      basis: 'structural',
      principleText: 'K mixed',
      fixtures: [
        'V3/semantic/career/all-silent-1',
        'V3/semantic/career/karaka-only-1',
        'V3/semantic/career/karaka-mixed-only-1',
      ],
    },
    {
      id: 'CAR-98',
      when: and(
        noneIn(NO_K, 'challenging', 'mixed'),
        isIn('K', 'favourable', 'mixed', 'n/a'),
        anyIn(ALL, 'favourable'),
      ),
      state: 'leans-favourable',
      spec: '`V3/semantic/career/lean-mixed-karaka-1`',
      principle: [],
      basis: 'structural',
      principleText: 'B favourable, K mixed',
      fixtures: [
        'V3/semantic/career/lean-1',
        'V3/semantic/career/lord-alone-1',
        'V3/semantic/career/lean-mixed-karaka-1',
      ],
    },
    {
      id: 'CAR-98c',
      when: and(
        noneIn(NO_K, 'favourable', 'mixed'),
        isIn('K', 'challenging', 'mixed', 'n/a'),
        anyIn(ALL, 'challenging'),
      ),
      state: 'leans-challenging',
      spec: '`V3/semantic/career/karaka-only-challenging-1`',
      principle: [],
      basis: 'structural',
      principleText: 'K challenging',
      fixtures: [
        'V3/semantic/career/lean-challenging-1',
        'V3/semantic/career/lean-challenging-against-1',
        'V3/semantic/career/karaka-only-challenging-1',
      ],
    },
    {
      id: 'CAR-99',
      when: otherwise,
      state: 'mixed',
      spec: '`V3/semantic/career/karaka-against-lord-1`',
      principle: [],
      basis: 'structural',
      principleText: 'L favourable, K challenging',
      fixtures: [
        'V3/semantic/career/contradiction-1',
        'V3/semantic/career/mixed-karaka-not-contradiction-1',
        'V3/semantic/career/karaka-against-lord-1',
      ],
    },
  ],
};
