/**
 * Transits (M6b): sign ingresses, stations, transit segments, Sade Sati and the dhaiyas.
 *
 * Correctness: ingress and station dates published in panchangs (Lahiri sidereal; +-1 day absorbs
 * ephemeris and ayanamsa differences between almanacs), Saturn's sidereal period, and a dense
 * brute-force scan (a different algorithm) for the coarse-grid search. Properties: segments
 * partition the window, the nodes are always opposite, Sade Sati phases follow the Moon-relative
 * definition.
 */
import { Body, type Swe } from '@jyotir/swe-wasm';
import { createZoneLoader } from '@jyotir/tzdata';
import { nodeFsFetcher } from '@jyotir/tzdata/node';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  computeFactsWith,
  computeTransits,
  computeTransitsWith,
  defaultTransitWindow,
  norm,
  signIngresses,
  signIndex,
  stations,
  TRANSIT_GRAHAS,
  type BirthInput,
  type Degrees,
  type IsoDate,
  type IsoUtc,
  type LocalClock,
  type SignIndex,
  type TransitNatal,
  type TransitReport,
} from '../src/index.js';
import { swe as loadShared, unwrap, yieldToWorker } from './helpers.js';

let swe: Swe;
beforeAll(async () => {
  swe = await loadShared();
});

const OPTS = { sidMode: 1, node: 'mean' as const };
const jd = (iso: string): number => Date.parse(iso) / 86_400_000 + 2440587.5;
const days = (a: string, b: string): number => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;
const isoOf = (j: number): string => new Date((j - 2440587.5) * 86_400_000).toISOString();
const S = {
  Aries: 0,
  Taurus: 1,
  Gemini: 2,
  Cancer: 3,
  Leo: 4,
  Capricorn: 9,
  Aquarius: 10,
  Pisces: 11,
} as const;
const saturnLon = (j: number): number => {
  const r = swe.calcUt(j, Body.SATURN, { sidereal: true, sidMode: 1 });
  if (!r.ok) throw new Error('calcUt');
  return norm(r.value.lon);
};

describe('sign ingresses against published panchang dates (Lahiri, +-1 day)', () => {
  const find = (
    g: Parameters<typeof signIngresses>[1],
    a: string,
    b: string,
  ): { at: string; from: number; to: number; retrograde: boolean }[] =>
    signIngresses(swe, g, jd(a), jd(b), OPTS).map((x) => ({
      at: isoOf(x.jd),
      from: x.from,
      to: x.to,
      retrograde: x.retrograde,
    }));

  // Widely published panchang dates: Saturn entered sidereal Aquarius 29 April 2022, retrograded
  // back into Capricorn 12 July 2022, and re-entered Aquarius 17 January 2023.
  it('Saturn: Aquarius 2022-04-29, back to Capricorn 2022-07-12 (retrograde), again 2023-01-17', () => {
    const xs = find('Saturn', '2022-01-01', '2023-12-31');
    expect(xs.map((x) => [x.from, x.to, x.retrograde])).toEqual([
      [S.Capricorn, S.Aquarius, false],
      [S.Aquarius, S.Capricorn, true],
      [S.Capricorn, S.Aquarius, false],
    ]);
    const [a, b, c] = xs;
    expect(days(a?.at ?? '', '2022-04-29T12:00Z')).toBeLessThanOrEqual(1);
    expect(days(b?.at ?? '', '2022-07-12T12:00Z')).toBeLessThanOrEqual(1);
    expect(days(c?.at ?? '', '2023-01-17T12:00Z')).toBeLessThanOrEqual(1);
  });

  // Widely published panchang date: Saturn entered sidereal Pisces 29 March 2025.
  it('Saturn: Pisces 2025-03-29', () => {
    const xs = find('Saturn', '2025-01-01', '2025-12-31');
    expect(xs).toHaveLength(1);
    expect(xs[0]?.to).toBe(S.Pisces);
    expect(days(xs[0]?.at ?? '', '2025-03-29T12:00Z')).toBeLessThanOrEqual(1);
  });

  // Widely published panchang dates: Jupiter entered sidereal Gemini 14 May 2025, Cancer
  // 18 October 2025 (the "atichari" move) and retrograded back into Gemini 5 December 2025.
  it('Jupiter: Gemini 2025-05-14, Cancer 2025-10-18, back to Gemini 2025-12-05', () => {
    const xs = find('Jupiter', '2025-01-01', '2025-12-31');
    expect(xs.map((x) => [x.to, x.retrograde])).toEqual([
      [S.Gemini, false],
      [S.Cancer, false],
      [S.Gemini, true],
    ]);
    expect(days(xs[0]?.at ?? '', '2025-05-14T12:00Z')).toBeLessThanOrEqual(1);
    expect(days(xs[1]?.at ?? '', '2025-10-18T12:00Z')).toBeLessThanOrEqual(1);
    expect(days(xs[2]?.at ?? '', '2025-12-05T12:00Z')).toBeLessThanOrEqual(1);
  });

  // Widely published panchang date: Rahu (mean) entered sidereal Aquarius and Ketu Leo on
  // 18 May 2025.
  it('Rahu Aquarius and Ketu Leo on 2025-05-18, at the same instant', () => {
    const r = find('Rahu', '2025-01-01', '2025-12-31');
    const k = find('Ketu', '2025-01-01', '2025-12-31');
    expect(r.map((x) => [x.to, x.retrograde])).toEqual([[S.Aquarius, true]]);
    expect(k.map((x) => [x.to, x.retrograde])).toEqual([[S.Leo, true]]);
    expect(days(r[0]?.at ?? '', '2025-05-18T12:00Z')).toBeLessThanOrEqual(1);
    expect(k[0]?.at).toBe(r[0]?.at);
  });

  // Widely published panchang date: Saturn entered sidereal Capricorn 24 January 2020.
  it('Saturn: Capricorn 2020-01-24', () => {
    const xs = find('Saturn', '2020-01-01', '2020-12-31');
    expect(xs.map((x) => x.to)).toEqual([S.Capricorn]);
    expect(days(xs[0]?.at ?? '', '2020-01-24T12:00Z')).toBeLessThanOrEqual(1);
  });
});

describe('stations against published dates (+-1 day)', () => {
  // Widely published: Saturn retrograde from 13 July 2025, direct on 28 November 2025.
  it('Saturn 2025: retrograde 07-13, direct 11-28', () => {
    const xs = stations(swe, 'Saturn', jd('2025-01-01'), jd('2026-01-01'), OPTS);
    expect(xs.map((x) => x.kind)).toEqual(['retrograde', 'direct']);
    expect(days(isoOf(xs[0]?.jd ?? 0), '2025-07-13T12:00Z')).toBeLessThanOrEqual(1);
    expect(days(isoOf(xs[1]?.jd ?? 0), '2025-11-28T12:00Z')).toBeLessThanOrEqual(1);
  });
});

describe('coarse search against a dense brute-force scan', () => {
  const dense = (g: 'Sun' | 'Mercury' | 'Venus' | 'Mars', a: number, b: number): number[] => {
    const body = { Sun: Body.SUN, Mercury: Body.MERCURY, Venus: Body.VENUS, Mars: Body.MARS }[g];
    const out: number[] = [];
    const step = 0.05;
    const sgn = (j: number): number => {
      const r = swe.calcUt(j, body, { sidereal: true, sidMode: 1 });
      if (!r.ok) throw new Error('calcUt');
      return signIndex(norm(r.value.lon));
    };
    let prev = sgn(a);
    for (let j = a + step; j <= b; j += step) {
      const s = sgn(j);
      if (s !== prev) out.push(j);
      prev = s;
    }
    return out;
  };

  it('finds every crossing, each within the dense step and accurate to a minute', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('Sun', 'Mercury', 'Venus', 'Mars' as const),
        fc.integer({ min: 2433282, max: 2488069 }),
        (g, a) => {
          const b = a + 200;
          const coarse = signIngresses(swe, g, a, b, OPTS);
          const ref = dense(g, a, b);
          expect(coarse.map((x) => x.jd).length).toBe(ref.length);
          coarse.forEach((x, i) => {
            expect(Math.abs(x.jd - (ref[i] ?? 0))).toBeLessThan(0.051);
          });
        },
      ),
      { numRuns: 6 },
    );
  });

  it('each ingress instant is within a minute of the sign change', () => {
    const minute = 1 / 1440;
    for (const g of ['Saturn', 'Jupiter', 'Mars', 'Mercury'] as const) {
      for (const x of signIngresses(swe, g, jd('2020-01-01'), jd('2028-01-01'), OPTS)) {
        const body = {
          Saturn: Body.SATURN,
          Jupiter: Body.JUPITER,
          Mars: Body.MARS,
          Mercury: Body.MERCURY,
        }[g];
        const sg = (j: number): SignIndex => {
          const r = swe.calcUt(j, body, { sidereal: true, sidMode: 1 });
          if (!r.ok) throw new Error('calcUt');
          return signIndex(norm(r.value.lon));
        };
        expect(sg(x.jd - minute)).toBe(x.from);
        expect(sg(x.jd + minute)).toBe(x.to);
      }
    }
  });
});

const W = (from: string, to: string) => ({ fromUtc: from as IsoUtc, toUtc: to as IsoUtc });
const natal = (moonSign: SignIndex, lagnaSign?: SignIndex): TransitNatal => ({
  moonSign,
  ...(lagnaSign === undefined ? {} : { lagnaSign }),
  birthUtc: '1985-06-01T00:00:00Z' as IsoUtc,
  moonSignVaries: false,
  lagnaSignVaries: false,
});
const report = (
  n: TransitNatal,
  from = '2026-01-01T00:00:00Z',
  to = '2028-01-01T00:00:00Z',
): TransitReport => unwrap(computeTransits(swe, n, { window: W(from, to) }));

describe('transit segments (properties)', () => {
  it('segments of every graha partition the window with no gaps', () => {
    const r = report(natal(S.Aquarius, S.Aries));
    for (const g of TRANSIT_GRAHAS) {
      const segs = r.planets[g];
      expect(segs.length).toBeGreaterThan(0);
      expect(Date.parse(segs[0]?.fromUtc ?? '')).toBeLessThanOrEqual(Date.parse(r.window.fromUtc));
      expect(Date.parse(segs.at(-1)?.toUtc ?? '')).toBeGreaterThanOrEqual(
        Date.parse(r.window.toUtc),
      );
      for (let i = 1; i < segs.length; i++) {
        expect(segs[i]?.fromUtc).toBe(segs[i - 1]?.toUtc);
        const step = ((segs[i]?.sign ?? 0) - (segs[i - 1]?.sign ?? 0) + 12) % 12;
        expect([1, 11]).toContain(step);
      }
      for (const s of segs) {
        expect(s.openStart).toBeUndefined();
        expect(s.openEnd).toBeUndefined();
        expect(s.houseFromMoon).toBe(((s.sign - S.Aquarius + 12) % 12) + 1);
        expect(s.houseFromLagna).toBe(((s.sign - S.Aries + 12) % 12) + 1);
      }
    }
  });

  it('true segment edges: Saturn in Pisces from 2025-03-29 although the window starts in 2026', () => {
    const r = report(natal(S.Aquarius));
    const first = r.planets.Saturn[0];
    expect(first?.sign).toBe(S.Pisces);
    expect(first?.startsBeforeWindow).toBe(true);
    expect(days(first?.fromUtc ?? '', '2025-03-29T12:00Z')).toBeLessThanOrEqual(1);
  });

  it('Rahu and Ketu are always exactly opposite', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1950, max: 2080 }), (y) => {
        const r = report(
          natal(S.Leo),
          `${String(y)}-01-01T00:00:00Z`,
          `${String(y + 3)}-01-01T00:00:00Z`,
        );
        expect(r.planets.Ketu.map((s) => [s.fromUtc, s.toUtc])).toEqual(
          r.planets.Rahu.map((s) => [s.fromUtc, s.toUtc]),
        );
        r.planets.Rahu.forEach((s, i) => {
          expect(r.planets.Ketu[i]?.sign).toBe((s.sign + 6) % 12);
        });
      }),
      { numRuns: 5 },
    );
  });

  it('ingresses and stations lie inside the window and are sorted', () => {
    const r = report(natal(S.Cancer));
    const w0 = Date.parse(r.window.fromUtc);
    const w1 = Date.parse(r.window.toUtc);
    for (const xs of [r.ingresses.map((x) => x.atUtc), r.stations.map((x) => x.atUtc)]) {
      expect([...xs].sort()).toEqual(xs);
      for (const t of xs) {
        expect(Date.parse(t)).toBeGreaterThanOrEqual(w0);
        expect(Date.parse(t)).toBeLessThan(w1);
      }
    }
    // Mercury turns retrograde about three times a year.
    expect(
      r.stations.filter((s) => s.graha === 'Mercury' && s.kind === 'retrograde').length,
    ).toBeGreaterThanOrEqual(5);
  });

  it('rejects an empty or malformed window', () => {
    const bad = computeTransits(swe, natal(S.Aries), {
      window: W('2027-01-01T00:00:00Z', '2026-01-01T00:00:00Z'),
    });
    expect(bad.ok).toBe(false);
  });
});

describe('Sade Sati and dhaiya', () => {
  const HOUSES = { 'sade-sati': [12, 1, 2], kantaka: [4], ashtama: [8] } as const;
  const PHASE = { 12: 'rising', 1: 'peak', 2: 'setting' } as const;

  it('Moon in Aquarius: Sade Sati from 2020-01-24 (Saturn into Capricorn), setting phase from 2025-03-29', () => {
    const r = report(natal(S.Aquarius));
    const ss = r.saturn.inWindow.find((s) => s.kind === 'sade-sati');
    expect(ss).toBeDefined();
    expect(days(ss?.fromUtc ?? '', '2020-01-24T12:00Z')).toBeLessThanOrEqual(1);
    expect(days(ss?.phases?.rising?.fromUtc ?? '', '2020-01-24T12:00Z')).toBeLessThanOrEqual(1);
    expect(days(ss?.phases?.peak?.fromUtc ?? '', '2022-04-29T12:00Z')).toBeLessThanOrEqual(1);
    expect(days(ss?.phases?.setting?.fromUtc ?? '', '2025-03-29T12:00Z')).toBeLessThanOrEqual(1);
    // The retrograde return of July 2022 to January 2023 is kept as separate stays.
    expect(ss?.segments.map((s) => s.houseFromMoon).slice(0, 3)).toEqual([12, 1, 12]);
  });

  it('every period follows the Moon-relative definition and agrees with the ephemeris', () => {
    for (const moon of [S.Aries, S.Gemini, S.Aquarius] as const) {
      const r = report(natal(moon));
      expect(r.saturn.lifetime.length).toBeGreaterThan(6);
      for (const span of r.saturn.lifetime) {
        const segs = span.segments;
        expect(segs[0].fromUtc).toBe(span.fromUtc);
        expect(segs.at(-1)?.toUtc).toBe(span.toUtc);
        for (const s of segs) {
          expect(HOUSES[span.kind]).toContain(s.houseFromMoon);
          expect(s.houseFromMoon).toBe(((s.sign - moon + 12) % 12) + 1);
          expect(s.phase).toBe(
            span.kind === 'sade-sati' ? PHASE[s.houseFromMoon as 12 | 1 | 2] : 'whole',
          );
          const mid = (jd(s.fromUtc) + jd(s.toUtc)) / 2;
          expect(signIndex(saturnLon(mid))).toBe(s.sign);
        }
        // contiguous, or separated by a retrograde excursion just outside the period
        for (let i = 1; i < segs.length; i++) {
          const gap = jd(segs[i]?.fromUtc ?? '') - jd(segs[i - 1]?.toUtc ?? '');
          expect(gap).toBeGreaterThanOrEqual(0);
          expect(gap).toBeLessThan(365);
        }
        // just outside the span, Saturn is not in a house of this kind
        const hour = 1 / 24;
        for (const j of [jd(span.fromUtc) - hour, jd(span.toUtc) + hour]) {
          const h = ((signIndex(saturnLon(j)) - moon + 12) % 12) + 1;
          expect(HOUSES[span.kind]).not.toContain(h);
        }
      }
    }
  });

  it('successive Sade Satis start about one Saturn period (29.46 years) apart', () => {
    const r = report(natal(S.Gemini));
    const starts = r.saturn.lifetime
      .filter((s) => s.kind === 'sade-sati')
      .map((s) => jd(s.fromUtc));
    expect(starts.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < starts.length; i++) {
      const years = ((starts[i] ?? 0) - (starts[i - 1] ?? 0)) / 365.25;
      expect(years).toBeGreaterThan(27);
      expect(years).toBeLessThan(32);
    }
  });
});

describe('default window', () => {
  it('1 January of the asOf year to 1 January two years on, local midnight (IST)', () => {
    expect(defaultTransitWindow('2026-03-15' as IsoDate, () => 19800)).toEqual({
      fromUtc: '2025-12-31T18:30:00.000Z',
      toUtc: '2027-12-31T18:30:00.000Z',
    });
  });

  it('uses the offset in force at local midnight (US Eastern in January)', () => {
    const ny = (t: number): number => (new Date(t * 1000).getUTCMonth() < 2 ? -18000 : -14400);
    expect(defaultTransitWindow('2026-07-04' as IsoDate, ny)?.fromUtc).toBe(
      '2026-01-01T05:00:00.000Z',
    );
  });

  it('computeTransitsWith: default window in the chart zone and the natal signs from facts', async () => {
    const input: BirthInput = {
      localDate: '1985-06-01' as IsoDate,
      localTime: '10:00' as LocalClock,
      timeAccuracy: 'exact',
      place: { lat: 28.6519 as Degrees, lon: 77.2314 as Degrees, tz: 'Asia/Kolkata' },
      asOf: '2026-03-15' as IsoDate,
    };
    const loader = createZoneLoader(nodeFsFetcher());
    const facts = unwrap(await computeFactsWith(input, { swe, loader }));
    const r = unwrap(await computeTransitsWith(input, facts, { swe, loader }));
    expect(r.window).toEqual({
      fromUtc: '2025-12-31T18:30:00.000Z',
      toUtc: '2027-12-31T18:30:00.000Z',
    });
    expect(r.natal.moonSign).toBe(facts.planets.Moon[0].value.sign);
    expect(r.natal.lagnaSign).toBe(facts.lagnaFrame?.[0].value.lagna.sign);
    expect(r.saturn.lifetime.every((s) => Date.parse(s.toUtc) > Date.parse('1985-06-01'))).toBe(
      true,
    );
  });
});

describe('true node (optional): short forward runs near a boundary', () => {
  const trueSign = (j: number): SignIndex => {
    const r = swe.calcUt(j, Body.TRUE_NODE, { sidereal: true, sidMode: 1 });
    if (!r.ok) throw new Error('calcUt');
    return signIndex(norm(r.value.lon));
  };
  const dense = (a: number, b: number, step: number): number[] => {
    const out: number[] = [];
    let prev = trueSign(a);
    for (let j = a + step; j <= b; j += step) {
      const s = trueSign(j);
      if (s !== prev) out.push(j);
      prev = s;
    }
    return out;
  };

  // A real case found by a 0.05-day scan of 1950-2050: in January 1960 the true node crosses the
  // Leo/Virgo boundary and back within a few hours, inside a single grid step.
  it('finds a back-and-forth crossing a few hours apart (JD 2437058, January 1960)', () => {
    const a = 2437050;
    const b = 2437066;
    const ref = dense(a, b, 0.002);
    expect(ref.length).toBeGreaterThanOrEqual(2);
    const got = signIngresses(swe, 'Rahu', a, b, { sidMode: 1, node: 'true' });
    expect(got.length).toBe(ref.length);
    got.forEach((x, i) => {
      // the longitude jitters by ~1e-5 deg at the boundary, so a crossing is placed within the
      // few-minute jitter cluster: allow 7 minutes
      expect(Math.abs(x.jd - (ref[i] ?? 0))).toBeLessThan(0.005);
    });
  });

  it('matches a dense scan on random windows', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 2433282, max: 2469807 }), async (a) => {
        await yieldToWorker();
        const b = a + 120;
        const ref = dense(a, b, 0.01);
        const got = signIngresses(swe, 'Rahu', a, b, { sidMode: 1, node: 'true' });
        expect(got.length).toBe(ref.length);
        got.forEach((x, i) => {
          expect(Math.abs(x.jd - (ref[i] ?? 0))).toBeLessThan(0.011);
        });
      }),
      { numRuns: 4 },
    );
  }, 120_000); // heavy property test: the 20 s default times out under full parallel load on Windows
});

describe('natal sign uncertainty', () => {
  it('warns when the Moon or lagna sign varies inside the birth-time window', () => {
    const n: TransitNatal = {
      ...natal(S.Aries, S.Leo),
      moonSignVaries: true,
      lagnaSignVaries: true,
    };
    const w = W('2026-01-01T00:00:00Z', '2026-06-01T00:00:00Z');
    const r = computeTransits(swe, n, { window: w });
    expect(r.ok).toBe(true);
    expect(r.diagnostics.map((d) => [d.code, d.severity, d.path])).toEqual([
      ['FACT_SEGMENTED', 'warning', '/natal/moonSign'],
      ['FACT_SEGMENTED', 'warning', '/natal/lagnaSign'],
    ]);
    expect(computeTransits(swe, natal(S.Aries), { window: w }).diagnostics).toEqual([]);
  });
});
