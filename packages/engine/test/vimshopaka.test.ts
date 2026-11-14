/**
 * Vimshopaka bala against a published worked example: R. Santhanam, Brihat Parasara Hora
 * Sastra vol. 1 (Ranjan Publications, Delhi 1992), notes to ch. 7 slokas 26-27, pp. 98-99
 * (archive.org item heag_brihat-parasara-hora-sastra-vol-1-by-maharshi-parasara-commentary-
 * editor-tr).
 *
 * The chart is a male born 17 February 1984 at 22h 35m IST at New Delhi (also used in ch. 4).
 * Santhanam works the shadvarga Vimshopaka of Venus at 9s 4 deg 32' 39". Saturn is at
 * 202 deg 45' 38" (Libra) and the Moon at 134 deg 17' 00" (Leo) (ch. 4, p. 55). His table:
 *
 *   Rasi        Capricorn  Saturn  adhimitra   6 x 18 / 20 = 5.4
 *   Hora        Cancer     Moon    adhishatru  2 x  5 / 20 = 0.5
 *   Drekkana    Capricorn  Saturn  adhimitra   4 x 18 / 20 = 3.6
 *   Navamsa     Aquarius   Saturn  adhimitra   5 x 18 / 20 = 4.5
 *   Dvadasamsa  Aquarius   Saturn  adhimitra   2 x 18 / 20 = 1.8
 *   Trimsamsa   Taurus     Venus   own         1 x 20 / 20 = 1.0
 *
 * The book prints no total; the rows sum to 16.8. Only the signs of Venus, Saturn and the Moon
 * enter Venus's relations, so the other grahas' signs below are placeholders that are never read.
 */
import { describe, expect, it } from 'vitest';
import type { SevenGraha } from '../src/chart/tables.js';
import { vimshopakaOf } from '../src/strength/vimshopaka.js';

const dms = (d: number, m: number, s: number): number => d + m / 60 + s / 3600;

describe('Vimshopaka bala (Santhanam, BPHS vol. 1, ch. 7 example)', () => {
  it('matches the shadvarga table for Venus in the 17-2-1984 chart', () => {
    const venus = 9 * 30 + dms(4, 32, 39);
    const d1: Record<SevenGraha, number> = {
      Venus: 9,
      Saturn: 6,
      Moon: 4,
      // Not read for Venus (placeholders):
      Sun: 0,
      Mars: 0,
      Mercury: 0,
      Jupiter: 0,
    };
    const v = vimshopakaOf('Venus', venus, 'shadvarga', d1);
    expect(v.entries.map((e) => [e.varga, e.sign, e.lord, e.dignity, e.points])).toEqual([
      ['D1', 9, 'Saturn', 'adhimitra', 5.4],
      ['D2', 3, 'Moon', 'adhishatru', 0.5],
      ['D3', 9, 'Saturn', 'adhimitra', 3.6],
      ['D9', 10, 'Saturn', 'adhimitra', 4.5],
      ['D12', 10, 'Saturn', 'adhimitra', 1.8],
      ['D30', 1, 'Venus', 'own', 1],
    ]);
    expect(v.total).toBeCloseTo(16.8, 10);
    expect(v.grade).toBe('full');
  });
});
