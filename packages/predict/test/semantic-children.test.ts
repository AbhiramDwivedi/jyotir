/**
 * Semantic fixtures for children (decision-tables.md section 16.4 and the children share of
 * 16.6), through the real table, the real rules and the real DomainSpec. Table-level fixtures
 * give the input verdicts directly (schematic); the worked example C2 and the counting fixtures
 * run real position charts; the D7 time-sensitivity runs a two-segment D7 chart (owner O8).
 */
import { describe, expect, it } from 'vitest';
import type { FamilyState } from '@jyotir/engine';
import { CHILDREN_TABLE } from '../src/decision/tables/children.js';
import { CHILDREN } from '../src/domain/specs/children.js';
import { RULES, countedUnderKey, decide, evaluateDomain, validateTable } from '../src/index.js';
import type { DomainEvaluation } from '../src/index.js';
import { SIGN, chart } from './helpers.js';
import type { ChartSpec } from './helpers.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

/** The first element of a list the test has just checked is not empty. */
const only = <T>(xs: readonly T[]): T => {
  const [x] = xs;
  if (x === undefined) throw new Error('empty list');
  return x;
};

const S = (s: string): FamilyState =>
  ({ f: 'favourable', c: 'challenging', m: 'mixed', n: 'n/a', i: 'insufficient' })[
    s
  ] as FamilyState;
/** "nffm" -> B=n/a, L=f, K=f, N=mixed. */
const ctx = (code: string, lagnaAvailable = true) => ({
  lagnaAvailable,
  inputs: { B: S(code[0] ?? ''), L: S(code[1] ?? ''), K: S(code[2] ?? ''), N: S(code[3] ?? '') },
});
const rowOf = (code: string, lagna = true): string => {
  const d = decide(CHILDREN_TABLE, ctx(code, lagna));
  if (!d.ok) throw new Error('no decision');
  return d.value.row.id;
};

// [fixture id, inputs BLKN, lagna known, row asserted] (section 16.4)
const TABLE_FIXTURES: readonly (readonly [string, string, boolean, string])[] = [
  ['unknown-time-1', 'nffn', false, 'CHI-00'],
  ['known-time-silent-1', 'nnnn', true, 'CHI-97'],
  ['unknown-time-insufficient-1', 'nnni', false, 'CHI-00'],
  ['insufficient-d7-1', 'nffi', true, 'CHI-01'],
  ['d7-silent-1', 'nffn', true, 'CHI-02'],
  ['insufficient-bhava-1', 'innn', true, 'CHI-01'],
  ['example-c2', 'nfff', true, 'CHI-02'],
  ['example-c2-contrast', 'ncff', true, 'CHI-99'],
  ['d7-mixed-1', 'nffm', true, 'CHI-02'],
  ['both-challenging-1', 'nccn', true, 'CHI-03'],
  ['b-blocks-1', 'fccn', true, 'CHI-99'],
  ['both-challenging-d7-mixed-1', 'nccm', true, 'CHI-03'],
  ['lord-and-d7-1', 'nfnf', true, 'CHI-04'],
  ['bhava-and-d7-1', 'fnnf', true, 'CHI-98'],
  ['lord-bhava-d7-1', 'ffnf', true, 'CHI-04'],
  ['lord-and-d7-challenging-1', 'ncnc', true, 'CHI-05'],
  ['lord-and-d7-challenging-b-1', 'fcnc', true, 'CHI-99'],
  ['d7-only-challenging-1', 'nnnc', true, 'CHI-98c'],
  ['all-silent-1', 'nnnn', true, 'CHI-97'],
  ['karaka-only-1', 'nnfn', true, 'CHI-98'],
  ['d7-mixed-only-1', 'nnnm', true, 'CHI-99'],
  ['lean-1', 'fnnn', true, 'CHI-98'],
  ['lean-d7-mixed-1', 'fnnm', true, 'CHI-99'],
  ['lord-and-bhava-1', 'ffnn', true, 'CHI-98'],
  ['lean-challenging-1', 'nncn', true, 'CHI-98c'],
  ['lean-challenging-against-1', 'fncn', true, 'CHI-99'],
  ['lord-only-challenging-1', 'ncnn', true, 'CHI-98c'],
  ['contradiction-1', 'nfcn', true, 'CHI-99'],
  ['d7-mixed-not-contradiction-1', 'nffm', true, 'CHI-02'],
  ['d7-against-1', 'nffc', true, 'CHI-99'],
];

describe('children decision rows (16.4), through the real table', () => {
  it.each(TABLE_FIXTURES.map((f) => [f[0], f] as const))('V3/semantic/children/%s', (_n, f) => {
    expect(rowOf(f[1], f[2])).toBe(f[3]);
  });
  it('every row of the table is reached by some fixture', () => {
    const reached = new Set(TABLE_FIXTURES.map((f) => f[3]));
    for (const r of CHILDREN_TABLE.rows) expect(reached, r.id).toContain(r.id);
  });
  it('every row names fixtures that exist', () => {
    const ids = new Set(TABLE_FIXTURES.map((f) => `V3/semantic/children/${f[0]}`));
    for (const r of CHILDREN_TABLE.rows) for (const f of r.fixtures) expect(ids, f).toContain(f);
  });
  it('CHI-03 and CHI-05 are states, not wordings: both are challenging', () => {
    const state = (code: string) => {
      const d = decide(CHILDREN_TABLE, ctx(code));
      return d.ok ? d.value.state : undefined;
    };
    expect(state('nccn')).toBe('challenging');
    expect(state('ncnc')).toBe('challenging');
  });
});

describe('V3/semantic/supports-only/validator-1 (D6) for children', () => {
  it('reports no uncovered or unreachable row and no insufficient leak', () => {
    const r = validateTable(CHILDREN_TABLE);
    expect(r.uncovered).toEqual([]);
    expect(r.unreachable).toEqual([]);
    expect(r.insufficientLeaks).toEqual([]);
    expect(r.mixedWithoutContradiction).toEqual([]);
    expect(r.asymmetric).toEqual([]);
  });
  it('B is declared supports-only', () => {
    expect(CHILDREN_TABLE.inputs.B).toMatchObject({ directions: 'supports-only' });
  });
});

// ------------------------------------------------------------------ real charts

const QUIET: PositionSpec['planets'] = {
  Sun: 'Taurus 15',
  Moon: 'Libra 20',
  Mars: 'Virgo 10',
  Mercury: 'Pisces 5',
  Jupiter: 'Leo 10',
  Venus: 'Aries 10',
  Saturn: 'Libra 10',
  Rahu: 'Capricorn 5',
};
function evaluate(spec: PositionSpec): DomainEvaluation {
  const r = evaluateDomain(CHILDREN, RULES, positionsChart(spec));
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}

describe('V3/semantic/children/example-c2 (section 14.4), real positions', () => {
  const C2: PositionSpec = {
    lagna: 'Cancer 10',
    planets: {
      Sun: 'Pisces 10',
      Moon: 'Cancer 20',
      Mars: 'Capricorn 15',
      Mercury: 'Pisces 25',
      Jupiter: 'Sagittarius 20',
      Venus: 'Aries 10',
      Saturn: 'Libra 10',
      Rahu: 'Gemini 5',
    },
  };
  it('L, K and N favourable, B n/a: CHI-02', () => {
    const e = evaluate(C2);
    expect(e.stated.inputs).toEqual({
      B: 'n/a',
      L: 'favourable',
      K: 'favourable',
      N: 'favourable',
    });
    expect(e.stated.decisionRow).toBe('CHI-02');
    expect(e.stated.state).toBe('favourable');
  });
  it('contrast: Mars in Cancer (debilitated) makes L challenging: CHI-99', () => {
    const e = evaluate({ ...C2, planets: { ...C2.planets, Mars: 'Cancer 15' } });
    expect(e.stated.inputs.L).toBe('challenging');
    expect(e.stated.inputs.K).toBe('favourable');
    expect(e.stated.decisionRow).toBe('CHI-99');
  });
});

describe('unknown birth time gives CHI-00 (insufficient)', () => {
  it('a chart without a lagna', () => {
    const e = evaluate({ lagna: null, planets: QUIET });
    expect(e.stated.decisionRow).toBe('CHI-00');
    expect(e.stated.state).toBe('insufficient');
  });
});

describe('V3/semantic/counting (children share of section 16.6)', () => {
  const find = (e: DomainEvaluation, family: string) => {
    const v = e.stated.families.find((x) => x.family === family && x.frame === 'lagna');
    if (!v) throw new Error(`no ${family} verdict`);
    return v;
  };
  it('lord-in-own-house-1 (O1): Capricorn lagna, Venus alone in Taurus; B moves under L', () => {
    const e = evaluate({
      lagna: 'Capricorn 10',
      planets: {
        Sun: 'Aquarius 15',
        Moon: 'Cancer 20',
        Mars: 'Sagittarius 10',
        Mercury: 'Pisces 5',
        Jupiter: 'Leo 10',
        Venus: 'Taurus 15',
        Saturn: 'Libra 10',
        Rahu: 'Gemini 5',
      },
    });
    const l = find(e, 'bhavesh');
    const kinds = l.because.map((m) => m.ruleId);
    expect(kinds).toContain('children.bhavesh.5th-lord-in-5th-kendra-or-trikona');
    expect(kinds).toContain('children.bhavesh.5th-lord-own-or-exalted');
    const b = find(e, 'bhava');
    expect(b.state).toBe('n/a');
    const moved = b.countedUnder ?? [];
    expect(moved.map((m) => m.ruleId)).toEqual(['children.bhava.benefic-in-5th']);
    const by = e.stated.countedUnderBy.get(countedUnderKey(only(moved)));
    expect(by?.family).toBe('bhavesh');
    expect(by?.match.ruleId).toBe('children.bhavesh.5th-lord-in-5th-kendra-or-trikona');
  });
  it('karaka-over-bhava-1 (O2): Aquarius lagna, Jupiter in Aquarius, Venus in Gemini; B moves under K', () => {
    const e = evaluate({
      lagna: 'Aquarius 10',
      planets: {
        Sun: 'Scorpio 15',
        Moon: 'Sagittarius 20',
        Mars: 'Virgo 10',
        Mercury: 'Pisces 5',
        Jupiter: 'Aquarius 15',
        Venus: 'Gemini 10',
        Saturn: 'Capricorn 10',
        Rahu: 'Cancer 5',
      },
    });
    const b = find(e, 'bhava');
    const moved = b.countedUnder ?? [];
    expect(moved.map((m) => m.ruleId)).toEqual(['children.bhava.benefic-in-5th']);
    expect(moved[0]?.baseFacts[0]?.graha).toBe('Venus');
    const by = e.stated.countedUnderBy.get(countedUnderKey(only(moved)));
    expect(by?.family).toBe('karaka');
    expect(by?.match.ruleId).toBe('children.karaka.benefic-in-5th-from-jupiter');
  });
});

describe('V3/semantic/periods/children-wording-1 (D5)', () => {
  it('the period lines say only that children matters come to the fore', async () => {
    const { catalog, render } = await import('../src/index.js');
    const cat = catalog('en');
    const w = render(cat, 'timing.children.window', {
      level: 'MD',
      lord: 'Mars',
      parent: 'none',
      parentName: '',
      single: 'no',
      start: '1990',
      end: '2000',
      direction: 'supports',
      approx: 'yes',
    }).text;
    expect(w).toMatch(/children's matters come to the fore/);
    expect(w).not.toMatch(/birth|conceive|conception|pregnan|arrival|\bage\b/i);
  });
});

describe('D7 as the varga input N (owner O8, O10)', () => {
  const W: readonly [string, string] = ['2000-01-01T05:00:00Z', '2000-01-01T07:00:00Z'];
  const MID = '2000-01-01T06:00:00Z';
  // D7 lagna Aries: the D7 5th is Leo, Sun's sign, Sun in it (own sign: a dignified 5th lord).
  // D7 lagna Taurus: the D7 5th is Virgo, Mercury's sign; the Sun is not there.
  const C: ChartSpec = {
    lagna: SIGN.Cancer,
    window: W,
    planets: { Sun: { sign: SIGN.Taurus, dignity: 'neutral' } },
    d7: [
      {
        from: W[0],
        to: MID,
        value: { lagna: SIGN.Aries, signs: { Sun: SIGN.Leo, Jupiter: SIGN.Cancer } },
      },
      {
        from: MID,
        to: W[1],
        value: { lagna: SIGN.Taurus, signs: { Sun: SIGN.Leo, Jupiter: SIGN.Gemini } },
      },
    ],
  };
  const run = (c: ChartSpec) => {
    const r = evaluateDomain(CHILDREN, RULES, chart(c));
    if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
    return r.value;
  };
  it('N is time-sensitive, never insufficient (CHI-01 does not fire for N)', () => {
    const e = run(C);
    expect(e.segments.length).toBe(2);
    expect(e.timeSensitiveInputs).toContain('N');
    for (const s of e.segments) expect(s.value.inputs.N).not.toBe('insufficient');
    const ns = e.segments.map((s) => s.value.inputs.N);
    expect(ns[0]).toBe('favourable');
    expect(ns[1]).not.toBe(ns[0]);
  });
  it('a steady D7 is not flagged', () => {
    const e = run({ ...C, d7: [{ from: W[0], to: W[1], value: { lagna: SIGN.Aries } }] });
    expect(e.timeSensitiveInputs).not.toContain('N');
  });
  it('label.timeSensitiveInput.children is supplied', async () => {
    const { catalog } = await import('../src/index.js');
    expect(catalog('en').entries.has('label.timeSensitiveInput.children')).toBe(true);
  });
  it('N reads the D7 5th, its lord and Jupiter in D7 (O10): Jupiter exalted in D7 is favourable', () => {
    const e = run({
      lagna: SIGN.Cancer,
      window: W,
      planets: {},
      d7: [{ from: W[0], to: W[1], value: { lagna: SIGN.Aries, signs: { Jupiter: SIGN.Cancer } } }],
    });
    expect(e.stated.inputs.N).toBe('favourable');
  });
  it('O9: only occupants count for the 5th from Jupiter; Jupiter itself is no base fact', () => {
    const e = evaluate({ lagna: 'Cancer 10', planets: { ...QUIET, Venus: 'Sagittarius 10' } });
    const k = e.stated.families.find((x) => x.family === 'karaka' && x.frame === 'lagna');
    const m = k?.because.find((x) => x.ruleId === 'children.karaka.benefic-in-5th-from-jupiter');
    expect(m?.baseFacts.map((b) => b.graha)).toEqual(['Venus']);
  });
  it('O16: no rule makes the 5th lord in a dusthana an affliction', () => {
    expect(RULES.filter((r) => r.domain === 'children').map((r) => r.id)).not.toContain(
      expect.stringMatching(/dusthana/),
    );
  });
});
