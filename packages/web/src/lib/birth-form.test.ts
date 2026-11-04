import { describe, expect, it } from 'vitest';
import {
  chooseAsOf,
  EMPTY_FORM,
  parseCoord,
  parseUtcOffset,
  validateForm,
  type BirthFormState,
} from './birth-form';
import { STUB_PLACES } from '../test/stub-places';

const TODAY = '2026-10-20';
const allahabad = STUB_PLACES[0];
if (!allahabad) throw new Error('stub places');
const ALLAHABAD = {
  name: allahabad.name,
  admin1: allahabad.admin1,
  countryCode: allahabad.countryCode,
  country: allahabad.country,
  lat: allahabad.lat,
  lon: allahabad.lon,
  tz: allahabad.tz,
};

const filled: BirthFormState = {
  ...EMPTY_FORM,
  date: '1889-11-14',
  time: '23:30',
  place: ALLAHABAD,
};

describe('form validation', () => {
  it('reports every missing required field', () => {
    const r = validateForm(EMPTY_FORM, TODAY);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['date', 'place', 'time']);
  });

  it('accepts a complete form and uses the place zone', () => {
    const r = validateForm(filled, TODAY);
    expect(r).toEqual({
      ok: true,
      share: {
        gender: 'unspecified',
        localDate: '1889-11-14',
        localTime: '23:30',
        timeAccuracy: 'exact',
        lat: 25.44478,
        lon: 81.84322,
        tz: 'Asia/Kolkata',
        asOf: '2009-11-12', // 120 years less 2 days (dasha cycle end)
        place: 'Prayagraj, Uttar Pradesh, India',
      },
    });
  });

  it('rejects impossible and future dates with friendly messages', () => {
    const e = (date: string): string | undefined => {
      const r = validateForm({ ...filled, date }, TODAY);
      return r.ok ? undefined : r.errors.date;
    };
    expect(e('2023-02-29')).toMatch(/does not exist/);
    expect(e('2027-01-01')).toMatch(/future/);
    expect(e('1700-01-01')).toMatch(/1800/);
    expect(e('2024-02-29')).toBeUndefined();
  });

  it('needs no time when the time is unknown, and a range for a window', () => {
    expect(validateForm({ ...filled, time: '', accuracy: 'unknown' }, TODAY)).toMatchObject({
      ok: true,
      share: { timeAccuracy: 'unknown' },
    });
    const r = validateForm({ ...filled, accuracy: 'window', plusMinus: '0' }, TODAY);
    expect(r.ok ? undefined : r.errors.plusMinus).toMatch(/1 to 720/);
    expect(validateForm({ ...filled, accuracy: 'window', plusMinus: '20' }, TODAY)).toMatchObject({
      ok: true,
      share: { timeAccuracy: { plusMinusMin: 20 } },
    });
  });

  it('coordinates need a time zone choice and valid numbers', () => {
    const coords: BirthFormState = { ...filled, placeMode: 'coords', lat: '95', lon: 'abc' };
    const r = validateForm(coords, TODAY);
    expect(r.ok ? {} : r.errors).toMatchObject({
      lat: expect.stringMatching(/-90 to 90/) as unknown,
      lon: expect.stringMatching(/-180 to 180/) as unknown,
      tz: expect.stringMatching(/choose a time zone/) as unknown,
    });
    expect(
      validateForm({ ...coords, lat: '25.45N', lon: '81.85E', tzMode: 'lmt' }, TODAY),
    ).toMatchObject({ ok: true, share: { lat: 25.45, lon: 81.85, tz: 'LMT' } });
    expect(
      validateForm(
        { ...coords, lat: '40.7', lon: '74W', tzMode: 'offset', offset: '-05:00' },
        TODAY,
      ),
    ).toMatchObject({ ok: true, share: { lon: -74, offsetOverride: -18000 } });
    const badTz = validateForm(
      { ...coords, lat: '1', lon: '1', tzMode: 'iana', tz: 'kolkata' },
      TODAY,
    );
    expect(badTz.ok ? undefined : badTz.errors.tz).toMatch(/Asia\/Kolkata/);
  });

  it('parses offsets and coordinates', () => {
    expect(parseUtcOffset('+05:30')).toBe(19800);
    expect(parseUtcOffset('-3:00')).toBe(-10800);
    expect(parseUtcOffset('+05:21:10')).toBe(19270);
    expect(parseUtcOffset('0530')).toBe(19800);
    expect(parseUtcOffset('+16:00')).toBeUndefined();
    expect(parseUtcOffset('IST')).toBeUndefined();
    expect(parseCoord('25.45 S', 'lat')).toBe(-25.45);
    expect(parseCoord('25.45E', 'lat')).toBeUndefined();
    expect(parseCoord('-0.1278', 'lon')).toBe(-0.1278);
  });

  it('as-of is today while the 120-year dasha cycle lasts, else its last date', () => {
    expect(chooseAsOf('1990-05-01', TODAY)).toBe(TODAY);
    // R1b N5: more than 100 years ago but inside the 120-year cycle -> today
    expect(chooseAsOf('1910-01-01', TODAY)).toBe(TODAY);
    expect(chooseAsOf('1906-10-23', TODAY)).toBe(TODAY);
    // beyond the cycle -> its last date (120 years less 2 days)
    expect(chooseAsOf('1906-10-22', TODAY)).toBe('2026-10-20');
    expect(chooseAsOf('1889-11-14', TODAY)).toBe('2009-11-12');
    expect(chooseAsOf('1904-02-29', TODAY)).toBe('2024-02-27');
    expect(chooseAsOf('1900-03-01', TODAY)).toBe('2020-02-28');
    expect(chooseAsOf('1896-02-29', TODAY)).toBe('2016-02-27');
  });
});
