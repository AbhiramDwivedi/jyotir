/**
 * V3 Ashtakavarga invariants (plan M5 acceptance) and hand-derived cases.
 * - Invariants (independent of any chart, BPHS 66 and B.V. Raman, "Ashtakavarga System of
 *   Prediction", ch. 2): each graha's BAV total is fixed (Sun 48, Moon 49, Mars 39, Mercury 54,
 *   Jupiter 56, Venus 52, Saturn 39), SAV totals 337, every sign holds 0-8 bindus.
 * - The per-contributor bindu counts as printed in those tables (e.g. the Sun's own BAV gets 8
 *   from the Sun, 4 from the Moon, ... 6 from the lagna).
 * - Hand-derived: all contributors in one sign, and one shifted contributor.
 * No published worked chart is reproduced here (none was available to check against).
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  AV_CONTRIBUTORS,
  ashtakavarga,
  type AshtakavargaContributor,
  type SignIndex,
} from '../src/index.js';

const TOTALS = { Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39 };

/** Bindus each contributor gives, in the order Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Lagna. */
const ROW_COUNTS: Readonly<Record<keyof typeof TOTALS, readonly number[]>> = {
  Sun: [8, 4, 8, 7, 4, 3, 8, 6],
  Moon: [6, 6, 7, 8, 7, 7, 4, 4],
  Mars: [5, 3, 7, 4, 4, 4, 7, 5],
  Mercury: [5, 6, 8, 8, 4, 8, 8, 7],
  Jupiter: [9, 5, 7, 8, 8, 6, 4, 9],
  Venus: [3, 9, 6, 5, 5, 9, 7, 8],
  Saturn: [7, 3, 6, 6, 4, 3, 4, 6],
};

const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);
const sign = fc.integer({ min: 0, max: 11 }).map((n) => n as SignIndex);
const chart = fc.record(
  Object.fromEntries(AV_CONTRIBUTORS.map((c) => [c, sign])) as Record<
    AshtakavargaContributor,
    fc.Arbitrary<SignIndex>
  >,
);

describe('Ashtakavarga invariants', () => {
  it('BAV totals are fixed, SAV is 337, each sign holds 0-8 bindus', () => {
    fc.assert(
      fc.property(chart, (signs) => {
        const av = ashtakavarga(signs);
        for (const [g, t] of Object.entries(TOTALS)) {
          const row = av.bav[g as keyof typeof TOTALS];
          expect(sum(row)).toBe(t);
          for (const b of row) expect(b >= 0 && b <= 8).toBe(true);
        }
        expect(sum(av.sav)).toBe(337);
        for (let s = 0; s < 12; s++) {
          const bySign = Object.values(av.bav).reduce((a, row) => a + (row[s] ?? 0), 0);
          expect(av.sav[s]).toBe(bySign);
        }
      }),
      { seed: 5, numRuns: 300 },
    );
  });

  it('each contributor gives the published number of bindus', () => {
    const all0 = Object.fromEntries(AV_CONTRIBUTORS.map((c) => [c, 0])) as Record<
      AshtakavargaContributor,
      SignIndex
    >;
    const av = ashtakavarga(all0);
    for (const [g, counts] of Object.entries(ROW_COUNTS)) {
      const rows = av.prastara[g as keyof typeof TOTALS];
      expect(AV_CONTRIBUTORS.map((c) => sum(rows[c]))).toEqual(counts);
    }
  });
});

describe('Ashtakavarga hand-derived', () => {
  it('everything in Aries: the Sun gets 3 bindus in Aries (1st from the Sun, Mars, Saturn)', () => {
    const all0 = Object.fromEntries(AV_CONTRIBUTORS.map((c) => [c, 0])) as Record<
      AshtakavargaContributor,
      SignIndex
    >;
    const av = ashtakavarga(all0);
    // Aries is the 1st house from every contributor; 1 is in the Sun, Mars and Saturn rows.
    expect(av.bav.Sun[0]).toBe(3);
    // Leo is the 5th: Mercury and Jupiter rows of the Sun's table.
    expect(av.bav.Sun[4]).toBe(2);
    // The 11th (Aquarius) is benefic from every contributor in the Sun's table except Venus
    // (6, 7, 12): 7.
    expect(av.bav.Sun[10]).toBe(7);
    // SAV of the 11th: of the 56 rows only two lack the 11th, the Venus row of the Sun's
    // table (6, 7, 12) and the Saturn row of Jupiter's table (3, 5, 6, 12).
    expect(av.sav[10]).toBe(54);
  });

  it('moving the lagna moves only the lagna row', () => {
    const base = Object.fromEntries(AV_CONTRIBUTORS.map((c) => [c, 0])) as Record<
      AshtakavargaContributor,
      SignIndex
    >;
    const moved = ashtakavarga({ ...base, Lagna: 3 });
    // The Sun's lagna row: houses 3, 4, 6, 10, 11, 12 from Cancer = Virgo, Libra, Sagittarius,
    // Aries, Taurus, Gemini.
    expect(moved.prastara.Sun.Lagna).toEqual([1, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 0]);
  });
});

/**
 * BPHS 66 (Santhanam), the benefic places of each contributor in each graha's BAV, typed from
 * the text (houses counted from the contributor, the contributor's own sign = 1). Order Sun,
 * Moon, Mars, Mercury, Jupiter, Venus, Saturn, Lagna, as in ROW_COUNTS.
 */
const BPHS_66: Readonly<Record<keyof typeof TOTALS, readonly (readonly number[])[]>> = {
  Sun: [
    [1, 2, 4, 7, 8, 9, 10, 11],
    [3, 6, 10, 11],
    [1, 2, 4, 7, 8, 9, 10, 11],
    [3, 5, 6, 9, 10, 11, 12],
    [5, 6, 9, 11],
    [6, 7, 12],
    [1, 2, 4, 7, 8, 9, 10, 11],
    [3, 4, 6, 10, 11, 12],
  ],
  Moon: [
    [3, 6, 7, 8, 10, 11],
    [1, 3, 6, 7, 10, 11],
    [2, 3, 5, 6, 9, 10, 11],
    [1, 3, 4, 5, 7, 8, 10, 11],
    [1, 4, 7, 8, 10, 11, 12],
    [3, 4, 5, 7, 9, 10, 11],
    [3, 5, 6, 11],
    [3, 6, 10, 11],
  ],
  Mars: [
    [3, 5, 6, 10, 11],
    [3, 6, 11],
    [1, 2, 4, 7, 8, 10, 11],
    [3, 5, 6, 11],
    [6, 10, 11, 12],
    [6, 8, 11, 12],
    [1, 4, 7, 8, 9, 10, 11],
    [1, 3, 6, 10, 11],
  ],
  Mercury: [
    [5, 6, 9, 11, 12],
    [2, 4, 6, 8, 10, 11],
    [1, 2, 4, 7, 8, 9, 10, 11],
    [1, 3, 5, 6, 9, 10, 11, 12],
    [6, 8, 11, 12],
    [1, 2, 3, 4, 5, 8, 9, 11],
    [1, 2, 4, 7, 8, 9, 10, 11],
    [1, 2, 4, 6, 8, 10, 11],
  ],
  Jupiter: [
    [1, 2, 3, 4, 7, 8, 9, 10, 11],
    [2, 5, 7, 9, 11],
    [1, 2, 4, 7, 8, 10, 11],
    [1, 2, 4, 5, 6, 9, 10, 11],
    [1, 2, 3, 4, 7, 8, 10, 11],
    [2, 5, 6, 9, 10, 11],
    [3, 5, 6, 12],
    [1, 2, 4, 5, 6, 7, 9, 10, 11],
  ],
  Venus: [
    [8, 11, 12],
    [1, 2, 3, 4, 5, 8, 9, 11, 12],
    [3, 5, 6, 9, 11, 12],
    [3, 5, 6, 9, 11],
    [5, 8, 9, 10, 11],
    [1, 2, 3, 4, 5, 8, 9, 10, 11],
    [3, 4, 5, 8, 9, 10, 11],
    [1, 2, 3, 4, 5, 8, 9, 11],
  ],
  Saturn: [
    [1, 2, 4, 7, 8, 10, 11],
    [3, 6, 11],
    [3, 5, 6, 10, 11, 12],
    [6, 8, 9, 10, 11, 12],
    [5, 6, 11, 12],
    [6, 11, 12],
    [3, 5, 6, 11],
    [1, 3, 4, 6, 10, 11],
  ],
};

describe('BPHS 66 contributor rows, house by house (all 56)', () => {
  it('the typed table matches the printed row counts', () => {
    for (const g of Object.keys(TOTALS) as (keyof typeof TOTALS)[])
      expect(BPHS_66[g].map((r) => r.length)).toEqual(ROW_COUNTS[g]);
  });

  // Contributors are spread over different signs, at two offsets, so the counting origin matters.
  for (const g of Object.keys(TOTALS) as (keyof typeof TOTALS)[])
    AV_CONTRIBUTORS.forEach((c, i) => {
      it(`${g}'s BAV, row of ${c}`, () => {
        for (const at of [0, 7]) {
          const signs = Object.fromEntries(
            AV_CONTRIBUTORS.map((x, j) => [x, ((at + j * 5) % 12) as SignIndex]),
          ) as Record<AshtakavargaContributor, SignIndex>;
          const from = signs[c];
          const want = new Set((BPHS_66[g][i] ?? []).map((h) => (from + h - 1) % 12));
          const expected = Array.from({ length: 12 }, (_, s) => (want.has(s) ? 1 : 0));
          expect(ashtakavarga(signs).prastara[g][c]).toEqual(expected);
        }
      });
    });
});
