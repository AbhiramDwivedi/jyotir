/**
 * Swiss Ephemeris constants, values copied from swephexp.h of tag v2.10.03.
 * Only the constants the wrapper and its callers need.
 */

/** Body ids (SE_SUN .. SE_TRUE_NODE). */
export const Body = {
  SUN: 0,
  MOON: 1,
  MERCURY: 2,
  VENUS: 3,
  MARS: 4,
  JUPITER: 5,
  SATURN: 6,
  MEAN_NODE: 10,
  TRUE_NODE: 11,
} as const;
export type BodyId = (typeof Body)[keyof typeof Body];

/** Calculation flags (SEFLG_*). */
export const SEFLG_JPLEPH = 1;
export const SEFLG_SWIEPH = 2;
export const SEFLG_MOSEPH = 4;
export const SEFLG_SPEED = 256;
export const SEFLG_SIDEREAL = 64 * 1024;
/** Mask of the ephemeris-selection bits (sweph.h SEFLG_EPHMASK). */
export const SEFLG_EPHMASK = SEFLG_JPLEPH | SEFLG_SWIEPH | SEFLG_MOSEPH;

/** Sidereal mode: Lahiri (Chitrapaksha). */
export const SE_SIDM_LAHIRI = 1;
/** Sidereal mode: B.V. Raman (not a project convention; used to test the sid-mode wiring). */
export const SE_SIDM_RAMAN = 3;

/** Calendar flags for swe_julday / swe_revjul. */
export const SE_JUL_CAL = 0;
export const SE_GREG_CAL = 1;

/** swe_rise_trans event selectors and modifier bits. */
export const SE_CALC_RISE = 1;
export const SE_CALC_SET = 2;
export const SE_CALC_MTRANSIT = 4;
export const SE_CALC_ITRANSIT = 8;
export const SE_BIT_DISC_CENTER = 256;
export const SE_BIT_DISC_BOTTOM = 8192;
export const SE_BIT_GEOCTR_NO_ECL_LAT = 128;
export const SE_BIT_NO_REFRACTION = 512;
export const SE_BIT_CIVIL_TWILIGHT = 1024;
export const SE_BIT_NAUTIC_TWILIGHT = 2048;
export const SE_BIT_ASTRO_TWILIGHT = 4096;
export const SE_BIT_FIXED_DISC_SIZE = 16384;
export const SE_BIT_HINDU_RISING =
  SE_BIT_DISC_CENTER | SE_BIT_NO_REFRACTION | SE_BIT_GEOCTR_NO_ECL_LAT;

/** Return codes. */
export const OK = 0;
export const ERR = -1;

/** The SE version this package is built from (swephexp.h / sweph.h SE_VERSION). */
export const SE_VERSION = '2.10.03';
