/**
 * Ashtottari and Yogini dasha against published worked examples (ADR 0021).
 *
 * Ashtottari: P.V.R. Narasimha Rao, "Vedic Astrology: An Integrated Approach" (Sagar
 * Publications), Example 59 with Table 39, as reproduced at
 * astrosagesancient.blogspot.com/2023/10/ashtottari-dasa.html (the book attribution is from the
 * example and table numbers, not checked against the book). Moon at 24 deg Leo (144 deg) lies in
 * the Moon's group Magha to Uttaraphalguni (120 to 160 deg); 16 of its 40 deg remain, so the
 * balance is 0.4 * 15 = 6 years of the Moon, followed by Mars 8, Mercury 17 and Saturn 10 years.
 * The example gives no birth date, so the MD dates are checked as offsets from an arbitrary birth
 * instant (J2000). This example lies outside Saturn's group, where our Abhijit choice differs from
 * the book's 27-nakshatra table.
 *
 * Yogini: Rajeev Jhanji, "An Introduction to the Yogini Dasha", vedicastro.com/yogini1.aspx.
 * Moon at 7s 10 deg (220 deg) is in Anuradha (17); (17 + 3) mod 8 = 4 gives Bhramari, and with
 * half the nakshatra left the balance is 48 months * 400' / 800' = 2 years. The MDs then follow
 * Bhadrika 5, Ulka 6, Siddha 7, Sankata 8, Mangala 1. Again no birth date is given.
 *
 * Both match exactly up to floating-point rounding (1e-9 days).
 */
import { describe, expect, it } from 'vitest';
import { NORTH_INDIAN_V1 as P } from '../src/index.js';
import { ashtottari, ashtottariApplies } from '../src/dasha/ashtottari.js';
import { yogini } from '../src/dasha/yogini.js';

const YD = P.dasha.yearDays;
const BIRTH = 2451545.0;

describe('Ashtottari (BPHS 46.17-22)', () => {
  it('Narasimha Rao Example 59: Moon 24 Leo -> 6 years of Moon left, then Mars, Mercury, Saturn', () => {
    const a = ashtottari(144, BIRTH, P);
    expect(a.balance.lord).toBe('Moon');
    expect(a.balance.years).toBeCloseTo(6, 12);
    const mds = a.spans.filter((s) => s.level === 'MD').slice(0, 4);
    expect(mds.map((s) => s.lord)).toEqual(['Moon', 'Mars', 'Mercury', 'Saturn']);
    const ends = [6, 14, 31, 41].map((y) => BIRTH + y * YD);
    mds.forEach((s, i) => {
      expect(s.endJd).toBeCloseTo(ends[i] ?? NaN, 9);
    });
    expect(mds[0]?.startJd).toBeCloseTo(BIRTH - 9 * YD, 9);
  });

  it('46.17 applicability, hand-built: Rahu 5th from the lagna lord applies, in the lagna does not', () => {
    // Aries lagna (0), lagna lord Mars in Gemini (2): Rahu in Libra (6) is 5th from Mars.
    expect(ashtottariApplies(6, 2, 0)).toBe(true);
    // Rahu in Aries is 11th from Mars (not a kendra or trikona) and in the lagna anyway.
    expect(ashtottariApplies(0, 2, 0)).toBe(false);
    // Lagna lord in the lagna: Rahu in the lagna is "1st" from it but excluded by the verse.
    expect(ashtottariApplies(0, 0, 0)).toBe(false);
  });
});

describe('Yogini (BPHS 46.196-200)', () => {
  it('Jhanji: Moon 7s10 (Anuradha) -> 2 years of Bhramari left, then the cycle in order', () => {
    const y = yogini(220, BIRTH, P);
    expect(y.balance.yogini).toBe('Bhramari');
    expect(y.balance.years).toBeCloseTo(2, 12);
    const mds = y.spans.filter((s) => s.level === 'MD').slice(0, 6);
    expect(mds.map((s) => s.yogini)).toEqual([
      'Bhramari',
      'Bhadrika',
      'Ulka',
      'Siddha',
      'Sankata',
      'Mangala',
    ]);
    expect(mds.map((s) => s.lord)).toEqual(['Mars', 'Mercury', 'Saturn', 'Venus', 'Rahu', 'Moon']);
    const ends = [2, 7, 13, 20, 28, 29].map((n) => BIRTH + n * YD);
    mds.forEach((s, i) => {
      expect(s.endJd).toBeCloseTo(ends[i] ?? NaN, 9);
    });
  });
});
