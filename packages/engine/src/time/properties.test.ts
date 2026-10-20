/** Property tests (fast-check) over every bundled zone. */
import type { ZoneTable } from '@jyotir/tzdata';
import fc from 'fast-check';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { daysFromCivil, formatIsoLocal } from './civil.js';
import { resolveBirthTime } from './resolve.js';
import { birth, loader, ok } from './test-helpers.js';
import { resolveLocal, typeAtUtc } from './zone.js';

const tables = new Map<string, ZoneTable>();
const UTC_1800 = daysFromCivil(1800, 1, 1) * 86400;
const UTC_1900 = daysFromCivil(1900, 1, 1) * 86400;
const UTC_2101 = daysFromCivil(2101, 1, 1) * 86400;

beforeAll(async () => {
  const idx = await loader.index();
  if (!idx.ok) throw new Error(idx.message);
  for (const name of idx.value.zones) {
    const z = await loader.zone(name);
    if (!z.ok) throw new Error(z.message);
    tables.set(name, z.value);
  }
});

const anyZone = () => fc.constantFrom(...tables.keys());
const instant = (lo: number) => fc.integer({ min: lo, max: UTC_2101 - 1 });
/** Half the samples land within 3 h of a real transition, where folds and gaps live. */
const zoneAndInstant = (lo: number) =>
  fc
    .tuple(anyZone(), instant(lo), fc.boolean(), fc.nat(), fc.integer({ min: -10800, max: 10800 }))
    .map(([name, utc, near, k, delta]): [string, number] => {
      const tr = tables.get(name)?.transitions ?? [];
      if (!near || tr.length === 0) return [name, utc];
      const x = (tr[k % tr.length] ?? utc) + delta;
      return [name, Math.min(Math.max(x, lo), UTC_2101 - 1)];
    });

describe('properties: local rendering round-trips', () => {
  let folds = 0;
  let gaps = 0;
  afterAll(() => {
    // the transition-biased samples must actually exercise folds and gaps
    expect(folds).toBeGreaterThan(10);
    expect(gaps).toBeGreaterThan(10);
  });
  it("resolving a UTC instant's own local rendering returns that instant", () => {
    fc.assert(
      fc.property(zoneAndInstant(UTC_1800 + 86400), ([name, utc]) => {
        const t = tables.get(name);
        if (!t) throw new Error(name);
        const local = utc + typeAtUtc(t, utc).offsetSec;
        const iso = formatIsoLocal(local);
        const [d, tm] = iso.split('T') as [string, string];
        if (d < '1800-01-01' || d > '2100-12-31') return; // outside the supported local-date range
        const first = resolveBirthTime(birth(d, tm, { tz: name }), t);
        let r = first;
        if (!first.ok) {
          folds++;
          // a fold: the instant must be one of the two candidates
          const diag = first.diagnostics[0];
          expect(diag.code).toBe('TZ_AMBIGUOUS');
          const choice = diag.data?.earlierUtc === `${formatIsoLocal(utc)}Z` ? 'earlier' : 'later';
          r = resolveBirthTime(birth(d, tm, { tz: name }, { ambiguityChoice: choice }), t);
        }
        expect(ok(r).utc).toBe(`${formatIsoLocal(utc)}Z`);
      }),
      { numRuns: 3000, seed: 20261019 },
    );
  });

  it('a gap is never resolved to an instant that shows the requested wall time', () => {
    fc.assert(
      fc.property(zoneAndInstant(UTC_1800 + 86400), ([name, utc]) => {
        const t = tables.get(name);
        if (!t) throw new Error(name);
        // wall time read with the offset of a day earlier: lands in gaps near transitions
        const x = utc + typeAtUtc(t, utc - 86400).offsetSec;
        const r = resolveLocal(t, x);
        if (r.kind !== 'gap') return;
        gaps++;
        for (const c of [r.earlier, r.later]) {
          expect(c.utcSec + typeAtUtc(t, c.utcSec).offsetSec).not.toBe(x);
        }
      }),
      { numRuns: 3000, seed: 20261019 },
    );
  });
});

describe('properties: offset bounds', () => {
  // The brief asked for [-15h, +15h]. tzdata 2026e has LMT beyond that before
  // 1845/1867 (Asia/Manila -15:56:08, America/Metlakatla +15:13:42, from the
  // pre-date-line-change Spanish/Russian eras), so the bound is +-16 h overall
  // and [-12h, +14h] from 1900 on.
  it('every offset is within +-16 h; from 1900 within [-12 h, +14 h]', () => {
    fc.assert(
      fc.property(zoneAndInstant(UTC_1800), ([name, utc]) => {
        const t = tables.get(name);
        if (!t) throw new Error(name);
        const o = typeAtUtc(t, utc).offsetSec;
        expect(Math.abs(o)).toBeLessThan(16 * 3600);
        if (utc >= UTC_1900) {
          expect(o).toBeGreaterThanOrEqual(-12 * 3600);
          expect(o).toBeLessThanOrEqual(14 * 3600);
        }
      }),
      { numRuns: 5000, seed: 20261019 },
    );
  });

  it('exhaustively: every type of every zone is within +-16 h', () => {
    for (const t of tables.values()) {
      for (const ty of t.types) expect(Math.abs(ty.offsetSec)).toBeLessThan(16 * 3600);
    }
    expect(tables.size).toBeGreaterThan(300);
  });
});
