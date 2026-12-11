/**
 * The `north-indian@1` convention profile (plan section 4, ADR 3).
 *
 * Every convention that differs between traditions lives here, and the chart,
 * varga and dasha code reads it: there are no `if (north)` branches. Tables
 * that all Parashari traditions share (sign lords, exaltation signs,
 * moolatrikona, natural friendships) live in chart/tables.ts.
 */
import type { Graha, HouseNumber } from '../contracts.js';

/** Graha drishti offsets, counted inclusively from the aspecting sign (7 = the 7th sign). */
export type AspectKind = 3 | 4 | 5 | 7 | 8 | 9 | 10;

export interface CombustionOrb {
  /** Degrees from the Sun when the planet is direct. */
  readonly direct: number;
  /** Degrees from the Sun when the planet is retrograde. */
  readonly retrograde: number;
}

/**
 * Ayanamsas a caller may choose instead of the default Lahiri, with their swe_set_sid_mode
 * values. Only ones the built-in Moshier ephemeris computes without a fixed-star file.
 */
export const AYANAMSAS = {
  lahiri: 1, // SE_SIDM_LAHIRI (Chitrapaksha), the profile default
  raman: 3, // SE_SIDM_RAMAN
  krishnamurti: 5, // SE_SIDM_KRISHNAMURTI (KP)
  yukteshwar: 7, // SE_SIDM_YUKTESHWAR
} as const;
export type AyanamsaName = keyof typeof AYANAMSAS;

export interface ConventionProfile {
  readonly id: 'north-indian@1';
  /** seSidMode is passed to every sidereal Swiss Ephemeris call (chart, uncertainty sampler, panchang). */
  readonly ayanamsa: { readonly name: AyanamsaName; readonly seSidMode: number };
  /** Rahu = mean node unless the caller asks for the true node. Ketu = Rahu + 180. */
  readonly node: { readonly default: 'mean' | 'true' };
  /**
   * Houses for judgement: whole-sign from the lagna sign. FIXED, not configurable: the code
   * (chart/positions.ts housesEx 'W', zodiac.houseFrom) implements only whole-sign and does not
   * read this field; it documents the convention.
   */
  readonly houses: 'whole-sign';
  /** Mangal dosha houses, counted separately from lagna, Moon and Venus. Read by match/mangal.ts. */
  readonly mangalHouses: readonly HouseNumber[];
  readonly dasha: {
    readonly system: 'vimshottari';
    /** Length of one Vimshottari year in days. */
    readonly yearDays: number;
    /** Dasha boundaries are computed on the UTC (JD UT) axis, never in naive local time. */
    readonly arithmetic: 'utc';
  };
  /** Node exaltation signs (contested; debilitation is the 7th from it). Sign index. */
  readonly nodeExaltation: { readonly Rahu: number; readonly Ketu: number };
  /** Combustion orbs from the Sun. Grahas without an entry are never combust. */
  readonly combustion: Readonly<Partial<Record<Graha, CombustionOrb>>>;
  /** Full graha drishti per graha (BPHS 26.3-4; nodes editorial, see docs/handoff/M2a.md). */
  readonly grahaDrishti: Readonly<Record<Graha, readonly AspectKind[]>>;
  /** Facts whose margin is under this many birth-time minutes are flagged time-sensitive. */
  readonly timeSensitiveMinutes: number;
  /** |speed| below this (deg/day) flags a planet as stationary (V1-SPD: 1 arc-minute/day). */
  readonly stationDegPerDay: number;
  /**
   * Sunrise definition for the vara (sunrise-to-sunrise day) and Panchang.sunriseUtc.
   * Sea level, no local horizon; refraction uses standard pressure and temperature.
   * The default (upper limb, refracted) is the common modern drik convention and the USNO
   * definition; it is NOT yet validated against a published North Indian panchang (plan 17).
   */
  readonly sunrise: { readonly disc: 'upper-limb' | 'centre'; readonly refraction: boolean };
  /**
   * When the Moon counts as kshina (waning), hence malefic (BPHS 3.11). Editorial: the verse
   * says only "kshinendu"; we read it as the krishna paksha (tithi 16..30).
   */
  readonly waningMoon: 'krishna-paksha';
  /** Shadbala variant (docs/adr/0013-shadbala-variant.md): B.V. Raman's reading of BPHS 27. */
  readonly shadbala: { readonly variant: 'raman-bphs@1' };
  /** Ashtakoota exceptions applied (ids in match/exceptions.ts); each is a cited finding. */
  readonly kootaExceptions: readonly string[];
}

export const NORTH_INDIAN_V1: ConventionProfile = {
  id: 'north-indian@1',
  ayanamsa: { name: 'lahiri', seSidMode: 1 },
  node: { default: 'mean' },
  houses: 'whole-sign',
  mangalHouses: [1, 4, 7, 8, 12],
  dasha: { system: 'vimshottari', yearDays: 365.25, arithmetic: 'utc' },
  // reference/python/horoscope/chart.py EXALT: Rahu in Taurus, Ketu in Scorpio.
  nodeExaltation: { Rahu: 1, Ketu: 7 },
  // reference/python/horoscope/chart.py COMBUST_ORBS (direct, retrograde).
  combustion: {
    Moon: { direct: 12, retrograde: 12 },
    Mars: { direct: 17, retrograde: 17 },
    Mercury: { direct: 14, retrograde: 12 },
    Jupiter: { direct: 11, retrograde: 11 },
    Venus: { direct: 10, retrograde: 8 },
    Saturn: { direct: 15, retrograde: 15 },
  },
  grahaDrishti: {
    Sun: [7],
    Moon: [7],
    Mars: [4, 7, 8],
    Mercury: [7],
    Jupiter: [5, 7, 9],
    Venus: [7],
    Saturn: [3, 7, 10],
    // Editorial: BPHS 26.4 gives "all" the 7th; no verse on node aspects was found in the e-text.
    Rahu: [7],
    Ketu: [7],
  },
  timeSensitiveMinutes: 5,
  stationDegPerDay: 1 / 60,
  sunrise: { disc: 'upper-limb', refraction: true },
  waningMoon: 'krishna-paksha',
  shadbala: { variant: 'raman-bphs@1' },
  // Muhurta Chintamani 6.32-35 (docs/handoff/M2b.md section 3).
  kootaExceptions: [
    'mc6.32-bhakoot-same-lord',
    'mc6.32-bhakoot-friendly-lords',
    'mc6.32-bhakoot-navamsa-lords', // located; reported as unevaluated until M5
    'mc6.32-vashya-tara',
    'mc6.33-gana-friendly-lords',
    'mc6.33-gana-friendly-navamsa-lords',
    'mc6.33-maitri-good-bhakoot',
    'mc6.35-same-rashi-different-nakshatra',
    'mc6.35-same-nakshatra-different-rashi',
    'mc6.35-same-nakshatra-different-pada',
  ],
};

/**
 * The profile with another ayanamsa. Every rule stays the same; only the sidereal zodiac moves.
 * Provenance records the ayanamsa, so facts computed this way are never mistaken for Lahiri.
 */
export function withAyanamsa(profile: ConventionProfile, name: AyanamsaName): ConventionProfile {
  if (profile.ayanamsa.name === name) return profile;
  return { ...profile, ayanamsa: { name, seSidMode: AYANAMSAS[name] } };
}
