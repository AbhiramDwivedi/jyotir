/** Boundary margins: distance to the nearest boundary in arc and in birth-time minutes. */
import type { Degrees, Margin } from '../contracts.js';
import { NAK_SPAN, PADA_SPAN, norm } from './zodiac.js';

export type MarginKind = 'sign' | 'nakshatra' | 'pada' | 'navamsa' | 'saptamsa' | 'dasamsa';

/** Every boundary kind of one point (lagna or graha), each with its own distance. */
export type MarginDetail = Readonly<Record<MarginKind, Margin>>;

export const SPANS: Readonly<Record<MarginKind, number>> = {
  sign: 30,
  nakshatra: NAK_SPAN,
  pada: PADA_SPAN,
  navamsa: PADA_SPAN,
  saptamsa: 30 / 7,
  dasamsa: 3,
};

/** Distance (deg) from lon to the nearest multiple of span, in either direction. */
export function gridDistance(lon: number, span: number): number {
  const u = norm(lon) / span;
  const frac = u - Math.floor(u);
  return Math.min(frac, 1 - frac) * span;
}

/** Birth-time minutes to move `deg` at `ratePerDay` (deg/day); Infinity when the point is still. */
export function minutesFor(deg: number, ratePerDay: number): number {
  const r = Math.abs(ratePerDay);
  return r === 0 ? Number.POSITIVE_INFINITY : (deg / r) * 1440;
}

export function marginOf(lon: number, ratePerDay: number, kind: MarginKind): Margin {
  const deg = gridDistance(lon, SPANS[kind]);
  return { deg: deg as Degrees, minutes: minutesFor(deg, ratePerDay), boundary: kind };
}

export function marginDetail(lon: number, ratePerDay: number): MarginDetail {
  return {
    sign: marginOf(lon, ratePerDay, 'sign'),
    nakshatra: marginOf(lon, ratePerDay, 'nakshatra'),
    pada: marginOf(lon, ratePerDay, 'pada'),
    navamsa: marginOf(lon, ratePerDay, 'navamsa'),
    saptamsa: marginOf(lon, ratePerDay, 'saptamsa'),
    dasamsa: marginOf(lon, ratePerDay, 'dasamsa'),
  };
}

/**
 * The Placement margin: nearest boundary of sign, nakshatra or pada. Pada
 * boundaries include every nakshatra and sign boundary, so the distance is
 * the pada distance; the label is the coarsest kind that lies on it.
 */
export function placementMargin(d: MarginDetail): Margin {
  const eps = 1e-9;
  if (d.sign.deg - d.pada.deg < eps) return d.sign;
  if (d.nakshatra.deg - d.pada.deg < eps) return d.nakshatra;
  return d.pada;
}
