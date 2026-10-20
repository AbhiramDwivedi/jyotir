/**
 * Two separate aspect systems, never merged:
 *
 * - Graha drishti (BPHS 26.3-4): every graha fully aspects the 7th sign from
 *   itself; Saturn, Jupiter and Mars also the 3rd/10th, 5th/9th and 4th/8th.
 *   Counted whole-sign (inclusive count from the graha's sign). The node
 *   aspects come from the profile and are editorial (docs/handoff/M2a.md).
 * - Rashi drishti (BPHS 8.2-5): movable signs aspect the fixed signs except
 *   the adjacent one, fixed signs aspect the movable signs except the
 *   adjacent one, dual signs aspect the other dual signs; grahas in a sign
 *   aspect the grahas in the signs it aspects.
 */
import type { Aspect, AspectTarget, Graha, SignIndex } from '../contracts.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import { GRAHAS } from './tables.js';
import { nthSign } from './zodiac.js';

/** Signs aspected by rashi drishti from each sign (index = aspecting sign). */
export const RASHI_DRISHTI: readonly (readonly SignIndex[])[] = Array.from(
  { length: 12 },
  (_, from) => {
    const q = from % 3; // 0 movable, 1 fixed, 2 dual
    return Array.from({ length: 12 }, (_, to) => to as SignIndex).filter((to) => {
      if (to === from) return false;
      if (q === 2) return to % 3 === 2;
      if (q === 0) return to % 3 === 1 && to !== (from + 1) % 12; // adjacent fixed sign is the next
      return to % 3 === 0 && to !== (from + 11) % 12; // adjacent movable sign is the previous
    });
  },
);

export interface RashiAspect {
  readonly from: Graha;
  readonly target: AspectTarget;
}

const occupantsOf = (signs: Readonly<Record<Graha, SignIndex>>, sign: SignIndex): Graha[] =>
  GRAHAS.filter((g) => signs[g] === sign);

/** Graha drishti: one sign aspect per (graha, kind), plus one graha aspect per occupant there. */
export function grahaDrishti(
  signs: Readonly<Record<Graha, SignIndex>>,
  profile: ConventionProfile,
): Aspect[] {
  const out: Aspect[] = [];
  for (const from of GRAHAS) {
    for (const kind of profile.grahaDrishti[from]) {
      const sign = nthSign(signs[from], kind);
      out.push({ from, target: { kind: 'sign', sign }, kind });
      // kind >= 3, so the aspected sign is never the graha's own sign.
      for (const g of occupantsOf(signs, sign))
        out.push({ from, target: { kind: 'graha', graha: g }, kind });
    }
  }
  return out;
}

/** Rashi drishti of each graha: the signs its sign aspects, and the grahas in them. */
export function rashiDrishti(signs: Readonly<Record<Graha, SignIndex>>): RashiAspect[] {
  const out: RashiAspect[] = [];
  for (const from of GRAHAS) {
    for (const sign of RASHI_DRISHTI[signs[from]] ?? []) {
      out.push({ from, target: { kind: 'sign', sign } });
      for (const g of occupantsOf(signs, sign))
        out.push({ from, target: { kind: 'graha', graha: g } });
    }
  }
  return out;
}

/** Groups of two or more grahas in the same sign, ordered by sign then graha order. */
export function conjunctions(signs: Readonly<Record<Graha, SignIndex>>): Graha[][] {
  const out: Graha[][] = [];
  for (let s = 0; s < 12; s++) {
    const group = occupantsOf(signs, s as SignIndex);
    if (group.length >= 2) out.push(group);
  }
  return out;
}
