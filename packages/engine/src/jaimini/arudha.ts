/**
 * Arudha padas of the twelve houses and of the grahas, per BPHS ch. 29 (Santhanam numbering).
 * ADR 0017 records the choices.
 *
 * Checked against the Sanskrit e-text at enjoylearningsanskrit.com (parashara/chapter-29) in
 * November 2026:
 * - BPHS 29.2-3: count the signs from a house to its lord; the same count from the lord gives
 *   the house's pada. The lagna's pada (AL) is the main one.
 * - BPHS 29.4-5: a pada cannot fall in the house itself or in its 7th. If it would fall in the
 *   house itself, the 10th from the house is the pada; if in the 7th, the 4th from the house.
 *   (Verse 5's examples: lord in the 4th gives the 4th; lord in the 7th gives the 10th.)
 *   Both cases are "the 10th from where the pada fell".
 * - BPHS 29.6: a graha's pada is counted the same way from the graha to its own sign.
 * - BPHS 29.7: for a house with two lords, and a graha with two signs, use the stronger.
 * - BPHS 29.31-36 call the 12th house's pada the dara pada; it is the upapada (UL).
 *
 * Given from memory, not checked against a source: Ketu as co-lord of Scorpio and Rahu as
 * co-lord of Aquarius (Jaimini tradition), and the order of the co-lord strength tests in
 * `strongerLord` (Jaimini Upadesa Sutras 2.3 as taught by Sanjay Rath).
 */
import type { Graha, SignIndex } from '../contracts.js';
import { SIGN_LORDS } from '../chart/tables.js';
import { houseFrom, norm, nthSign, signIndex } from '../chart/zodiac.js';

/** Lords of each sign, Aries first. Scorpio and Aquarius have a node as co-lord. */
export const JAIMINI_SIGN_LORDS: readonly (readonly Graha[])[] = SIGN_LORDS.map((lord, s) =>
  s === 7 ? [lord, 'Ketu'] : s === 10 ? [lord, 'Rahu'] : [lord],
);

export interface BhavaPada {
  readonly house: number; // 1..12 from the lagna
  readonly sign: SignIndex;
  /** The lord counted to (the stronger co-lord for Scorpio and Aquarius). */
  readonly lord: Graha;
  readonly pada: SignIndex;
}

export interface ArudhaPadas {
  /** Houses 1 to 12; padas[0] is AL and padas[11] is UL. */
  readonly padas: readonly BhavaPada[];
  readonly al: SignIndex;
  readonly ul: SignIndex;
}

export interface GrahaPada {
  readonly graha: Graha;
  /** The own sign counted to: the stronger of two by BPHS 29.7, or null when they are equal. */
  readonly ownSign: SignIndex | null;
  readonly pada: SignIndex | null;
  /** The pada from each own sign, so a caller can use either when `ownSign` is null. */
  readonly bySign: readonly { readonly sign: SignIndex; readonly pada: SignIndex }[];
}

type Lons = Readonly<Record<Graha, number>>;

const signOf = (lons: Lons, g: Graha): SignIndex => signIndex(lons[g]);
const occupants = (lons: Lons, s: SignIndex): number =>
  (Object.keys(lons) as Graha[]).filter((g) => signOf(lons, g) === s).length;

/** Raw count of BPHS 29.2: as far from `from` as `to` is from `from`. */
const countAgain = (from: SignIndex, to: SignIndex): SignIndex => nthSign(to, houseFrom(to, from));

/**
 * The stronger of two co-lords of `sign`, for padas (BPHS 29.7). The tests, in order:
 * 1. If one lord is in the sign itself and the other is not, use the other.
 * 2. Otherwise the lord sharing its sign with more grahas.
 * 3. Otherwise the lord with more degrees in its sign; a node's degrees are taken from 30.
 * If every test is equal, the first lord listed (the classical one).
 */
export function strongerLord(lons: Lons, sign: SignIndex, lords: readonly Graha[]): Graha {
  const [a, b] = lords;
  if (a === undefined) throw new Error(`sign ${String(sign)} has no lord`);
  if (b === undefined) return a;
  const aIn = signOf(lons, a) === sign;
  const bIn = signOf(lons, b) === sign;
  if (aIn !== bIn) return aIn ? b : a;
  const ca = occupants(lons, signOf(lons, a));
  const cb = occupants(lons, signOf(lons, b));
  if (ca !== cb) return ca > cb ? a : b;
  const deg = (g: Graha): number => {
    const d = norm(lons[g]) % 30;
    return g === 'Rahu' || g === 'Ketu' ? 30 - d : d;
  };
  return deg(b) > deg(a) ? b : a;
}

/** Pada of the house in `sign` (BPHS 29.2-5). */
export function bhavaPada(
  lons: Lons,
  sign: SignIndex,
  lords: readonly (readonly Graha[])[] = JAIMINI_SIGN_LORDS,
): { readonly lord: Graha; readonly pada: SignIndex } {
  const lord = strongerLord(lons, sign, lords[sign] ?? []);
  const raw = countAgain(sign, signOf(lons, lord));
  const pada = raw === sign || raw === nthSign(sign, 7) ? nthSign(raw, 10) : raw;
  return { lord, pada };
}

/** Arudha padas of all twelve houses counted from the lagna sign; AL and UL included. */
export function arudhaPadas(
  lons: Lons,
  lagnaSign: SignIndex,
  lords: readonly (readonly Graha[])[] = JAIMINI_SIGN_LORDS,
): ArudhaPadas {
  const padas = Array.from({ length: 12 }, (_, i) => {
    const sign = nthSign(lagnaSign, i + 1);
    return { house: i + 1, sign, ...bhavaPada(lons, sign, lords) };
  });
  return { padas, al: padas[0]?.pada ?? lagnaSign, ul: padas[11]?.pada ?? lagnaSign };
}

/**
 * Pada of each graha (BPHS 29.6): from the graha to its own sign, and as far again. For a graha
 * with two signs, the stronger sign is the one holding more grahas (BPHS 29.7); with equal
 * numbers the choice is left open. BPHS 29.4-5 speak of house padas, so they are not applied.
 */
export function grahaPadas(
  lons: Lons,
  lords: readonly (readonly Graha[])[] = JAIMINI_SIGN_LORDS,
): readonly GrahaPada[] {
  return (Object.keys(lons) as Graha[]).map((graha) => {
    const own = lords.flatMap((ls, s) => (ls.includes(graha) ? [s as SignIndex] : []));
    const bySign = own.map((sign) => ({ sign, pada: countAgain(signOf(lons, graha), sign) }));
    const [x, y] = bySign;
    let chosen = x ?? null;
    if (x && y) {
      const cx = occupants(lons, x.sign);
      const cy = occupants(lons, y.sign);
      chosen = cx === cy ? null : cx > cy ? x : y;
    }
    return { graha, ownSign: chosen?.sign ?? null, pada: chosen?.pada ?? null, bySign };
  });
}
