import { describe, expect, it } from 'vitest';
import { whenDate } from '../src/report/build.js';

// As of 14 Nov 2026 the day-precision window is 2026 and 2027, in the birth zone's offset.
const dates = { asOfMs: Date.parse('2026-11-14'), offsetSec: 19800 }; // UTC+05:30

describe('whenDate: year, or an exact date in the as-of year and the next', () => {
  it('shows the birth-zone calendar day, which can differ from the UTC day', () => {
    // 20:00 UTC on 13 March is 01:30 IST on 14 March.
    expect(whenDate('2027-03-13T20:00:00.000Z', dates, true)).toBe('14 Mar 2027');
    expect(whenDate('2026-01-01T00:00:00.000Z', dates, true)).toBe('1 Jan 2026');
  });

  it('keeps the year outside the as-of year and the next', () => {
    expect(whenDate('2025-12-31T12:00:00.000Z', dates, true)).toBe('2025');
    expect(whenDate('2028-01-01T00:00:00.000Z', dates, true)).toBe('2028');
  });

  it('puts a late-evening UTC instant of 31 December into the next year in the zone', () => {
    // 19:00 UTC on 31 Dec 2027 is 00:30 IST on 1 Jan 2028: outside the window.
    expect(whenDate('2027-12-31T19:00:00.000Z', dates, true)).toBe('2028');
  });

  it('keeps the year when the birth time is uncertain, or no dates are asked for', () => {
    expect(whenDate('2027-03-13T20:00:00.000Z', dates, false)).toBe('2027');
    expect(whenDate('2027-03-13T20:00:00.000Z', undefined, true)).toBe('2027');
  });
});
