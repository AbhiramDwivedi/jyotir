/**
 * V2 IMPLEMENTATION FIDELITY (not correctness): the TS Avakhada attributes, Ashtakoota scores and
 * mangal-dosha houses reproduce the frozen Python engine (reference/python/horoscope/match.py and
 * chart.py). Fixtures: fixtures/v2/match.json from tools/fixtures/gen_match_fixtures.py,
 * exhaustive over every ordered pair of 116 Moon points (the 108 pada midpoints, so all 27 x 27
 * nakshatra pairs, plus Vashya half-sign cases in Sagittarius and Capricorn).
 */
import type { Swe } from '@jyotir/swe-wasm';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  GANA_NAMES,
  NADI_NAMES,
  NORTH_INDIAN_V1,
  VARNA_NAMES,
  VASHYA_GROUPS,
  YONI_ANIMALS,
  ashtakoota,
  avakhada,
  computeChartFacts,
  jdToIsoUtc,
  mangalFromChart,
} from '../src/index.js';
import { readFixture, swe as loadShared, unwrap } from './helpers.js';

interface FxPoint {
  lon: number;
  sign: number;
  deg: number;
  nak: number;
  pada: number;
  varna: number;
  vashya: number;
  yoni: number;
  gana: number;
  nadi: number;
}
interface FxMangal {
  jdUt: number;
  lat: number;
  lon: number;
  mangal: Record<'lagna' | 'Moon' | 'Venus', { house: number; dosha: boolean }>;
}
interface Fixture {
  seVersion: string;
  kootas: string[];
  points: FxPoint[];
  scores: [...number[], boolean, boolean][];
  mangal: FxMangal[];
}

const fx = readFixture('v2/match.json') as Fixture;
let swe: Swe;
beforeAll(async () => {
  swe = await loadShared();
});

describe('V2 fidelity (not correctness): matching vs reference/python', () => {
  it('fixture SE version matches the WASM build', () => {
    expect(fx.seVersion).toBe(swe.version());
  });

  it('Avakhada attributes of every point equal match.py', () => {
    for (const p of fx.points) {
      const a = avakhada(p.lon);
      expect([a.rashi, a.nakshatra, a.pada], String(p.lon)).toEqual([p.sign, p.nak, p.pada]);
      expect(a.moonDegInSign).toBe(p.deg);
      expect(a.varna).toBe(VARNA_NAMES[p.varna]);
      expect(a.vashya).toBe(VASHYA_GROUPS[p.vashya]);
      expect(a.yoni).toBe(YONI_ANIMALS[p.yoni]);
      expect(a.gana).toBe(GANA_NAMES[p.gana]);
      expect(a.nadi).toBe(NADI_NAMES[p.nadi]);
    }
  });

  it('every koota score, total and dosha flag equals guna_milan for all ordered pairs', () => {
    const n = fx.points.length;
    expect(fx.scores).toHaveLength(n * n);
    const partners = fx.points.map((p) => avakhada(p.lon));
    let compared = 0;
    const diffs: string[] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const want = fx.scores[i * n + j];
        const g = partners[i];
        const b = partners[j];
        if (want === undefined || g === undefined || b === undefined) throw new Error('fixture');
        const r = ashtakoota(g, b, NORTH_INDIAN_V1);
        const got = [...r.kootas.map((k) => k.score), r.total, r.nadiDosha, r.bhakootDosha];
        compared += got.length;
        if (JSON.stringify(got) !== JSON.stringify(want))
          diffs.push(
            `${String(i)}x${String(j)}: ${JSON.stringify(got)} vs ${JSON.stringify(want)}`,
          );
      }
    console.info(
      `match V2: ${String(n * n)} pairs, ${String(compared)} values, ${String(diffs.length)} differ`,
    );
    expect(diffs.slice(0, 5)).toEqual([]);
  });

  it('mangal dosha houses and flags (lagna, Moon, Venus) equal chart.py', () => {
    for (const c of fx.mangal) {
      const facts = unwrap(
        computeChartFacts(
          { jdUt: c.jdUt, lat: c.lat, lon: c.lon, asOf: jdToIsoUtc(c.jdUt) },
          NORTH_INDIAN_V1,
          swe,
        ),
      );
      const m = mangalFromChart(facts, NORTH_INDIAN_V1);
      const got = Object.fromEntries(
        m.raw.map((r) => [r.frame, { house: r.house, dosha: r.dosha }]),
      );
      expect(got, `jd ${String(c.jdUt)}`).toEqual(c.mangal);
    }
  });
});
