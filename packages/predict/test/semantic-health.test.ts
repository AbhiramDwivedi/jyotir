/**
 * Health semantic fixtures, decision-tables.md section 16.3 (rules and table of section 13), run
 * through the production table, rules and pipeline. Expected rows come from the spec, not the code.
 */
import { describe, expect, it } from 'vitest';
import type { RuleMatch } from '@jyotir/engine';
import type { DomainEvaluation, FamilyState, TableContext } from '../src/index.js';
import {
  DOMAIN_SPECS,
  HEALTH,
  HEALTH_TABLE,
  NORTH_INDIAN_V1,
  PERSONALITY,
  RULES,
  buildReport,
  countedUnderKey,
  decide,
  evaluateDomain,
  ruleKey,
  validateTable,
} from '../src/index.js';
import { forbiddenIn } from './health-forbidden.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

const S = (s: string): FamilyState =>
  ({ f: 'favourable', c: 'challenging', m: 'mixed', n: 'n/a', i: 'insufficient' })[
    s
  ] as FamilyState;
/** "nfnf" -> B=n/a, L=favourable, K=n/a, Y=favourable. */
const row = (code: string, lagnaAvailable = true): string => {
  const ctx: TableContext<'B' | 'L' | 'K' | 'Y'> = {
    lagnaAvailable,
    inputs: { B: S(code[0] ?? ''), L: S(code[1] ?? ''), K: S(code[2] ?? ''), Y: S(code[3] ?? '') },
  };
  const r = decide(HEALTH_TABLE, ctx);
  if (!r.ok) throw new Error(r.diagnostics[0].message);
  return r.value.row.id;
};

type Planets = PositionSpec['planets'];
/** fixtures/v3/rules/_bases.json "libra". */
const LIBRA: Planets = {
  Sun: 'Sagittarius 15',
  Moon: 'Aquarius 20',
  Mars: 'Leo 10',
  Mercury: 'Capricorn 5',
  Jupiter: 'Pisces 15',
  Venus: 'Scorpio 25',
  Saturn: 'Gemini 5',
  Rahu: 'Gemini 20',
};
const H1: Planets = {
  Sun: 'Aries 10',
  Moon: 'Leo 15',
  Mars: 'Aries 20',
  Mercury: 'Pisces 20',
  Jupiter: 'Sagittarius 15',
  Venus: 'Pisces 25',
  Saturn: 'Capricorn 10',
  Rahu: 'Taurus 10',
};
// The Moon sits in the lagna so the Moon frame merges into it: a Moon-sign lord elsewhere would
// add a second, separately read L (and K) and turn the fixture's inputs mixed.
const YOGA: Planets = {
  ...LIBRA,
  Moon: 'Libra 20',
  Venus: 'Virgo 20',
  Mars: 'Pisces 10',
  Jupiter: 'Pisces 15',
  Saturn: 'Gemini 5',
  Rahu: 'Gemini 20',
};

function health(lagna: string | null, planets: Planets): DomainEvaluation {
  const r = evaluateDomain(HEALTH, RULES, positionsChart({ lagna, planets }));
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
const fam = (e: DomainEvaluation, family: string, frame = 'lagna') =>
  e.stated.families.find((f) => f.family === family && f.frame === frame);
const keys = (ms: readonly RuleMatch[] | undefined): string[] => (ms ?? []).map(ruleKey);

/** Every string in a value, depth first. */
const strings = (v: unknown, out: string[] = []): string[] => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) for (const x of v) strings(x, out);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out);
  return out;
};

/** The health domain section and health period lines of the English report for one chart. */
function healthText(
  lagna: string | null,
  planets: Planets,
): { domain: string[]; timing: string[] } {
  const r = buildReport(positionsChart({ lagna, planets }), NORTH_INDIAN_V1, 'en', {
    asOf: '2026-10-20' as never,
    gender: 'female',
  });
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  const hd = r.value.domains.filter((d) => d.domain === 'health');
  expect(hd.length).toBe(1);
  return {
    domain: strings(hd),
    timing: strings(r.value.timing.filter((d) => d.domain === 'health')),
  };
}

describe('table-level fixtures (16.3)', () => {
  it('V3/semantic/health/unknown-time-1', () => {
    expect(row('nfnf', false)).toBe('HLT-00');
  });
  it('V3/semantic/health/known-time-silent-1', () => {
    expect(row('nnnn')).toBe('HLT-97');
  });
  it('V3/semantic/health/unknown-time-insufficient-1', () => {
    // Section 16.3: lagna frame unavailable, B insufficient.
    expect(row('innn', false)).toBe('HLT-00');
  });
  it('V3/semantic/health/insufficient-1', () => {
    expect(row('ifnf')).toBe('HLT-01');
  });
  it('V3/semantic/health/bhava-silent-1', () => {
    expect(row('nfnf')).toBe('HLT-02');
  });
  it('V3/semantic/health/insufficient-karaka-1', () => {
    expect(row('nnin')).toBe('HLT-01');
  });
  it('V3/semantic/health/yoga-lord-mixed-karaka-1', () => {
    expect(row('nfmf')).toBe('HLT-02');
  });
  it('V3/semantic/health/yoga-challenging-bhava-against-1', () => {
    expect(row('fcnc')).toBe('HLT-99');
  });
  it('V3/semantic/health/yoga-challenging-mixed-karaka-1', () => {
    expect(row('ncnc')).toBe('HLT-03');
    expect(row('ccmc')).toBe('HLT-03');
  });
  it('V3/semantic/health/all-silent-1', () => {
    expect(row('nnnn')).toBe('HLT-97');
  });
  it('V3/semantic/health/karaka-only-1', () => {
    expect(row('nnfn')).toBe('HLT-98');
  });
  it('V3/semantic/health/karaka-mixed-only-1', () => {
    expect(row('nnmn')).toBe('HLT-99');
  });
  it('V3/semantic/health/lean-1', () => {
    expect(row('ffnn')).toBe('HLT-98');
  });
  it('V3/semantic/health/lean-mixed-karaka-1', () => {
    expect(row('fnmn')).toBe('HLT-99');
  });
  it('V3/semantic/health/yoga-without-lord-1', () => {
    expect(row('nnnf')).toBe('HLT-98');
  });
  it('V3/semantic/health/lean-challenging-1', () => {
    expect(row('cnnn')).toBe('HLT-98c');
  });
  it('V3/semantic/health/lean-challenging-against-1', () => {
    expect(row('cnfn')).toBe('HLT-99');
  });
  it('V3/semantic/health/yoga-karaka-challenging-1', () => {
    expect(row('nncc')).toBe('HLT-98c');
  });
  it('V3/semantic/health/contradiction-1', () => {
    expect(row('ncnf')).toBe('HLT-99');
  });
  it('V3/semantic/health/mixed-karaka-not-contradiction-1', () => {
    expect(row('nfmf')).toBe('HLT-02');
  });
  it('V3/semantic/health/karaka-against-1', () => {
    expect(row('nfcf')).toBe('HLT-99');
  });
});

describe('chart fixtures (16.3)', () => {
  it('V3/semantic/health/example-h1', () => {
    const e = health('Sagittarius 10', H1);
    expect(e.stated.inputs).toMatchObject({
      B: 'favourable',
      L: 'favourable',
      K: 'favourable',
      Y: 'favourable',
    });
    expect(e.stated.decisionRow).toBe('HLT-02');
    // Section 13.4: in the lagna frame Jupiter in the 1st is L's kendra match (Jupiter is the
    // lagna lord), so B's placement match moves to countedUnder and nothing aspects Sagittarius.
    const b = fam(e, 'bhava');
    expect(keys(b?.countedUnder)).toContain('health.bhava.benefic-in-1st@1');
    expect(keys(b?.because)).toEqual([]);
    // In the Moon frame Jupiter aspects Leo; the Sun is the Moon-frame lord, so K moves under L.
    expect(keys(fam(e, 'bhava', 'moon')?.because)).toContain('health.bhava.benefic-aspects-1st@1');
    expect(keys(fam(e, 'karaka', 'moon')?.countedUnder)).toContain('health.karaka.sun-dignified@1');
    // Wording "bodily ease" (section 16.3).
    expect(healthText('Sagittarius 10', H1).domain.join('\n')).toContain('bodily ease');
  });

  it('V3/semantic/health/example-h1-contrast', () => {
    const planets = { ...H1, Venus: 'Aquarius 25' };
    const e = health('Sagittarius 10', planets);
    expect(e.stated.inputs).toMatchObject({
      B: 'favourable',
      L: 'favourable',
      K: 'favourable',
    });
    expect(e.stated.inputs.Y).not.toBe('favourable');
    expect(e.stated.decisionRow).toBe('HLT-98');
    const p = evaluateDomain(
      PERSONALITY,
      RULES,
      positionsChart({ lagna: 'Sagittarius 10', planets }),
    );
    if (!p.ok) throw new Error('personality failed');
    expect(p.value.stated.decisionRow).toBe('PER-02');
  });

  it('V3/semantic/health/yoga-challenging-1', () => {
    const e = health('Libra 10', YOGA);
    expect(e.stated.decisionRow).toBe('HLT-03');
    expect(e.stated.inputs).toMatchObject({ L: 'challenging', K: 'n/a', Y: 'challenging' });
    expect(keys(fam(e, 'yoga')?.because)).toContain('health.yoga.malefic-6th-lord-saturn-rahu@1');
    // Wording "needs care" (section 13.3, 16.3).
    expect(healthText('Libra 10', YOGA).domain.join('\n')).toContain('needs care');
  });

  it('V3/semantic/health/yoga-partial-1', () => {
    const e = health('Libra 10', { ...YOGA, Saturn: 'Taurus 5' });
    expect(e.stated.inputs.Y).toBe('n/a');
    expect(keys(fam(e, 'yoga')?.because)).toEqual([]);
  });

  it('V3/semantic/counting/subject-kind-1', () => {
    // Moon in Leo (merged frame): the Moon frame would otherwise read K afresh.
    const e = health('Leo 10', { ...LIBRA, Sun: 'Taurus 15', Moon: 'Leo 20' });
    const k = fam(e, 'karaka');
    const moved = (k?.countedUnder ?? []).find(
      (m) => ruleKey(m) === 'health.karaka.sun-debilitated-or-enemy@1',
    );
    expect(moved).toBeDefined();
    if (!moved) return;
    const by = e.stated.countedUnderBy.get(countedUnderKey(moved));
    expect(by && ruleKey(by.match)).toBe('health.bhavesh.lord-debilitated-or-enemy@1');
    expect(by && ruleKey(by.match)).not.toBe('health.bhavesh.lord-in-kendra-or-trikona@1');
    expect(e.stated.inputs.K).toBe('n/a');
  });

  it('V3/semantic/counting/yoga-not-moved-1', () => {
    const e = health('Sagittarius 10', H1);
    const y = fam(e, 'yoga');
    expect(keys(y?.because)).toContain('health.yoga.benefics-in-kendra-trikona@1');
    expect(y?.countedUnder ?? []).toEqual([]);
  });
});

describe('unknown birth time and row coverage', () => {
  it('lagna null on a real chart gives HLT-00', () => {
    const r = evaluateDomain(HEALTH, RULES, positionsChart({ lagna: null, planets: H1 }));
    if (!r.ok) throw new Error('failed');
    expect(r.value.stated.decisionRow).toBe('HLT-00');
    expect(r.value.stated.state).toBe('insufficient');
  });

  it('every row id is reached by some context', () => {
    const reached = new Set<string>();
    for (const b of 'fcmni')
      for (const l of 'fcmni')
        for (const k of 'fcmni') for (const y of 'fcmni') reached.add(row(b + l + k + y));
    reached.add(row('nnnn', false));
    expect([...reached].sort()).toEqual(HEALTH_TABLE.rows.map((r) => r.id).sort());
  });

  it('validateTable finds nothing uncovered, unreachable or leaking', () => {
    const v = validateTable(HEALTH_TABLE);
    expect(v.uncovered).toEqual([]);
    expect(v.unreachable).toEqual([]);
    expect(v.insufficientLeaks).toEqual([]);
  });

  it('health is registered', () => {
    expect(DOMAIN_SPECS.map((s) => s.domain)).toContain('health');
  });
});

describe('V3/semantic/health/no-forbidden-text-1', () => {
  const SIGNS = [
    'Aries',
    'Taurus',
    'Gemini',
    'Cancer',
    'Leo',
    'Virgo',
    'Libra',
    'Scorpio',
    'Sagittarius',
    'Capricorn',
    'Aquarius',
    'Pisces',
  ];
  // Planet sets chosen so that, across the 12 lagnas, the afflicting rules fire too: the Sun,
  // Mars, Jupiter and Venus debilitated with Mercury close to the Sun, and a set with exalted
  // and own-sign grahas and malefics aspecting many signs.
  const LOW: Planets = {
    Sun: 'Libra 10',
    Moon: 'Scorpio 5',
    Mars: 'Cancer 10',
    Mercury: 'Libra 15',
    Jupiter: 'Capricorn 10',
    Venus: 'Virgo 10',
    Saturn: 'Aries 10',
    Rahu: 'Taurus 10',
  };
  const HIGH: Planets = {
    Sun: 'Leo 10',
    Moon: 'Taurus 10',
    Mars: 'Capricorn 20',
    Mercury: 'Virgo 10',
    Jupiter: 'Cancer 5',
    Venus: 'Pisces 10',
    Saturn: 'Libra 20',
    Rahu: 'Aries 10',
  };
  const SETS: readonly (readonly [string, Planets])[] = [
    ['LIBRA', LIBRA],
    ['H1', H1],
    ['YOGA', YOGA],
    ['LOW', LOW],
    ['HIGH', HIGH],
  ];

  // One test per chart, so each report stays well inside the default timeout.
  const CHARTS = SETS.flatMap(([name, planets]) =>
    [...SIGNS.map((x) => `${x} 10`), null].map(
      (s) => [`${name} ${String(s)}`, s, planets] as const,
    ),
  );
  let seen = 0;
  let timing = 0;

  it.each(CHARTS)('no health string in the report of %s', (label, s, planets) => {
    const t = healthText(s, planets);
    for (const x of [...t.domain, ...t.timing]) {
      seen++;
      expect(forbiddenIn(x), `${label}: ${x}`).toBeNull();
    }
    timing += t.timing.length;
  });

  it('those reports gave the lint enough text to read', () => {
    expect(seen).toBeGreaterThan(1000);
    expect(timing).toBeGreaterThan(100);
  });

  it('those charts fire every health rule, so the lint reads every rule text', () => {
    const fired = new Set<string>();
    for (const [, planets] of SETS)
      for (const s of SIGNS) {
        const e = health(`${s} 10`, planets);
        for (const f of e.stated.families)
          for (const m of [...f.because, ...(f.countedUnder ?? [])]) fired.add(ruleKey(m));
      }
    const all = RULES.filter((r) => r.domain === 'health').map(
      (r) => `${r.id}@${String(r.version)}`,
    );
    expect(all.filter((k) => !fired.has(k))).toEqual([]);
  });
});
