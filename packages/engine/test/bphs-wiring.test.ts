/**
 * Wiring only: computeFacts fills FullFacts.bphs (docs/handoff/bphs-a.md). The modules
 * themselves are tested against their sources in their own files; this checks that the
 * integrator passes them the chart's inputs.
 * - An exact time gives one segment of each family, with the twelve extra vargas, the
 *   atmakaraka as the graha furthest into its sign (BPHS 32.3-4) and Dhuma = Sun + 133 deg 20 min
 *   (BPHS 3.61).
 * - An unknown time gives no bphs.birth and no lagna in the extra vargas.
 */
import { createZoneLoader, type ZoneTable } from '@jyotir/tzdata';
import { nodeFsFetcher } from '@jyotir/tzdata/node';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Swe } from '@jyotir/swe-wasm';
import {
  EXTRA_VARGAS,
  NORTH_INDIAN_V1 as P,
  computeFacts,
  norm,
  type BirthInput,
  type Degrees,
  type FullFacts,
  type IsoDate,
  type LocalClock,
} from '../src/index.js';
import { swe as loadShared, unwrap } from './helpers.js';

let swe: Swe;
let kolkata: ZoneTable;
beforeAll(async () => {
  swe = await loadShared();
  const z = await createZoneLoader(nodeFsFetcher()).zone('Asia/Kolkata');
  if (!z.ok) throw new Error(z.message);
  kolkata = z.value;
});

const base = {
  localDate: '1990-06-15' as IsoDate,
  place: { lat: 28.6139 as Degrees, lon: 77.209 as Degrees, tz: 'Asia/Kolkata' },
  asOf: '2020-01-01' as IsoDate,
};
const facts = (input: BirthInput): FullFacts =>
  unwrap(computeFacts(input, { swe, zone: kolkata, profile: P }));

describe('[fixture] computeFacts populates FullFacts.bphs', () => {
  it('exact time: every family, one segment each', () => {
    const f = facts({ ...base, timeAccuracy: 'exact', localTime: '10:30' as LocalClock });
    const { shodashavarga, jaimini, aprakasha, birth } = f.bphs;
    expect(shodashavarga).toHaveLength(1);
    expect(jaimini).toHaveLength(1);
    expect(aprakasha).toHaveLength(1);
    expect(birth).toHaveLength(1);

    const sv = shodashavarga[0].value;
    expect(Object.keys(sv.charts).sort()).toEqual([...EXTRA_VARGAS].sort());
    for (const v of EXTRA_VARGAS) expect(sv.charts[v].lagnaSign).toBeDefined();
    expect(sv.vimshopaka.shodashavarga.Sun.total).toBeGreaterThanOrEqual(0);
    expect(sv.vimshopaka.shodashavarga.Sun.total).toBeLessThanOrEqual(20);

    const lon = (g: 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn') =>
      f.planets[g][0].value.lon;
    const seven = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;
    const furthest = [...seven].sort((a, b) => (lon(b) % 30) - (lon(a) % 30))[0];
    expect(jaimini[0].value.charaKarakas.atmakaraka).toBe(furthest);
    expect(jaimini[0].value.arudha).toBeDefined();

    expect(aprakasha[0].value.dhuma).toBeCloseTo(norm(lon('Sun') + 133 + 1 / 3), 6);

    const b = birth?.[0].value;
    expect(b?.bhavaBala.bhavas).toHaveLength(12);
    expect(b?.specialLagnas.ishtaGhatis).toBeGreaterThan(0);
    expect(b?.specialLagnas.ishtaGhatis).toBeLessThan(60);
  });

  it('unknown time: no birth-time facts and no lagna in the extra vargas', () => {
    const f = facts({ ...base, timeAccuracy: 'unknown' });
    expect(f.bphs.birth).toBeUndefined();
    for (const s of f.bphs.shodashavarga)
      for (const v of EXTRA_VARGAS) expect(s.value.charts[v].lagnaSign).toBeUndefined();
    for (const s of f.bphs.jaimini) expect(s.value.arudha).toBeUndefined();
  });
});
