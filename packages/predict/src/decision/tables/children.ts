/** DRAFT table children@0.1.0-draft, transcribed from decision-tables.md section 14.3. Not reviewed. */
import type { DecisionTable } from '../types.js';
import { allIn, and, anyIn, isIn, lagnaUnavailable, noneIn, otherwise } from '../types.js';

export type ChildrenInput = 'B' | 'L' | 'K' | 'N';
const ALL = ['B', 'L', 'K', 'N'] as const;
const CORE = ['B', 'L'] as const;
const SECONDARY = ['K', 'N'] as const;

export const CHILDREN_TABLE: DecisionTable<ChildrenInput> = {
  domain: 'children',
  version: 'children@0.2.0-draft',
  inputs: {
    // B is supports-only (section 5, D6): the malefic-in-the-5th verses (24.53b, 16.17) are excluded.
    B: {
      kind: 'd1',
      family: 'bhava',
      directions: 'supports-only',
      meaning: 'D1(bhava) for house 5',
    },
    L: { kind: 'd1', family: 'bhavesh', meaning: 'D1(bhavesh) for the 5th lord' },
    K: { kind: 'd1', family: 'karaka', meaning: 'D1(karaka) Jupiter' },
    N: {
      kind: 'varga',
      varga: 'D7',
      families: ['bhava', 'bhavesh', 'karaka'],
      meaning: 'D7 combined verdict: 5th of D7, its lord, Jupiter in D7',
    },
  },
  rows: [
    {
      id: 'CHI-00',
      when: lagnaUnavailable,
      state: 'insufficient',
      spec: 'lagna frame unavailable',
      principle: ['BPHS 11.6'],
      basis: 'classical',
      principleText: '11.6',
      fixtures: [
        'V3/semantic/children/unknown-time-1',
        'V3/semantic/children/known-time-silent-1',
        'V3/semantic/children/unknown-time-insufficient-1',
      ],
    },
    {
      id: 'CHI-01',
      when: anyIn(ALL, 'insufficient'),
      state: 'insufficient',
      spec: 'any of B, L, K, N is `insufficient`',
      principle: [],
      basis: 'structural',
      principleText: 'plan §6.4',
      fixtures: [
        'V3/semantic/children/insufficient-d7-1',
        'V3/semantic/children/d7-silent-1',
        'V3/semantic/children/insufficient-bhava-1',
      ],
    },
    {
      id: 'CHI-02',
      when: and(
        isIn('L', 'favourable'),
        isIn('K', 'favourable'),
        isIn('B', 'favourable', 'n/a'),
        isIn('N', 'favourable', 'mixed', 'n/a'),
      ),
      state: 'favourable',
      spec: 'L = K = favourable **and** B ∈ {favourable, n/a} **and** N ∈ {favourable, mixed, n/a}',
      principle: ['BPHS 16.1b-2a', 'BPHS 32.23', 'BPHS 32.34'],
      basis: 'classical',
      principleText:
        '16.1b-2a with 32.23 and 32.34: the 5th lord and Jupiter both well disposed. A mixed N does not block (§5)',
      fixtures: [
        'V3/semantic/children/example-c2',
        'V3/semantic/children/example-c2-contrast',
        'V3/semantic/children/d7-mixed-1',
      ],
    },
    {
      id: 'CHI-03',
      when: and(
        isIn('L', 'challenging'),
        isIn('K', 'challenging'),
        isIn('B', 'n/a'),
        isIn('N', 'challenging', 'mixed', 'n/a'),
      ),
      state: 'challenging',
      spec: 'L = K = challenging **and** B = n/a **and** N ∈ {challenging, mixed, n/a}',
      principle: ['BPHS 16.7', 'BPHS 11.15-16'],
      basis: 'editorial',
      principleText:
        'Mirror of CHI-02: 16.7 *kaṣṭāt*, 11.15-16. **Editorial asymmetry**: B is supports-only, so a favourable B blocks the row and B = n/a stands in for "B challenging or n/a"',
      fixtures: [
        'V3/semantic/children/both-challenging-1',
        'V3/semantic/children/b-blocks-1',
        'V3/semantic/children/both-challenging-d7-mixed-1',
      ],
    },
    {
      id: 'CHI-04',
      when: and(
        isIn('L', 'favourable'),
        isIn('K', 'n/a'),
        isIn('B', 'favourable', 'n/a'),
        isIn('N', 'favourable'),
      ),
      state: 'favourable',
      spec: 'L = favourable **and** K = n/a **and** B ∈ {favourable, n/a} **and** N = favourable',
      principle: ['BPHS 16.1b-2a', 'BPHS 7.2'],
      basis: 'editorial',
      principleText:
        '16.1b-2a with 7.2. **Editorial**: a silent kāraka is not counted against when the D7 confirms the lord',
      fixtures: [
        'V3/semantic/children/lord-and-d7-1',
        'V3/semantic/children/bhava-and-d7-1',
        'V3/semantic/children/lord-bhava-d7-1',
      ],
    },
    {
      id: 'CHI-05',
      when: and(
        isIn('L', 'challenging'),
        isIn('K', 'n/a'),
        isIn('B', 'n/a'),
        isIn('N', 'challenging'),
      ),
      state: 'challenging',
      spec: 'L = challenging **and** K = n/a **and** B = n/a **and** N = challenging',
      principle: ['BPHS 16.7'],
      basis: 'editorial',
      principleText:
        'Exact mirror of CHI-04, on 16.7 *kaṣṭāt* as CHI-03 (B supports-only, as CHI-03). Neither CHI-04 nor CHI-05 fires with L `n/a` (owner O15, review R1)',
      fixtures: [
        'V3/semantic/children/lord-and-d7-challenging-1',
        'V3/semantic/children/lord-and-d7-challenging-b-1',
        'V3/semantic/children/d7-only-challenging-1',
      ],
    },
    {
      id: 'CHI-96',
      when: and(
        anyIn(CORE, 'favourable'),
        noneIn(CORE, 'challenging', 'mixed'),
        anyIn(SECONDARY, 'challenging', 'mixed'),
      ),
      state: 'leans-favourable',
      spec: 'at least one of {B, L} = favourable **and** none of B, L is challenging or mixed **and** at least one of {K, N} is challenging or mixed',
      principle: [],
      basis: 'editorial',
      principleText:
        '**Editorial** (§2.4): the house and its lord lead. The kāraka and D7 inputs confirm or block a full row but never turn a one-sided house side into mixed, so the reading leans the way of the house side',
      fixtures: [
        'V3/semantic/children/house-leads-1',
        'V3/semantic/children/house-leads-split-1',
        'V3/semantic/children/house-leads-d7-mixed-1',
      ],
    },
    {
      id: 'CHI-96c',
      when: and(
        anyIn(CORE, 'challenging'),
        noneIn(CORE, 'favourable', 'mixed'),
        anyIn(SECONDARY, 'favourable', 'mixed'),
      ),
      state: 'leans-challenging',
      spec: 'at least one of {B, L} = challenging **and** none of B, L is favourable or mixed **and** at least one of {K, N} is favourable or mixed',
      principle: [],
      basis: 'editorial',
      principleText: 'Mirror of CHI-96 (editorial)',
      fixtures: [
        'V3/semantic/children/house-leads-challenging-1',
        'V3/semantic/children/house-leads-challenging-split-1',
        'V3/semantic/children/house-leads-challenging-d7-mixed-1',
      ],
    },
    {
      id: 'CHI-97',
      when: allIn(ALL, 'n/a'),
      state: 'no-indication',
      spec: 'B, L, K, N all `n/a`',
      principle: [],
      basis: 'structural',
      principleText: '§1.1',
      fixtures: [
        'V3/semantic/children/all-silent-1',
        'V3/semantic/children/karaka-only-1',
        'V3/semantic/children/d7-mixed-only-1',
      ],
    },
    {
      id: 'CHI-98',
      when: and(noneIn(ALL, 'challenging', 'mixed'), anyIn(ALL, 'favourable')),
      state: 'leans-favourable',
      spec: 'none of B, L, K, N is challenging or mixed, at least one is favourable',
      principle: [],
      basis: 'structural',
      principleText: '§1.1',
      fixtures: [
        'V3/semantic/children/lean-1',
        'V3/semantic/children/lean-d7-mixed-1',
        'V3/semantic/children/lord-and-bhava-1',
      ],
    },
    {
      id: 'CHI-98c',
      when: and(noneIn(ALL, 'favourable', 'mixed'), anyIn(ALL, 'challenging')),
      state: 'leans-challenging',
      spec: 'none of B, L, K, N is favourable or mixed, at least one is challenging',
      principle: [],
      basis: 'structural',
      principleText: 'Mirror of CHI-98',
      fixtures: [
        'V3/semantic/children/lean-challenging-1',
        'V3/semantic/children/lean-challenging-against-1',
        'V3/semantic/children/lord-only-challenging-1',
      ],
    },
    {
      id: 'CHI-99',
      when: otherwise,
      state: 'mixed',
      spec: 'otherwise',
      principle: [],
      basis: 'structural',
      principleText: 'plan §6.4',
      fixtures: [
        'V3/semantic/children/contradiction-1',
        'V3/semantic/children/d7-mixed-not-contradiction-1',
        'V3/semantic/children/d7-against-1',
      ],
    },
  ],
};
