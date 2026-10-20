/** Combustion and retrogression, as reference/python/horoscope/chart.py compute_chart. */
import type { Graha } from '../contracts.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import { pyMod } from './pymath.js';
import { isNode } from './tables.js';

/** Nodes are always retrograde; any other graha is retrograde when its longitude speed is negative. */
export function isRetrograde(graha: Graha, speed: number): boolean {
  return isNode(graha) || speed < 0;
}

/** Angular separation in [0, 180]. */
export function separation(a: number, b: number): number {
  return Math.abs(pyMod(a - b + 180, 360) - 180);
}

/**
 * Combust when the separation from the Sun is strictly under the profile orb
 * (the retrograde orb when retrograde). Grahas without an orb (Sun, nodes) never are.
 */
export function isCombust(
  graha: Graha,
  lon: number,
  sunLon: number,
  retro: boolean,
  profile: ConventionProfile,
): boolean {
  const orb = profile.combustion[graha];
  if (orb === undefined) return false;
  return separation(lon, sunLon) < (retro ? orb.retrograde : orb.direct);
}
