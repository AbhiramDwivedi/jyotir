/**
 * M5 strength family and the timing "lacking strength" lean (ADR 0013, decision-tables.md
 * section 10.2): both read Shadbala's required minimum. Positions cannot give Shadbala, so the
 * charts state which grahas fall below it (test/positions.ts `lacksStrength`); the facts that
 * are independent of the code are the house lords of a Cancer lagna (Mars rules the 5th and
 * 10th) and that Rahu and Ketu have no Shadbala.
 */
import { describe, expect, it } from 'vitest';

import {
  RULES,
  factsView,
  isInsufficient,
  lacksStrength,
  periodLines,
  snapshotAt,
  strengthUnassessed,
} from '../src/index.js';
import { CAREER_TIMING } from '../src/timing/career.js';
import type { FactsView, Rule } from '../src/index.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

const PLANETS: PositionSpec['planets'] = {
  Sun: 'Sagittarius 10',
  Moon: 'Aries 20',
  Mars: 'Capricorn 10',
  Mercury: 'Capricorn 20',
  Jupiter: 'Pisces 10',
  Venus: 'Virgo 10',
  Saturn: 'Aquarius 10',
  Rahu: 'Gemini 10',
};
const view = (spec: PositionSpec): FactsView => {
  const f = positionsChart(spec);
  return factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
};
const rule = (id: string): Rule => {
  const r = RULES.find((x) => x.id === id);
  if (!r) throw new Error(id);
  return r;
};
const CAREER_STRONG = rule('career.strength.10th-lord-strong');
const CAREER_WEAK = rule('career.strength.10th-lord-weak');
const CHILDREN_STRONG = rule('children.strength.5th-lord-strong');
const lords = (r: Rule, v: FactsView): readonly string[] | string => {
  const m = r.evaluate(v, 'lagna');
  return isInsufficient(m) ? m.code : m.map((x) => x.baseFacts[0].graha);
};

describe('strength family (M5): the house lord against its Shadbala minimum', () => {
  it('Cancer lagna, Mars meets its minimum: the 10th and 5th lord are strong, not weak', () => {
    const v = view({ lagna: 'Cancer 10', planets: PLANETS, lacksStrength: [] });
    expect(lords(CAREER_STRONG, v)).toEqual(['Mars']);
    expect(lords(CAREER_WEAK, v)).toEqual([]);
    expect(lords(CHILDREN_STRONG, v)).toEqual(['Mars']);
  });

  it('Cancer lagna, Mars below its minimum: the 10th lord is weak, the 5th lord not strong', () => {
    const v = view({ lagna: 'Cancer 10', planets: PLANETS, lacksStrength: ['Mars'] });
    expect(lords(CAREER_STRONG, v)).toEqual([]);
    expect(lords(CAREER_WEAK, v)).toEqual(['Mars']);
    expect(lords(CHILDREN_STRONG, v)).toEqual([]);
  });

  it('a match cites the rupas and the required minimum', () => {
    const v = view({ lagna: 'Cancer 10', planets: PLANETS, lacksStrength: ['Mars'] });
    const m = CAREER_WEAK.evaluate(v, 'lagna');
    if (isInsufficient(m)) throw new Error(m.code);
    expect(m[0]?.facts.map((f) => f.path)).toEqual([
      'frames.lagna.houses.10.lord',
      'strength.shadbala.Mars.rupas',
      'strength.shadbala.Mars.requiredRupas',
    ]);
  });

  it('without the birth time the rules are insufficient with TIME_UNKNOWN, in both frames', () => {
    const v = view({ planets: PLANETS });
    for (const r of [CAREER_STRONG, CAREER_WEAK, CHILDREN_STRONG])
      for (const frame of r.frames) {
        const m = r.evaluate(v, frame);
        expect(isInsufficient(m) ? m.code : 'matched').toBe('TIME_UNKNOWN');
      }
  });

  it('with the time but no strength facts the rules are FACT_NOT_COMPUTED', () => {
    const v = view({ lagna: 'Cancer 10', planets: PLANETS });
    expect(lords(CAREER_STRONG, v)).toBe('FACT_NOT_COMPUTED');
  });
});

describe('timing lean: a period ruler lacks strength when its Shadbala falls short', () => {
  it('only the stated graha lacks strength; Rahu and Ketu never do', () => {
    const v = view({ lagna: 'Cancer 10', planets: PLANETS, lacksStrength: ['Venus'] });
    expect(lacksStrength(v, 'Venus')).toBe('shadbala');
    for (const g of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Saturn'] as const)
      expect(lacksStrength(v, g)).toBe(false);
    expect(lacksStrength(v, 'Rahu')).toBe(false);
    expect(lacksStrength(v, 'Ketu')).toBe(false);
  });

  it('without strength facts no graha lacks strength (no dignity proxy)', () => {
    // Venus is debilitated in Virgo: before M5 the proxy read that as lacking strength.
    const v = view({ lagna: 'Cancer 10', planets: PLANETS });
    expect(v.dignityIn('lagna', 'Venus')).toBe('debilitated');
    expect(lacksStrength(v, 'Venus')).toBe(false);
  });

  it('without strength facts the absence is explicit: FACT_NOT_COMPUTED on each reading', () => {
    const f = positionsChart({ lagna: 'Cancer 10', planets: PLANETS });
    const v = factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
    expect(strengthUnassessed(v, 'Venus')).toEqual({
      kind: 'insufficient',
      code: 'FACT_NOT_COMPUTED',
      missing: ['strength.shadbala'],
    });
    expect(strengthUnassessed(v, 'Rahu')).toBeUndefined();
    const lines = periodLines(f, CAREER_TIMING);
    expect(lines.windows.length).toBeGreaterThan(0);
    for (const w of lines.windows) {
      expect(w.weak).toBe(false);
      const g = w.period.lord;
      expect(w.strengthUnassessed?.code).toBe(
        g === 'Rahu' || g === 'Ketu' ? undefined : 'FACT_NOT_COMPUTED',
      );
    }
    expect(lines.diagnostics).toEqual([
      expect.objectContaining({ code: 'FACT_NOT_COMPUTED', path: '/strength/shadbala' }),
    ]);
  });

  it('with strength facts no reading carries the flag and no diagnostic is added', () => {
    const f = positionsChart({ lagna: 'Cancer 10', planets: PLANETS, lacksStrength: [] });
    const lines = periodLines(f, CAREER_TIMING);
    expect(lines.windows.length).toBeGreaterThan(0);
    expect(lines.windows.some((w) => w.strengthUnassessed !== undefined)).toBe(false);
    expect(lines.diagnostics).toEqual([]);
  });

  it('without the birth time the period lines say strength cannot be assessed', () => {
    const lines = periodLines(positionsChart({ planets: PLANETS }), CAREER_TIMING);
    expect(lines.windows).toEqual([]);
    expect(lines.diagnostics).toContainEqual(
      expect.objectContaining({
        code: 'TIME_UNKNOWN',
        path: '/strength/shadbala',
        message: 'career timing: strength (Shadbala) cannot be assessed without a birth time',
      }),
    );
  });
});

describe('marriage yoga BPHS 18.18: the karaka devoid of strength is Venus below its Shadbala minimum', () => {
  const YOGA = rule('marriage.yoga.moon-7th-lord-12th-weak-karaka');
  // Libra lagna: Moon in Aries is in the 7th, the 7th lord Mars is in Virgo, the 12th.
  // Venus in Virgo is debilitated.
  const CHART: PositionSpec['planets'] = {
    Sun: 'Leo 10',
    Moon: 'Aries 10',
    Mars: 'Virgo 10',
    Mercury: 'Leo 20',
    Jupiter: 'Leo 25',
    Venus: 'Virgo 20',
    Saturn: 'Libra 20',
    Rahu: 'Gemini 10',
  };
  const outcome = (v: FactsView): readonly string[] | string => {
    const m = YOGA.evaluate(v, 'lagna');
    return isInsufficient(m) ? m.code : m.map((x) => x.baseFacts.map((b) => b.graha).join('+'));
  };

  it('fires when Venus falls below its minimum, citing the Shadbala path', () => {
    const v = view({ lagna: 'Libra 10', planets: CHART, lacksStrength: ['Venus'] });
    expect(outcome(v)).toEqual(['Moon+Mars+Venus']);
    const m = YOGA.evaluate(v, 'lagna');
    if (isInsufficient(m)) throw new Error(m.code);
    expect(m[0]?.facts.map((f) => f.path)).toEqual([
      'frames.lagna.planetHouses.Moon',
      'frames.lagna.houses.7.lord',
      'frames.lagna.planetHouses.Mars',
      'strength.shadbala.Venus.rupas',
      'strength.shadbala.Venus.requiredRupas',
    ]);
  });

  it('does not fire when Venus meets its minimum, even though it is debilitated', () => {
    const v = view({ lagna: 'Libra 10', planets: CHART, lacksStrength: [] });
    expect(v.dignityIn('lagna', 'Venus')).toBe('debilitated');
    expect(outcome(v)).toEqual([]);
  });

  it('does not fire when another graha, not Venus, lacks strength', () => {
    const v = view({ lagna: 'Libra 10', planets: CHART, lacksStrength: ['Mars'] });
    expect(outcome(v)).toEqual([]);
  });

  it('is insufficient with TIME_UNKNOWN without the birth time', () => {
    expect(outcome(view({ planets: CHART }))).toBe('TIME_UNKNOWN');
  });

  it('is FACT_NOT_COMPUTED with the time but no strength facts, when both placements hold', () => {
    expect(outcome(view({ lagna: 'Libra 10', planets: CHART }))).toBe('FACT_NOT_COMPUTED');
  });

  it('simply does not fire, and is not insufficient, when the placements fail', () => {
    // Moon in Taurus is the 8th from a Libra lagna, so the first placement does not hold.
    const v = view({ lagna: 'Libra 10', planets: { ...CHART, Moon: 'Taurus 10' } });
    expect(outcome(v)).toEqual([]);
  });
});
