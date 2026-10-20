/**
 * Chart geometry ported exactly from reference/python/horoscope/styles/north.py and south.py.
 * Unit square with y UP, as in the Python source; the SVG components flip y.
 */

const Q = 0.25;
const H = 0.5;
const T = 0.75;

export type Pt = readonly [number, number];

export interface NorthHouse {
  readonly polygon: readonly Pt[];
  /** Centre of the planet labels. */
  readonly text: Pt;
  /** Maximum label line width (fraction of the side). */
  readonly maxWidth: number;
  /** Position of the sign number. */
  readonly number: Pt;
}

/** North Indian: fixed houses, house 1 = top-centre diamond, then anticlockwise (north.py HOUSES). */
export const NORTH_HOUSES: Readonly<Record<number, NorthHouse>> = {
  1: {
    polygon: [
      [H, 1],
      [Q, T],
      [H, H],
      [T, T],
    ],
    text: [H, 0.76],
    maxWidth: 0.3,
    number: [H, 0.565],
  },
  2: {
    polygon: [
      [0, 1],
      [H, 1],
      [Q, T],
    ],
    text: [Q, 0.915],
    maxWidth: 0.28,
    number: [Q, 0.83],
  },
  3: {
    polygon: [
      [0, 1],
      [Q, T],
      [0, H],
    ],
    text: [0.075, T],
    maxWidth: 0.1,
    number: [0.175, T],
  },
  4: {
    polygon: [
      [0, H],
      [Q, T],
      [H, H],
      [Q, Q],
    ],
    text: [0.24, H],
    maxWidth: 0.3,
    number: [0.435, H],
  },
  5: {
    polygon: [
      [0, H],
      [Q, Q],
      [0, 0],
    ],
    text: [0.075, Q],
    maxWidth: 0.1,
    number: [0.175, Q],
  },
  6: {
    polygon: [
      [0, 0],
      [Q, Q],
      [H, 0],
    ],
    text: [Q, 0.085],
    maxWidth: 0.28,
    number: [Q, 0.17],
  },
  7: {
    polygon: [
      [H, 0],
      [Q, Q],
      [H, H],
      [T, Q],
    ],
    text: [H, 0.24],
    maxWidth: 0.3,
    number: [H, 0.435],
  },
  8: {
    polygon: [
      [H, 0],
      [T, Q],
      [1, 0],
    ],
    text: [T, 0.085],
    maxWidth: 0.28,
    number: [T, 0.17],
  },
  9: {
    polygon: [
      [1, 0],
      [T, Q],
      [1, H],
    ],
    text: [0.925, Q],
    maxWidth: 0.1,
    number: [0.825, Q],
  },
  10: {
    polygon: [
      [1, H],
      [T, Q],
      [H, H],
      [T, T],
    ],
    text: [0.76, H],
    maxWidth: 0.3,
    number: [0.565, H],
  },
  11: {
    polygon: [
      [1, H],
      [T, T],
      [1, 1],
    ],
    text: [0.925, T],
    maxWidth: 0.1,
    number: [0.825, T],
  },
  12: {
    polygon: [
      [1, 1],
      [T, T],
      [H, 1],
    ],
    text: [T, 0.915],
    maxWidth: 0.28,
    number: [T, 0.83],
  },
};

/** Sign index (0 = Aries) shown in North Indian house h (1..12) for a lagna sign (north.py cells). */
export const northHouseSign = (lagna: number, house: number): number => (lagna + house - 1) % 12;

/** South Indian: fixed signs, Pisces top-left, clockwise; null = centre (south.py SOUTH_GRID). */
export const SOUTH_GRID: readonly (readonly (number | null)[])[] = [
  [11, 0, 1, 2],
  [10, null, null, 3],
  [9, null, null, 4],
  [8, 7, 6, 5],
];

export interface SouthCell {
  readonly row: number;
  readonly col: number;
  readonly sign: number;
}

export const SOUTH_CELLS: readonly SouthCell[] = SOUTH_GRID.flatMap((r, row) =>
  r.flatMap((sign, col) => (sign === null ? [] : [{ row, col, sign }])),
);

/**
 * Greedy wrap of labels into lines no wider than maxWidth (base.py pack_lines), with an
 * approximate advance of 0.6 em per character in place of reportlab's font metrics.
 */
export function packLines(labels: readonly string[], maxWidth: number, fontSize: number): string[] {
  const width = (s: string): number => s.length * fontSize * 0.6;
  const lines: string[] = [];
  for (const lab of labels) {
    const last = lines[lines.length - 1];
    if (last !== undefined && width(`${last} ${lab}`) <= maxWidth)
      lines[lines.length - 1] = `${last} ${lab}`;
    else lines.push(lab);
  }
  return lines;
}
