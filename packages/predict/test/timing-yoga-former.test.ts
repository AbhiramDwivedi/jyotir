/**
 * Yoga-former leans in the period lines (yogas-in-readings, U3 stage A): a period whose lord
 * forms a yoga that the domain's yoga rules matched, after their gates, leans for it. Expected
 * values come from the rule conditions on schematic positions, not from the code's output.
 */
import { describe, expect, it } from 'vitest';
import type { Graha } from '@jyotir/engine';
import { periodLines } from '../src/index.js';
import { CAREER_TIMING } from '../src/timing/career.js';
import { WEALTH_TIMING } from '../src/timing/wealth.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

const mdWindow = (c: PositionSpec, spec: typeof CAREER_TIMING, lord: Graha) => {
  const w = periodLines(positionsChart(c), spec).windows.find(
    (x) => x.period.level === 'MD' && x.period.lord === lord,
  );
  if (!w) throw new Error(`no MD window for ${lord}`);
  return w;
};

/**
 * Virgo lagna: Mercury lords the lagna and the 10th (kendras), Venus the 9th (trikona). They
 * stand together in Gemini, the 10th house: BPHS 34.11-12 raja yoga. Mercury is in its own sign
 * and the 10th; Venus is in a kendra; the Sun is far from both, so neither is combust.
 */
const RAJA: PositionSpec = {
  lagna: 'Virgo 10',
  lacksStrength: [],
  planets: {
    Sun: 'Cancer 25',
    Moon: 'Virgo 25',
    Mars: 'Aries 10',
    Mercury: 'Gemini 5',
    Jupiter: 'Taurus 10',
    Venus: 'Gemini 20',
    Saturn: 'Leo 13',
    Rahu: 'Pisces 10',
  },
};

describe('career: the period of a graha forming a strong raja yoga leans +', () => {
  it('Mercury (forms the yoga) carries the rajaYoga reason', () => {
    expect(mdWindow(RAJA, CAREER_TIMING, 'Mercury').reasons.for).toContain('rajaYoga');
  });

  it('gated out: Venus below its Shadbala minimum, so the yoga is not counted and no lean', () => {
    const w = mdWindow({ ...RAJA, lacksStrength: ['Venus'] }, CAREER_TIMING, 'Mercury');
    expect(w.reasons.for).not.toContain('rajaYoga');
    expect(w.reasons.against).not.toContain('rajaYoga');
  });

  it('gated out: without strength facts the gate is unknown, so no lean', () => {
    const noStrength: PositionSpec = { lagna: 'Virgo 10', planets: RAJA.planets };
    const w = mdWindow(noStrength, CAREER_TIMING, 'Mercury');
    expect(w.reasons.for).not.toContain('rajaYoga');
  });

  it('a graha that does not form the yoga does not get the reason', () => {
    // Jupiter is a career karaka (window), but forms nothing here.
    expect(mdWindow(RAJA, CAREER_TIMING, 'Jupiter').reasons.for).not.toContain('rajaYoga');
  });
});

/**
 * Leo lagna: Mercury lords the 2nd and 11th, Jupiter the 5th. They stand together in Sagittarius
 * (the 5th house, Jupiter in its own sign): BPHS 41.16 dhana yoga, both strong and uncombust.
 */
const DHANA: PositionSpec = {
  lagna: 'Leo 10',
  lacksStrength: [],
  planets: {
    Sun: 'Aries 10',
    Moon: 'Taurus 20',
    Mars: 'Cancer 5',
    Mercury: 'Sagittarius 5',
    Jupiter: 'Sagittarius 20',
    Venus: 'Libra 5',
    Saturn: 'Capricorn 5',
    Rahu: 'Gemini 10',
  },
};

describe('wealth: the period of a graha forming a dhana yoga leans +', () => {
  it('Mercury and Jupiter both carry the dhanaYoga reason', () => {
    expect(mdWindow(DHANA, WEALTH_TIMING, 'Mercury').reasons.for).toContain('dhanaYoga');
    expect(mdWindow(DHANA, WEALTH_TIMING, 'Jupiter').reasons.for).toContain('dhanaYoga');
  });

  it('gated out when Jupiter lacks strength', () => {
    const c = { ...DHANA, lacksStrength: ['Jupiter'] as const };
    expect(mdWindow(c, WEALTH_TIMING, 'Mercury').reasons.for).not.toContain('dhanaYoga');
  });
});
