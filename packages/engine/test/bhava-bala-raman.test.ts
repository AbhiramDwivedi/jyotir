/**
 * Bhava bala against a published worked example: B.V. Raman, "Graha and Bhava Balas" (Raman
 * Publications, Bangalore; archive.org scan of the 1996 printing, "Bhava and Graha
 * Balas_B.V.Raman 1996.pdf" in the item 1050-jyotish-books-with-siderial-zodiac), example 59
 * on pp. 98-99, with the bhava madhyas of example 8 (p. 21) and the lords' pindas of
 * example 58 (p. 93).
 *
 * The chart is Raman's Standard Horoscope, as in shadbala-raman.test.ts. The test feeds his
 * own longitudes and his own Shadbala pindas, so it checks the bhava bala arithmetic apart from
 * the ephemeris, the ayanamsa and the Shadbala variants of ADR 0013. Because the pindas are his,
 * no ADR 0013 difference reaches this table. Mercury is a full benefic for bhava drishti in
 * Raman too (his footnote to example 59), so ADR 0013 item 5 makes no difference here either.
 *
 * Inputs and Raman's own slips:
 * - The MC is 216 deg 36', the X madhya of example 8. Art. 7 prints the MC as 216 deg 30', but
 *   all of Raman's madhyas follow from 216 deg 36'.
 * - Example 59 prints the II madhya as 311 deg 10'. Example 8 and his own drishti kendras give
 *   331 deg 10'.
 * - Jupiter's pinda is 433.77 in example 59 and 433.71 in example 56. The test uses 433.77.
 *   Venus's is 376.25 in bhava IV and 376.15 in bhava IX and example 56. The test uses 376.15.
 * - Bhava IV's total is printed as 404.15, but his components sum to 404.35 (404.25 with
 *   Venus at 376.15). Bhava XII's total is printed as 426.76 (7.09 rupas), but his components
 *   389.21 + 40 + 97.55 sum to 526.76. Both are his addition slips; the test restates them.
 * - Single drishti values carry his rounding and small slips. Saturn on bhava I is printed as
 *   12.00 where 2 x (174 deg 4' - 150) / 4 = 12.03. Jupiter on bhava XI is printed as 20.00
 *   where 2 x (159 deg 52' - 150) = 19.74, which puts our net drishti on XI 0.23 below his. The
 *   Moon on bhava VIII is printed as 12.66 where (300 - 199 deg 53') / 2 / 4 = 12.52. Every
 *   other bhava agrees within 0.05. Hence a 0.25 virupa tolerance on drishti and total.
 *
 * Raman does not apply BPHS 27.30-31 (occupation and the day/night quarter rupa). The second
 * case checks those on the same chart, worked by hand from the verses (no published example
 * was found).
 */
import { describe, expect, it } from 'vitest';
import type { SevenGraha } from '../src/chart/tables.js';
import { bhavaBala, birthPeriod } from '../src/strength/bhava-bala.js';

const dms = (d: number, m: number, s = 0): number => d + m / 60 + s / 3600;

/** Raman's nirayana longitudes (art. 6). */
const LONS: Record<SevenGraha, number> = {
  Sun: dms(180, 53, 55),
  Moon: dms(311, 17, 19),
  Mars: dms(229, 30, 34),
  Mercury: dms(181, 31, 34),
  Jupiter: dms(84, 0, 49),
  Venus: dms(171, 9, 56),
  Saturn: dms(124, 22, 41),
};

/** Raman's Shadbala pindas as example 59 uses them (virupas). The Sun lords no bhava here. */
const PINDA: Record<SevenGraha, number> = {
  Sun: 424.24,
  Moon: 389.8,
  Mars: 298.14,
  Mercury: 537.02,
  Jupiter: 433.77,
  Venus: 376.15,
  Saturn: 389.21,
};

/** Example 8 madhyas (deg, min), and example 59 rows: lord, digbala, net drishti, total. */
const RAMAN: readonly [number, number, SevenGraha, number, number, number][] = [
  [298, 27, 'Saturn', 30, 54.18, 473.39],
  [331, 10, 'Jupiter', 40, 36.44, 510.21],
  [3, 53, 'Mars', 10, 58.99, 367.13],
  [36, 36, 'Venus', 0, 28.1, 404.25], // printed 404.15, a slip
  [63, 53, 'Mercury', 20, 11.57, 568.59],
  [91, 10, 'Moon', 40, 2.92, 432.72],
  [118, 27, 'Moon', 30, 5.7, 425.5],
  [151, 10, 'Mercury', 10, 32.51, 579.53],
  [183, 53, 'Venus', 20, 44.8, 440.95],
  [216, 36, 'Mars', 30, 44.51, 372.65],
  [243, 53, 'Jupiter', 40, 33.12, 506.89],
  [271, 10, 'Saturn', 40, 97.55, 526.76], // printed 426.76, a slip
];

const result = bhavaBala({
  shadbala: PINDA,
  planets: LONS,
  ascendant: dms(298, 27),
  mc: dms(216, 36),
  period: 'day',
});

describe('bhava bala, Raman example 59 (Standard Horoscope)', () => {
  it('matches the madhyas, lords, digbala, drishti and totals', () => {
    RAMAN.forEach(([d, m, lord, dig, drishti, total], i) => {
      const b = result.bhavas[i];
      expect(b?.bhava).toBe(i + 1);
      expect(Math.abs((b?.madhya ?? 0) - dms(d, m))).toBeLessThan(1 / 60);
      expect(b?.lord).toBe(lord);
      expect(b?.adhipati).toBe(PINDA[lord]);
      expect(b?.dig).toBe(dig);
      expect(Math.abs((b?.drishti ?? 0) - drishti)).toBeLessThan(0.25);
      expect(Math.abs((b?.raman ?? 0) - total)).toBeLessThan(0.25);
    });
  });

  it('applies BPHS 27.30-31 as worked by hand from the verses', () => {
    // Born 2h 6m p.m. with sunrise 5h 54m and sunset 5h 38m p.m. (art. 5): a day birth.
    expect(birthPeriod(0.4, 0.2, 0.7, 1.2)).toBe('day');
    // Sripati bhavas, sandhi to sandhi: Jupiter in VI (+60); Saturn in VII and Mars in X (-60);
    // the Sun and Mercury together in IX (+60 - 60). Day birth: the sirshodaya madhyas, V
    // (Gemini), VIII (Virgo), IX (Libra) and X (Scorpio), gain a quarter rupa.
    const occupation = [0, 0, 0, 0, 0, 60, -60, 0, 0, -60, 0, 0];
    const rising = [0, 0, 0, 0, 15, 0, 0, 15, 15, 15, 0, 0];
    result.bhavas.forEach((b, i) => {
      expect(b.occupation).toBe(occupation[i]);
      expect(b.rising).toBe(rising[i]);
      expect(b.total).toBeCloseTo(b.raman + b.occupation + b.rising, 9);
    });
  });
});
