import { describe, expect, it } from 'vitest';
import {
  addYears,
  DateInputError,
  localDay,
  localMidnightUtc,
  parseDate,
  parseTime,
} from '../src/dates.js';

describe('parseDate', () => {
  it('keeps YYYY-MM-DD as it is, with no note', () => {
    expect(parseDate('1929-09-28', 'date')).toEqual({ iso: '1929-09-28' });
  });

  it.each([
    ['28/09/1929', 'day first'],
    ['28-09-1929', 'day first'],
    ['28.09.1929', 'day first'],
    ['09/28/1929', 'month first'],
    ['28 Sep 1929', 'month by name'],
    ['28th September 1929', 'month by name'],
    ['Sept 28, 1929', 'month by name'],
    ['September 28 1929', 'month by name'],
    ['1929/9/28', 'year first'],
  ])('reads %s as 1929-09-28 (%s)', (raw, how) => {
    const r = parseDate(raw, 'date');
    expect(r.iso).toBe('1929-09-28');
    expect(r.note).toContain(how);
    expect(r.note).toContain('28 Sep 1929');
  });

  it('refuses a numeric date that could be either order, naming both readings', () => {
    expect(() => parseDate('05/06/1990', 'date')).toThrow(DateInputError);
    expect(() => parseDate('05/06/1990', 'date')).toThrow(/5 Jun 1990.*6 May 1990|6 May 1990/);
    expect(() => parseDate('05/06/1990', 'date')).toThrow(/date_order/);
  });

  it('settles an ambiguous date with date_order', () => {
    expect(parseDate('05/06/1990', 'date', 'DMY').iso).toBe('1990-06-05');
    expect(parseDate('05/06/1990', 'date', 'MDY').iso).toBe('1990-05-06');
    expect(parseDate('05/06/1990', 'date', 'MDY').note).toContain('date_order');
  });

  it('does not need date_order when day and month are the same', () => {
    expect(parseDate('07/07/2001', 'date').iso).toBe('2001-07-07');
  });

  it('ignores date_order when the date is not ambiguous', () => {
    expect(parseDate('28/09/1929', 'date', 'MDY').iso).toBe('1929-09-28');
  });

  it('refuses two-digit years, impossible dates and out-of-range years', () => {
    expect(() => parseDate('28/09/29', 'date')).toThrow(/four-digit year/);
    expect(() => parseDate('31/02/1990', 'date')).toThrow(/not a real calendar date/);
    expect(() => parseDate('1990-02-30', 'date')).toThrow(/not a real calendar date/);
    expect(() => parseDate('1700-01-01', 'date')).toThrow(/between 1800 and 2100/);
    expect(() => parseDate('yesterday', 'date')).toThrow(/such as 1929-09-28/);
  });
});

describe('parseTime', () => {
  it('keeps 24-hour HH:MM as it is', () => {
    expect(parseTime('09:45')).toEqual({ clock: '09:45' });
    expect(parseTime('23:59')).toEqual({ clock: '23:59' });
  });

  it.each([
    ['09:45 AM', '09:45'],
    ['09:45am', '09:45'],
    ['09.45 a.m.', '09:45'],
    ['2:30 PM', '14:30'],
    ['9pm', '21:00'],
    ['12:15 AM', '00:15'],
    ['12:15 PM', '12:15'],
    ['9:05', '09:05'],
    ['21:05:30', '21:05:30'],
  ])('reads %s as %s', (raw, clock) => {
    expect(parseTime(raw).clock).toBe(clock);
  });

  it('refuses impossible times', () => {
    expect(() => parseTime('13:00 PM')).toThrow(/1 to 12/);
    expect(() => parseTime('24:00')).toThrow(/not a real clock time/);
    expect(() => parseTime('10:75')).toThrow(/not a real clock time/);
    expect(() => parseTime('morning')).toThrow(/such as 14:30/);
  });
});

describe('calendar days in a zone', () => {
  it('gives the local date of a UTC instant', () => {
    // 20:30 UTC on 27 Sep 1929 is 02:00 on 28 Sep in India.
    expect(localDay('1929-09-27T20:30:00Z', 'Asia/Kolkata')).toBe('1929-09-28');
    // 03:00 UTC on 12 Dec 2026 is still 11 Dec in Virginia.
    expect(localDay('2026-12-12T03:00:00Z', 'America/New_York')).toBe('2026-12-11');
    expect(localDay('2026-12-12T03:00:00Z', undefined, -5 * 3600)).toBe('2026-12-11');
  });

  it('gives the UTC instant of local midnight, across daylight saving', () => {
    expect(localMidnightUtc('2026-12-11', 'Asia/Kolkata')).toBe('2026-12-10T18:30:00Z');
    expect(localMidnightUtc('2026-07-01', 'America/New_York')).toBe('2026-07-01T04:00:00Z');
    expect(localMidnightUtc('2026-12-11', 'America/New_York')).toBe('2026-12-11T05:00:00Z');
    expect(localMidnightUtc('2026-12-11', 'Not/AZone', 3600)).toBe('2026-12-10T23:00:00Z');
  });

  it('adds whole years', () => {
    expect(addYears('2026-12-11', 2)).toBe('2028-12-11');
    expect(addYears('2028-02-29', 1)).toBe('2029-03-01');
  });
});
