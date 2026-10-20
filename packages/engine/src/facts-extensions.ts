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
import type { Avakhada, Diagnostic, Segmented, TimeSegment } from './contracts.js';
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
