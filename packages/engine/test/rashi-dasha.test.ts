/**
 * Chara and Narayana dasha against published worked examples.
 *
 * Chara: P.V.R. Narasimha Rao, "Parasara's Chara Dasa" (vedicastrologer.org/articles/
 * pp_chara_dasa.pdf), Example 1: born 1963-08-07 21:14:34 IST, Sambalpur. The dasha is run on the
 * D-7 chart printed there, starting from Leo (the author's seed; ours defaults to the lagna, so
 * the test passes startSign). The printed list gives every sign, its years and its start date.
 *
 * Narayana: P.V.R. Narasimha Rao, "Vedic Astrology: An Integrated Approach" (Sagar, 2000),
 * Narayana dasa chapter, examples 63 to 65 (sign sequences only), and its table 40, where the
 * Saturn and Ketu rows for Cancer agree. Read through a reproduction of the chapter. We found no
 * published Narayana example that also prints the years, so the years, the seed and the
 * antardasha start are tested on one hand-built chart taken directly from the rules.
 */
import { describe, expect, it } from 'vitest';
import type { Graha, SignIndex } from '../src/contracts.js';
import { NORTH_INDIAN_V1 as P } from '../src/profile/north-indian.js';
import { isoToJd, jdToIsoUtc } from '../src/chart/instant.js';
import { charaDasha } from '../src/dasha/chara.js';
import { narayanaDasha, narayanaOrder } from '../src/dasha/narayana.js';
import { decidingLord } from '../src/dasha/rashi-dasha.js';

const at = (s: number, d: number, m = 0) => s * 30 + d + m / 60;
// Sign indices: Ar 0, Ta 1, Ge 2, Cn 3, Le 4, Vi 5, Li 6, Sc 7, Sg 8, Cp 9, Aq 10, Pi 11.

describe("chara dasha (Narasimha Rao, Parasara's Chara Dasa, example 1, D-7)", () => {
  const longitudes: Record<Graha, number> = {
    Sun: at(4, 24, 32),
    Moon: at(2, 27, 49),
    Mars: at(8, 16, 17),
    Mercury: at(7, 11, 40),
    Jupiter: at(11, 19, 8),
    Venus: at(6, 7, 31),
    Saturn: at(9, 14, 15),
    Rahu: at(8, 16, 40),
    Ketu: at(2, 16, 40),
  };
  const birthJdUt = isoToJd('1963-08-07T15:44:34Z');
  const d = charaDasha({ lagnaSign: 2, longitudes, birthJdUt }, P, { startSign: 4 });

  it('gives the printed signs and years', () => {
    expect(d.direction).toBe('forward');
    expect(d.sequence).toEqual(
      (
        [
          [4, 12],
          [5, 10],
          [6, 12],
          [7, 7],
          [8, 3],
          [9, 12],
          [10, 2],
          [11, 12],
          [0, 8],
          [1, 5],
          [2, 5],
          [3, 1],
        ] as const
      ).map(([sign, years]) => ({ sign, years })),
    );
  });

  it('starts each dasha on the printed date (within a day: the author uses another year length)', () => {
    const printed = [
      '1963-08-07',
      '1975-08-07',
      '1985-08-07',
      '1997-08-07',
      '2004-08-06',
      '2007-08-07',
      '2019-08-07',
      '2021-08-06',
      '2033-08-06',
      '2041-08-06',
      '2046-08-06',
      '2051-08-07',
    ];
    const mds = d.spans.filter((s) => s.level === 'MD' && s.cycle === 1);
    mds.forEach((s, i) => {
      const want = isoToJd(`${printed[i] ?? ''}T12:00:00Z`);
      expect(Math.abs(s.startJd - want), jdToIsoUtc(s.startJd)).toBeLessThan(1);
    });
    const ads = d.spans.filter((s) => s.level === 'AD' && s.parentSign === 4 && s.cycle === 1);
    expect(ads.map((s) => s.sign)).toEqual([5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4]);
  });
});

describe('narayana dasha', () => {
  const seq = (seed: SignIndex) => narayanaOrder(seed, { saturn: false, ketu: false }).order;

  it('follows the printed sequences of examples 63 to 65', () => {
    expect(seq(7)).toEqual([7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5, 0]); // seed Sc (fixed)
    expect(seq(11)).toEqual([11, 3, 7, 8, 0, 4, 5, 9, 1, 2, 6, 10]); // seed Pi (dual)
    expect(seq(9)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 11, 10]); // seed Cp (movable)
    const sat = narayanaOrder(3, { saturn: true, ketu: false }).order;
    expect(narayanaOrder(3, { saturn: false, ketu: true }).order).toEqual(sat);
    expect(sat.slice(0, 3)).toEqual([3, 4, 5]);
  });

  it('applies seed, years, second cycle and antardasha rules (hand-built chart)', () => {
    // Lagna Aries is empty; the 7th, Libra, holds Sun and Mercury, so Libra is the seed. Libra is
    // movable and the 9th from it (Gemini) is odd-footed, so the order is Li, Sc, Sg, ...
    const longitudes: Record<Graha, number> = {
      Sun: at(6, 10),
      Mercury: at(6, 20),
      Moon: at(1, 5),
      Mars: at(9, 5),
      Jupiter: at(3, 5),
      Venus: at(10, 5),
      Saturn: at(2, 5),
      Rahu: at(4, 5),
      Ketu: at(10, 5),
    };
    const n = narayanaDasha({ lagnaSign: 0, longitudes, birthJdUt: 2451545 }, P);
    expect(n.seed).toBe(6);
    expect(n.seedRule).toBe('more-grahas');
    // Li: Venus in Aq, 5th counting forward -> 4 years. Sc: Ketu (with Venus) beats Mars (alone),
    // Ketu in Aq is the 4th forward -> 3 years (BPHS 46.161).
    expect(n.sequence.slice(0, 2)).toEqual([
      { sign: 6, years: 4 },
      { sign: 7, years: 3 },
    ]);
    const mds = n.spans.filter((s) => s.level === 'MD');
    expect(mds[12]).toMatchObject({ sign: 6, years: 8, cycle: 2 });
    // ADs of Li: the AD seed is Li, its lord Venus is in Aq (odd), so Aq, Pi, Ar, ...
    const ads = n.spans.filter((s) => s.level === 'AD' && s.parentSign === 6 && s.cycle === 1);
    expect(ads.slice(0, 3).map((s) => s.sign)).toEqual([10, 11, 0]);
  });
});

describe('dual-lord choice (BPHS 46.164)', () => {
  it('takes the exalted lord even when the other has company', () => {
    // Scorpio: Mars exalted in Capricorn and alone; Ketu in Taurus with the Sun, so BPHS
    // 46.161 alone would pick Ketu.
    const signs: Record<Graha, SignIndex> = {
      Sun: 1,
      Moon: 3,
      Mars: 9,
      Mercury: 4,
      Jupiter: 5,
      Venus: 6,
      Saturn: 8,
      Rahu: 7,
      Ketu: 1,
    };
    expect(decidingLord(7, signs, { exaltationAdjust: true })).toBe('Mars');
  });
});
