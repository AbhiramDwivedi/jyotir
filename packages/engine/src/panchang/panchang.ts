/**
 * Basic panchang at one instant (plan R-12): tithi, paksha, vara, nakshatra, yoga, karana and
 * the sunrise that starts the vara. Pure apart from the Swiss Ephemeris handle.
 *
 * - Tithi: the Moon-Sun elongation in units of 12 deg (index 1..30). The ayanamsa cancels in
 *   the difference, so it is sidereal/tropical independent.
 * - Karana: the elongation in units of 6 deg (half-tithi 1..60), mapped by karanaOf().
 * - Yoga: the sum of the SIDEREAL Sun and Moon longitudes in units of 13 deg 20' (index 0..26).
 * - Nakshatra: the sidereal Moon, as the chart facts compute it.
 * - Vara: the weekday of the most recent sunrise at or before the instant, so a birth before
 *   local sunrise belongs to the previous weekday. The weekday is that of the sunrise's local
 *   mean time date (longitude/15 h), which needs no time zone.
 * - Sunrise: swe_rise_trans at sea level with the profile's definition (disc, refraction).
 *
 * End times are found by Newton iteration on the angle using the ephemeris speeds.
 */
import {
  Body,
  SE_BIT_DISC_CENTER,
  SE_BIT_NO_REFRACTION,
  SE_CALC_RISE,
  SE_CALC_SET,
  type Swe,
} from '@jyotir/swe-wasm';
import type { Diagnostic, IsoUtc, NonEmpty, Panchang, Result, Vara } from '../contracts.js';
import { jdToIsoUtc } from '../chart/instant.js';
import { toDiagnostics } from '../chart/positions.js';
import { nakshatra, norm } from '../chart/zodiac.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import { TITHI_NAMES, VARAS, YOGA_NAMES, karanaOf } from './tables.js';

export interface PanchangInput {
  readonly jdUt: number;
  /** North positive, degrees. */
  readonly lat: number;
  /** East positive, degrees. */
  readonly lon: number;
}

/** contracts.ts Panchang plus names and the sunset of the vara day. */
export interface BirthPanchang extends Panchang {
  readonly tithiName: (typeof TITHI_NAMES)[number];
  readonly yogaName: (typeof YOGA_NAMES)[number];
  /** First sunset after the vara's sunrise (same definition). */
  readonly sunsetUtc: IsoUtc;
  /** The next sunrise, which ends the vara day. */
  readonly nextSunriseUtc: IsoUtc;
}

const TITHI_SPAN = 12;
const HALF_TITHI_SPAN = 6;
/** Standard atmosphere for refraction, as the V1 USNO sunrise test uses. */
const ATPRESS = 1013.25;
const ATTEMP = 15;

type Step<T> = { ok: true; value: T } | { ok: false; diagnostics: Diagnostic[] };

const fail = <T>(ds: readonly Diagnostic[]): Result<T> => ({
  ok: false,
  diagnostics: ds as NonEmpty<Diagnostic>,
});

interface SunMoon {
  readonly sun: number;
  readonly moon: number;
  readonly sunSpeed: number;
  readonly moonSpeed: number;
}

function sunMoon(swe: Swe, jdUt: number, sidMode: number, warnings: Diagnostic[]): Step<SunMoon> {
  const s = swe.calcUt(jdUt, Body.SUN, { sidereal: true, sidMode });
  if (!s.ok) return { ok: false, diagnostics: toDiagnostics(s.diagnostics) };
  const m = swe.calcUt(jdUt, Body.MOON, { sidereal: true, sidMode });
  if (!m.ok) return { ok: false, diagnostics: toDiagnostics(m.diagnostics) };
  warnings.push(...toDiagnostics(s.diagnostics), ...toDiagnostics(m.diagnostics));
  return {
    ok: true,
    value: {
      sun: norm(s.value.lon),
      moon: norm(m.value.lon),
      sunSpeed: s.value.lonSpeed,
      moonSpeed: m.value.lonSpeed,
    },
  };
}

/** Angle functions of the Sun and Moon whose boundaries the panchang counts. */
const ANGLES = {
  elongation: (p: SunMoon) => ({ angle: norm(p.moon - p.sun), rate: p.moonSpeed - p.sunSpeed }),
  sum: (p: SunMoon) => ({ angle: norm(p.moon + p.sun), rate: p.moonSpeed + p.sunSpeed }),
  moon: (p: SunMoon) => ({ angle: p.moon, rate: p.moonSpeed }),
} as const;

/**
 * First instant after jd0 at which the angle reaches `boundary` (the upper edge of the current
 * division, taken from the same index the fact reports, so the two always agree).
 */
function nextBoundary(
  swe: Swe,
  jd0: number,
  boundary: number,
  which: keyof typeof ANGLES,
  sidMode: number,
  warnings: Diagnostic[],
): Step<number> {
  const target = norm(boundary);
  let jd = jd0;
  for (let i = 0; i < 30; i++) {
    const p = sunMoon(swe, jd, sidMode, warnings);
    if (!p.ok) return p;
    const { angle, rate } = ANGLES[which](p.value);
    const d = norm(target - angle + 180) - 180;
    // One ulp of a JD near 2.4e6 is ~4e-10 day; stop once the step is under ~1 ms.
    const step = d / rate;
    jd += step;
    if (Math.abs(step) < 1e-8) return { ok: true, value: jd };
  }
  return {
    ok: false,
    diagnostics: [
      {
        code: 'SE_ERROR',
        severity: 'error',
        message: `panchang: ${which} boundary search did not converge`,
      },
    ],
  };
}

/** Sunrise/sunset flags from the profile definition. */
export function sunriseFlags(profile: ConventionProfile, event: 'rise' | 'set'): number {
  let rsmi = event === 'rise' ? SE_CALC_RISE : SE_CALC_SET;
  if (profile.sunrise.disc === 'centre') rsmi |= SE_BIT_DISC_CENTER;
  if (!profile.sunrise.refraction) rsmi |= SE_BIT_NO_REFRACTION;
  return rsmi;
}

export function sunriseDefinition(profile: ConventionProfile): Panchang['sunriseDefinition'] {
  const disc = profile.sunrise.disc === 'centre' ? 'centre' : 'upper-limb';
  return `${disc}-${profile.sunrise.refraction ? 'refracted' : 'geometric'}`;
}

/** Next sunrise or sunset strictly after jdUt at sea level. */
export function nextSunEvent(
  swe: Swe,
  jdUt: number,
  geo: { readonly lat: number; readonly lon: number },
  event: 'rise' | 'set',
  profile: ConventionProfile,
  warnings: Diagnostic[],
): Step<number> {
  const r = swe.riseTrans(
    jdUt,
    Body.SUN,
    { lon: geo.lon, lat: geo.lat, alt: 0 },
    { rsmi: sunriseFlags(profile, event), atpress: ATPRESS, attemp: ATTEMP },
  );
  if (!r.ok) return { ok: false, diagnostics: toDiagnostics(r.diagnostics) };
  warnings.push(...toDiagnostics(r.diagnostics));
  if (r.value.kind === 'circumpolar') {
    return {
      ok: false,
      diagnostics: [
        {
          code: 'HIGH_LATITUDE',
          severity: 'error',
          message: `no sun${event} within a day (polar day or night): vara and sunrise undefined`,
          path: '/lat',
        },
      ],
    };
  }
  return { ok: true, value: r.value.jdUt };
}

/** Weekday (0 = Sunday) of the local mean time calendar date of an instant. */
export function lmtWeekday(jdUt: number, lonDeg: number): number {
  return ((Math.floor(jdUt + 1.5 + lonDeg / 360) % 7) + 7) % 7;
}

/** The most recent sunrise at or before jdUt (the start of its vara day) and the next one. */
export function varaSunrise(
  swe: Swe,
  jdUt: number,
  geo: { readonly lat: number; readonly lon: number },
  profile: ConventionProfile,
  warnings: Diagnostic[],
): Step<{ rise: number; nextRise: number }> {
  // riseTrans finds the next event after its start. Start 1.5 days back and step forward.
  let r = nextSunEvent(swe, jdUt - 1.5, geo, 'rise', profile, warnings);
  if (!r.ok) return r;
  let rise = r.value;
  for (let i = 0; i < 4; i++) {
    r = nextSunEvent(swe, rise + 1e-4, geo, 'rise', profile, warnings);
    if (!r.ok) return r;
    if (r.value > jdUt) return { ok: true, value: { rise, nextRise: r.value } };
    rise = r.value;
  }
  return {
    ok: false,
    diagnostics: [{ code: 'SE_ERROR', severity: 'error', message: 'sunrise search failed' }],
  };
}

export function computePanchang(
  input: PanchangInput,
  profile: ConventionProfile,
  swe: Swe,
): Result<BirthPanchang> {
  const { jdUt, lat, lon } = input;
  if (!Number.isFinite(jdUt))
    return fail([
      { code: 'INVALID_INPUT', severity: 'error', message: 'jdUt is not finite', path: '/jdUt' },
    ]);
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180))
    return fail([
      { code: 'INVALID_INPUT', severity: 'error', message: 'lat/lon out of range', path: '/lat' },
    ]);
  const warnings: Diagnostic[] = [];
  const p = sunMoon(swe, jdUt, profile.ayanamsa.seSidMode, warnings);
  if (!p.ok) return fail(p.diagnostics);
  const { angle: elong } = ANGLES.elongation(p.value);
  const { angle: sum } = ANGLES.sum(p.value);

  const halfTithi = Math.min(Math.floor(elong / HALF_TITHI_SPAN), 59) + 1;
  const tithiIndex = Math.floor((halfTithi - 1) / 2) + 1;
  // Units of 13 deg 20' via x*3/40, as zodiac.ts does for padas, so exact multiples don't drop.
  const yogaIndex = Math.min(Math.floor((sum * 3) / 40), 26);
  const nak = nakshatra(p.value.moon).index;

  const tithiEnd = nextBoundary(
    swe,
    jdUt,
    tithiIndex * TITHI_SPAN,
    'elongation',
    profile.ayanamsa.seSidMode,
    warnings,
  );
  if (!tithiEnd.ok) return fail(tithiEnd.diagnostics);
  const karanaEnd = nextBoundary(
    swe,
    jdUt,
    halfTithi * HALF_TITHI_SPAN,
    'elongation',
    profile.ayanamsa.seSidMode,
    warnings,
  );
  if (!karanaEnd.ok) return fail(karanaEnd.diagnostics);
  const yogaEnd = nextBoundary(
    swe,
    jdUt,
    ((yogaIndex + 1) * 40) / 3,
    'sum',
    profile.ayanamsa.seSidMode,
    warnings,
  );
  if (!yogaEnd.ok) return fail(yogaEnd.diagnostics);
  const nakEnd = nextBoundary(
    swe,
    jdUt,
    ((nak + 1) * 40) / 3,
    'moon',
    profile.ayanamsa.seSidMode,
    warnings,
  );
  if (!nakEnd.ok) return fail(nakEnd.diagnostics);

  const geo = { lat, lon };
  const day = varaSunrise(swe, jdUt, geo, profile, warnings);
  if (!day.ok) return fail(day.diagnostics);
  const set = nextSunEvent(swe, day.value.rise, geo, 'set', profile, warnings);
  if (!set.ok) return fail(set.diagnostics);

  const vara: Vara = VARAS[lmtWeekday(day.value.rise, lon)] ?? 'Sunday';
  const value: BirthPanchang = {
    tithi: {
      index: tithiIndex,
      paksha: tithiIndex <= 15 ? 'shukla' : 'krishna',
      endsUtc: jdToIsoUtc(tithiEnd.value),
    },
    tithiName: TITHI_NAMES[tithiIndex] ?? '',
    vara,
    nakshatra: { index: nak, endsUtc: jdToIsoUtc(nakEnd.value) },
    yoga: { index: yogaIndex, endsUtc: jdToIsoUtc(yogaEnd.value) },
    yogaName: YOGA_NAMES[yogaIndex] ?? 'Vishkambha',
    karana: { ...karanaOf(halfTithi), endsUtc: jdToIsoUtc(karanaEnd.value) },
    sunriseUtc: jdToIsoUtc(day.value.rise),
    sunriseDefinition: sunriseDefinition(profile),
    sunsetUtc: jdToIsoUtc(set.value),
    nextSunriseUtc: jdToIsoUtc(day.value.nextRise),
  };
  return { ok: true, value, diagnostics: warnings };
}
