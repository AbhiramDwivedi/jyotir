/**
 * Rule-fixture charts from positions. A fixture states only where things are
 * (sidereal longitudes as "Sign deg", optional retrogression, the birth
 * instant); every derived fact (sign, dignity, combustion, aspects,
 * conjunctions, paksha, D7/D9/D10, houses, Vimshottari periods) is computed here
 * with the engine's own functions, so fixtures never hand-assert a fact the
 * engine would compute differently. No ephemeris is involved.
 */
import {
  GRAHAS,
  NORTH_INDIAN_V1,
  SIGNS,
  SIGN_LORDS,
  conjunctions,
  dignityState,
  grahaDrishti,
  isCombust,
  isoToJd,
  jdToIsoUtc,
  nakshatra,
  norm,
  vargaChart,
  vimshottari,
} from '@jyotir/engine';
import type {
  DashaFacts,
  Degrees,
  Facts,
  Graha,
  HouseNumber,
  IsoUtc,
  LagnaFrame,
  Period,
  PlanetFact,
  Segmented,
  SignIndex,
} from '@jyotir/engine';
import type { FactsSource } from '../src/index.js';

/** A fixture's chart: positions only. */
export interface PositionSpec {
  /** "Libra 10" (sidereal); null or absent: birth time unknown. */
  readonly lagna?: string | null;
  /** Every graha except Ketu, which is always Rahu + 180. */
  readonly planets: Readonly<Record<Exclude<Graha, 'Ketu'>, string>>;
  readonly retro?: readonly Graha[];
  /** Birth instant (UTC); default 2000-01-01T06:00:00Z. */
  readonly birth?: string;
}

export type PositionFacts = FactsSource & Pick<Facts, 'dasha' | 'provenance'>;

const deg = (n: number): Degrees => n as Degrees;
const MARGIN = { deg: deg(5), minutes: 600, boundary: 'sign' } as const;

/** "Libra 10.5" -> 190.5 */
export function parseLon(s: string): number {
  const m = /^([A-Za-z]+)\s+(\d+(?:\.\d+)?)$/.exec(s.trim());
  const idx = m ? SIGNS.findIndex((x) => x.toLowerCase() === (m[1] ?? '').toLowerCase()) : -1;
  const d = m ? Number(m[2]) : NaN;
  if (!m || idx < 0 || !(d >= 0 && d < 30)) throw new Error(`bad position "${s}"`);
  return idx * 30 + d;
}

const one = <T>(value: T, t: IsoUtc): Segmented<T> => [{ fromUtc: t, toUtc: t, value }];

export function positionsChart(spec: PositionSpec): PositionFacts {
  const profile = NORTH_INDIAN_V1;
  const birth = (spec.birth ?? '2000-01-01T06:00:00Z') as IsoUtc;
  const lon = {} as Record<Graha, number>;
  for (const g of GRAHAS) if (g !== 'Ketu') lon[g] = parseLon(spec.planets[g]);
  lon.Ketu = norm(lon.Rahu + 180);
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<
    Graha,
    SignIndex
  >;
  const retro = new Set<Graha>([...(spec.retro ?? []), 'Rahu', 'Ketu']);
  const planets = Object.fromEntries(
    GRAHAS.map((g): [Graha, Segmented<PlanetFact>] => {
      const l = lon[g];
      const nk = nakshatra(l);
      const fact: PlanetFact = {
        graha: g,
        lon: deg(l),
        sign: signs[g],
        degInSign: deg(l - signs[g] * 30),
        nakshatra: nk.index,
        pada: nk.pada,
        speed: retro.has(g) ? -0.05 : 1,
        retro: retro.has(g),
        combust: isCombust(g, l, lon.Sun, retro.has(g), profile),
        dignity: { state: dignityState(g, l, profile), basis: 'naisargika' },
        margin: MARGIN,
      };
      return [g, one(fact, birth)];
    }),
  ) as unknown as Record<Graha, Segmented<PlanetFact>>;

  const lagnaLon = spec.lagna ? parseLon(spec.lagna) : undefined;
  let lagnaFrame: Segmented<LagnaFrame> | undefined;
  if (lagnaLon !== undefined) {
    const ls = Math.floor(lagnaLon / 30) as SignIndex;
    const houseOf = (s: SignIndex) => ((((s - ls) % 12) + 12) % 12) + 1;
    const houses = Array.from({ length: 12 }, (_, i) => {
      const sign = ((ls + i) % 12) as SignIndex;
      return {
        num: (i + 1) as HouseNumber,
        sign,
        lord: SIGN_LORDS[sign] ?? 'Sun',
        occupants: GRAHAS.filter((g) => signs[g] === sign),
      };
    }) as unknown as LagnaFrame['houses'];
    const nk = nakshatra(lagnaLon);
    lagnaFrame = one(
      {
        lagna: {
          lon: deg(lagnaLon),
          sign: ls,
          degInSign: deg(lagnaLon - ls * 30),
          nakshatra: nk.index,
          pada: nk.pada,
          margin: MARGIN,
        },
        houses,
        lordship: Object.fromEntries(
          GRAHAS.map((g) => [g, houses.filter((h) => h.lord === g).map((h) => h.num)]),
        ) as Record<Graha, HouseNumber[]>,
        planetHouses: Object.fromEntries(
          GRAHAS.map((g) => [g, houseOf(signs[g]) as HouseNumber]),
        ) as Record<Graha, HouseNumber>,
      },
      birth,
    );
  }

  const points = Object.fromEntries(GRAHAS.map((g) => [g, { lon: lon[g], rate: 1 }])) as Record<
    Graha,
    { lon: number; rate: number }
  >;
  const lagnaPoint = lagnaLon === undefined ? undefined : { lon: lagnaLon, rate: 360 };
  const d7 = vargaChart('D7', points, lagnaPoint);
  const d9 = vargaChart('D9', points, lagnaPoint);
  const d10 = vargaChart('D10', points, lagnaPoint);

  const jd = isoToJd(birth);
  const v = vimshottari(lon.Moon, jd, profile);
  const at = (j: number) => ({ earliest: jdToIsoUtc(j), latest: jdToIsoUtc(j) });
  const periods: Period[] = v.spans.map((s) => ({
    level: s.level,
    lord: s.lord,
    start: at(s.startJd),
    end: at(s.endJd),
    parentLords: s.parentLords,
  }));
  const md = periods.find((p) => p.level === 'MD');
  const ad = periods.find((p) => p.level === 'AD');
  const pd = periods.find((p) => p.level === 'PD');
  if (!md || !ad || !pd) throw new Error('no periods');
  const dasha: DashaFacts = {
    balance: one(
      { lord: v.balance.lord, yearsMin: v.balance.years, yearsMax: v.balance.years },
      birth,
    ),
    periods: one(periods, birth),
    currentAsOf: one([md, ad, pd] as const, birth),
  };

  return {
    provenance: {
      fingerprint: 'fixture',
      engineVersion: 'fixture',
      seVersion: '2.10.03',
      ephemeris: 'moshier',
      ayanamsa: 'lahiri',
      node: 'mean',
      tzdbVersion: '2025b',
      profile: 'north-indian@1',
    },
    resolved: {
      utc: birth,
      jdUt: jd,
      offsetSec: 0,
      offsetSource: 'tzdb',
      tzdbVersion: '2025b',
      window: [birth, birth],
      warnings: [],
    },
    ...(lagnaFrame ? { lagnaFrame } : {}),
    planets,
    vargas: { D7: one(d7, birth), D9: one(d9, birth), D10: one(d10, birth) },
    aspects: one(grahaDrishti(signs, profile), birth),
    conjunctions: one(conjunctions(signs), birth),
    paksha: one(norm(lon.Moon - lon.Sun) >= 180 ? 'krishna' : 'shukla', birth),
    dasha,
  };
}
