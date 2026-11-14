/**
 * Ashtakavarga (BPHS ch. 66, "Ashtakavarga", Santhanam's numbering; the same tables in
 * B.V. Raman, "Ashtakavarga System of Prediction", ch. 2). For each of the seven grahas the
 * eight contributors (the seven grahas and the lagna) give one benefic point (bindu) to the
 * houses counted from themselves listed below. Bhinnashtakavarga (BAV) is the per-graha
 * 12-sign table; Sarvashtakavarga (SAV) is their sum. Rahu and Ketu take no part.
 *
 * The totals are fixed whatever the chart: Sun 48, Moon 49, Mars 39, Mercury 54, Jupiter 56,
 * Venus 52, Saturn 39; SAV 337. The lagna's points are part of each graha's BAV; the lagna has
 * no BAV of its own here.
 */
import type { SignIndex } from '../contracts.js';
import type { SevenGraha } from '../chart/tables.js';

export type AshtakavargaContributor = SevenGraha | 'Lagna';

export const SEVEN_GRAHAS: readonly SevenGraha[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

export const AV_CONTRIBUTORS: readonly AshtakavargaContributor[] = [...SEVEN_GRAHAS, 'Lagna'];

type Table = Readonly<Record<AshtakavargaContributor, readonly number[]>>;

/** Benefic houses (1-12, counted from the contributor) for each graha's BAV, BPHS 66. */
export const BENEFIC_HOUSES: Readonly<Record<SevenGraha, Table>> = {
  Sun: {
    Sun: [1, 2, 4, 7, 8, 9, 10, 11],
    Moon: [3, 6, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [3, 5, 6, 9, 10, 11, 12],
    Jupiter: [5, 6, 9, 11],
    Venus: [6, 7, 12],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [3, 4, 6, 10, 11, 12],
  },
  Moon: {
    Sun: [3, 6, 7, 8, 10, 11],
    Moon: [1, 3, 6, 7, 10, 11],
    Mars: [2, 3, 5, 6, 9, 10, 11],
    Mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    Jupiter: [1, 4, 7, 8, 10, 11, 12],
    Venus: [3, 4, 5, 7, 9, 10, 11],
    Saturn: [3, 5, 6, 11],
    Lagna: [3, 6, 10, 11],
  },
  Mars: {
    Sun: [3, 5, 6, 10, 11],
    Moon: [3, 6, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [3, 5, 6, 11],
    Jupiter: [6, 10, 11, 12],
    Venus: [6, 8, 11, 12],
    Saturn: [1, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 3, 6, 10, 11],
  },
  Mercury: {
    Sun: [5, 6, 9, 11, 12],
    Moon: [2, 4, 6, 8, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    Jupiter: [6, 8, 11, 12],
    Venus: [1, 2, 3, 4, 5, 8, 9, 11],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  Jupiter: {
    Sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Moon: [2, 5, 7, 9, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    Jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    Venus: [2, 5, 6, 9, 10, 11],
    Saturn: [3, 5, 6, 12],
    Lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  Venus: {
    Sun: [8, 11, 12],
    Moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Mars: [3, 5, 6, 9, 11, 12],
    Mercury: [3, 5, 6, 9, 11],
    Jupiter: [5, 8, 9, 10, 11],
    Venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Saturn: [3, 4, 5, 8, 9, 10, 11],
    Lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  Saturn: {
    Sun: [1, 2, 4, 7, 8, 10, 11],
    Moon: [3, 6, 11],
    Mars: [3, 5, 6, 10, 11, 12],
    Mercury: [6, 8, 9, 10, 11, 12],
    Jupiter: [5, 6, 11, 12],
    Venus: [6, 11, 12],
    Saturn: [3, 5, 6, 11],
    Lagna: [1, 3, 4, 6, 10, 11],
  },
};

/** Twelve bindu counts, index = sign (0 = Aries). */
export type SignPoints = readonly number[];

export interface Ashtakavarga {
  /** Bhinnashtakavarga per graha: bindus per sign (0-8), each graha's total is fixed. */
  readonly bav: Readonly<Record<SevenGraha, SignPoints>>;
  /** Per graha and contributor: the signs where that contributor gives a bindu (prastara rows). */
  readonly prastara: Readonly<
    Record<SevenGraha, Readonly<Record<AshtakavargaContributor, SignPoints>>>
  >;
  /** Sarvashtakavarga: the BAV sums per sign (total 337). */
  readonly sav: SignPoints;
}

/** Ashtakavarga from the D1 signs of the seven grahas and the lagna. */
export function ashtakavarga(
  signs: Readonly<Record<AshtakavargaContributor, SignIndex>>,
): Ashtakavarga {
  const bav = {} as Record<SevenGraha, number[]>;
  const prastara = {} as Record<SevenGraha, Record<AshtakavargaContributor, number[]>>;
  const sav = new Array<number>(12).fill(0);
  for (const g of SEVEN_GRAHAS) {
    const total = new Array<number>(12).fill(0);
    const rows = {} as Record<AshtakavargaContributor, number[]>;
    for (const c of AV_CONTRIBUTORS) {
      const row = new Array<number>(12).fill(0);
      for (const h of BENEFIC_HOUSES[g][c]) {
        const s = (signs[c] + h - 1) % 12;
        row[s] = 1;
        total[s] = (total[s] ?? 0) + 1;
        sav[s] = (sav[s] ?? 0) + 1;
      }
      rows[c] = row;
    }
    bav[g] = total;
    prastara[g] = rows;
  }
  return { bav, prastara, sav };
}
