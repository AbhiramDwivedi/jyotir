/** Longitude arithmetic: sign, nakshatra and pada, ported from reference/python/horoscope/chart.py. */
import type { Graha, NakshatraIndex, Pada, SignIndex } from '../contracts.js';
import { pyFloorDiv, pyMod } from './pymath.js';
import { DASHA_ORDER } from './tables.js';

export const NAK_SPAN = 40 / 3; // 13 deg 20'
export const PADA_SPAN = 10 / 3; // 3 deg 20' (also one navamsa)

/**
 * Longitude in [0, 360). Python's `deg % 360.0` can round a tiny negative
 * input up to exactly 360.0; that is folded to 0 here (unreachable for
 * Swiss Ephemeris output, which is already in range).
 */
export function norm(deg: number): number {
  const m = pyMod(deg, 360);
  return m >= 360 ? 0 : m;
}

export function signIndex(lon: number): SignIndex {
  return Math.trunc(pyFloorDiv(norm(lon), 30)) as SignIndex;
}

/** Degrees within the sign, as chart.py computes it (lon - sign * 30). */
export function degInSign(lon: number): number {
  const l = norm(lon);
  return l - signIndex(l) * 30;
}

/**
 * Index of the pada (0..107) containing the longitude. Works in units of one
 * pada via lon*3/10, so exact boundaries such as 90.0 don't fall to the
 * previous division through float error in 10/3 (chart.py's trick).
 */
export function padaUnits(lon: number): number {
  return Math.min(Math.trunc(pyFloorDiv(norm(lon) * 3, 10)), 107);
}

export function nakshatra(lon: number): { index: NakshatraIndex; pada: Pada } {
  const p = padaUnits(lon);
  return { index: Math.floor(p / 4) as NakshatraIndex, pada: ((p % 4) + 1) as Pada };
}

export function nakshatraLord(index: NakshatraIndex): Graha {
  return DASHA_ORDER[index % 9] ?? 'Ketu';
}

/** House (1..12) of a sign counted from a reference sign (whole-sign). */
export function houseFrom(sign: SignIndex, ref: SignIndex): number {
  return pyMod(sign - ref, 12) + 1;
}

/** Sign `n` signs on from `sign`, counted inclusively (n = 7 is the 7th sign). */
export function nthSign(sign: SignIndex, n: number): SignIndex {
  return pyMod(sign + n - 1, 12) as SignIndex;
}
