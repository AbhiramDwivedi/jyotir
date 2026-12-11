/** DRAFT table wealth@0.2.0-draft, transcribed from decision-tables.md section 12.3, plus the Y input and its rows
 * (docs/handoff/yogas-in-readings.md, unit U2). Not reviewed. */
import type { DecisionTable } from '../types.js';
import { allIn, and, anyIn, count, isIn, lagnaUnavailable, noneIn, otherwise } from '../types.js';

export type WealthInput = 'B2' | 'L2' | 'B11' | 'L11' | 'K' | 'Y';
const ALL = ['B2', 'L2', 'B11', 'L11', 'K', 'Y'] as const;
const CORE = ['B2', 'L2', 'B11', 'L11'] as const;
const SECONDARY = ['K', 'Y'] as const;
const LORDS = ['L2', 'L11'] as const;

export const WEALTH_TABLE: DecisionTable<WealthInput> = {
  domain: 'wealth',
  version: 'wealth@0.3.0-draft',
  inputs: {
    B2: { kind: 'd1', family: 'bhava', house: 2, meaning: 'D1(bhava) for the 2nd house' },
    L2: { kind: 'd1', family: 'bhavesh', house: 2, meaning: 'D1(bhavesh) for the 2nd lord' },
    B11: {
      kind: 'd1',
      family: 'bhava',
      house: 11,
      // No located verse says a malefic in the 11th harms gains (decision-tables.md 12.2).
      directions: 'supports-only',
      meaning: 'D1(bhava) for the 11th house',
    },
    L11: { kind: 'd1', family: 'bhavesh', house: 11, meaning: 'D1(bhavesh) for the 11th lord' },
    K: { kind: 'd1', family: 'karaka', meaning: 'D1(karaka) Jupiter' },
    Y: {
      kind: 'd1',
      family: 'yoga',
      meaning:
        'D1(yoga): the dhana and daridra combinations (BPHS 41.16, 39.18, 42.2-18), lagna frame only',
    },
  },
  rows: [
    {
      id: 'WLT-00',
      when: lagnaUnavailable,
      state: 'insufficient',
      spec: 'lagna frame unavailable',
      principle: ['BPHS 11.3', 'BPHS 11.12'],
      basis: 'classical',
      principleText: 'The 2nd and 11th are counted from the lagna (11.3, 11.12)',
      fixtures: [
        'V3/semantic/wealth/unknown-time-1',
        'V3/semantic/wealth/known-time-silent-1',
        'V3/semantic/wealth/unknown-time-insufficient-1',
      ],
    },
    {
      id: 'WLT-01',
      when: anyIn(ALL, 'insufficient'),
      state: 'insufficient',
      spec: 'any of B2, L2, B11, L11, K, Y is `insufficient`',
      principle: [],
      basis: 'structural',
      principleText: 'plan §6.4',
      fixtures: [
        'V3/semantic/wealth/insufficient-1',
        'V3/semantic/wealth/karaka-silent-1',
        'V3/semantic/wealth/insufficient-b11-1',
      ],
    },
    {
      id: 'WLT-02',
      when: and(
        allIn(LORDS, 'favourable'),
        isIn('B2', 'favourable', 'n/a'),
        isIn('B11', 'favourable', 'n/a'),
        isIn('K', 'favourable', 'mixed', 'n/a'),
        isIn('Y', 'favourable', 'n/a'),
      ),
      state: 'favourable',
      spec: 'L2 = L11 = favourable **and** B2 ∈ {favourable, n/a} **and** B11 ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} **and** Y ∈ {favourable, n/a}',
      principle: ['BPHS 13.1', 'BPHS 13.2', 'BPHS 13.4', 'BPHS 13.10', 'BPHS 22.2'],
      basis: 'classical',
      principleText:
        'Both lords well disposed: 13.1b, 13.4, 13.10, 22.2; the houses not afflicted (13.2b). The ch. 13 and 22 rules are lord-led, so the lords decide here, not the occupants',
      fixtures: [
        'V3/semantic/wealth/both-lords-1',
        'V3/semantic/wealth/b2-against-1',
        'V3/semantic/wealth/both-lords-mixed-karaka-1',
      ],
    },
    {
      id: 'WLT-03',
      when: and(
        allIn(LORDS, 'challenging'),
        isIn('B2', 'challenging', 'n/a'),
        isIn('B11', 'n/a'),
        isIn('K', 'challenging', 'mixed', 'n/a'),
        isIn('Y', 'challenging', 'n/a'),
      ),
      state: 'challenging',
      spec: 'L2 = L11 = challenging **and** B2 ∈ {challenging, n/a} **and** B11 = n/a **and** K ∈ {challenging, mixed, n/a} **and** Y ∈ {challenging, n/a}',
      principle: ['BPHS 13.2', 'BPHS 13.6', 'BPHS 22.11'],
      basis: 'classical',
      principleText:
        'Mirror of WLT-02. 13.2a, 13.6 and 22.11, softened. B11 must be n/a because it cannot be challenging (asymmetry above), so a favourable B11 blocks the row',
      fixtures: [
        'V3/semantic/wealth/both-lords-challenging-1',
        'V3/semantic/wealth/b11-blocks-1',
        'V3/semantic/wealth/both-lords-challenging-mixed-karaka-1',
      ],
    },
    {
      id: 'WLT-04',
      when: and(
        count(LORDS, ['favourable'], 1, 1),
        count(LORDS, ['n/a'], 1, 1),
        anyIn(['B2', 'B11', 'K', 'Y'], 'favourable'),
        noneIn(['B2', 'B11', 'K', 'Y'], 'challenging', 'mixed'),
      ),
      state: 'favourable',
      spec: 'one of {L2, L11} = favourable, the other n/a, **and** at least one of {B2, B11, K, Y} = favourable, **and** none of B2, B11, K, Y is challenging or mixed',
      principle: ['BPHS 13.1', 'BPHS 13.2', 'BPHS 22.2'],
      basis: 'editorial',
      principleText:
        '13.1-2, 22.2. **Editorial**: the silent lord is not counted against (it is n/a in the §2.3(a) cases, Leo and Aquarius), but a second family must agree',
      fixtures: [
        'V3/semantic/wealth/example-w1',
        'V3/semantic/wealth/one-lord-alone-1',
        'V3/semantic/wealth/secondary-lord-1',
      ],
    },
    {
      id: 'WLT-05',
      when: and(
        count(LORDS, ['challenging'], 1, 1),
        count(LORDS, ['n/a'], 1, 1),
        anyIn(['B2', 'K', 'Y'], 'challenging'),
        isIn('B11', 'n/a'),
        noneIn(['B2', 'K', 'Y'], 'favourable', 'mixed'),
      ),
      state: 'challenging',
      spec: 'one of {L2, L11} = challenging, the other n/a, **and** at least one of {B2, K, Y} = challenging, **and** B11 = n/a, **and** none of B2, K, Y is favourable or mixed',
      principle: ['BPHS 13.2', 'BPHS 22.11'],
      basis: 'editorial',
      principleText:
        'Mirror of WLT-04, with 13.2a and 22.11 as WLT-03. B11 cannot confirm a challenge (asymmetry), so it must be silent',
      fixtures: [
        'V3/semantic/wealth/one-lord-challenging-1',
        'V3/semantic/wealth/one-lord-challenging-b11-1',
        'V3/semantic/wealth/secondary-lord-challenging-1',
      ],
    },
    {
      id: 'WLT-96',
      when: and(
        anyIn(CORE, 'favourable'),
        noneIn(CORE, 'challenging', 'mixed'),
        anyIn(SECONDARY, 'challenging', 'mixed'),
      ),
      state: 'leans-favourable',
      spec: 'at least one of {B2, L2, B11, L11} = favourable **and** none of B2, L2, B11, L11 is challenging or mixed **and** at least one of {K, Y} is challenging or mixed',
      principle: [],
      basis: 'editorial',
      principleText:
        '**Editorial** (§2.4): the house and its lord lead. The kāraka and yoga inputs confirm or block a full row but never turn a one-sided house side into mixed, so the reading leans the way of the house side',
      fixtures: [
        'V3/semantic/wealth/house-leads-1',
        'V3/semantic/wealth/house-leads-split-1',
        'V3/semantic/wealth/house-leads-mixed-karaka-1',
      ],
    },
    {
      id: 'WLT-96c',
      when: and(
        anyIn(CORE, 'challenging'),
        noneIn(CORE, 'favourable', 'mixed'),
        anyIn(SECONDARY, 'favourable', 'mixed'),
      ),
      state: 'leans-challenging',
      spec: 'at least one of {B2, L2, B11, L11} = challenging **and** none of B2, L2, B11, L11 is favourable or mixed **and** at least one of {K, Y} is favourable or mixed',
      principle: [],
      basis: 'editorial',
      principleText: 'Mirror of WLT-96 (editorial)',
      fixtures: [
        'V3/semantic/wealth/house-leads-challenging-1',
        'V3/semantic/wealth/house-leads-challenging-split-1',
        'V3/semantic/wealth/house-leads-challenging-mixed-karaka-1',
      ],
    },
    {
      id: 'WLT-97',
      when: allIn(ALL, 'n/a'),
      state: 'no-indication',
      spec: 'B2, L2, B11, L11, K, Y all `n/a`',
      principle: [],
      basis: 'structural',
      principleText: '§1.1',
      fixtures: [
        'V3/semantic/wealth/all-silent-1',
        'V3/semantic/wealth/karaka-only-challenging-1',
        'V3/semantic/wealth/karaka-mixed-only-1',
      ],
    },
    {
      id: 'WLT-98',
      when: and(noneIn(ALL, 'challenging', 'mixed'), anyIn(ALL, 'favourable')),
      state: 'leans-favourable',
      spec: 'none of the six is challenging or mixed, at least one is favourable',
      principle: [],
      basis: 'structural',
      principleText: '§1.1',
      fixtures: [
        'V3/semantic/wealth/lean-1',
        'V3/semantic/wealth/lean-mixed-karaka-1',
        'V3/semantic/wealth/karaka-only-1',
      ],
    },
    {
      id: 'WLT-98c',
      when: and(noneIn(ALL, 'favourable', 'mixed'), anyIn(ALL, 'challenging')),
      state: 'leans-challenging',
      spec: 'none of the six is favourable or mixed, at least one is challenging',
      principle: [],
      basis: 'structural',
      principleText: 'Mirror of WLT-98',
      fixtures: [
        'V3/semantic/wealth/lean-challenging-1',
        'V3/semantic/wealth/lean-challenging-against-1',
        'V3/semantic/wealth/one-lord-only-challenging-1',
      ],
    },
    {
      id: 'WLT-99',
      when: otherwise,
      state: 'mixed',
      spec: 'otherwise',
      principle: [],
      basis: 'structural',
      principleText: 'plan §6.4',
      fixtures: [
        'V3/semantic/wealth/contradiction-1',
        'V3/semantic/wealth/mixed-karaka-not-contradiction-1',
        'V3/semantic/wealth/karaka-against-lord-1',
      ],
    },
  ],
};
