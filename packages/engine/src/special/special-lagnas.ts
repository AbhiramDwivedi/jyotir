/**
 * Bhava, Hora and Ghati lagna, BPHS 5.1-8 (Santhanam numbering: chapter 5, "Special
 * Ascendants"; chapter 4 there describes the signs).
 *
 * Checked against the Sanskrit e-text at enjoylearningsanskrit.com (parashara/chapter-5) and
 * against Santhanam's notes (vol. 1, pp. 63-65, archive.org item BPHSEnglish) in November 2026:
 * - 5.2-3: from sunrise to birth, one sign per 5 ghatis. Divide the ishta ghatis by 5 and add
 *   the signs and degrees to the Sun "audayike", at sunrise.
 * - 5.4-5: one sign per 2 1/2 ghatis. Double the ghatis, divide by 5, add to the sunrise Sun.
 * - 5.6-8: one sign per ghati, with the degrees equal to half the palas (vighatis). Add to the
 *   sunrise Sun.
 * A ghati is 24 minutes of clock time, 1/60 of a civil day (ADR 0018).
 */
import { norm } from '../chart/zodiac.js';

/** Sidereal longitudes in degrees, 0 <= lon < 360. */
export interface SpecialLagnas {
  readonly bhava: number;
  readonly hora: number;
  readonly ghati: number;
  /** Ghatis from sunrise to birth (the ishta kala). */
  readonly ishtaGhatis: number;
}

/**
 * The special lagnas. `sunrise` is the sunrise starting the birth's vara day (JD UT), and
 * `sunLonAtSunrise` the Sun's sidereal longitude at that sunrise, as BPHS 5.3, 5.5 and 5.8 say.
 */
export function specialLagnas(
  t: { readonly jdUt: number; readonly sunrise: number },
  sunLonAtSunrise: number,
): SpecialLagnas {
  const ishtaGhatis = (t.jdUt - t.sunrise) * 60;
  return {
    bhava: norm(sunLonAtSunrise + (ishtaGhatis / 5) * 30),
    hora: norm(sunLonAtSunrise + (ishtaGhatis / 2.5) * 30),
    ghati: norm(sunLonAtSunrise + ishtaGhatis * 30),
    ishtaGhatis,
  };
}
