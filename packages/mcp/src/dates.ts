/**
 * Dates and clock times as people write them, and calendar days in the birth place's zone.
 *
 * Dates: YYYY-MM-DD as before, plus day-month-year and month-day-year with / - or . between
 * the parts, and written months ("15 Sep 1982", "September 15, 1982"). A numeric date whose
 * first two parts could both be a month (05/06/1990) is ambiguous; it is refused unless
 * date_order says which order was meant, so a model asks rather than guesses.
 * Times: 24-hour H:MM or HH:MM (optionally :SS), and 12-hour with AM or PM ("10:10 AM", "9pm").
 */

export class DateInputError extends Error {}

export type DateOrder = 'DMY' | 'MDY';

export interface ParsedDate {
  /** YYYY-MM-DD. */
  readonly iso: string;
  /** How the input was read, when it was not already YYYY-MM-DD. */
  readonly note?: string;
}

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
] as const;

const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** "15 Sep 1982" for a note. */
export const longDate = (y: number, mo: number, d: number): string =>
  `${String(d)} ${MONTH_NAMES_SHORT[mo - 1] ?? '?'} ${String(y)}`;

function monthOf(word: string): number | undefined {
  const w = word.toLowerCase().replace(/\.$/, '');
  if (w.length < 3) return undefined;
  const i = MONTHS.findIndex((m) => m.startsWith(w) || (w === 'sept' && m === 'september'));
  return i < 0 ? undefined : i + 1;
}

function real(y: number, mo: number, d: number, key: string): void {
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    throw new DateInputError(`${key} is not a real calendar date`);
  }
}

const ISO = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/;
const NUMERIC = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/;
const DAY_FIRST = /^(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]+\.?)[\s,-]+(\d{2,4})$/i;
const MONTH_FIRST = /^([a-z]+\.?)[\s-]+(\d{1,2})(?:st|nd|rd|th)?,?[\s-]+(\d{2,4})$/i;

function fourDigitYear(y: string, key: string): number {
  if (y.length !== 4) {
    throw new DateInputError(
      `${key} needs a four-digit year (for example 1982, not 82), so the century is not guessed`,
    );
  }
  return Number(y);
}

/** A date as a person might write it, as YYYY-MM-DD, or an error that says what to ask. */
export function parseDate(raw: string, key: string, order?: DateOrder): ParsedDate {
  const s = raw.trim().replace(/\s+/g, ' ');
  let y: number;
  let mo: number;
  let d: number;
  let how: string;
  const iso = ISO.exec(s);
  const num = NUMERIC.exec(s);
  const df = DAY_FIRST.exec(s);
  const mf = MONTH_FIRST.exec(s);
  if (iso) {
    [y, mo, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    how = 'year first';
  } else if (num) {
    const a = Number(num[1]);
    const b = Number(num[2]);
    y = fourDigitYear(num[3] ?? '', key);
    if (a > 12 && b > 12) throw new DateInputError(`${key} "${raw}" has no month in it`);
    let dayFirst: boolean;
    if (a > 12) dayFirst = true;
    else if (b > 12) dayFirst = false;
    else if (a === b) dayFirst = true;
    else if (order !== undefined) dayFirst = order === 'DMY';
    else {
      throw new DateInputError(
        `${key} "${raw}" is ambiguous: it could be ${longDate(y, b, a)} (day first) or ${longDate(y, a, b)} (month first). Ask the person which they meant, then pass the date as YYYY-MM-DD or set date_order to DMY or MDY.`,
      );
    }
    [mo, d] = dayFirst ? [b, a] : [a, b];
    how =
      a > 12 || b > 12 || a === b
        ? dayFirst
          ? 'day first'
          : 'month first'
        : `${dayFirst ? 'day first' : 'month first'}, as date_order says`;
  } else if (df && monthOf(df[2] ?? '') !== undefined) {
    d = Number(df[1]);
    mo = monthOf(df[2] ?? '') ?? 0;
    y = fourDigitYear(df[3] ?? '', key);
    how = 'month by name';
  } else if (mf && monthOf(mf[1] ?? '') !== undefined) {
    mo = monthOf(mf[1] ?? '') ?? 0;
    d = Number(mf[2]);
    y = fourDigitYear(mf[3] ?? '', key);
    how = 'month by name';
  } else {
    throw new DateInputError(`${key} must be a date such as 1982-09-15, 15/09/1982 or 15 Sep 1982`);
  }
  real(y, mo, d, key);
  if (y < 1800 || y > 2100) throw new DateInputError(`${key} must be between 1800 and 2100`);
  const out = `${String(y)}-${pad2(mo)}-${pad2(d)}`;
  return out === s
    ? { iso: out }
    : { iso: out, note: `${key} "${raw}" read as ${longDate(y, mo, d)} (${how})` };
}

export interface ParsedTime {
  /** HH:MM or HH:MM:SS, 24-hour. */
  readonly clock: string;
  readonly note?: string;
}

const H24 = /^(\d{1,2})[:.h](\d{2})(?::(\d{2}))?$/i;
const H12 = /^(\d{1,2})(?:[:.](\d{2}))?(?::(\d{2}))?\s*([ap])\.?\s*m\.?$/i;

/** A clock time in 24-hour or 12-hour (AM/PM) form, as 24-hour HH:MM[:SS]. */
export function parseTime(raw: string, key = 'time'): ParsedTime {
  const s = raw.trim();
  let h: number;
  let m: number;
  let sec: number | undefined;
  const t12 = H12.exec(s);
  const t24 = H24.exec(s);
  if (t12) {
    h = Number(t12[1]);
    m = t12[2] === undefined ? 0 : Number(t12[2]);
    sec = t12[3] === undefined ? undefined : Number(t12[3]);
    if (h < 1 || h > 12) {
      throw new DateInputError(
        `${key} "${raw}": with AM or PM the hour must be 1 to 12; give a 24-hour time otherwise`,
      );
    }
    const pm = (t12[4] ?? '').toLowerCase() === 'p';
    h = (h % 12) + (pm ? 12 : 0);
  } else if (t24) {
    h = Number(t24[1]);
    m = Number(t24[2]);
    sec = t24[3] === undefined ? undefined : Number(t24[3]);
  } else {
    throw new DateInputError(`${key} must be a clock time such as 14:30 (24-hour) or 2:30 PM`);
  }
  if (h > 23 || m > 59 || (sec !== undefined && sec > 59)) {
    throw new DateInputError(`${key} "${raw}" is not a real clock time`);
  }
  const clock = `${pad2(h)}:${pad2(m)}${sec === undefined ? '' : `:${pad2(sec)}`}`;
  return clock === s ? { clock } : { clock, note: `${key} "${raw}" read as ${clock} (24-hour)` };
}

// ---- calendar days in a zone

const formats = new Map<string, Intl.DateTimeFormat>();

function wall(
  ms: number,
  tz: string,
): { y: number; mo: number; d: number; h: number; mi: number; s: number } | undefined {
  let f = formats.get(tz);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
      });
    } catch {
      return undefined; // a zone name the runtime does not know
    }
    formats.set(tz, f);
  }
  const p: Record<string, number> = {};
  for (const part of f.formatToParts(new Date(ms))) {
    if (part.type !== 'literal') p[part.type] = Number(part.value);
  }
  return {
    y: p.year ?? 0,
    mo: p.month ?? 0,
    d: p.day ?? 0,
    h: p.hour ?? 0,
    mi: p.minute ?? 0,
    s: p.second ?? 0,
  };
}

/** Offset of the zone from UTC at a UTC instant, in seconds; `fallbackSec` for an unknown zone. */
export function offsetSecAt(ms: number, tz: string | undefined, fallbackSec: number): number {
  if (tz === undefined) return fallbackSec;
  const w = wall(ms, tz);
  if (w === undefined) return fallbackSec;
  const asUtc = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s);
  return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 1000);
}

/** The calendar date (YYYY-MM-DD) at a UTC instant on the wall clock of a zone. */
export function localDay(
  isoOrMs: string | number,
  tz: string | undefined,
  fallbackSec = 0,
): string {
  const ms = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  const local = new Date(ms + offsetSecAt(ms, tz, fallbackSec) * 1000);
  return local.toISOString().slice(0, 10);
}

/** The UTC instant of local midnight starting a calendar date in a zone. */
export function localMidnightUtc(date: string, tz: string | undefined, fallbackSec = 0): string {
  const naive = Date.parse(`${date}T00:00:00Z`);
  // Two passes settle the offset across a DST change near midnight.
  let utc = naive - offsetSecAt(naive, tz, fallbackSec) * 1000;
  utc = naive - offsetSecAt(utc, tz, fallbackSec) * 1000;
  return new Date(utc).toISOString().replace('.000Z', 'Z');
}

/** A YYYY-MM-DD date moved by whole years (29 Feb lands on 1 Mar). */
export function addYears(date: string, years: number): string {
  const [y, mo, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y + years, mo - 1, d)).toISOString().slice(0, 10);
}
