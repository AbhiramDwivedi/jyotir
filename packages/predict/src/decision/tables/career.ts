/** DRAFT table career@0.1.0-draft, transcribed from decision-tables.md section 11.3. Not reviewed. */
import type { DecisionTable } from '../types.js';
import { allIn, and, anyIn, isIn, lagnaUnavailable, noneIn, or, otherwise } from '../types.js';

export type CareerInput = 'B' | 'L' | 'Y' | 'K' | 'N';
/** G, the house-side inputs. */
const G = ['B', 'L', 'Y'] as const;
const HOUSE_SIDE_BY = ['B', 'Y'] as const;
const NO_K = ['B', 'L', 'Y', 'N'] as const;
const ALL = ['B', 'L', 'Y', 'K', 'N'] as const;
const CORE = ['B', 'L', 'Y'] as const;

export const CAREER_TABLE: DecisionTable<CareerInput> = {
  domain: 'career',
  version: 'career@0.2.0-draft',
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
      spec: 'lagna frame unavailable',
      principle: ['BPHS 11.11'],
      basis: 'classical',
      principleText: 'The 10th is counted from the lagna (11.11)',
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
      spec: 'any of B, L, Y, K, N is `insufficient`',
      principle: [],
      basis: 'structural',
      principleText: 'plan §6.4; every later row reads all five',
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
      spec: 'L = favourable **and** at least one of {B, Y} = favourable **and** neither B nor Y is challenging or mixed **and** K ∈ {favourable, mixed, n/a} **and** N ∈ {favourable, mixed, n/a}',
      principle: [
        'BPHS 11.14-15',
        'BPHS 21.2',
        'BPHS 21.4',
        'BPHS 21.14',
        'BPHS 21.15',
        'BPHS 48.17b-18a',
      ],
      basis: 'classical',
      principleText:
        '11.14-15 (benefics on the 10th), 21.2 and 21.14 (10th lord dignified and well placed), 21.4 (with benefics), 21.15 and 48.17b-18a (the two lords related). House and lord decide; K may confirm or be silent or mixed (§5), and a challenging K blocks the row (→ CAR-96) but cannot turn it. The D10 must not contradict',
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
      spec: 'L = challenging **and** at least one of {B, Y} = challenging **and** neither B nor Y is favourable or mixed **and** K ∈ {challenging, mixed, n/a} **and** N ∈ {challenging, mixed, n/a}',
      principle: ['BPHS 21.3a', 'BPHS 21.18', 'BPHS 11.15-16'],
      basis: 'editorial',
      principleText:
        'Mirror of CAR-02. 21.3a and 21.18 (deficiency in work), 11.15-16. A favourable K blocks it (→ CAR-96c). **Editorial asymmetry**: B is supports-only, so only Y (21.18) reaches the challenging house side',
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
      spec: 'at least one of G = favourable **and** none of G is challenging or mixed **and** at least one of {K, N} = favourable **and** K ≠ challenging **and** N ∉ {challenging, mixed}',
      principle: ['BPHS 11.14-15', 'BPHS 21.4'],
      basis: 'editorial',
      principleText:
        '11.14-15, 21.4. **Editorial**: a silent house-side input is not counted against; K or the D10 confirms a house finding, never stands in for it; a mixed K does not stop it (owner O7)',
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
      spec: 'at least one of G = challenging **and** none of G is favourable or mixed **and** at least one of {K, N} = challenging **and** K ≠ favourable **and** N ∉ {favourable, mixed}',
      principle: ['BPHS 21.3a', 'BPHS 21.18'],
      basis: 'editorial',
      principleText:
        'Mirror of CAR-04. 21.3a, 21.18. **Editorial**, as CAR-04: a silent house-side input is not counted against, and K or the D10 confirms a house finding, never stands in for it',
      fixtures: [
        'V3/semantic/career/one-house-input-challenging-1',
        'V3/semantic/career/d10-against-1',
        'V3/semantic/career/yoga-only-challenging-1',
      ],
    },
    {
      id: 'CAR-96',
      when: and(
        anyIn(CORE, 'favourable'),
        noneIn(CORE, 'challenging', 'mixed'),
        or(isIn('K', 'challenging'), isIn('N', 'challenging', 'mixed')),
      ),
      state: 'leans-favourable',
      spec: 'at least one of {B, L, Y} = favourable **and** none of B, L, Y is challenging or mixed **and** (K = challenging **or** N ∈ {challenging, mixed})',
      principle: [],
      basis: 'editorial',
      principleText:
        '**Editorial** (§2.4): the house and its lord lead. The kāraka and D10 inputs confirm or block a full row but never turn a one-sided house side into mixed, so the reading leans the way of the house side. A mixed K alone is already a lean (CAR-98, O7)',
      fixtures: [
        'V3/semantic/career/house-leads-1',
        'V3/semantic/career/house-leads-split-1',
        'V3/semantic/career/house-leads-mixed-karaka-1',
      ],
    },
    {
      id: 'CAR-96c',
      when: and(
        anyIn(CORE, 'challenging'),
        noneIn(CORE, 'favourable', 'mixed'),
        or(isIn('K', 'favourable'), isIn('N', 'favourable', 'mixed')),
      ),
      state: 'leans-challenging',
      spec: 'at least one of {B, L, Y} = challenging **and** none of B, L, Y is favourable or mixed **and** (K = favourable **or** N ∈ {favourable, mixed})',
      principle: [],
      basis: 'editorial',
      principleText: 'Mirror of CAR-96 (editorial)',
      fixtures: [
        'V3/semantic/career/house-leads-challenging-1',
        'V3/semantic/career/house-leads-challenging-split-1',
        'V3/semantic/career/house-leads-challenging-d10-mixed-1',
      ],
    },
    {
      id: 'CAR-97',
      when: allIn(ALL, 'n/a'),
      state: 'no-indication',
      spec: 'B, L, Y, K, N all `n/a`',
      principle: [],
      basis: 'structural',
      principleText: '§1.1',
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
      spec: 'none of B, L, Y, N is challenging or mixed **and** K ≠ challenging **and** at least one input is favourable',
      principle: [],
      basis: 'structural',
      principleText:
        '§1.1. K alone may give a lean (decided D2; a lean overturns nothing), and a mixed K does not stop it (O7)',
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
      spec: 'none of B, L, Y, N is favourable or mixed **and** K ≠ favourable **and** at least one input is challenging',
      principle: [],
      basis: 'structural',
      principleText: 'Mirror of CAR-98',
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
      spec: 'otherwise',
      principle: [],
      basis: 'structural',
      principleText:
        'plan §6.4. Includes K contradicting a split or mixed G. Against a one-sided G, K or N gives a lean instead (CAR-96, CAR-96c)',
      fixtures: [
        'V3/semantic/career/contradiction-1',
        'V3/semantic/career/mixed-karaka-not-contradiction-1',
        'V3/semantic/career/karaka-against-lord-1',
      ],
    },
  ],
};
