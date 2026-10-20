/**
 * Civil-calendar arithmetic: proleptic Gregorian dates <-> day counts, Julian
 * Day, ISO strings. Plain integer arithmetic, no Date object, no time zones.
 *
 * Calendar: proleptic Gregorian for every year (Howard Hinnant's
 * days_from_civil / civil_from_days, exact for any integer year). The
 * Julian-calendar dates used before 1582 (and in Britain before 1752) are NOT
 * converted: a local date is always read as Gregorian. Callers restrict birth
 * dates to 1800..2100 (tzdata range) or, with an offset override, 0001..9999.
 */

export const SECONDS_PER_DAY = 86400;
/** Julian Day of 1970-01-01T00:00:00 UT. */
export const JD_UNIX_EPOCH = 2440587.5;

/** Days since 1970-01-01 of a proleptic Gregorian date. */
export function daysFromCivil(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** Proleptic Gregorian date of a day count since 1970-01-01. */
export function civilFromDays(z: number): [number, number, number] {
  const zz = z + 719468;
  const era = Math.floor(zz / 146097);
  const doe = zz - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  );
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, d];
}

export function isLeapYear(y: number): boolean {
  return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
}

export function daysInMonth(y: number, m: number): number {
  return [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] ?? 0;
}

export interface CivilDate {
  readonly y: number;
  readonly m: number;
  readonly d: number;
}

/** Parses "YYYY-MM-DD" (year 0001..9999) and checks the day exists. */
export function parseIsoDate(s: string): CivilDate | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return undefined;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 1 || mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return undefined;
  return { y, m: mo, d };
}

/** Parses "HH:MM" or "HH:MM:SS" (00:00:00..23:59:59) into seconds of the day. */
export function parseClock(s: string): number | undefined {
  const m = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (!m) return undefined;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  const se = m[3] === undefined ? 0 : Number(m[3]);
  if (h > 23 || mi > 59 || se > 59) return undefined;
  return h * 3600 + mi * 60 + se;
}

/** Wall-clock seconds since 1970-01-01T00:00:00 of a local date and clock (no zone applied). */
export function localSeconds(date: CivilDate, secOfDay: number): number {
  return daysFromCivil(date.y, date.m, date.d) * SECONDS_PER_DAY + secOfDay;
}

const p2 = (n: number): string => String(n).padStart(2, '0');

/** "YYYY-MM-DDTHH:MM:SS" for seconds since 1970 (whole seconds). */
export function formatIsoLocal(sec: number): string {
  const days = Math.floor(sec / SECONDS_PER_DAY);
  const sod = sec - days * SECONDS_PER_DAY;
  const [y, m, d] = civilFromDays(days);
  const ys = String(y).padStart(4, '0');
  return `${ys}-${p2(m)}-${p2(d)}T${p2(Math.floor(sod / 3600))}:${p2(Math.floor((sod % 3600) / 60))}:${p2(sod % 60)}`;
}

/** "YYYY-MM-DDTHH:MM:SSZ" for UTC seconds since 1970. */
export function formatIsoUtc(sec: number): string {
  return `${formatIsoLocal(sec)}Z`;
}

/** Julian Day (UT) of UTC seconds since 1970; day and fraction summed separately for precision. */
export function julianDayUt(utcSec: number): number {
  const days = Math.floor(utcSec / SECONDS_PER_DAY);
  const sod = utcSec - days * SECONDS_PER_DAY;
  return JD_UNIX_EPOCH + days + sod / SECONDS_PER_DAY;
}

/** "+05:30", "-04:00", "+05:53:28": seconds shown only when non-zero. */
export function formatOffset(sec: number): string {
  const sign = sec < 0 ? '-' : '+';
  const a = Math.abs(sec);
  const h = Math.floor(a / 3600);
  const m = Math.floor((a % 3600) / 60);
  const s = a % 60;
  return `${sign}${p2(h)}:${p2(m)}${s ? `:${p2(s)}` : ''}`;
}

/**
 * Parses a fixed UTC offset the way reference/python place.py does:
 * optional "UTC"/"GMT", sign, H or HH, optional ':', MM, optional [:]SS.
 * "+05:30", "-0400", "UTC+5:53:28". Returns seconds east of Greenwich.
 */
export function parseOffset(s: string): number | undefined {
  const m = /^(?:UTC|GMT)?([+-])(\d{1,2}):?(\d{2})(?::?(\d{2}))?$/i.exec(s.trim());
  if (!m) return undefined;
  const sign = m[1] === '+' ? 1 : -1;
  return sign * (Number(m[2]) * 3600 + Number(m[3]) * 60 + Number(m[4] ?? 0));
}

/** Python's round(): nearest integer, ties to even. */
export function roundHalfEven(x: number): number {
  const f = Math.floor(x);
  const diff = x - f;
  if (diff > 0.5) return f + 1;
  if (diff < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

/** Local mean time offset for a longitude (east positive): lon/15 h, rounded to whole seconds as Python round() does. */
export function lmtOffsetSec(lon: number): number {
  return roundHalfEven((lon / 15) * 3600);
}
