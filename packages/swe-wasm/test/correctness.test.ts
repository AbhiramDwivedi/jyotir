/**
 * V1 ASTRONOMICAL ACCURACY (correctness) against independent published references.
 * - Lahiri ayanamsa at J2000.0: published 23 deg 51 min (Indian Astronomical Ephemeris / Lahiri tables).
 * - Tropical apparent geocentric longitudes: JPL Horizons (fixtures/v1/horizons.json).
 * - Sunrise/sunset: USNO (fixtures/v1/sunrise.json).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { Body, SE_CALC_RISE, SE_CALC_SET, loadSwe, type BodyId, type Swe } from '../src/index.js';
import { angleDiff, readFixture, unwrap } from './helpers.js';

interface HorizonsPoint {
  body: string;
  seBody: number;
  jdUt: number;
  lon: number;
  lat: number;
  url: string;
}
interface SunrisePoint {
  place: string;
  lat: number;
  lon: number;
  tzHours: number;
  date: string;
  rise: string;
  set: string;
}

const horizons = (readFixture('v1/horizons.json') as { retrieved: string; points: HorizonsPoint[] })
  .points;
const sunrise = (readFixture('v1/sunrise.json') as { points: SunrisePoint[] }).points;

const ARCSEC = 1 / 3600;
const BODY_BY_ID = new Map<number, BodyId>(Object.values(Body).map((b) => [b, b]));

let swe: Swe;
beforeAll(async () => {
  swe = await loadSwe();
});

describe('V1 correctness (independent references)', () => {
  it('Lahiri ayanamsa at J2000.0 is 23 deg 51 min within 1 arcmin', () => {
    const jd2000 = swe.julday(2000, 1, 1, 12);
    expect(jd2000).toBe(2451545.0);
    const { ayanamsa } = unwrap(swe.ayanamsaExUt(jd2000));
    const published = 23 + 51 / 60;
    console.info(
      `Lahiri at J2000.0: ${String(ayanamsa)} deg; off published 23d51m by ${String((ayanamsa - published) * 3600)} arcsec`,
    );
    expect(Math.abs(ayanamsa - published)).toBeLessThanOrEqual(1 / 60);
  });

  it('matches JPL Horizons tropical apparent longitudes (planets 2", Moon 5")', () => {
    expect(horizons.length).toBeGreaterThanOrEqual(3);
    const report: string[] = [];
    for (const p of horizons) {
      const id = BODY_BY_ID.get(p.seBody);
      if (id === undefined) throw new Error(`unknown SE body ${String(p.seBody)}`);
      const got = unwrap(swe.calcUt(p.jdUt, id, { sidereal: false }));
      const errArcsec = angleDiff(got.lon, p.lon) / ARCSEC;
      report.push(`${p.body}@${String(p.jdUt)}: ${errArcsec.toFixed(3)}"`);
      expect(errArcsec, `${p.body} at JD ${String(p.jdUt)}`).toBeLessThanOrEqual(
        id === Body.MOON ? 5 : 2,
      );
    }
    console.info(`Horizons longitude errors: ${report.join(', ')}`);
  });

  it('sunrise and sunset match USNO within 1 minute', () => {
    for (const p of sunrise) {
      const [y, m, d] = p.date.split('-').map(Number);
      if (y === undefined || m === undefined || d === undefined)
        throw new Error(`bad date ${p.date}`);
      // Search from local midnight, expressed in UT.
      const start = swe.julday(y, m, d, 0) - p.tzHours / 24;
      const geo = { lon: p.lon, lat: p.lat, alt: 0 };
      for (const [label, rsmi, want] of [
        ['rise', SE_CALC_RISE, p.rise],
        ['set', SE_CALC_SET, p.set],
      ] as const) {
        const ev = unwrap(
          swe.riseTrans(start, Body.SUN, geo, { rsmi, atpress: 1013.25, attemp: 15 }),
        );
        if (ev.kind !== 'event') throw new Error(`no ${label} at ${p.place}`);
        const localMin = ((ev.jdUt - start) * 1440) % 1440;
        const [hh, mm] = want.split(':').map(Number);
        const wantMin = (hh ?? Number.NaN) * 60 + (mm ?? Number.NaN);
        console.info(
          `${p.place} ${p.date} ${label}: SE ${localMin.toFixed(2)} min, USNO ${String(wantMin)} min`,
        );
        expect(Math.abs(localMin - wantMin)).toBeLessThanOrEqual(1);
      }
    }
  });
});
