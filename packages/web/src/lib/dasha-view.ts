/**
 * Dasha display model: exact date-times in the birth place's zone, durations, and the list of
 * dasha changes for the as-of year and the next. Pure functions over Period lists, unit-tested
 * directly.
 */
import type { Period } from '@jyotir/predict/src/api';
import { t, tn } from '../i18n';
import { fmtOffset, type PeriodStart } from './report-model';

/** The zone dates are shown in: an IANA name (DST and history aware) or a fixed offset. */
export interface Zone {
  readonly tz?: string | undefined;
  /** Seconds east of UTC; used when `tz` is absent (or unknown to the runtime). */
  readonly offsetSec: number;
  /** Label for a fixed offset (e.g. "LMT"); default "UTC+05:30". */
  readonly label?: string | undefined;
}

export interface ZonedParts {
  readonly y: number;
  readonly mo: number;
  readonly d: number;
  readonly h: number;
  readonly mi: number;
  readonly label: string;
  /** Offset east of UTC in seconds at this instant (exact, including LMT seconds). */
  readonly offsetSec: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtCache = new Map<string, Intl.DateTimeFormat>();
function cached(key: string, make: () => Intl.DateTimeFormat): Intl.DateTimeFormat {
  let f = fmtCache.get(key);
  if (f === undefined) {
    f = make();
    fmtCache.set(key, f);
  }
  return f;
}

function offsetLabel(offsetMin: number): string {
  const sign = offsetMin < 0 ? '-' : '+';
  const a = Math.abs(offsetMin);
  const p = (n: number): string => String(n).padStart(2, '0');
  return `UTC${sign}${p(Math.floor(a / 60))}:${p(a % 60)}`;
}

function ianaParts(utcMs: number, tz: string): ZonedParts {
  const f = cached(`p|${tz}`, () => {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
  });
  const v: Record<string, number> = {};
  for (const p of f.formatToParts(utcMs)) if (p.type !== 'literal') v[p.type] = Number(p.value);
  const y = v.year ?? 0;
  const mo = v.month ?? 1;
  const d = v.day ?? 1;
  const h = v.hour ?? 0;
  const mi = v.minute ?? 0;
  const offsetSec =
    (Date.UTC(y, mo - 1, d, h, mi, v.second ?? 0) - Math.floor(utcMs / 1000) * 1000) / 1000;
  // An abbreviation (IST, CET) when the runtime knows one; otherwise the UTC offset.
  const abbr = cached(`a|${tz}`, () => {
    return new Intl.DateTimeFormat('en-IN', { timeZone: tz, timeZoneName: 'short' });
  })
    .formatToParts(utcMs)
    .find((p) => p.type === 'timeZoneName')?.value;
  const label =
    abbr !== undefined && /^[A-Z]{2,5}$/.test(abbr)
      ? abbr
      : offsetLabel(Math.round(offsetSec / 60));
  return { y, mo, d, h, mi, label, offsetSec };
}

/** Wall-clock parts (minute precision, seconds dropped) of a UTC instant in `zone`. */
export function zonedParts(utcMs: number, zone: Zone): ZonedParts {
  if (zone.tz !== undefined) {
    try {
      return ianaParts(utcMs, zone.tz);
    } catch {
      // A zone name the runtime does not know: use the fixed offset.
    }
  }
  const dt = new Date(utcMs + zone.offsetSec * 1000);
  return {
    y: dt.getUTCFullYear(),
    mo: dt.getUTCMonth() + 1,
    d: dt.getUTCDate(),
    h: dt.getUTCHours(),
    mi: dt.getUTCMinutes(),
    label: zone.label ?? `UTC${fmtOffset(zone.offsetSec)}`,
    offsetSec: zone.offsetSec,
  };
}

const p2 = (n: number): string => String(n).padStart(2, '0');

/** "14 Nov 2026, 03:12 IST" for a UTC instant. */
export function fmtInstant(isoUtc: string, zone: Zone): string {
  const z = zonedParts(Date.parse(isoUtc), zone);
  return `${String(z.d)} ${MONTHS[z.mo - 1] ?? '?'} ${String(z.y)}, ${p2(z.h)}:${p2(z.mi)} ${z.label}`;
}

/** One instant, or "a – b" when the birth time is uncertain and the bound moves (same precision). */
export function fmtInstantBounds(b: Period['start'], zone: Zone): string {
  const e = fmtInstant(b.earliest, zone);
  const l = fmtInstant(b.latest, zone);
  return e === l ? e : `${e} – ${l}`;
}

/** "2 years 8 months 8 days", from a Vimshottari year of 365.25 days and a month of 1/12 of it. */
export function fmtDuration(startIso: string, endIso: string): string {
  const days = (Date.parse(endIso) - Date.parse(startIso)) / 86_400_000;
  const month = 365.25 / 12;
  const y = Math.floor(days / 365.25 + 1e-9);
  const restM = days - y * 365.25;
  const m = Math.floor(restM / month + 1e-9);
  const d = Math.round(restM - m * month);
  const parts: string[] = [];
  if (y > 0) parts.push(tn('dasha.dur.year', y));
  if (m > 0) parts.push(tn('dasha.dur.month', m));
  if (d > 0 || parts.length === 0) parts.push(tn('dasha.dur.day', d));
  return parts.join(' ');
}

/** A period's start for display: exact instants, or relative to birth when it began before it. */
export function startLabel(
  p: Period,
  start: PeriodStart,
  zone: Zone,
  balance: string,
  level: Period['level'],
): string {
  if (start.kind === 'date') return fmtInstantBounds(p.start, zone);
  if (start.kind === 'before-birth') return t('dasha.beforeBirth');
  if (start.kind === 'from-birth-until')
    return t('dasha.fromBirthUntil', { date: fmtInstant(p.start.latest, zone) });
  return level === 'MD' ? t('dasha.fromBirth', { balance }) : t('dasha.adFromBirth');
}

/** "Saturn–Mercury–Venus". */
export const lordChain = (p: Period): string => [...p.parentLords, p.lord].join('–');

export interface DashaChange {
  /** The highest level that changes here. */
  readonly level: Period['level'];
  readonly at: Period['start'];
  readonly from: Period;
  readonly to: Period;
}

/** UTC ms of the local midnight that starts `y-mo-d` in the zone. */
export function zonedMidnightMs(y: number, mo: number, d: number, zone: Zone): number {
  const naive = Date.UTC(y, mo - 1, d);
  let guess = naive - zonedParts(naive, zone).offsetSec * 1000;
  for (let i = 0; i < 2; i++) guess = naive - zonedParts(guess, zone).offsetSec * 1000;
  return guess;
}

/** The window of the changes card: 1 Jan of the as-of year to the end of 31 Dec of the next. */
export function changeWindow(asOfIso: string, zone: Zone): { fromMs: number; toMs: number } {
  const y = Number(asOfIso.slice(0, 4));
  return {
    fromMs: zonedMidnightMs(y, 1, 1, zone),
    toMs: zonedMidnightMs(y + 2, 1, 1, zone), // exclusive: 1 Jan of the year after the next
  };
}

/**
 * Every MD, AD and PD change that falls in the window, chronologically. Every MD and AD boundary
 * is also a PD boundary, so consecutive PDs cover all changes; the level is the highest one whose
 * lord differs. With `birthIso` (the birth date, YYYY-MM-DD) no change before that day is listed:
 * the report starts at the birth (user feedback, 2026-11).
 */
export function dashaChanges(
  periods: readonly Period[],
  asOfIso: string,
  zone: Zone,
  birthIso?: string,
): DashaChange[] {
  const window = changeWindow(asOfIso, zone);
  const birthMs =
    birthIso === undefined
      ? -Infinity
      : zonedMidnightMs(
          Number(birthIso.slice(0, 4)),
          Number(birthIso.slice(5, 7)),
          Number(birthIso.slice(8, 10)),
          zone,
        );
  const fromMs = Math.max(window.fromMs, birthMs);
  const { toMs } = window;
  const pds = periods.filter((p) => p.level === 'PD');
  const out: DashaChange[] = [];
  for (let i = 1; i < pds.length; i++) {
    const from = pds[i - 1];
    const to = pds[i];
    if (from === undefined || to === undefined) continue;
    // With an uncertain birth time the change moves within its bounds: keep it when any of
    // them falls in the window.
    if (Date.parse(to.start.latest) < fromMs || Date.parse(to.start.earliest) >= toMs) continue;
    const level =
      from.parentLords[0] !== to.parentLords[0]
        ? 'MD'
        : from.parentLords[1] !== to.parentLords[1]
          ? 'AD'
          : 'PD';
    out.push({ level, at: to.start, from, to });
  }
  return out;
}
