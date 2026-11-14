/**
 * Shadbala (BPHS 27, Raman's variant, docs/adr/0013-shadbala-variant.md) and the new vargas.
 *
 * B.V. Raman's worked example in "Graha and Bhava Balas" is NOT reproduced: its inputs and
 * printed outputs were not available to check against. Instead each component is tested on
 * constructed positions against values derived by hand from the rule (exact, to 1e-9), and
 * chesta bala against astronomical facts (Mars at opposition 2020-10-13 and conjunction
 * 2021-10-08; Venus at inferior conjunction 2020-06-03 and superior conjunction 2021-03-26).
 * Per-component tolerance against a published table, when one is added: 1 virupa for each
 * component except chesta (5 virupas: our mean elements are modern, Raman's Surya Siddhanta)
 * and natonnata (2 virupas: midday from sunrise/sunset here, local mean noon in Raman).
 */
import { createZoneLoader, type ZoneTable } from '@jyotir/tzdata';
import { nodeFsFetcher } from '@jyotir/tzdata/node';
import { Body, type Swe } from '@jyotir/swe-wasm';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  CREATION_TO_KALI_DAYS,
  KALI_EPOCH_DAY,
  REQUIRED_RUPAS,
  SEVEN_GRAHAS,
  ayanaBala,
  chestaKendra,
  compoundRelation,
  NORTH_INDIAN_V1,
  computeChartFacts,
  computeFacts,
  isoToJd,
  digBala,
  drekkanaBala,
  drekkanaSign,
  drishti,
  dvadasamsaSign,
  horaSign,
  kalaLords,
  kendradiBala,
  minimumCheck,
  kranti,
  natonnataBala,
  ojayugmaBala,
  pakshaBala,
  trimsamsaSign,
  tribhagaLord,
  uchchaBala,
  vargaVirupas,
  yuddhaBala,
  type BirthInput,
  type Degrees,
  type IsoDate,
  type LocalClock,
  type ShadbalaInput,
  type StrengthGraha,
} from '../src/index.js';
import { strengthExtension } from '../src/facts-extensions.js';
import { swe as loadShared, unwrap } from './helpers.js';

const zero = Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, 0])) as Record<StrengthGraha, number>;

describe('new vargas (BPHS 6)', () => {
  it('D2 hora: odd sign Sun then Moon, even sign Moon then Sun', () => {
    expect(horaSign(10)).toBe(4); // Aries 10: Leo
    expect(horaSign(20)).toBe(3); // Aries 20: Cancer
    expect(horaSign(40)).toBe(3); // Taurus 10: Cancer
    expect(horaSign(50)).toBe(4); // Taurus 20: Leo
    expect(horaSign(15)).toBe(3); // the boundary belongs to the later half
  });
  it('D3 drekkana: the sign, its 5th, its 9th', () => {
    expect([5, 15, 25].map(drekkanaSign)).toEqual([0, 4, 8]);
    expect([95, 105, 115].map(drekkanaSign)).toEqual([3, 7, 11]); // Cancer: Cn, Sc, Pi
  });
  it('D12 counts from the sign itself', () => {
    expect(dvadasamsaSign(1)).toBe(0);
    expect(dvadasamsaSign(29)).toBe(11);
    expect(dvadasamsaSign(30 + 2.5)).toBe(2); // Taurus, 2nd part: Gemini
  });
  it('D30 trimshamsha', () => {
    expect([2, 7, 12, 20, 27].map(trimsamsaSign)).toEqual([0, 10, 8, 2, 6]);
    expect([32, 38, 45, 52, 57].map(trimsamsaSign)).toEqual([1, 5, 11, 9, 7]);
  });
});

describe('Sthana bala components', () => {
  it('uchcha: 60 at deep exaltation, 0 at deep debilitation, 30 midway', () => {
    expect(uchchaBala('Sun', 10)).toBeCloseTo(60, 9);
    expect(uchchaBala('Sun', 190)).toBeCloseTo(0, 9);
    expect(uchchaBala('Sun', 100)).toBeCloseTo(30, 9);
    expect(uchchaBala('Saturn', 200)).toBeCloseTo(60, 9);
    expect(uchchaBala('Venus', 357 - 90)).toBeCloseTo(30, 9);
  });

  it('compound relation: natural + temporal (BPHS 3.55-57)', () => {
    // Sun-Moon natural friends; Moon in the 2nd: temporal friend -> adhimitra.
    expect(compoundRelation('Sun', 'Moon', 0, 1)).toBe('adhimitra');
    // Same sign: temporal enemy -> friend + enemy = sama.
    expect(compoundRelation('Sun', 'Moon', 0, 0)).toBe('sama');
    // Sun-Mercury neutral; Mercury in the 7th: temporal enemy -> shatru.
    expect(compoundRelation('Sun', 'Mercury', 0, 6)).toBe('shatru');
    // Sun-Saturn enemies; Saturn in the 7th -> adhishatru; in the 12th -> sama.
    expect(compoundRelation('Sun', 'Saturn', 0, 6)).toBe('adhishatru');
    expect(compoundRelation('Sun', 'Saturn', 0, 11)).toBe('sama');
  });

  it('saptavargaja: Sun at Leo 5 deg, Mercury in Leo, Venus in Virgo, Saturn in Aries', () => {
    const d1 = { ...zero, Sun: 4, Mercury: 4, Venus: 5, Saturn: 0 };
    const lon = 125;
    // D1 Leo moolatrikona 45; D2 Leo own 30; D3 Leo own 30; D7 Virgo (Mercury: neutral +
    // temporal enemy) 3.75; D9 Taurus (Venus: enemy + temporal friend) 7.5; D12 Libra (Venus)
    // 7.5; D30 Aquarius (Saturn: enemy + temporal enemy) 1.875.
    const parts = (['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'] as const).map((v) =>
      vargaVirupas('Sun', v, lon, d1),
    );
    expect(parts).toEqual([45, 30, 30, 3.75, 7.5, 7.5, 1.875]);
  });

  it('ojayugma, kendradi, drekkana', () => {
    expect(ojayugmaBala('Sun', 125)).toBe(15); // Leo odd, D9 Taurus even
    expect(ojayugmaBala('Moon', 31)).toBe(30); // Taurus, D9 Capricorn: both even
    expect(ojayugmaBala('Moon', 35)).toBe(15); // Taurus, D9 Aquarius
    expect(ojayugmaBala('Moon', 2)).toBe(0); // Aries, D9 Aries
    expect(kendradiBala(100, 5)).toBe(60);
    expect(kendradiBala(40, 5)).toBe(30);
    expect(kendradiBala(70, 5)).toBe(15);
    expect(kendradiBala(275, 5)).toBe(60); // Capricorn, the 10th
    expect(drekkanaBala('Sun', 5)).toBe(15);
    expect(drekkanaBala('Mercury', 15)).toBe(15);
    expect(drekkanaBala('Venus', 25)).toBe(15);
    expect(drekkanaBala('Venus', 5)).toBe(0);
  });
});

describe('Dig bala', () => {
  const asc = 40;
  const mc = 310;
  it('60 at the point of strength, 30 a quadrant away', () => {
    expect(digBala('Jupiter', asc, asc, mc)).toBeCloseTo(60, 9);
    expect(digBala('Mercury', asc + 90, asc, mc)).toBeCloseTo(30, 9);
    expect(digBala('Sun', mc, asc, mc)).toBeCloseTo(60, 9);
    expect(digBala('Mars', mc + 180, asc, mc)).toBeCloseTo(0, 9);
    expect(digBala('Saturn', asc + 180, asc, mc)).toBeCloseTo(60, 9);
    expect(digBala('Moon', mc + 180, asc, mc)).toBeCloseTo(60, 9);
    expect(digBala('Venus', mc, asc, mc)).toBeCloseTo(0, 9);
  });
});

describe('Kala bala components', () => {
  const base: ShadbalaInput = {
    planets: Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, { lon: 0, speed: 1 }])) as never,
    ascendant: 0,
    mc: 270,
    ayanamsa: 24,
    jdUt: 2460000.5,
    sunrise: 2460000.25,
    sunset: 2460000.75,
    nextSunrise: 2460001.25,
    geoLon: 0,
  };
  it('natonnata: midday, midnight, sunrise', () => {
    expect(natonnataBala('Sun', base)).toBeCloseTo(60, 9);
    expect(natonnataBala('Moon', base)).toBeCloseTo(0, 9);
    expect(natonnataBala('Mercury', base)).toBe(60);
    const night = { ...base, jdUt: 2460001.0 };
    expect(natonnataBala('Saturn', night)).toBeCloseTo(60, 9);
    expect(natonnataBala('Venus', night)).toBeCloseTo(0, 9);
    expect(natonnataBala('Jupiter', { ...base, jdUt: base.sunrise })).toBeCloseTo(30, 9);
  });
  it('paksha: full Moon and new Moon', () => {
    expect(pakshaBala('Jupiter', 180, 0)).toBeCloseTo(60, 9);
    expect(pakshaBala('Sun', 180, 0)).toBeCloseTo(0, 9);
    expect(pakshaBala('Moon', 180, 0)).toBeCloseTo(120, 9);
    expect(pakshaBala('Moon', 10, 10)).toBeCloseTo(0, 9);
    expect(pakshaBala('Saturn', 10, 10)).toBeCloseTo(60, 9);
    expect(pakshaBala('Venus', 90, 0)).toBeCloseTo(30, 9);
  });
  it('tribhaga: thirds of day and night', () => {
    expect(tribhagaLord({ ...base, jdUt: 2460000.3 })).toBe('Mercury');
    expect(tribhagaLord(base)).toBe('Sun');
    expect(tribhagaLord({ ...base, jdUt: 2460000.7 })).toBe('Saturn');
    expect(tribhagaLord({ ...base, jdUt: 2460000.8 })).toBe('Moon');
    expect(tribhagaLord({ ...base, jdUt: 2460001.2 })).toBe('Mars');
  });
  it('vara and hora: 2024-03-15 was a Friday', () => {
    const rise = 2460384.75; // 2024-03-15 06:00 UT at longitude 0
    const t = { ...base, sunrise: rise, sunset: rise + 0.5, nextSunrise: rise + 1, jdUt: rise };
    expect(kalaLords({ ...t, jdUt: rise + 0.5 / 24 }).vara).toBe('Venus');
    expect(kalaLords({ ...t, jdUt: rise + 0.5 / 24 }).hora).toBe('Venus');
    // Hora order Sun, Venus, Mercury, Moon, Saturn, Jupiter, Mars.
    expect(kalaLords({ ...t, jdUt: rise + 1.5 / 24 }).hora).toBe('Mercury');
    expect(kalaLords({ ...t, jdUt: rise + 7.5 / 24 }).hora).toBe('Venus');
  });
  it('abda and masa: creation was a Sunday; 360 days later the weekday is 3 on', () => {
    // day number N: JD N - 0.5 is its midnight at longitude 0.
    const at = (day: number): ShadbalaInput => ({
      ...base,
      sunrise: day - 0.25,
      sunset: day + 0.25,
      nextSunrise: day + 0.75,
      jdUt: day,
    });
    const creation = KALI_EPOCH_DAY - CREATION_TO_KALI_DAYS;
    const c = kalaLords(at(creation));
    expect([c.abda, c.masa, c.vara]).toEqual(['Sun', 'Sun', 'Sun']);
    const y = kalaLords(at(creation + 360 + 10));
    expect(y.abda).toBe('Mercury'); // Sunday + 3 = Wednesday
    expect(y.masa).toBe('Mercury'); // day 360 starts a month too
    expect(kalaLords(at(creation + 30)).masa).toBe('Mars'); // 30 = 2 mod 7: Sunday + 2 = Tuesday
    expect(kalaLords(at(KALI_EPOCH_DAY)).vara).toBe('Venus'); // the Kali epoch was a Friday
  });
  it('abda and masa: Surya Siddhanta 1.52 formula from creation, hand-worked for 2024-03-15', () => {
    // SS 1.52 (Burgess) and Raman, "Graha and Bhava Balas", arts. 60-61: divide the ahargana
    // from creation by 360 (30), multiply the quotient by 3 (2), add 1, divide by 7 and count
    // the remainder from Sunday (1 = Sunday). Raman's ahargana counts the birth day itself.
    // 2024-03-15: civil day number 2460385, 1871919 days after the Kali epoch day, so the
    // ahargana is A = 1871919 + 714402296627 + 1 = 714404168547.
    // q = floor(A / 360) = 1984456023; 3q + 1 = 5953368070 = 6 mod 7: Friday, Venus.
    // m = floor(A / 30) = 23813472284; 2m + 1 = 47626944569 = 1 mod 7: Sunday, the Sun.
    // A = 6 mod 7: Friday, which 2024-03-15 was.
    const rise = 2460384.5 + 0.25 - 77.2 / 360; // about 6 am local mean time at 77.2 E
    const t = {
      ...base,
      geoLon: 77.2,
      sunrise: rise,
      sunset: rise + 0.5,
      nextSunrise: rise + 1,
      jdUt: rise + 0.1,
    };
    const l = kalaLords(t);
    expect([l.abda, l.masa, l.vara]).toEqual(['Venus', 'Sun', 'Venus']);
  });
  it('ayana and kranti', () => {
    expect(ayanaBala('Mars', 0)).toBeCloseTo(30, 9);
    expect(ayanaBala('Sun', 0)).toBeCloseTo(60, 9);
    expect(ayanaBala('Jupiter', 24)).toBeCloseTo(60, 9);
    expect(ayanaBala('Saturn', 24)).toBeCloseTo(0, 9);
    expect(ayanaBala('Moon', -24)).toBeCloseTo(60, 9);
    expect(ayanaBala('Mercury', -12)).toBeCloseTo(45, 9);
    // Tropical 90 (sidereal 66 with ayanamsa 24): declination = obliquity, about 23.44 in 2000.
    expect(kranti(66, 24, 2451545)).toBeCloseTo(23.4393, 3);
    expect(kranti(336, 24, 2451545)).toBeCloseTo(0, 9);
  });
});

describe('minimum check (ADR 0013 item 12)', () => {
  it('compares the rupas as shown: 6.497 shows as 6.50 and meets 6.5', () => {
    expect(minimumCheck(6.497 * 60, 6.5)).toEqual({ rupas: 6.5, ratio: 1, meetsMinimum: true });
    // 6.494 shows as 6.49: lacking, and the ratio 0.9985 is rounded down to 0.99, not up to 1.00.
    expect(minimumCheck(6.494 * 60, 6.5)).toEqual({
      rupas: 6.49,
      ratio: 0.99,
      meetsMinimum: false,
    });
    expect(minimumCheck(6.05 * 60, 5.5)).toEqual({ rupas: 6.05, ratio: 1.1, meetsMinimum: true });
  });
});

describe('Drik bala and yuddha', () => {
  it('drishti values (Sripati) with the special aspects', () => {
    expect(drishti('Sun', 180)).toBeCloseTo(60, 9);
    expect(drishti('Sun', 90)).toBeCloseTo(45, 9);
    expect(drishti('Sun', 120)).toBeCloseTo(30, 9);
    expect(drishti('Sun', 20)).toBe(0);
    expect(drishti('Sun', 240)).toBeCloseTo(30, 9);
    expect(drishti('Saturn', 60)).toBeCloseTo(60, 9);
    expect(drishti('Saturn', 270)).toBeCloseTo(60, 9);
    expect(drishti('Mars', 90)).toBeCloseTo(60, 9);
    expect(drishti('Mars', 210)).toBeCloseTo(60, 9);
    expect(drishti('Jupiter', 120)).toBeCloseTo(60, 9);
    expect(drishti('Jupiter', 240)).toBeCloseTo(60, 9);
  });
  it('yuddha: within 1 deg the stronger gains the difference', () => {
    const lons = { ...zero, Mars: 100, Venus: 100.5, Jupiter: 200, Saturn: 300 };
    const pre = { ...zero, Mars: 300, Venus: 250 };
    const w = yuddhaBala(lons, pre);
    expect(w.Mars).toBe(50);
    expect(w.Venus).toBe(-50);
    expect(w.Jupiter).toBe(0);
  });
});

let swe: Swe;
let kolkata: ZoneTable;
beforeAll(async () => {
  swe = await loadShared();
  const z = await createZoneLoader(nodeFsFetcher()).zone('Asia/Kolkata');
  if (!z.ok) throw new Error(z.message);
  kolkata = z.value;
});

const sidLon = (jd: number, body: number): number => {
  const r = swe.calcUt(jd, body as never, { sidereal: true });
  if (!r.ok) throw new Error('calcUt');
  return r.value.lon;
};
const ayan = (jd: number): number => {
  const r = swe.ayanamsaExUt(jd);
  if (!r.ok) throw new Error('ayanamsa');
  return r.value.ayanamsa;
};

describe('chesta kendra against observed stations', () => {
  const kendra = (g: 'Mars' | 'Venus', body: number, jd: number): number =>
    chestaKendra(g, sidLon(jd, body), ayan(jd), jd);
  it('Mars: near 180 at opposition (2020-10-13), near 0 at conjunction (2021-10-08)', () => {
    expect(kendra('Mars', Body.MARS, 2459135.5)).toBeGreaterThan(160);
    expect(kendra('Mars', Body.MARS, 2459495.5)).toBeLessThan(20);
  });
  it('Venus: near 180 at inferior conjunction (2020-06-03), near 0 at superior (2021-03-26)', () => {
    expect(kendra('Venus', Body.VENUS, 2459003.5)).toBeGreaterThan(160);
    expect(kendra('Venus', Body.VENUS, 2459299.5)).toBeLessThan(20);
  });
});

const DELHI = { lat: 28.6519 as Degrees, lon: 77.2314 as Degrees, tz: 'Asia/Kolkata' };
const input = (timeAccuracy: 'exact' | 'unknown'): BirthInput =>
  timeAccuracy === 'exact'
    ? {
        localDate: '2024-03-15' as IsoDate,
        localTime: '14:00' as LocalClock,
        place: DELHI,
        asOf: '2026-01-01' as IsoDate,
        timeAccuracy,
      }
    : {
        localDate: '2024-03-15' as IsoDate,
        place: DELHI,
        asOf: '2026-01-01' as IsoDate,
        timeAccuracy,
      };

describe('strength facts through computeFacts', () => {
  it('exact time: one segment, components in range, totals add up', () => {
    const f = unwrap(computeFacts(input('exact'), { swe, zone: kolkata }));
    const s = f.strength;
    if (s === undefined) throw new Error('strength missing');
    expect(s.variant).toBe('raman-bphs@1');
    expect(s.shadbala).toHaveLength(1);
    expect(s.ashtakavarga).toHaveLength(1);
    const sb = s.shadbala[0].value;
    for (const g of SEVEN_GRAHAS) {
      const p = sb[g];
      for (const v of [p.sthana.uchcha, p.dig, p.kala.natonnata, p.kala.tribhaga, p.chesta])
        expect(v >= 0 && v <= 60 + 1e-9).toBe(true);
      expect(p.sthana.saptavargaja).toBeGreaterThanOrEqual(7 * 1.875);
      expect(p.sthana.saptavargaja).toBeLessThanOrEqual(45 + 6 * 30);
      const sum = p.sthana.total + p.dig + p.kala.total + p.chesta + p.naisargika + p.drik;
      expect(p.virupas).toBeCloseTo(sum, 9);
      expect(p.rupas).toBeCloseTo(p.virupas / 60, 2);
      expect(p.requiredRupas).toBe(REQUIRED_RUPAS[g]);
      expect(p.meetsMinimum).toBe(p.rupas >= REQUIRED_RUPAS[g]);
      expect(p.ratio >= 1).toBe(p.meetsMinimum);
    }
    // 2024-03-15 14:00 IST is a Friday daytime birth in the second third of the day.
    expect(sb.Venus.kala.vara).toBe(45);
    expect(sb.Sun.kala.tribhaga).toBe(60);
  });

  // Chesta of the Sun and Moon is the undoubled ayana / paksha (ADR 0013 item 9), at most 60.
  const at = (localDate: string, localTime: string) =>
    unwrap(
      computeFacts(
        {
          localDate: localDate as IsoDate,
          localTime: localTime as LocalClock,
          place: DELHI,
          asOf: '2026-01-01' as IsoDate,
          timeAccuracy: 'exact',
        },
        { swe, zone: kolkata },
      ),
    ).strength?.shadbala[0].value;

  it('June solstice (2024-06-20 20:51 UT): Sun chesta is the undoubled ayana, near 60', () => {
    const sb = at('2024-06-21', '02:21');
    if (sb === undefined) throw new Error('strength missing');
    // Declination about +23.44: undoubled ayana (24 + 23.44) / 48 * 60 = 59.3; kala doubles it.
    expect(sb.Sun.chesta).toBeGreaterThan(59);
    expect(sb.Sun.chesta).toBeLessThanOrEqual(60);
    expect(sb.Sun.kala.ayana).toBeGreaterThan(118);
    expect(sb.Sun.chesta).toBeCloseTo(sb.Sun.kala.ayana / 2, 9);
  });

  it('full Moon (2024-06-22 01:08 UT): Moon chesta is the undoubled paksha, near 60', () => {
    const sb = at('2024-06-22', '06:38');
    if (sb === undefined) throw new Error('strength missing');
    expect(sb.Moon.chesta).toBeGreaterThan(59.5);
    expect(sb.Moon.chesta).toBeLessThanOrEqual(60);
    expect(sb.Moon.kala.paksha).toBeGreaterThan(119);
    expect(sb.Moon.chesta).toBeCloseTo(sb.Moon.kala.paksha / 2, 9);
  });

  it('window across an hora change: the segments split where Mercury drops below its minimum', () => {
    // 2024-02-01, Delhi: Mercury's hora ends between 12:05 and 12:10 IST, taking away 60
    // virupas. Mercury then falls from about 7.1 to 6.1 rupas against its minimum of 7, and no
    // D1 sign changes inside 12:00-13:00, so only the minimum field can split the window.
    const r = computeFacts(
      {
        localDate: '2024-02-01' as IsoDate,
        localTime: '12:30' as LocalClock,
        plusMinusMin: 30,
        place: DELHI,
        asOf: '2026-01-01' as IsoDate,
        timeAccuracy: 'window',
      },
      { swe, zone: kolkata },
    );
    const f = unwrap(r);
    const segs = f.strength?.shadbala;
    if (segs === undefined) throw new Error('strength missing');
    expect(segs.length).toBeGreaterThanOrEqual(2);
    const first = segs[0];
    const last = segs[segs.length - 1];
    if (last === undefined) throw new Error('no last segment');
    expect(first.value.Mercury.meetsMinimum).toBe(true);
    expect(first.value.Mercury.kala.hora).toBe(60);
    expect(last.value.Mercury.meetsMinimum).toBe(false);
    expect(last.value.Mercury.kala.hora).toBe(0);
    // The edge is reported like any other boundary: an event and a FACT_SEGMENTED diagnostic.
    const ev = f.changes.filter((c) => c.kind === 'shadbala-minimum' && c.graha === 'Mercury');
    expect(ev).toHaveLength(1);
    const e = ev[0];
    if (e === undefined) throw new Error('no event');
    expect(e.from).toBe('meets its Shadbala minimum');
    expect(e.to).toBe('below its Shadbala minimum');
    // 12:05-12:10 IST = 06:35-06:40 UTC; the segment edge is the event's instant.
    expect(Date.parse(e.atUtc)).toBeGreaterThan(Date.parse('2024-02-01T06:35:00Z'));
    expect(Date.parse(e.atUtc)).toBeLessThan(Date.parse('2024-02-01T06:40:00Z'));
    const edge = segs.find((s) => !s.value.Mercury.meetsMinimum)?.fromUtc;
    expect(edge).toBe(e.atUtc);
    expect(
      r.diagnostics.some((d) => d.code === 'FACT_SEGMENTED' && d.path === '/strength/shadbala'),
    ).toBe(true);
  });

  it('unknown time: no strength facts (the strength family is insufficient)', () => {
    const f = unwrap(computeFacts(input('unknown'), { swe, zone: kolkata }));
    expect(f.strength).toBeUndefined();
  });

  it('timing: strength adds little to computeFacts (logged)', () => {
    const run = (): number => {
      const t = performance.now();
      unwrap(computeFacts(input('exact'), { swe, zone: kolkata }));
      return performance.now() - t;
    };
    for (let i = 0; i < 3; i++) run();
    const n = 20;
    let total = 0;
    for (let i = 0; i < n; i++) total += run();
    console.info(`computeFacts exact, with strength: ${(total / n).toFixed(2)} ms/run`);
    expect(total / n).toBeLessThan(500);
    // The strength extension alone, on the same instant.
    const f = unwrap(computeFacts(input('exact'), { swe, zone: kolkata }));
    const ext = strengthExtension({ swe, lat: DELHI.lat, lon: DELHI.lon, t0: 0, t1: 0 });
    const chart = unwrap(
      computeChartFacts(
        { jdUt: isoToJd(f.resolved.utc), lat: DELHI.lat, lon: DELHI.lon, asOf: '2026-01-01' },
        NORTH_INDIAN_V1,
        swe,
      ),
    );
    const at = {
      utcSec: 0,
      jdUt: isoToJd(f.resolved.utc),
      input: input('exact'),
      resolved: f.resolved,
      chart,
      swe,
      profile: NORTH_INDIAN_V1,
    };
    const t0 = performance.now();
    for (let i = 0; i < n; i++) unwrap(ext.evaluate(at));
    console.info(`strength extension: ${((performance.now() - t0) / n).toFixed(3)} ms/evaluation`);
  });
});
