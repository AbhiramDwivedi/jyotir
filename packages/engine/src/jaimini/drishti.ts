/**
 * Rashi drishti (sign aspects), per BPHS 8.2-3 (Santhanam numbering), checked against the
 * Sanskrit e-text at enjoylearningsanskrit.com (parashara/chapter-8) in November 2026.
 * A movable sign aspects the fixed signs and a fixed sign the movable signs, except the sign
 * next to it. A dual sign aspects the other dual signs. Grahas in a sign aspect as the sign does.
 * The result is the same as "movable: 5th, 8th, 11th; fixed: 3rd, 6th, 9th; dual: 4th, 7th,
 * 10th", which B.V. Raman tabulates ("Studies in Jaimini Astrology", art. 41-42).
 */
import type { Graha, SignIndex } from '../contracts.js';
import { signIndex } from '../chart/zodiac.js';

const SIGNS_12 = Array.from({ length: 12 }, (_, i) => i as SignIndex);

/** 0 movable (chara), 1 fixed (sthira), 2 dual (dvisvabhava). */
const modality = (s: SignIndex): number => s % 3;
const adjacent = (a: SignIndex, b: SignIndex): boolean =>
  (a - b + 12) % 12 === 1 || (b - a + 12) % 12 === 1;

/** The three signs that `sign` aspects, in zodiac order from Aries. */
export function rashiAspects(sign: SignIndex): readonly SignIndex[] {
  const m = modality(sign);
  const target = m === 0 ? 1 : m === 1 ? 0 : 2;
  return SIGNS_12.filter((t) => t !== sign && modality(t) === target && !adjacent(sign, t));
}

/** Does `from` aspect `to` by rashi drishti? The relation is mutual. */
export function rashiAspectsSign(from: SignIndex, to: SignIndex): boolean {
  return rashiAspects(from).includes(to);
}

/** The grahas that aspect `sign` by rashi drishti, from their sidereal longitudes. */
export function grahasAspectingSign(
  lons: Readonly<Partial<Record<Graha, number>>>,
  sign: SignIndex,
): readonly Graha[] {
  return (Object.entries(lons) as [Graha, number | undefined][])
    .filter(([, lon]) => lon !== undefined && rashiAspectsSign(signIndex(lon), sign))
    .map(([g]) => g);
}
