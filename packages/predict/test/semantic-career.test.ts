/**
 * Semantic fixtures for the career domain, decision-tables.md section 16.1 (the rows of
 * CAREER_TABLE, with verdicts given directly) and the career share of section 16.6 (kārakas,
 * the supports-only validator and the period lines, on charts built from positions and run
 * through the production rules). Charts are schematic positions, not astronomical.
 */
import { describe, expect, it } from 'vitest';
import type { FamilyState, Graha } from '@jyotir/engine';
import {
  RULES,
  buildReport,
  decide,
  evaluateDomain,
  periodLines,
  reachableStates,
  validateTable,
} from '../src/index.js';
import type { DomainEvaluation, FamilyVerdict, RuleMatch } from '../src/index.js';
import { CAREER_TABLE } from '../src/decision/tables/career.js';
import type { CareerInput } from '../src/decision/tables/career.js';
import { CAREER } from '../src/domain/specs/career.js';
import { countedUnderKey } from '../src/domain/evaluate.js';
import type { KarakaFamilyVerdict } from '../src/family/karakas.js';
import { CAREER_TIMING } from '../src/timing/career.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

function evaluate(c: PositionSpec): DomainEvaluation {
  const r = evaluateDomain(CAREER, RULES, positionsChart(c));
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
function slot(e: DomainEvaluation, family: string, frame = 'lagna'): FamilyVerdict {
  const v = e.stated.families.find((x) => x.family === family && x.frame === frame);
  if (!v) throw new Error(`no ${frame} verdict ${family}`);
  return v;
}
const karaka = (e: DomainEvaluation, g: Graha): FamilyVerdict => {
  const v = (slot(e, 'karaka') as KarakaFamilyVerdict).karakas.find((x) => x.graha === g);
  if (!v) throw new Error(`no karaka slot ${g}`);
  return v.verdict;
};
const ids = (ms: readonly RuleMatch[] | undefined): string[] => (ms ?? []).map((m) => m.ruleId);
const grahas = (m: RuleMatch): string => m.baseFacts.map((b) => b.graha).join('+');
const mdLine = (c: PositionSpec, lord: Graha) => {
  const w = periodLines(positionsChart(c), CAREER_TIMING).windows.find(
    (x) => x.period.level === 'MD' && x.period.lord === lord,
  );
  if (!w) throw new Error(`no MD window for ${lord}`);
  return w;
};

// ---------------------------------------------------------------- charts
/**
 * Example C1 (section 11.4): Virgo lagna, the 10th Gemini, Mercury its lord at 25 Gemini; the
 * Sun in Cancer, Jupiter in Sagittarius (own sign, aspecting Gemini), Saturn in Leo (an enemy's
 * sign), the Moon in Virgo. The degrees not given by the example are chosen so that nothing
 * else fires: in the D10 (BPHS 6.13: 3-degree parts, an even sign counted from its 9th) the
 * lagna at Virgo 10 is Leo, the D10 10th Taurus; Venus at Libra 1 is in Libra, its own sign;
 * the Sun (Cancer 18) falls in Virgo, Mercury in Aquarius, Jupiter (Sagittarius 7) in Aquarius,
 * Saturn (Leo 13) in Sagittarius, the Moon (Virgo 25) in Capricorn: no other dignity, and no
 * benefic in or aspecting the D10 Taurus. In D1 Mars (Aries), Venus (Libra) and Rahu/Ketu
 * (Pisces/Virgo) join no kāraka and do not touch Gemini.
 */
const C1: PositionSpec = {
  lagna: 'Virgo 10',
  planets: {
    Sun: 'Cancer 18',
    Moon: 'Virgo 25',
    Mars: 'Aries 10',
    Mercury: 'Gemini 25',
    Jupiter: 'Sagittarius 7',
    Venus: 'Libra 1',
    Saturn: 'Leo 13',
    Rahu: 'Pisces 10',
  },
};
/** Quiet Aries-lagna positions: the 10th Capricorn, lord Saturn; the 9th lord Jupiter. */
const ARIES = {
  Sun: 'Cancer 5',
  Moon: 'Virgo 20',
  Mars: 'Cancer 25',
  Mercury: 'Gemini 5',
  Jupiter: 'Pisces 10',
  Venus: 'Taurus 20',
  Saturn: 'Libra 15',
  Rahu: 'Leo 25',
} as const;
const aries = (set: Partial<Record<Graha, string>>): PositionSpec => ({
  lagna: 'Aries 10',
  planets: { ...ARIES, ...set },
});

// ---------------------------------------------------------------- the table rows (16.1)
const S: Record<string, FamilyState> = {
  f: 'favourable',
  c: 'challenging',
  m: 'mixed',
  i: 'insufficient',
};
/** `L:f K:m` -> inputs, the rest n/a. */
function row(spec: string, lagnaAvailable = true): string {
  const inputs: Record<CareerInput, FamilyState> = {
    B: 'n/a',
    L: 'n/a',
    Y: 'n/a',
    K: 'n/a',
    N: 'n/a',
  };
  for (const part of spec.split(' ').filter(Boolean)) {
    const [k, v] = part.split(':');
    inputs[k as CareerInput] = S[v ?? ''] ?? 'n/a';
  }
  const r = decide(CAREER_TABLE, { lagnaAvailable, inputs });
  if (!r.ok) throw new Error(r.diagnostics[0].message);
  return r.value.row.id;
}

/** [fixture id, inputs, lagna known, row], as section 16.1 lists them. */
const FIXTURES: readonly (readonly [string, string, boolean, string])[] = [
  ['unknown-time-1', 'B:f L:f', false, 'CAR-00'],
  ['known-time-silent-1', '', true, 'CAR-97'],
  ['unknown-time-insufficient-1', 'N:i', false, 'CAR-00'],
  ['insufficient-d10-1', 'B:f L:f N:i', true, 'CAR-01'],
  ['d10-silent-1', 'B:f L:f', true, 'CAR-02'],
  ['insufficient-karaka-1', 'K:i', true, 'CAR-01'],
  ['example-c1', 'B:f L:f K:m N:f', true, 'CAR-02'],
  ['karaka-blocks-1', 'B:f L:f K:c', true, 'CAR-96'],
  ['lord-and-yoga-1', 'L:f Y:f', true, 'CAR-02'],
  ['both-challenging-1', 'L:c Y:c N:c', true, 'CAR-03'],
  ['karaka-blocks-challenging-1', 'L:c Y:c K:f', true, 'CAR-96c'],
  ['mixed-karaka-challenging-1', 'L:c Y:c K:m', true, 'CAR-03'],
  ['one-house-input-1', 'B:f N:f', true, 'CAR-04'],
  ['d10-mixed-1', 'B:f K:f N:m', true, 'CAR-96'],
  ['mixed-karaka-1', 'B:f K:m N:f', true, 'CAR-04'],
  ['one-house-input-challenging-1', 'L:c K:c', true, 'CAR-05'],
  ['d10-against-1', 'L:c K:c N:f', true, 'CAR-96c'],
  ['yoga-only-challenging-1', 'Y:c K:m N:c', true, 'CAR-05'],
  ['all-silent-1', '', true, 'CAR-97'],
  ['karaka-only-1', 'K:f', true, 'CAR-98'],
  ['karaka-mixed-only-1', 'K:m', true, 'CAR-99'],
  ['lean-1', 'B:f', true, 'CAR-98'],
  ['lord-alone-1', 'L:f', true, 'CAR-98'],
  ['lean-mixed-karaka-1', 'B:f K:m', true, 'CAR-98'],
  ['lean-challenging-1', 'L:c', true, 'CAR-98c'],
  ['lean-challenging-against-1', 'L:c K:f', true, 'CAR-96c'],
  ['karaka-only-challenging-1', 'K:c', true, 'CAR-98c'],
  ['contradiction-1', 'L:f Y:c', true, 'CAR-99'],
  ['mixed-karaka-not-contradiction-1', 'L:f Y:f K:m', true, 'CAR-02'],
  ['karaka-against-lord-1', 'L:f K:c', true, 'CAR-96'],
  ['house-leads-1', 'B:f L:f N:c', true, 'CAR-96'],
  ['house-leads-split-1', 'B:f L:c K:c', true, 'CAR-99'],
  ['house-leads-mixed-karaka-1', 'L:f K:m', true, 'CAR-98'],
  ['house-leads-challenging-1', 'L:c Y:c N:f', true, 'CAR-96c'],
  ['house-leads-challenging-split-1', 'B:f L:c N:f', true, 'CAR-99'],
  ['house-leads-challenging-d10-mixed-1', 'L:c N:m', true, 'CAR-96c'],
];

describe('career table rows (section 16.1)', () => {
  it.each(FIXTURES)('V3/semantic/career/%s', (_id, inputs, lagna, expected) => {
    expect(row(inputs, lagna)).toBe(expected);
  });

  it('section 16.1 has thirty-six fixtures, every row is reached, and every row names fixtures that exist', () => {
    // A row's fixtures are the ones that test it, negatives included (decision.test.ts checks
    // them against the Row column of section 16.1), so they need not all fire that row.
    expect(FIXTURES).toHaveLength(36);
    const reached = new Set(FIXTURES.map(([, i, l]) => row(i, l)));
    expect([...reached].sort()).toEqual(CAREER_TABLE.rows.map((r) => r.id).sort());
    const known = new Set(FIXTURES.map(([id]) => `V3/semantic/career/${id}`));
    expect(CAREER_TABLE.rows.flatMap((r) => r.fixtures).sort()).toEqual([...known].sort());
    for (const r of CAREER_TABLE.rows) expect(r.fixtures.length, r.id).toBeGreaterThan(0);
  });
});

describe('unknown birth time gives CAR-00 (section 11.3)', () => {
  it('a chart without a lagna: insufficient, row CAR-00', () => {
    const e = evaluate({ ...C1, lagna: null });
    expect(e.verdict.decisionRow).toBe('CAR-00');
    expect(e.verdict.state).toBe('insufficient');
  });
});

// ---------------------------------------------------------------- worked example C1
describe('V3/semantic/career/example-c1 and V3/semantic/karakas/virgo-mercury-1 (section 11.4, 2.2, 2.4)', () => {
  const e = () => evaluate(C1);

  // C1 has no strength facts (it predates M5). Its Virgo lagna has a plain raja yoga (the lords
  // of the 10th and 5th/9th), and the strong form of the yoga (career.yoga.raja-yoga-strong,
  // yogas-in-readings decision 4) needs Shadbala, so Y is `insufficient` and, by the table's
  // first row, so is the whole domain (a spec proposal: carry strength facts in the example).
  it('fires CAR-01 insufficient: Y cannot be decided without strength facts', () => {
    expect(e().stated.inputs).toEqual({
      B: 'favourable',
      L: 'favourable',
      Y: 'insufficient',
      K: 'mixed',
      N: 'favourable',
    });
    expect(e().verdict.decisionRow).toBe('CAR-01');
    expect(e().verdict.state).toBe('insufficient');
  });

  it('B rests on Jupiter’s aspect; Mercury’s occupant match is counted under L’s 10th-house match', () => {
    const b = slot(e(), 'bhava');
    expect(b.because.map((m) => [m.ruleId, grahas(m)])).toEqual([
      ['career.bhava.benefic-aspects-10th', 'Jupiter'],
    ]);
    const moved = (b.countedUnder ?? []).find((m) => grahas(m) === 'Mercury');
    expect(moved?.ruleId).toBe('career.bhava.benefic-in-10th');
    expect(e().stated.countedUnderBy.get(countedUnderKey(moved as RuleMatch))?.match.ruleId).toBe(
      'career.bhavesh.10th-lord-in-good-house',
    );
  });

  it('L (Mercury) holds own sign and the 10th, and nothing against it', () => {
    const l = slot(e(), 'bhavesh');
    expect(l.state).toBe('favourable');
    expect(ids(l.because).sort()).toEqual(
      ['career.bhavesh.10th-lord-in-good-house', 'career.bhavesh.10th-lord-own-or-exalted'].sort(),
    );
  });

  it("Mercury's kāraka slot is n/a, its own-sign match counted under L; the other three judged", () => {
    const merc = karaka(e(), 'Mercury');
    expect(merc.state).toBe('n/a');
    expect(merc.because).toEqual([]);
    const moved = merc.countedUnder ?? [];
    expect(ids(moved)).toEqual(['career.karaka.dignified']);
    expect(
      e().stated.countedUnderBy.get(countedUnderKey(moved[0] as RuleMatch))?.match.ruleId,
    ).toBe('career.bhavesh.10th-lord-own-or-exalted');
    expect(karaka(e(), 'Sun').state).toBe('n/a');
    expect(karaka(e(), 'Jupiter').state).toBe('favourable');
    expect(ids(karaka(e(), 'Jupiter').because)).toEqual(['career.karaka.dignified']);
    expect(karaka(e(), 'Saturn').state).toBe('challenging');
    expect(ids(karaka(e(), 'Saturn').because)).toEqual(['career.karaka.debilitated-or-enemy']);
    expect(slot(e(), 'karaka').state).toBe('mixed');
  });

  it('the report cites the verse for the 10th lord in the 10th (BPHS 24.118), not the 1st (24.109)', () => {
    const r = buildReport(positionsChart(C1));
    if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
    const all = JSON.stringify(r.value);
    expect(all).toMatch(/skilled in every kind of work \(BPHS 24\.118\)/);
    // The rule's own Why? locator stays 24.109; only the text's citation changes with the house.
    expect(all).not.toMatch(/\(BPHS 24\.109\)/);
  });

  it('the D10: only the 10th lord (Venus, in Libra) in its own sign', () => {
    const d10 = e().stated.families.filter((f) => f.frame === 'D10');
    const fired = d10.flatMap((f) => f.because.map((m) => [m.ruleId, grahas(m)]));
    expect(fired).toEqual([['career.bhavesh.10th-lord-own-or-exalted', 'Venus']]);
  });
});

// ---------------------------------------------------------------- the supports-only validator
describe('V3/semantic/supports-only/validator-1, career (section 5, D6)', () => {
  const report = validateTable(CAREER_TABLE);
  it('no uncovered or unreachable row and no insufficient leak', () => {
    expect(report.uncovered).toEqual([]);
    expect(report.unreachable).toEqual([]);
    expect(report.insufficientLeaks).toEqual([]);
  });
  it('B is restricted to favourable, n/a and insufficient; L can be challenging', () => {
    expect([...reachableStates(CAREER_TABLE.inputs.B)].sort()).toEqual(
      ['favourable', 'insufficient', 'n/a'].sort(),
    );
    expect(reachableStates(CAREER_TABLE.inputs.L)).toContain('challenging');
  });
});

// ---------------------------------------------------------------- period lines (sections 10.2-10.3)
describe('the career period-line spec', () => {
  it('is the one the domain uses', () => {
    expect(CAREER.timing).toBe(CAREER_TIMING);
  });
});

describe('V3/semantic/periods/malefic-occupant-1, career (section 10.2 change 1)', () => {
  it('Saturn in the 10th gives no malefic-occupant lean on the career line', () => {
    // Leo lagna: Saturn in Taurus, the 10th; it rules the 6th and the 7th, not the 10th.
    const w = mdLine(
      {
        lagna: 'Leo 10',
        planets: { ...ARIES, Saturn: 'Taurus 10', Venus: 'Libra 20' },
      },
      'Saturn',
    );
    expect(w.roles).toContainEqual({ activation: 'occupies', house: 10 });
    expect(w.reasons.against).not.toContain('maleficoccupant');
    expect(w.reasons.for).not.toContain('maleficoccupant');
  });
});

describe('V3/semantic/periods/career-48-9-1 (section 10.2 change 2, BPHS 48.9)', () => {
  it('the 10th lord joined by the 9th lord gets a + lean', () => {
    // Aries lagna: Saturn (the 10th lord) with Jupiter (the 9th lord) in Libra.
    const w = mdLine(aries({ Jupiter: 'Libra 5' }), 'Saturn');
    expect(w.roles).toContainEqual({ activation: 'owns', house: 10 });
    expect(w.reasons.for).toContain('trikonaLordJoins');
  });
  it('without the 9th lord beside it there is no such lean', () => {
    const w = mdLine(aries({}), 'Saturn');
    expect(w.reasons.for).not.toContain('trikonaLordJoins');
  });
});

describe('V3/semantic/periods/karaka-only-1 (section 10.2)', () => {
  // Leo lagna: the 10th is Taurus (lord Venus, here in Gemini, and empty); Saturn in Libra (the
  // 3rd) rules the 6th and the 7th.
  const LEO: PositionSpec = { lagna: 'Leo 10', planets: { ...ARIES, Venus: 'Gemini 20' } };

  it('a Saturn period, Saturn neither owning nor occupying the 10th, is a kāraka period only', () => {
    const w = mdLine(LEO, 'Saturn');
    expect(w.roles).toEqual([{ activation: 'karaka' }]);
    expect(w.karakaOnly).toBe(true);
    expect(w.ruleIds).toEqual(['career.karaka.dasha-of-karaka@1']);
  });

  it('the report labels it so', () => {
    const r = buildReport(positionsChart(LEO));
    if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
    const career = r.value.timing.find((t) => t.domain === 'career');
    const saturn = (career?.lines ?? []).filter((l) => l.window.period.lord === 'Saturn');
    expect(saturn.length).toBeGreaterThan(0);
    for (const l of saturn) expect(l.why.text).toMatch(/This is a karaka period only/);
  });

  it('the 10th lord’s own period is not', () => {
    expect(mdLine(LEO, 'Venus').karakaOnly).toBe(false);
  });
});
