/**
 * Shadbala against a published worked example: B.V. Raman, "Graha and Bhava Balas" (Raman
 * Publications, Bangalore; archive.org scan of the 1996 printing, 129 pages, "Bhava and Graha
 * Balas_B.V.Raman 1996.pdf" in the item 1050-jyotish-books-with-siderial-zodiac).
 *
 * The Standard Horoscope (arts. 2-7): a female born 16 October 1918 at 2h 6m 16s p.m. LMT, at
 * 13 N and 5h 10m 20s (77 deg 35') E. Raman's ayanamsa is 21 deg 16' (example 32). His nirayana
 * longitudes, ascendant 298 deg 27' and MC 216 deg 30' are given in arts. 6-7; sunrise is
 * 5-54 a.m. LMT and the day is 29 ghatis 20 vighatis long (art. 5), so sunset is 5-38 p.m. LMT.
 * The component tables are examples 13 (sthana), 15 (dig), 35 (kala), 51 (chesta), 52
 * (naisargika), 55 (drik) and 56 (the Shadbala pinda).
 *
 * Part A feeds Raman's own positions to `shadbala`, so it tests the formulas apart from the
 * ephemeris and the ayanamsa. Part B computes the chart with the engine (Lahiri, Moshier) and
 * checks only the components that do not depend on the ayanamsa.
 *
 * Differences that are documented variants, not errors (ADR 0013):
 * - Mercury always counts as a benefic here (items 5 and 11). Raman makes him a malefic in this
 *   chart because he is with the Sun, so his paksha bala is 60 - ours, and the drik bala of the
 *   grahas Mercury aspects (Moon, Mars, Jupiter) differs by 2 x Mercury's drishti / 4.
 * - Raman's Shadbala pinda (example 56) leaves out the chesta of the Sun and the Moon. We add it
 *   (item 9). Our Moon's chesta equals his example 61 (43.46). His Sun's chesta in example 60
 *   uses another rule, (sayana longitude + 90) / 3 folded, which gives 22.66; ours is 19.21.
 * - Ayana bala uses Raman's kranti tables. They differ from the exact declination by up to
 *   1.2 virupas here (Jupiter: 59.40 printed, 58.22 exact).
 * - Chesta of Mars to Saturn uses modern mean elements, Raman Surya Siddhanta ones (item 9).
 *   Mercury's seeghrochcha differs most: 2.30 printed, 6.60 ours.
 * Raman's printed values carry his own slips: the Sun's pinda is printed as 424.24 but his
 * components sum to 424.94, and his uchcha for Mars is 37.06 where 111 deg 30' / 3 = 37.17.
 * OCR misreadings of the scan were corrected from the book's own sums (Mars kala 30.06, Venus
 * naisargika 42.85, Saturn naisargika 8.57, Saturn drik +7.21).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Swe } from '@jyotir/swe-wasm';
import {
  SEVEN_GRAHAS,
  computeFacts,
  drishti,
  isoToJd,
  kalaLords,
  shadbala,
  type BirthInput,
  type Degrees,
  type IsoDate,
  type LocalClock,
  type PlanetShadbala,
  type ShadbalaInput,
  type StrengthGraha,
} from '../src/index.js';
import { swe as loadShared, unwrap } from './helpers.js';

const dms = (d: number, m: number, s = 0): number => d + m / 60 + s / 3600;
const GEO_LON = dms(77, 35); // 5h 10m 20s east
const DAY0 = isoToJd('1918-10-16');
const lmt = (h: number, m: number, s = 0): number => DAY0 + (dms(h, m, s) - GEO_LON / 15) / 24;

/** Raman's nirayana longitudes (art. 6). */
const LONS: Record<StrengthGraha, number> = {
  Sun: dms(180, 53, 55),
  Moon: dms(311, 17, 19),
  Mars: dms(229, 30, 34),
  Mercury: dms(181, 31, 34),
  Jupiter: dms(84, 0, 49),
  Venus: dms(171, 9, 56),
  Saturn: dms(124, 22, 41),
};

const RAMAN_INPUT: ShadbalaInput = {
  planets: Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, { lon: LONS[g], speed: 0 }])) as Record<
    StrengthGraha,
    { lon: number; speed: number }
  >,
  ascendant: dms(298, 27),
  mc: dms(216, 30),
  ayanamsa: dms(21, 16),
  jdUt: lmt(14, 6, 16),
  sunrise: lmt(5, 54),
  sunset: lmt(17, 38),
  nextSunrise: lmt(5, 54) + 1,
  geoLon: GEO_LON,
};

interface Printed {
  uchcha: number;
  saptavargaja: number;
  ojayugma: number;
  kendradi: number;
  drekkana: number;
  sthana: number;
  dig: number;
  natonnata: number;
  paksha: number;
  ayana: number;
  kala: number;
  chesta?: number;
  naisargika: number;
  drik: number;
  pinda: number;
}

/** Raman's printed values (virupas), examples 13, 15, 35, 51, 52, 55 and 56. */
const RAMAN: Record<StrengthGraha, Printed> = {
  Sun: {
    uchcha: 3,
    saptavargaja: 90,
    ojayugma: 30,
    kendradi: 60,
    drekkana: 15,
    sthana: 198,
    dig: 48.1,
    natonnata: 48.32,
    paksha: 16.54,
    ayana: 38.12,
    kala: 102.98,
    naisargika: 60,
    drik: 15.86,
    pinda: 424.24,
  },
  Moon: {
    uchcha: 32.75,
    saptavargaja: 48.75,
    ojayugma: 15,
    kendradi: 30,
    drekkana: 0,
    sthana: 126.5,
    dig: 31.56,
    natonnata: 11.68,
    paksha: 86.92,
    ayana: 43.44,
    kala: 202.04,
    naisargika: 51.43,
    drik: -21.73,
    pinda: 389.8,
  },
  Mars: {
    uchcha: 37.06,
    saptavargaja: 90,
    ojayugma: 15,
    kendradi: 30,
    drekkana: 0,
    sthana: 172.06,
    dig: 55.7,
    natonnata: 11.68,
    paksha: 16.54,
    ayana: 1.84,
    kala: 30.06,
    chesta: 22.23,
    naisargika: 17.14,
    drik: 0.95,
    pinda: 298.14,
  },
  Mercury: {
    uchcha: 54.5,
    saptavargaja: 135,
    ojayugma: 30,
    kendradi: 60,
    drekkana: 0,
    sthana: 279.5,
    dig: 21.09,
    natonnata: 60,
    paksha: 16.54,
    ayana: 41.25,
    kala: 192.79,
    chesta: 2.3,
    naisargika: 25.7,
    drik: 15.64,
    pinda: 537.02,
  },
  Jupiter: {
    uchcha: 56.33,
    saptavargaja: 71.25,
    ojayugma: 15,
    kendradi: 15,
    drekkana: 0,
    sthana: 157.58,
    dig: 11.5,
    natonnata: 48.32,
    paksha: 43.46,
    ayana: 59.4,
    kala: 211.18,
    chesta: 35.26,
    naisargika: 34.28,
    drik: -16.03,
    pinda: 433.71,
  },
  Venus: {
    uchcha: 1.95,
    saptavargaja: 116.25,
    ojayugma: 30,
    kendradi: 15,
    drekkana: 15,
    sthana: 178.2,
    dig: 15.15,
    natonnata: 48.32,
    paksha: 43.46,
    ayana: 23.75,
    kala: 115.53,
    chesta: 5.95,
    naisargika: 42.85,
    drik: 18.47,
    pinda: 376.15,
  },
  Saturn: {
    uchcha: 34.8,
    saptavargaja: 97.5,
    ojayugma: 15,
    kendradi: 30,
    drekkana: 0,
    sthana: 177.3,
    dig: 58.02,
    natonnata: 11.68,
    paksha: 16.54,
    ayana: 13.75,
    kala: 116.97,
    chesta: 21.14,
    naisargika: 8.57,
    drik: 7.21,
    pinda: 389.21,
  },
};

/** Raman's kala lords (examples 19-31): tribhaga Saturn, abda Saturn, masa and vara Mercury, hora Moon. */
const RAMAN_LORDS = {
  tribhaga: ['Jupiter', 'Saturn'],
  abda: 'Saturn',
  masa: 'Mercury',
  vara: 'Mercury',
  hora: 'Moon',
} as const;

// Tolerances (virupas). 1 per component is the intended figure (ADR 0013). Ayana and kala take
// 1.5 for Raman's kranti tables, chesta 5 for his Surya Siddhanta mean elements.
const TOL = 1;
const TOL_AYANA = 1.5;
const TOL_CHESTA = 5;

/** Mercury's drishti on g, which Raman counts as malefic and we as benefic. */
const mercuryDrishti = (g: StrengthGraha, lons: Record<StrengthGraha, number>): number =>
  g === 'Mercury' ? 0 : drishti('Mercury', lons[g] - lons.Mercury);

/** Our drik bala restated with Mercury malefic, as Raman has it in this chart. */
const drikMercuryMalefic = (
  g: StrengthGraha,
  p: PlanetShadbala,
  lons: Record<StrengthGraha, number>,
): number => p.drik - (2 * mercuryDrishti(g, lons)) / 4;

/** Our paksha bala restated with Mercury malefic. */
const pakshaRaman = (g: StrengthGraha, p: PlanetShadbala): number =>
  g === 'Mercury' ? 60 - p.kala.paksha : p.kala.paksha;

const near = (ours: number, printed: number, tol: number, what: string): void => {
  expect(
    Math.abs(ours - printed),
    `${what}: ours ${ours.toFixed(2)}, Raman ${printed.toFixed(2)}`,
  ).toBeLessThanOrEqual(tol);
};

describe("Raman's Standard Horoscope, his own positions (formula check)", () => {
  const sb = shadbala(RAMAN_INPUT);

  it('kala lords match examples 19-31', () => {
    const l = kalaLords(RAMAN_INPUT);
    expect([l.abda, l.masa, l.vara, l.hora]).toEqual([
      RAMAN_LORDS.abda,
      RAMAN_LORDS.masa,
      RAMAN_LORDS.vara,
      RAMAN_LORDS.hora,
    ]);
    for (const g of SEVEN_GRAHAS) {
      const k = sb[g].kala;
      expect(k.tribhaga).toBe((RAMAN_LORDS.tribhaga as readonly string[]).includes(g) ? 60 : 0);
      expect(k.abda).toBe(g === 'Saturn' ? 15 : 0);
      expect(k.masa).toBe(g === 'Mercury' ? 30 : 0);
      expect(k.vara).toBe(g === 'Mercury' ? 45 : 0);
      expect(k.hora).toBe(g === 'Moon' ? 60 : 0);
      expect(k.yuddha).toBe(0); // example 34: no war
    }
  });

  for (const g of SEVEN_GRAHAS) {
    it(`${g}: every component agrees within its tolerance`, () => {
      const p = sb[g];
      const r = RAMAN[g];
      near(p.sthana.uchcha, r.uchcha, TOL, 'uchcha');
      expect(p.sthana.saptavargaja).toBeCloseTo(r.saptavargaja, 9);
      expect(p.sthana.ojayugma).toBe(r.ojayugma);
      expect(p.sthana.kendradi).toBe(r.kendradi);
      expect(p.sthana.drekkana).toBe(r.drekkana);
      near(p.sthana.total, r.sthana, TOL, 'sthana');
      near(p.dig, r.dig, TOL, 'dig');
      near(p.kala.natonnata, r.natonnata, TOL, 'natonnata');
      near(pakshaRaman(g, p), r.paksha, 0.05, 'paksha');
      near(p.kala.ayana, r.ayana, TOL_AYANA, 'ayana');
      const kala = p.kala.total - p.kala.paksha + pakshaRaman(g, p);
      near(kala, r.kala, TOL_AYANA, 'kala');
      if (r.chesta !== undefined) near(p.chesta, r.chesta, TOL_CHESTA, 'chesta');
      near(p.naisargika, r.naisargika, 0.02, 'naisargika');
      near(drikMercuryMalefic(g, p, LONS), r.drik, 0.1, 'drik');
      // Raman's pinda without the luminaries' chesta and with Mercury malefic.
      const pinda =
        p.virupas -
        (g === 'Sun' || g === 'Moon' ? p.chesta : 0) -
        p.kala.paksha +
        pakshaRaman(g, p) -
        p.drik +
        drikMercuryMalefic(g, p, LONS);
      near(pinda, r.pinda, TOL_CHESTA, 'pinda');
    });
  }

  it("the Moon's chesta equals Raman's example 61 (folded elongation / 3)", () => {
    near(sb.Moon.chesta, 43.46, 0.01, 'Moon chesta');
  });
});

describe("Raman's Standard Horoscope computed by the engine (Lahiri, Moshier)", () => {
  // Lahiri is about 1 deg 27' larger than Raman's 21 deg 16' here, which moves the Sun from
  // Libra 0 deg 54' into Virgo 29 deg 27' and shifts several navamsas, so sthana bala is not
  // compared (Sun 147.9 ours vs 198.0, Moon 103.5 vs 126.5, Mercury 295.0 vs 279.5, Jupiter
  // 172.1 vs 157.6, Venus 133.7 vs 178.2, Saturn 161.8 vs 177.3; Mars 171.7 vs 172.1). Dig,
  // kala, chesta and drik use differences of longitudes or tropical positions, so the ayanamsa
  // cancels and they are checked as in part A.
  let swe: Swe;
  beforeAll(async () => {
    swe = await loadShared();
  });

  it('dig, kala, chesta and drik agree within the tolerances', () => {
    const input: BirthInput = {
      localDate: '1918-10-16' as IsoDate,
      localTime: '14:06:16' as LocalClock,
      place: { lat: 13 as Degrees, lon: GEO_LON as Degrees, lmt: true },
      asOf: '2026-01-01' as IsoDate,
      timeAccuracy: 'exact',
    };
    const f = unwrap(computeFacts(input, { swe }));
    const s = f.strength?.shadbala;
    if (s === undefined) throw new Error('strength missing');
    expect(s).toHaveLength(1);
    const sb = s[0].value;
    // The Mercury drishti correction depends only on the Mercury-to-graha arc, so Raman's
    // longitudes serve; the ephemeris difference in that arc is covered by the 0.5 tolerance.
    for (const g of SEVEN_GRAHAS) {
      const p = sb[g];
      const r = RAMAN[g];
      near(p.dig, r.dig, TOL, `${g} dig`);
      near(p.kala.natonnata, r.natonnata, TOL, `${g} natonnata`);
      near(p.kala.ayana, r.ayana, TOL_AYANA, `${g} ayana`);
      near(p.kala.total - p.kala.paksha + pakshaRaman(g, p), r.kala, TOL_AYANA, `${g} kala`);
      if (r.chesta !== undefined) near(p.chesta, r.chesta, TOL_CHESTA, `${g} chesta`);
      near(drikMercuryMalefic(g, p, LONS), r.drik, 0.5, `${g} drik`);
    }
  });
});
