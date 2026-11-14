/**
 * Yogini dasha: mahadasha (MD), antardasha (AD) and pratyantardasha (PD) over a 36-year cycle.
 *
 * Mirrors vimshottari.ts: JD UT axis, the profile's year length, half-open [start, end) spans,
 * the first MD starting at its theoretical start before birth, the 36-year cycle repeated until
 * an MD starts at or after birth + 120 years, and the last child snapped to its parent's end.
 * ADR 0021 records the variant choices.
 *
 * Text (BPHS ch. 46 as numbered in the Sanskrit e-text at
 * enjoylearningsanskrit.com/scriptures/parashara/chapter-46, checked November 2026; whether
 * Santhanam numbers these verses the same is not checked):
 * - 46.196: the eight yoginis Mangala, Pingala, Dhanya, Bhramari, Bhadrika, Ulka, Siddha,
 *   Sankata.
 * - 46.197-198: their planets Moon, Sun, Jupiter, Mars, Mercury, Saturn, Venus, Rahu.
 * - 46.199: add 3 to the birth nakshatra number (Ashwini = 1), divide by 8; the remainder 1..8
 *   (0 counted as 8) gives the birth yogini from Mangala.
 * - 46.200: their periods are 1, 2, 3, ... 8 years in order (36 in all), and the elapsed and
 *   balance follow from the Moon's elapsed part of the nakshatra.
 * - Sub-periods: 46.210 defers them, and the e-text does not state them in ch. 46. We use the
 *   proportional rule of Vimshottari: AD = MD years * AD years / 36, starting from the MD yogini.
 */
import type { DashaLevel, Graha, NakshatraIndex } from '../contracts.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import { NAK_SPAN, nakshatra, norm } from '../chart/zodiac.js';

export type Yogini =
  'Mangala' | 'Pingala' | 'Dhanya' | 'Bhramari' | 'Bhadrika' | 'Ulka' | 'Siddha' | 'Sankata';

/** BPHS 46.196, in order; the period of the k-th (0-based) is k + 1 years (46.200). */
export const YOGINI_ORDER: readonly Yogini[] = [
  'Mangala',
  'Pingala',
  'Dhanya',
  'Bhramari',
  'Bhadrika',
  'Ulka',
  'Siddha',
  'Sankata',
];

/** BPHS 46.197-198. */
export const YOGINI_LORD: Readonly<Record<Yogini, Graha>> = {
  Mangala: 'Moon',
  Pingala: 'Sun',
  Dhanya: 'Jupiter',
  Bhramari: 'Mars',
  Bhadrika: 'Mercury',
  Ulka: 'Saturn',
  Siddha: 'Venus',
  Sankata: 'Rahu',
};

const TOTAL_YEARS = 36;
/** Generation horizon in years after birth, the same as Vimshottari's. */
const HORIZON_YEARS = 120;

export function yoginiYears(y: Yogini): number {
  return YOGINI_ORDER.indexOf(y) + 1;
}

export interface YoginiSpan {
  readonly level: DashaLevel;
  readonly yogini: Yogini;
  /** The yogini's planet (BPHS 46.197-198). */
  readonly lord: Graha;
  /** JD UT, inclusive. */
  readonly startJd: number;
  /** JD UT, exclusive. */
  readonly endJd: number;
  readonly parentYoginis: readonly Yogini[];
}

export interface YoginiBalance {
  readonly yogini: Yogini;
  /** Years of the birth MD remaining at birth. */
  readonly years: number;
  readonly nakshatra: NakshatraIndex;
  /** Fraction of the birth nakshatra already traversed by the Moon, [0, 1]. */
  readonly elapsedFraction: number;
}

export interface YoginiDasha {
  readonly balance: YoginiBalance;
  /** Depth-first: each MD, then for each of its 8 ADs the AD followed by its 8 PDs. */
  readonly spans: readonly YoginiSpan[];
}

/** Yoginis from `first` around the cycle. */
export function yoginisFrom(first: Yogini): Yogini[] {
  const i = YOGINI_ORDER.indexOf(first);
  return YOGINI_ORDER.map((_, k) => YOGINI_ORDER[(i + k) % 8] ?? first);
}

/** BPHS 46.199-200. */
export function yoginiBalance(moonLon: number): YoginiBalance {
  const { index } = nakshatra(moonLon);
  const remainder = (index + 1 + 3) % 8; // 1..7, or 0 meaning the 8th
  const yogini = YOGINI_ORDER[(remainder + 7) % 8] ?? 'Sankata';
  const elapsedFraction = Math.min(Math.max((norm(moonLon) - index * NAK_SPAN) / NAK_SPAN, 0), 1);
  return {
    yogini,
    years: yoginiYears(yogini) * (1 - elapsedFraction),
    nakshatra: index,
    elapsedFraction,
  };
}

function children(
  level: DashaLevel,
  yogini: Yogini,
  startJd: number,
  endJd: number,
  parentYoginis: readonly Yogini[],
): YoginiSpan[] {
  const len = endJd - startJd;
  const out: YoginiSpan[] = [];
  let t = startJd;
  const seq = yoginisFrom(yogini);
  seq.forEach((sub, j) => {
    const end = j === seq.length - 1 ? endJd : t + (len * yoginiYears(sub)) / TOTAL_YEARS;
    out.push({
      level,
      yogini: sub,
      lord: YOGINI_LORD[sub],
      startJd: t,
      endJd: end,
      parentYoginis,
    });
    t = end;
  });
  return out;
}

export function yogini(
  moonLon: number,
  birthJdUt: number,
  profile: ConventionProfile,
): YoginiDasha {
  const yd = profile.dasha.yearDays;
  const balance = yoginiBalance(moonLon);
  const windowEnd = birthJdUt + HORIZON_YEARS * yd;
  const order = yoginisFrom(balance.yogini);
  const spans: YoginiSpan[] = [];
  let t = birthJdUt - yoginiYears(balance.yogini) * balance.elapsedFraction * yd;
  for (let k = 0; t < windowEnd; k++) {
    const y = order[k % 8] ?? balance.yogini;
    const end = t + yoginiYears(y) * yd;
    spans.push({
      level: 'MD',
      yogini: y,
      lord: YOGINI_LORD[y],
      startJd: t,
      endJd: end,
      parentYoginis: [],
    });
    for (const ad of children('AD', y, t, end, [y])) {
      spans.push(ad);
      spans.push(...children('PD', ad.yogini, ad.startJd, ad.endJd, [y, ad.yogini]));
    }
    t = end;
  }
  return { balance, spans };
}
