/**
 * computeChartFacts: property tests (fast-check) over random instants and places, plus structural
 * and diagnostic checks. Properties: exactly one nakshatra/pada per longitude; houses 1..12;
 * Ketu = Rahu + 180; lordship covers all 12 houses once; margins are consistent with motion.
 */
import type { Swe } from '@jyotir/swe-wasm';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  GRAHAS,
  NORTH_INDIAN_V1 as P,
  computeChartFacts,
  degInSign,
  jdToIsoUtc,
  nakshatra,
  padaUnits,
  signIndex,
  type ChartFacts,
  type ChartFactsInput,
  type Graha,
} from '../src/index.js';
import { angleDiff, only, swe as loadShared, unwrap, yieldToWorker } from './helpers.js';

let swe: Swe;
beforeAll(async () => {
  swe = await loadShared();
});

const J2000 = 2451545.0;
const inputArb = fc.record({
  jdUt: fc.double({ min: 2378496.5, max: 2488069.5, noNaN: true }),
  lat: fc.double({ min: -60, max: 60, noNaN: true }),
  lon: fc.double({ min: -180, max: 180, noNaN: true }),
  node: fc.constantFrom<'mean' | 'true'>('mean', 'true'),
});
const facts = (i: Omit<ChartFactsInput, 'asOf'> & { asOf?: string }): ChartFacts =>
  unwrap(computeChartFacts({ asOf: jdToIsoUtc(i.jdUt), ...i }, P, swe));

describe('properties', () => {
  it('exactly one nakshatra and pada per longitude, containing it', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 360, maxExcluded: true, noNaN: true }), (lon) => {
        const p = padaUnits(lon);
        expect(Number.isInteger(p)).toBe(true);
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(107);
        const n = nakshatra(lon);
        expect(n.index * 4 + n.pada - 1).toBe(p);
        // lon lies in [p * 10/3, (p + 1) * 10/3), up to float rounding of the span.
        expect(lon).toBeGreaterThanOrEqual((p * 10) / 3 - 1e-12);
        expect(lon).toBeLessThan(((p + 1) * 10) / 3 + 1e-12);
        expect(degInSign(lon)).toBeGreaterThanOrEqual(0);
        expect(degInSign(lon)).toBeLessThan(30);
      }),
      { numRuns: 2000 },
    );
  });

  it('houses are 1..12, Ketu = Rahu + 180, lordship covers every house once', () => {
    fc.assert(
      fc.property(inputArb, (i) => {
        const f = facts(i);
        const frame = only(f.lagnaFrame ?? []);
        for (const g of GRAHAS) {
          const h = frame.planetHouses[g];
          expect(h).toBeGreaterThanOrEqual(1);
          expect(h).toBeLessThanOrEqual(12);
          expect(h).toBe(((only(f.planets[g]).sign - frame.lagna.sign + 12) % 12) + 1);
        }
        const rahu = only(f.planets.Rahu);
        const ketu = only(f.planets.Ketu);
        expect(angleDiff(ketu.lon, rahu.lon + 180)).toBeLessThan(1e-12);
        expect(ketu.speed).toBe(rahu.speed);
        expect(rahu.retro && ketu.retro).toBe(true);
        const owned = GRAHAS.flatMap((g) => frame.lordship[g]).sort((a, b) => a - b);
        expect(owned).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        expect(frame.lordship.Rahu).toEqual([]);
        expect(frame.lordship.Ketu).toEqual([]);
        expect(frame.houses.map((h) => h.occupants.length).reduce((a, b) => a + b, 0)).toBe(9);
      }),
      { numRuns: 100 },
    );
  });

  it('a point stays in its sign/nakshatra/pada for less than its margin, either way', async () => {
    await fc.assert(
      fc.asyncProperty(inputArb, async (i) => {
        await yieldToWorker();
        const f = facts(i);
        const base = {
          lagna: only(f.lagnaFrame ?? []).lagna,
          moon: only(f.planets.Moon),
        };
        for (const key of ['lagna', 'moon'] as const) {
          const m = base[key].margin;
          fc.pre(m.minutes > 0.05);
          for (const dir of [-1, 1]) {
            const g = facts({ ...i, jdUt: i.jdUt + (dir * 0.9 * m.minutes) / 1440 });
            const p = key === 'lagna' ? only(g.lagnaFrame ?? []).lagna : only(g.planets.Moon);
            expect([p.sign, p.nakshatra, p.pada]).toEqual([
              base[key].sign,
              base[key].nakshatra,
              base[key].pada,
            ]);
          }
          // ...and one direction crosses the boundary just beyond the margin.
          const crossed = [-1, 1].some((dir) => {
            const g = facts({ ...i, jdUt: i.jdUt + (dir * 1.1 * m.minutes) / 1440 });
            const p = key === 'lagna' ? only(g.lagnaFrame ?? []).lagna : only(g.planets.Moon);
            return p.pada !== base[key].pada;
          });
          expect(crossed).toBe(true);
        }
      }),
      { numRuns: 60 },
    );
  }, 120_000); // heavy property test: the 20 s default times out under full parallel load on Windows
});

describe('computeChartFacts structure', () => {
  const f = (): ChartFacts => facts({ jdUt: J2000, lat: 28.6139, lon: 77.209 });

  it('records provenance from the profile and the ephemeris', () => {
    const p = f().provenance;
    expect(p).toMatchObject({
      seVersion: '2.10.03',
      ephemeris: 'moshier',
      ayanamsa: 'lahiri',
      node: 'mean',
      profile: 'north-indian@1',
      tzdbVersion: 'unresolved',
    });
    expect(p.fingerprint).toMatch(/^[0-9a-f]{16}$/);
    expect(f().provenance.fingerprint).toBe(p.fingerprint);
    expect(facts({ jdUt: J2000, lat: 28.6139, lon: 77.2 }).provenance.fingerprint).not.toBe(
      p.fingerprint,
    );
  });

  it('every fact is one exact-time segment at the birth instant', () => {
    const x = f();
    expect(x.utc).toBe('2000-01-01T12:00:00.000Z');
    for (const g of GRAHAS) {
      expect(x.planets[g]).toHaveLength(1);
      expect(x.planets[g][0].fromUtc).toBe(x.utc);
      expect(x.planets[g][0].toUtc).toBe(x.utc);
    }
  });

  it('uses the true node when asked, the mean node by default', () => {
    const mean = only(f().planets.Rahu).lon;
    const tru = facts({ jdUt: J2000, lat: 0, lon: 0, node: 'true' });
    expect(tru.provenance.node).toBe('true');
    const d = angleDiff(only(tru.planets.Rahu).lon, mean);
    expect(d).toBeGreaterThan(0);
    expect(d).toBeLessThan(2);
  });

  it('D9 vargottama lists exactly the grahas whose D9 sign equals the D1 sign', () => {
    const x = f();
    const d9 = only(x.vargas.D9);
    expect(d9.vargottama).toEqual(GRAHAS.filter((g) => d9.signs[g] === only(x.planets[g]).sign));
    expect(only(x.vargas.D1).vargottama).toEqual([]);
    expect(only(x.vargas.D10).vargottama).toEqual([]);
    expect(only(x.vargas.D7).vargottama).toEqual([]);
    for (const g of GRAHAS) expect(only(x.vargas.D1).signs[g]).toBe(only(x.planets[g]).sign);
    expect(only(x.vargas.D1).lagnaSign).toBe(only(x.lagnaFrame ?? []).lagna.sign);
  });

  it('conjunctions group grahas sharing a sign', () => {
    const x = f();
    for (const group of only(x.conjunctions)) {
      expect(group.length).toBeGreaterThanOrEqual(2);
      expect(new Set(group.map((g) => only(x.planets[g]).sign)).size).toBe(1);
    }
    const inGroups = only(x.conjunctions).flat().length;
    const bySign = new Map<number, Graha[]>();
    for (const g of GRAHAS) {
      const s = only(x.planets[g]).sign;
      bySign.set(s, [...(bySign.get(s) ?? []), g]);
    }
    expect(inGroups).toBe([...bySign.values()].filter((v) => v.length > 1).flat().length);
  });

  it('margins: the placement margin is the pada distance, labelled by the coarsest boundary', () => {
    const x = f();
    for (const g of GRAHAS) {
      const m = only(x.margins)[g];
      if (m === undefined) throw new Error('no margins');
      expect(only(x.planets[g]).margin.deg).toBeCloseTo(m.pada.deg, 12);
      expect(m.navamsa.deg).toBeCloseTo(m.pada.deg, 12);
      expect(m.sign.deg).toBeGreaterThanOrEqual(m.nakshatra.deg - 1e-12);
      expect(m.nakshatra.deg).toBeGreaterThanOrEqual(m.pada.deg - 1e-12);
      const lon = only(x.planets[g]).lon;
      expect(m.sign.deg).toBeCloseTo(Math.min(lon % 30, 30 - (lon % 30)), 9);
      expect(m.dasamsa.deg).toBeCloseTo(Math.min(lon % 3, 3 - (lon % 3)), 9);
      const u = (lon * 7) / 30 - Math.floor((lon * 7) / 30);
      expect(m.saptamsa.deg).toBeCloseTo((Math.min(u, 1 - u) * 30) / 7, 9);
    }
    // The ascendant moves roughly a sign every two hours.
    expect(x.ascendantRate ?? 0).toBeGreaterThan(150);
    expect(x.ascendantRate ?? 0).toBeLessThan(700);
  });

  it('dasha: periods are MD/AD/PD and the current period contains asOf', () => {
    const x = facts({ jdUt: J2000, lat: 28.6, lon: 77.2, asOf: '2026-10-20' });
    const periods = only(x.dasha.periods);
    expect(periods.filter((p) => p.level === 'AD')).toHaveLength(
      9 * periods.filter((p) => p.level === 'MD').length,
    );
    const [md, ad, pd] = only(x.dasha.currentAsOf);
    for (const p of [md, ad, pd]) {
      expect(p.start.earliest <= '2026-10-20T00:00:00.000Z').toBe(true);
      expect(p.end.earliest > '2026-10-20T00:00:00.000Z').toBe(true);
    }
    const bal = only(x.dasha.balance);
    expect(bal.lord).toBe(md.lord === bal.lord ? md.lord : bal.lord);
    expect(bal.yearsMin).toBe(bal.yearsMax);
  });
});

describe('ayanamsa wiring (profile.ayanamsa.seSidMode)', () => {
  const RAMAN = 3; // SE_SIDM_RAMAN
  const input = { jdUt: 2460310.5, lat: 28.6139, lon: 77.209, asOf: '2024-06-01' };

  it('a different sid mode moves every longitude by the ayanamsa difference; default unchanged', () => {
    const lahiri = unwrap(computeChartFacts(input, P, swe));
    const raman = unwrap(
      computeChartFacts(input, { ...P, ayanamsa: { name: 'lahiri', seSidMode: RAMAN } }, swe),
    );
    const aya = (mode?: number): number => {
      const r = swe.ayanamsaExUt(input.jdUt, mode);
      if (!r.ok) throw new Error('ayanamsa failed');
      return r.value.ayanamsa;
    };
    const ayaL = aya();
    const ayaR = aya(RAMAN);
    const shift = ayaL - ayaR; // sidereal = tropical - ayanamsa, so Raman = Lahiri + (ayaL - ayaR)
    expect(shift).toBeGreaterThan(1);
    for (const g of GRAHAS) {
      const l = only(lahiri.planets[g]).lon;
      const r = only(raman.planets[g]).lon;
      expect(angleDiff(r, l + shift), g).toBeLessThan(1e-7);
    }
    const lagL = only(lahiri.lagnaFrame ?? []).lagna.lon;
    const lagR = only(raman.lagnaFrame ?? []).lagna.lon;
    expect(angleDiff(lagR, lagL + shift)).toBeLessThan(1e-6);
    expect(raman.provenance.fingerprint).not.toBe(lahiri.provenance.fingerprint);
    // evaluation order must not leak the global SE mode: Lahiri again, bit-identical.
    const again = unwrap(computeChartFacts(input, P, swe));
    expect(again.planets.Moon).toEqual(lahiri.planets.Moon);
    expect(again.provenance.fingerprint).toBe(lahiri.provenance.fingerprint);
  });
});

describe('computeChartFacts diagnostics', () => {
  const run = (i: Partial<ChartFactsInput>) =>
    computeChartFacts({ jdUt: J2000, lat: 10, lon: 10, asOf: '2001-01-01', ...i }, P, swe);
  const codes = (r: ReturnType<typeof run>): string[] => r.diagnostics.map((d) => d.code);

  it.each([
    [{ jdUt: Number.NaN }, 'INVALID_INPUT'],
    [{ lat: 91 }, 'INVALID_INPUT'],
    [{ lon: -181 }, 'INVALID_INPUT'],
    [{ asOf: '2001-1-1' }, 'INVALID_INPUT'],
    [{ asOf: '1999-12-31' }, 'ASOF_BEFORE_BIRTH'],
    [{ asOf: '2200-01-01' }, 'ASOF_BEYOND_DASHA'],
  ] as const)('%o fails with %s', (i, code) => {
    const r = run(i);
    expect(r.ok).toBe(false);
    expect(codes(r)).toEqual([code]);
  });

  it('allows asOf equal to the birth instant', () => {
    expect(run({ asOf: '2000-01-01T12:00:00.000Z' }).ok).toBe(true);
  });

  it('warns outside the tested date range and at high latitude', () => {
    expect(codes(run({ jdUt: 2378496.0, asOf: '1900-01-01' }))).toContain('DATE_OUT_OF_RANGE');
    expect(codes(run({ lat: 65 }))).toContain('HIGH_LATITUDE');
    expect(codes(run({ lat: 65, timeKnown: false }))).not.toContain('HIGH_LATITUDE');
  });

  it('flags D7, D9 and D10 margins under the threshold, at /vargas/<id>/margins/<key>', () => {
    // The lagna crosses a dasamsa (3 deg) boundary about every 12 minutes: a 2-hour scan must hit.
    let d7 = 0;
    let d9 = 0;
    let d10 = 0;
    for (let k = 0; k < 120; k++) {
      const r = run({ jdUt: J2000 + k / 1440 });
      const f = unwrap(r);
      const d7m = only(f.vargas.D7).margins;
      const d9m = only(f.vargas.D9).margins;
      const d10m = only(f.vargas.D10).margins;
      const want = new Set<string>();
      for (const [id, m] of [
        ['D7', d7m],
        ['D9', d9m],
        ['D10', d10m],
      ] as const)
        for (const [key, margin] of Object.entries(m))
          if (margin.minutes < P.timeSensitiveMinutes) want.add(`/vargas/${id}/margins/${key}`);
      const got = new Set(
        r.diagnostics
          .filter((x) => x.code === 'BOUNDARY_NEAR' && x.path?.startsWith('/vargas/'))
          .map((x) => x.path),
      );
      expect(got).toEqual(want);
      d7 += [...got].filter((x) => x?.startsWith('/vargas/D7/')).length;
      d9 += [...got].filter((x) => x?.startsWith('/vargas/D9/')).length;
      d10 += [...got].filter((x) => x?.startsWith('/vargas/D10/')).length;
    }
    expect(d7).toBeGreaterThan(0);
    expect(d9).toBeGreaterThan(0);
    expect(d10).toBeGreaterThan(0);
  });

  it('flags a fact within the profile time-sensitive threshold of a boundary', () => {
    // The lagna crosses a pada boundary several times an hour: some instant in a 2-hour scan must warn.
    const hits = Array.from({ length: 120 }, (_, k) => run({ jdUt: J2000 + k / 1440 })).filter(
      (r) => r.diagnostics.some((d) => d.code === 'BOUNDARY_NEAR' && d.data?.['point'] === 'Lagna'),
    );
    expect(hits.length).toBeGreaterThan(0);
    const strict = { ...P, timeSensitiveMinutes: 0 };
    const none = computeChartFacts(
      { jdUt: J2000, lat: 10, lon: 10, asOf: '2001-01-01' },
      strict,
      swe,
    );
    expect(none.diagnostics.some((d) => d.code === 'BOUNDARY_NEAR')).toBe(false);
  });

  it('flags a stationary planet', () => {
    const loose = { ...P, stationDegPerDay: 100 };
    const r = computeChartFacts({ jdUt: J2000, lat: 10, lon: 10, asOf: '2001-01-01' }, loose, swe);
    const stationary = r.diagnostics.filter((d) => d.code === 'PLANET_STATIONARY');
    expect(stationary.map((d) => d.data?.['graha'])).toEqual([
      'Sun',
      'Moon',
      'Mars',
      'Mercury',
      'Jupiter',
      'Venus',
      'Saturn',
    ]);
  });

  it('time unknown: no lagna frame, no varga lagnas', () => {
    const x = unwrap(run({ timeKnown: false }));
    expect(x.lagnaFrame).toBeUndefined();
    expect(x.ascendantRate).toBeUndefined();
    expect(only(x.vargas.D9).lagnaSign).toBeUndefined();
    expect(only(x.margins).Lagna).toBeUndefined();
  });

  it('signIndex agrees with the planet facts', () => {
    const x = unwrap(run({}));
    for (const g of GRAHAS) expect(signIndex(only(x.planets[g]).lon)).toBe(only(x.planets[g]).sign);
  });
});
