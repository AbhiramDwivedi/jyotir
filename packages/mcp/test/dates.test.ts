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
    expect(parseDate('1982-09-15', 'date')).toEqual({ iso: '1982-09-15' });
  });

  it.each([
    ['15/09/1982', 'day first'],
    ['15-09-1982', 'day first'],
    ['15.09.1982', 'day first'],
    ['09/15/1982', 'month first'],
    ['15 Sep 1982', 'month by name'],
    ['15th September 1982', 'month by name'],
    ['Sept 15, 1982', 'month by name'],
    ['September 15 1982', 'month by name'],
    ['1982/9/15', 'year first'],
  ])('reads %s as 1982-09-15 (%s)', (raw, how) => {
    const r = parseDate(raw, 'date');
    expect(r.iso).toBe('1982-09-15');
    expect(r.note).toContain(how);
    expect(r.note).toContain('15 Sep 1982');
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
    expect(parseDate('15/09/1982', 'date', 'MDY').iso).toBe('1982-09-15');
  });

  it('refuses two-digit years, impossible dates and out-of-range years', () => {
    expect(() => parseDate('15/09/82', 'date')).toThrow(/four-digit year/);
    expect(() => parseDate('31/02/1990', 'date')).toThrow(/not a real calendar date/);
    expect(() => parseDate('1990-02-30', 'date')).toThrow(/not a real calendar date/);
    expect(() => parseDate('1700-01-01', 'date')).toThrow(/between 1800 and 2100/);
    expect(() => parseDate('yesterday', 'date')).toThrow(/such as 1982-09-15/);
  });
});

describe('parseTime', () => {
  it('keeps 24-hour HH:MM as it is', () => {
    expect(parseTime('10:10')).toEqual({ clock: '10:10' });
    expect(parseTime('23:59')).toEqual({ clock: '23:59' });
  });

  it.each([
    ['10:10 AM', '10:10'],
    ['10:10am', '10:10'],
    ['10.10 a.m.', '10:10'],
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
    // 20:30 UTC on 14 Sep 1982 is 02:00 on 15 Sep in India.
    expect(localDay('1982-09-14T20:30:00Z', 'Asia/Kolkata')).toBe('1982-09-15');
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
