/**
 * The domain-independent M6a machinery a new domain only declares (decision-tables.md sections
 * 2.2 and 10.2-10.3): rule kinds and the subject convention over the catalogue, the period-line
 * features with synthetic PeriodLineSpecs, and an unread strength family in the report.
 */
import { describe, expect, it } from 'vitest';
import { NORTH_INDIAN_V1 } from '@jyotir/engine';
import type { Graha, IsoDate } from '@jyotir/engine';
import {
  DOMAIN_SPECS,
  MARRIAGE_TIMING,
  RULES,
  RULE_KINDS,
  buildReport,
  factsView,
  insufficient,
  isInsufficient,
  lordJoinedByLords,
  lordsExchange,
  periodLines,
  snapshotAt,
} from '../src/index.js';
import type { DomainSpec, PeriodLineSpec, Rule, TimingReading } from '../src/index.js';
import { FIXTURE_FILES, chartOf } from './fixtures/load.js';
import { testRule } from './helpers.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';
import { SAMPLE_A } from './samples.js';

/** The five M6a domains (section 2.2 item 1: every M6a yoga is a combination). */
const M6A_DOMAINS: ReadonlySet<string> = new Set([
  'career',
  'wealth',
  'health',
  'children',
  'education',
]);

/**
 * Section 2.2 subject convention: the first base fact of a non-combination match is the graha
 * the finding is about. For a bhavesh rule that is the lord of the rule's house in the frame;
 * for a karaka rule, one of the domain's karakas (the rule's own karaka when it names one).
 * Personality's one yoga (BPHS 12.5) reads a single graha, the lagna lord, and its house, so it
 * is a placement of that lord, not a combination.
 */
function subjectProblems(spec: DomainSpec, rule: Rule, charts: readonly PositionSpec[]): string[] {
  const out: string[] = [];
  if (rule.family === 'yoga' && rule.kind !== 'combination' && M6A_DOMAINS.has(spec.domain))
    out.push('a yoga is a combination');
  if (rule.family !== 'yoga' && rule.kind === 'combination') out.push('only a yoga combines');
  if (rule.kind === 'combination') return out;
  for (const c of charts) {
    const f = positionsChart(c);
    const view = factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
    for (const frame of rule.frames) {
      const ms = rule.evaluate(view, frame);
      if (isInsufficient(ms)) continue;
      for (const m of ms) {
        const subject = m.baseFacts[0].graha;
        if (rule.family === 'bhavesh') {
          const lord = view.houseLord(frame, rule.house ?? spec.houses[0]);
          if (subject !== lord) out.push(`${frame}: subject ${subject}, lord ${String(lord)}`);
        }
        if (
          rule.family === 'karaka' &&
          (rule.kind === 'dignity' || rule.kind === 'combustion') &&
          !(rule.karaka ? [rule.karaka] : spec.karakas).some((k) => k === subject)
        )
          out.push(`${frame}: subject ${subject} is not a karaka`);
      }
    }
  }
  return out;
}

describe('section 2.2: rule kinds and the subject convention', () => {
  it('every production rule declares a kind', () => {
    for (const r of RULES) expect(RULE_KINDS, r.id).toContain(r.kind);
  });

  it.each(DOMAIN_SPECS.map((s) => [s.domain, s] as const))(
    '%s: every rule keeps the subject convention on its fixtures',
    (_d, spec) => {
      const problems: Record<string, string[]> = {};
      for (const rule of RULES.filter((r) => r.domain === spec.domain)) {
        const key = `${rule.id}@${String(rule.version)}`;
        const charts = FIXTURE_FILES.filter((f) => f.rule === key).flatMap((f) =>
          f.cases.map(chartOf),
        );
        const p = subjectProblems(spec, rule, charts);
        if (p.length > 0) problems[key] = p;
      }
      expect(problems).toEqual({});
    },
  );

  it('the check catches a rule whose first base fact is the associate (as marriage 7th-lord-with-malefic)', () => {
    const spec = { domain: 'career', houses: [10], karakas: ['Sun'] } as unknown as DomainSpec;
    const bad = testRule({
      id: 'career.bhavesh.test-associate-first',
      domain: 'career',
      family: 'bhavesh',
      precedence: 'aspect',
      fire: (v, f) => {
        const lord = v.houseLord(f, 10);
        return lord === undefined
          ? null
          : [{ graha: lord === 'Mars' ? 'Sun' : 'Mars', varga: 'D1' }];
      },
    });
    expect(subjectProblems(spec, bad, [ARIES])).not.toEqual([]);
    const yogaAsPlacement = testRule({
      id: 'career.yoga.test-not-combination',
      domain: 'career',
      family: 'yoga',
      kind: 'placement',
      precedence: 'placement',
      fire: () => null,
    });
    expect(subjectProblems(spec, yogaAsPlacement, [])).toEqual(['a yoga is a combination']);
  });
});

/**
 * Aries lagna 10: the 2nd lord Venus, the 4th lord Moon, the 5th lord Sun, the 10th and 11th
 * lord Saturn, the 1st (and 8th) lord Mars. Saturn sits in the 2nd: lord of the 11th in the 2nd.
 */
const ARIES: PositionSpec = {
  lagna: 'Aries 10',
  planets: {
    Sun: 'Leo 10',
    Moon: 'Cancer 20',
    Mars: 'Capricorn 10',
    Mercury: 'Virgo 5',
    Jupiter: 'Gemini 15',
    Venus: 'Taurus 25',
    Saturn: 'Taurus 5',
    Rahu: 'Sagittarius 20',
  },
};
const W2 = 'wealth.bhava.test-dasha-2nd@1';
const W11 = 'wealth.bhava.test-dasha-11th@1';
const WK = 'wealth.karaka.test-dasha-jupiter@1';
const rule = (key: string) => ({
  key,
  family: 'bhava' as const,
  provenanceRef: { ruleId: key, ruleVersion: 1, locator: 'TEST', reviewStatus: 'draft' as const },
  cites: [],
});
const WEALTH: PeriodLineSpec = {
  domain: 'wealth',
  houses: [2, 11],
  houseRules: { 2: W2, 11: W11 },
  karakas: ['Jupiter'],
  karakaRule: WK,
  rules: [rule(W2), rule(W11), rule(WK)],
  leans: { maleficOccupied: [2] },
  cautionHouses: [11],
};

const lines = (spec: PeriodLineSpec, chart: PositionSpec = ARIES) =>
  periodLines(positionsChart(chart), spec).windows;
const md = (ws: readonly TimingReading[], g: Graha): TimingReading => {
  const w = ws.find((x) => x.period.level === 'MD' && x.period.lord === g);
  if (!w) throw new Error(`no MD of ${g}`);
  return w;
};
const set = (over: Partial<PositionSpec['planets']>): PositionSpec => ({
  ...ARIES,
  planets: { ...ARIES.planets, ...over },
});

describe('section 10.2-10.3: period lines a domain declares', () => {
  it('10.3: one line per lord listing every role, owns before occupies, with both rule keys', () => {
    const ws = lines(WEALTH);
    const saturn = md(ws, 'Saturn');
    expect(ws.filter((w) => w.period === saturn.period)).toHaveLength(1);
    expect(saturn.activates).toEqual(['owns', 'occupies']);
    expect(saturn.roles).toEqual([
      { activation: 'owns', house: 11 },
      { activation: 'occupies', house: 2 },
    ]);
    expect(saturn.ruleIds).toEqual([W2, W11]);
    expect(saturn.karakaOnly).toBe(false);
  });

  it("a karaka that neither owns nor occupies is labelled 'karaka period only'", () => {
    const jupiter = md(lines(WEALTH), 'Jupiter');
    expect(jupiter.roles).toEqual([{ activation: 'karaka' }]);
    expect(jupiter.karakaOnly).toBe(true);
    expect(jupiter.ruleIds).toEqual([WK]);
  });

  it('per-rule caution: the 11th lord carries it (48.7a), the 2nd lord does not', () => {
    const ws = lines(WEALTH);
    expect(md(ws, 'Saturn').caution).toBe(true);
    expect(md(ws, 'Venus').caution).toBe(false);
  });

  it('O4: no own-house exception, so the 2nd lord in the 2nd leans against', () => {
    const venus = md(lines(WEALTH), 'Venus');
    expect(venus.roles).toEqual([
      { activation: 'owns', house: 2 },
      { activation: 'occupies', house: 2 },
    ]);
    expect(venus.reasons.against).toContain('house');
    expect(Object.keys(MARRIAGE_TIMING.leans)).not.toContain('neutralHouses');
  });

  it('malefic-occupant houses are per domain: wealth names the 2nd, a domain without them none', () => {
    expect(md(lines(WEALTH), 'Saturn').reasons.against).toContain('maleficoccupant');
    const none = { ...WEALTH, leans: {} };
    expect(md(lines(none), 'Saturn').reasons.against).not.toContain('maleficoccupant');
  });

  it("only the listed houses activate: education's [5] leaves the 4th lord out", () => {
    const EDUCATION: PeriodLineSpec = {
      ...WEALTH,
      domain: 'education',
      houses: [5],
      houseRules: { 5: W2 },
      karakas: ['Mercury'],
      leans: {},
      cautionHouses: [],
    };
    const ws = lines(EDUCATION);
    expect(ws.some((w) => w.period.lord === 'Sun')).toBe(true); // 5th lord
    expect(ws.some((w) => w.period.lord === 'Moon')).toBe(false); // 4th lord, in the 4th
  });

  it("health: a lord in a dusthana gives the reason 'dusthana', never the house number", () => {
    const HEALTH: PeriodLineSpec = {
      ...WEALTH,
      domain: 'health',
      houses: [1],
      houseRules: { 1: W2 },
      karakas: ['Sun'],
      leans: { maleficOccupied: [1] },
      cautionHouses: [],
    };
    // Mars, the lagna lord, in Scorpio: the 8th.
    const mars = md(lines(HEALTH, set({ Mars: 'Scorpio 10' })), 'Mars');
    expect(mars.house).toBe(8);
    expect(mars.reasons.against).toContain('dusthana');
    expect(mars.reasons.against).not.toContain('house');
  });

  it('career hooks: 48.9 (10th lord with a trikona lord) and 48.17b-18a (10th-1st exchange)', () => {
    const CAREER: PeriodLineSpec = {
      ...WEALTH,
      domain: 'career',
      houses: [10],
      houseRules: { 10: W2 },
      karakas: [],
      leans: {},
      cautionHouses: [],
      leanHooks: [
        lordJoinedByLords({ lord: 10, joinedBy: [5, 9], reason: 'joinedTrikonaLord' }),
        lordsExchange({ houses: [10, 1], reason: 'exchangeLagna' }),
      ],
    };
    // Saturn (10th lord) with Jupiter (9th lord) in Gemini.
    const joined = md(lines(CAREER, set({ Saturn: 'Gemini 5' })), 'Saturn');
    expect(joined.reasons.for).toContain('joinedTrikonaLord');
    expect(joined.reasons.for).not.toContain('exchangeLagna');
    // Saturn in Aries (the 1st) and Mars, the lagna lord, in Capricorn (the 10th).
    const ws = lines(CAREER, set({ Saturn: 'Aries 5' }));
    expect(md(ws, 'Saturn').reasons.for.at(-1)).toBe('exchangeLagna');
    expect(md(ws, 'Mars').reasons.for).toContain('exchangeLagna');
    expect(md(ws, 'Mars').roles).toEqual([{ activation: 'occupies', house: 10 }]);
    // Without the exchange the hook does not apply.
    const plain = lines(CAREER, set({ Saturn: 'Aries 5', Mars: 'Leo 1' }));
    expect(md(plain, 'Saturn').reasons.for).not.toContain('exchangeLagna');
  });
});

describe('item 6 in the report: an unread strength family', () => {
  const strength = testRule({
    id: 'marriage.strength.test-7th-lord-strong',
    domain: 'marriage',
    family: 'strength',
    precedence: 'dignity',
    fire: () => insufficient('FACT_NOT_COMPUTED', ['strength.shadbala']),
  });
  const opts = { asOf: '2026-10-20' as IsoDate, gender: 'female' as const };
  const report = (rules: readonly Rule[]) => {
    const r = buildReport(positionsChart(SAMPLE_A), NORTH_INDIAN_V1, 'en', { ...opts, rules });
    if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
    return r.value.domains.find((d) => d.domain === 'marriage');
  };

  it('is listed with its unevaluated rule and changes neither the row nor the state', () => {
    const before = report(RULES);
    const after = report([...RULES, strength]);
    expect(after?.decisionRow).toBe(before?.decisionRow);
    expect(after?.state).toBe(before?.state);
    const fam = after?.families.find((f) => f.family === 'strength' && f.frame === 'lagna');
    expect(fam?.unevaluatedLabels.length).toBeGreaterThan(0);
  });
});
