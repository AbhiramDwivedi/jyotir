/**
 * Semantic fixtures, decision-tables.md section 8, run through the whole
 * pipeline (FactsSource -> rules -> families -> frames -> table). Charts are
 * the spec's schematic examples; rules are the schematic ones in
 * fixtures/schematic-rules.ts plus the production example rule.
 */
import { describe, expect, it } from 'vitest';
import type { Aspect, Graha, SignIndex } from '@jyotir/engine';
import type { DomainEvaluation, DomainSpec, FamilyVerdict, Rule } from '../src/index.js';
import {
  MARRIAGE,
  PERSONALITY,
  SEVENTH_LORD_OWN_OR_EXALTED,
  evaluateDomain,
  insufficient,
} from '../src/index.js';
import { SIGN, chart, testRule } from './helpers.js';
import type { ChartSpec } from './helpers.js';
import {
  beneficAspect,
  karakaD9Own,
  karakaDignity,
  karakaDusthana,
  lordDignity,
  lordPlacement,
  maleficAspect,
  vargottamaRefs,
} from './fixtures/schematic-rules.js';

const asp = (from: Graha, sign: SignIndex, kind: Aspect['kind'] = 7): Aspect => ({
  from,
  target: { kind: 'sign', sign },
  kind,
});

function run(spec: DomainSpec, rules: readonly Rule[], c: ChartSpec): DomainEvaluation {
  const r = evaluateDomain(spec, rules, chart(c));
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
function runWithDiagnostics(spec: DomainSpec, rules: readonly Rule[], c: ChartSpec) {
  const r = evaluateDomain(spec, rules, chart(c));
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r;
}
const fv = (e: DomainEvaluation, family: string, frame: string): FamilyVerdict => {
  const v = e.verdict.families.find((x) => x.family === family && x.frame === frame);
  if (!v) throw new Error(`no verdict ${family}/${frame}`);
  return v;
};

const MARRIAGE_V = { ...MARRIAGE, vargottama: vargottamaRefs('marriage') };
const PERSONALITY_V = { ...PERSONALITY, vargottama: vargottamaRefs('personality') };

// Marriage schematic rules (section 6.2 inputs, simplified).
const MAR_RULES: readonly Rule[] = [
  ...beneficAspect('marriage', 7),
  ...maleficAspect('marriage', 7),
  SEVENTH_LORD_OWN_OR_EXALTED,
  lordDignity('marriage', 7, 'debilitated', ['debilitated', 'enemy'], 'afflicts'),
  ...lordPlacement('marriage', 7),
  karakaDignity('marriage', 'Venus', 'own', ['own', 'exalted', 'moolatrikona'], 'supports'),
  karakaDignity('marriage', 'Venus', 'debilitated', ['debilitated'], 'afflicts'),
  karakaDusthana('marriage', 'Venus'),
  karakaD9Own('Venus', [SIGN.Taurus, SIGN.Libra]),
];

/** Section 6.4 worked example M1 (schematic), without and with the birth time. */
const M1_NO_TIME: ChartSpec = {
  planets: {
    Mars: { sign: SIGN.Capricorn, dignity: 'exalted' },
    Venus: { sign: SIGN.Taurus, dignity: 'own', deg: 15 },
    Moon: { sign: SIGN.Leo, dignity: 'friend' },
    Saturn: { sign: SIGN.Aquarius, dignity: 'own' },
    Jupiter: { sign: SIGN.Gemini, dignity: 'enemy' },
  },
  d9: { lagna: SIGN.Gemini, signs: { Venus: SIGN.Taurus } },
  aspects: [asp('Jupiter', SIGN.Aries, 5)],
};
const M1: ChartSpec = { ...M1_NO_TIME, lagna: SIGN.Libra };

describe('V3/semantic/marriage/vargottama-1 (section 6.4)', () => {
  const e = () => run(MARRIAGE_V, MAR_RULES, M1);
  it('fires MAR-02 favourable', () => {
    expect(e().stated.inputs).toEqual({
      B: 'favourable',
      L: 'favourable',
      K: 'favourable',
      N: 'n/a',
    });
    expect(e().verdict.decisionRow).toBe('MAR-02');
    expect(e().verdict.state).toBe('favourable');
    expect(e().verdict.tableVersion).toBe('marriage@0.4.0-draft');
    expect(e().verdict.certainty).toBe('stable');
  });
  it('family verdicts as in the worked example', () => {
    expect(fv(e(), 'bhava', 'lagna').state).toBe('favourable');
    expect(fv(e(), 'bhava', 'moon').state).toBe('n/a');
    expect(fv(e(), 'bhavesh', 'lagna').state).toBe('favourable');
    expect(fv(e(), 'bhavesh', 'moon').state).toBe('favourable'); // Saturn own sign, 7th from the Moon
  });
  it('karaka: vargottama listed, one vargottama match, dusthana placement shown but not deciding', () => {
    const k = fv(e(), 'karaka', 'lagna');
    expect(k.state).toBe('favourable');
    expect(k.vargottama).toEqual(['Venus']);
    expect(k.because.map((x) => `${x.ruleId}:${x.precedence}:${x.direction}`)).toEqual([
      'marriage.karaka.test-venus-own:dignity:supports',
      'marriage.karaka.vargottama:dignity:supports',
      'marriage.karaka.test-venus-dusthana:placement:afflicts',
    ]);
  });
  it('no D9 karaka dignity match (dropped, listed under countedUnder)', () => {
    const d9 = fv(e(), 'karaka', 'D9');
    expect(d9.because).toEqual([]);
    expect(d9.state).toBe('n/a');
    expect(d9.countedUnder?.map((x) => x.ruleId)).toEqual(['marriage.karaka.test-venus-d9-own']);
  });
});

describe('V3/semantic/marriage/unknown-time-1 (section 6.5)', () => {
  const c = M1_NO_TIME;
  it('fires MAR-00 insufficient with a TIME_UNKNOWN info', () => {
    const r = runWithDiagnostics(MARRIAGE_V, MAR_RULES, c);
    expect(r.value.verdict.decisionRow).toBe('MAR-00');
    expect(r.value.verdict.state).toBe('insufficient');
    expect(r.diagnostics.map((d) => d.code)).toContain('TIME_UNKNOWN');
  });
  it('Moon-frame findings are still evaluated and shown', () => {
    const e = run(MARRIAGE_V, MAR_RULES, c);
    expect(fv(e, 'bhavesh', 'moon').state).toBe('favourable');
    expect(fv(e, 'bhavesh', 'lagna').state).toBe('insufficient');
  });
  it('a Moon sign change during the day: per-segment findings, every segment MAR-00, stable', () => {
    const e = run(MARRIAGE_V, MAR_RULES, {
      ...c,
      window: ['2000-01-01T00:00:00Z', '2000-01-01T23:59:59Z'],
      stated: '2000-01-01T12:00:00Z',
      moon: [
        { from: '2000-01-01T00:00:00Z', to: '2000-01-01T09:00:00Z', value: { sign: SIGN.Leo } },
        { from: '2000-01-01T09:00:00Z', to: '2000-01-01T23:59:59Z', value: { sign: SIGN.Virgo } },
      ],
    });
    expect(e.segments).toHaveLength(2);
    // the Moon-frame 7th lord differs per segment (Saturn, then Jupiter)
    expect(
      e.segments.map(
        (s) => s.value.families.find((f) => f.family === 'bhavesh' && f.frame === 'moon')?.state,
      ),
    ).toEqual(['favourable', 'challenging']);
    expect(e.verdict.bySegment).toHaveLength(1);
    expect(e.verdict.bySegment[0].value).toEqual({ state: 'insufficient', decisionRow: 'MAR-00' });
    expect(e.verdict.certainty).toBe('stable');
  });
});

describe('V3/semantic/marriage/contradiction-1', () => {
  it('B favourable, L challenging, K favourable, N mixed -> MAR-99', () => {
    const d9Bhava = (g: Graha, direction: 'supports' | 'afflicts') =>
      testRule({
        id: `marriage.bhava.test-d9-${g.toLowerCase()}-in-7th`,
        family: 'bhava',
        frames: ['D9'],
        precedence: 'placement',
        direction,
        fire: (v) => (v.houseOf('D9', g) === 7 ? [{ graha: g, varga: 'D9' }] : null),
      });
    const e = run(
      MARRIAGE_V,
      [...MAR_RULES, d9Bhava('Jupiter', 'supports'), d9Bhava('Saturn', 'afflicts')],
      {
        lagna: SIGN.Libra,
        planets: {
          Mars: { sign: SIGN.Cancer, dignity: 'debilitated' }, // 7th lord debilitated, in the 10th
          Venus: { sign: SIGN.Libra, dignity: 'own' },
          Moon: { sign: SIGN.Libra },
        },
        d9: {
          lagna: SIGN.Aries,
          signs: { Jupiter: SIGN.Libra, Saturn: SIGN.Libra, Venus: SIGN.Pisces },
        },
        aspects: [asp('Jupiter', SIGN.Aries)],
      },
    );
    expect(e.stated.inputs).toEqual({
      B: 'favourable',
      L: 'challenging',
      K: 'favourable',
      N: 'mixed',
    });
    expect(e.verdict.decisionRow).toBe('MAR-99');
    expect(e.verdict.state).toBe('mixed');
  });
});

describe('V3/semantic/marriage/insufficient-navamsa-1', () => {
  it('B = L = K = favourable, N insufficient (a D9 dignity rule needs an uncomputed fact) -> MAR-01', () => {
    const d9Strength = testRule({
      id: 'marriage.bhavesh.test-d9-lord-strength',
      family: 'bhavesh',
      frames: ['D9'],
      precedence: 'dignity',
      fire: () => insufficient('FACT_NOT_COMPUTED', ['strength.shadbala']),
    });
    const e = run(MARRIAGE_V, [...MAR_RULES, d9Strength], M1);
    expect(e.stated.inputs).toEqual({
      B: 'favourable',
      L: 'favourable',
      K: 'favourable',
      N: 'insufficient',
    });
    expect(e.verdict.decisionRow).toBe('MAR-01');
    expect(fv(e, 'bhavesh', 'D9').unevaluated?.[0]?.code).toBe('FACT_NOT_COMPUTED');
  });
});

describe('V3/semantic/marriage/two-challenging-silent-1', () => {
  it('B challenging, L challenging, K n/a, N challenging -> MAR-03', () => {
    const d9Afflict = testRule({
      id: 'marriage.bhava.test-d9-saturn-in-7th',
      family: 'bhava',
      frames: ['D9'],
      precedence: 'placement',
      direction: 'afflicts',
      fire: (v) => (v.houseOf('D9', 'Saturn') === 7 ? [{ graha: 'Saturn', varga: 'D9' }] : null),
    });
    const e = run(MARRIAGE_V, [...MAR_RULES, d9Afflict], {
      lagna: SIGN.Libra,
      planets: {
        Mars: { sign: SIGN.Cancer, dignity: 'debilitated' },
        Moon: { sign: SIGN.Libra },
        Venus: { sign: SIGN.Gemini, dignity: 'friend' },
      },
      d9: { lagna: SIGN.Aries, signs: { Saturn: SIGN.Libra } },
      aspects: [asp('Saturn', SIGN.Aries)],
    });
    expect(e.stated.inputs).toEqual({
      B: 'challenging',
      L: 'challenging',
      K: 'n/a',
      N: 'challenging',
    });
    expect(e.verdict.decisionRow).toBe('MAR-03');
  });
});

describe('V3/semantic/marriage/all-silent-1 and one-sided-challenging-1', () => {
  const quiet: ChartSpec = {
    lagna: SIGN.Libra,
    planets: { Mars: { sign: SIGN.Leo }, Moon: { sign: SIGN.Libra }, Venus: { sign: SIGN.Gemini } }, // Mars in the 11th
    d9: { lagna: SIGN.Aries, signs: { Venus: SIGN.Pisces } },
  };
  it('everything n/a -> MAR-97 no-indication, not mixed', () => {
    const e = run(MARRIAGE_V, MAR_RULES, quiet);
    expect(e.stated.inputs).toEqual({ B: 'n/a', L: 'n/a', K: 'n/a', N: 'n/a' });
    expect(e.verdict.decisionRow).toBe('MAR-97');
    expect(e.verdict.state).toBe('no-indication');
  });
  it('only B challenging -> MAR-98c leans-challenging, not mixed', () => {
    const e = run(MARRIAGE_V, MAR_RULES, { ...quiet, aspects: [asp('Saturn', SIGN.Aries)] });
    expect(e.stated.inputs).toEqual({ B: 'challenging', L: 'n/a', K: 'n/a', N: 'n/a' });
    expect(e.verdict.decisionRow).toBe('MAR-98c');
  });
});

describe('V3/semantic/marriage/same-graha-1', () => {
  it("Scorpio lagna, Venus own sign: counts under L only; K's copy in countedUnder, K = n/a", () => {
    const e = run(MARRIAGE_V, MAR_RULES, {
      lagna: SIGN.Scorpio,
      planets: { Venus: { sign: SIGN.Taurus, dignity: 'own' }, Moon: { sign: SIGN.Scorpio } },
      d9: { lagna: SIGN.Aries, signs: { Venus: SIGN.Pisces } },
    });
    expect(fv(e, 'bhavesh', 'lagna').state).toBe('favourable');
    const k = fv(e, 'karaka', 'lagna');
    expect(k.state).toBe('n/a');
    expect(k.countedUnder?.map((x) => x.ruleId)).toEqual(['marriage.karaka.test-venus-own']);
    expect(e.stated.inputs.K).toBe('n/a');
    expect(e.verdict.decisionRow).toBe('MAR-98'); // L favourable alone
  });
  it('vargottama Venus as lord and karaka counts under bhavesh only (section 3.3 + 2.2)', () => {
    const e = run(MARRIAGE_V, MAR_RULES, {
      lagna: SIGN.Scorpio,
      planets: { Venus: { sign: SIGN.Taurus, dignity: 'own' }, Moon: { sign: SIGN.Scorpio } },
      d9: { lagna: SIGN.Aries, signs: { Venus: SIGN.Taurus } },
    });
    expect(fv(e, 'bhavesh', 'lagna').because.map((x) => x.ruleId)).toContain(
      'marriage.bhavesh.vargottama',
    );
    // Scorpio lagna: Taurus is the 7th, so Venus is the 7th lord and the karaka (BPHS 32.34).
    // Since OQ-DT-20 (section 2.2, marriage@0.3.0-draft) the vargottama match is added once per
    // graha, in its highest role (section 2.3(b)): under L, so K has no vargottama copy to move.
    // K's own-sign copy has L's subject and kind (Venus, dignity) and moves under L.
    const k = fv(e, 'karaka', 'lagna');
    expect(k.countedUnder?.map((x) => x.ruleId)).toEqual(['marriage.karaka.test-venus-own']);
    expect(k.because).toEqual([]);
    expect(k.state).toBe('n/a');
  });
});

describe('V3/semantic/marriage/combust-own-sign-1', () => {
  it('own-sign match in overriddenBy, combustion afflicts on the exception rung, L = challenging', () => {
    const combust = testRule({
      id: 'marriage.bhavesh.7th-lord-combust',
      family: 'bhavesh',
      frames: ['lagna', 'moon'],
      precedence: 'exception',
      direction: 'afflicts',
      exceptionOf: 'marriage.bhavesh.7th-lord-own-or-exalted@1',
      fire: (v, f) => {
        const lord = v.houseLord(f, 7);
        return lord && v.planet(lord).combust
          ? [
              { graha: lord, varga: 'D1' },
              { graha: 'Sun', varga: 'D1' },
            ]
          : null;
      },
    });
    const e = run(MARRIAGE_V, [...MAR_RULES, combust], {
      lagna: SIGN.Aries,
      planets: {
        Venus: { sign: SIGN.Libra, dignity: 'own', combust: true }, // 7th lord in the 7th, own sign
        Sun: { sign: SIGN.Libra, dignity: 'debilitated' },
        Moon: { sign: SIGN.Aries },
      },
      d9: { lagna: SIGN.Aries, signs: { Venus: SIGN.Pisces } },
    });
    const l = fv(e, 'bhavesh', 'lagna');
    expect(l.state).toBe('challenging');
    expect(l.overriddenBy?.map((x) => x.ruleId)).toEqual([
      'marriage.bhavesh.7th-lord-own-or-exalted',
    ]);
    expect(l.because[0]).toMatchObject({
      ruleId: 'marriage.bhavesh.7th-lord-combust',
      precedence: 'exception',
    });
  });
});

describe('V3/semantic/marriage/vargottama-debilitated-1', () => {
  it('7th lord debilitated and vargottama: no vargottama match, listed, L challenging', () => {
    const e = run(MARRIAGE_V, MAR_RULES, {
      lagna: SIGN.Libra,
      planets: { Mars: { sign: SIGN.Cancer, dignity: 'debilitated' }, Moon: { sign: SIGN.Libra } },
      d9: { lagna: SIGN.Aries, signs: { Mars: SIGN.Cancer } },
    });
    const l = fv(e, 'bhavesh', 'lagna');
    expect(l.vargottama).toEqual(['Mars']);
    expect(l.because.map((x) => x.ruleId)).not.toContain('marriage.bhavesh.vargottama');
    expect(l.state).toBe('challenging');
  });
});

describe('V3/semantic/marriage/cancellation-1 (section 6.6, rule draft, verse NOT LOCATED)', () => {
  it('neecha bhanga (modifies) cancels debilitation; placement decides', () => {
    const nb = testRule({
      id: 'marriage.bhavesh.test-neecha-bhanga',
      family: 'bhavesh',
      precedence: 'exception',
      direction: 'modifies',
      exceptionOf: 'marriage.bhavesh.test-lord-debilitated@1',
      fire: (v, f) => {
        const lord = v.houseLord(f, 7);
        return lord && v.planet(lord).dignity === 'debilitated'
          ? [{ graha: lord, varga: 'D1' }]
          : null;
      },
    });
    const e = run(MARRIAGE_V, [...MAR_RULES, nb], {
      lagna: SIGN.Libra,
      planets: { Mars: { sign: SIGN.Cancer, dignity: 'debilitated' }, Moon: { sign: SIGN.Libra } }, // Mars in the 10th
      d9: { lagna: SIGN.Aries },
    });
    const l = fv(e, 'bhavesh', 'lagna');
    expect(l.overriddenBy?.map((x) => x.ruleId)).toEqual([
      'marriage.bhavesh.test-lord-debilitated',
    ]);
    expect(l.state).toBe('favourable'); // kendra placement, the next rung
  });
});

// ------------------------------------------------------------------ personality

const PER_RULES: readonly Rule[] = [
  ...beneficAspect('personality', 1),
  ...maleficAspect('personality', 1),
  lordDignity('personality', 1, 'own', ['own', 'exalted', 'moolatrikona'], 'supports'),
  lordDignity('personality', 1, 'debilitated', ['debilitated', 'enemy'], 'afflicts'),
  ...lordPlacement('personality', 1),
  karakaDignity('personality', 'Sun', 'enemy', ['enemy', 'debilitated'], 'afflicts'),
  karakaDignity('personality', 'Sun', 'own', ['own', 'exalted', 'moolatrikona'], 'supports'),
  karakaDignity('personality', 'Moon', 'own', ['own', 'exalted', 'moolatrikona'], 'supports'),
];

/** Section 7.4 worked example P1 (schematic). */
const P1: ChartSpec = {
  lagna: SIGN.Cancer,
  planets: {
    Moon: { sign: SIGN.Cancer, dignity: 'own', deg: 10 },
    Jupiter: { sign: SIGN.Pisces, dignity: 'own' },
    Saturn: { sign: SIGN.Capricorn, dignity: 'own' },
    Sun: { sign: SIGN.Taurus, dignity: 'enemy' },
  },
  aspects: [asp('Jupiter', SIGN.Cancer, 5), asp('Saturn', SIGN.Cancer, 7)],
};

describe('V3/semantic/personality/moon-in-lagna-1 (section 7.4)', () => {
  const e = () => run(PERSONALITY_V, PER_RULES, P1);
  it('one verdict per family, all with mergedFrames [moon], no Moon-frame verdicts', () => {
    expect(e().verdict.families.map((f) => `${f.family}/${f.frame}`)).toEqual([
      'bhava/lagna',
      'bhavesh/lagna',
      'karaka/lagna',
      'yoga/lagna',
    ]);
    for (const f of e().verdict.families) expect(f.mergedFrames).toEqual(['moon']);
  });
  it('B mixed (independent aspects), L favourable, K challenging with the Moon in countedUnder', () => {
    expect(e().stated.inputs).toEqual({
      B: 'mixed',
      L: 'favourable',
      K: 'challenging',
      Y: 'n/a',
    });
    expect(fv(e(), 'karaka', 'lagna').countedUnder?.map((x) => x.ruleId)).toEqual([
      'personality.karaka.test-moon-own',
    ]);
  });
  it('decisionRow PER-99', () => {
    expect(e().verdict.decisionRow).toBe('PER-99');
    expect(e().verdict.state).toBe('mixed');
  });
  it('the merge removes duplicates only: the lagna frame alone gives the same inputs', () => {
    const apart = run({ ...PERSONALITY_V, frames: ['lagna'] }, PER_RULES, P1);
    expect(apart.stated.inputs).toEqual(e().stated.inputs);
  });
});

describe('V3/semantic/personality/segmented-moon-1 (section 7.5)', () => {
  const e = () =>
    run(PERSONALITY_V, PER_RULES, {
      ...P1,
      planets: { ...P1.planets, Sun: { sign: SIGN.Gemini, dignity: 'neutral' } },
      aspects: [asp('Jupiter', SIGN.Cancer, 5)],
      window: ['2000-01-01T05:30:00Z', '2000-01-01T06:30:00Z'],
      stated: '2000-01-01T06:00:00Z',
      moon: [
        {
          from: '2000-01-01T05:30:00Z',
          to: '2000-01-01T05:50:00Z',
          value: { sign: SIGN.Gemini, deg: 28 },
        },
        {
          from: '2000-01-01T05:50:00Z',
          to: '2000-01-01T06:10:00Z',
          value: { sign: SIGN.Gemini, deg: 29 },
        },
        {
          from: '2000-01-01T06:10:00Z',
          to: '2000-01-01T06:30:00Z',
          value: { sign: SIGN.Cancer, dignity: 'own', deg: 0.1 },
        },
      ],
    });
  it('three elementary segments; the Moon frame merges only in the third', () => {
    expect(e().segments).toHaveLength(3);
    expect(e().segments.map((s) => s.value.moonMerged)).toEqual([false, false, true]);
  });
  it('bySegment merges equal adjacent states; differing states -> time-sensitive', () => {
    expect(e().verdict.bySegment.map((s) => [s.fromUtc, s.toUtc, s.value.decisionRow])).toEqual([
      ['2000-01-01T05:30:00Z', '2000-01-01T06:10:00Z', e().segments[0].value.decisionRow],
      ['2000-01-01T06:10:00Z', '2000-01-01T06:30:00Z', 'PER-02'],
    ]);
    expect(e().segments[0].value.decisionRow).not.toBe('PER-02');
    expect(e().verdict.certainty).toBe('time-sensitive');
  });
  it('the verdict is the state of the segment containing the stated time (06:00)', () => {
    expect(e().verdict.decisionRow).toBe(e().segments[1]?.value.decisionRow);
    expect(e().verdict.state).toBe(e().segments[1]?.value.state);
  });
});

describe('V3/semantic/personality/insufficient-karaka-1', () => {
  it('L favourable, B favourable, K insufficient (Moon strength on the dignity rung) -> PER-01', () => {
    const moonStrength = testRule({
      id: 'personality.karaka.test-moon-strength',
      domain: 'personality',
      family: 'karaka',
      precedence: 'dignity',
      fire: () => insufficient('FACT_NOT_COMPUTED', ['strength.shadbala.Moon']),
    });
    const e = run(PERSONALITY_V, [...PER_RULES, moonStrength], {
      ...P1,
      planets: { ...P1.planets, Sun: { sign: SIGN.Gemini, dignity: 'neutral' } },
      aspects: [asp('Jupiter', SIGN.Cancer, 5)],
    });
    expect(e.stated.inputs).toEqual({
      B: 'favourable',
      L: 'favourable',
      K: 'insufficient',
      Y: 'n/a',
    });
    expect(e.verdict.decisionRow).toBe('PER-01');
  });
});

describe('V3/semantic/personality/insufficient-below-rung-1', () => {
  it('bhavesh own sign (dignity) plus an unevaluated aspect-rung rule stays favourable', () => {
    const aspUnknown = testRule({
      id: 'personality.bhavesh.test-lord-aspected',
      domain: 'personality',
      family: 'bhavesh',
      precedence: 'aspect',
      fire: () => insufficient('FACT_NOT_COMPUTED', ['aspects.drishti-strength']),
    });
    const e = run(PERSONALITY_V, [...PER_RULES, aspUnknown], P1);
    const l = fv(e, 'bhavesh', 'lagna');
    expect(l.state).toBe('favourable');
    expect(l.unevaluated?.map((u) => u.ruleId)).toEqual(['personality.bhavesh.test-lord-aspected']);
  });
});

describe('robustness', () => {
  it('a rule emitting a match that is not its own is an error, not a silent pass', () => {
    const rogue: Rule = {
      ...SEVENTH_LORD_OWN_OR_EXALTED,
      id: 'marriage.bhavesh.rogue',
    };
    const r = evaluateDomain(MARRIAGE_V, [rogue], chart(M1));
    expect(r.ok).toBe(false);
  });
  it('rules of another domain are ignored', () => {
    // MARRIAGE now carries the M3b vargottama refs; without them nothing speaks
    const e = run({ ...MARRIAGE, vargottama: {} }, PER_RULES, M1);
    expect(e.verdict.decisionRow).toBe('MAR-97');
    // with vargottama configured, the framework's own vargottama match still speaks for Venus
    expect(run(MARRIAGE_V, PER_RULES, M1).stated.inputs).toEqual({
      B: 'n/a',
      L: 'n/a',
      K: 'favourable',
      N: 'n/a',
    });
  });
});
