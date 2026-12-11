/** DRAFT table personality@0.4.0-draft, transcribed from decision-tables.md section 7.3, plus the Y input and its
 * rows (docs/handoff/yogas-in-readings.md, unit U2). Not reviewed. */
import type { DecisionTable } from '../types.js';
import { allIn, and, anyIn, isIn, lagnaUnavailable, noneIn, otherwise } from '../types.js';

export type PersonalityInput = 'B' | 'L' | 'K' | 'Y';
const ALL = ['B', 'L', 'K', 'Y'] as const;
const CORE = ['B', 'L'] as const;
const SECONDARY = ['K', 'Y'] as const;

export const PERSONALITY_TABLE: DecisionTable<PersonalityInput> = {
  domain: 'personality',
  version: 'personality@0.5.0-draft',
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
    K: { kind: 'd1', family: 'karaka', meaning: 'D1(karaka): the Sun and the Moon' },
    Y: {
      kind: 'd1',
      family: 'yoga',
      meaning:
        'D1(yoga): the great-person yogas (BPHS 75), durudhara and kemadruma (BPHS 37); the pravrajya yogas (BPHS 79) are shown, never deciding',
    },
  },
  rows: [
    {
      id: 'PER-00',
      when: lagnaUnavailable,
      state: 'insufficient',
      spec: 'lagna frame unavailable',
      principle: ['BPHS 11.2'],
      basis: 'classical',
      principleText:
        'BPHS 11.2: these are judged from the lagna. Moon-frame findings shown, not judged',
      fixtures: [],
    },
    {
      id: 'PER-01',
      when: anyIn(ALL, 'insufficient'),
      state: 'insufficient',
      spec: 'any of B, L, K, Y is `insufficient`',
      principle: [],
      basis: 'structural',
      principleText: 'plan §6.4. K is included because PER-02 and PER-03 read it',
      fixtures: ['V3/semantic/personality/insufficient-karaka-1'],
    },
    {
      id: 'PER-02',
      when: and(
        isIn('L', 'favourable'),
        isIn('B', 'favourable', 'n/a'),
        isIn('K', 'favourable', 'mixed', 'n/a'),
        isIn('Y', 'favourable', 'n/a'),
      ),
      state: 'favourable',
      spec: 'L = favourable **and** B ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} **and** Y ∈ {favourable, n/a}',
      principle: ['BPHS 12.1', 'BPHS 12.4', 'BPHS 12.5'],
      basis: 'classical',
      principleText:
        'BPHS 12.1b (lagna lord in kendra/trikoṇa gives bodily happiness), 12.4 (benefics on the lagna), 12.5. K is listed positively, so an `insufficient` K can never pass (it is caught by PER-01 anyway)',
      fixtures: [],
    },
    {
      id: 'PER-03',
      when: and(
        isIn('L', 'challenging'),
        isIn('B', 'challenging', 'n/a'),
        isIn('K', 'challenging', 'mixed', 'n/a'),
        isIn('Y', 'challenging', 'n/a'),
      ),
      state: 'challenging',
      spec: 'L = challenging **and** B ∈ {challenging, n/a} **and** K ∈ {challenging, mixed, n/a} **and** Y ∈ {challenging, n/a}',
      principle: ['BPHS 12.1', 'BPHS 12.2', 'BPHS 12.3'],
      basis: 'classical',
      principleText:
        'Mirror of PER-02. BPHS 12.1a (lagna lord with malefics in 6/8/12), 12.2 (afflicted lagna lord), 12.3 (lagna/Moon with malefics, no benefic aspect)',
      fixtures: [],
    },
    {
      id: 'PER-96',
      when: and(
        anyIn(CORE, 'favourable'),
        noneIn(CORE, 'challenging', 'mixed'),
        anyIn(SECONDARY, 'challenging', 'mixed'),
      ),
      state: 'leans-favourable',
      spec: 'at least one of {B, L} = favourable **and** none of B, L is challenging or mixed **and** at least one of {K, Y} is challenging or mixed',
      principle: [],
      basis: 'editorial',
      principleText:
        '**Editorial** (§2.4): the house and its lord lead. The kāraka and yoga inputs confirm or block a full row but never turn a one-sided house side into mixed, so the reading leans the way of the house side',
      fixtures: ['V3/semantic/personality/house-leads-1'],
    },
    {
      id: 'PER-96c',
      when: and(
        anyIn(CORE, 'challenging'),
        noneIn(CORE, 'favourable', 'mixed'),
        anyIn(SECONDARY, 'favourable', 'mixed'),
      ),
      state: 'leans-challenging',
      spec: 'at least one of {B, L} = challenging **and** none of B, L is favourable or mixed **and** at least one of {K, Y} is favourable or mixed',
      principle: [],
      basis: 'editorial',
      principleText: 'Mirror of PER-96 (editorial)',
      fixtures: ['V3/semantic/personality/house-leads-challenging-1'],
    },
    {
      id: 'PER-97',
      when: allIn(ALL, 'n/a'),
      state: 'no-indication',
      spec: 'B, L, K, Y all `n/a`',
      principle: [],
      basis: 'structural',
      principleText: '§1.1',
      fixtures: [],
    },
    {
      id: 'PER-98',
      when: and(noneIn(ALL, 'challenging', 'mixed'), anyIn(ALL, 'favourable')),
      state: 'leans-favourable',
      spec: 'none of B, L, K, Y is challenging or mixed, at least one is favourable',
      principle: [],
      basis: 'structural',
      principleText: '§1.1',
      fixtures: [],
    },
    {
      id: 'PER-98c',
      when: and(noneIn(ALL, 'favourable', 'mixed'), anyIn(ALL, 'challenging')),
      state: 'leans-challenging',
      spec: 'none of B, L, K, Y is favourable or mixed, at least one is challenging',
      principle: [],
      basis: 'structural',
      principleText: 'Mirror of PER-98',
      fixtures: [],
    },
    {
      id: 'PER-99',
      when: otherwise,
      state: 'mixed',
      spec: 'otherwise',
      principle: [],
      basis: 'structural',
      principleText: 'plan §6.4. Reached only through a contradiction or a mixed input',
      fixtures: ['V3/semantic/personality/moon-in-lagna-1'],
    },
  ],
};
