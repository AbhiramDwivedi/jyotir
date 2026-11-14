import { describe, expect, it } from 'vitest';
import { whenRange, zonedYmd } from '../src/report/build.js';

// As of 14 Nov 2026 the day-precision window is 2026 and 2027, in the birth zone.
const dates = { asOfMs: Date.parse('2026-11-14'), offsetSec: 19800 }; // UTC+05:30, fixed

const r = (a: string, b: string, d: typeof dates | undefined = dates, exact = true) =>
  whenRange(a, b, d, exact);

describe('whenRange: precision belongs to the whole range', () => {
  it('shows the birth-zone calendar day, which can differ from the UTC day', () => {
    // 20:00 UTC on 13 March is 01:30 IST on 14 March.
    expect(r('2027-03-13T20:00:00.000Z', '2027-06-01T00:00:00.000Z')).toEqual({
      start: '14 Mar 2027',
      end: '1 Jun 2027',
    });
  });

  it('shows years for both ends when neither end is in the as-of year or the next', () => {
    expect(r('2025-06-01T12:00:00.000Z', '2025-12-31T12:00:00.000Z')).toEqual({
      start: '2025',
      end: '2025',
    });
    expect(r('2028-01-01T00:00:00.000Z', '2031-05-05T00:00:00.000Z')).toEqual({
      start: '2028',
      end: '2031',
    });
  });

  it('shows both ends as dates when only the end is inside the window', () => {
    expect(r('2024-05-05T00:00:00.000Z', '2026-07-03T00:00:00.000Z')).toEqual({
      start: '5 May 2024',
      end: '3 Jul 2026',
    });
  });

  it('shows both ends as dates when only the start is inside the window', () => {
    expect(r('2026-07-03T00:00:00.000Z', '2029-01-20T00:00:00.000Z')).toEqual({
      start: '3 Jul 2026',
      end: '20 Jan 2029',
    });
  });

  it('puts a late-evening UTC instant of 31 December into the next year in the zone', () => {
    // 19:00 UTC on 31 Dec 2027 is 00:30 IST on 1 Jan 2028, outside the window.
    expect(r('2027-12-31T19:00:00.000Z', '2029-12-31T19:00:00.000Z')).toEqual({
      start: '2028',
      end: '2030',
    });
  });

  it('keeps years when the birth time is uncertain, or no dates are asked for', () => {
    expect(r('2027-03-13T20:00:00.000Z', '2027-09-01T00:00:00.000Z', dates, false)).toEqual({
      start: '2027',
      end: '2027',
    });
    expect(
      whenRange('2027-03-13T20:00:00.000Z', '2027-09-01T00:00:00.000Z', undefined, true),
    ).toEqual({
      start: '2027',
      end: '2027',
    });
  });
});

describe('dates follow the IANA zone, not the offset at birth', () => {
  // Born in New York in January: the offset at birth is -5 h (EST). In July the zone is on EDT (-4 h).
  const ny = { asOfMs: Date.parse('2026-11-14'), offsetSec: -18000, tz: 'America/New_York' };
  const fixed = { asOfMs: ny.asOfMs, offsetSec: ny.offsetSec };

  it('23:30 EDT on 10 July is 03:30 UTC on 11 July and stays on the 10th', () => {
    // 03:30 UTC - 4 h = 23:30 on 10 July. The birth offset (-5 h) would give 22:30 on the 10th.
    expect(zonedYmd(Date.parse('2026-07-11T03:30:00Z'), ny)).toEqual({ y: 2026, mo: 6, d: 10 });
  });

  it('00:30 EDT on 11 July is 04:30 UTC; the birth offset would wrongly say 23:30 on the 10th', () => {
    expect(zonedYmd(Date.parse('2026-07-11T04:30:00Z'), ny)).toEqual({ y: 2026, mo: 6, d: 11 });
    expect(zonedYmd(Date.parse('2026-07-11T04:30:00Z'), fixed)).toEqual({ y: 2026, mo: 6, d: 10 });
  });

  it('falls back to the fixed offset for an unknown zone name', () => {
    expect(zonedYmd(Date.parse('2026-07-11T04:30:00Z'), { ...ny, tz: 'Not/AZone' })).toEqual({
      y: 2026,
      mo: 6,
      d: 10,
    });
  });
});
