/**
 * Motion bounds used to prove that a bracket of the birth-time window holds no
 * boundary crossing (see scan.ts). Measured with swe-wasm (Moshier, Lahiri
 * sidereal) over 1800-01-01 .. 2101-01-01: speeds at 1-day steps (Moon and
 * true node at 1-hour steps), acceleration as the largest speed difference
 * between consecutive samples. The bounds add a safety factor of 1.5-3 to the
 * measured maxima. docs/handoff/M2c.md section 3 has the measured table.
 */
import type { Graha } from '../contracts.js';

export interface MotionBound {
  /** Upper bound of |longitude speed|, deg/day. */
  readonly vmax: number;
  /** Upper bound of |d speed / dt|, deg/day^2. */
  readonly amax: number;
}

/** Keys are the bodies sampled; Ketu moves with Rahu. */
export type SampledBody = Exclude<Graha, 'Ketu'>;

export const MEAN_NODE_BOUND: MotionBound = { vmax: 0.06, amax: 0.001 }; // measured 0.05299, ~0
export const TRUE_NODE_BOUND: MotionBound = { vmax: 0.5, amax: 0.2 }; // measured 0.2555, 0.0629

export const BODY_BOUNDS: Readonly<Record<Exclude<SampledBody, 'Rahu'>, MotionBound>> = {
  Sun: { vmax: 1.1, amax: 0.002 }, // measured 1.0198, 0.00066
  Moon: { vmax: 16, amax: 0.8 }, // measured 15.395 (minimum 11.76: never retrograde), 0.516
  Mars: { vmax: 0.9, amax: 0.03 }, // measured 0.7913, 0.0152
  Mercury: { vmax: 2.5, amax: 0.3 }, // measured 2.2027, 0.1984
  Jupiter: { vmax: 0.3, amax: 0.01 }, // measured 0.2424, 0.0044
  Venus: { vmax: 1.4, amax: 0.08 }, // measured 1.2594, 0.0424
  Saturn: { vmax: 0.15, amax: 0.05 }, // measured 0.1306, 0.0258
};

export function bodyBound(body: SampledBody, node: 'mean' | 'true'): MotionBound {
  if (body === 'Rahu') return node === 'true' ? TRUE_NODE_BOUND : MEAN_NODE_BOUND;
  return BODY_BOUNDS[body];
}

/**
 * Largest ascendant rate ('W' houses' ascendant, deg per minute of time) seen
 * at each latitude, over four sidereal days at 15-second steps at four epochs
 * (1800, 1900, 2000, 2100). The rate peaks where the signs of short ascension
 * rise and grows without limit towards the polar circle (66.56 deg).
 */
const ASC_RATE_TABLE: readonly (readonly [number, number])[] = [
  [10, 0.2959],
  [20, 0.3246],
  [30, 0.3647],
  [40, 0.4299],
  [45, 0.483],
  [50, 0.5663],
  [55, 0.7192],
  [58, 0.8953],
  [60, 1.1017],
  [62, 1.4892],
  [64, 2.4868],
  [65, 3.9607],
  [66, 10.9631],
];

/** Beyond this |latitude| no bound is claimed; the scan then runs on a budget (POLAR_ASC_RATE). */
export const ASC_BOUND_MAX_LAT = 66;
const POLAR_ASC_RATE = 60; // deg/min, a working value only

/**
 * Upper bound of the ascendant rate in deg/day at a latitude: 1.5 times the
 * measured maximum at the next tabulated latitude at or above |lat| (the rate
 * increases monotonically with |lat|).
 */
export function lagnaVmax(lat: number): number {
  const a = Math.abs(lat);
  const row = ASC_RATE_TABLE.find(([l]) => a <= l);
  const perMin = row === undefined ? POLAR_ASC_RATE : 1.5 * row[1];
  return perMin * 1440;
}
