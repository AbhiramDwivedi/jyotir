/**
 * computeChartFacts: the chart, varga and dasha parts of Facts at one
 * resolved instant (JD UT + coordinates). Pure apart from the Swiss Ephemeris
 * handle, which the caller passes in. Exact time only: every Segmented fact
 * has one segment [utc, utc]; uncertainty windows are a later milestone.
 */
import type { Swe } from '@jyotir/swe-wasm';
import type {
  Aspect,
  DashaFacts,
  Degrees,
  Diagnostic,
  Graha,
  House,
  HouseNumber,
  IsoUtc,
  LagnaFrame,
  Margin,
  NonEmpty,
  Period,
  PlanetFact,
  Placement,
  Provenance,
  Result,
  Segmented,
  SignIndex,
  Twelve,
  VargaChart,
} from '../contracts.js';
import { currentAt, vimshottari, type DashaSpan } from '../dasha/vimshottari.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import { vargaChart, type VargaPoint } from '../varga/varga.js';
import { conjunctions, grahaDrishti, rashiDrishti, type RashiAspect } from './aspects.js';
import { isCombust, isRetrograde } from './combustion.js';
import { dignityState } from './dignity.js';
import { fnv1a64 } from './fingerprint.js';
import { isoToJd, jdToIsoUtc } from './instant.js';
import { marginDetail, placementMargin, type MarginDetail } from './margin.js';
import { computeRaw, type RawPosition } from './positions.js';
import { GRAHAS, SIGN_LORDS } from './tables.js';
import { degInSign, houseFrom, nakshatra, signIndex } from './zodiac.js';
import { ENGINE_VERSION } from '../version.js';

export { ENGINE_VERSION };

export interface ChartFactsInput {
  readonly jdUt: number;
  /** North positive, degrees. */
  readonly lat: number;
  /** East positive, degrees. */
  readonly lon: number;
  /** IsoDate (read as 00:00 UTC) or IsoUtc; selects the current dasha. */
  readonly asOf: string;
  /** Overrides the profile's default node. */
  readonly node?: 'mean' | 'true';
  /** false: no lagna, houses, lordship or varga lagnas (time unknown). Default true. */
  readonly timeKnown?: boolean;
  /** Recorded in provenance; the time module supplies it. */
  readonly tzdbVersion?: string;
}

export type PointKey = Graha | 'Lagna';

/** The vargas computeFacts segments with the chart (the rest are in FullFacts.bphs.shodashavarga). */
export type CoreVargaId = 'D1' | 'D7' | 'D9' | 'D10';

export interface ChartFacts {
  readonly provenance: Provenance;
  readonly utc: IsoUtc;
  readonly lagnaFrame?: Segmented<LagnaFrame>;
  readonly planets: Readonly<Record<Graha, Segmented<PlanetFact>>>;
  readonly vargas: Readonly<Record<CoreVargaId, Segmented<VargaChart>>>;
  /** Graha drishti (BPHS 26.3-4). */
  readonly aspects: Segmented<readonly Aspect[]>;
  /** Rashi drishti (BPHS 8.2-5), kept separate from graha drishti. */
  readonly rashiDrishti: Segmented<readonly RashiAspect[]>;
  readonly conjunctions: Segmented<readonly (readonly Graha[])[]>;
  readonly dasha: DashaFacts;
  /** Distance to every boundary kind (sign, nakshatra, pada, navamsa, saptamsa, dasamsa) per point. */
  readonly margins: Segmented<Readonly<Partial<Record<PointKey, MarginDetail>>>>;
  /** deg/day, from two houses_ex evaluations one minute either side. */
  readonly ascendantRate?: number;
}

const only = <T>(seg: Segmented<T>): T => (seg[0] as { value: T }).value;

const one = <T>(utc: IsoUtc, value: T): Segmented<T> => [{ fromUtc: utc, toUtc: utc, value }];

const fail = <T>(d: Diagnostic, ...more: Diagnostic[]): Result<T> => ({
  ok: false,
  diagnostics: [d, ...more] as NonEmpty<Diagnostic>,
});

const err = (code: Diagnostic['code'], message: string, path?: string): Diagnostic =>
  path === undefined
    ? { code, severity: 'error', message }
    : { code, severity: 'error', message, path };

const JD_1800 = 2378496.5; // 1800-01-01 0h UT
const JD_2101 = 2488069.5; // 2101-01-01 0h UT

function placementOf(lon: number): Placement {
  const { index, pada } = nakshatra(lon);
  return {
    lon: lon as Degrees,
    sign: signIndex(lon),
    degInSign: degInSign(lon) as Degrees,
    nakshatra: index,
    pada,
  };
}

function lagnaFrameOf(
  asc: RawPosition,
  margin: Margin,
  planetSigns: Readonly<Record<Graha, SignIndex>>,
): LagnaFrame {
  const lagna = placementOf(asc.lon);
  const houses = Array.from({ length: 12 }, (_, i): House => {
    const sign = ((lagna.sign + i) % 12) as SignIndex;
    return {
      num: (i + 1) as HouseNumber,
      sign,
      lord: SIGN_LORDS[sign] ?? 'Sun',
      occupants: GRAHAS.filter((g) => planetSigns[g] === sign),
    };
  }) as unknown as Twelve<House>;
  const lordship = {} as Record<Graha, HouseNumber[]>;
  const planetHouses = {} as Record<Graha, HouseNumber>;
  for (const g of GRAHAS) {
    lordship[g] = houses.filter((h) => h.lord === g).map((h) => h.num);
    planetHouses[g] = houseFrom(planetSigns[g], lagna.sign) as HouseNumber;
  }
  return { lagna: { ...lagna, margin }, houses, lordship, planetHouses };
}

function toPeriod(s: DashaSpan): Period {
  const start = jdToIsoUtc(s.startJd);
  const end = jdToIsoUtc(s.endJd);
  return {
    level: s.level,
    lord: s.lord,
    start: { earliest: start, latest: start },
    end: { earliest: end, latest: end },
    parentLords: s.parentLords,
  };
}

function boundaryWarnings(
  key: PointKey,
  m: Margin,
  profile: ConventionProfile,
  out: Diagnostic[],
): void {
  if (m.minutes < profile.timeSensitiveMinutes) {
    out.push({
      code: 'BOUNDARY_NEAR',
      severity: 'warning',
      message: `${key} is ${m.minutes.toFixed(2)} birth-time minutes from a ${m.boundary} boundary`,
      path: key === 'Lagna' ? '/lagnaFrame/lagna/margin' : `/planets/${key}/margin`,
      data: { point: key, boundary: m.boundary, minutes: m.minutes },
    });
  }
}

/** Varga margins (D7, D9, D10; lagna and every graha) through the same time-sensitive threshold. */
function vargaBoundaryWarnings(
  vargas: Readonly<Record<'D7' | 'D9' | 'D10', VargaChart>>,
  profile: ConventionProfile,
  out: Diagnostic[],
): void {
  for (const id of ['D7', 'D9', 'D10'] as const) {
    const margins = vargas[id].margins;
    for (const key of ['Lagna', ...GRAHAS] as const) {
      const m = margins[key];
      if (m === undefined || !(m.minutes < profile.timeSensitiveMinutes)) continue;
      out.push({
        code: 'BOUNDARY_NEAR',
        severity: 'warning',
        message: `${key} is ${m.minutes.toFixed(2)} birth-time minutes from a ${id} (${m.boundary}) boundary`,
        path: `/vargas/${id}/margins/${key}`,
        data: { point: key, varga: id, boundary: m.boundary, minutes: m.minutes },
      });
    }
  }
}

export function computeChartFacts(
  input: ChartFactsInput,
  profile: ConventionProfile,
  swe: Swe,
): Result<ChartFacts> {
  const { jdUt, lat, lon } = input;
  if (!Number.isFinite(jdUt)) return fail(err('INVALID_INPUT', 'jdUt is not finite', '/jdUt'));
  if (!(Math.abs(lat) <= 90)) return fail(err('INVALID_INPUT', 'lat outside [-90, 90]', '/lat'));
  if (!(Math.abs(lon) <= 180)) return fail(err('INVALID_INPUT', 'lon outside [-180, 180]', '/lon'));
  const asOfJd = isoToJd(input.asOf);
  if (Number.isNaN(asOfJd))
    return fail(err('INVALID_INPUT', 'asOf is not an ISO date or UTC instant', '/asOf'));
  // Compared at the millisecond resolution of IsoUtc, so asOf = the birth instant itself is allowed.
  if (asOfJd < isoToJd(jdToIsoUtc(jdUt)))
    return fail(err('ASOF_BEFORE_BIRTH', 'asOf precedes the birth instant', '/asOf'));

  const node = input.node ?? profile.node.default;
  const timeKnown = input.timeKnown ?? true;
  const warnings: Diagnostic[] = [];
  if (jdUt < JD_1800 || jdUt >= JD_2101) {
    warnings.push({
      code: 'DATE_OUT_OF_RANGE',
      severity: 'warning',
      message: 'instant outside the tested range 1800-2100',
      path: '/jdUt',
    });
  }
  if (timeKnown && Math.abs(lat) > 60) {
    warnings.push({
      code: 'HIGH_LATITUDE',
      severity: 'warning',
      message: 'latitude beyond +-60 deg: the ascendant is numerically sensitive and untested here',
      path: '/lat',
    });
  }

  const raw = computeRaw(
    swe,
    jdUt,
    timeKnown ? { lat, lon } : undefined,
    node,
    warnings,
    profile.ayanamsa.seSidMode,
  );
  if (!raw.ok) return fail(...(raw.diagnostics as [Diagnostic, ...Diagnostic[]]));
  const { planets: pos, ascendant } = raw.value;
  const utc = jdToIsoUtc(jdUt);

  // ---- planets
  const sunLon = pos.Sun.lon;
  const planets = {} as Record<Graha, Segmented<PlanetFact>>;
  const signs = {} as Record<Graha, SignIndex>;
  const margins: Partial<Record<PointKey, MarginDetail>> = {};
  for (const g of GRAHAS) {
    const p = pos[g];
    const retro = isRetrograde(g, p.speed);
    const detail = marginDetail(p.lon, p.speed);
    const margin = placementMargin(detail);
    margins[g] = detail;
    boundaryWarnings(g, margin, profile, warnings);
    if (g !== 'Rahu' && g !== 'Ketu' && Math.abs(p.speed) < profile.stationDegPerDay) {
      warnings.push({
        code: 'PLANET_STATIONARY',
        severity: 'warning',
        message: `${g} is stationary (${p.speed.toExponential(2)} deg/day); retrograde flag is boundary-sensitive`,
        path: `/planets/${g}/retro`,
        data: { graha: g, speed: p.speed },
      });
    }
    const fact: PlanetFact = {
      ...placementOf(p.lon),
      graha: g,
      speed: p.speed,
      retro,
      combust: isCombust(g, p.lon, sunLon, retro, profile),
      dignity: { state: dignityState(g, p.lon, profile), basis: 'naisargika' },
      margin,
    };
    planets[g] = one(utc, fact);
    signs[g] = fact.sign;
  }

  // ---- lagna frame
  let lagnaFrame: Segmented<LagnaFrame> | undefined;
  if (ascendant !== undefined) {
    const detail = marginDetail(ascendant.lon, ascendant.speed);
    const margin = placementMargin(detail);
    margins.Lagna = detail;
    boundaryWarnings('Lagna', margin, profile, warnings);
    lagnaFrame = one(utc, lagnaFrameOf(ascendant, margin, signs));
  }

  // ---- vargas
  const points = {} as Record<Graha, VargaPoint>;
  for (const g of GRAHAS) points[g] = { lon: pos[g].lon, rate: pos[g].speed };
  const lagnaPoint: VargaPoint | undefined =
    ascendant === undefined ? undefined : { lon: ascendant.lon, rate: ascendant.speed };
  const vargas = {
    D1: one(utc, vargaChart('D1', points, lagnaPoint)),
    D7: one(utc, vargaChart('D7', points, lagnaPoint)),
    D9: one(utc, vargaChart('D9', points, lagnaPoint)),
    D10: one(utc, vargaChart('D10', points, lagnaPoint)),
  };
  vargaBoundaryWarnings(
    { D7: only(vargas.D7), D9: only(vargas.D9), D10: only(vargas.D10) },
    profile,
    warnings,
  );

  // ---- dasha
  const v = vimshottari(pos.Moon.lon, jdUt, profile);
  const current = currentAt(v.spans, asOfJd);
  if (current === undefined)
    return fail(err('ASOF_BEYOND_DASHA', 'asOf is beyond the computed dasha periods', '/asOf'));
  const dasha: DashaFacts = {
    balance: one(utc, {
      lord: v.balance.lord,
      yearsMin: v.balance.years,
      yearsMax: v.balance.years,
    }),
    periods: one(utc, v.spans.map(toPeriod)),
    currentAsOf: one(utc, [toPeriod(current[0]), toPeriod(current[1]), toPeriod(current[2])]),
  };

  const tzdbVersion = input.tzdbVersion ?? 'unresolved';
  const versions = {
    engineVersion: ENGINE_VERSION,
    seVersion: raw.value.seVersion,
    ephemeris: 'moshier',
    ayanamsa: profile.ayanamsa.name,
    node,
    tzdbVersion,
    profile: profile.id,
  } as const;
  const fingerprint = fnv1a64(
    JSON.stringify({
      jdUt,
      lat,
      lon,
      asOf: input.asOf,
      timeKnown,
      sidMode: profile.ayanamsa.seSidMode,
      ...versions,
    }),
  );

  const value: ChartFacts = {
    provenance: { fingerprint, ...versions },
    utc,
    ...(lagnaFrame === undefined ? {} : { lagnaFrame }),
    planets,
    vargas,
    aspects: one(utc, grahaDrishti(signs, profile)),
    rashiDrishti: one(utc, rashiDrishti(signs)),
    conjunctions: one(utc, conjunctions(signs)),
    dasha,
    margins: one(utc, margins),
    ...(ascendant === undefined ? {} : { ascendantRate: ascendant.speed }),
  };
  return { ok: true, value, diagnostics: warnings };
}
