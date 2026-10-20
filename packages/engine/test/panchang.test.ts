/**
 * Panchang at birth.
 * - V1 correctness: definitional facts (karana mapping, 30 tithis and 11 karanas over the 60
 *   half-tithis of a synodic month, the tithi being sidereal-independent), vara before/after
 *   sunrise, and sunrise against USNO (fixtures/v1/sunrise.json, same stated definition).
 * - Properties: karana partition; end times are the real boundaries.
 */
import { Body, type BodyId, type Swe } from '@jyotir/swe-wasm';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  FIXED_KARANAS,
  MOVABLE_KARANAS,
  NORTH_INDIAN_V1,
  VARAS,
  computePanchang,
  isoToJd,
  karanaOf,
  lmtWeekday,
  type BirthPanchang,
  type ConventionProfile,
} from '../src/index.js';
import { readFixture, swe as loadShared, unwrap } from './helpers.js';

let swe: Swe;
beforeAll(async () => {
  swe = await loadShared();
});

const DELHI = { lat: 28.6139, lon: 77.209 };
const lonOf = (jd: number, body: BodyId, sidereal: boolean): number => {
  const r = swe.calcUt(jd, body, { sidereal });
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value.lon;
};
const panchangAt = (jdUt: number, p: ConventionProfile = NORTH_INDIAN_V1): BirthPanchang =>
  unwrap(computePanchang({ jdUt, ...DELHI }, p, swe));

describe('V1 correctness: karana mapping (definition, plan R-8 / V1-KAR)', () => {
  it.each([
    [1, 'Kimstughna'],
    [2, 'Bava'],
    [8, 'Vishti'],
    [9, 'Bava'],
    [57, 'Vishti'],
    [58, 'Shakuni'],
    [59, 'Chatushpada'],
    [60, 'Naga'],
  ] as const)('half-tithi %i is %s', (h, name) => {
    expect(karanaOf(h)).toEqual({ halfTithi: h, name });
  });

  it('rejects half-tithis outside 1..60', () => {
    for (const h of [0, 61, 1.5, Number.NaN]) expect(() => karanaOf(h)).toThrow(RangeError);
  });

  it('property: 11 karanas partition the 60 half-tithis (7 movable x 8, 4 fixed x 1)', () => {
    const count = new Map<string, number[]>();
    for (let h = 1; h <= 60; h++) {
      const k = karanaOf(h);
      count.set(k.name, [...(count.get(k.name) ?? []), h]);
    }
    expect(count.size).toBe(11);
    for (const m of MOVABLE_KARANAS) expect(count.get(m)).toHaveLength(8);
    for (const [f, h] of Object.entries(FIXED_KARANAS)) expect(count.get(f)).toEqual([h]);
    expect([...count.values()].flat().sort((a, b) => a - b)).toEqual(
      Array.from({ length: 60 }, (_, i) => i + 1),
    );
  });
});

describe('V1 correctness: tithi, karana and yoga over a synodic month (engine)', () => {
  // 31 days from 2024-01-01 00:00 UT in 3-hour steps (a half-tithi lasts at least ~9 h).
  const start = 2460310.5;
  const samples: { jd: number; p: BirthPanchang }[] = [];
  beforeAll(() => {
    for (let jd = start; jd < start + 31; jd += 0.125) samples.push({ jd, p: panchangAt(jd) });
  });

  it('visits all 30 tithis, all 60 half-tithis and all 11 karanas, in order', () => {
    const tithis = new Set(samples.map((s) => s.p.tithi.index));
    const halves = new Set(samples.map((s) => s.p.karana.halfTithi));
    const karanas = new Set(samples.map((s) => s.p.karana.name));
    expect([...tithis].sort((a, b) => a - b)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(halves.size).toBe(60);
    expect(karanas.size).toBe(11);
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1]?.p.karana.halfTithi ?? 0;
      const b = samples[i]?.p.karana.halfTithi ?? 0;
      expect([0, 1], `half-tithi step at sample ${String(i)}`).toContain((b - a + 60) % 60);
    }
  });

  it('paksha is shukla for tithis 1..15 and krishna for 16..30; tithi = ceil(half-tithi / 2)', () => {
    for (const { p } of samples) {
      expect(p.tithi.paksha).toBe(p.tithi.index <= 15 ? 'shukla' : 'krishna');
      expect(p.tithi.index).toBe(Math.ceil(p.karana.halfTithi / 2));
    }
  });

  it('the tithi is ayanamsa-independent: it equals floor(tropical elongation / 12) + 1', () => {
    for (const { jd, p } of samples) {
      const sun = lonOf(jd, Body.SUN, false);
      const moon = lonOf(jd, Body.MOON, false);
      const e = (((moon - sun) % 360) + 360) % 360;
      expect(p.tithi.index).toBe(Math.floor(e / 12) + 1);
    }
  });

  it('yoga = floor(sidereal (Sun + Moon) / 13 deg 20 min), and all 27 occur in a month', () => {
    for (const { jd, p } of samples) {
      const sun = lonOf(jd, Body.SUN, true);
      const moon = lonOf(jd, Body.MOON, true);
      const sum = (sun + moon) % 360;
      expect(p.yoga.index).toBe(Math.floor(sum / (40 / 3)));
    }
    expect(new Set(samples.map((s) => s.p.yoga.index)).size).toBe(27);
  });

  it('property: each end time is the boundary (value unchanged 1 min before, next value 1 min after)', () => {
    const MIN = 1 / 1440;
    for (const { p } of samples.filter((_, i) => i % 8 === 0)) {
      const t = isoToJd(p.tithi.endsUtc);
      expect(panchangAt(t - MIN).tithi.index).toBe(p.tithi.index);
      expect(panchangAt(t + MIN).tithi.index).toBe((p.tithi.index % 30) + 1);
      const k = isoToJd(p.karana.endsUtc);
      expect(panchangAt(k + MIN).karana.halfTithi).toBe((p.karana.halfTithi % 60) + 1);
      const y = isoToJd(p.yoga.endsUtc);
      expect(panchangAt(y + MIN).yoga.index).toBe((p.yoga.index + 1) % 27);
      const n = isoToJd(p.nakshatra.endsUtc);
      expect(panchangAt(n - MIN).nakshatra.index).toBe(p.nakshatra.index);
      expect(panchangAt(n + MIN).nakshatra.index).toBe((p.nakshatra.index + 1) % 27);
    }
  });
});

interface SunrisePoint {
  place: string;
  lat: number;
  lon: number;
  tzHours: number;
  date: string;
  rise: string;
}
const sunrise = (readFixture('v1/sunrise.json') as { definition: string; points: SunrisePoint[] })
  .points;

describe('V1 correctness: sunrise and vara', () => {
  it('profile default (upper limb, refracted) sunrise matches USNO within 1 minute', () => {
    for (const pt of sunrise) {
      const [y, m, d] = pt.date.split('-').map(Number) as [number, number, number];
      const [hh, mm] = pt.rise.split(':').map(Number) as [number, number];
      const usnoUt = swe.julday(y, m, d, hh + mm / 60 - pt.tzHours);
      // A birth at local noon: the vara day started at that morning's sunrise.
      const p = unwrap(
        computePanchang(
          { jdUt: swe.julday(y, m, d, 12 - pt.tzHours), lat: pt.lat, lon: pt.lon },
          NORTH_INDIAN_V1,
          swe,
        ),
      );
      expect(p.sunriseDefinition).toBe('upper-limb-refracted');
      expect(Math.abs(isoToJd(p.sunriseUtc) - usnoUt) * 1440).toBeLessThanOrEqual(1);
    }
  });

  // 2024-01-01 was a Monday (Gregorian calendar). USNO sunrise at New Delhi: 07:14 IST.
  it('a birth before local sunrise belongs to the previous weekday', () => {
    const before = panchangAt(swe.julday(2024, 1, 1, 7.0 - 5.5)); // 07:00 IST
    const after = panchangAt(swe.julday(2024, 1, 1, 7.5 - 5.5)); // 07:30 IST
    expect(before.vara).toBe('Sunday');
    expect(after.vara).toBe('Monday');
    expect(isoToJd(before.nextSunriseUtc)).toBeCloseTo(isoToJd(after.sunriseUtc), 6);
    // Late night and the small hours after midnight are still Monday's vara.
    expect(panchangAt(swe.julday(2024, 1, 1, 23 - 5.5)).vara).toBe('Monday');
    expect(panchangAt(swe.julday(2024, 1, 2, 3 - 5.5)).vara).toBe('Monday');
    expect(panchangAt(swe.julday(2024, 1, 2, 8 - 5.5)).vara).toBe('Tuesday');
  });

  it('sunset falls between the vara sunrise and the next sunrise', () => {
    const p = panchangAt(swe.julday(2024, 1, 1, 12 - 5.5));
    const [r, s, n] = [p.sunriseUtc, p.sunsetUtc, p.nextSunriseUtc].map(isoToJd) as [
      number,
      number,
      number,
    ];
    expect(r).toBeLessThan(s);
    expect(s).toBeLessThan(n);
    expect((n - r) * 24).toBeCloseTo(24, 0);
  });

  it('weekday of a JD by local mean time: J2000.0 (2000-01-01) was a Saturday', () => {
    expect(VARAS[lmtWeekday(2451545.0, 0)]).toBe('Saturday');
    // 2000-01-01 22:00 UT is already 2000-01-02 (Sunday) by LMT at 77 E.
    expect(VARAS[lmtWeekday(2451545.0 + 10 / 24, 77)]).toBe('Sunday');
  });

  it('the profile sunrise definition is honoured: centre and geometric rise later', () => {
    const jd = swe.julday(2024, 1, 1, 12 - 5.5);
    const rise = (sunriseDef: ConventionProfile['sunrise']): number =>
      isoToJd(panchangAt(jd, { ...NORTH_INDIAN_V1, sunrise: sunriseDef }).sunriseUtc);
    const upperRefr = rise({ disc: 'upper-limb', refraction: true });
    const centreRefr = rise({ disc: 'centre', refraction: true });
    const upperGeo = rise({ disc: 'upper-limb', refraction: false });
    const centreGeo = rise({ disc: 'centre', refraction: false });
    expect(centreRefr).toBeGreaterThan(upperRefr);
    expect(upperGeo).toBeGreaterThan(upperRefr);
    expect(centreGeo).toBeGreaterThan(centreRefr);
    // Semi-diameter ~16' and refraction ~34' at ~0.27 deg/min of altitude at 28.6 N in winter.
    expect((centreRefr - upperRefr) * 1440).toBeGreaterThan(0.5);
    expect((centreRefr - upperRefr) * 1440).toBeLessThan(2.5);
    expect(
      panchangAt(jd, { ...NORTH_INDIAN_V1, sunrise: { disc: 'centre', refraction: false } })
        .sunriseDefinition,
    ).toBe('centre-geometric');
  });

  it('polar night has no sunrise: HIGH_LATITUDE error, not a guess', () => {
    const r = computePanchang(
      { jdUt: swe.julday(2024, 1, 1, 12), lat: 80, lon: 15 },
      NORTH_INDIAN_V1,
      swe,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.diagnostics[0].code).toBe('HIGH_LATITUDE');
  });

  it('rejects invalid input', () => {
    const r = computePanchang({ jdUt: Number.NaN, lat: 0, lon: 0 }, NORTH_INDIAN_V1, swe);
    expect(r.ok).toBe(false);
  });
});
