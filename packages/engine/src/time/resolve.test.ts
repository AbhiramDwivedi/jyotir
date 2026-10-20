/**
 * Unit tests for overrides, LMT, Julian Day, input errors, windows and the
 * known-gap table. The Julian Day check against swe_julday is a cross-check
 * of our arithmetic against the Swiss Ephemeris (Meeus algorithm).
 */
import { loadSwe } from '@jyotir/swe-wasm';
import { describe, expect, it } from 'vitest';
import {
  daysFromCivil,
  civilFromDays,
  formatOffset,
  julianDayUt,
  lmtOffsetSec,
  parseOffset,
  roundHalfEven,
} from './civil.js';
import { findKnownGaps } from './known-gaps.js';
import { resolveBirthTime, resolveBirthTimeWith } from './resolve.js';
import { birth, loader, ok, utcSec, zone } from './test-helpers.js';

describe('civil arithmetic', () => {
  it('day counts round-trip and match Date.UTC over 0001..9999', () => {
    for (let z = daysFromCivil(1, 1, 1); z <= daysFromCivil(9999, 12, 31); z += 997) {
      const [y, m, d] = civilFromDays(z);
      expect(daysFromCivil(y, m, d)).toBe(z);
    }
    expect(daysFromCivil(2000, 2, 29) * 86400_000).toBe(Date.UTC(2000, 1, 29));
    expect(daysFromCivil(1800, 1, 1) * 86400).toBe(-5364662400);
  });

  it('julianDayUt matches swe_julday (Gregorian) to < 1e-9 day', async () => {
    const swe = await loadSwe();
    const cases: [number, number, number, number, number, number][] = [
      [1800, 1, 1, 0, 0, 0],
      [1889, 11, 14, 17, 36, 0],
      [1943, 6, 1, 5, 30, 0],
      [2000, 1, 1, 12, 0, 0],
      [2021, 3, 14, 7, 30, 15],
      [2100, 12, 31, 23, 59, 59],
      [1582, 10, 15, 0, 0, 0],
      [1, 1, 1, 0, 0, 0],
    ];
    for (const [y, mo, d, h, mi, s] of cases) {
      const u = daysFromCivil(y, mo, d) * 86400 + h * 3600 + mi * 60 + s;
      expect(
        Math.abs(julianDayUt(u) - swe.julday(y, mo, d, h + mi / 60 + s / 3600, 'gregorian')),
      ).toBeLessThan(1e-9);
    }
    expect(julianDayUt(utcSec('2000-01-01T12:00:00Z'))).toBe(2451545.0); // J2000.0
  });

  it('parseOffset accepts the Python forms', () => {
    expect(parseOffset('+05:30')).toBe(19800);
    expect(parseOffset('-0400')).toBe(-14400);
    expect(parseOffset('UTC+5:53:28')).toBe(21208);
    expect(parseOffset('gmt-03:30')).toBe(-12600);
    expect(parseOffset('5:30')).toBeUndefined();
    expect(formatOffset(-(4 * 3600 + 56 * 60 + 2))).toBe('-04:56:02');
  });

  it('LMT rounds like Python round() (ties to even)', () => {
    expect(roundHalfEven(2.5)).toBe(2);
    expect(roundHalfEven(3.5)).toBe(4);
    expect(roundHalfEven(-2.5)).toBe(-2);
    expect(lmtOffsetSec(88.3639)).toBe(Math.round(88.3639 * 240)); // 21207.336 -> 21207
    expect(lmtOffsetSec(-75)).toBe(-18000);
  });
});

describe('offset sources', () => {
  it('fixed offset override wins over tz and reports OFFSET_OVERRIDE_USED', () => {
    const r = ok(
      resolveBirthTime(
        birth('1940-01-01', '10:00', { tz: 'Asia/Kolkata', offsetOverrideSec: 4 * 3600 + 51 * 60 }),
      ),
    );
    expect(r.utc).toBe('1940-01-01T05:09:00Z');
    expect(r.offsetSource).toBe('override');
    expect(r.warnings.map((w) => w.code)).toEqual(['OFFSET_OVERRIDE_USED']);
  });

  it('LMT = lon/15 h, with seconds', () => {
    const r = ok(resolveBirthTime(birth('1700-06-01', '12:00', { lon: 77.209, lmt: true })));
    expect(r.offsetSec).toBe(18530); // 77.209 * 240 = 18530.16
    expect(r.offsetSource).toBe('lmt');
    expect(r.utc).toBe('1700-06-01T06:51:10Z');
  });

  it('override and lmt together, bad dates and missing zones are errors', async () => {
    const codes = (r: ReturnType<typeof resolveBirthTime>) =>
      r.ok ? [] : r.diagnostics.map((d) => d.code);
    expect(
      codes(resolveBirthTime(birth('2000-01-01', '12:00', { lmt: true, offsetOverrideSec: 0 }))),
    ).toEqual(['INVALID_INPUT']);
    expect(codes(resolveBirthTime(birth('2001-02-29', '12:00', { lmt: true })))).toEqual([
      'INVALID_INPUT',
    ]);
    expect(codes(resolveBirthTime(birth('2001-02-28', '24:00', { lmt: true })))).toEqual([
      'INVALID_INPUT',
    ]);
    expect(codes(resolveBirthTime(birth('2001-02-28', '12:00', {})))).toEqual(['TZ_UNKNOWN_ZONE']);
    expect(codes(resolveBirthTime(birth('2001-02-28', '12:00', { tz: 'Asia/Kolkata' })))).toEqual([
      'TZ_UNKNOWN_ZONE',
    ]);
    const t = await zone('Asia/Kolkata');
    expect(
      codes(resolveBirthTime(birth('2001-02-28', '12:00', { tz: 'Europe/London' }), t)),
    ).toEqual(['INVALID_INPUT']);
    expect(
      codes(resolveBirthTime(birth('1799-12-31', '12:00', { tz: 'Asia/Kolkata' }), t)),
    ).toEqual(['DATE_OUT_OF_RANGE']);
    const u = await resolveBirthTimeWith(
      birth('2001-02-28', '12:00', { tz: 'Mars/Olympus' }),
      loader,
    );
    expect(codes(u)).toEqual(['TZ_UNKNOWN_ZONE']);
  });
});

describe('windows', () => {
  it('a +-window spans utc +- minutes', async () => {
    const r = ok(
      resolveBirthTime(
        birth('1950-03-15', '08:00', { tz: 'Asia/Kolkata' }, { plusMinusMin: 30 }),
        await zone('Asia/Kolkata'),
      ),
    );
    expect(r.window).toEqual(['1950-03-15T02:00:00Z', '1950-03-15T03:00:00Z']);
  });

  it('unknown time: whole local day, anchored at local noon; DST days are 23 or 25 hours', async () => {
    const t = await zone('America/New_York');
    const ny = { tz: 'America/New_York' };
    const plain = ok(resolveBirthTime(birth('2021-06-01', undefined, ny), t));
    expect(plain.utc).toBe('2021-06-01T16:00:00Z');
    expect(plain.window).toEqual(['2021-06-01T04:00:00Z', '2021-06-02T04:00:00Z']);
    const spring = ok(resolveBirthTime(birth('2021-03-14', undefined, ny), t));
    expect(utcSec(spring.window[1]) - utcSec(spring.window[0])).toBe(23 * 3600);
    const fall = ok(resolveBirthTime(birth('2021-11-07', undefined, ny), t));
    expect(utcSec(fall.window[1]) - utcSec(fall.window[0])).toBe(25 * 3600);
  });
});

describe('known tzdata gaps (known-gaps.ts)', () => {
  const T = 'Asia/Kolkata';
  it('Bombay 1940 by coordinates: TZDATA_KNOWN_GAP suggesting +04:51, approximate', async () => {
    const r = ok(
      resolveBirthTime(
        birth('1940-03-01', '10:00', { lat: 18.94, lon: 72.83, tz: T }),
        await zone(T),
      ),
    );
    const w = r.warnings.find((x) => x.code === 'TZDATA_KNOWN_GAP');
    expect(w?.data).toMatchObject({
      id: 'bombay-time',
      suggestedOffsetSec: 17460,
      approximate: true,
      tzdbOffsetSec: 19800,
    });
    expect(w?.message).toMatch(/approximate/);
    expect(r.utc).toBe('1940-03-01T04:30:00Z'); // result itself unchanged: tzdb IST
  });

  it('matches by place label too (Calcutta 1930), not after the period, not elsewhere', async () => {
    const t = await zone(T);
    const gaps = (d: string, p: Parameters<typeof birth>[2]) =>
      ok(resolveBirthTime(birth(d, '10:00', p), t))
        .warnings.filter((x) => x.code === 'TZDATA_KNOWN_GAP')
        .map((x) => x.data?.id);
    expect(gaps('1930-01-01', { lat: 0, lon: 0, tz: T, label: 'Calcutta, Bengal' })).toEqual([
      'calcutta-time',
    ]);
    expect(gaps('1960-01-01', { lat: 18.94, lon: 72.83, tz: T })).toEqual([]);
    expect(gaps('1940-01-01', { lat: 28.61, lon: 77.21, tz: T, label: 'Delhi' })).toEqual([]);
    expect(gaps('1860-01-01', { lat: 22.57, lon: 88.36, tz: T })).toEqual([]); // tzdata HMT already +05:53:20
  });

  it('skips entries whose suggested offset equals the tzdb one', () => {
    expect(
      findKnownGaps({
        zone: T,
        lat: 22.57,
        lon: 88.36,
        localDate: '1900-01-01',
        tzdbOffsetSec: 21200,
      }),
    ).toEqual([]);
  });
});
