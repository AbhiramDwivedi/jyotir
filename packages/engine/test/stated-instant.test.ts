/**
 * R1b B3: with a +-N minute window, the segment holding the stated instant
 * must carry the continuous values (longitudes, degrees) of the stated
 * instant itself, not of some other representative instant of the segment.
 * The reference values come straight from Swiss Ephemeris (housesEx / calcUt),
 * not from the engine's chart code.
 */
import { Body, type Swe } from '@jyotir/swe-wasm';
import { createZoneLoader, type ZoneTable } from '@jyotir/tzdata';
import { nodeFsFetcher } from '@jyotir/tzdata/node';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  computeFacts,
  julianDayUt,
  norm,
  type BirthInput,
  type Degrees,
  type IsoDate,
  type LocalClock,
  type TimeSegment,
} from '../src/index.js';
import { angleDiff, swe as loadShared, unwrap } from './helpers.js';

let swe: Swe;
let kolkata: ZoneTable;
beforeAll(async () => {
  swe = await loadShared();
  const z = await createZoneLoader(nodeFsFetcher()).zone('Asia/Kolkata');
  if (!z.ok) throw new Error(z.message);
  kolkata = z.value;
});

const sec = (iso: string): number => Date.parse(iso) / 1000;
const at = <T>(segs: readonly TimeSegment<T>[], iso: string): T => {
  const t = sec(iso);
  const s = segs.find((x) => t >= sec(x.fromUtc) && t < sec(x.toUtc)) ?? segs[segs.length - 1];
  if (s === undefined) throw new Error('empty');
  return s.value;
};

const DELHI = { lat: 28.6519 as Degrees, lon: 77.2314 as Degrees, tz: 'Asia/Kolkata' };

function input(date: string, time: string, plusMinusMin?: number): BirthInput {
  const base = {
    localDate: date as IsoDate,
    localTime: time as LocalClock,
    place: DELHI,
    asOf: '2026-01-01' as IsoDate,
  };
  return plusMinusMin === undefined
    ? { ...base, timeAccuracy: 'exact' }
    : { ...base, timeAccuracy: 'window', plusMinusMin };
}

const ascAt = (t: number): number => {
  const r = swe.housesEx(julianDayUt(t), { lat: DELHI.lat, lon: DELHI.lon }, 'W', {
    sidereal: true,
  });
  if (!r.ok) throw new Error('housesEx');
  return norm(r.value.ascendant);
};
const moonAt = (t: number): number => {
  const r = swe.calcUt(julianDayUt(t), Body.MOON, { sidereal: true });
  if (!r.ok) throw new Error('calcUt');
  return norm(r.value.lon);
};

describe('[fixture] window chart: values at the stated instant (R1b B3)', () => {
  // Delhi 2024-03-15 14:00 IST (08:30Z) +-30 min: lagna Cancer 3 deg 43 min; the window
  // starts in Gemini, so the lagna frame has several segments and the stated instant is not
  // the representative of its own.
  const cases: readonly [string, string, number | undefined][] = [
    ['2024-03-15', '14:00', 30],
    ['2024-03-15', '14:00', 15],
    ['2024-03-15', '14:00', undefined],
    ['2010-06-21', '05:50', 30],
  ];
  for (const [date, time, pm] of cases) {
    it(`${date} ${time} ${pm === undefined ? 'exact' : `+-${String(pm)} min`}`, () => {
      const f = unwrap(computeFacts(input(date, time, pm), { swe, zone: kolkata }));
      const utc = f.resolved.utc;
      const t = sec(utc);
      if (f.lagnaFrame === undefined) throw new Error('lagna missing');
      const lagna = at(f.lagnaFrame, utc).lagna;
      // to 1 arcsecond: the lagna moves about 15 arcmin per minute of time here
      expect(angleDiff(lagna.lon, ascAt(t))).toBeLessThan(1 / 3600);
      expect(angleDiff(at(f.planets.Moon, utc).lon, moonAt(t))).toBeLessThan(1 / 3600);
      expect(at(f.vargas.D1 ?? [], utc).lagnaSign).toBe(lagna.sign);
    });
  }

  it('the reproduced numbers: Cancer 3 deg 43 min at 14:00, not 4 deg 40 min (14:04:25)', () => {
    const f = unwrap(computeFacts(input('2024-03-15', '14:00', 30), { swe, zone: kolkata }));
    const t = sec(f.resolved.utc);
    expect(f.resolved.utc).toBe('2024-03-15T08:30:00Z');
    const arcmin = (x: number): number => Math.floor((x - 30 * Math.floor(x / 30)) * 60);
    expect(Math.floor(ascAt(t) / 30)).toBe(3); // Cancer
    expect(arcmin(ascAt(t))).toBe(3 * 60 + 43);
    // before the fix the table showed the lagna of the segment's representative instant
    expect(arcmin(ascAt(sec('2024-03-15T08:34:25Z')))).toBe(4 * 60 + 40);
    const lagna = at(f.lagnaFrame ?? [], f.resolved.utc).lagna;
    expect(lagna.sign).toBe(3);
    expect(Math.floor(lagna.degInSign * 60)).toBe(3 * 60 + 43);
  });
});
