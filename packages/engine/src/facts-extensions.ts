/**
 * Panchang and Avakhada over the birth-time window, built on the computeFacts extension point
 * (uncertainty/extension.ts). Their segment edges come from these field crossings:
 *
 * | Fact     | Fields                                                                         |
 * | -------- | ------------------------------------------------------------------------------ |
 * | panchang | panchang.tithi, panchang.karana (half-tithi), panchang.yoga, panchang.vara     |
 * |          | (sunrise), Moon.nakshatra                                                      |
 * | avakhada | Moon.sign, Moon.pada (so nakshatra), Moon.nakshatra, Moon.vashya (15 Sag/Cap)  |
 * | strength | every D1 sign (grahas and lagna), strength.<graha>.minimum (Shadbala minimum)  |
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
import { horaIndex, shadbala, tribhagaIndex, type ShadbalaInput } from './strength/shadbala.js';
import { avakhada, type AvakhadaFacts } from './avakhada/avakhada.js';
import { computePanchang, lmtWeekday, nextSunEvent, varaSunrise } from './panchang/panchang.js';
import type { BirthPanchang } from './panchang/panchang.js';
import type { ConventionProfile } from './profile/north-indian.js';
import { julianDayUt } from './time/civil.js';
import type { FactsExtension } from './uncertainty/extension.js';
import {
  moonVashyaField,
  panchangAngleFields,
  varaField,
  type FactField,
  type FieldContext,
} from './uncertainty/fields.js';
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

type Planets = Record<StrengthGraha, { lon: number; speed: number }>;

/**
 * Shadbala at one instant from the graha positions and the ascendant (the chart's, or the
 * sampler's: both come from the same Swiss Ephemeris calls). The vara day (sunrise, sunset,
 * next sunrise) is cached, since a window rarely spans more than one or two.
 */
export function shadbalaEvaluator(
  w: PlaceWindow,
): (
  jdUt: number,
  planets: Planets,
  ascendant: number,
  profile: ConventionProfile,
  warnings: Diagnostic[],
) => Result<{ readonly shadbala: Shadbala; readonly input: ShadbalaInput }> {
  const geo = { lat: w.lat, lon: w.lon };
  let day: { rise: number; set: number; nextRise: number } | undefined;
  return (jdUt, planets, ascendant, profile, warnings) => {
    const sidMode = profile.ayanamsa.seSidMode;
    const h = w.swe.housesEx(jdUt, geo, 'W', { sidereal: true, sidMode });
    if (!h.ok) return failAll(toDiagnostics(h.diagnostics));
    const ay = w.swe.ayanamsaExUt(jdUt, sidMode);
    if (!ay.ok) return failAll(toDiagnostics(ay.diagnostics));
    if (day === undefined || jdUt < day.rise || jdUt >= day.nextRise) {
      const d = varaSunrise(w.swe, jdUt, geo, profile, warnings);
      if (!d.ok) return failAll(d.diagnostics);
      const set = nextSunEvent(w.swe, d.value.rise, geo, 'set', profile, warnings);
      if (!set.ok) return failAll(set.diagnostics);
      day = { rise: d.value.rise, set: set.value, nextRise: d.value.nextRise };
    }
    const input: ShadbalaInput = {
      planets,
      ascendant,
      mc: norm(h.value.mc),
      ayanamsa: ay.value.ayanamsa,
      jdUt,
      sunrise: day.rise,
      sunset: day.set,
      nextSunrise: day.nextRise,
      geoLon: w.lon,
    };
    return { ok: true, value: { shadbala: shadbala(input), input }, diagnostics: [] };
  };
}

/** Field id of graha g's Shadbala minimum (key 1 = meets it, 0 = lacks strength). */
export const shadbalaMinimumFieldId = (g: StrengthGraha): string => `strength.${g}.minimum`;

/**
 * Scan fields for `meetsMinimum`, one per graha. Shadbala is continuous except where a kala
 * lord changes, and the hora lord (60 virupas) and the tribhaga lord (60) change within an
 * hour, so a +-30 min window can hold a flip. The scan samples the window edges and its
 * initial steps, and treats a bracket as change-free only when its ends agree AND lie in the
 * same hora and tribhaga of the same vara day (or are at most 1 s apart). So every hora and
 * tribhaga boundary inside the window is bracketed to within a second, and any bracket whose
 * ends differ (whatever the cause, continuous terms too) is bisected to the scan tolerance.
 * A flip and flip back between two samples of one hora and tribhaga is not looked for.
 */
function shadbalaMinimumFields(w: PlaceWindow, ctx: FieldContext): FactField[] {
  const at = shadbalaEvaluator(w);
  const cache = new Map<number, { readonly sb: Shadbala; readonly phase: string }>();
  const sample = (t: number): { readonly sb: Shadbala; readonly phase: string } => {
    const hit = cache.get(t);
    if (hit !== undefined) return hit;
    const planets = Object.fromEntries(
      SEVEN_GRAHAS.map((g) => {
        const s = ctx.sampler.at(g, t);
        return [g, { lon: s.lon, speed: s.speed }];
      }),
    ) as Planets;
    const r = at(julianDayUt(t), planets, ctx.sampler.at('Lagna', t).lon, ctx.profile, []);
    if (!r.ok) throw new SampleError(r.diagnostics);
    const i = r.value.input;
    const s = {
      sb: r.value.shadbala,
      phase: `${String(i.sunrise)}|${String(horaIndex(i))}|${String(tribhagaIndex(i))}`,
    };
    cache.set(t, s);
    return s;
  };
  return SEVEN_GRAHAS.map((g): FactField => ({
    id: shadbalaMinimumFieldId(g),
    kind: 'shadbala-minimum',
    point: g,
    stepSec: 1800,
    sample: (t) => t,
    key: (t) => (sample(t).sb[g].meetsMinimum ? 1 : 0),
    excludes: (a, b) => b - a <= 1 || sample(a).phase === sample(b).phase,
    label: (k) => (k === 1 ? 'meets its Shadbala minimum' : 'below its Shadbala minimum'),
  }));
}

/**
 * Shadbala and Ashtakavarga (M5), only when the birth time is known (both need the lagna).
 * Segments follow the D1 sign crossings (a graha's or the lagna's: Ashtakavarga changes only
 * there) and the crossings of each graha's Shadbala minimum (shadbalaMinimumFields), so a
 * window in which a graha's `meetsMinimum` flips is split there and reported as segmented.
 * Shadbala is evaluated at each segment's representative instant (for an exact time, the
 * stated instant).
 */
export function strengthExtension(w: PlaceWindow): FactsExtension<StrengthValue> {
  const evaluateAt = shadbalaEvaluator(w);
  return {
    id: 'strength',
    fields: (ctx) => shadbalaMinimumFields(w, ctx),
    dependsOn: (id) =>
      id.endsWith('.sign') || (id.startsWith('strength.') && id.endsWith('.minimum')),
    evaluate: (at) => {
      const lf = at.chart.lagnaFrame?.[0].value;
      if (lf === undefined)
        return failAll([
          { code: 'INVALID_INPUT', severity: 'error', message: 'strength needs the lagna' },
        ]);
      const warnings: Diagnostic[] = [];
      const pos = (g: StrengthGraha): { lon: number; speed: number } => {
        const p = at.chart.planets[g][0].value;
        return { lon: p.lon, speed: p.speed };
      };
      const planets = Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, pos(g)])) as Planets;
      const sb = evaluateAt(at.jdUt, planets, lf.lagna.lon, at.profile, warnings);
      if (!sb.ok) return sb;
      const signs = Object.fromEntries([
        ...SEVEN_GRAHAS.map((g) => [g, at.chart.planets[g][0].value.sign]),
        ['Lagna', lf.lagna.sign],
      ]) as Record<AshtakavargaContributor, SignIndex>;
      return {
        ok: true,
        value: { shadbala: sb.value.shadbala, ashtakavarga: ashtakavarga(signs) },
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
