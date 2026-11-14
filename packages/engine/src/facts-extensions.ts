/**
 * Panchang and Avakhada over the birth-time window, built on the computeFacts extension point
 * (uncertainty/extension.ts). Their segment edges come from these field crossings:
 *
 * | Fact     | Fields                                                                         |
 * | -------- | ------------------------------------------------------------------------------ |
 * | panchang | panchang.tithi, panchang.karana (half-tithi), panchang.yoga, panchang.vara     |
 * |          | (sunrise), Moon.nakshatra                                                      |
 * | avakhada | Moon.sign, Moon.pada (so nakshatra), Moon.nakshatra, Moon.vashya (15 Sag/Cap)  |
 *
 * Paksha is a projection of the panchang segments (it changes only with the tithi).
 */
import type { Swe } from '@jyotir/swe-wasm';
import type {
  Ashtakavarga,
  AshtakavargaContributor,
  Avakhada,
  Diagnostic,
  NonEmpty,
  Result,
  Segmented,
  Shadbala,
  SignIndex,
  StrengthGraha,
  TimeSegment,
} from './contracts.js';
import { toDiagnostics } from './chart/positions.js';
import { norm } from './chart/zodiac.js';
import { SEVEN_GRAHAS, ashtakavarga } from './strength/ashtakavarga.js';
import { shadbala } from './strength/shadbala.js';
import { avakhada, type AvakhadaFacts } from './avakhada/avakhada.js';
import { computePanchang, lmtWeekday, nextSunEvent, varaSunrise } from './panchang/panchang.js';
import type { BirthPanchang } from './panchang/panchang.js';
import type { ConventionProfile } from './profile/north-indian.js';
import { julianDayUt } from './time/civil.js';
import type { FactsExtension } from './uncertainty/extension.js';
import { moonVashyaField, panchangAngleFields, varaField } from './uncertainty/fields.js';
import { SampleError } from './uncertainty/sampler.js';

const secOfJd = (jd: number): number => (jd - 2440587.5) * 86400;

/**
 * Sunrises (UTC seconds, profile definition) from the one at or before t0 up to the last at or
 * before t1. Polar day or night: SampleError with HIGH_LATITUDE (computeFacts returns it).
 */
export function sunrisesOver(
  swe: Swe,
  t0: number,
  t1: number,
  geo: { readonly lat: number; readonly lon: number },
  profile: ConventionProfile,
): number[] {
  const warnings: Diagnostic[] = [];
  const first = varaSunrise(swe, julianDayUt(t0), geo, profile, warnings);
  if (!first.ok) throw new SampleError(first.diagnostics);
  const out = [first.value.rise];
  let next = first.value.nextRise;
  while (secOfJd(next) <= t1) {
    out.push(next);
    const r = nextSunEvent(swe, next + 1e-4, geo, 'rise', profile, warnings);
    if (!r.ok) throw new SampleError(r.diagnostics);
    next = r.value;
  }
  return out.map(secOfJd);
}

export interface PlaceWindow {
  readonly swe: Swe;
  readonly lat: number;
  readonly lon: number;
  readonly t0: number;
  readonly t1: number;
}

const PANCHANG_DEPS = new Set([
  'panchang.tithi',
  'panchang.karana',
  'panchang.yoga',
  'panchang.vara',
  'Moon.nakshatra',
]);

export function panchangExtension(w: PlaceWindow): FactsExtension<BirthPanchang> {
  const geo = { lat: w.lat, lon: w.lon };
  return {
    id: 'panchang',
    fields: (ctx) => {
      const rises = sunrisesOver(w.swe, w.t0, w.t1, geo, ctx.profile);
      return [
        ...panchangAngleFields(ctx),
        varaField(rises, (i) => lmtWeekday(julianDayUt(rises[i] ?? w.t0), w.lon), w.t1 - w.t0),
      ];
    },
    dependsOn: (id) => PANCHANG_DEPS.has(id),
    evaluate: (at) => computePanchang({ jdUt: at.jdUt, ...geo }, at.profile, at.swe),
    discrete: (p) =>
      [p.tithi.index, p.karana.halfTithi, p.yoga.index, p.nakshatra.index, p.vara].join('|'),
  };
}

const AVAKHADA_DEPS = new Set(['Moon.sign', 'Moon.pada', 'Moon.nakshatra', 'Moon.vashya']);

/** Discrete Avakhada: sign, nakshatra, pada and Vashya determine every other attribute. */
export const avakhadaDiscrete = (a: Avakhada): string =>
  [a.rashi, a.nakshatra, a.pada, a.vashya].join('|');

export function avakhadaExtension(): FactsExtension<AvakhadaFacts> {
  return {
    id: 'avakhada',
    fields: (ctx) => [moonVashyaField(ctx)],
    dependsOn: (id) => AVAKHADA_DEPS.has(id),
    evaluate: (at) => {
      const moon = at.chart.planets.Moon[0];
      return { ok: true, value: avakhada(moon.value.lon), diagnostics: [] };
    },
    discrete: avakhadaDiscrete,
  };
}

/** A Segmented projected through `f`; adjacent segments with equal keys are merged. */
export function projectSegments<T, U>(
  s: Segmented<T>,
  f: (v: T) => U,
  key: (u: U) => string = String,
): Segmented<U> {
  const out: TimeSegment<U>[] = [];
  let lastKey: string | undefined;
  for (const seg of s) {
    const v = f(seg.value);
    const k = key(v);
    const last = out[out.length - 1];
    if (last !== undefined && k === lastKey) out[out.length - 1] = { ...last, toUtc: seg.toUtc };
    else out.push({ fromUtc: seg.fromUtc, toUtc: seg.toUtc, value: v });
    lastKey = k;
  }
  return out as unknown as Segmented<U>;
}

const failAll = <T>(ds: readonly Diagnostic[]): Result<T> => ({
  ok: false,
  diagnostics: (ds.length > 0
    ? ds
    : [
        { code: 'SE_ERROR', severity: 'error', message: 'strength: ephemeris call failed' },
      ]) as NonEmpty<Diagnostic>,
});

/** One strength evaluation: Shadbala and Ashtakavarga at the same instant. */
export interface StrengthValue {
  readonly shadbala: Shadbala;
  readonly ashtakavarga: Ashtakavarga;
}

/**
 * Shadbala and Ashtakavarga (M5), only when the birth time is known (both need the lagna).
 * Ashtakavarga changes only with a D1 sign (a graha's or the lagna's), so the segments follow
 * those crossings; Shadbala is continuous and is evaluated at each segment's representative
 * instant (for an exact time, the stated instant).
 */
export function strengthExtension(w: PlaceWindow): FactsExtension<StrengthValue> {
  const geo = { lat: w.lat, lon: w.lon };
  return {
    id: 'strength',
    dependsOn: (id) => id.endsWith('.sign'),
    evaluate: (at) => {
      const lf = at.chart.lagnaFrame?.[0].value;
      if (lf === undefined)
        return failAll([
          { code: 'INVALID_INPUT', severity: 'error', message: 'strength needs the lagna' },
        ]);
      const sidMode = at.profile.ayanamsa.seSidMode;
      const warnings: Diagnostic[] = [];
      const h = at.swe.housesEx(at.jdUt, geo, 'W', { sidereal: true, sidMode });
      if (!h.ok) return failAll(toDiagnostics(h.diagnostics));
      const ay = at.swe.ayanamsaExUt(at.jdUt, sidMode);
      if (!ay.ok) return failAll(toDiagnostics(ay.diagnostics));
      const day = varaSunrise(at.swe, at.jdUt, geo, at.profile, warnings);
      if (!day.ok) return failAll(day.diagnostics);
      const set = nextSunEvent(at.swe, day.value.rise, geo, 'set', at.profile, warnings);
      if (!set.ok) return failAll(set.diagnostics);
      const pos = (g: StrengthGraha): { lon: number; speed: number } => {
        const p = at.chart.planets[g][0].value;
        return { lon: p.lon, speed: p.speed };
      };
      const planets = Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, pos(g)])) as Record<
        StrengthGraha,
        { lon: number; speed: number }
      >;
      const signs = Object.fromEntries([
        ...SEVEN_GRAHAS.map((g) => [g, at.chart.planets[g][0].value.sign]),
        ['Lagna', lf.lagna.sign],
      ]) as Record<AshtakavargaContributor, SignIndex>;
      return {
        ok: true,
        value: {
          shadbala: shadbala({
            planets,
            ascendant: lf.lagna.lon,
            mc: norm(h.value.mc),
            ayanamsa: ay.value.ayanamsa,
            jdUt: at.jdUt,
            sunrise: day.value.rise,
            sunset: set.value,
            nextSunrise: day.value.nextRise,
            geoLon: w.lon,
          }),
          ashtakavarga: ashtakavarga(signs),
        },
        diagnostics: warnings,
      };
    },
    discrete: (v) =>
      [
        v.ashtakavarga.sav.join(','),
        SEVEN_GRAHAS.map((g) => (v.shadbala[g].meetsMinimum ? 1 : 0)).join(''),
      ].join('|'),
  };
}
