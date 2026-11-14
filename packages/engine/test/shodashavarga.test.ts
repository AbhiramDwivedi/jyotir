/**
 * Shodashavarga signs against published tables.
 *
 * Source A: K.S. Charak, "A Study of the Vargas" (Institute of Vedic Astrology, New Delhi),
 * appendix "Tables for the Vargas": Table 4 (chaturthamsha), Table 9 (shodashamsha), Table 10
 * (vimshamsha) and Table 12 (bhamsha). Read from the archive.org scan in the item
 * 1050-jyotish-books-with-siderial-zodiac ("a study of the Vargas_K.S. Charak"). Each table row is
 * one division and gives the varga sign (1 = Aries) for each of the twelve rasis. We test one or
 * two rows of each, at the middle of the division.
 *
 * Source B: R. Santhanam, BPHS vol. 1 (Ranjan, Delhi 1992), notes to 6.33-41: the table of
 * shashtyamsha deities for an even sign, whose first row is Ghora at 29 deg 30' - 30 deg.
 *
 * We found no published chart that lists all sixteen varga signs, and the scan's tables for D24,
 * D40, D45 and D60 do not read cleanly. For those four the cases below are taken directly from
 * the verses: BPHS 6.22 (D24 from Leo in odd, Cancer in even signs), 6.29 (D40 from Aries in
 * odd, Libra in even signs), 6.31 (D45 from Aries, Leo, Sagittarius for movable, fixed, dual)
 * and 6.33 (D60 counted from the sign itself). D1, D2, D3, D9, D12 and D30 are checked against
 * Santhanam's worked example in vimshopaka.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { vargaSignAny, type ShodashaVargaId } from '../src/varga/shodasha.js';
import { shashtyamsaDeity } from '../src/varga/varga.js';

/** Charak's row, 1-based signs for Aries..Pisces, at `deg` within each rasi. */
const ROWS: readonly (readonly [ShodashaVargaId, number, readonly number[]])[] = [
  ['D4', 18.75, [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6]], // Table 4, 15 deg - 22 deg 30'
  ['D16', 15.9375, [9, 1, 5, 9, 1, 5, 9, 1, 5, 9, 1, 5]], // Table 9, row 9
  ['D20', 18.75, [1, 9, 5, 1, 9, 5, 1, 9, 5, 1, 9, 5]], // Table 10, row 13
  ['D20', 29.25, [8, 4, 12, 8, 4, 12, 8, 4, 12, 8, 4, 12]], // Table 10, row 20
  ['D27', 3.9, [4, 7, 10, 1, 4, 7, 10, 1, 4, 7, 10, 1]], // Table 12, row 4
];

describe('shodashavarga signs', () => {
  it("match Charak's varga tables", () => {
    for (const [id, deg, row] of ROWS) {
      const got = row.map((_, s) => vargaSignAny(id, s * 30 + deg) + 1);
      expect([id, deg, got]).toEqual([id, deg, row]);
    }
  });

  it('follow BPHS 6.22, 6.29, 6.31 and 6.33 where no clean table was found', () => {
    // [varga, sidereal longitude, expected sign index]
    const cases: readonly (readonly [ShodashaVargaId, number, number])[] = [
      ['D24', 0.5, 4], // Aries (odd): first siddhamsha is Leo
      ['D24', 30.5, 3], // Taurus (even): first is Cancer
      ['D24', 29.9, 3], // Aries, 24th part: Leo + 23 = Cancer
      ['D40', 30.2, 6], // Taurus (even): first khavedamsha is Libra
      ['D40', 89.9, 3], // Gemini (odd), 40th part: Aries + 39 = Cancer
      ['D45', 30.2, 4], // Taurus (fixed): first akshavedamsha is Leo
      ['D45', 60.2, 8], // Gemini (dual): Sagittarius
      ['D45', 9.9, 2], // Aries (movable), 15th part: Aries + 14 = Gemini
      ['D60', 0.2, 0], // Aries, first shashtyamsha: Aries itself
      ['D60', 29.9, 11], // Aries, 60th: 59 mod 12 = 11 on, Pisces
      ['D60', 47.7, 0], // Taurus 17 deg 42': part 35, 11 signs on from Taurus = Aries
    ];
    for (const [id, lon, want] of cases)
      expect([id, lon, vargaSignAny(id, lon)]).toEqual([id, lon, want]);
  });

  it("names the shashtyamsha deity, reversed in even signs (Santhanam's table)", () => {
    expect(shashtyamsaDeity(0.2)).toBe('Ghora');
    expect(shashtyamsaDeity(29.9)).toBe('Chandrarekha');
    expect(shashtyamsaDeity(30 + 29.75)).toBe('Ghora'); // even sign, 29 deg 30' - 30 deg
    expect(shashtyamsaDeity(30 + 29.25)).toBe('Rakshasa'); // even sign, 29 deg - 29 deg 30'
  });
});
