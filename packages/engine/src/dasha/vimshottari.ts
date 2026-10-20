/**
 * Vimshottari dasha: mahadasha (MD), antardasha (AD) and pratyantardasha (PD).
 *
 * All arithmetic is on the JD UT axis (days), with the profile's year length.
 * This deliberately differs from reference/python/horoscope/chart.py
 * vimshottari(), which adds timedeltas to the naive local birth datetime (so
 * its dates silently shift wherever the zone's offset differs between birth
 * and the boundary, and its dates are local calendar dates).
 *
 * Intervals are half-open [start, end). The first MD starts at its
 * theoretical start before birth (birth minus the elapsed part); MDs are
 * generated until one starts at or after birth + 120 years, so the list covers
 * [first start, last end) without gaps. Sub-periods are proportional
 * (years(MD) * years(AD) / 120) and the last child is snapped to its parent's
 * end so children partition the parent exactly.
 *
 * Precision note: DashaSpan bounds and currentAt() work on the raw JD (double).
 * The public Period bounds (chart/facts.ts toPeriod) are ISO strings rounded to
 * the millisecond, so a Period's ISO start/end can differ from the raw JD by up
 * to 0.5 ms. currentAt() decides membership on the raw JD, not on the rounded
 * ISO strings: an asOf within 0.5 ms of a boundary can therefore be reported in
 * a span whose rounded ISO bound equals (or marginally passes) asOf.
 */
import type { DashaLevel, Graha, NakshatraIndex } from '../contracts.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import { DASHA_ORDER, DASHA_YEARS } from '../chart/tables.js';
import { NAK_SPAN, nakshatra, nakshatraLord, norm } from '../chart/zodiac.js';

export interface DashaSpan {
  readonly level: DashaLevel;
  readonly lord: Graha;
  /** JD UT, inclusive. */
  readonly startJd: number;
  /** JD UT, exclusive. */
  readonly endJd: number;
  readonly parentLords: readonly Graha[];
}

export interface DashaBalance {
  readonly lord: Graha;
  /** Years of the birth MD remaining at birth. */
  readonly years: number;
  readonly nakshatra: NakshatraIndex;
  /** Fraction of the birth nakshatra already traversed by the Moon, [0, 1]. */
  readonly elapsedFraction: number;
}

export interface Vimshottari {
  readonly balance: DashaBalance;
  /** Depth-first: each MD, then for each of its ADs the AD followed by its 9 PDs. */
  readonly spans: readonly DashaSpan[];
}

const TOTAL_YEARS = 120;

/** Lords from `first` around the cycle. */
export function lordsFrom(first: Graha): Graha[] {
  const i = DASHA_ORDER.indexOf(first);
  return DASHA_ORDER.map((_, k) => DASHA_ORDER[(i + k) % 9] ?? first);
}

/** Splits [start, end) of a period of `lord` into its 9 proportional children. */
function children(
  level: DashaLevel,
  lord: Graha,
  startJd: number,
  endJd: number,
  parentLords: readonly Graha[],
): DashaSpan[] {
  const len = endJd - startJd;
  const out: DashaSpan[] = [];
  let t = startJd;
  const lords = lordsFrom(lord);
  lords.forEach((sub, j) => {
    const end = j === lords.length - 1 ? endJd : t + (len * DASHA_YEARS[sub]) / TOTAL_YEARS;
    out.push({ level, lord: sub, startJd: t, endJd: end, parentLords });
    t = end;
  });
  return out;
}

export function vimshottariBalance(moonLon: number): DashaBalance {
  const { index } = nakshatra(moonLon);
  const lord = nakshatraLord(index);
  const elapsedFraction = Math.min(Math.max((norm(moonLon) - index * NAK_SPAN) / NAK_SPAN, 0), 1);
  return {
    lord,
    years: DASHA_YEARS[lord] * (1 - elapsedFraction),
    nakshatra: index,
    elapsedFraction,
  };
}

export function vimshottari(
  moonLon: number,
  birthJdUt: number,
  profile: ConventionProfile,
): Vimshottari {
  const yd = profile.dasha.yearDays;
  const balance = vimshottariBalance(moonLon);
  const windowEnd = birthJdUt + TOTAL_YEARS * yd;
  const order = lordsFrom(balance.lord);
  const spans: DashaSpan[] = [];
  let t = birthJdUt - DASHA_YEARS[balance.lord] * balance.elapsedFraction * yd;
  for (let k = 0; t < windowEnd; k++) {
    const lord = order[k % 9] ?? balance.lord;
    const end = t + DASHA_YEARS[lord] * yd;
    spans.push({ level: 'MD', lord, startJd: t, endJd: end, parentLords: [] });
    for (const ad of children('AD', lord, t, end, [lord])) {
      spans.push(ad);
      spans.push(...children('PD', ad.lord, ad.startJd, ad.endJd, [lord, ad.lord]));
    }
    t = end;
  }
  return { balance, spans };
}

/** The MD, AD and PD whose half-open interval contains `jd`, or undefined outside the list. */
export function currentAt(
  spans: readonly DashaSpan[],
  jd: number,
): readonly [DashaSpan, DashaSpan, DashaSpan] | undefined {
  const find = (level: DashaLevel): DashaSpan | undefined =>
    spans.find((s) => s.level === level && s.startJd <= jd && jd < s.endJd);
  const md = find('MD');
  const ad = find('AD');
  const pd = find('PD');
  if (md === undefined || ad === undefined || pd === undefined) return undefined;
  return [md, ad, pd];
}

/**
 * The MD, AD and PD containing `jd`, with exactly the arithmetic of
 * vimshottari() followed by currentAt() (same accumulation order, same
 * half-open tests), but without generating the ~900 spans: the uncertainty
 * scan evaluates this thousands of times per window.
 */
export function dashaAt(
  moonLon: number,
  birthJdUt: number,
  jd: number,
  profile: ConventionProfile,
): readonly [DashaSpan, DashaSpan, DashaSpan] | undefined {
  const yd = profile.dasha.yearDays;
  const balance = vimshottariBalance(moonLon);
  const windowEnd = birthJdUt + TOTAL_YEARS * yd;
  const order = lordsFrom(balance.lord);
  let t = birthJdUt - DASHA_YEARS[balance.lord] * balance.elapsedFraction * yd;
  for (let k = 0; t < windowEnd; k++) {
    const lord = order[k % 9] ?? balance.lord;
    const end = t + DASHA_YEARS[lord] * yd;
    if (t <= jd && jd < end) {
      const md: DashaSpan = { level: 'MD', lord, startJd: t, endJd: end, parentLords: [] };
      const ad = children('AD', lord, t, end, [lord]).find((s) => s.startJd <= jd && jd < s.endJd);
      if (ad === undefined) return undefined;
      const pd = children('PD', ad.lord, ad.startJd, ad.endJd, [lord, ad.lord]).find(
        (s) => s.startJd <= jd && jd < s.endJd,
      );
      return pd === undefined ? undefined : [md, ad, pd];
    }
    t = end;
  }
  return undefined;
}
