/**
 * M2c birth-time uncertainty. Labels:
 *   [property]    fast-check over random births (seeded)
 *   [fixture]     situations found by computation in this file (independently of the
 *                 uncertainty code: direct swe-wasm calls, 1-minute scans and bisection here)
 *   [unit]        the bracket scan on synthetic functions
 *   [performance] reported, never gated (plan section 12)
 * None of these is a V2 fidelity test: reference/python has no uncertainty windows.
 */
import { Body, type Swe } from '@jyotir/swe-wasm';
import { createZoneLoader, type ZoneTable } from '@jyotir/tzdata';
import { nodeFsFetcher } from '@jyotir/tzdata/node';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  NAKSHATRAS,
  NAK_SPAN,
  NORTH_INDIAN_V1 as P,
  SIGNS,
  SPEED_NOISE,
  avakhada,
  baladi,
  birthBphsExtension,
  computeChartFacts,
  computePanchang,
  computeFacts,
  julianDayUt,
  maxTravel,
  nakshatra,
  norm,
  padaUnits,
  scanField,
  signIndex,
  vargaSign,
  vimshottariBalance,
  type BirthInput,
  type BoundaryEvent,
  type ChartFacts,
  type CoreFacts,
  type Degrees,
  type FactField,
  type FactsDeps,
  type FactsExtension,
  type Graha,
  type IsoDate,
  type LocalClock,
  type ScanField,
  type Segmented,
  type VargaId,
} from '../src/index.js';
import type { ExtensionInstant } from '../src/facts.js';
import { strengthExtension } from '../src/facts-extensions.js';
import { isoToJd } from '../src/chart/instant.js';
import { ashtottari } from '../src/dasha/ashtottari.js';
import { yogini } from '../src/dasha/yogini.js';
import { charaDasha } from '../src/dasha/chara.js';
import { narayanaDasha } from '../src/dasha/narayana.js';
import { only, swe as loadShared, unwrap, yieldToWorker } from './helpers.js';

let swe: Swe;
const loader = createZoneLoader(nodeFsFetcher());
const zones = new Map<string, ZoneTable>();
beforeAll(async () => {
  swe = await loadShared();
  for (const name of ['Asia/Kolkata', 'America/New_York']) {
    const z = await loader.zone(name);
    if (!z.ok) throw new Error(z.message);
    zones.set(name, z.value);
  }
});

// ---------------------------------------------------------------- helpers

const sec = (iso: string): number => Date.parse(iso) / 1000;

type Place = { lat: number; lon: number; tz?: string; offsetOverrideSec?: number };
function birth(
  localDate: string,
  time: string | undefined,
  place: Place,
  extra: { plusMinusMin?: number; ambiguityChoice?: 'earlier' | 'later'; asOf?: string } = {},
): BirthInput {
  const base = {
    localDate: localDate as IsoDate,
    place: { ...place, lat: place.lat as Degrees, lon: place.lon as Degrees },
    asOf: (extra.asOf ?? `${String(Number(localDate.slice(0, 4)) + 30)}-01-01`) as IsoDate,
    ...(extra.ambiguityChoice === undefined ? {} : { ambiguityChoice: extra.ambiguityChoice }),
  };
  if (time === undefined) return { ...base, timeAccuracy: 'unknown' };
  if (extra.plusMinusMin !== undefined)
    return {
      ...base,
      timeAccuracy: 'window',
      localTime: time as LocalClock,
      plusMinusMin: extra.plusMinusMin,
    };
  return { ...base, timeAccuracy: 'exact', localTime: time as LocalClock };
}

function deps(tz?: string): FactsDeps {
  const zone = tz === undefined ? undefined : zones.get(tz);
  return zone === undefined ? { swe } : { swe, zone };
}

function facts(input: BirthInput): CoreFacts {
  const tz = input.place.tz;
  return unwrap(computeFacts(input, deps(tz)));
}

function chartAt(t: number, f: CoreFacts, input: BirthInput): ChartFacts {
  return unwrap(
    computeChartFacts(
      {
        jdUt: julianDayUt(t),
        lat: input.place.lat,
        lon: input.place.lon,
        asOf: input.asOf,
        timeKnown: f.lagnaFrame !== undefined,
      },
      P,
      swe,
    ),
  );
}

const moonLon = (t: number): number => {
  const r = swe.calcUt(julianDayUt(t), Body.MOON, { sidereal: true });
  if (!r.ok) throw new Error('calcUt');
  return norm(r.value.lon);
};
const ascLon = (t: number, lat: number, lon: number): number => {
  const r = swe.housesEx(julianDayUt(t), { lat, lon }, 'W', { sidereal: true });
  if (!r.ok) throw new Error('housesEx');
  return norm(r.value.ascendant);
};

/** Independent change finder for the fixtures: 1-minute scan, then plain bisection to 1 ms. */
function findChange(key: (t: number) => number, t0: number, t1: number): number | undefined {
  for (let a = t0; a < t1; a += 60) {
    const b = Math.min(a + 60, t1);
    if (key(a) !== key(b)) {
      let lo = a;
      let hi = b;
      while (hi - lo > 0.001) {
        const m = (lo + hi) / 2;
        if (key(m) === key(lo)) lo = m;
        else hi = m;
      }
      return hi;
    }
  }
  return undefined;
}

// discrete projections of each family, as reported and as recomputed
const planetKey = (p: ChartFacts['planets']['Sun'][number]['value']): string =>
  [p.sign, p.nakshatra, p.pada, p.retro, p.combust, p.dignity.state].join('|');
type Family = {
  name: string;
  seg: Segmented<unknown>;
  key: (v: unknown) => string;
  at: (c: ChartFacts) => string;
};
function families(f: CoreFacts): Family[] {
  const out: Family[] = [];
  const g9: Graha[] = [
    'Sun',
    'Moon',
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
    'Rahu',
    'Ketu',
  ];
  for (const g of g9) {
    out.push({
      name: `planets.${g}`,
      seg: f.planets[g],
      key: (v) => planetKey(v as never),
      at: (c) => planetKey(only(c.planets[g])),
    });
  }
  if (f.lagnaFrame !== undefined) {
    const k = (v: unknown): string => {
      const l = v as NonNullable<ChartFacts['lagnaFrame']>[number]['value'];
      return JSON.stringify([
        l.lagna.sign,
        l.lagna.nakshatra,
        l.lagna.pada,
        l.houses,
        l.planetHouses,
      ]);
    };
    out.push({
      name: 'lagnaFrame',
      seg: f.lagnaFrame,
      key: k,
      at: (c) => k(only(c.lagnaFrame ?? [])),
    });
  }
  for (const v of ['D1', 'D7', 'D9', 'D10'] as const) {
    const k = (x: unknown): string => {
      const c = x as ChartFacts['vargas']['D1'][number]['value'];
      return JSON.stringify([c.lagnaSign, c.signs, c.vargottama]);
    };
    const s = f.vargas[v];
    if (s !== undefined)
      out.push({ name: `vargas.${v}`, seg: s, key: k, at: (c) => k(only(c.vargas[v])) });
  }
  const j = (x: unknown): string => JSON.stringify(x);
  out.push({ name: 'aspects', seg: f.aspects, key: j, at: (c) => j(only(c.aspects)) });
  out.push({
    name: 'rashiDrishti',
    seg: f.rashiDrishti,
    key: j,
    at: (c) => j(only(c.rashiDrishti)),
  });
  out.push({
    name: 'conjunctions',
    seg: f.conjunctions,
    key: j,
    at: (c) => j(only(c.conjunctions)),
  });
  out.push({
    name: 'dasha.balance',
    seg: f.dasha.balance,
    key: (x) => (x as { lord: string }).lord,
    at: (c) => only(c.dasha.balance).lord,
  });
  out.push({
    name: 'dasha.periods',
    seg: f.dasha.periods,
    key: (x) => (x as { lord: string }[]).map((p) => p.lord).join(','),
    at: (c) =>
      only(c.dasha.periods)
        .map((p) => p.lord)
        .join(','),
  });
  out.push({
    name: 'dasha.currentAsOf',
    seg: f.dasha.currentAsOf,
    key: (x) => (x as { lord: string }[]).map((p) => p.lord).join('/'),
    at: (c) =>
      only(c.dasha.currentAsOf)
        .map((p) => p.lord)
        .join('/'),
  });
  return out;
}

/** The value an event's kind describes, recomputed from chart facts at one instant. */
function eventValue(
  e: BoundaryEvent,
  c: ChartFacts,
  t: number,
  place: { lat: number; lon: number },
  asOf: string,
): string {
  const g = e.graha;
  const sign = (i: number | undefined): string => (i === undefined ? 'none' : (SIGNS[i] ?? 'none'));
  const nak = (i: number | undefined): string =>
    i === undefined ? 'none' : (NAKSHATRAS[i] ?? 'none');
  const p = g === undefined || g === 'Lagna' ? undefined : only(c.planets[g]);
  switch (e.kind) {
    case 'lagna-sign':
      return sign(only(c.lagnaFrame ?? []).lagna.sign);
    case 'moon-sign':
    case 'planet-sign':
      return sign(p?.sign);
    case 'moon-nakshatra':
      return nak(p?.nakshatra);
    case 'moon-pada':
    case 'planet-nakshatra':
      return `${nak(p?.nakshatra)}-${String(p?.pada)}`;
    case 'navamsa-sign':
      return g === 'Lagna'
        ? sign(only(c.vargas.D9).lagnaSign)
        : sign(only(c.vargas.D9).signs[g ?? 'Sun']);
    case 'saptamsa-sign':
      return g === 'Lagna'
        ? sign(only(c.vargas.D7).lagnaSign)
        : sign(only(c.vargas.D7).signs[g ?? 'Sun']);
    case 'dasamsa-sign':
      return g === 'Lagna'
        ? sign(only(c.vargas.D10).lagnaSign)
        : sign(only(c.vargas.D10).signs[g ?? 'Sun']);
    case 'retrograde':
      return p?.retro === true ? 'retrograde' : 'direct';
    case 'combustion':
      return p?.combust === true ? 'combust' : 'not combust';
    case 'dignity':
      return p?.dignity.state ?? 'none';
    case 'dasha-lord': {
      const ps = only(c.dasha.periods);
      const holds = (x: (typeof ps)[number]): boolean =>
        sec(x.start.earliest) <= t && t < sec(x.end.earliest);
      const md = ps.find((x) => x.level === 'MD' && holds(x));
      const ad = ps.find((x) => x.level === 'AD' && holds(x));
      return `MD/AD ${String(md?.lord)}/${String(ad?.lord)}`;
    }
    case 'dasha-current':
      return `MD/AD/PD ${only(c.dasha.currentAsOf)
        .map((x) => x.lord)
        .join('/')}`;
    case 'dasha-other-current': {
      // the dasha modules on the chart facts at t (not the scan's sampler)
      const system = e.from.split(' ')[0] ?? '';
      const jd = julianDayUt(t);
      const asOfJd = isoToJd(asOf);
      const moon = only(c.planets.Moon).lon;
      const lons = Object.fromEntries(
        Object.entries(c.planets).map(([k, s]): [string, number] => [k, only(s).lon]),
      ) as Record<Graha, number>;
      const lagnaSign = c.lagnaFrame?.[0]?.value.lagna.sign ?? 0;
      const rashi = { lagnaSign, longitudes: lons, birthJdUt: jd };
      const spans: readonly { level: string; name: string; startJd: number; endJd: number }[] =
        system === 'Ashtottari'
          ? ashtottari(moon, jd, P).spans.map((x) => ({ ...x, name: x.lord }))
          : system === 'Yogini'
            ? yogini(moon, jd, P).spans.map((x) => ({ ...x, name: x.yogini }))
            : (system === 'Chara' ? charaDasha(rashi, P) : narayanaDasha(rashi, P)).spans.map(
                (x) => ({ ...x, name: SIGNS[x.sign] }),
              );
      const at = (lvl: string) =>
        spans.find((x) => x.level === lvl && x.startJd <= asOfJd && asOfJd < x.endJd)?.name;
      const md = at('MD');
      const ad = at('AD');
      return `${system} MD/AD ${md === undefined || ad === undefined ? 'none' : `${md}/${ad}`}`;
    }
    case 'tithi':
    case 'karana':
    case 'yoga':
    case 'vara': {
      // computePanchang (Newton/riseTrans), independent of the scan's keys
      const pa = unwrap(computePanchang({ jdUt: julianDayUt(t), ...place }, P, swe));
      if (e.kind === 'tithi') return `${pa.tithiName} (${pa.tithi.paksha})`;
      if (e.kind === 'karana')
        return `${pa.karana.name} (half-tithi ${String(pa.karana.halfTithi)})`;
      if (e.kind === 'yoga') return pa.yogaName;
      return pa.vara;
    }
    case 'moon-vashya':
      return avakhada(only(c.planets.Moon).lon).vashya;
    case 'varga-sign': {
      // the label names the varga ('D45 Capricorn'); the sign is recomputed from the chart facts
      const v = e.from.split(' ')[0] as VargaId;
      const lon = g === 'Lagna' ? only(c.lagnaFrame ?? []).lagna.lon : (p?.lon ?? 0);
      return `${v} ${sign(vargaSign(v, lon))}`;
    }
    case 'chara-karaka': {
      const lons = Object.fromEntries(
        Object.entries(c.planets).map(([k, s]): [string, number] => [k, only(s).lon]),
      ) as Record<Graha, number>;
      return (['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const)
        .map((k) => ({ k, d: norm(lons[k]) % 30 }))
        .sort((a, b) => b.d - a.d)
        .map((x) => x.k)
        .join(' > ');
    }
    case 'baladi':
      return Object.entries(c.planets)
        .map(([k, s]) => `${k} ${baladi(only(s).lon)}`)
        .join(', ');
    case 'bphs-day': {
      // the extension's own evaluation (varaSunrise, specialLagnas, gulikaMandi), not the scan key
      const ext = birthBphsExtension({ swe, lat: place.lat, lon: place.lon, t0: t, t1: t });
      const v = unwrap(
        ext.evaluate({
          utcSec: t,
          jdUt: julianDayUt(t),
          chart: c,
          swe,
          profile: P,
        } as unknown as ExtensionInstant),
      );
      const sl = v.specialLagnas;
      const f = e.from;
      if (f.startsWith('ghati lagna')) return `ghati lagna ${sign(signIndex(sl.ghati))}`;
      if (f.startsWith('ghati ')) return `ghati ${String(Math.floor(v.ghatis))}`;
      if (f.startsWith('bhava lagna')) return `bhava lagna ${sign(signIndex(sl.bhava))}`;
      if (f.startsWith('hora lagna')) return `hora lagna ${sign(signIndex(sl.hora))}`;
      if (f.endsWith(' part')) return v.gulikaMandi.night ? 'night part' : 'day part';
      return v.period;
    }
    case 'shadbala-minimum': {
      // The strength extension's own evaluation from the chart facts at t (not the scan's sampler).
      const ext = strengthExtension({ swe, lat: place.lat, lon: place.lon, t0: t, t1: t });
      const v = unwrap(
        ext.evaluate({
          utcSec: t,
          jdUt: julianDayUt(t),
          chart: c,
          swe,
          profile: P,
        } as unknown as ExtensionInstant),
      );
      const sb =
        g === undefined || g === 'Lagna' || g === 'Rahu' || g === 'Ketu'
          ? undefined
          : v.shadbala[g];
      return sb?.meetsMinimum === true
        ? 'meets its Shadbala minimum'
        : 'below its Shadbala minimum';
    }
    default:
      return `unhandled ${e.kind as string}`;
  }
}

/** Some planet is inside its station noise band (retro flag is noise there). */
const inStationNoise = (c: ChartFacts): boolean =>
  (Object.entries(SPEED_NOISE) as [Graha, number][]).some(
    ([g, n]) => Math.abs(only(c.planets[g]).speed) < n,
  );

function checkStructure(f: CoreFacts): void {
  const [w0, w1] = f.resolved.window;
  const all: { name: string; seg: Segmented<unknown>; key?: (v: unknown) => string }[] = [
    ...families(f),
    ...Object.entries(f.extensions).map(([name, seg]) => ({ name, seg })),
  ];
  for (const fam of all) {
    const s = fam.seg;
    expect(s.length, fam.name).toBeGreaterThan(0);
    expect(sec(s[0].fromUtc), `${fam.name} starts at the window start`).toBe(sec(w0));
    expect(sec(s[s.length - 1]?.toUtc ?? ''), `${fam.name} ends at the window end`).toBe(sec(w1));
    for (let i = 0; i < s.length; i++) {
      const cur = s[i];
      if (cur === undefined) continue;
      if (sec(w1) > sec(w0))
        expect(sec(cur.toUtc), `${fam.name}[${String(i)}] has length`).toBeGreaterThan(
          sec(cur.fromUtc),
        );
      const next = s[i + 1];
      if (next !== undefined) {
        expect(next.fromUtc, `${fam.name} contiguous`).toBe(cur.toUtc);
        if (fam.key !== undefined)
          expect(fam.key(next.value), `${fam.name} adjacent differ`).not.toBe(fam.key(cur.value));
      }
    }
  }
}

/** Seeded random births: dates 1900-2099, |lat| <= 60, all three accuracies. */
const birthArb = fc
  .record({
    day: fc.integer({ min: -25567, max: 47481 }), // days since 1970: 1900-01-01 .. 2099-12-31
    minute: fc.integer({ min: 0, max: 1439 }),
    lat: fc.double({ min: -60, max: 60, noNaN: true }),
    lon: fc.double({ min: -180, max: 180, noNaN: true }),
    offsetQuarterHours: fc.integer({ min: -48, max: 56 }),
    accuracy: fc.constantFrom('exact', 'window', 'unknown', 'unknown'),
    plusMinus: fc.integer({ min: 1, max: 240 }),
  })
  .map((r) => {
    const d = new Date(r.day * 86_400_000).toISOString().slice(0, 10);
    const hm = `${String(Math.floor(r.minute / 60)).padStart(2, '0')}:${String(r.minute % 60).padStart(2, '0')}`;
    const place = { lat: r.lat, lon: r.lon, offsetOverrideSec: r.offsetQuarterHours * 900 };
    if (r.accuracy === 'unknown') return birth(d, undefined, place);
    return birth(d, hm, place, r.accuracy === 'window' ? { plusMinusMin: r.plusMinus } : {});
  });

// ---------------------------------------------------------------- [property]

describe('[property] segments over random birth windows (fast-check, seeded)', () => {
  it('cover the window, are contiguous and ordered; adjacent values differ', async () => {
    await fc.assert(
      fc.asyncProperty(birthArb, async (input) => {
        await yieldToWorker();
        checkStructure(facts(input));
      }),
      { numRuns: 25, seed: 20261020 },
    );
  }, 300_000);

  it('values are constant within a segment: recomputed at segment midpoints and edges', async () => {
    await fc.assert(
      fc.asyncProperty(birthArb, async (input) => {
        await yieldToWorker();
        const f = facts(input);
        for (const fam of families(f)) {
          // at most 8 segments per family per run (currentAsOf can have > 100 in a day)
          const step = Math.max(1, Math.floor(fam.seg.length / 8));
          for (let i = 0; i < fam.seg.length; i += step) {
            const s = fam.seg[i];
            if (s === undefined) continue;
            const a = sec(s.fromUtc);
            const b = sec(s.toUtc);
            const expected = fam.key(s.value);
            expect(fam.at(chartAt((a + b) / 2, f, input)), `${fam.name} midpoint`).toBe(expected);
            const first = chartAt(a, f, input);
            if (fam.at(first) !== expected && inStationNoise(first)) continue; // see SPEED_NOISE
            expect(fam.at(first), `${fam.name} first instant`).toBe(expected);
          }
        }
      }),
      { numRuns: 12, seed: 7 },
    );
  }, 300_000);

  it('boundary events are accurate to 1 s: old value 1 s before, new value 1 s after', async () => {
    let checked = 0;
    let stationBand = 0;
    await fc.assert(
      fc.asyncProperty(birthArb, async (input) => {
        await yieldToWorker();
        const f = facts(input);
        const [w0, w1] = f.resolved.window.map(sec) as [number, number];
        const isCurrent = (k: string): boolean =>
          k === 'dasha-current' || k === 'dasha-other-current';
        const others = f.changes.filter((e) => !isCurrent(e.kind));
        const current = [
          ...f.changes.filter((e) => e.kind === 'dasha-current').slice(0, 6),
          ...f.changes.filter((e) => e.kind === 'dasha-other-current').slice(0, 6),
        ];
        for (const e of [...others, ...current]) {
          const t = sec(e.atUtc);
          expect(t).toBeGreaterThan(w0);
          expect(t).toBeLessThanOrEqual(w1);
          if (t - 1 < w0 || t + 1 > w1) continue;
          // A station is the fitted zero of the speed; within the speed-noise band the
          // instantaneous retro flag is noise, so it is checked at the band's edges (<= 30 s).
          let tb = t - 1;
          let ta = t + 1;
          if (e.kind === 'retrograde') {
            const g = (e.graha ?? 'Sun') as Graha;
            const noisy = (x: number): boolean =>
              Math.abs(only(chartAt(x, f, input).planets[g]).speed) < (SPEED_NOISE[g] ?? 0);
            while (noisy(tb) && tb > t - 30) tb -= 0.5;
            while (noisy(ta) && ta < t + 30) ta += 0.5;
            stationBand = Math.max(stationBand, t - tb, ta - t);
            if (tb < w0 || ta > w1) continue;
          }
          expect(
            eventValue(e, chartAt(tb, f, input), tb, input.place, input.asOf),
            `${e.kind} ${String(e.graha)} before`,
          ).toBe(e.from);
          expect(
            eventValue(e, chartAt(ta, f, input), ta, input.place, input.asOf),
            `${e.kind} ${String(e.graha)} after`,
          ).toBe(e.to);
          checked++;
        }
      }),
      { numRuns: 12, seed: 11 },
    );
    expect(checked).toBeGreaterThan(50);
    if (stationBand > 0)
      console.log(`[property] widest station noise band checked: ${stationBand.toFixed(1)} s`);
  }, 300_000);

  it('no missed crossings: dense direct sampling agrees with the segments (Moon pada; lagna navamsa)', async () => {
    await fc.assert(
      fc.asyncProperty(birthArb, async (input) => {
        await yieldToWorker();
        const f = facts(input);
        const [w0, w1] = f.resolved.window.map(sec) as [number, number];
        const segAt = <T>(s: Segmented<T>, t: number): T | undefined =>
          s.find((x, i) => sec(x.fromUtc) <= t && (t < sec(x.toUtc) || i === s.length - 1))?.value;
        const near = (s: Segmented<unknown>, t: number): boolean =>
          s.some((x) => Math.abs(sec(x.fromUtc) - t) < 1 || Math.abs(sec(x.toUtc) - t) < 1);
        for (let t = w0; t <= w1; t += 120) {
          if (near(f.planets.Moon, t)) continue;
          const m = segAt(f.planets.Moon, t);
          expect((m?.nakshatra ?? -1) * 4 + (m?.pada ?? 0) - 1).toBe(padaUnits(moonLon(t)));
        }
        if (f.lagnaFrame !== undefined) {
          for (let t = w0; t <= w1; t += 15) {
            if (near(f.lagnaFrame, t)) continue;
            const l = segAt(f.lagnaFrame, t);
            expect((l?.lagna.nakshatra ?? -1) * 4 + (l?.lagna.pada ?? 0) - 1).toBe(
              padaUnits(ascLon(t, input.place.lat, input.place.lon)),
            );
          }
        }
      }),
      { numRuns: 15, seed: 3 },
    );
  }, 300_000);
});

// ---------------------------------------------------------------- [fixture]

const DELHI = { lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' };

describe('[fixture] unknown birth time', () => {
  // The first day from 2000-01-01 on which the Moon changes nakshatra during the local (IST) day,
  // found by direct swe-wasm evaluation at local 00:00 and 24:00 (IST = UTC+05:30 throughout).
  let day = '';
  let changeAt = 0;
  beforeAll(() => {
    for (let d = sec('2000-01-01T00:00:00Z') / 86400; ; d++) {
      const t0 = d * 86400 - 19800;
      const k = (t: number): number => nakshatra(moonLon(t)).index;
      if (k(t0) !== k(t0 + 86400)) {
        day = new Date(d * 86_400_000).toISOString().slice(0, 10);
        changeAt = findChange(k, t0, t0 + 86400) ?? 0;
        break;
      }
    }
  });

  it('has no lagna, houses, lordship or varga lagna; never assumes noon', () => {
    const r = computeFacts(birth(day, undefined, DELHI), deps('Asia/Kolkata'));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const f = r.value;
    expect(f.lagnaFrame).toBeUndefined();
    for (const v of ['D1', 'D7', 'D9', 'D10'] as const) {
      for (const s of f.vargas[v] ?? []) {
        expect(s.value.lagnaSign).toBeUndefined();
        expect(s.value.margins.Lagna).toBeUndefined();
      }
    }
    expect(f.margins).toBeUndefined();
    expect(f.ascendantRate).toBeUndefined();
    expect(f.changes.some((e) => e.graha === 'Lagna')).toBe(false);
    expect(r.diagnostics.some((d) => d.code === 'TIME_UNKNOWN')).toBe(true);
    // the window is the whole local day, not a noon instant
    expect(f.resolved.window).toEqual([`${prevDay(day)}T18:30:00Z`, `${day}T18:30:00Z`]);
    expect(f.uncertainty.windowLocal).toEqual([`${day}T00:00:00`, `${nextDay(day)}T00:00:00`]);
  });

  it('gives >= 2 Moon nakshatra segments, with the change found independently (+-1 s)', () => {
    const f = facts(birth(day, undefined, DELHI));
    const naks = [...new Set(f.planets.Moon.map((s) => s.value.nakshatra))];
    expect(naks.length).toBeGreaterThanOrEqual(2);
    const e = f.changes.find((x) => x.kind === 'moon-nakshatra');
    expect(e).toBeDefined();
    expect(Math.abs(sec(e?.atUtc ?? '') - changeAt)).toBeLessThan(1);
    // dasha balance: two lords, one segment each side of the change
    expect(f.dasha.balance.length).toBe(2);
    expect(f.uncertainty.dashaBalance.lords.length).toBe(2);
  });
});

const prevDay = (d: string): string =>
  new Date(Date.parse(`${d}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const nextDay = (d: string): string =>
  new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

describe('[fixture] +-N window around a lagna change', () => {
  // Delhi, 2010-06-21: the first lagna sign change after 06:00 IST, found by a 1-minute scan of
  // swe housesEx and bisection in this test.
  const t6 = sec('2010-06-21T00:30:00Z'); // 06:00 IST
  let change = 0;
  let fromSign = 0;
  beforeAll(() => {
    const k = (t: number): number => signIndex(ascLon(t, DELHI.lat, DELHI.lon));
    change = findChange(k, t6, t6 + 4 * 3600) ?? 0;
    fromSign = k(change - 1);
  });

  it('reports the lagna-sign BoundaryEvent with exact UTC and local time', () => {
    // stated time: 7 minutes after the change, +-15 min, so the change is inside the window
    const local = new Date((change + 7 * 60 + 19800) * 1000).toISOString().slice(11, 16);
    const f = facts(birth('2010-06-21', local, DELHI, { plusMinusMin: 15 }));
    const e = f.changes.filter((x) => x.kind === 'lagna-sign');
    expect(e.length).toBe(1);
    expect(Math.abs(sec(e[0]?.atUtc ?? '') - change)).toBeLessThan(1);
    expect(e[0]?.from).toBe(SIGNS[fromSign]);
    expect(e[0]?.to).toBe(SIGNS[(fromSign + 1) % 12]);
    // atLocal is IST
    expect(Math.abs(sec(`${e[0]?.atLocal ?? ''}Z`) - 19800 - change)).toBeLessThan(1);
    const signs = [...new Set((f.lagnaFrame ?? []).map((s) => s.value.lagna.sign))];
    expect(signs).toEqual([fromSign, (fromSign + 1) % 12]);
    // houses follow the lagna: house 1 sign = lagna sign in every segment
    for (const s of f.lagnaFrame ?? []) expect(s.value.houses[0].sign).toBe(s.value.lagna.sign);
    // the stated instant (7 min from the change) still has margins; D9/D10 lagna changes too
    expect(f.margins?.Lagna?.sign.minutes).toBeGreaterThan(5);
    expect(f.changes.some((x) => x.kind === 'navamsa-sign' && x.graha === 'Lagna')).toBe(true);
    expect(f.changes.some((x) => x.kind === 'saptamsa-sign' && x.graha === 'Lagna')).toBe(true);
  });

  it('exact time 2 min after the change: one segment each, flagged time-sensitive', () => {
    const local = new Date((change + 120 + 19800) * 1000).toISOString().slice(11, 19);
    const r = computeFacts(birth('2010-06-21', local, DELHI), deps('Asia/Kolkata'));
    const f = unwrap(r);
    checkStructure(f);
    for (const fam of families(f)) {
      expect(fam.seg.length).toBe(1);
      expect(fam.seg[0].fromUtc).toBe(fam.seg[0].toUtc);
    }
    expect(f.changes).toEqual([]);
    const lag = f.uncertainty.timeSensitive.filter(
      (x) => x.point === 'Lagna' && x.margin.boundary === 'sign',
    );
    expect(lag.length).toBe(1);
    expect(lag[0]?.margin.minutes).toBeGreaterThan(1.5);
    expect(lag[0]?.margin.minutes).toBeLessThan(2.5);
    expect(
      r.ok &&
        r.diagnostics.some(
          (d) => d.code === 'BOUNDARY_NEAR' && d.path === '/lagnaFrame/lagna/margin',
        ),
    ).toBe(true);
    // A lagna sign boundary is also a D7, D9 and D10 boundary; same paths as the BOUNDARY_NEAR
    // diagnostics.
    const paths = f.uncertainty.timeSensitive.map((x) => x.path);
    for (const p of [
      '/vargas/D7/margins/Lagna',
      '/vargas/D9/margins/Lagna',
      '/vargas/D10/margins/Lagna',
    ]) {
      expect(paths).toContain(p);
      expect(r.ok && r.diagnostics.some((d) => d.code === 'BOUNDARY_NEAR' && d.path === p)).toBe(
        true,
      );
    }
    expect(f.uncertainty.dashaBalance.yearsMin).toBe(f.uncertainty.dashaBalance.yearsMax);
  });
});

describe('[fixture] dasha balance range inside one nakshatra', () => {
  it('is non-degenerate and equals years(lord) x Moon arc / 13deg20min (independent)', () => {
    // 2000-01-14 12:00 IST +-60 min: the Moon stays in one nakshatra (checked below).
    const f = facts(birth('2000-01-14', '12:00', DELHI, { plusMinusMin: 60 }));
    const [w0, w1] = f.resolved.window.map(sec) as [number, number];
    expect(nakshatra(moonLon(w0)).index).toBe(nakshatra(moonLon(w1)).index);
    expect(f.dasha.balance.length).toBe(1);
    const b = f.dasha.balance[0].value;
    const lordYears =
      vimshottariBalance(moonLon(w0)).years / (1 - vimshottariBalance(moonLon(w0)).elapsedFraction);
    const expected = (lordYears * (moonLon(w1) - moonLon(w0))) / NAK_SPAN;
    expect(b.yearsMax - b.yearsMin).toBeGreaterThan(0.1);
    expect(b.yearsMax - b.yearsMin).toBeCloseTo(expected, 9);
    expect(f.uncertainty.dashaBalance).toEqual({
      yearsMin: b.yearsMin,
      yearsMax: b.yearsMax,
      lords: [b.lord],
    });
    // Period bounds widen accordingly: the first MD's start moves by the same span
    const md = f.dasha.periods[0].value[0];
    const spread = (sec(md?.start.latest ?? '') - sec(md?.start.earliest ?? '')) / 86400 / 365.25;
    expect(Math.abs(spread - (b.yearsMax - b.yearsMin))).toBeLessThan(
      (2 * 3600) / 86400 / 365.25 + 1e-6,
    );
  });
});

describe('[fixture] DST days and ambiguous local times (America/New_York)', () => {
  const NY = { lat: 40.7128, lon: -74.006, tz: 'America/New_York' };

  it('unknown time on a 23 h day (2021-03-14) covers 05:00Z..04:00Z', () => {
    const f = facts(birth('2021-03-14', undefined, NY));
    expect(f.resolved.window).toEqual(['2021-03-14T05:00:00Z', '2021-03-15T04:00:00Z']);
    expect(f.uncertainty.durationSec).toBe(23 * 3600);
    expect(f.uncertainty.windowLocal).toEqual(['2021-03-14T00:00:00', '2021-03-15T00:00:00']);
    checkStructure(f);
    // local renderings switch from EST to EDT at 07:00Z
    for (const e of f.changes) {
      const off = sec(`${e.atLocal}Z`) - sec(e.atUtc);
      expect(Math.round(off)).toBe(
        sec(e.atUtc) < sec('2021-03-14T07:00:00Z') ? -5 * 3600 : -4 * 3600,
      );
    }
  });

  it('unknown time on a 25 h day (2021-11-07) covers 04:00Z..05:00Z', () => {
    const f = facts(birth('2021-11-07', undefined, NY));
    expect(f.uncertainty.durationSec).toBe(25 * 3600);
    checkStructure(f);
  });

  it('a fold or gap without a choice returns TZ_AMBIGUOUS / TZ_GAP; with a choice it resolves', () => {
    const z = deps('America/New_York');
    const fold = computeFacts(birth('2021-11-07', '01:30', NY), z);
    expect(fold.ok).toBe(false);
    expect(fold.diagnostics[0].code).toBe('TZ_AMBIGUOUS');
    const gap = computeFacts(birth('2021-03-14', '02:30', NY, { plusMinusMin: 10 }), z);
    expect(gap.ok).toBe(false);
    expect(gap.diagnostics[0].code).toBe('TZ_GAP');
    const chosen = computeFacts(birth('2021-11-07', '01:30', NY, { ambiguityChoice: 'later' }), z);
    expect(unwrap(chosen).resolved.utc).toBe('2021-11-07T06:30:00Z');
  });
});

describe('[fixture] input checks', () => {
  it('asOf before the end of the window is ASOF_BEFORE_BIRTH', () => {
    const r = computeFacts(
      birth('2000-01-14', undefined, DELHI, { asOf: '2000-01-14' }),
      deps('Asia/Kolkata'),
    );
    expect(r.ok).toBe(false);
    expect(r.diagnostics[0].code).toBe('ASOF_BEFORE_BIRTH');
  });
});

describe('[fixture] extension point (shape the panchang module will use)', () => {
  it('scans an extension field and segments its value', () => {
    // a tithi-like field: (Moon - Sun) / 12 deg, with the same exclusion test as core fields
    const tithi: FactsExtension<{ index: number }> = {
      id: 'demo',
      fields: (ctx) => {
        const elong = (t: number): number =>
          norm(ctx.sampler.at('Moon', t).lon - ctx.sampler.at('Sun', t).lon);
        const field: FactField = {
          id: 'demo.tithi',
          kind: 'tithi',
          stepSec: 3600,
          sample: (t) => t,
          key: (t) => Math.floor(elong(t) / 12),
          excludes: (a, b, dt) => {
            const d = (t: number): number => Math.min(elong(t) % 12, 12 - (elong(t) % 12));
            const m = (p: 'Moon' | 'Sun'): number =>
              maxTravel(p, ctx, ctx.sampler.at(p, a), ctx.sampler.at(p, b), dt);
            return d(a) + d(b) > m('Moon') + m('Sun');
          },
          label: (k) => `tithi ${String(Number(k) + 1)}`,
        };
        return [field];
      },
      dependsOn: (id) => id === 'demo.tithi',
      evaluate: (at) => ({
        ok: true,
        value: {
          index: Math.floor(
            norm(only(at.chart.planets.Moon).lon - only(at.chart.planets.Sun).lon) / 12,
          ),
        },
        diagnostics: [],
      }),
      discrete: (v) => String(v.index),
    };
    const r = computeFacts(birth('2000-01-14', undefined, DELHI), {
      ...deps('Asia/Kolkata'),
      extensions: [tithi],
    });
    const f = unwrap(r);
    checkStructure(f);
    const segs = f.extensions.demo ?? [];
    // the built-in panchang also emits 'tithi' events (labelled by name): keep the demo's own
    const events = f.changes.filter((e) => e.kind === 'tithi' && e.from.startsWith('tithi '));
    expect(segs.length).toBe(events.length + 1);
    expect(Object.keys(f.extensions)).toEqual(['demo']);
    for (const e of events) {
      const t = sec(e.atUtc);
      const k = (x: number): number => Math.floor(norm(moonLon(x) - sunLon(x)) / 12);
      expect(`tithi ${String(k(t - 1) + 1)}`).toBe(e.from);
      expect(`tithi ${String(k(t + 1) + 1)}`).toBe(e.to);
    }
  });
});

const sunLon = (t: number): number => {
  const r = swe.calcUt(julianDayUt(t), Body.SUN, { sidereal: true });
  if (!r.ok) throw new Error('calcUt');
  return norm(r.value.lon);
};

// ---------------------------------------------------------------- [unit]

describe('[unit] scanField finds double crossings inside one scan step', () => {
  // x(t) = 0.5 + 0.6 sin(t / 1000): crosses the integer 1 up and back down within one 4000 s step
  const x = (t: number): number => 0.5 + 0.6 * Math.sin(t / 1000);
  const vmax = 0.6 / 1000; // per second
  const field: ScanField<number> = {
    id: 'synthetic',
    stepSec: 4000,
    sample: (t) => t,
    key: (t) => Math.floor(x(t)),
    excludes: (a, b, dtDays) => {
      const d = (t: number): number =>
        Math.min(x(t) - Math.floor(x(t)), Math.ceil(x(t)) - x(t) || 1);
      return d(a) + d(b) > vmax * dtDays * 86400;
    },
  };

  it('both crossings are found, each to 1 ms', () => {
    const r = scanField(field, 0, 4000);
    expect(r.exhausted).toBe(0);
    expect(r.crossings.map((c) => [c.from, c.to])).toEqual([
      [0, 1],
      [1, 0],
    ]);
    const up = 1000 * Math.asin(0.5 / 0.6);
    const down = 1000 * (Math.PI - Math.asin(0.5 / 0.6));
    expect(Math.abs((r.crossings[0]?.after ?? 0) - up)).toBeLessThan(0.002);
    expect(Math.abs((r.crossings[1]?.after ?? 0) - down)).toBeLessThan(0.002);
  });

  it('a step-only scan (no exclusion test) would have missed them', () => {
    expect(field.key(0)).toBe(field.key(4000));
  });
});

// ---------------------------------------------------------------- [performance]

describe('[performance] unknown-time full day (reported, not gated)', () => {
  it('times computeFacts over 10 days', async () => {
    const z = deps('Asia/Kolkata');
    computeFacts(birth('1990-05-01', undefined, DELHI), z); // warm-up
    const ms: number[] = [];
    let samples = 0;
    for (let d = 1; d <= 10; d++) {
      await yieldToWorker(); // outside the timed span
      const day = `1990-05-${String(d + 1).padStart(2, '0')}`;
      const t = performance.now();
      const f = unwrap(computeFacts(birth(day, undefined, DELHI), z));
      ms.push(performance.now() - t);
      samples += f.uncertainty.stats.ephemerisSamples;
    }
    ms.sort((a, b) => a - b);
    const window = facts(birth('1990-05-02', '06:00', DELHI, { plusMinusMin: 30 }));
    const t = performance.now();
    facts(birth('1990-05-02', '06:00', DELHI, { plusMinusMin: 30 }));
    const winMs = performance.now() - t;
    console.log(
      `[performance] unknown-time day: median ${(ms[4] ?? 0).toFixed(1)} ms, max ${(ms[9] ?? 0).toFixed(1)} ms ` +
        `(target < 200 ms), mean ephemeris samples ${String(samples / 10)}; +-30 min window ${winMs.toFixed(1)} ms ` +
        `(${String(window.uncertainty.stats.ephemerisSamples)} samples)`,
    );
    expect(ms.length).toBe(10);
  }, 60_000); // heavy: past the 5 s default under whole-suite load
});
