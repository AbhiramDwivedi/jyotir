/**
 * Shared rules for the Jaimini rashi (sign) dashas: Chara (chara.ts) and Narayana (narayana.ts).
 * Variant choices are in docs/adr/0022-chara-narayana-dasha.md.
 *
 * Citations. BPHS verse numbers are those of the public e-text (enjoylearningsanskrit.com,
 * chapter 46), whose numbering we take to be Santhanam's (not checked against the print).
 * "Checked" means read verse by verse in that e-text's Sanskrit and transliteration in November
 * 2026; "memory" means not checked against any source.
 * - BPHS 46.155: the chara dasha of the signs from the lagna, each lasting up to its lord (checked).
 * - BPHS 46.156: padas of three signs from Aries; count forward in an odd pada and backward in an
 *   even one ("ojapade kramat ... vyutkramat same", checked).
 * - BPHS 46.157: Scorpio has the lords Mars and Ketu, Aquarius has Saturn and Rahu (checked).
 * - BPHS 46.158-159: both lords in the dual-lord sign give 12 years (checked).
 * - BPHS 46.159-160: one lord in the sign, the other elsewhere: the one elsewhere is taken; both
 *   elsewhere: the stronger (checked).
 * - BPHS 46.161-162: a lord with grahas beside it is stronger, then the one with more (checked).
 * - BPHS 46.163: then the sign's kind, movable, fixed and dual "in order" (we read movable as the
 *   strongest), then the lord giving more years (checked).
 * - BPHS 46.164: one lord exalted and the other elsewhere: take the exalted lord (checked). Where
 *   this stands among 46.161-163 is our reading: it decides first, as 46.159-160 do.
 * - BPHS 46.165: one year added for an exalted lord and one taken off for a debilitated lord
 *   (checked).
 * - Lord in its own sign gives 12 years: for the dual lords BPHS 46.158-159 (checked); for single
 *   lords a school convention, the general rule as K.N. Rao and P.V.R. Narasimha Rao state it
 *   (memory for K.N. Rao; checked in Narasimha Rao, "Parasara's Chara Dasa", vedicastrologer.org,
 *   example 1).
 * - The odd-footed group is Aries, Taurus, Gemini, Libra, Scorpio, Sagittarius (Narasimha Rao,
 *   ibid., "Chara Dasa Calculation", step 2: checked).
 */
import type { Graha, SignIndex } from '../contracts.js';
import { EXALT, GRAHAS, SIGN_LORDS, isNode } from '../chart/tables.js';
import { signIndex } from '../chart/zodiac.js';
import { pyMod } from '../chart/pymath.js';

/** Inputs every rashi dasha needs: sidereal longitudes, lagna sign and the birth instant. */
export interface RashiDashaInput {
  readonly lagnaSign: SignIndex;
  /** Sidereal longitude in degrees for each of the nine grahas (Ketu = Rahu + 180). */
  readonly longitudes: Readonly<Record<Graha, number>>;
  /** Birth instant, JD UT. The first dasha starts here (rashi dashas have no balance). */
  readonly birthJdUt: number;
}

export type RashiDashaLevel = 'MD' | 'AD';

export interface RashiDashaSpan {
  readonly level: RashiDashaLevel;
  readonly sign: SignIndex;
  /** Length in years (an AD is 1/12 of its MD). */
  readonly years: number;
  /** JD UT, inclusive. */
  readonly startJd: number;
  /** JD UT, exclusive. */
  readonly endJd: number;
  /** The MD sign for an AD; absent for an MD. */
  readonly parentSign?: SignIndex;
  /** 1 for the first round of twelve signs, 2 for the second, and so on. */
  readonly cycle: number;
}

export type Direction = 'forward' | 'backward';

export interface YearsOptions {
  /** Apply BPHS 46.165 (exalted lord +1, debilitated lord -1). */
  readonly exaltationAdjust: boolean;
}

export const sign = (n: number): SignIndex => pyMod(n, 12) as SignIndex;

/** Odd-footed (odd pada) signs: Ar, Ta, Ge, Li, Sc, Sg. The rest are even-footed. */
export const isOddFooted = (s: SignIndex): boolean => s % 6 < 3;

/** Odd sign in the ordinary sense (Aries, Gemini, ...). */
export const isOddSign = (s: SignIndex): boolean => s % 2 === 0;

/** 0 movable (chara), 1 fixed (sthira), 2 dual (dvisvabhava). */
export const modality = (s: SignIndex): 0 | 1 | 2 => (s % 3) as 0 | 1 | 2;

export const step = (s: SignIndex, n: number, dir: Direction): SignIndex =>
  sign(dir === 'forward' ? s + n : s - n);

/** Inclusive count of signs from `from` to `to` in the given direction (same sign = 1). */
export function countSigns(from: SignIndex, to: SignIndex, dir: Direction): number {
  return pyMod(dir === 'forward' ? to - from : from - to, 12) + 1;
}

export function signsOf(input: RashiDashaInput): Record<Graha, SignIndex> {
  const out = {} as Record<Graha, SignIndex>;
  for (const g of GRAHAS) out[g] = signIndex(input.longitudes[g]);
  return out;
}

/** Lords of a sign; Scorpio and Aquarius have two (BPHS 46.157). */
export function lordsOf(s: SignIndex): readonly Graha[] {
  if (s === 7) return ['Mars', 'Ketu'];
  if (s === 10) return ['Saturn', 'Rahu'];
  return [SIGN_LORDS[s] ?? 'Sun'];
}

export function grahasIn(signs: Readonly<Record<Graha, SignIndex>>, s: SignIndex): Graha[] {
  return GRAHAS.filter((g) => signs[g] === s);
}

/** Years from one lord by counting (BPHS 46.155-156), before the exaltation adjustment. */
function countedYears(s: SignIndex, lordSign: SignIndex): number {
  if (lordSign === s) return 12;
  return countSigns(s, lordSign, isOddFooted(s) ? 'forward' : 'backward') - 1;
}

function adjusted(
  g: Graha,
  s: SignIndex,
  lordSign: SignIndex,
  base: number,
  opts: YearsOptions,
): number {
  // The adjustment applies to counted years only (own sign stays 12), and to the seven grahas
  // only: the nodes' exaltation signs are disputed (ADR 0022).
  if (!opts.exaltationAdjust || lordSign === s || isNode(g)) return base;
  const ex = EXALT[g];
  if (lordSign === ex) return base + 1;
  if (lordSign === sign(ex + 6)) return base - 1;
  return base;
}

/**
 * The lord of `s` that decides its years. For Scorpio and Aquarius this applies BPHS 46.158-163;
 * `null` means both lords are in the sign (12 years).
 */
export function decidingLord(
  s: SignIndex,
  signs: Readonly<Record<Graha, SignIndex>>,
  opts: YearsOptions,
): Graha | null {
  const lords = lordsOf(s);
  const [a, b] = lords;
  if (a === undefined) return null;
  if (b === undefined) return a;
  const aIn = signs[a] === s;
  const bIn = signs[b] === s;
  if (aIn && bIn) return null;
  if (aIn) return b;
  if (bIn) return a;
  // BPHS 46.164: an exalted lord is taken over one that is not (seven grahas only, as `adjusted`).
  const exalted = (g: Graha) => !isNode(g) && signs[g] === EXALT[g];
  if (exalted(a) !== exalted(b)) return exalted(a) ? a : b;
  const company = (g: Graha) => grahasIn(signs, signs[g]).length - 1;
  if (company(a) !== company(b)) return company(a) > company(b) ? a : b;
  // Movable is strongest here, then fixed, then dual (BPHS 46.163).
  const ma = modality(signs[a]);
  const mb = modality(signs[b]);
  if (ma !== mb) return ma < mb ? a : b;
  const ya = adjusted(a, s, signs[a], countedYears(s, signs[a]), opts);
  const yb = adjusted(b, s, signs[b], countedYears(s, signs[b]), opts);
  return yb > ya ? b : a;
}

/** Dasha years of a sign (first cycle). May be 0 when a debilitated lord sits in the 2nd/12th. */
export function signYears(
  s: SignIndex,
  signs: Readonly<Record<Graha, SignIndex>>,
  opts: YearsOptions,
): number {
  const lord = decidingLord(s, signs, opts);
  if (lord === null) return 12;
  return adjusted(lord, s, signs[lord], countedYears(s, signs[lord]), opts);
}

/**
 * Lay out MDs from `birthJdUt` in order, each followed by its 12 equal ADs (order given by
 * `adOrder`). Zero-year periods are left out. Children end exactly at their parent's end.
 */
export function layOut(
  mds: readonly { readonly sign: SignIndex; readonly years: number; readonly cycle: number }[],
  birthJdUt: number,
  yearDays: number,
  adOrder: (md: SignIndex) => readonly SignIndex[],
): RashiDashaSpan[] {
  const spans: RashiDashaSpan[] = [];
  let t = birthJdUt;
  for (const md of mds) {
    if (md.years <= 0) continue;
    const end = t + md.years * yearDays;
    spans.push({
      level: 'MD',
      sign: md.sign,
      years: md.years,
      startJd: t,
      endJd: end,
      cycle: md.cycle,
    });
    const order = adOrder(md.sign);
    const len = (end - t) / order.length;
    order.forEach((s, j) => {
      const a = t + j * len;
      const b = j === order.length - 1 ? end : a + len;
      spans.push({
        level: 'AD',
        sign: s,
        years: md.years / order.length,
        startJd: a,
        endJd: b,
        parentSign: md.sign,
        cycle: md.cycle,
      });
    });
    t = end;
  }
  return spans;
}
