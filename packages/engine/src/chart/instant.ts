/**
 * JD UT <-> ISO UTC for fact output. Proleptic Gregorian via Date (fine for
 * the tested 1800-2100 range). Resolving local civil time is the time
 * module's job; this only formats instants that are already UTC.
 */
import type { IsoUtc } from '../contracts.js';

const JD_UNIX_EPOCH = 2440587.5;
const MS_PER_DAY = 86_400_000;

export function jdToIsoUtc(jd: number): IsoUtc {
  return new Date(Math.round((jd - JD_UNIX_EPOCH) * MS_PER_DAY)).toISOString() as IsoUtc;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?Z$/;

/** An IsoDate means 00:00 UTC of that date; an IsoUtc must end in 'Z'. NaN when malformed. */
export function isoToJd(iso: string): number {
  if (!ISO_DATE.test(iso) && !ISO_UTC.test(iso)) return Number.NaN;
  const ms = Date.parse(ISO_DATE.test(iso) ? `${iso}T00:00:00Z` : iso);
  return ms / MS_PER_DAY + JD_UNIX_EPOCH;
}
