/**
 * Semantic fixtures for education (decision-tables.md section 16.5 and the education share of
 * 16.6), through the real table, the real rules, the real DomainSpec and the real period-line
 * spec. Table-level fixtures give the input verdicts directly (schematic); the worked example E1
 * and the counting fixtures run real position charts. own-house-lord-1 is schematic: its chart
 * (Mercury in Virgo with the Sun in Aries) cannot occur in the sky, as Mercury never strays more
 * than about 28 degrees from the Sun.
 */
import { describe, expect, it } from 'vitest';
import type { FamilyState, Graha } from '@jyotir/engine';
import { EDUCATION_TABLE } from '../src/decision/tables/education.js';
import { EDUCATION } from '../src/domain/specs/education.js';
import { EDUCATION_TIMING } from '../src/timing/education.js';
import {
  RULES,
  buildReport,
  countedUnderKey,
  decide,
  evaluateDomain,
  periodLines,
  reachableStates,
  validateTable,
} from '../src/index.js';
import type { DomainEvaluation, FamilyVerdict, RuleMatch } from '../src/index.js';
import { SIGN, chart } from './helpers.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

const S = (s: string): FamilyState =>
  ({ f: 'favourable', c: 'challenging', m: 'mixed', n: 'n/a', i: 'insufficient' })[
    s
  ] as FamilyState;
/** "nffm" -> B5=n/a, L5=f, L4=f, K=mixed. */
const ctx = (code: string, lagnaAvailable = true) => ({
  lagnaAvailable,
  inputs: {
    B5: S(code[0] ?? ''),
    L5: S(code[1] ?? ''),
    L4: S(code[2] ?? ''),
    K: S(code[3] ?? ''),
  },
});
const rowOf = (code: string, lagna = true): string => {
  const d = decide(EDUCATION_TABLE, ctx(code, lagna));
  if (!d.ok) throw new Error('no decision');
  return d.value.row.id;
};

// [fixture id, inputs B5 L5 L4 K, lagna known, row asserted] (section 16.5, others n/a)
const TABLE_FIXTURES: readonly (readonly [string, string, boolean, string])[] = [
  ['unknown-time-1', 'nfnf', false, 'EDU-00'],
  ['known-time-silent-1', 'nnnn', true, 'EDU-97'],
  ['unknown-time-insufficient-1', 'nnin', false, 'EDU-00'],
  ['insufficient-1', 'nfni', true, 'EDU-01'],
  ['karaka-favourable-1', 'nfnf', true, 'EDU-02'],
  ['insufficient-b5-1', 'innn', true, 'EDU-01'],
  ['example-e1', 'ffnm', true, 'EDU-02'],
  ['example-e1-contrast', 'ffnc', true, 'EDU-96'],
  ['lord-and-fourth-1', 'nffn', true, 'EDU-02'],
  ['lord-challenging-1', 'ncnc', true, 'EDU-03'],
  ['lord-challenging-b5-1', 'fcnc', true, 'EDU-99'],
  ['lord-alone-challenging-1', 'ncnn', true, 'EDU-98c'],
  ['fourth-lord-1', 'nnff', true, 'EDU-04'],
  ['fourth-lord-mixed-karaka-1', 'nnfm', true, 'EDU-98'],
  ['fourth-lord-b5-1', 'fnff', true, 'EDU-04'],
  ['all-silent-1', 'nnnn', true, 'EDU-97'],
  ['karaka-only-1', 'nnnf', true, 'EDU-98'],
  ['karaka-only-challenging-1', 'nnnc', true, 'EDU-98c'],
  ['lean-1', 'nnfn', true, 'EDU-98'],
  ['lean-against-1', 'nnfc', true, 'EDU-96'],
  ['lord-alone-1', 'nfnn', true, 'EDU-98'],
  ['lean-challenging-1', 'ncnn', true, 'EDU-98c'],
  ['lean-challenging-b5-1', 'fcnn', true, 'EDU-99'],
  ['lean-challenging-mixed-karaka-1', 'ncnm', true, 'EDU-98c'],
  ['karaka-against-1', 'ncfc', true, 'EDU-99'],
  ['house-leads-1', 'nffc', true, 'EDU-96'],
  ['house-leads-split-1', 'ncff', true, 'EDU-99'],
  ['house-leads-mixed-karaka-1', 'nfnm', true, 'EDU-98'],
  ['house-leads-challenging-1', 'ncnf', true, 'EDU-96c'],
  ['house-leads-challenging-split-1', 'fcnf', true, 'EDU-99'],
  ['house-leads-challenging-mixed-karaka-1', 'ncnm', true, 'EDU-98c'],
  ['mixed-karaka-not-contradiction-1', 'ffnm', true, 'EDU-02'],
  ['lords-disagree-1', 'ncfn', true, 'EDU-99'],
];

describe('education decision rows (16.5), through the real table', () => {
  it.each(TABLE_FIXTURES.map((f) => [f[0], f] as const))('V3/semantic/education/%s', (_n, f) => {
    expect(rowOf(f[1], f[2])).toBe(f[3]);
  });
  it('every row of the table is reached by some fixture', () => {
    const reached = new Set(TABLE_FIXTURES.map((f) => f[3]));
    for (const r of EDUCATION_TABLE.rows) expect(reached, r.id).toContain(r.id);
  });
  it('every row names fixtures that exist', () => {
    const ids = new Set([
      ...TABLE_FIXTURES.map((f) => `V3/semantic/education/${f[0]}`),
      'V3/semantic/education/own-house-lord-1',
    ]);
    for (const r of EDUCATION_TABLE.rows) for (const f of r.fixtures) expect(ids, f).toContain(f);
  });
  it('EDU-03 is the state challenging (the wording is the reader text)', () => {
    const d = decide(EDUCATION_TABLE, ctx('ncnc'));
    expect(d.ok && d.value.state).toBe('challenging');
  });
});

describe('V3/semantic/supports-only/validator-1 (D6) for education', () => {
  it('reports no uncovered or unreachable row and no insufficient leak', () => {
    const r = validateTable(EDUCATION_TABLE);
    expect(r.uncovered).toEqual([]);
    expect(r.unreachable).toEqual([]);
    expect(r.insufficientLeaks).toEqual([]);
  });
  it('B5 and L4 are supports-only: favourable, n/a and insufficient only', () => {
    for (const k of ['B5', 'L4'] as const) {
      expect(EDUCATION_TABLE.inputs[k]).toMatchObject({ directions: 'supports-only' });
      expect([...reachableStates(EDUCATION_TABLE.inputs[k])].sort()).toEqual([
        'favourable',
        'insufficient',
        'n/a',
      ]);
    }
  });
});

// ------------------------------------------------------------------ real charts

function evaluate(spec: PositionSpec): DomainEvaluation {
  const r = evaluateDomain(EDUCATION, RULES, positionsChart(spec));
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
function slot(e: DomainEvaluation, family: string, house?: number): FamilyVerdict {
  const v = e.stated.families.find(
    (x) => x.family === family && x.frame === 'lagna' && x.house === house,
  );
  if (!v) throw new Error(`no lagna verdict ${family}@${String(house)}`);
  return v;
}
const grahas = (m: RuleMatch): string => m.baseFacts.map((b) => b.graha).join('+');

/**
 * Example E1 (section 15.4): Libra lagna. Saturn in Capricorn (own sign, the 4th) lords the 4th
 * and the 5th; Venus, a natural benefic, in Aquarius (the 5th); Jupiter in its own Sagittarius;
 * Mercury debilitated in Pisces, 10 degrees from the Sun, so combust. The Moon in Libra merges
 * the Moon frame into the lagna frame.
 */
const E1: PositionSpec = {
  lagna: 'Libra 10',
  planets: {
    Sun: 'Pisces 15',
    Moon: 'Libra 20',
    Mars: 'Aries 10',
    Mercury: 'Pisces 5',
    Jupiter: 'Sagittarius 5',
    Venus: 'Aquarius 15',
    Saturn: 'Capricorn 10',
    Rahu: 'Taurus 10',
  },
};

describe('V3/semantic/education/example-e1 (section 15.4), real positions', () => {
  it('B5 and L5 favourable, L4 n/a, K mixed: EDU-02', () => {
    const e = evaluate(E1);
    expect(e.stated.inputs).toEqual({ B5: 'favourable', L5: 'favourable', L4: 'n/a', K: 'mixed' });
    expect(e.stated.decisionRow).toBe('EDU-02');
    expect(e.stated.state).toBe('favourable');
  });
  it('L5 cites 24.52 (the 5th lord in the 4th) and the own-sign rule on Saturn', () => {
    const l5 = slot(evaluate(E1), 'bhavesh', 5);
    const ids = l5.because.map((m) => m.ruleId);
    expect(ids).toContain('education.bhavesh.5th-lord-in-1st-4th-9th-11th');
    expect(ids).toContain('education.bhavesh.5th-lord-own-or-exalted');
    for (const m of l5.because) expect(grahas(m)).toMatch(/^Saturn/);
  });
  it('K: Jupiter in own sign supports, Mercury debilitated and combust afflicts', () => {
    const k = slot(evaluate(E1), 'karaka');
    const by = (g: Graha) => k.because.filter((m) => m.baseFacts[0].graha === g);
    expect(by('Jupiter').map((m) => m.ruleId)).toContain('education.karaka.dignified');
    expect(by('Mercury').map((m) => m.ruleId)).toEqual(
      expect.arrayContaining(['education.karaka.debilitated-or-enemy', 'education.karaka.combust']),
    );
  });
  it('example-e1-contrast: Jupiter at 5 Capricorn (debilitated) makes K challenging: EDU-96', () => {
    const e = evaluate({ ...E1, planets: { ...E1.planets, Jupiter: 'Capricorn 5' } });
    expect(e.stated.inputs.K).toBe('challenging');
    expect(e.stated.inputs.L5).toBe('favourable');
    expect(e.stated.inputs.B5).toBe('favourable');
    expect(e.stated.decisionRow).toBe('EDU-96');
  });
});

describe('V3/semantic/two-house/libra-saturn-1 (section 2.3(a), example E1)', () => {
  it('Saturn as 4th and 5th lord counts under L5; L4 = n/a', () => {
    const e = evaluate(E1);
    const l4 = slot(e, 'bhavesh', 4);
    expect(l4.state).toBe('n/a');
    expect(l4.because).toEqual([]);
    const moved = l4.countedUnder ?? [];
    expect(moved.length).toBeGreaterThan(0);
    expect(moved.map((m) => m.ruleId)).toContain('education.bhavesh.4th-lord-in-1st-4th-7th');
    for (const m of moved) {
      expect(m.baseFacts[0].graha).toBe('Saturn');
      const by = e.stated.countedUnderBy.get(countedUnderKey(m));
      expect(by?.family).toBe('bhavesh');
      expect(by?.house).toBe(5);
    }
  });
});

describe('V3/semantic/counting/virgo-jupiter-1 (section 2.2 item 4)', () => {
  it("Virgo lagna, Jupiter in Virgo: L4's kendra match and K's enemy-sign match both stay", () => {
    const e = evaluate({
      lagna: 'Virgo 10',
      planets: {
        Sun: 'Taurus 15',
        Moon: 'Libra 20',
        Mars: 'Leo 10',
        Mercury: 'Taurus 25',
        Jupiter: 'Virgo 15',
        Venus: 'Aries 10',
        Saturn: 'Libra 10',
        Rahu: 'Gemini 5',
      },
    });
    const l4 = slot(e, 'bhavesh', 4);
    const l4m = l4.because.find((m) => m.ruleId === 'education.bhavesh.4th-lord-in-1st-4th-7th');
    expect(l4m && grahas(l4m)).toBe('Jupiter');
    const k = slot(e, 'karaka');
    const km = k.because.find((m) => m.ruleId === 'education.karaka.debilitated-or-enemy');
    expect(km?.baseFacts[0]?.graha).toBe('Jupiter');
    expect(l4.countedUnder ?? []).toEqual([]);
    expect(k.countedUnder ?? []).toEqual([]);
  });
});

describe('V3/semantic/education/own-house-lord-1 (section 2.2 item 5), schematic', () => {
  // Taurus lagna: the 5th is Virgo, Mercury's own sign. Mercury alone there, the Sun in Aries.
  // Not a possible sky (Mercury and the Sun are at least 120 degrees apart here), so schematic.
  const r = evaluateDomain(
    EDUCATION,
    RULES,
    chart({
      lagna: SIGN.Taurus,
      planets: {
        Mercury: { sign: SIGN.Virgo, dignity: 'exalted' },
        Sun: { sign: SIGN.Aries, dignity: 'exalted' },
      },
    }),
  );
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  const e = r.value;
  it('L5 has the 5th-lord-in-5th placement match on Mercury', () => {
    const m = slot(e, 'bhavesh', 5).because.find(
      (x) => x.ruleId === 'education.bhavesh.5th-lord-in-5th',
    );
    expect(m && grahas(m)).toBe('Mercury');
  });
  it("B5's benefic-in-5th match on Mercury is counted under it, and B5 = n/a", () => {
    const b5 = slot(e, 'bhava', 5);
    expect(b5.state).toBe('n/a');
    const moved = (b5.countedUnder ?? []).filter(
      (m) => m.ruleId === 'education.bhava.benefic-in-5th',
    );
    expect(moved.map((m) => m.baseFacts[0].graha)).toEqual(['Mercury']);
    const by = e.stated.countedUnderBy.get(countedUnderKey(moved[0] as RuleMatch));
    expect(by?.match.ruleId).toBe('education.bhavesh.5th-lord-in-5th');
  });
});

describe('V3/semantic/periods/education-4th-lord-1 (section 15.5)', () => {
  // Aries lagna: the Moon lords the 4th (Cancer) and sits in Libra, the Sun lords the 5th (Leo).
  const ARIES: PositionSpec = {
    lagna: 'Aries 10',
    planets: {
      Sun: 'Gemini 15',
      Moon: 'Libra 20',
      Mars: 'Capricorn 10',
      Mercury: 'Gemini 25',
      Jupiter: 'Pisces 10',
      Venus: 'Taurus 10',
      Saturn: 'Aquarius 10',
      Rahu: 'Virgo 5',
    },
  };
  it('the real spec is the one the domain runs', () => {
    expect(EDUCATION.timing).toBe(EDUCATION_TIMING);
  });
  it("the 4th lord's period does not activate education; the 5th lord's does", () => {
    const t = periodLines(positionsChart(ARIES), EDUCATION_TIMING);
    expect(t.windows.filter((w) => w.period.lord === 'Moon')).toEqual([]);
    const sun = t.windows.find((w) => w.period.level === 'MD' && w.period.lord === 'Sun');
    expect(sun?.roles).toEqual([{ activation: 'owns', house: 5 }]);
  });
});

describe("the 'karaka period only' label (section 10.2)", () => {
  it('Jupiter in E1 neither rules nor sits in the 5th: its line says so', () => {
    const t = periodLines(positionsChart(E1), EDUCATION_TIMING);
    const jup = t.windows.find((w) => w.period.level === 'MD' && w.period.lord === 'Jupiter');
    expect(jup?.karakaOnly).toBe(true);
    const r = buildReport(positionsChart(E1));
    if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
    const lines = r.value.timing.find((x) => x.domain === 'education')?.lines ?? [];
    const only = lines.filter((l) => l.window.karakaOnly);
    expect(only.length).toBeGreaterThan(0);
    for (const l of only) expect(l.why.text).toMatch(/karaka period only/);
    for (const l of lines.filter((x) => !x.window.karakaOnly))
      expect(l.why.text).not.toMatch(/karaka period only/);
  });
});
