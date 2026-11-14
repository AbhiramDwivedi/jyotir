/**
 * Ashtottari dasha: mahadasha (MD), antardasha (AD) and pratyantardasha (PD) over 108 years.
 *
 * Mirrors vimshottari.ts: JD UT axis, the profile's year length, half-open [start, end) spans,
 * the first MD starting at its theoretical start before birth, MDs generated until one starts at
 * or after birth + 120 years, and the last child snapped to its parent's end. ADR 0021 records
 * the variant choices.
 *
 * Text (BPHS ch. 46, Santhanam numbering; checked against the Sanskrit e-text at
 * enjoylearningsanskrit.com/scriptures/parashara/chapter-46 in November 2026):
 * - 46.17: Ashtottari applies when Rahu is in a kendra or trikona from the lagna lord, but not
 *   in the lagna; the count starts from Ardra (raudra-bha). See ashtottariApplies().
 * - 46.18: count from Ardra in groups of four and three nakshatras, alternately, up to the birth
 *   nakshatra.
 * - 46.19-20: the lords in order Sun, Moon, Mars, Mercury, Saturn, Jupiter, Rahu, Venus, with
 *   6, 15, 8, 17, 10, 19, 12 and 21 years.
 * - 46.21: each nakshatra of a malefic's (four-nakshatra) group gets a quarter of its years, and
 *   each of a benefic's (three-nakshatra) group a third.
 * - 46.22: elapsed and balance follow from the elapsed part of the nakshatra, and the rest
 *   (sub-periods) is done as in Vimshottari: AD = MD years * AD years / 108, starting from the
 *   MD lord, in the MD order.
 * - 46.23 (day birth in the dark fortnight, night birth in the bright fortnight) is a second
 *   applicability rule; it is recorded in ADR 0021 and not implemented.
 *
 * Abhijit: the four/three alternation from Ardra needs 28 nakshatras (4+3 four times), and
 * 46.21 gives Saturn, a malefic, four. So Abhijit is counted in Saturn's group, spanning the last
 * pada of Uttarashadha and the first fifteenth of Shravana (276 deg 40' to 280 deg 53' 20"). That
 * span is the usual muhurta definition, given from memory, not from BPHS.
 */
import type { DashaLevel, Graha, NakshatraIndex, SignIndex } from '../contracts.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import { NAK_SPAN, norm } from '../chart/zodiac.js';
import type { DashaSpan } from './vimshottari.js';

export type AshtottariLord = Exclude<Graha, 'Ketu'>;

/** BPHS 46.19. */
export const ASHTOTTARI_ORDER: readonly AshtottariLord[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Saturn',
  'Jupiter',
  'Rahu',
  'Venus',
];

/** BPHS 46.20; sums to 108. */
export const ASHTOTTARI_YEARS: Readonly<Record<AshtottariLord, number>> = {
  Sun: 6,
  Moon: 15,
  Mars: 8,
  Mercury: 17,
  Saturn: 10,
  Jupiter: 19,
  Rahu: 12,
  Venus: 21,
};

const TOTAL_YEARS = 108;
/** Generation horizon in years after birth, the same as Vimshottari's. */
const HORIZON_YEARS = 120;

/** One of the 28 asterisms of the Ashtottari count; `nakshatra` is undefined for Abhijit. */
interface Asterism {
  readonly nakshatra: NakshatraIndex | 'Abhijit';
  readonly startDeg: number;
  readonly endDeg: number;
}

const ARDRA = 5;
const UTTARASHADHA = 20;
const SHRAVANA = 21;
const ABHIJIT_START = UTTARASHADHA * NAK_SPAN + 3 * (NAK_SPAN / 4); // 276 deg 40'
const ABHIJIT_END = SHRAVANA * NAK_SPAN + NAK_SPAN / 15; // 280 deg 53' 20"

/** The 28 asterisms from Ardra, grouped 4, 3, 4, 3, ... with their lords (BPHS 46.18-19). */
const GROUPS: readonly { lord: AshtottariLord; asterisms: readonly Asterism[] }[] = (() => {
  const seq: Asterism[] = [];
  for (let k = 0; k < 27; k++) {
    const n = ((ARDRA + k) % 27) as NakshatraIndex;
    const start = n * NAK_SPAN;
    const end = n === 26 ? 360 : (n + 1) * NAK_SPAN;
    if (n === UTTARASHADHA) {
      seq.push({ nakshatra: n, startDeg: start, endDeg: ABHIJIT_START });
      seq.push({ nakshatra: 'Abhijit', startDeg: ABHIJIT_START, endDeg: ABHIJIT_END });
    } else if (n === SHRAVANA) {
      seq.push({ nakshatra: n, startDeg: ABHIJIT_END, endDeg: end });
    } else {
      seq.push({ nakshatra: n, startDeg: start, endDeg: end });
    }
  }
  const out: { lord: AshtottariLord; asterisms: Asterism[] }[] = [];
  let i = 0;
  ASHTOTTARI_ORDER.forEach((lord, g) => {
    const size = g % 2 === 0 ? 4 : 3;
    out.push({ lord, asterisms: seq.slice(i, i + size) });
    i += size;
  });
  return out;
})();

export interface AshtottariBalance {
  readonly lord: AshtottariLord;
  /** Years of the birth MD remaining at birth. */
  readonly years: number;
  /** The Moon's asterism at birth; 'Abhijit' inside 276 deg 40' to 280 deg 53' 20". */
  readonly nakshatra: NakshatraIndex | 'Abhijit';
  /** Fraction of the birth MD (the whole group of the lord) already elapsed, [0, 1]. */
  readonly elapsedFraction: number;
}

export interface Ashtottari {
  readonly balance: AshtottariBalance;
  /** Depth-first: each MD, then for each of its 8 ADs the AD followed by its 8 PDs. */
  readonly spans: readonly DashaSpan[];
}

/** Lords from `first` around the Ashtottari cycle. */
export function ashtottariLordsFrom(first: AshtottariLord): AshtottariLord[] {
  const i = ASHTOTTARI_ORDER.indexOf(first);
  return ASHTOTTARI_ORDER.map((_, k) => ASHTOTTARI_ORDER[(i + k) % 8] ?? first);
}

function inArc(lon: number, a: Asterism): boolean {
  return a.startDeg <= lon && lon < a.endDeg;
}

/**
 * Balance at birth (BPHS 46.21-22): each asterism of the lord's group carries an equal share of
 * the lord's years (a quarter or a third), and the Moon's elapsed part of its asterism is measured
 * over that asterism's own arc (shorter for Uttarashadha, Abhijit and Shravana).
 */
export function ashtottariBalance(moonLon: number): AshtottariBalance {
  const lon = norm(moonLon);
  for (const group of GROUPS) {
    const k = group.asterisms.findIndex((a) => inArc(lon, a));
    const a = group.asterisms[k];
    if (a === undefined) continue;
    const f = Math.min(Math.max((lon - a.startDeg) / (a.endDeg - a.startDeg), 0), 1);
    const elapsedFraction = (k + f) / group.asterisms.length;
    return {
      lord: group.lord,
      years: ASHTOTTARI_YEARS[group.lord] * (1 - elapsedFraction),
      nakshatra: a.nakshatra,
      elapsedFraction,
    };
  }
  throw new Error(`ashtottariBalance: longitude ${String(moonLon)} not covered`);
}

/** Splits [start, end) of a period of `lord` into its 8 proportional children (BPHS 46.22). */
function children(
  level: DashaLevel,
  lord: AshtottariLord,
  startJd: number,
  endJd: number,
  parentLords: readonly Graha[],
): (DashaSpan & { readonly lord: AshtottariLord })[] {
  const len = endJd - startJd;
  const out: (DashaSpan & { readonly lord: AshtottariLord })[] = [];
  let t = startJd;
  const lords = ashtottariLordsFrom(lord);
  lords.forEach((sub, j) => {
    const end = j === lords.length - 1 ? endJd : t + (len * ASHTOTTARI_YEARS[sub]) / TOTAL_YEARS;
    out.push({ level, lord: sub, startJd: t, endJd: end, parentLords });
    t = end;
  });
  return out;
}

export function ashtottari(
  moonLon: number,
  birthJdUt: number,
  profile: ConventionProfile,
): Ashtottari {
  const yd = profile.dasha.yearDays;
  const balance = ashtottariBalance(moonLon);
  const windowEnd = birthJdUt + HORIZON_YEARS * yd;
  const order = ashtottariLordsFrom(balance.lord);
  const spans: DashaSpan[] = [];
  let t = birthJdUt - ASHTOTTARI_YEARS[balance.lord] * balance.elapsedFraction * yd;
  for (let k = 0; t < windowEnd; k++) {
    const lord = order[k % 8] ?? balance.lord;
    const end = t + ASHTOTTARI_YEARS[lord] * yd;
    spans.push({ level: 'MD', lord, startJd: t, endJd: end, parentLords: [] });
    for (const ad of children('AD', lord, t, end, [lord])) {
      spans.push(ad);
      spans.push(...children('PD', ad.lord, ad.startJd, ad.endJd, [lord, ad.lord]));
    }
    t = end;
  }
  return { balance, spans };
}

/** Whole-sign distance from `from` to `to`, as a house number 1..12. */
function houseFrom(from: SignIndex, to: SignIndex): number {
  return ((to - from + 12) % 12) + 1;
}

/**
 * BPHS 46.17: Ashtottari applies when Rahu is in a kendra (1, 4, 7, 10) or trikona (5, 9) counted
 * from the sign of the lagna lord, and Rahu is not in the lagna. Signs are whole signs. This is a
 * separate predicate; ashtottari() computes the dasha regardless.
 */
export function ashtottariApplies(
  rahuSign: SignIndex,
  lagnaLordSign: SignIndex,
  lagnaSign: SignIndex,
): boolean {
  if (rahuSign === lagnaSign) return false;
  return [1, 4, 5, 7, 9, 10].includes(houseFrom(lagnaLordSign, rahuSign));
}
