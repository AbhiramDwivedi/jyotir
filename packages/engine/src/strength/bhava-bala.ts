/**
 * Bhava bala, the strength of the twelve bhavas (BPHS 27.26-31, Santhanam numbering), in the
 * form B.V. Raman sets out in "Graha and Bhava Balas", ch. IX (arts. 124-133, example 59). The
 * choices this module makes are recorded in docs/adr/0019-bhava-bala.md. All values are virupas
 * (60 virupas = 1 rupa).
 *
 * Sources and how each was checked:
 * - BPHS 27.26-31: checked against the Sanskrit e-text at enjoylearningsanskrit.com
 *   (parashara/chapter-27). 27.26-28 give bhava digbala by sign class, 27.28-29 bhava drishti
 *   (a quarter of other grahas' drishti, Mercury's and Jupiter's in full) and the lord's
 *   strength, 27.30 one rupa added for Mercury or Jupiter in the bhava and taken away for
 *   Saturn, Mars or the Sun, and 27.31 a quarter rupa for a sirshodaya bhava by day, an
 *   ubhayodaya bhava at twilight and a prishtodaya bhava by night.
 * - Raman, arts. 125-133 and example 59: checked against a scan of the 1996 printing. Raman
 *   gives the lord, digbala and drishti components only. He does not apply 27.30-31, so this
 *   module keeps them as separate fields beside his sum.
 * - The sirshodaya, prishtodaya and ubhayodaya signs (BPHS 4, the sign descriptions): from
 *   memory, not checked against a source.
 * - Sripati's bhava madhyas (Sripati Paddhati; Raman, "A Manual of Hindu Astrology", art. 88):
 *   from memory, and checked against the twelve madhyas Raman prints for his Standard
 *   Horoscope (example 8), which this computation reproduces to the minute.
 *
 * Pure: the caller passes each graha's Shadbala pinda, the sidereal longitudes, the ascendant,
 * the MC and the birth period. Nothing here recomputes Shadbala.
 */
import type { SignIndex } from '../contracts.js';
import { SIGN_LORDS, type SevenGraha } from '../chart/tables.js';
import { norm, signIndex } from '../chart/zodiac.js';
import { SEVEN_GRAHAS } from './ashtakavarga.js';
import { drikBenefic, drishti } from './shadbala.js';

/** When the birth falls, for BPHS 27.31. */
export type BirthPeriod = 'day' | 'night' | 'twilight';

export interface BhavaBalaInput {
  /** Each graha's Shadbala pinda in virupas (PlanetShadbala.virupas). */
  readonly shadbala: Readonly<Record<SevenGraha, number>>;
  /** Sidereal longitudes (deg) of the seven grahas. */
  readonly planets: Readonly<Record<SevenGraha, number>>;
  /** Sidereal ascendant and MC (deg). */
  readonly ascendant: number;
  readonly mc: number;
  readonly period: BirthPeriod;
}

export interface BhavaStrength {
  /** Bhava number, 1-12, counted from the lagna. */
  readonly bhava: number;
  /** Sripati bhava madhya (sidereal deg). */
  readonly madhya: number;
  readonly sign: SignIndex;
  /** The lord of the madhya's sign. */
  readonly lord: SevenGraha;
  /** Bhavadhipati bala: the lord's Shadbala pinda. */
  readonly adhipati: number;
  /** Bhava digbala, 0-60. */
  readonly dig: number;
  /** Bhava drishti bala, signed. */
  readonly drishti: number;
  /** adhipati + dig + drishti: Raman's total (example 59). */
  readonly raman: number;
  /** BPHS 27.30: +60 for Mercury or Jupiter in the bhava, -60 for Saturn, Mars or the Sun. */
  readonly occupation: number;
  /** BPHS 27.31: +15 when the madhya's sign rises in the way that suits the birth period. */
  readonly rising: number;
  /** raman + occupation + rising, virupas. */
  readonly total: number;
  /** total / 60, rounded to 0.01. */
  readonly rupas: number;
}

export interface BhavaBala {
  readonly period: BirthPeriod;
  /** The twelve bhava strengths, bhava 1 first. */
  readonly bhavas: readonly BhavaStrength[];
}

/**
 * Sripati bhava madhyas: I is the ascendant, X the MC, IV and VII their opposites, and each
 * quadrant is divided into three equal parts. Index 0 is bhava I.
 */
export function bhavaMadhyas(ascendant: number, mc: number): readonly number[] {
  const asc = norm(ascendant);
  const ic = norm(mc + 180);
  const q1 = norm(ic - asc); // I to IV
  const q2 = 180 - q1; // IV to VII
  const out: number[] = [];
  for (let i = 0; i < 12; i++) {
    const half = i >= 6 ? 180 : 0;
    const k = i % 6;
    const lon = k <= 3 ? asc + (k * q1) / 3 : asc + q1 + ((k - 3) * q2) / 3;
    out.push(norm(lon + half));
  }
  return out;
}

/** Sandhi (start) of bhava i: the midpoint between madhyas i-1 and i. */
function sandhi(madhyas: readonly number[], i: number): number {
  const prev = madhyas[(i + 11) % 12] ?? 0;
  const cur = madhyas[i] ?? 0;
  return norm(prev + norm(cur - prev) / 2);
}

/** Index (0-11) of the Sripati bhava that contains a longitude, from sandhi to sandhi. */
export function bhavaOf(madhyas: readonly number[], lon: number): number {
  for (let i = 0; i < 12; i++) {
    const start = sandhi(madhyas, i);
    const end = sandhi(madhyas, (i + 1) % 12);
    if (norm(lon - start) < norm(end - start)) return i;
  }
  return 0;
}

/**
 * The bhava at which a madhya in this sign has no digbala (Raman art. 131; BPHS 27.26-27).
 * Keeta (Scorpio): bhava 1. Chatushpada (Aries, Taurus, Leo, the second half of Sagittarius,
 * the first half of Capricorn): bhava 4. Nara (Gemini, Virgo, Libra, Aquarius, the first half
 * of Sagittarius): bhava 7. Jalachara (Cancer, Pisces, the second half of Capricorn): bhava 10.
 */
export function digbalaZeroBhava(lon: number): number {
  const s = signIndex(lon);
  const firstHalf = norm(lon) - s * 30 < 15;
  if (s === 7) return 1;
  if (s === 0 || s === 1 || s === 4) return 4;
  if (s === 2 || s === 5 || s === 6 || s === 10) return 7;
  if (s === 3 || s === 11) return 10;
  if (s === 8) return firstHalf ? 7 : 4;
  return firstHalf ? 4 : 10; // Capricorn
}

/**
 * Bhava digbala (Raman art. 131): the number of signs from the powerless bhava to this one,
 * counted the short way round (0-6), times 10.
 */
export function bhavaDigbala(bhava: number, madhya: number): number {
  let d = (((digbalaZeroBhava(madhya) - bhava) % 12) + 12) % 12;
  if (d > 6) d = 12 - d;
  return d * 10;
}

/**
 * Bhava drishti bala (BPHS 27.28-29; Raman art. 132). Each graha's drishti on the madhya,
 * special aspects included, as in Shadbala's drik bala. Mercury and Jupiter count in full and
 * as benefics. Of the others a quarter counts, added for Venus and the waxing Moon and taken
 * away for the Sun, Mars, Saturn and the waning Moon.
 */
export function bhavaDrishti(madhya: number, lons: Readonly<Record<SevenGraha, number>>): number {
  const waxing = norm(lons.Moon - lons.Sun) < 180;
  let sum = 0;
  for (const g of SEVEN_GRAHAS) {
    const v = drishti(g, madhya - lons[g]);
    if (g === 'Mercury' || g === 'Jupiter') sum += v;
    else sum += drikBenefic(g, waxing) ? v / 4 : -v / 4;
  }
  return sum;
}

/** How a sign rises (BPHS 4): Pisces both ways; Gemini, Leo, Virgo, Libra, Scorpio and Aquarius head first. */
export function risingClass(sign: SignIndex): 'sirsha' | 'prishtha' | 'ubhaya' {
  if (sign === 11) return 'ubhaya';
  return [2, 4, 5, 6, 7, 10].includes(sign) ? 'sirsha' : 'prishtha';
}

const PERIOD_RISING: Readonly<Record<BirthPeriod, 'sirsha' | 'prishtha' | 'ubhaya'>> = {
  day: 'sirsha',
  twilight: 'ubhaya',
  night: 'prishtha',
};

/** One ghati (24 minutes) in days: the twilight half-width this project uses (ADR 0019). */
export const SANDHYA_DAYS = 24 / 1440;

/**
 * Day, night or twilight for BPHS 27.31. Twilight is within one ghati of sunrise or sunset (a
 * project choice; BPHS does not define it here). All times JD UT; `sunrise` and `sunset` are
 * those of the vara day the birth falls in, and `nextSunrise` the one after.
 */
export function birthPeriod(
  jdUt: number,
  sunrise: number,
  sunset: number,
  nextSunrise: number,
): BirthPeriod {
  const near = (t: number): boolean => Math.abs(jdUt - t) <= SANDHYA_DAYS;
  if (near(sunrise) || near(sunset) || near(nextSunrise)) return 'twilight';
  return jdUt >= sunrise && jdUt < sunset ? 'day' : 'night';
}

const OCCUPATION_PLUS: readonly SevenGraha[] = ['Mercury', 'Jupiter'];
const OCCUPATION_MINUS: readonly SevenGraha[] = ['Saturn', 'Mars', 'Sun'];

/** Bhava bala of all twelve bhavas. */
export function bhavaBala(t: BhavaBalaInput): BhavaBala {
  const madhyas = bhavaMadhyas(t.ascendant, t.mc);
  const occupants: SevenGraha[][] = madhyas.map(() => []);
  for (const g of SEVEN_GRAHAS) occupants[bhavaOf(madhyas, t.planets[g])]?.push(g);
  const bhavas = madhyas.map((madhya, i): BhavaStrength => {
    const sign = signIndex(madhya);
    const lord = SIGN_LORDS[sign] ?? 'Sun';
    const adhipati = t.shadbala[lord];
    const dig = bhavaDigbala(i + 1, madhya);
    const drishtiBala = bhavaDrishti(madhya, t.planets);
    const raman = adhipati + dig + drishtiBala;
    const here = occupants[i] ?? [];
    const occupation =
      (here.some((g) => OCCUPATION_PLUS.includes(g)) ? 60 : 0) -
      (here.some((g) => OCCUPATION_MINUS.includes(g)) ? 60 : 0);
    const rising = risingClass(sign) === PERIOD_RISING[t.period] ? 15 : 0;
    const total = raman + occupation + rising;
    return {
      bhava: i + 1,
      madhya,
      sign,
      lord,
      adhipati,
      dig,
      drishti: drishtiBala,
      raman,
      occupation,
      rising,
      total,
      rupas: Math.round((total / 60) * 100) / 100,
    };
  });
  return { period: t.period, bhavas };
}
