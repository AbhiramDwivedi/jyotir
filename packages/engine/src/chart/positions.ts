/** Sidereal positions from swe-wasm, flag-for-flag as reference/python/horoscope/chart.py. */
import { Body, type BodyId, type Swe, type SweDiagnostic } from '@jyotir/swe-wasm';
import type { Diagnostic, Graha } from '../contracts.js';
import { GRAHAS } from './tables.js';
import { norm } from './zodiac.js';

export interface RawPosition {
  /** Sidereal longitude [0, 360). */
  readonly lon: number;
  /** deg/day. */
  readonly speed: number;
}

export interface RawChart {
  readonly planets: Readonly<Record<Graha, RawPosition>>;
  /** Present iff a lagna was requested. */
  readonly ascendant?: RawPosition;
  readonly seVersion: string;
}

const SWE_IDS: Readonly<Record<Exclude<Graha, 'Rahu' | 'Ketu'>, BodyId>> = {
  Sun: Body.SUN,
  Moon: Body.MOON,
  Mars: Body.MARS,
  Mercury: Body.MERCURY,
  Jupiter: Body.JUPITER,
  Venus: Body.VENUS,
  Saturn: Body.SATURN,
};

/** Half-step (days) for the ascendant's rate by central difference: one minute. */
const ASC_RATE_STEP = 1 / 1440;

export type Raw<T> = { ok: true; value: T } | { ok: false; diagnostics: Diagnostic[] };

/** SE diagnostics -> engine diagnostics (SE_ERROR / SE_WARNING / MOSHIER_NOT_USED / INVALID_INPUT). */
export const toDiagnostics = (ds: readonly SweDiagnostic[]): Diagnostic[] =>
  ds.map((d) => ({ ...d }));

export function computeRaw(
  swe: Swe,
  jdUt: number,
  geo: { readonly lat: number; readonly lon: number } | undefined,
  node: 'mean' | 'true',
  warnings: Diagnostic[],
  /** swe_set_sid_mode value, profile.ayanamsa.seSidMode. */
  sidMode: number,
): Raw<RawChart> {
  const planets = {} as Record<Graha, RawPosition>;
  for (const g of GRAHAS) {
    if (g === 'Rahu' || g === 'Ketu') continue;
    const r = swe.calcUt(jdUt, SWE_IDS[g], { sidereal: true, sidMode });
    if (!r.ok) return { ok: false, diagnostics: toDiagnostics(r.diagnostics) };
    warnings.push(...toDiagnostics(r.diagnostics));
    planets[g] = { lon: norm(r.value.lon), speed: r.value.lonSpeed };
  }
  const n = swe.calcUt(jdUt, node === 'true' ? Body.TRUE_NODE : Body.MEAN_NODE, {
    sidereal: true,
    sidMode,
  });
  if (!n.ok) return { ok: false, diagnostics: toDiagnostics(n.diagnostics) };
  warnings.push(...toDiagnostics(n.diagnostics));
  planets.Rahu = { lon: norm(n.value.lon), speed: n.value.lonSpeed };
  planets.Ketu = { lon: norm(n.value.lon + 180), speed: n.value.lonSpeed };

  const seVersion = swe.version();
  if (geo === undefined) return { ok: true, value: { planets, seVersion } };
  const asc = (jd: number): Raw<number> => {
    const h = swe.housesEx(jd, geo, 'W', { sidereal: true, sidMode });
    return h.ok
      ? { ok: true, value: norm(h.value.ascendant) }
      : { ok: false, diagnostics: toDiagnostics(h.diagnostics) };
  };
  const a0 = asc(jdUt);
  const aMinus = asc(jdUt - ASC_RATE_STEP);
  const aPlus = asc(jdUt + ASC_RATE_STEP);
  if (!a0.ok) return a0;
  if (!aMinus.ok) return aMinus;
  if (!aPlus.ok) return aPlus;
  const delta = norm(aPlus.value - aMinus.value + 180) - 180;
  return {
    ok: true,
    value: { planets, ascendant: { lon: a0.value, speed: delta / (2 * ASC_RATE_STEP) }, seVersion },
  };
}
