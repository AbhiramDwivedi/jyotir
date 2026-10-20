/**
 * V2 IMPLEMENTATION FIDELITY (not correctness): the TS chart facts reproduce the frozen Python
 * engine (reference/python/horoscope/chart.py) for the features both implement.
 * Fixtures: fixtures/v2/chart.json from tools/fixtures/gen_chart_fixtures.py.
 *
 * Dasha dates: chart.py adds timedeltas to the naive local birth datetime; the TS engine works in
 * UTC. The two coincide only when local == UTC, which is how the generator calls it, so only that
 * case is compared, at chart.py's resolution (calendar dates, periods clipped to
 * [birth, birth + 120 y)). The dasha comparison feeds the 6-decimal Moon longitude chart.py itself
 * used, so it tests the dasha arithmetic, not the Moon position.
 */
import type { Swe } from '@jyotir/swe-wasm';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  NORTH_INDIAN_V1,
  computeChartFacts,
  jdToIsoUtc,
  vimshottari,
  type DignityState,
  type Graha,
} from '../src/index.js';
import { angleDiff, only, readFixture, swe as loadShared, unwrap } from './helpers.js';

interface FxPlanet {
  lon: number;
  speed: number;
  sign: number;
  nakshatra: number;
  pada: number;
  nakshatraLord: string;
  dignity: string;
  combust: boolean;
  retro: boolean;
  house: number;
  navamsa: number;
}
interface FxCase {
  utc: string;
  jdUt: number;
  lat: number;
  lon: number;
  node: 'mean' | 'true';
  lagna: { lon: number; sign: number; nakshatra: number; pada: number; navamsa: number };
  planets: Record<Graha, FxPlanet>;
  dasha: {
    moonLonUsed: number;
    balance: { lord: string; years: number; elapsed_fraction: number };
    /** chart.py's own formula, unrounded (generator exact_balance). */
    balanceExact: { lord: string; years: number; elapsedFraction: number };
    mahadashas: {
      lord: string;
      start: string;
      end: string;
      antardashas: [string, string, string][];
    }[];
  };
}
interface Fixture {
  seVersion: string;
  ayanamsaMode: number;
  calcFlags: number;
  cases: FxCase[];
}

const fx = readFixture('v2/chart.json') as Fixture;
const PY_DIGNITY: Record<string, DignityState> = { '-': 'none' };
const LON_TOL = 1e-9; // V2-LON
const TRUE_NODE_LON_TOL = 1e-7; // plan section 8 (M1a: libm ulps amplified)
const SPEED_TOL = 1e-6; // deg/day, plan section 8
const max = { lon: 0, trueNodeLon: 0, lagnaLon: 0, speed: 0, balance: 0 };
const compared = { discrete: 0, dashaDates: 0 };

let swe: Swe;
beforeAll(async () => {
  swe = await loadShared();
});

describe('V2 fidelity: chart facts vs reference/python (not correctness)', () => {
  it('uses the same Swiss Ephemeris version and settings as the oracle', () => {
    expect(fx.seVersion).toBe('2.10.03');
    expect(swe.version()).toBe(fx.seVersion);
    expect(fx.ayanamsaMode).toBe(1);
    expect(fx.calcFlags).toBe(65536 | 256 | 4);
    expect(fx.cases.length).toBeGreaterThanOrEqual(300);
  });

  it('reproduces positions, lagna and every discrete fact', () => {
    for (const c of fx.cases) {
      const f = unwrap(
        computeChartFacts(
          { jdUt: c.jdUt, lat: c.lat, lon: c.lon, asOf: jdToIsoUtc(c.jdUt), node: c.node },
          NORTH_INDIAN_V1,
          swe,
        ),
      );
      expect(f.provenance.node).toBe(c.node);
      const frame = only(f.lagnaFrame ?? []);
      const d9 = only(f.vargas.D9);
      max.lagnaLon = Math.max(max.lagnaLon, angleDiff(frame.lagna.lon, c.lagna.lon));
      expect([frame.lagna.sign, frame.lagna.nakshatra, frame.lagna.pada, d9.lagnaSign]).toEqual([
        c.lagna.sign,
        c.lagna.nakshatra,
        c.lagna.pada,
        c.lagna.navamsa,
      ]);
      for (const [g, want] of Object.entries(c.planets) as [Graha, FxPlanet][]) {
        const p = only(f.planets[g]);
        const d = angleDiff(p.lon, want.lon);
        if ((g === 'Rahu' || g === 'Ketu') && c.node === 'true')
          max.trueNodeLon = Math.max(max.trueNodeLon, d);
        else max.lon = Math.max(max.lon, d);
        max.speed = Math.max(max.speed, Math.abs(p.speed - want.speed));
        const got = {
          sign: p.sign,
          nakshatra: p.nakshatra,
          pada: p.pada,
          dignity: p.dignity.state,
          combust: p.combust,
          retro: p.retro,
          house: frame.planetHouses[g],
          navamsa: d9.signs[g],
        };
        expect(got, `${c.utc} ${g}`).toEqual({
          sign: want.sign,
          nakshatra: want.nakshatra,
          pada: want.pada,
          dignity: PY_DIGNITY[want.dignity] ?? want.dignity,
          combust: want.combust,
          retro: want.retro,
          house: want.house,
          navamsa: want.navamsa,
        });
        compared.discrete += 8;
      }
    }
    expect(max.lon).toBeLessThanOrEqual(LON_TOL);
    expect(max.lagnaLon).toBeLessThanOrEqual(LON_TOL);
    expect(max.trueNodeLon).toBeLessThanOrEqual(TRUE_NODE_LON_TOL);
    expect(max.speed).toBeLessThanOrEqual(SPEED_TOL);
  });

  it('reproduces the dasha balance and MD/AD dates where the arithmetic coincides (local == UTC)', () => {
    const day = (jd: number): string => jdToIsoUtc(jd).slice(0, 10);
    for (const c of fx.cases) {
      const v = vimshottari(c.dasha.moonLonUsed, c.jdUt, NORTH_INDIAN_V1);
      expect(v.balance.lord).toBe(c.dasha.balance.lord);
      expect(v.balance.lord).toBe(c.dasha.balanceExact.lord);
      // V2-DASHA: balance within 1e-9 years of chart.py's unrounded formula, fed the same Moon longitude.
      const dev = Math.abs(v.balance.years - c.dasha.balanceExact.years);
      max.balance = Math.max(max.balance, dev);
      expect(dev).toBeLessThanOrEqual(1e-9);
      expect(
        Math.abs(v.balance.elapsedFraction - c.dasha.balanceExact.elapsedFraction),
      ).toBeLessThanOrEqual(1e-9);
      // The rounded values chart.py returns (4 and 6 decimals) are also consistent.
      expect(Math.abs(v.balance.years - c.dasha.balance.years)).toBeLessThanOrEqual(5e-5 + 1e-12);
      // Clip to [birth, birth + 120 y) exactly as chart.py does, then compare calendar dates.
      const lo = c.jdUt;
      const hi = c.jdUt + 120 * NORTH_INDIAN_V1.dasha.yearDays;
      const clip = (s: { startJd: number; endJd: number }): [string, string] | undefined => {
        const a = Math.max(s.startJd, lo);
        const b = Math.min(s.endJd, hi);
        return b > a ? [day(a), day(b)] : undefined;
      };
      const mds = v.spans.filter((s) => s.level === 'MD');
      expect(mds.map((m) => m.lord)).toEqual(c.dasha.mahadashas.map((m) => m.lord));
      mds.forEach((md, i) => {
        const want = c.dasha.mahadashas[i];
        if (want === undefined) throw new Error('MD count mismatch');
        expect(clip(md)).toEqual([want.start, want.end]);
        const ads = v.spans
          .filter((s) => s.level === 'AD' && s.startJd >= md.startJd && s.endJd <= md.endJd)
          .map((s) => {
            const r = clip(s);
            return r === undefined ? undefined : [s.lord, ...r];
          })
          .filter((x) => x !== undefined);
        expect(ads, `${c.utc} MD ${md.lord}`).toEqual(want.antardashas);
        compared.dashaDates += 2 + 2 * ads.length;
      });
    }
    console.info(
      `V2 chart max deviations: lon ${max.lon.toExponential(2)} deg, true-node lon ${max.trueNodeLon.toExponential(2)} deg, ` +
        `lagna ${max.lagnaLon.toExponential(2)} deg, speed ${max.speed.toExponential(2)} deg/day, ` +
        `balance ${max.balance.toExponential(2)} y (vs chart.py's unrounded formula); ` +
        `${String(compared.discrete)} discrete facts and ${String(compared.dashaDates)} dasha dates exact`,
    );
  });
});
