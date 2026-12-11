/** DRAFT table education@0.1.0-draft, transcribed from decision-tables.md section 15.3. Not reviewed. */
import type { DecisionTable } from '../types.js';
import { allIn, and, anyIn, count, isIn, lagnaUnavailable, noneIn, otherwise } from '../types.js';

/**
 * B5 and L4 are supports-only (review-M6a D6): their rules are benefic occupants and aspects, the
 * 10th lord in the 5th, and three 4th-lord placements; no located verse makes either harm learning.
 */
export type EducationInput = 'B5' | 'L5' | 'L4' | 'K';
const ALL = ['B5', 'L5', 'L4', 'K'] as const;
const CORE = ['B5', 'L5', 'L4'] as const;
const HOUSE_SIDE = ['B5', 'L5', 'L4'] as const;

export const EDUCATION_TABLE: DecisionTable<EducationInput> = {
  domain: 'education',
  version: 'education@0.2.0-draft',
  inputs: {
    B5: {
      kind: 'd1',
      family: 'bhava',
      house: 5,
      directions: 'supports-only',
      meaning: 'D1(bhava) for the 5th: benefic occupants and aspects, the 10th lord in the 5th',
    },
    L5: {
      kind: 'd1',
      family: 'bhavesh',
      house: 5,
      meaning: 'D1(bhavesh): the 5th lord (the primary house; BPHS 11.6)',
    },
    L4: {
      kind: 'd1',
      family: 'bhavesh',
      house: 4,
      directions: 'supports-only',
      meaning: 'D1(bhavesh): the 4th lord (BPHS 24.37, 24.40, 24.43)',
    },
    K: {
      kind: 'd1',
      family: 'karaka',
      meaning: 'D1(karaka): Jupiter and Mercury, each judged on its own and combined by 2.4',
    },
  },
  rows: [
    {
      id: 'EDU-00',
      when: lagnaUnavailable,
      state: 'insufficient',
      spec: 'lagna frame unavailable',
      principle: ['BPHS 11.6'],
      basis: 'classical',
      principleText: '11.6',
      fixtures: [
        'V3/semantic/education/unknown-time-1',
        'V3/semantic/education/known-time-silent-1',
        'V3/semantic/education/unknown-time-insufficient-1',
      ],
    },
    {
      id: 'EDU-01',
      when: anyIn(ALL, 'insufficient'),
      state: 'insufficient',
      spec: 'any of B5, L5, L4, K is `insufficient`',
      principle: [],
      basis: 'structural',
      principleText: 'plan §6.4',
      fixtures: [
        'V3/semantic/education/insufficient-1',
        'V3/semantic/education/karaka-favourable-1',
        'V3/semantic/education/insufficient-b5-1',
      ],
    },
    {
      id: 'EDU-02',
      when: and(
        isIn('L5', 'favourable'),
        isIn('B5', 'favourable', 'n/a'),
        isIn('L4', 'favourable', 'n/a'),
        isIn('K', 'favourable', 'mixed', 'n/a'),
        count(['B5', 'L4', 'K'], ['favourable'], 1),
      ),
      state: 'favourable',
      spec: 'L5 = favourable **and** B5 ∈ {favourable, n/a} **and** L4 ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} **and** at least one of {B5, L4, K} = favourable',
      principle: ['BPHS 11.6', 'BPHS 24.49a', 'BPHS 24.52', 'BPHS 24.57', 'BPHS 24.59'],
      basis: 'classical',
      principleText:
        '11.6, 24.49a, 24.52, 24.57, 24.59. The 5th lord leads and a second input confirms; a mixed K does not block (§5); a challenging K blocks (→ EDU-96). L5 alone gives EDU-98',
      fixtures: [
        'V3/semantic/education/example-e1',
        'V3/semantic/education/example-e1-contrast',
        'V3/semantic/education/lord-and-fourth-1',
        'V3/semantic/education/own-house-lord-1',
      ],
    },
    {
      id: 'EDU-03',
      when: and(
        isIn('L5', 'challenging'),
        isIn('B5', 'n/a'),
        isIn('L4', 'n/a'),
        isIn('K', 'challenging'),
      ),
      state: 'challenging',
      spec: 'L5 = challenging **and** B5 = n/a **and** L4 = n/a **and** K = challenging',
      principle: ['BPHS 11.15-16'],
      basis: 'editorial',
      principleText:
        'Mirror of EDU-02, 11.15-16. **Editorial asymmetry**: B5 and L4 are supports-only, so only K can confirm, and a favourable B5 or L4 blocks the row. K confirms the lord here; it does not decide',
      fixtures: [
        'V3/semantic/education/lord-challenging-1',
        'V3/semantic/education/lord-challenging-b5-1',
        'V3/semantic/education/lord-alone-challenging-1',
      ],
    },
    {
      id: 'EDU-04',
      when: and(
        isIn('L5', 'n/a'),
        isIn('L4', 'favourable'),
        isIn('K', 'favourable'),
        isIn('B5', 'favourable', 'n/a'),
      ),
      state: 'favourable',
      spec: 'L5 = n/a **and** L4 = favourable **and** K = favourable **and** B5 ∈ {favourable, n/a}',
      principle: ['BPHS 24.37', 'BPHS 24.40', 'BPHS 24.43', 'BPHS 3.13', 'PD 15.15'],
      basis: 'editorial',
      principleText:
        '24.37, 24.40, 24.43 with 3.13 (or PD 15.15). The 4th lord supplies the house evidence and K confirms it. **Editorial asymmetry**: no mirror row, because L4 is supports-only',
      fixtures: [
        'V3/semantic/education/fourth-lord-1',
        'V3/semantic/education/fourth-lord-mixed-karaka-1',
        'V3/semantic/education/fourth-lord-b5-1',
      ],
    },
    {
      id: 'EDU-96',
      when: and(
        anyIn(CORE, 'favourable'),
        noneIn(CORE, 'challenging', 'mixed'),
        isIn('K', 'challenging'),
      ),
      state: 'leans-favourable',
      spec: 'at least one of {B5, L5, L4} = favourable **and** none of B5, L5, L4 is challenging or mixed **and** K = challenging',
      principle: [],
      basis: 'editorial',
      principleText:
        '**Editorial** (§2.4): the house and its lord lead. The kāraka confirms or blocks a full row but never turns a one-sided house side into mixed, so the reading leans the way of the house side. A mixed K is already a lean (EDU-98, O7)',
      fixtures: [
        'V3/semantic/education/house-leads-1',
        'V3/semantic/education/house-leads-split-1',
        'V3/semantic/education/house-leads-mixed-karaka-1',
      ],
    },
    {
      id: 'EDU-96c',
      when: and(
        anyIn(CORE, 'challenging'),
        noneIn(CORE, 'favourable', 'mixed'),
        isIn('K', 'favourable'),
      ),
      state: 'leans-challenging',
      spec: 'at least one of {B5, L5, L4} = challenging **and** none of B5, L5, L4 is favourable or mixed **and** K = favourable',
      principle: [],
      basis: 'editorial',
      principleText: 'Mirror of EDU-96 (editorial)',
      fixtures: [
        'V3/semantic/education/house-leads-challenging-1',
        'V3/semantic/education/house-leads-challenging-split-1',
        'V3/semantic/education/house-leads-challenging-mixed-karaka-1',
      ],
    },
    {
      id: 'EDU-97',
      when: allIn(ALL, 'n/a'),
      state: 'no-indication',
      spec: 'B5, L5, L4, K all `n/a`',
      principle: [],
      basis: 'structural',
      principleText: '§1.1',
      fixtures: [
        'V3/semantic/education/all-silent-1',
        'V3/semantic/education/karaka-only-1',
        'V3/semantic/education/karaka-only-challenging-1',
      ],
    },
    {
      id: 'EDU-98',
      when: and(
        noneIn(HOUSE_SIDE, 'challenging', 'mixed'),
        isIn('K', 'favourable', 'mixed', 'n/a'),
        anyIn(ALL, 'favourable'),
      ),
      state: 'leans-favourable',
      spec: 'none of B5, L5, L4 is challenging or mixed **and** K ≠ challenging **and** at least one input is favourable',
      principle: [],
      basis: 'structural',
      principleText: '§1.1. K alone may give a lean (D2); a mixed K does not stop it (O7)',
      fixtures: [
        'V3/semantic/education/lean-1',
        'V3/semantic/education/lean-against-1',
        'V3/semantic/education/lord-alone-1',
      ],
    },
    {
      id: 'EDU-98c',
      when: and(
        noneIn(HOUSE_SIDE, 'favourable', 'mixed'),
        isIn('K', 'challenging', 'mixed', 'n/a'),
        anyIn(ALL, 'challenging'),
      ),
      state: 'leans-challenging',
      spec: 'none of B5, L5, L4 is favourable or mixed **and** K ≠ favourable **and** at least one input is challenging',
      principle: [],
      basis: 'structural',
      principleText: 'Mirror of EDU-98. Only L5 and K can be challenging',
      fixtures: [
        'V3/semantic/education/lean-challenging-1',
        'V3/semantic/education/lean-challenging-b5-1',
        'V3/semantic/education/lean-challenging-mixed-karaka-1',
      ],
    },
    {
      id: 'EDU-99',
      when: otherwise,
      state: 'mixed',
      spec: 'otherwise',
      principle: [],
      basis: 'structural',
      principleText:
        'plan §6.4. K against a one-sided house side gives a lean instead (EDU-96, EDU-96c)',
      fixtures: [
        'V3/semantic/education/karaka-against-1',
        'V3/semantic/education/mixed-karaka-not-contradiction-1',
        'V3/semantic/education/lords-disagree-1',
      ],
    },
  ],
};
