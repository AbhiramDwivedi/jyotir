/**
 * computeFacts returns the full Facts of contracts.ts: panchang, avakhada and paksha Segmented
 * over the birth-time window (M2 acceptance end to end), and matchFromFacts builds the koota
 * inputs from those segments.
 * - Fixtures: an unknown-time day splits the vara at sunrise (two vara values, edge = sunrise
 *   from computePanchang +-1 s); a window around a Moon nakshatra change gives two Avakhada
 *   segments; an exact time gives one segment each.
 * - Properties (seeded): structure, values at segment midpoints recomputed with computePanchang
 *   and avakhada(), and dense sampling finds no tithi/karana/yoga/vara/avakhada change the
 *   segments miss.
 * - Fingerprint covers the whole profile.
 */
import { Body, type Swe } from '@jyotir/swe-wasm';
import { createZoneLoader, type ZoneTable } from '@jyotir/tzdata';
import { nodeFsFetcher } from '@jyotir/tzdata/node';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  NORTH_INDIAN_V1 as P,
  ashtakoota,
  avakhada,
  computeFacts,
  computePanchang,
  julianDayUt,
  matchFromFacts,
  nakshatra,
  navamsaSign,
  norm,
  type BirthInput,
  type Degrees,
  type Facts,
  type FullFacts,
  type IsoDate,
  type LocalClock,
  type MatchPartner,
  type Segmented,
} from '../src/index.js';
import { swe as loadShared, unwrap, yieldToWorker } from './helpers.js';

let swe: Swe;
let kolkata: ZoneTable;
beforeAll(async () => {
  swe = await loadShared();
  const z = await createZoneLoader(nodeFsFetcher()).zone('Asia/Kolkata');
  if (!z.ok) throw new Error(z.message);
  kolkata = z.value;
});

const sec = (iso: string): number => Date.parse(iso) / 1000;
const DELHI = { lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' };

function birth(
  localDate: string,
  time?: string,
  plusMinusMin?: number,
  place: { lat: number; lon: number; tz?: string; offsetOverrideSec?: number } = DELHI,
): BirthInput {
  const base = {
    localDate: localDate as IsoDate,
    place: { ...place, lat: place.lat as Degrees, lon: place.lon as Degrees },
    asOf: `${String(Number(localDate.slice(0, 4)) + 30)}-01-01` as IsoDate,
  };
  if (time === undefined) return { ...base, timeAccuracy: 'unknown' };
  if (plusMinusMin !== undefined)
    return { ...base, timeAccuracy: 'window', localTime: time as LocalClock, plusMinusMin };
  return { ...base, timeAccuracy: 'exact', localTime: time as LocalClock };
}

const facts = (input: BirthInput, profile = P): FullFacts =>
  unwrap(
    computeFacts(input, {
      swe,
      ...(input.place.tz === undefined ? {} : { zone: kolkata }),
      profile,
    }),
  );

const moonLon = (t: number): number => {
  const r = swe.calcUt(julianDayUt(t), Body.MOON, { sidereal: true });
  if (!r.ok) throw new Error('calcUt');
  return norm(r.value.lon);
};
const panchangAt = (t: number, place: { lat: number; lon: number }) =>
  unwrap(computePanchang({ jdUt: julianDayUt(t), lat: place.lat, lon: place.lon }, P, swe));

/** Runs of equal projected values, in order. */
const runs = <T>(s: Segmented<T>, f: (v: T) => string): string[] =>
  s.map((x) => f(x.value)).filter((v, i, a) => i === 0 || a[i - 1] !== v);

const segAt = <T>(s: Segmented<T>, t: number): T | undefined =>
  s.find((x, i) => sec(x.fromUtc) <= t && (t < sec(x.toUtc) || i === s.length - 1))?.value;

const panchangKey = (p: FullFacts['panchang'][number]['value']): string =>
  [p.tithi.index, p.karana.halfTithi, p.yoga.index, p.nakshatra.index, p.vara].join('|');
const avakhadaKey = (a: FullFacts['avakhada'][number]['value']): string =>
  JSON.stringify([
    a.rashi,
    a.nakshatra,
    a.pada,
    a.rashiLord,
    a.nakshatraLord,
    a.varna,
    a.vashya,
    a.yoni,
    a.gana,
    a.nadi,
  ]);

describe('[fixture] full Facts: panchang, avakhada and paksha are segmented', () => {
  it('the result is assignable to contracts.ts Facts', () => {
    const f: Facts = facts(birth('2024-03-15', '10:00'));
    expect(f.panchang.length).toBe(1);
  });

  it('unknown time: the vara changes at sunrise inside the day -> two vara values', () => {
    const f = facts(birth('2024-03-15')); // a Friday; IST day 2024-03-14T18:30Z .. 03-15T18:30Z
    expect(runs(f.panchang, (p) => p.vara)).toEqual(['Thursday', 'Friday']);
    const events = f.changes.filter((e) => e.kind === 'vara');
    expect(events).toHaveLength(1);
    const e = events[0];
    expect(e?.from).toBe('Thursday');
    expect(e?.to).toBe('Friday');
    // independent: computePanchang's sunrise for a noon instant that day (Newton-free riseTrans)
    const rise = sec(panchangAt(sec('2024-03-15T06:30:00Z'), DELHI).sunriseUtc);
    expect(Math.abs(sec(e?.atUtc ?? '') - rise)).toBeLessThanOrEqual(1);
    const edge = f.panchang.find((s) => s.value.vara === 'Friday');
    expect(Math.abs(sec(edge?.fromUtc ?? '') - rise)).toBeLessThanOrEqual(1);
    // every panchang segment's vara agrees with computePanchang at its midpoint
    for (const s of f.panchang) {
      const mid = (sec(s.fromUtc) + sec(s.toUtc)) / 2;
      expect(panchangKey(panchangAt(mid, DELHI))).toBe(panchangKey(s.value));
    }
    // paksha is the tithi's
    for (const s of f.paksha) {
      const mid = (sec(s.fromUtc) + sec(s.toUtc)) / 2;
      expect(panchangAt(mid, DELHI).tithi.paksha).toBe(s.value);
    }
    expect(f.uncertainty.stats.incomplete).toBe(0);
  });

  describe('a Moon nakshatra change', () => {
    // First IST day from 2024-01-01 with a nakshatra change, found by direct swe evaluation.
    let day = '';
    let change = 0;
    beforeAll(() => {
      for (let d = sec('2024-01-01T00:00:00Z') / 86400; ; d++) {
        const t0 = d * 86400 - 19800;
        const k = (t: number): number => nakshatra(moonLon(t)).index;
        if (k(t0) === k(t0 + 86400)) continue;
        let lo = t0;
        let hi = t0 + 86400;
        while (hi - lo > 0.001) {
          const m = (lo + hi) / 2;
          if (k(m) === k(lo)) lo = m;
          else hi = m;
        }
        day = new Date(d * 86_400_000).toISOString().slice(0, 10);
        change = hi;
        break;
      }
    });

    it('a +-60 min window around it gives two Avakhada segments, split at the change (+-1 s)', () => {
      const local = new Date((change + 19800) * 1000).toISOString();
      const hhmm = local.slice(11, 16);
      const f = facts(birth(local.slice(0, 10), hhmm, 60));
      expect(f.avakhada).toHaveLength(2);
      const [a, b] = f.avakhada;
      expect(b?.value.nakshatra).toBe((a.value.nakshatra + 1) % 27);
      expect(Math.abs(sec(b?.fromUtc ?? '') - change)).toBeLessThanOrEqual(1);
      // the panchang splits there too (nakshatra is a panchang element)
      expect(f.panchang.some((s) => Math.abs(sec(s.fromUtc) - change) <= 1)).toBe(true);
    });

    it('over the unknown-time day, the Avakhada carries both nakshatras', () => {
      const f = facts(birth(day));
      expect(new Set(f.avakhada.map((s) => s.value.nakshatra)).size).toBe(2);
      for (const s of f.avakhada) {
        const mid = (sec(s.fromUtc) + sec(s.toUtc)) / 2;
        expect(avakhadaKey(avakhada(moonLon(mid)))).toBe(avakhadaKey(s.value));
      }
    });
  });

  it('exact time: one segment each, at the birth instant', () => {
    const f = facts(birth('2024-03-15', '10:00'));
    for (const s of [f.panchang, f.avakhada, f.paksha] as Segmented<unknown>[]) {
      expect(s).toHaveLength(1);
      expect(s[0].fromUtc).toBe(s[0].toUtc);
      expect(s[0].fromUtc).toBe('2024-03-15T04:30:00Z');
    }
    expect(f.panchang[0].value.vara).toBe('Friday');
    expect(f.panchang[0].value.tithiName).toBe('Shashthi'); // drikpanchang, fixtures/v1
    expect(f.changes).toEqual([]);
  });

  it('polar night (no sunrise): HIGH_LATITUDE failure, no guessed vara', () => {
    const r = computeFacts(
      birth('2024-01-01', undefined, undefined, { lat: 78, lon: 15, offsetOverrideSec: 3600 }),
      {
        swe,
      },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.diagnostics[0].code).toBe('HIGH_LATITUDE');
  });
});

describe('fingerprint', () => {
  it('covers the whole profile, not only its id', () => {
    const input = birth('2024-03-15', '10:00');
    const a = facts(input).provenance.fingerprint;
    expect(facts(input).provenance.fingerprint).toBe(a);
    const changed = { ...P, timeSensitiveMinutes: 7 };
    expect(changed.id).toBe(P.id);
    expect(facts(input, changed).provenance.fingerprint).not.toBe(a);
  });
});

describe('matchFromFacts', () => {
  it('matches every pair of Avakhada segments, with the Moon navamsa from each segment', () => {
    // groom: unknown time on a day with a nakshatra change; bride: exact time
    const groom = facts(birth('2024-01-02'));
    const bride = facts(birth('1996-05-20', '08:15'));
    expect(groom.avakhada.length).toBeGreaterThan(1);
    const pairs = matchFromFacts(groom, bride, P);
    expect(pairs).toHaveLength(groom.avakhada.length * bride.avakhada.length);
    for (const [i, pr] of pairs.entries()) {
      const g = groom.avakhada[i];
      if (g === undefined) throw new Error('segment');
      expect(pr.groom.fromUtc).toBe(g.fromUtc);
      const mid = (sec(g.fromUtc) + sec(g.toUtc)) / 2;
      const nav = navamsaSign(moonLon(mid));
      expect((pr.groom.value as MatchPartner).moonNavamsa).toBe(nav);
      const b = bride.avakhada[0].value;
      const brideNav = navamsaSign(moonLon(sec(bride.avakhada[0].fromUtc)));
      expect(pr.result).toEqual(
        ashtakoota({ ...g.value, moonNavamsa: nav }, { ...b, moonNavamsa: brideNav }, P),
      );
    }
  });
});

describe('[property] panchang and avakhada segments over random windows (seeded)', () => {
  const arb = fc
    .record({
      day: fc.integer({ min: -25567, max: 47481 }),
      minute: fc.integer({ min: 0, max: 1439 }),
      lat: fc.double({ min: -60, max: 60, noNaN: true }),
      lon: fc.double({ min: -180, max: 180, noNaN: true }),
      offsetQuarterHours: fc.integer({ min: -48, max: 56 }),
      accuracy: fc.constantFrom('window', 'unknown'),
      plusMinus: fc.integer({ min: 30, max: 240 }),
    })
    .map((r) => {
      const d = new Date(r.day * 86_400_000).toISOString().slice(0, 10);
      const hm = `${String(Math.floor(r.minute / 60)).padStart(2, '0')}:${String(r.minute % 60).padStart(2, '0')}`;
      const place = { lat: r.lat, lon: r.lon, offsetOverrideSec: r.offsetQuarterHours * 900 };
      return r.accuracy === 'unknown'
        ? birth(d, undefined, undefined, place)
        : birth(d, hm, r.plusMinus, place);
    });

  it('cover the window; adjacent differ; midpoints recomputed; dense sampling misses nothing', async () => {
    await fc.assert(
      fc.asyncProperty(arb, async (input) => {
        await yieldToWorker();
        const f = facts(input);
        const [w0, w1] = f.resolved.window.map(sec) as [number, number];
        const fams: [string, Segmented<unknown>, (v: never) => string][] = [
          ['panchang', f.panchang, panchangKey],
          ['avakhada', f.avakhada, avakhadaKey],
          ['paksha', f.paksha, String],
        ];
        for (const [name, s, key] of fams) {
          expect(sec(s[0].fromUtc), name).toBe(w0);
          expect(sec(s[s.length - 1]?.toUtc ?? ''), name).toBe(w1);
          for (let i = 1; i < s.length; i++) {
            expect(s[i]?.fromUtc, name).toBe(s[i - 1]?.toUtc);
            expect(key(s[i]?.value as never), `${name} adjacent differ`).not.toBe(
              key(s[i - 1]?.value as never),
            );
          }
        }
        const near = (s: Segmented<unknown>, t: number): boolean =>
          s.some((x) => Math.abs(sec(x.fromUtc) - t) < 1);
        for (let t = w0; t <= w1; t += 600) {
          if (!near(f.panchang, t)) {
            const p = segAt(f.panchang, t);
            expect(p && panchangKey(p), `panchang at ${String(t)}`).toBe(
              panchangKey(panchangAt(t, input.place)),
            );
          }
          if (!near(f.avakhada, t)) {
            const a = segAt(f.avakhada, t);
            expect(a && avakhadaKey(a)).toBe(avakhadaKey(avakhada(moonLon(t))));
          }
        }
      }),
      { numRuns: 10, seed: 20261020 },
    );
  }, 300_000);
});
