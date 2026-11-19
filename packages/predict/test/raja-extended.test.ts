/**
 * BPHS ch. 39-40 raja yogas and Adhi yoga (BPHS 37.5, Phaladipika 6.42).
 *
 * No published worked example was available in this session: B. V. Raman,
 * "Three Hundred Important Combinations", has example charts for Adhi yoga and
 * several raja yogas, but the book was not at hand and its chart data could
 * not be checked. So each case below is hand-built from the verse's own rule
 * (sign lords, whole-sign houses, BPHS 26.3-4 graha drishti), with a near miss,
 * and never from the code's output. An integrator with the book should replace
 * one case with a Raman chart.
 */
import type { Graha } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import { segmentFacts } from '../src/facts/segments.js';
import { factsView } from '../src/facts/view.js';
import { detectRajaExtended } from '../src/yogas/raja-extended.js';
import { positionsChart } from './positions.js';

type Planets = Record<Exclude<Graha, 'Ketu'>, string>;
/** Spread out so that no ch. 39-40 rule fires by accident in the base chart. */
const BASE: Planets = {
  Sun: 'Aries 10',
  Moon: 'Aries 20',
  Mars: 'Aries 5',
  Mercury: 'Aries 12',
  Jupiter: 'Aries 14',
  Venus: 'Aries 16',
  Saturn: 'Aries 18',
  Rahu: 'Aries 25',
};

const keys = (lagna: string | null, over: Partial<Planets>): string[] => {
  const facts = positionsChart({ lagna, planets: { ...BASE, ...over } });
  const [seg] = segmentFacts(facts);
  return detectRajaExtended(factsView(seg.value)).map((f) => f.key);
};

describe('Adhi yoga: benefics in the 6th, 7th and 8th (BPHS 37.5, Phaladipika 6.42)', () => {
  // Moon and lagna in Aries: Virgo is the 6th, Libra the 7th, Scorpio the 8th.
  const adhi: Partial<Planets> = {
    Sun: 'Libra 2',
    Mercury: 'Libra 10',
    Jupiter: 'Virgo 10',
    Venus: 'Scorpio 10',
  };
  it('from the Moon and from the lagna', () => {
    const k = keys('Aries 1', adhi);
    expect(k).toContain('adhi');
    expect(k).toContain('lagna-adhi');
  });
  it('from the Moon only when the birth time is unknown', () => {
    const k = keys(null, adhi);
    expect(k).toContain('adhi');
    expect(k).not.toContain('lagna-adhi');
  });
  it('near miss: Venus in Sagittarius, the 9th, breaks it', () => {
    const k = keys('Aries 1', { ...adhi, Venus: 'Sagittarius 10' });
    expect(k).not.toContain('adhi');
    expect(k).not.toContain('lagna-adhi');
  });
});

describe('BPHS ch. 39 and 40, Aries lagna', () => {
  it('39.33-34: the 5th lord (Sun) and the 9th lord (Jupiter) joined in Leo; not when apart', () => {
    expect(keys('Aries 1', { Sun: 'Leo 10', Mercury: 'Leo 12', Jupiter: 'Leo 14' })).toContain(
      'raja-5th-9th-lords',
    );
    // Jupiter in Libra aspects Aquarius, Aries and Gemini; the Sun in Leo aspects Aquarius only.
    expect(
      keys('Aries 1', { Sun: 'Leo 10', Mercury: 'Leo 12', Jupiter: 'Libra 14' }),
    ).not.toContain('raja-5th-9th-lords');
  });

  it('40.13: the lagna lord (Mars) in the 10th and the 10th lord (Saturn) in the lagna', () => {
    expect(keys('Aries 1', { Mars: 'Capricorn 10' })).toContain('raja-sambandha-1st-10th-exchange');
    // Mars in Aquarius is the 11th: no exchange.
    expect(keys('Aries 1', { Mars: 'Aquarius 10' })).not.toContain(
      'raja-sambandha-1st-10th-exchange',
    );
  });

  it('39.44-46: the Sun, Moon and Jupiter exalted gives the three-exalted grade', () => {
    const facts = positionsChart({
      lagna: 'Aries 1',
      planets: { ...BASE, Moon: 'Taurus 10', Jupiter: 'Cancer 10' },
    });
    const [seg] = segmentFacts(facts);
    const f = detectRajaExtended(factsView(seg.value)).find((x) => x.id === 'raja-exalted-count');
    expect(f?.grahas).toEqual(['Sun', 'Moon', 'Jupiter']);
    expect(f?.via).toEqual(['three exalted']);
    expect(keys('Aries 1', { Moon: 'Taurus 10', Jupiter: 'Leo 10' })).not.toContain(
      'raja-exalted-count',
    );
  });

  it('39.48: all benefics in kendras and all malefics in the 3rd, 6th and 11th', () => {
    // Waxing Moon (Libra, 7th), Mercury and Venus in Cancer (4th), Jupiter in Capricorn (10th);
    // Sun in Gemini (3rd), Mars in Virgo (6th), Saturn in Aquarius (11th).
    const chart: Partial<Planets> = {
      Sun: 'Gemini 25',
      Moon: 'Libra 10',
      Mercury: 'Cancer 5',
      Venus: 'Cancer 10',
      Jupiter: 'Capricorn 10',
      Mars: 'Virgo 10',
      Saturn: 'Aquarius 10',
    };
    expect(keys('Aries 1', chart)).toContain('raja-benefics-kendra-malefics-upachaya');
    expect(keys('Aries 1', { ...chart, Saturn: 'Pisces 10' })).not.toContain(
      'raja-benefics-kendra-malefics-upachaya',
    );
  });
});

describe('BPHS 39.39: Jupiter in its own sign in the 9th, with Venus or the 5th lord', () => {
  const found = (lagna: string, over: Partial<Planets>) => {
    const facts = positionsChart({ lagna, planets: { ...BASE, ...over } });
    const [seg] = segmentFacts(facts);
    return detectRajaExtended(factsView(seg.value)).find((f) => f.id === 'raja-jupiter-9th-venus');
  };
  it('Aries lagna: Jupiter in Sagittarius (the 9th, its own sign) with the 5th lord, the Sun', () => {
    const f = found('Aries 1', { Jupiter: 'Sagittarius 10', Sun: 'Sagittarius 20' });
    expect(f?.grahas).toEqual(['Sun', 'Jupiter']);
    expect(f?.via).toContain('with the 5th lord Sun');
  });
  it('Cancer lagna: Jupiter in Pisces with Mars, lord of the 5th and 10th', () => {
    const f = found('Cancer 1', { Jupiter: 'Pisces 10', Mars: 'Pisces 20' });
    expect(f?.grahas).toEqual(['Mars', 'Jupiter']);
  });
  it('Venus alone still counts, and the finding names Venus only', () => {
    const f = found('Cancer 1', { Jupiter: 'Pisces 10', Venus: 'Pisces 20' });
    expect(f?.grahas).toEqual(['Jupiter', 'Venus']);
    expect(f?.via).toEqual(['Jupiter in own sign in the 9th', 'with Venus']);
  });
  it('Venus and the 5th lord together name all three', () => {
    const f = found('Cancer 1', { Jupiter: 'Pisces 10', Mars: 'Pisces 20', Venus: 'Pisces 22' });
    expect(f?.grahas).toEqual(['Mars', 'Jupiter', 'Venus']);
  });
  it('near misses: the 5th lord elsewhere, Jupiter not in its own sign, or not in the 9th', () => {
    expect(found('Aries 1', { Jupiter: 'Sagittarius 10', Sun: 'Scorpio 20' })).toBeUndefined();
    // Cancer lagna, Jupiter exalted in Cancer (the lagna), not the 9th.
    expect(found('Cancer 1', { Jupiter: 'Cancer 10', Mars: 'Cancer 20' })).toBeUndefined();
    // Aries lagna, Jupiter in Pisces is the 12th.
    expect(found('Aries 1', { Jupiter: 'Pisces 10', Sun: 'Pisces 20' })).toBeUndefined();
  });
});
