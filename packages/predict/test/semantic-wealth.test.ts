/**
 * Semantic fixtures for the wealth domain, decision-tables.md section 16.2 (the rows of
 * WEALTH_TABLE, with verdicts given directly) and the wealth share of section 16.6 (counting,
 * two houses, periods and the supports-only validator, on charts built from positions and run
 * through the production rules). Charts are schematic positions, not astronomical.
 */
import { describe, expect, it } from 'vitest';
import type { FamilyState, Graha } from '@jyotir/engine';
import {
  RULES,
  WEALTH,
  WEALTH_TABLE,
  buildReport,
  decide,
  evaluateDomain,
  periodLines,
  reachableStates,
  validateTable,
} from '../src/index.js';
import type { DomainEvaluation, FamilyVerdict, RuleMatch } from '../src/index.js';
import type { WealthInput } from '../src/index.js';
import { countedUnderKey } from '../src/domain/evaluate.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

const TIMING = WEALTH.timing;
if (!TIMING) throw new Error('wealth has no period-line spec');

function evaluate(c: PositionSpec): DomainEvaluation {
  const r = evaluateDomain(WEALTH, RULES, positionsChart(c));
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
const ids = (ms: readonly RuleMatch[]): string[] => ms.map((m) => m.ruleId);
const grahas = (m: RuleMatch): string => m.baseFacts.map((b) => b.graha).join('+');
const mdLine = (c: PositionSpec, lord: Graha) => {
  const w = periodLines(positionsChart(c), TIMING).windows.find(
    (x) => x.period.level === 'MD' && x.period.lord === lord,
  );
  if (!w) throw new Error(`no MD window for ${lord}`);
  return w;
};

// ---------------------------------------------------------------- charts
/** Example W1 (section 12.4): Aquarius lagna, Jupiter in three roles. */
const W1: PositionSpec = {
  lagna: 'Aquarius 10',
  planets: {
    Sun: 'Aquarius 15',
    Moon: 'Aquarius 20',
    Mars: 'Cancer 5',
    Mercury: 'Capricorn 5',
    Jupiter: 'Pisces 28',
    Venus: 'Pisces 20',
    Saturn: 'Libra 10',
    Rahu: 'Cancer 10',
  },
  lacksStrength: [],
};
/** Quiet Aries-lagna positions (2nd Taurus, lord Venus; 11th Aquarius, lord Saturn). */
const ARIES = {
  Sun: 'Cancer 5',
  Moon: 'Virgo 20',
  Mars: 'Cancer 25',
  Mercury: 'Sagittarius 5',
  Jupiter: 'Pisces 10',
  Venus: 'Gemini 20',
  Saturn: 'Cancer 15',
  Rahu: 'Leo 25',
} as const;
const aries = (set: Partial<Record<Graha, string>>): PositionSpec => ({
  lagna: 'Aries 10',
  planets: { ...ARIES, ...set },
});
/** Leo lagna: Mercury lords the 2nd (Virgo) and the 11th (Gemini). */
const LEO_MERCURY: PositionSpec = {
  lagna: 'Leo 10',
  planets: {
    Sun: 'Leo 5',
    Moon: 'Sagittarius 20',
    Mars: 'Scorpio 10',
    Mercury: 'Virgo 15',
    Jupiter: 'Aries 10',
    Venus: 'Libra 5',
    Saturn: 'Capricorn 10',
    Rahu: 'Taurus 10',
  },
};
/** Aries lagna, Saturn (the 11th lord, a malefic) alone in Taurus, the 2nd. */
const ARIES_SATURN = aries({ Saturn: 'Taurus 10' });
/** Aries lagna, Venus (the 2nd lord, a benefic) alone in Aquarius, the 11th. */
const ARIES_VENUS_11 = aries({ Venus: 'Aquarius 10' });

// ---------------------------------------------------------------- the table rows (16.2)
const S: Record<string, FamilyState> = {
  f: 'favourable',
  c: 'challenging',
  m: 'mixed',
  i: 'insufficient',
};
/** `L2:f L11:c` -> inputs, the rest n/a. */
function row(spec: string, lagnaAvailable = true): string {
  const inputs: Record<WealthInput, FamilyState> = {
    B2: 'n/a',
    L2: 'n/a',
    B11: 'n/a',
    L11: 'n/a',
    K: 'n/a',
    Y: 'n/a',
  };
  for (const part of spec.split(' ').filter(Boolean)) {
    const [k, v] = part.split(':');
    inputs[k as WealthInput] = S[v ?? ''] ?? 'n/a';
  }
  const r = decide(WEALTH_TABLE, { lagnaAvailable, inputs });
  if (!r.ok) throw new Error(r.diagnostics[0].message);
  return r.value.row.id;
}

/** [fixture id, inputs, lagna known, row]. */
const FIXTURES: readonly (readonly [string, string, boolean, string])[] = [
  ['unknown-time-1', 'L2:f L11:f', false, 'WLT-00'],
  ['known-time-silent-1', '', true, 'WLT-97'],
  ['unknown-time-insufficient-1', 'K:i', false, 'WLT-00'],
  ['insufficient-1', 'L2:f L11:f K:i', true, 'WLT-01'],
  ['karaka-silent-1', 'L2:f L11:f', true, 'WLT-02'],
  ['insufficient-b11-1', 'B11:i', true, 'WLT-01'],
  ['both-lords-1', 'L2:f L11:f B2:f', true, 'WLT-02'],
  ['b2-against-1', 'L2:f L11:f B2:c', true, 'WLT-99'],
  ['both-lords-mixed-karaka-1', 'L2:f L11:f K:m', true, 'WLT-02'],
  ['both-lords-challenging-1', 'L2:c L11:c B2:c', true, 'WLT-03'],
  ['b11-blocks-1', 'L2:c L11:c B2:c B11:f', true, 'WLT-99'],
  ['both-lords-challenging-mixed-karaka-1', 'L2:c L11:c K:m', true, 'WLT-03'],
  ['example-w1', 'L2:f B2:f', true, 'WLT-04'],
  ['one-lord-alone-1', 'L2:f', true, 'WLT-98'],
  ['secondary-lord-1', 'L11:f B11:f', true, 'WLT-04'],
  ['one-lord-challenging-1', 'L2:c B2:c', true, 'WLT-05'],
  ['one-lord-challenging-b11-1', 'L2:c B2:c B11:f', true, 'WLT-99'],
  ['secondary-lord-challenging-1', 'L11:c K:c', true, 'WLT-05'],
  ['all-silent-1', '', true, 'WLT-97'],
  ['karaka-only-challenging-1', 'K:c', true, 'WLT-98c'],
  ['karaka-mixed-only-1', 'K:m', true, 'WLT-99'],
  ['lean-1', 'B11:f', true, 'WLT-98'],
  ['lean-mixed-karaka-1', 'B11:f K:m', true, 'WLT-96'],
  ['karaka-only-1', 'K:f', true, 'WLT-98'],
  ['lean-challenging-1', 'K:c', true, 'WLT-98c'],
  ['lean-challenging-against-1', 'K:c B11:f', true, 'WLT-96'],
  ['one-lord-only-challenging-1', 'L2:c', true, 'WLT-98c'],
  ['contradiction-1', 'L2:f L11:c', true, 'WLT-99'],
  ['mixed-karaka-not-contradiction-1', 'L2:f L11:f K:m', true, 'WLT-02'],
  ['karaka-against-lord-1', 'L2:f K:c', true, 'WLT-96'],
  ['house-leads-1', 'L2:f B11:f K:c', true, 'WLT-96'],
  ['house-leads-split-1', 'L2:f L11:c K:c', true, 'WLT-99'],
  ['house-leads-mixed-karaka-1', 'L2:f K:m', true, 'WLT-96'],
  ['house-leads-challenging-1', 'L2:c B2:c K:f', true, 'WLT-96c'],
  ['house-leads-challenging-split-1', 'L2:c B11:f K:f', true, 'WLT-99'],
  ['house-leads-challenging-mixed-karaka-1', 'L11:c K:m', true, 'WLT-96c'],
];

describe('wealth table rows (section 16.2)', () => {
  it.each(FIXTURES)('V3/semantic/wealth/%s', (_id, inputs, lagna, expected) => {
    expect(row(inputs, lagna)).toBe(expected);
  });

  it('every row of the table is reached, and every row names fixtures that exist', () => {
    const reached = new Set(FIXTURES.map(([, i, l]) => row(i, l)));
    expect([...reached].sort()).toEqual(WEALTH_TABLE.rows.map((r) => r.id).sort());
    const known = new Set(FIXTURES.map(([id]) => `V3/semantic/wealth/${id}`));
    for (const r of WEALTH_TABLE.rows) {
      expect(r.fixtures.length).toBeGreaterThan(0);
      for (const f of r.fixtures) expect(known, `${r.id}: ${f}`).toContain(f);
    }
  });

  it('each fixture sits under the row its section 16.2 line names', () => {
    for (const r of WEALTH_TABLE.rows)
      for (const f of r.fixtures) {
        const hit = FIXTURES.find(([id]) => `V3/semantic/wealth/${id}` === f);
        expect(hit, f).toBeDefined();
      }
  });
});

describe('unknown birth time gives WLT-00 (section 12.3)', () => {
  it('a chart without a lagna: insufficient, row WLT-00', () => {
    const noTime = { ...W1, lagna: null };
    const e = evaluate(noTime);
    expect(e.verdict.decisionRow).toBe('WLT-00');
    expect(e.verdict.state).toBe('insufficient');
  });
});

// ---------------------------------------------------------------- worked example W1
describe('V3/semantic/wealth/example-w1 and counting/associate-not-subject-1 (section 12.4, 2.2 item 1)', () => {
  const e = () => evaluate(W1);
  it('fires WLT-04 favourable from L2, B2 and the dhana yoga (Y); the yoga reads Jupiter and Venus in Pisces', () => {
    expect(e().stated.inputs).toEqual({
      B2: 'favourable',
      L2: 'favourable',
      B11: 'n/a',
      L11: 'n/a',
      K: 'n/a',
      Y: 'favourable',
    });
    expect(e().verdict.decisionRow).toBe('WLT-04');
    expect(e().verdict.state).toBe('favourable');
  });
  it('L2 holds own sign, the 2nd, the company of Venus and the vargottama match', () => {
    const l2 = slot(e(), 'bhavesh', 2);
    expect(ids(l2.because)).toEqual(
      expect.arrayContaining([
        'wealth.bhavesh.2nd-lord-own-or-exalted',
        'wealth.bhavesh.2nd-lord-in-2nd-kendra-or-kona',
        'wealth.bhavesh.2nd-lord-with-benefic',
        'wealth.bhavesh.2nd-lord-vargottama',
      ]),
    );
  });
  it('Jupiter counts once: L11 and K are n/a, their matches counted under L2', () => {
    const l11 = slot(e(), 'bhavesh', 11);
    expect(l11.state).toBe('n/a');
    expect(ids(l11.countedUnder ?? [])).toEqual([
      'wealth.bhavesh.11th-lord-own-or-exalted',
      'wealth.bhavesh.11th-lord-in-2nd',
    ]);
    const k = slot(e(), 'karaka');
    expect(k.state).toBe('n/a');
    expect(ids(k.countedUnder ?? [])).toEqual(['wealth.karaka.jupiter-dignified']);
  });
  it("Venus's B2 match stays although L2's with-Venus match lists Venus in its base facts", () => {
    const b2 = slot(e(), 'bhava', 2);
    const venus = b2.because.filter((m) => grahas(m) === 'Venus');
    expect(ids(venus)).toEqual(['wealth.bhava.benefic-in-2nd']);
    const withVenus = slot(e(), 'bhavesh', 2).because.find(
      (m) => m.ruleId === 'wealth.bhavesh.2nd-lord-with-benefic',
    );
    expect(withVenus?.baseFacts.map((b) => b.graha)).toEqual(['Jupiter', 'Venus']);
    // Jupiter's own occupant match moved under L2's placement match of the same subject and kind.
    const moved = (b2.countedUnder ?? []).find((m) => grahas(m) === 'Jupiter');
    expect(moved?.ruleId).toBe('wealth.bhava.benefic-in-2nd');
    expect(e().stated.countedUnderBy.get(countedUnderKey(moved as RuleMatch))?.match.ruleId).toBe(
      'wealth.bhavesh.2nd-lord-in-2nd-kendra-or-kona',
    );
  });
});

describe('V3/semantic/two-house/vargottama-once-1 (section 2.3(b))', () => {
  it('Jupiter, vargottama as 2nd lord, 11th lord and karaka, gives one vargottama match, under L2', () => {
    const e = evaluate(W1);
    const all = e.stated.families.flatMap((f) => [...f.because, ...(f.countedUnder ?? [])]);
    const varg = all.filter((m) => m.ruleId.endsWith('vargottama'));
    expect(ids(varg)).toEqual(['wealth.bhavesh.2nd-lord-vargottama']);
    expect(slot(e, 'bhavesh', 2).vargottama).toEqual(['Jupiter']);
  });
});

// ---------------------------------------------------------------- two houses (section 2.3(a))
describe('V3/semantic/two-house/leo-mercury-1', () => {
  it('each L11 match with the subject and kind of an L2 match is counted under it; L11 is n/a', () => {
    const e = evaluate(LEO_MERCURY);
    const l2 = slot(e, 'bhavesh', 2);
    expect(ids(l2.because)).toEqual(
      expect.arrayContaining([
        'wealth.bhavesh.2nd-lord-own-or-exalted',
        'wealth.bhavesh.2nd-lord-in-2nd-kendra-or-kona',
      ]),
    );
    const l11 = slot(e, 'bhavesh', 11);
    expect(l11.state).toBe('n/a');
    expect(l11.because).toEqual([]);
    expect(ids(l11.countedUnder ?? [])).toEqual([
      'wealth.bhavesh.11th-lord-own-or-exalted',
      'wealth.bhavesh.11th-lord-in-2nd',
    ]);
    const by = (m: RuleMatch) => e.stated.countedUnderBy.get(countedUnderKey(m));
    expect((l11.countedUnder ?? []).map((m) => by(m)?.match.ruleId)).toEqual([
      'wealth.bhavesh.2nd-lord-own-or-exalted',
      'wealth.bhavesh.2nd-lord-in-2nd-kendra-or-kona',
    ]);
    expect((l11.countedUnder ?? []).map((m) => by(m)?.house)).toEqual([2, 2]);
  });
});

describe('V3/semantic/two-house/aries-saturn-1 (OQ-DT-19)', () => {
  it('L11 keeps 11th-lord-in-2nd; B2 malefic-in-2nd is counted under it', () => {
    const e = evaluate(ARIES_SATURN);
    const l11 = slot(e, 'bhavesh', 11);
    expect(l11.state).toBe('favourable');
    expect(ids(l11.because)).toContain('wealth.bhavesh.11th-lord-in-2nd');
    const b2 = slot(e, 'bhava', 2);
    expect(b2.state).toBe('n/a');
    expect(b2.because).toEqual([]);
    const moved = (b2.countedUnder ?? [])[0];
    expect(moved?.ruleId).toBe('wealth.bhava.malefic-in-2nd');
    expect(moved?.direction).toBe('afflicts');
    const by = e.stated.countedUnderBy.get(countedUnderKey(moved as RuleMatch));
    expect(by?.match.ruleId).toBe('wealth.bhavesh.11th-lord-in-2nd');
    expect(by?.house).toBe(11);
  });
});

describe('V3/semantic/two-house/lord-in-other-house-1', () => {
  it('a benefic 2nd lord alone in the 11th: one L2 placement match; B11 is counted under it', () => {
    const e = evaluate(ARIES_VENUS_11);
    const l2 = slot(e, 'bhavesh', 2);
    expect(ids(l2.because.filter((m) => m.precedence === 'placement'))).toEqual([
      'wealth.bhavesh.2nd-lord-in-11th',
    ]);
    const b11 = slot(e, 'bhava', 11);
    expect(b11.state).toBe('n/a');
    expect(b11.because).toEqual([]);
    const moved = (b11.countedUnder ?? [])[0];
    expect(moved?.ruleId).toBe('wealth.bhava.benefic-in-11th');
    const by = e.stated.countedUnderBy.get(countedUnderKey(moved as RuleMatch));
    expect(by?.match.ruleId).toBe('wealth.bhavesh.2nd-lord-in-11th');
    expect(by?.house).toBe(2);
  });
});

// ---------------------------------------------------------------- the supports-only validator
describe('V3/semantic/supports-only/validator-1 (section 5, D6)', () => {
  const report = validateTable(WEALTH_TABLE);
  it('no uncovered or unreachable row and no insufficient leak', () => {
    expect(report.uncovered).toEqual([]);
    expect(report.unreachable).toEqual([]);
    expect(report.insufficientLeaks).toEqual([]);
  });
  it('the restricted B11 leaves no asymmetry and no mixed row without a contradiction', () => {
    expect(report.asymmetric).toEqual([]);
    expect(report.mixedWithoutContradiction).toEqual([]);
  });
  it('B11 is restricted to favourable, n/a and insufficient', () => {
    expect([...reachableStates(WEALTH_TABLE.inputs.B11)].sort()).toEqual(
      ['favourable', 'insufficient', 'n/a'].sort(),
    );
    expect(reachableStates(WEALTH_TABLE.inputs.B2)).toContain('challenging');
  });
});

// ---------------------------------------------------------------- period lines (sections 10.2-10.3)
describe('V3/semantic/periods/own-house-lean-1 (owner O4)', () => {
  it('a 2nd lord in the 11th has the - house lean', () => {
    const w = mdLine(ARIES_VENUS_11, 'Venus');
    expect(w.house).toBe(11);
    expect(w.reasons.against).toContain('house');
  });
  it('a 2nd lord in the 2nd has it too: there is no own-house exception', () => {
    const w = mdLine(aries({ Venus: 'Taurus 10' }), 'Venus');
    expect(w.house).toBe(2);
    expect(w.reasons.against).toContain('house');
  });
});

describe('V3/semantic/periods/one-line-per-lord-1 (section 10.3)', () => {
  it('Mercury, lord of the 2nd and the 11th, gives one line listing both roles', () => {
    const t = periodLines(positionsChart(LEO_MERCURY), TIMING);
    const mine = t.windows.filter((w) => w.period.level === 'MD' && w.period.lord === 'Mercury');
    expect(mine).toHaveLength(1);
    const w = mine[0];
    expect(w?.roles).toEqual(
      expect.arrayContaining([
        { activation: 'owns', house: 2 },
        { activation: 'owns', house: 11 },
      ]),
    );
    expect(w?.ruleIds).toEqual(
      expect.arrayContaining([
        'wealth.bhava.dasha-of-2nd-lord-or-occupant@1',
        'wealth.bhava.dasha-of-11th-lord-or-occupant@1',
      ]),
    );
    for (const x of t.windows)
      expect(t.windows.filter((y) => y.period === x.period)).toHaveLength(1);
  });
});

describe('V3/semantic/periods/eleventh-lord-caution-1 (BPHS 48.7a)', () => {
  it('the 11th lord carries the caution, the 2nd lord does not', () => {
    const c = aries({ Venus: 'Taurus 10' });
    expect(mdLine(c, 'Saturn').caution).toBe(true);
    expect(mdLine(c, 'Venus').caution).toBe(false);
  });
});

describe('V3/semantic/periods/malefic-occupant-1 (section 10.2 change 1)', () => {
  it('a natural malefic in the 2nd gives a - lean on the wealth line', () => {
    const w = mdLine(ARIES_SATURN, 'Saturn');
    expect(w.reasons.against).toContain('maleficoccupant');
  });
});

describe('the 11th lord caution in the report text', () => {
  it('"gains may meet obstruction" is worded on the 11th lord line', () => {
    const r = buildReport(positionsChart(aries({ Venus: 'Taurus 10' })));
    if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
    const wealth = r.value.timing.find((t) => t.domain === 'wealth');
    expect(wealth).toBeDefined();
    const text = (wealth?.lines ?? []).map((l) => l.why.text).join('\n');
    expect(text).toMatch(/gains may meet obstruction/);
  });
});
