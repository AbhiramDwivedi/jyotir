/**
 * Gulika and Mandi.
 *
 * Gulika, BPHS 3.66-70 (Santhanam numbering), checked against the Sanskrit e-text at
 * enjoylearningsanskrit.com (parashara/chapter-3) and Santhanam's notes (vol. 1, pp. 45-46 and
 * 53-56) in November 2026:
 * - 3.66-67: divide the day (sunrise to sunset) into eight equal parts and give them in turn to
 *   the weekday lords, starting with the lord of the day. The eighth part has no lord. Saturn's
 *   part is Gulika.
 * - 3.67-68: divide the night (sunset to the next sunrise) the same way, starting with the
 *   fifth lord counted from the lord of the day.
 * - 3.70: the lagna rising at Gulika's time, for the place of birth, is Gulika. The verse does
 *   not say which instant of the part. Santhanam reads it as the start of Saturn's part, and his
 *   worked example (notes to 4.25-30, Gulika 208 deg 32' 06") is cast for that start. We follow
 *   him (ADR 0018).
 *
 * Mandi. BPHS gives no separate rule for Mandi; the e-text's chapter 3 has no ghati table. The
 * rule used here is the one of the later Kerala tradition, as reported by M. Ramakrishna Bhat,
 * "Fundamentals of Astrology" (pp. 29 and 104, cited from the Wikipedia article "Upagraha"; not
 * checked against the book or a Sanskrit verse). On a 30-ghati day Mandi rises at the end of
 * 26, 22, 18, 14, 10, 6 and 2 ghatis after sunrise for Sunday to Saturday. At night, on a
 * 30-ghati night, it rises at 10, 6, 2, 26, 22, 18 and 14 ghatis after sunset. When the day or
 * night is not 30 ghatis, the ghatis scale with its length.
 */
import type { Diagnostic } from '../contracts.js';
import type { DayTimes } from '../strength/shadbala.js';

/** The sidereal ascendant (degrees) at an instant, for the birth place. The integrator passes swe. */
export type AscendantAt = (
  jdUt: number,
) =>
  | { readonly ok: true; readonly value: number }
  | { readonly ok: false; readonly diagnostics: readonly Diagnostic[] };

export interface UpagrahaPoint {
  /** Sidereal longitude in degrees: the ascendant at `jdUt`. */
  readonly lon: number;
  /** The instant the point is cast for (JD UT). */
  readonly jdUt: number;
}

export interface GulikaMandi {
  readonly gulika: UpagrahaPoint;
  readonly mandi: UpagrahaPoint;
  /** True when the birth is between sunset and the next sunrise. */
  readonly night: boolean;
}

const SATURN = 6;
/** Mandi's ghatis from sunrise (day) or sunset (night) on a 30-ghati day or night, Sunday first. */
const MANDI_DAY_GHATIS = [26, 22, 18, 14, 10, 6, 2] as const;
const MANDI_NIGHT_GHATIS = [10, 6, 2, 26, 22, 18, 14] as const;

/** Start and end (JD UT) of the part of the day or night that a weekday lord rules, BPHS 3.66-68. */
export function lordPart(
  t: DayTimes,
  weekday: number,
  lord: number,
): { readonly start: number; readonly end: number; readonly night: boolean } {
  const night = t.jdUt >= t.sunset;
  const [a, b] = night ? [t.sunset, t.nextSunrise] : [t.sunrise, t.sunset];
  const first = night ? (weekday + 4) % 7 : weekday;
  const k = (((lord - first) % 7) + 7) % 7;
  const len = (b - a) / 8;
  return { start: a + k * len, end: a + (k + 1) * len, night };
}

/**
 * Gulika and Mandi. `t` holds the birth instant, the sunrise starting its vara day, that day's
 * sunset and the next sunrise. `weekday` is the vara (0 = Sunday), counted sunrise to sunrise, so
 * a birth before sunrise belongs to the previous weekday's night.
 */
export function gulikaMandi(
  t: DayTimes,
  weekday: number,
  ascendantAt: AscendantAt,
): { ok: true; value: GulikaMandi } | { ok: false; diagnostics: readonly Diagnostic[] } {
  const part = lordPart(t, weekday, SATURN);
  const [a, b] = part.night ? [t.sunset, t.nextSunrise] : [t.sunrise, t.sunset];
  const ghatis = (part.night ? MANDI_NIGHT_GHATIS : MANDI_DAY_GHATIS)[weekday] ?? 0;
  const mandiJd = a + (ghatis / 30) * (b - a);
  const g = ascendantAt(part.start);
  if (!g.ok) return g;
  const m = ascendantAt(mandiJd);
  if (!m.ok) return m;
  return {
    ok: true,
    value: {
      gulika: { lon: g.value, jdUt: part.start },
      mandi: { lon: m.value, jdUt: mandiJd },
      night: part.night,
    },
  };
}
