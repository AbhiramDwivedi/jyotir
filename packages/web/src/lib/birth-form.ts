/**
 * The /generate form's state, validation and conversion to a share payload. Pure functions:
 * the component only renders fields and errors.
 */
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
 * The as-of date for the "current dasha" (ADR 0010: explicit, never read inside the engine).
 * Today, but at most 100 years after birth: Vimshottari periods computed from birth cover at
 * least 100 years, and the engine rejects an as-of date beyond them.
 */
export function chooseAsOf(birthDate: string, today: string): string {
  const [y, m, d] = birthDate.split('-').map(Number) as [number, number, number];
  const limitY = y + 100;
  const lastDay = new Date(Date.UTC(limitY, m, 0)).getUTCDate();
  const limit = `${String(limitY).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
  return today < limit ? today : limit;
}

/** Today's date in the browser's own calendar (the user's "today"). */
export function localToday(now: Date = new Date()): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${String(now.getFullYear())}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function validateForm(s: BirthFormState, today: string): FormResult {
  const errors: FormErrors = {};
  const name = s.name.trim();
  if (name.length > MAX_NAME_LEN)
    errors.name = `Please keep the name under ${String(MAX_NAME_LEN)} characters.`;

  if (s.date === '') errors.date = 'Please enter the date of birth.';
  else if (!isValidIsoDate(s.date)) errors.date = 'This date does not exist. Please check it.';
  else if (s.date < '1800-01-01' || s.date > '2100-12-31')
    errors.date = 'Dates from 1800 to 2100 are supported.';
  else if (s.date > today) errors.date = 'The date of birth is in the future.';

  let plusMinusMin: number | undefined;
  if (s.accuracy !== 'unknown') {
    if (s.time === '') errors.time = 'Please enter the time of birth, or choose "Time unknown".';
    else if (!isValidClock(s.time)) errors.time = 'Please enter the time as HH:MM (24-hour).';
  }
  if (s.accuracy === 'window') {
    const n = Number(s.plusMinus);
    if (!Number.isInteger(n) || n < 1 || n > 720)
      errors.plusMinus = 'Enter a whole number of minutes from 1 to 720.';
    else plusMinusMin = n;
  }

  let lat: number | undefined;
  let lon: number | undefined;
  let placeName: string | undefined;
  let zone: string | undefined;
  if (s.placeMode === 'search') {
    if (s.place === undefined) errors.place = 'Please search for the place of birth and pick it.';
    else {
      lat = s.place.lat;
      lon = s.place.lon;
      placeName = placeLabel(s.place);
      zone = s.place.tz;
    }
  } else {
    lat = parseCoord(s.lat, 'lat');
    lon = parseCoord(s.lon, 'lon');
    if (lat === undefined) errors.lat = 'Latitude is a number from -90 to 90 (north positive).';
    if (lon === undefined) errors.lon = 'Longitude is a number from -180 to 180 (east positive).';
  }

  let tz: string | undefined;
  let offsetOverride: number | undefined;
  switch (s.tzMode) {
    case 'auto':
      if (s.placeMode === 'coords')
        errors.tz = 'With coordinates, please choose a time zone, a UTC offset or local mean time.';
      tz = zone;
      break;
    case 'iana':
      if (!IANA_RE.test(s.tz.trim()))
        errors.tz = 'Enter a time-zone name such as Asia/Kolkata or Europe/London.';
      else tz = s.tz.trim();
      break;
    case 'offset':
      offsetOverride = parseUtcOffset(s.offset);
      if (offsetOverride === undefined) errors.offset = 'Enter an offset such as +05:30 or -04:00.';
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
