/** DRAFT table marriage@0.3.0-draft, transcribed from decision-tables.md section 6.3. Not reviewed. */
import type { DecisionTable } from '../types.js';
import { allIn, and, anyIn, count, isIn, lagnaUnavailable, noneIn, otherwise } from '../types.js';

export type MarriageInput = 'B' | 'L' | 'K' | 'N';
const BLK = ['B', 'L', 'K'] as const;
const ALL = ['B', 'L', 'K', 'N'] as const;
const CORE = ['B', 'L'] as const;
const SECONDARY = ['K', 'N'] as const;

export const MARRIAGE_TABLE: DecisionTable<MarriageInput> = {
  domain: 'marriage',
  version: 'marriage@0.4.0-draft',
  inputs: {
    B: { kind: 'd1', family: 'bhava', meaning: 'D1(bhava) for house 7' },
    L: { kind: 'd1', family: 'bhavesh', meaning: 'D1(bhavesh) for the 7th lord' },
    K: { kind: 'd1', family: 'karaka', meaning: 'D1(karaka) Venus' },
    N: {
      kind: 'varga',
      varga: 'D9',
      families: ['bhava', 'bhavesh', 'karaka'],
      meaning: 'D9 combined verdict: 7th of D9, its lord, Venus in D9',
    },
  },
  rows: [
    {
      id: 'MAR-00',
      when: lagnaUnavailable,
      state: 'insufficient',
      spec: 'lagna frame unavailable (time unknown)',
      principle: ['BPHS 11.8'],
      basis: 'classical',
      principleText:
        'The 7th house is counted from the lagna (BPHS 11.8). Moon-frame findings are shown, not judged',
      fixtures: ['V3/semantic/marriage/unknown-time-1'],
    },
    {
      id: 'MAR-01',
      when: anyIn(ALL, 'insufficient'),
      state: 'insufficient',
      spec: 'any of B, L, K, N is `insufficient`',
      principle: [],
      basis: 'structural',
      principleText:
        'plan §6.4. N is included because every later row reads it, so an insufficient N could change the row (§2 step 1)',
      fixtures: ['V3/semantic/marriage/insufficient-navamsa-1'],
    },
    {
      id: 'MAR-02',
      when: and(allIn(BLK, 'favourable'), isIn('N', 'favourable', 'mixed', 'n/a')),
      state: 'favourable',
      spec: 'B = L = K = favourable **and** N ∈ {favourable, mixed, n/a}',
      principle: ['BPHS 11.14–15', 'BPHS 18.1', 'BPHS 18.4', 'BPHS 32.34'],
      basis: 'classical',
      principleText:
        'House, lord and kāraka all well disposed: BPHS 11.14–15 (house prospers by benefics and its lord), 18.1/18.4 (7th lord dignified or strong with benefics), 32.34 (Venus the kāraka). D9 must not contradict',
      fixtures: ['V3/semantic/marriage/vargottama-1'],
    },
    {
      id: 'MAR-03',
      when: and(
        count(BLK, ['challenging'], 2),
        allIn(BLK, 'challenging', 'n/a'),
        isIn('N', 'challenging'),
      ),
      state: 'challenging',
      spec: 'at least two of {B, L, K} = challenging, the rest challenging or n/a, **and** N = challenging',
      principle: ['BPHS 11.15–16', 'BPHS 18.16'],
      basis: 'editorial',
      principleText:
        '**Editorial**: mirror of MAR-02/MAR-05 (D9 confirms). Classical colour from BPHS 11.15–16 (house results destroyed when its lord is afflicted) and 18.16 (house or lord with malefics). BPHS 18.18 is **related only**: it is one specific combination (Moon in the 7th, 7th lord in the 12th, kāraka weak), not general affliction of B, L and K',
      fixtures: ['V3/semantic/marriage/two-challenging-silent-1'],
    },
    {
      id: 'MAR-04',
      when: and(allIn(BLK, 'challenging'), isIn('N', 'mixed', 'n/a')),
      state: 'challenging',
      spec: 'B = L = K = challenging **and** N ∈ {mixed, n/a}',
      principle: [],
      basis: 'editorial',
      principleText:
        '**Editorial**: mirror of MAR-02 (D9 does not contradict). BPHS 18.18 related only, as for MAR-03',
      fixtures: [],
    },
    {
      id: 'MAR-05',
      when: and(
        count(BLK, ['favourable'], 2, 2),
        count(BLK, ['n/a'], 1, 1),
        isIn('N', 'favourable'),
      ),
      state: 'favourable',
      spec: 'two of {B, L, K} = favourable, the third = n/a, **and** N = favourable',
      principle: ['BPHS 11.14–15'],
      basis: 'editorial',
      principleText:
        'BPHS 11.14–15 (no contrary indicator; D9 supports). **Editorial**: the third family being silent is not counted against. Its mirror is the "two challenging + n/a + N challenging" case of MAR-03',
      fixtures: [],
    },
    {
      id: 'MAR-96',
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
        '**Editorial** (§2.4): the house and its lord lead. The kāraka and D9 inputs confirm or block a full row but never turn a one-sided house side into mixed, so the reading leans the way of the house side',
      fixtures: ['V3/semantic/marriage/house-leads-1'],
    },
    {
      id: 'MAR-96c',
      when: and(
        anyIn(CORE, 'challenging'),
        noneIn(CORE, 'favourable', 'mixed'),
        anyIn(SECONDARY, 'favourable', 'mixed'),
      ),
      state: 'leans-challenging',
      spec: 'at least one of {B, L} = challenging **and** none of B, L is favourable or mixed **and** at least one of {K, N} is favourable or mixed',
      principle: [],
      basis: 'editorial',
      principleText: 'Mirror of MAR-96 (editorial)',
      fixtures: ['V3/semantic/marriage/house-leads-challenging-1'],
    },
    {
      id: 'MAR-97',
      when: allIn(ALL, 'n/a'),
      state: 'no-indication',
      spec: 'B, L, K, N all `n/a`',
      principle: [],
      basis: 'structural',
      principleText: 'Nothing points either way (§1.1)',
      fixtures: ['V3/semantic/marriage/all-silent-1'],
    },
    {
      id: 'MAR-98',
      when: and(noneIn(ALL, 'challenging', 'mixed'), anyIn(ALL, 'favourable')),
      state: 'leans-favourable',
      spec: 'none of B, L, K, N is challenging or mixed, at least one is favourable',
      principle: [],
      basis: 'structural',
      principleText: 'One-sided evidence below a full row (§1.1)',
      fixtures: [],
    },
    {
      id: 'MAR-98c',
      when: and(noneIn(ALL, 'favourable', 'mixed'), anyIn(ALL, 'challenging')),
      state: 'leans-challenging',
      spec: 'none of B, L, K, N is favourable or mixed, at least one is challenging',
      principle: [],
      basis: 'structural',
      principleText: 'Mirror of MAR-98',
      fixtures: ['V3/semantic/marriage/one-sided-challenging-1'],
    },
    {
      id: 'MAR-99',
      when: otherwise,
      state: 'mixed',
      spec: 'otherwise',
      principle: [],
      basis: 'structural',
      principleText:
        'plan §6.4: contradictions are shown, never averaged. Reached only when some input is favourable and another challenging, or an input is mixed',
      fixtures: ['V3/semantic/marriage/contradiction-1'],
    },
  ],
};
