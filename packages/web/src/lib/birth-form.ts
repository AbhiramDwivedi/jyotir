/**
 * The /generate form's state, validation and conversion to a share payload. Pure functions:
 * the component only renders fields and errors.
 */
import { t } from '../i18n';
import type { Place } from './places';
import { placeLabel } from './places';
import {
  isValidClock,
  isValidIsoDate,
  LMT,
  MAX_NAME_LEN,
  type Gender,
  type ShareV1,
} from './share-link';

export type AccuracyMode = 'exact' | 'window' | 'unknown';
export type PlaceMode = 'search' | 'coords';
/** auto = the found place's zone; iana = a typed zone name; offset = fixed UTC offset; lmt = longitude/15. */
export type TzMode = 'auto' | 'iana' | 'offset' | 'lmt';

export interface BirthFormState {
  readonly name: string;
  readonly gender: Gender;
  readonly date: string; // YYYY-MM-DD (input type=date)
  readonly time: string; // HH:MM[:SS] (input type=time)
  readonly accuracy: AccuracyMode;
  readonly plusMinus: string; // minutes, for 'window'
  readonly placeMode: PlaceMode;
  readonly place?: Place;
  readonly lat: string;
  readonly lon: string;
  readonly tzMode: TzMode;
  readonly tz: string;
  readonly offset: string; // "+05:30"
}

export const EMPTY_FORM: BirthFormState = {
  name: '',
  gender: 'unspecified',
  date: '',
  time: '',
  accuracy: 'exact',
  plusMinus: '15',
  placeMode: 'search',
  lat: '',
  lon: '',
  tzMode: 'auto',
  tz: '',
  offset: '',
};

export type FieldName =
  'name' | 'date' | 'time' | 'plusMinus' | 'place' | 'lat' | 'lon' | 'tz' | 'offset';

export type FormErrors = Partial<Record<FieldName, string>>;

export type FormResult = { ok: true; share: ShareV1 } | { ok: false; errors: FormErrors };

/** "+05:30", "-3:00", "+05:21:10", "5:30" -> seconds east; undefined if malformed. */
export function parseUtcOffset(s: string): number | undefined {
  const m = /^([+-])?(\d{1,2})(?::?([0-5]\d))?(?::([0-5]\d))?$/.exec(s.trim());
  if (!m) return undefined;
  const h = Number(m[2]);
  const min = Number(m[3] ?? '0');
  const sec = Number(m[4] ?? '0');
  if (h > 15) return undefined;
  const v = h * 3600 + min * 60 + sec;
  return m[1] === '-' ? -v : v;
}

const IANA_RE = /^(UTC|GMT|[A-Z][A-Za-z_-]+(\/[A-Za-z0-9_+-]+){1,2})$/;

/** Decimal degrees, with an optional N/S/E/W suffix ("25.45N", "81.85 E"). */
export function parseCoord(s: string, axis: 'lat' | 'lon'): number | undefined {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*([NSEWnsew])?\s*$/.exec(s);
  if (!m) return undefined;
  let v = Number(m[1]);
  const h = m[2]?.toUpperCase();
  if (h !== undefined) {
    if (axis === 'lat' ? h !== 'N' && h !== 'S' : h !== 'E' && h !== 'W') return undefined;
    if (v < 0) return undefined;
    if (h === 'S' || h === 'W') v = -v;
  }
  const lim = axis === 'lat' ? 90 : 180;
  return Math.abs(v) <= lim ? v : undefined;
}

/**
 * The last as-of date the Vimshottari periods cover for a birth on this date: the engine lists
 * them from birth to 120 years after it (and rejects an as-of beyond them), less 2 days for the
 * time zone and the birth-time window.
 */
export function dashaCycleEnd(birthDate: string): string {
  const [y, m, d] = birthDate.split('-').map(Number) as [number, number, number];
  // Date.UTC reads years 0-99 as 1900-1999; birth years here are 1800 or later.
  return new Date(Date.UTC(y + 120, m - 1, d) - 2 * 86_400_000).toISOString().slice(0, 10);
}

/**
 * The as-of date for the "current dasha" (ADR 0010: explicit, never read inside the engine):
 * today while the 120-year cycle from birth lasts, else its last date (the report says so).
 */
export function chooseAsOf(birthDate: string, today: string): string {
  const limit = dashaCycleEnd(birthDate);
  return today < limit ? today : limit;
}

/**
 * A share whose as-of date lies beyond the dasha cycle (an old link, or one edited by hand)
 * moved to the cycle's last date, with the date it asked for; otherwise the share unchanged.
 */
export function withinDashaCycle(share: ShareV1): { share: ShareV1; askedAsOf?: string } {
  const end = dashaCycleEnd(share.localDate);
  return share.asOf > end ? { share: { ...share, asOf: end }, askedAsOf: share.asOf } : { share };
}

/** Today's date in the browser's own calendar (the user's "today"). */
export function localToday(now: Date = new Date()): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${String(now.getFullYear())}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function validateForm(s: BirthFormState, today: string): FormResult {
  const errors: FormErrors = {};
  const name = s.name.trim();
  if (name.length > MAX_NAME_LEN) errors.name = t('validate.nameLong', { max: MAX_NAME_LEN });

  if (s.date === '') errors.date = t('validate.dateMissing');
  else if (!isValidIsoDate(s.date)) errors.date = t('validate.dateInvalid');
  else if (s.date < '1800-01-01' || s.date > '2100-12-31') errors.date = t('validate.dateRange');
  else if (s.date > today) errors.date = t('validate.dateFuture');

  let plusMinusMin: number | undefined;
  if (s.accuracy !== 'unknown') {
    if (s.time === '') errors.time = t('validate.timeMissing');
    else if (!isValidClock(s.time)) errors.time = t('validate.timeInvalid');
  }
  if (s.accuracy === 'window') {
    const n = Number(s.plusMinus);
    if (!Number.isInteger(n) || n < 1 || n > 720) errors.plusMinus = t('validate.plusMinus');
    else plusMinusMin = n;
  }

  let lat: number | undefined;
  let lon: number | undefined;
  let placeName: string | undefined;
  let zone: string | undefined;
  if (s.placeMode === 'search') {
    if (s.place === undefined) errors.place = t('validate.place');
    else {
      lat = s.place.lat;
      lon = s.place.lon;
      placeName = placeLabel(s.place);
      zone = s.place.tz;
    }
  } else {
    lat = parseCoord(s.lat, 'lat');
    lon = parseCoord(s.lon, 'lon');
    if (lat === undefined) errors.lat = t('validate.lat');
    if (lon === undefined) errors.lon = t('validate.lon');
  }

  let tz: string | undefined;
  let offsetOverride: number | undefined;
  switch (s.tzMode) {
    case 'auto':
      if (s.placeMode === 'coords') errors.tz = t('validate.tzCoords');
      tz = zone;
      break;
    case 'iana':
      if (!IANA_RE.test(s.tz.trim())) errors.tz = t('validate.tzName');
      else tz = s.tz.trim();
      break;
    case 'offset':
      offsetOverride = parseUtcOffset(s.offset);
      if (offsetOverride === undefined) errors.offset = t('validate.offset');
      tz = zone ?? (s.tz.trim() !== '' ? s.tz.trim() : 'UTC');
      break;
    case 'lmt':
      tz = LMT;
      break;
  }

  if (Object.keys(errors).length > 0 || lat === undefined || lon === undefined || !tz)
    return { ok: false, errors };

  const share: ShareV1 = {
    ...(name !== '' ? { name } : {}),
    gender: s.gender,
    localDate: s.date,
    ...(s.accuracy !== 'unknown' ? { localTime: s.time } : {}),
    timeAccuracy:
      s.accuracy === 'window' && plusMinusMin !== undefined
        ? { plusMinusMin }
        : s.accuracy === 'unknown'
          ? 'unknown'
          : 'exact',
    lat,
    lon,
    tz,
    ...(offsetOverride !== undefined ? { offsetOverride } : {}),
    asOf: chooseAsOf(s.date, today),
    ...(placeName !== undefined ? { place: placeName } : {}),
  };
  return { ok: true, share };
}
