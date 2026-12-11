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
import { NORTH_INDIAN_V1 } from '@jyotir/engine';
import type { IsoDate } from '@jyotir/engine';
import {
  RULES,
  buildReport,
  catalog,
  countedUnderKey,
  decide,
  evaluateDomain,
  render,
  renderImpact,
  validateTable,
} from '../src/index.js';
import type { DomainEvaluation } from '../src/index.js';
import { SIGN, chart } from './helpers.js';
import { childrenProblems } from './lint-children.js';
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
  ['example-c2-contrast', 'ncff', true, 'CHI-96c'],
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
  ['lean-d7-mixed-1', 'fnnm', true, 'CHI-96'],
  ['lord-and-bhava-1', 'ffnn', true, 'CHI-98'],
  ['lean-challenging-1', 'nncn', true, 'CHI-98c'],
  ['lean-challenging-against-1', 'fncn', true, 'CHI-96'],
  ['lord-only-challenging-1', 'ncnn', true, 'CHI-98c'],
  ['contradiction-1', 'fcnn', true, 'CHI-99'],
  ['d7-mixed-not-contradiction-1', 'nffm', true, 'CHI-02'],
  ['d7-against-1', 'nffc', true, 'CHI-96'],
  ['house-leads-1', 'ffcn', true, 'CHI-96'],
  ['house-leads-split-1', 'fccn', true, 'CHI-99'],
  ['house-leads-d7-mixed-1', 'nfnm', true, 'CHI-96'],
  ['house-leads-challenging-1', 'ccfn', true, 'CHI-96c'],
  ['house-leads-challenging-split-1', 'cffn', true, 'CHI-99'],
  ['house-leads-challenging-d7-mixed-1', 'ncnm', true, 'CHI-96c'],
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
  it('V3/semantic/children/lean-challenging-1 is worded "may need patience" (section 14.3)', () => {
    const cat = catalog('en');
    const args = { gender: 'unspecified', clauses: 'Jupiter is under strain' };
    const text = render(cat, 'row.CHI-98c', args).text;
    expect(text).toMatch(/may need patience/);
    expect(`${text} ${renderImpact(cat, 'row.CHI-98c', args).text}`).not.toMatch(/delay|effort/i);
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
    // The Moon (lord of Cancer) in Gemini, the 12th, and Saturn (lord of Capricorn) in Leo, the
    // 2nd from the lagna and the 3rd from the Moon: neither in a kendra, so the debilitation is
    // not cancelled (PD 7.26). With C2's Moon in Cancer, the 1st, it would be.
    const e = evaluate({
      ...C2,
      planets: { ...C2.planets, Mars: 'Cancer 15', Moon: 'Gemini 20', Saturn: 'Leo 10' },
    });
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
  it('the 5th-from-Jupiter rules read no lagna, yet CHI-00 still decides without one', () => {
    // Jupiter in Leo: the 5th sign from it is Sagittarius, where Venus (benefic) and Mars
    // (malefic) sit. The count is from Jupiter (section 14.2), so K has matches without a lagna,
    // as marriage's 7th from Venus does; the row is still CHI-00.
    const e = evaluate({
      lagna: null,
      planets: { ...QUIET, Venus: 'Sagittarius 12', Mars: 'Sagittarius 10' },
    });
    const k = e.stated.families.find((x) => x.family === 'karaka' && x.frame === 'lagna');
    expect(k?.because.map((m) => m.ruleId).sort()).toEqual([
      'children.karaka.benefic-in-5th-from-jupiter',
      'children.karaka.malefic-in-5th-from-jupiter',
    ]);
    expect(e.stated.decisionRow).toBe('CHI-00');
    expect(e.stated.state).toBe('insufficient');
  });
  it('without strength facts the 5th lord strength rule is unevaluated: FACT_NOT_COMPUTED (owner O3)', () => {
    const e = evaluate({ lagna: 'Cancer 10', planets: QUIET });
    const u = e.stated.families
      .flatMap((f) => f.unevaluated ?? [])
      .filter((x) => x.ruleId === 'children.strength.5th-lord-strong');
    expect(u.length).toBeGreaterThan(0);
    for (const x of u) expect(x.code).toBe('FACT_NOT_COMPUTED');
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
  it('no-role-to-bhava-2 (O2): Aquarius lagna, Jupiter in Aquarius, Venus in Gemini; K moves under B', () => {
    // Venus is neither the 5th lord (Mercury) nor the karaka, so its placement is stated by the
    // house itself and K's 5th-from-Jupiter reading of it is counted under B (section 2.2 item 2).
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
    expect(find(e, 'bhava').countedUnder).toBeUndefined();
    const moved = find(e, 'karaka').countedUnder ?? [];
    expect(moved.map((m) => m.ruleId)).toEqual(['children.karaka.benefic-in-5th-from-jupiter']);
    expect(moved[0]?.baseFacts[0]?.graha).toBe('Venus');
    const by = e.stated.countedUnderBy.get(countedUnderKey(only(moved)));
    expect(by?.family).toBe('bhava');
    expect(by?.match.ruleId).toBe('children.bhava.benefic-in-5th');
  });
});

describe('section 3.3 item 2 with 2.3(b): Jupiter as both 5th lord and kāraka', () => {
  // Leo lagna: the 5th is Sagittarius, so Jupiter is the 5th lord as well as the kāraka.
  const LEO: PositionSpec = {
    lagna: 'Leo 10',
    planets: {
      Sun: 'Taurus 20',
      Moon: 'Libra 20',
      Mars: 'Scorpio 20',
      Mercury: 'Taurus 5',
      Jupiter: 'Sagittarius 28',
      Venus: 'Aries 10',
      Saturn: 'Libra 10',
      Rahu: 'Taurus 10',
    },
  };
  /** Every vargottama match (an object with a rule id and base facts) in the stated verdicts. */
  const vargottamaIds = (e: DomainEvaluation): string[] => {
    const out: string[] = [];
    const walk = (x: unknown): void => {
      if (Array.isArray(x)) x.forEach(walk);
      else if (x !== null && typeof x === 'object') {
        const o = x as { ruleId?: unknown; baseFacts?: unknown };
        if (typeof o.ruleId === 'string' && o.baseFacts && o.ruleId.endsWith('.vargottama'))
          out.push(o.ruleId);
        Object.values(x).forEach(walk);
      }
    };
    walk(e.stated.families);
    return out;
  };
  const lagnaVerdict = (e: DomainEvaluation, family: string) =>
    only(e.stated.families.filter((f) => f.family === family && f.frame === 'lagna'));

  it('vargottama in its own sign (Sagittarius 28): exactly one match, under L', () => {
    const e = evaluate(LEO);
    expect(vargottamaIds(e)).toEqual(['children.bhavesh.vargottama']);
    expect(lagnaVerdict(e, 'bhavesh').vargottama).toEqual(['Jupiter']);
    expect(lagnaVerdict(e, 'karaka').vargottama ?? []).toEqual([]);
  });

  it('Scorpio lagna, vargottama but debilitated (Capricorn 2): no match, listed under L only', () => {
    const e = evaluate({
      lagna: 'Scorpio 10',
      planets: { ...LEO.planets, Jupiter: 'Capricorn 2' },
    });
    expect(vargottamaIds(e)).toEqual([]);
    expect(lagnaVerdict(e, 'bhavesh').vargottama).toEqual(['Jupiter']);
    expect(lagnaVerdict(e, 'karaka').vargottama ?? []).toEqual([]);
  });

  // decision-tables.md section 16.4, the four named section 3.3 fixtures. Navamsa facts
  // (BJ 1.14): a fixed sign's navamsas start from its 9th sign, a movable sign's from itself.
  // Capricorn lagna: the 5th is Taurus, its lord Venus. Venus at Taurus 15 is in the 5th
  // navamsa of Taurus (13°20'-16°40'), which is Taurus; at Taurus 5, the 2nd, Aquarius.
  // No other graha below is vargottama: Moon Libra 20 -> Aries, Mars Scorpio 20 -> Capricorn,
  // Mercury Aries 5 -> Taurus, Jupiter and Saturn Libra 10 -> Capricorn, Rahu Taurus 10 -> Aries.
  const CAPRICORN: PositionSpec = {
    lagna: 'Capricorn 10',
    planets: {
      Sun: 'Aries 20',
      Moon: 'Libra 20',
      Mars: 'Scorpio 20',
      Mercury: 'Aries 5',
      Jupiter: 'Libra 10',
      Venus: 'Taurus 15',
      Saturn: 'Libra 10',
      Rahu: 'Taurus 10',
    },
  };

  describe('V3/semantic/children/vargottama-lord-1 (positive)', () => {
    it('Venus, the 5th lord, vargottama in its own sign: one match under L, none under K', () => {
      const e = evaluate(CAPRICORN);
      expect(vargottamaIds(e)).toEqual(['children.bhavesh.vargottama']);
      expect(lagnaVerdict(e, 'bhavesh').vargottama).toEqual(['Venus']);
      expect(lagnaVerdict(e, 'karaka').vargottama ?? []).toEqual([]);
    });
  });

  describe('V3/semantic/children/vargottama-none-1 (negative)', () => {
    it('Venus at Taurus 5 (Aquarius navamsa): no children vargottama match', () => {
      const e = evaluate({ ...CAPRICORN, planets: { ...CAPRICORN.planets, Venus: 'Taurus 5' } });
      expect(vargottamaIds(e)).toEqual([]);
      expect(lagnaVerdict(e, 'bhavesh').vargottama ?? []).toEqual([]);
    });
  });

  describe('V3/semantic/children/vargottama-jupiter-both-roles-1 (boundary)', () => {
    it('Leo lagna, Jupiter 5th lord and karaka at Sagittarius 28: one match, under L', () => {
      const e = evaluate(LEO);
      expect(vargottamaIds(e)).toEqual(['children.bhavesh.vargottama']);
      expect(lagnaVerdict(e, 'karaka').vargottama ?? []).toEqual([]);
    });
  });

  describe('V3/semantic/children/vargottama-debilitated-1 (boundary)', () => {
    it('Scorpio lagna, Jupiter at Capricorn 2 (debilitated): no match, listed under L only', () => {
      const e = evaluate({
        lagna: 'Scorpio 10',
        planets: { ...LEO.planets, Jupiter: 'Capricorn 2' },
      });
      expect(vargottamaIds(e)).toEqual([]);
      expect(lagnaVerdict(e, 'bhavesh').vargottama).toEqual(['Jupiter']);
      expect(lagnaVerdict(e, 'karaka').vargottama ?? []).toEqual([]);
    });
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
    expect(childrenProblems(w, true)).toEqual([]);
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

describe('the 5th lord with a malefic names the lord, never the lord twice (audit item 1)', () => {
  /**
   * Capricorn lagna: the 5th is Taurus, so Venus is the 5th lord; Saturn and Mars are natural
   * malefics (BPHS 3.11). Venus in Aries with one, then two of them.
   */
  const lines = (extra: Partial<PositionSpec['planets']>): string[] => {
    const r = buildReport(
      positionsChart({
        lagna: 'Capricorn 10',
        planets: {
          Sun: 'Gemini 15',
          Moon: 'Libra 20',
          Mars: 'Virgo 10',
          Mercury: 'Gemini 5',
          Jupiter: 'Leo 10',
          Saturn: 'Libra 10',
          Rahu: 'Cancer 5',
          Venus: 'Aries 10',
          ...extra,
        },
      }),
      NORTH_INDIAN_V1,
      'en',
      { asOf: '2026-10-20' as IsoDate, gender: 'unspecified' },
    );
    if (!r.ok) throw new Error('no report');
    const d = r.value.domains.find((x) => x.domain === 'children');
    return (d?.families ?? [])
      .flatMap((f) => f.lines)
      .filter((l) => l.ruleKey === 'children.bhavesh.5th-lord-with-malefic@1')
      .filter((l) => l.match.frame === 'lagna')
      .map((l) => l.text.text);
  };
  const doubled = /\b([A-Z][a-z]+)( shares a sign with| and|,) \1\b/;
  it('one malefic: the line is about Venus as 5th lord sharing a sign with a malefic', () => {
    const t = only(lines({ Saturn: 'Aries 12' }));
    expect(t).toMatch(
      /^Venus, lord of the fifth house from your lagna, shares a sign with Saturn, a malefic\./,
    );
    expect(t).not.toMatch(doubled);
  });
  it('two malefics, said together: the lord is named once and no planet repeats', () => {
    const t = lines({ Saturn: 'Aries 12', Mars: 'Aries 20' });
    expect(t).toHaveLength(1);
    expect(only(t)).toMatch(
      /^Venus, lord of the fifth house from your lagna, shares its sign with more than one malefic/,
    );
    expect(only(t)).not.toMatch(doubled);
  });
});
