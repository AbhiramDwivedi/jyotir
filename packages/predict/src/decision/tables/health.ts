/** DRAFT table health@0.1.0-draft, transcribed from decision-tables.md section 13.3. Not reviewed. */
import type { DecisionTable } from '../types.js';
import { and, anyIn, allIn, isIn, lagnaUnavailable, noneIn, otherwise } from '../types.js';

export type HealthInput = 'B' | 'L' | 'K' | 'Y';
const ALL = ['B', 'L', 'K', 'Y'] as const;

export const HEALTH_TABLE: DecisionTable<HealthInput> = {
  domain: 'health',
  version: 'health@0.1.0-draft',
  inputs: {
    B: {
      kind: 'd1',
      family: 'bhava',
      meaning: "D1(bhava) for house 1 (lagna frame) and the Moon's sign (Moon frame)",
    },
    L: {
      kind: 'd1',
      family: 'bhavesh',
      meaning: 'D1(bhavesh): the lagna lord, and the Moon-sign lord in the Moon frame',
    },
    K: { kind: 'd1', family: 'karaka', meaning: 'D1(karaka): the Sun' },
    Y: {
      kind: 'd1',
      family: 'yoga',
      meaning: 'D1(yoga): the two health combinations (BPHS 12.2b, 17.13b-14a), lagna frame only',
    },
  },
  rows: [
    {
      id: 'HLT-00',
      when: lagnaUnavailable,
      state: 'insufficient',
      spec: 'lagna frame unavailable',
      principle: ['BPHS 11.2'],
      basis: 'classical',
      principleText: '11.2',
      fixtures: [
        'V3/semantic/health/unknown-time-1',
        'V3/semantic/health/known-time-silent-1',
        'V3/semantic/health/unknown-time-insufficient-1',
      ],
    },
    {
      id: 'HLT-01',
      when: anyIn(ALL, 'insufficient'),
      state: 'insufficient',
      spec: 'any of B, L, K, Y is `insufficient`',
      principle: [],
      basis: 'structural',
      principleText: 'plan §6.4',
      fixtures: [
        'V3/semantic/health/insufficient-1',
        'V3/semantic/health/bhava-silent-1',
        'V3/semantic/health/insufficient-karaka-1',
      ],
    },
    {
      id: 'HLT-02',
      when: and(
        isIn('Y', 'favourable'),
        isIn('L', 'favourable'),
        isIn('B', 'favourable', 'n/a'),
        isIn('K', 'favourable', 'mixed', 'n/a'),
      ),
      state: 'favourable',
      spec: 'Y = L = favourable **and** B ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a}',
      principle: ['BPHS 12.2', 'BPHS 11.14', 'BPHS 12.4'],
      basis: 'classical',
      principleText: '12.2b with a well-placed lagna lord (11.14); 12.4b agrees or is silent',
      fixtures: [
        'V3/semantic/health/example-h1',
        'V3/semantic/health/example-h1-contrast',
        'V3/semantic/health/yoga-lord-mixed-karaka-1',
      ],
    },
    {
      id: 'HLT-03',
      when: and(
        isIn('Y', 'challenging'),
        isIn('L', 'challenging'),
        isIn('B', 'challenging', 'n/a'),
        isIn('K', 'challenging', 'mixed', 'n/a'),
      ),
      state: 'challenging',
      spec: 'Y = L = challenging **and** B ∈ {challenging, n/a} **and** K ∈ {challenging, mixed, n/a}',
      principle: ['BPHS 17.13', 'BPHS 11.15', 'BPHS 11.16', 'BPHS 12.3'],
      basis: 'classical',
      principleText:
        'Mirror of HLT-02: 17.13b-14a with an afflicted lagna lord (11.15-16); 12.3 agrees or is silent',
      fixtures: [
        'V3/semantic/health/yoga-challenging-1',
        'V3/semantic/health/yoga-challenging-bhava-against-1',
        'V3/semantic/health/yoga-challenging-mixed-karaka-1',
        'V3/semantic/health/yoga-partial-1',
      ],
    },
    {
      id: 'HLT-97',
      when: allIn(ALL, 'n/a'),
      state: 'no-indication',
      spec: 'B, L, K, Y all `n/a`',
      principle: [],
      basis: 'structural',
      principleText: '§1.1',
      fixtures: [
        'V3/semantic/health/all-silent-1',
        'V3/semantic/health/karaka-only-1',
        'V3/semantic/health/karaka-mixed-only-1',
      ],
    },
    {
      id: 'HLT-98',
      when: and(noneIn(ALL, 'challenging', 'mixed'), anyIn(ALL, 'favourable')),
      state: 'leans-favourable',
      spec: 'none challenging or mixed, at least one favourable',
      principle: [],
      basis: 'structural',
      principleText: '§1.1',
      fixtures: [
        'V3/semantic/health/lean-1',
        'V3/semantic/health/lean-mixed-karaka-1',
        'V3/semantic/health/yoga-without-lord-1',
      ],
    },
    {
      id: 'HLT-98c',
      when: and(noneIn(ALL, 'favourable', 'mixed'), anyIn(ALL, 'challenging')),
      state: 'leans-challenging',
      spec: 'none favourable or mixed, at least one challenging',
      principle: [],
      basis: 'structural',
      principleText: 'Mirror of HLT-98',
      fixtures: [
        'V3/semantic/health/lean-challenging-1',
        'V3/semantic/health/lean-challenging-against-1',
        'V3/semantic/health/yoga-karaka-challenging-1',
      ],
    },
    {
      id: 'HLT-99',
      when: otherwise,
      state: 'mixed',
      spec: 'otherwise',
      principle: [],
      basis: 'structural',
      principleText: 'plan §6.4',
      fixtures: [
        'V3/semantic/health/contradiction-1',
        'V3/semantic/health/mixed-karaka-not-contradiction-1',
        'V3/semantic/health/karaka-against-1',
      ],
    },
  ],
};
