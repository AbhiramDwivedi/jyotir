/** Boundary margins: distance to the nearest boundary in arc and in birth-time minutes. */
import type { Degrees, Margin } from '../contracts.js';
import { NAK_SPAN, PADA_SPAN, norm } from './zodiac.js';

/** The boundary kinds of MarginDetail (the stated-instant margins of every point). */
export type DetailKind = 'sign' | 'nakshatra' | 'pada' | 'navamsa' | 'saptamsa' | 'dasamsa';

/**
 * Every margin kind: the detail kinds plus the other shodashavarga divisions. Each division is a
 * uniform grid except the trimsamsa, whose parts are unequal (5, 5, 8, 7, 5 deg in odd signs,
 * reversed in even ones; varga.ts trimsamsaSign).
 */
export type MarginKind =
  | DetailKind
  | 'hora'
  | 'drekkana'
  | 'chaturthamsa'
  | 'dvadasamsa'
  | 'shodasamsa'
  | 'vimsamsa'
  | 'siddhamsa'
  | 'bhamsa'
  | 'trimsamsa'
  | 'khavedamsa'
  | 'akshavedamsa'
  | 'shashtyamsa';

/** Every boundary kind of one point (lagna or graha), each with its own distance. */
export type MarginDetail = Readonly<Record<DetailKind, Margin>>;

/** Boundary spacing (deg) of each uniform division. */
export const SPANS: Readonly<Record<Exclude<MarginKind, 'trimsamsa'>, number>> = {
  sign: 30,
  nakshatra: NAK_SPAN,
  pada: PADA_SPAN,
  navamsa: PADA_SPAN,
  saptamsa: 30 / 7,
  dasamsa: 3,
  hora: 15,
  drekkana: 10,
  chaturthamsa: 7.5,
  dvadasamsa: 2.5,
  shodasamsa: 30 / 16,
  vimsamsa: 1.5,
  siddhamsa: 1.25,
  bhamsa: 30 / 27,
  khavedamsa: 0.75,
  akshavedamsa: 30 / 45,
  shashtyamsa: 0.5,
};

/** Trimsamsa boundaries (deg within the sign), odd and even signs (BPHS 6.27). */
const TRIMSAMSA_ODD = [0, 5, 10, 18, 25, 30] as const;
const TRIMSAMSA_EVEN = [0, 5, 12, 20, 25, 30] as const;

/** Distance (deg) from lon to the nearest trimsamsa boundary of its sign. */
export function trimsamsaDistance(lon: number): number {
  const l = norm(lon);
  const s = Math.floor(l / 30);
  const d = l - s * 30;
  const edges = s % 2 === 0 ? TRIMSAMSA_ODD : TRIMSAMSA_EVEN;
  return Math.min(...edges.map((e) => Math.abs(d - e)));
}

/** Distance (deg) from lon to the nearest boundary of `kind`. */
export function boundaryDistance(lon: number, kind: MarginKind): number {
  return kind === 'trimsamsa' ? trimsamsaDistance(lon) : gridDistance(lon, SPANS[kind]);
}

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
  const deg = boundaryDistance(lon, kind);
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
