/** Shared helpers for the time tests (not exported from the package). */
import { createZoneLoader, type ZoneTable } from '@jyotir/tzdata';
import { nodeFsFetcher } from '@jyotir/tzdata/node';
import type { BirthInput, Degrees, IsoDate, LocalClock, Resolved, Result } from '../contracts.js';

export const loader = createZoneLoader(nodeFsFetcher());

export async function zone(name: string): Promise<ZoneTable> {
  const r = await loader.zone(name);
  if (!r.ok) throw new Error(r.message);
  return r.value;
}

export function birth(
  localDate: string,
  localTime: string | undefined,
  place: {
    lat?: number;
    lon?: number;
    tz?: string;
    offsetOverrideSec?: number;
    lmt?: boolean;
    label?: string;
  },
  extra: Partial<Pick<BirthInput, 'ambiguityChoice'>> & { plusMinusMin?: number } = {},
): BirthInput {
  const { lat = 0, lon = 0, ...rest } = place;
  const base = {
    localDate: localDate as IsoDate,
    place: { lat: lat as Degrees, lon: lon as Degrees, ...rest },
    asOf: '2026-01-01' as IsoDate,
    ...(extra.ambiguityChoice ? { ambiguityChoice: extra.ambiguityChoice } : {}),
  };
  if (localTime === undefined) return { ...base, timeAccuracy: 'unknown' };
  if (extra.plusMinusMin !== undefined) {
    return {
      ...base,
      timeAccuracy: 'window',
      localTime: localTime as LocalClock,
      plusMinusMin: extra.plusMinusMin,
    };
  }
  return { ...base, timeAccuracy: 'exact', localTime: localTime as LocalClock };
}

export function ok(r: Result<Resolved>): Resolved {
  if (!r.ok) throw new Error(r.diagnostics.map((d) => `${d.code}: ${d.message}`).join('; '));
  return r.value;
}

/** Seconds since 1970 of an ISO UTC string "YYYY-MM-DDTHH:MM:SSZ". */
export function utcSec(iso: string): number {
  return Date.parse(iso) / 1000;
}
