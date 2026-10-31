/** DRAFT table children@0.1.0-draft, transcribed from decision-tables.md section 14.3. Not reviewed. */
import type { DecisionTable } from '../types.js';
import { allIn, and, anyIn, isIn, lagnaUnavailable, noneIn, otherwise } from '../types.js';

export type ChildrenInput = 'B' | 'L' | 'K' | 'N';
const ALL = ['B', 'L', 'K', 'N'] as const;

export const CHILDREN_TABLE: DecisionTable<ChildrenInput> = {
  domain: 'children',
  version: 'children@0.1.0-draft',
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
      principleText:
        'The 5th house is counted from the lagna (BPHS 11.6). Moon-frame findings are shown, not judged',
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
      principleText: 'plan §6.4. N is included because every later row reads it',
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
        'The 5th lord and Jupiter both well disposed: BPHS 16.1b-2a (the 5th lord in the 5th, a kendra or a trikona), 32.23 and 32.34 (Jupiter, the kāraka). A mixed N does not block (§5)',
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
      principle: ['BPHS 16.7', 'BPHS 11.15–16'],
      basis: 'editorial',
      principleText:
        '**Editorial** mirror of CHI-02, worded "delay or effort" (16.7 *kaṣṭāt*). B is supports-only, so a favourable B blocks the row and B = n/a stands in for "B challenging or n/a"',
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
        '**Editorial**: a silent kāraka is not counted against when the D7 confirms the lord (16.1b-2a with 7.2)',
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
        '**Editorial**: exact mirror of CHI-04 (B supports-only, as CHI-03), worded "delay or effort". Neither CHI-04 nor CHI-05 fires with L `n/a` (owner O15, review R1)',
      fixtures: [
        'V3/semantic/children/lord-and-d7-challenging-1',
        'V3/semantic/children/lord-and-d7-challenging-b-1',
        'V3/semantic/children/d7-only-challenging-1',
      ],
    },
    {
      id: 'CHI-97',
      when: allIn(ALL, 'n/a'),
      state: 'no-indication',
      spec: 'B, L, K, N all `n/a`',
      principle: [],
      basis: 'structural',
      principleText: 'Nothing points either way (§1.1)',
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
      principleText: 'One-sided evidence below a full row (§1.1)',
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
      principleText: 'Mirror of CHI-98, worded "may need patience"',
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
      principleText:
        'plan §6.4: contradictions are shown, never averaged. Reached only when some input is favourable and another challenging, or an input is mixed',
      fixtures: [
        'V3/semantic/children/contradiction-1',
        'V3/semantic/children/d7-mixed-not-contradiction-1',
        'V3/semantic/children/d7-against-1',
      ],
    },
  ],
};
