/**
 * Local civil birth time -> UTC instant and Julian Day (plan sections 5, 7).
 *
 * Offset source, in order:
 *   place.offsetOverrideSec  fixed offset (east positive)       -> 'override'
 *   place.lmt                local mean time, lon/15 h           -> 'lmt'
 *   place.tz + ZoneTable     bundled IANA tzdata (ADR 0006)      -> 'tzdb'
 * Setting both an override and lmt is an input error.
 *
 * Folds and gaps are never resolved silently: without ambiguityChoice the
 * result is an error (TZ_AMBIGUOUS / TZ_GAP) carrying both candidate instants.
 */
import type { LoadResult, ZoneLoader, ZoneTable } from '@jyotir/tzdata';
import type { BirthInput, Diagnostic, IsoUtc, NonEmpty, Resolved, Result } from '../contracts.js';
import {
  formatIsoLocal,
  formatIsoUtc,
  formatOffset,
  julianDayUt,
  lmtOffsetSec,
  localSeconds,
  parseClock,
  parseIsoDate,
  SECONDS_PER_DAY,
} from './civil.js';
import { findKnownGaps } from './known-gaps.js';
import { firstInstantAtOrAfter, resolveLocal, type LocalResolution } from './zone.js';

/** Local dates accepted with tzdb offsets: the bundled table range. */
export const TZDB_MIN_DATE = '1800-01-01';
export const TZDB_MAX_DATE = '2100-12-31';
/** |offset| limit for overrides (tzdata itself never exceeds 15:56). */
const MAX_OVERRIDE_SEC = 16 * 3600;

type Choice = 'earlier' | 'later';

const err = (
  code: Diagnostic['code'],
  message: string,
  path?: string,
  data?: Diagnostic['data'],
): Diagnostic => ({
  code,
  severity: 'error',
  message,
  ...(path === undefined ? {} : { path }),
  ...(data === undefined ? {} : { data }),
});

const fail = (d: Diagnostic, ...more: Diagnostic[]): Result<Resolved> => ({
  ok: false,
  diagnostics: [d, ...more] as NonEmpty<Diagnostic>,
});

/** How a single local wall time maps to UTC under the chosen offset source. */
interface Mapper {
  readonly source: Resolved['offsetSource'];
  /** UTC + offset for a local wall time, or an ambiguity to report. */
  resolve(localSec: number): LocalResolution;
  /** First instant at or after a local wall time (day boundaries). */
  firstAtOrAfter(localSec: number): number;
}

function fixedMapper(offsetSec: number, source: Resolved['offsetSource']): Mapper {
  const type = { offsetSec, isDst: false, abbr: formatOffset(offsetSec) };
  return {
    source,
    resolve: (l) => ({ kind: 'unique', at: { utcSec: l - offsetSec, type } }),
    firstAtOrAfter: (l) => l - offsetSec,
  };
}

function zoneMapper(table: ZoneTable): Mapper {
  return {
    source: 'tzdb',
    resolve: (l) => resolveLocal(table, l),
    firstAtOrAfter: (l) => firstInstantAtOrAfter(table, l),
  };
}

function ambiguityData(r: Exclude<LocalResolution, { kind: 'unique' }>): Diagnostic['data'] {
  const e = r.earlier;
  const l = r.later;
  return {
    earlierUtc: formatIsoUtc(e.utcSec),
    earlierOffsetSec: e.type.offsetSec,
    earlierOffset: formatOffset(e.type.offsetSec),
    earlierLocal: formatIsoLocal(e.utcSec + e.type.offsetSec),
    earlierAbbr: e.type.abbr,
    laterUtc: formatIsoUtc(l.utcSec),
    laterOffsetSec: l.type.offsetSec,
    laterOffset: formatOffset(l.type.offsetSec),
    laterLocal: formatIsoLocal(l.utcSec + l.type.offsetSec),
    laterAbbr: l.type.abbr,
  };
}

/**
 * Resolves the birth's local date and time to UTC.
 *
 * `tz` must be the table for place.tz (canonical or alias) when the offset
 * comes from tzdb; it is ignored for overrides and LMT. Use
 * resolveBirthTimeWith() to load it from a ZoneLoader.
 */
export function resolveBirthTime(input: BirthInput, tz?: ZoneTable): Result<Resolved> {
  const { place } = input;
  const date = parseIsoDate(input.localDate);
  if (!date) {
    return fail(
      err(
        'INVALID_INPUT',
        `localDate ${JSON.stringify(input.localDate)} is not a valid YYYY-MM-DD date`,
        '/localDate',
      ),
    );
  }
  if (!(Math.abs(place.lat) <= 90) || !(Math.abs(place.lon) <= 180)) {
    return fail(
      err(
        'INVALID_INPUT',
        'latitude must be within [-90, 90] and longitude within [-180, 180]',
        '/place',
      ),
    );
  }
  let secOfDay: number | undefined;
  let clock = '';
  if (input.timeAccuracy !== 'unknown') {
    clock = input.localTime;
    secOfDay = parseClock(input.localTime);
    if (secOfDay === undefined) {
      return fail(
        err(
          'INVALID_INPUT',
          `localTime ${JSON.stringify(input.localTime)} is not HH:MM or HH:MM:SS`,
          '/localTime',
        ),
      );
    }
    if (
      input.timeAccuracy === 'window' &&
      !(input.plusMinusMin >= 0 && Number.isFinite(input.plusMinusMin))
    ) {
      return fail(
        err('INVALID_INPUT', 'plusMinusMin must be a finite number >= 0', '/plusMinusMin'),
      );
    }
  }

  // ---- offset source
  const warnings: Diagnostic[] = [];
  let mapper: Mapper;
  if (place.offsetOverrideSec !== undefined && place.lmt === true) {
    return fail(err('INVALID_INPUT', 'set either offsetOverrideSec or lmt, not both', '/place'));
  }
  if (place.offsetOverrideSec !== undefined) {
    const o = place.offsetOverrideSec;
    if (!Number.isInteger(o) || Math.abs(o) >= MAX_OVERRIDE_SEC) {
      return fail(
        err(
          'INVALID_INPUT',
          'offsetOverrideSec must be whole seconds within +-16 h',
          '/place/offsetOverrideSec',
        ),
      );
    }
    mapper = fixedMapper(o, 'override');
    warnings.push({
      code: 'OFFSET_OVERRIDE_USED',
      severity: 'info',
      message: `Fixed UTC offset ${formatOffset(o)} used instead of the time-zone database`,
      path: '/place/offsetOverrideSec',
      data: { offsetSec: o, offset: formatOffset(o) },
    });
  } else if (place.lmt === true) {
    const o = lmtOffsetSec(place.lon);
    mapper = fixedMapper(o, 'lmt');
    warnings.push({
      code: 'LMT_USED',
      severity: 'info',
      message: `Local mean time for longitude ${String(place.lon)}: ${formatOffset(o)}`,
      path: '/place/lmt',
      data: { offsetSec: o, offset: formatOffset(o) },
    });
  } else {
    if (place.tz === undefined) {
      return fail(
        err(
          'TZ_UNKNOWN_ZONE',
          'No time zone given; resolving a zone from coordinates is not implemented yet (needs the GeoNames step, ADR 0005). Pass place.tz, an offset override or lmt.',
          '/place/tz',
        ),
      );
    }
    if (!tz) {
      return fail(
        err('TZ_UNKNOWN_ZONE', `No tzdata table supplied for ${place.tz}`, '/place/tz', {
          tz: place.tz,
        }),
      );
    }
    if (tz.name !== place.tz && !tz.aliases.includes(place.tz)) {
      return fail(
        err(
          'INVALID_INPUT',
          `tzdata table ${tz.name} does not match place.tz ${place.tz}`,
          '/place/tz',
        ),
      );
    }
    if (input.localDate < TZDB_MIN_DATE || input.localDate > TZDB_MAX_DATE) {
      return fail(
        err(
          'DATE_OUT_OF_RANGE',
          `Bundled tzdata covers local dates ${TZDB_MIN_DATE}..${TZDB_MAX_DATE}; use an offset override or LMT outside it`,
          '/localDate',
          { min: TZDB_MIN_DATE, max: TZDB_MAX_DATE },
        ),
      );
    }
    mapper = zoneMapper(tz);
  }

  // ---- the stated instant
  let utcSec: number;
  let offsetSec: number;
  let window: [number, number];
  if (secOfDay !== undefined) {
    const local = localSeconds(date, secOfDay);
    const r = mapper.resolve(local);
    if (r.kind === 'unique') {
      utcSec = r.at.utcSec;
      offsetSec = r.at.type.offsetSec;
    } else {
      const code = r.kind === 'fold' ? 'TZ_AMBIGUOUS' : 'TZ_GAP';
      const what =
        r.kind === 'fold'
          ? `${input.localDate} ${clock} occurs twice in ${place.tz ?? ''} (clocks went back)`
          : `${input.localDate} ${clock} does not exist in ${place.tz ?? ''} (clocks went forward)`;
      const data = ambiguityData(r);
      const choice: Choice | undefined = input.ambiguityChoice;
      if (choice === undefined) {
        return fail(
          err(
            code,
            `${what}: choose 'earlier' (${String(data?.earlierUtc)}) or 'later' (${String(data?.laterUtc)})`,
            '/ambiguityChoice',
            data,
          ),
        );
      }
      const c = choice === 'earlier' ? r.earlier : r.later;
      utcSec = c.utcSec;
      offsetSec = c.type.offsetSec;
      warnings.push({
        code,
        severity: 'info',
        message: `${what}; '${choice}' chosen`,
        path: '/ambiguityChoice',
        data: { ...data, chosen: choice },
      });
    }
    const pm = input.timeAccuracy === 'window' ? Math.round(input.plusMinusMin * 60) : 0;
    window = [utcSec - pm, utcSec + pm];
  } else {
    const day0 = localSeconds(date, 0);
    const start = mapper.firstAtOrAfter(day0);
    const end = mapper.firstAtOrAfter(day0 + SECONDS_PER_DAY);
    window = [start, end];
    const noon = mapper.resolve(day0 + SECONDS_PER_DAY / 2);
    if (noon.kind === 'unique') {
      utcSec = noon.at.utcSec;
      offsetSec = noon.at.type.offsetSec;
    } else {
      // only an anchor for the window; no user choice is meaningful here
      utcSec = Math.floor((start + end) / 2);
      offsetSec = noon.earlier.type.offsetSec;
    }
  }

  // ---- known tzdata gaps (tzdb only)
  if (mapper.source === 'tzdb' && tz) {
    for (const g of findKnownGaps({
      zone: tz.name,
      lat: place.lat,
      lon: place.lon,
      ...(place.label === undefined ? {} : { label: place.label }),
      localDate: input.localDate,
      tzdbOffsetSec: offsetSec,
    })) {
      warnings.push({
        code: 'TZDATA_KNOWN_GAP',
        severity: 'warning',
        message:
          `${g.name}: civil time here was probably ${formatOffset(g.suggestedOffsetSec)}, not the tzdata ${formatOffset(offsetSec)}` +
          `${g.approximate ? ` (period ${g.fromDate.slice(0, 4)}-${g.toDate.slice(0, 4)} is approximate)` : ''}. ` +
          `Re-run with offsetOverrideSec ${String(g.suggestedOffsetSec)} if the recorded time was ${g.name}.`,
        path: '/place',
        data: {
          id: g.id,
          suggestedOffsetSec: g.suggestedOffsetSec,
          suggestedOffset: formatOffset(g.suggestedOffsetSec),
          tzdbOffsetSec: offsetSec,
          fromDate: g.fromDate,
          toDate: g.toDate,
          approximate: g.approximate,
          source: g.sources[0] ?? '',
        },
      });
    }
  }

  const resolved: Resolved = {
    utc: formatIsoUtc(utcSec) as IsoUtc,
    jdUt: julianDayUt(utcSec),
    offsetSec,
    offsetSource: mapper.source,
    tzdbVersion: tz?.version ?? 'none',
    window: [formatIsoUtc(window[0]) as IsoUtc, formatIsoUtc(window[1]) as IsoUtc],
    warnings,
  };
  return { ok: true, value: resolved, diagnostics: warnings };
}

/** Loads place.tz through a ZoneLoader (when needed) and resolves. */
export async function resolveBirthTimeWith(
  input: BirthInput,
  loader: ZoneLoader,
): Promise<Result<Resolved>> {
  const p = input.place;
  if (p.offsetOverrideSec !== undefined || p.lmt === true || p.tz === undefined) {
    return resolveBirthTime(input);
  }
  const z: LoadResult<ZoneTable> = await loader.zone(p.tz);
  if (!z.ok) {
    return fail(err('TZ_UNKNOWN_ZONE', z.message, '/place/tz', { tz: p.tz, reason: z.error }));
  }
  return resolveBirthTime(input, z.value);
}

/** Local wall-clock rendering "YYYY-MM-DDTHH:MM:SS" of a UTC instant in a zone (for display and tests). */
export function utcToLocal(utcSec: number, offsetSec: number): string {
  return formatIsoLocal(utcSec + offsetSec);
}
