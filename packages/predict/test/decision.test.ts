/** Decision tables: transcription, validator findings, first-match semantics, properties. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { DecisionTable, FamilyState, TableContext } from '../src/index.js';
import { CAREER_TABLE } from '../src/decision/tables/career.js';
import { CHILDREN_TABLE } from '../src/decision/tables/children.js';
import { SPEC, tableAfter } from './spec-text.js';
import {
  FAMILY_STATES,
  HEALTH_TABLE,
  MARRIAGE_TABLE,
  PERSONALITY_TABLE,
  WEALTH_TABLE,
  allContexts,
  decide,
  validateTable,
} from '../src/index.js';
import { EDUCATION_TABLE } from '../src/decision/tables/education.js';

const S = (s: string): FamilyState =>
  ({ f: 'favourable', c: 'challenging', m: 'mixed', n: 'n/a', i: 'insufficient' })[
    s
  ] as FamilyState;
/** "fcnm" -> B=f, L=c, K=n, N=m. */
const mar = (code: string, lagnaAvailable = true): TableContext<'B' | 'L' | 'K' | 'N'> => ({
  lagnaAvailable,
  inputs: { B: S(code[0] ?? ''), L: S(code[1] ?? ''), K: S(code[2] ?? ''), N: S(code[3] ?? '') },
});
const per = (code: string, lagnaAvailable = true): TableContext<'B' | 'L' | 'K'> => ({
  lagnaAvailable,
  inputs: { B: S(code[0] ?? ''), L: S(code[1] ?? ''), K: S(code[2] ?? '') },
});
const marRow = (code: string, lagna = true) => {
  const r = decide(MARRIAGE_TABLE, mar(code, lagna));
  if (!r.ok) throw new Error(r.diagnostics[0].message);
  return r.value.row.id;
};
const perRow = (code: string, lagna = true) => {
  const r = decide(PERSONALITY_TABLE, per(code, lagna));
  if (!r.ok) throw new Error(r.diagnostics[0].message);
  return r.value.row.id;
};

describe('transcription: row ids, order and states as in decision-tables.md 6.3 / 7.3', () => {
  it('marriage', () => {
    expect(MARRIAGE_TABLE.rows.map((r) => `${r.id}:${r.state}`)).toEqual([
      'MAR-00:insufficient',
      'MAR-01:insufficient',
      'MAR-02:favourable',
      'MAR-03:challenging',
      'MAR-04:challenging',
      'MAR-05:favourable',
      'MAR-97:no-indication',
      'MAR-98:leans-favourable',
      'MAR-98c:leans-challenging',
      'MAR-99:mixed',
    ]);
  });
  it('personality (PER-04 retired in 0.2.0)', () => {
    expect(PERSONALITY_TABLE.rows.map((r) => `${r.id}:${r.state}`)).toEqual([
      'PER-00:insufficient',
      'PER-01:insufficient',
      'PER-02:favourable',
      'PER-03:challenging',
      'PER-97:no-indication',
      'PER-98:leans-favourable',
      'PER-98c:leans-challenging',
      'PER-99:mixed',
    ]);
  });
});

describe('transcription against the spec text', () => {
  const cases = [
    ['### 6.3 Rows', MARRIAGE_TABLE],
    ['### 7.3 Rows', PERSONALITY_TABLE],
  ] as const;
  it.each(cases)('%s: ids, states, condition and principle cells verbatim', (heading, table) => {
    const rows = tableAfter(heading);
    // A state cell may add the reader wording ('challenging, worded "..."'); the state is the word before it.
    expect(table.rows.map((r) => [r.id, r.spec, r.state, r.principleText])).toEqual(
      rows.map(([id, cond, state, principle]) => [
        id,
        cond,
        state?.replace(/, worded ".*"$/, ''),
        principle,
      ]),
    );
  });

  it.each(cases)('%s: every cited verse appears in the row text', (_h, table) => {
    for (const r of table.rows)
      for (const ref of r.principle) {
        const num = ref.replace(/^(BPHS|BJ) /, '');
        expect(r.principleText, `${r.id} ${ref}`).toContain(num);
      }
  });

  it.each(cases)('%s: basis label follows the row text', (_h, table) => {
    const structuralStates = new Set([
      'no-indication',
      'leans-favourable',
      'leans-challenging',
      'mixed',
    ]);
    for (const r of table.rows) {
      const expected = /editorial/i.test(r.principleText)
        ? 'editorial'
        : structuralStates.has(r.state) || r.principleText.startsWith('plan §6.4')
          ? 'structural'
          : 'classical';
      expect(r.basis, r.id).toBe(expected);
      if (r.basis === 'classical') expect(r.principle.length, r.id).toBeGreaterThan(0);
    }
  });

  it.each(cases)('%s: every fixture id is one of section 8 or section 16', (_h, table) => {
    const named = new Set(
      tableAfter('## 8. Semantic fixtures').map(([id]) => (id ?? '').replace(/`/g, '')),
    );
    const section16 = SPEC.slice(SPEC.indexOf('## 16. Semantic fixtures'));
    for (const m of section16.matchAll(/`(V3\/semantic\/[^`]+)`/g)) named.add(m[1] ?? '');
    for (const r of table.rows)
      for (const f of r.fixtures) expect(named, `${r.id} ${f}`).toContain(f);
  });
});

/** The M6a tables: [rows heading, table, fixtures heading] (decision-tables.md sections 11-16). */
const M6A: readonly (readonly [string, DecisionTable<string>, string])[] = [
  ['### 11.3 Rows', CAREER_TABLE, '### 16.1 Career'],
  ['### 14.3 Rows', CHILDREN_TABLE, '### 16.4 Children'],
  ['### 15.3 Rows', EDUCATION_TABLE, '### 16.5 Education'],
];

/**
 * Rows whose spec principle cell is known to be short of the row's label: CHI-05's cell (section
 * 14.3) is a mirror of the editorial CHI-04 worded "delay or effort" (16.7), but states neither the
 * editorial label nor 16.7. The table keeps basis editorial and the 16.7 cite; drop the entry once
 * the spec cell is fixed.
 */
const SPEC_CELL_GAPS = new Set(['CHI-05']);

describe('M6a tables against the spec text', () => {
  it.each(M6A)('%s: ids, states, condition and principle cells verbatim', (heading, table) => {
    const rows = tableAfter(heading);
    // A state cell may add the reader wording ('challenging, worded "..."'); the state is the word before it.
    expect(table.rows.map((r) => [r.id, r.spec, r.state, r.principleText])).toEqual(
      rows.map(([id, cond, state, principle]) => [
        id,
        cond,
        state?.replace(/, worded ".*"$/, ''),
        principle,
      ]),
    );
  });

  it.each(M6A)('%s: every cited verse appears in the row text', (_h, table) => {
    for (const r of table.rows.filter((row) => !SPEC_CELL_GAPS.has(row.id)))
      for (const ref of r.principle) {
        const num = ref.replace(/^(BPHS|BJ|PD) /, '');
        expect(r.principleText, `${r.id} ${ref}`).toContain(num);
      }
  });

  it.each(M6A)('%s: basis label follows the row text', (_h, table) => {
    const structuralStates = new Set([
      'no-indication',
      'leans-favourable',
      'leans-challenging',
      'mixed',
    ]);
    for (const r of table.rows.filter((row) => !SPEC_CELL_GAPS.has(row.id))) {
      const expected = /editorial/i.test(r.principleText)
        ? 'editorial'
        : structuralStates.has(r.state) || r.principleText.startsWith('plan §6.4')
          ? 'structural'
          : 'classical';
      expect(r.basis, r.id).toBe(expected);
      if (r.basis === 'classical') expect(r.principle.length, r.id).toBeGreaterThan(0);
    }
  });

  it.each(M6A)('%s: each row names exactly the fixtures section 16 gives it', (_h, table, fx) => {
    const named = tableAfter(fx).map(([row, id]) => [row, (id ?? '').replace(/`/g, '')] as const);
    for (const r of table.rows)
      expect(r.fixtures, r.id).toEqual(named.filter(([row]) => row === r.id).map(([, id]) => id));
  });
});

/**
 * The M6a tables (sections 12.3 and 13.3). A state cell may add the wording ('challenging,
 * worded "needs care"'); the verdict is the part before the comma. A row whose principle cell
 * is only 'Mirror of X' cites no verse of its own, and a range such as '13.1-2' or '11.15-16'
 * covers every verse in it. The basis-label check above is marriage and personality only: the
 * M6a rows mark editorial choices in other words ('softened', 'Mirror of').
 */
describe('transcription against the spec text (M6a)', () => {
  const cases = [
    ['### 12.3 Rows', '### 16.2 Wealth', WEALTH_TABLE],
    ['### 13.3 Rows', '### 16.3 Health', HEALTH_TABLE],
  ] as const;
  const covers = (text: string, num: string): boolean => {
    if (text.includes(num)) return true;
    const [ch, v] = num.split('.').map(Number);
    return [...text.matchAll(/(\d+)\.(\d+)[a-z]?-(\d+)/g)].some(
      ([, c, a, b]) => Number(c) === ch && Number(a) <= (v ?? 0) && (v ?? 0) <= Number(b),
    );
  };

  it.each(cases)(
    '%s: ids, states, condition and principle cells verbatim',
    (heading, _f, table) => {
      const rows = tableAfter(heading);
      expect(table.rows.map((r) => [r.id, r.spec, r.state, r.principleText])).toEqual(
        rows.map(([id, cond, state, principle]) => [id, cond, state?.split(',')[0], principle]),
      );
    },
  );

  it.each(cases)('%s: every cited verse appears in the row text', (_h, _f, table) => {
    for (const r of table.rows) {
      if (!/\d+\.\d+/.test(r.principleText)) continue;
      for (const ref of r.principle) {
        const num = ref.replace(/^(BPHS|BJ) /, '');
        expect(covers(r.principleText, num), `${r.id} ${ref}`).toBe(true);
      }
    }
  });

  it.each(cases)('%s: every fixture id is listed for its row in section 16', (_h, f, table) => {
    const listed = new Set(
      tableAfter(f).map(([row, id]) => `${row ?? ''} ${(id ?? '').replace(/`/g, '')}`),
    );
    for (const r of table.rows)
      for (const fx of r.fixtures) expect(listed, `${r.id} ${fx}`).toContain(`${r.id} ${fx}`);
  });
});

describe('one case per row (marriage)', () => {
  it.each([
    ['ffff', false, 'MAR-00'],
    ['fffi', true, 'MAR-01'], // V3/semantic/marriage/insufficient-navamsa-1
    ['ffff', true, 'MAR-02'],
    ['fffm', true, 'MAR-02'],
    ['fffn', true, 'MAR-02'],
    ['ccnc', true, 'MAR-03'], // V3/semantic/marriage/two-challenging-silent-1
    ['cccc', true, 'MAR-03'],
    ['cccm', true, 'MAR-04'],
    ['cccn', true, 'MAR-04'],
    ['fnff', true, 'MAR-05'],
    ['nnnn', true, 'MAR-97'], // V3/semantic/marriage/all-silent-1
    ['fnnn', true, 'MAR-98'],
    ['ffnn', true, 'MAR-98'],
    ['cnnn', true, 'MAR-98c'], // V3/semantic/marriage/one-sided-challenging-1
    ['fcfm', true, 'MAR-99'], // V3/semantic/marriage/contradiction-1
    ['fffc', true, 'MAR-99'],
    ['ccfc', true, 'MAR-99'], // 0.1.0 had MAR-03 here; 0.2.0 sends it to MAR-99 (version note)
  ] as const)('%s lagna=%s -> %s', (code, lagna, row) => {
    expect(marRow(code, lagna)).toBe(row);
  });
});

describe('one case per row (personality)', () => {
  it.each([
    ['fff', false, 'PER-00'],
    ['ffi', true, 'PER-01'], // V3/semantic/personality/insufficient-karaka-1
    ['ffm', true, 'PER-02'],
    ['nfn', true, 'PER-02'],
    ['ccm', true, 'PER-03'],
    ['ncn', true, 'PER-03'],
    ['nnn', true, 'PER-97'],
    ['fnn', true, 'PER-98'],
    ['nnf', true, 'PER-98'],
    ['cnn', true, 'PER-98c'],
    ['mff', true, 'PER-99'], // V3/semantic/personality/moon-in-lagna-1: B mixed
    ['ffc', true, 'PER-99'],
  ] as const)('%s lagna=%s -> %s', (code, lagna, row) => {
    expect(perRow(code, lagna)).toBe(row);
  });
});

describe('table validator over every combination', () => {
  const marriage = () => validateTable(MARRIAGE_TABLE);
  const personality = () => validateTable(PERSONALITY_TABLE);

  it('covers 2 x 5^k combinations', () => {
    expect(marriage().combinations).toBe(2 * 5 ** 4);
    expect(personality().combinations).toBe(2 * 5 ** 3);
  });

  it('both draft tables are exhaustive, every row reachable', () => {
    for (const r of [marriage(), personality()]) {
      expect(r.uncovered).toEqual([]);
      expect(r.unreachable).toEqual([]);
    }
  });

  it('section 1.1 / plan 6.4 invariants hold', () => {
    for (const r of [marriage(), personality()]) {
      expect(r.mixedWithoutContradiction).toEqual([]);
      expect(r.insufficientLeaks).toEqual([]);
      expect(r.tailOrderOk).toBe(true);
      expect(r.rowsWithoutBasis).toEqual([]);
    }
  });

  it('section 5 mirror: every favourable outcome has a challenging mirror', () => {
    expect(marriage().asymmetric).toEqual([]);
    expect(personality().asymmetric).toEqual([]);
  });

  it('FINDING: rows with no semantic fixture named in section 8 (section 5 requires >= 1)', () => {
    expect(marriage().rowsWithoutFixture).toEqual(['MAR-04', 'MAR-05', 'MAR-98']);
    expect(personality().rowsWithoutFixture).toEqual([
      'PER-00',
      'PER-02',
      'PER-03',
      'PER-97',
      'PER-98',
      'PER-98c',
    ]);
  });

  it('overlaps are only specific rows ahead of the structural fallbacks (intended shadowing)', () => {
    const structural = new Set([
      'MAR-97',
      'MAR-98',
      'MAR-98c',
      'MAR-99',
      'PER-97',
      'PER-98',
      'PER-98c',
      'PER-99',
    ]);
    const firstTwo = new Set(['MAR-00', 'MAR-01', 'PER-00', 'PER-01']);
    for (const r of [marriage(), personality()])
      for (const o of r.overlaps)
        expect(
          structural.has(o.row) || firstTwo.has(o.shadowedBy),
          `${o.row} shadowed by ${o.shadowedBy}`,
        ).toBe(true);
  });

  it('records the fire counts (reported in the handoff)', () => {
    expect(marriage().firesFor).toMatchSnapshot();
    expect(personality().firesFor).toMatchSnapshot();
    expect(marriage().overlaps).toMatchSnapshot();
    expect(personality().overlaps).toMatchSnapshot();
  });
});

describe('the validator finds defects in a broken table', () => {
  it('reports uncovered combinations, unreachable rows, leaks and asymmetry', () => {
    const broken = {
      ...PERSONALITY_TABLE,
      rows: [
        PERSONALITY_TABLE.rows[2], // PER-02 first: insufficient K can no longer leak (positive list), but no lagna can
        PERSONALITY_TABLE.rows[0],
        { ...PERSONALITY_TABLE.rows[2], id: 'DUP' },
      ],
    } as unknown as typeof PERSONALITY_TABLE;
    const r = validateTable(broken);
    expect(r.uncovered.length).toBeGreaterThan(0);
    expect(r.unreachable).toEqual(['DUP']);
    expect(r.insufficientLeaks.length).toBeGreaterThan(0);
    expect(r.asymmetric.length).toBeGreaterThan(0);
    expect(r.tailOrderOk).toBe(false);
    expect(decide(broken, per('nnn')).ok).toBe(false);
  });

  it('decide fails on a missing input instead of guessing', () => {
    const r = decide(PERSONALITY_TABLE, {
      lagnaAvailable: true,
      inputs: { B: 'n/a', L: 'n/a' } as unknown as Record<'B' | 'L' | 'K', FamilyState>,
    });
    expect(r.ok).toBe(false);
  });

  it('a mixed catch-all reached without contradiction is reported', () => {
    const t = {
      ...PERSONALITY_TABLE,
      rows: [PERSONALITY_TABLE.rows[7]],
    } as unknown as typeof PERSONALITY_TABLE;
    expect(validateTable(t).mixedWithoutContradiction.length).toBeGreaterThan(0);
  });
});

const arbState = fc.constantFrom(...FAMILY_STATES);
describe('properties', () => {
  it('decide is total and deterministic over arbitrary inputs', () => {
    fc.assert(
      fc.property(fc.boolean(), arbState, arbState, arbState, arbState, (lagna, B, L, K, N) => {
        const ctx = { lagnaAvailable: lagna, inputs: { B, L, K, N } };
        const a = decide(MARRIAGE_TABLE, ctx);
        const b = decide(MARRIAGE_TABLE, structuredClone(ctx));
        expect(a.ok).toBe(true);
        expect(b).toEqual(a);
        const p = decide(PERSONALITY_TABLE, { lagnaAvailable: lagna, inputs: { B, L, K } });
        expect(p.ok).toBe(true);
      }),
      { numRuns: 1000 },
    );
  });

  it('enumeration yields every assignment exactly once', () => {
    const seen = new Set<string>();
    for (const c of allContexts(['B', 'L', 'K'])) seen.add(JSON.stringify(c));
    expect(seen.size).toBe(2 * 125);
  });
});
