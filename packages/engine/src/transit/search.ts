/**
 * Sign ingresses and stations of the transiting grahas (M6b).
 *
 * Every body is sampled on a coarse grid (step per body below). The invariant differs by body.
 *
 * Planets and the mean node: two stations cannot fall inside one step, because each step is far
 * shorter than the body's shortest retrograde or direct run (Mercury's retrograde run is about
 * three weeks; Saturn's about four and a half months; the mean node never turns forward). Where
 * the speed changes sign between two samples, the station is refined (to under 10 minutes) and
 * inserted as a sample, so the longitude is monotonic between consecutive samples. A monotonic
 * stretch moving less than 30 degrees crosses at most one sign boundary, which is then refined to
 * under 20 seconds by safeguarded Newton steps (the speed comes with each position). A station is
 * only refined when it is reported (inside `stationRange`) or when the body could reach a sign
 * boundary within the step (`MAX_SPEED` x step); otherwise no crossing is possible.
 *
 * True node: it can turn forward for any length of time, down to a fraction of a sample, so the
 * station argument does not hold. Instead a step is skipped only when its start lies farther from
 * every sign boundary than `MAX_SPEED` x step (then no crossing is possible); otherwise it is
 * halved recursively down to `MIN_SUBSTEP` (one minute). Opposite crossings less than
 * `NOISE_PAIR_DAYS` (10 minutes) apart are ephemeris jitter and are dropped as a pair. So every
 * real excursion across a boundary lasting 10 minutes or more is found; a crossing inside a jitter
 * cluster is placed within the cluster (a few minutes). Node stations are not reported.
 *
 * Ketu is not sampled: it is Rahu + 180 (CLAUDE.md), so it crosses a boundary at the same instant
 * as Rahu, six signs away.
 */
import { Body, type BodyId, type Swe } from '@jyotir/swe-wasm';
import type { Diagnostic, Graha, SignIndex } from '../contracts.js';
import { toDiagnostics } from '../chart/positions.js';
import { norm, signIndex } from '../chart/zodiac.js';

/** The grahas tracked in transit. The Moon is left out: it changes sign every 2.5 days. */
export type TransitGraha = Exclude<Graha, 'Moon'>;

export const TRANSIT_GRAHAS: readonly TransitGraha[] = [
  'Sun',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

/** Grahas whose stations are reported (the Sun never stations; the mean node never does). */
export const STATIONING_GRAHAS: readonly TransitGraha[] = [
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

export interface SearchOptions {
  /** swe_set_sid_mode value, profile.ayanamsa.seSidMode. */
  readonly sidMode: number;
  readonly node: 'mean' | 'true';
}

/** One crossing of a 30-degree boundary, at `jd` (to under 20 seconds). */
export interface RawIngress {
  readonly graha: TransitGraha;
  readonly jd: number;
  readonly from: SignIndex;
  readonly to: SignIndex;
  /** Moving backward through the zodiac (the mean nodes always are). */
  readonly retrograde: boolean;
}

/** A speed-sign change. `retrograde` = the body turns backward; `direct` = it turns forward. */
export interface RawStation {
  readonly graha: TransitGraha;
  readonly jd: number;
  readonly kind: 'retrograde' | 'direct';
  readonly lon: number;
}

export class TransitError extends Error {
  constructor(readonly diagnostics: readonly Diagnostic[]) {
    super(diagnostics.map((d) => d.message).join('; '));
    this.name = 'TransitError';
  }
}

export type Sampled = Exclude<TransitGraha, 'Ketu'>;

const SWE_IDS: Readonly<Record<Exclude<Sampled, 'Rahu'>, BodyId>> = {
  Sun: Body.SUN,
  Mars: Body.MARS,
  Mercury: Body.MERCURY,
  Jupiter: Body.JUPITER,
  Venus: Body.VENUS,
  Saturn: Body.SATURN,
};

/**
 * Grid step in days, against the shortest retrograde run (the shorter of the two runs between
 * stations) and the arc per step:
 * - Sun: never stations; 10 d x 1.02 deg/d = 10 deg.
 * - Mercury: retrograde runs >= ~19 d; 4 d x 2.2 deg/d = 9 deg.
 * - Venus: retrograde runs >= ~40 d; 8 d x 1.26 deg/d = 10 deg.
 * - Mars: retrograde runs >= ~58 d; 10 d x 0.8 deg/d = 8 deg.
 * - Jupiter: retrograde runs >= ~118 d; 15 d x 0.25 deg/d = 4 deg.
 * - Saturn: retrograde runs >= ~133 d; 20 d x 0.14 deg/d = 3 deg.
 * - mean node: never turns forward; 20 d x 0.06 deg/d = 1 deg.
 * - true node: 1 d, then recursive subdivision near a boundary (see the header).
 */
const STEP_DAYS = (g: Sampled, node: 'mean' | 'true'): number => {
  switch (g) {
    case 'Sun':
      return 10;
    case 'Mercury':
      return 4;
    case 'Venus':
      return 8;
    case 'Mars':
      return 10;
    case 'Jupiter':
      return 15;
    case 'Saturn':
      return 20;
    case 'Rahu':
      return node === 'mean' ? 20 : 1;
  }
};

/** Upper bounds on |speed| in deg/day (with margin), for the reachable-boundary test. */
const MAX_SPEED: Readonly<Record<Sampled, number>> = {
  Sun: 1.1,
  Mercury: 2.5,
  Venus: 1.4,
  Mars: 0.9,
  Jupiter: 0.3,
  Saturn: 0.16,
  Rahu: 0.5,
};
/** True node |speed| bound: the 1950-2050 maximum is 0.253 deg/day (0.05-day scan), with margin. */
const TRUE_NODE_MAX_SPEED = 0.35;
/** Smallest true-node substep: one minute. */
const MIN_SUBSTEP = 1 / 1440;
/**
 * Near a station the true node's Moshier longitude jitters by about 1e-5 deg, which one-minute
 * substeps resolve into spurious crossing pairs a few minutes apart. Opposite crossings closer
 * than this are dropped as a pair (an odd cluster keeps one crossing).
 */
const NOISE_PAIR_DAYS = 10 / 1440;

/** Ingress tolerance: 20 seconds. */
const INGRESS_TOL = 20 / 86400;
/** Station tolerance: 10 minutes. */
const STATION_TOL = 10 / 1440;

interface Sample {
  readonly jd: number;
  readonly lon: number;
  readonly speed: number;
}

function positionFn(swe: Swe, g: Sampled, opts: SearchOptions): (jd: number) => Sample {
  const body = g === 'Rahu' ? (opts.node === 'true' ? Body.TRUE_NODE : Body.MEAN_NODE) : SWE_IDS[g];
  return (jd) => {
    const r = swe.calcUt(jd, body, { sidereal: true, sidMode: opts.sidMode });
    if (!r.ok) throw new TransitError(toDiagnostics(r.diagnostics));
    return { jd, lon: norm(r.value.lon), speed: r.value.lonSpeed };
  };
}

const wrap180 = (d: number): number => norm(d + 180) - 180;
const forward = (s: Sample): boolean => s.speed >= 0;
/** Degrees to the nearest sign boundary. */
const boundaryDist = (lon: number): number => {
  const r = lon % 30;
  return Math.min(r, 30 - r);
};

/** The station between p and q (speeds of opposite sign), by the Illinois method on the speed. */
function refineStation(pos: (jd: number) => Sample, p: Sample, q: Sample): Sample {
  let a = p;
  let b = q;
  let fa = a.speed;
  let fb = b.speed;
  let side = 0;
  let c = a;
  for (let i = 0; i < 100 && b.jd - a.jd > STATION_TOL; i++) {
    const t = (a.jd * fb - b.jd * fa) / (fb - fa);
    const prev = c.jd;
    c = pos(t > a.jd && t < b.jd ? t : (a.jd + b.jd) / 2);
    if (Math.abs(c.jd - prev) < STATION_TOL / 4) break;
    if (forward(c) === forward(b)) {
      b = c;
      fb = c.speed;
      if (side === -1) fa /= 2;
      side = -1;
    } else {
      a = c;
      fa = c.speed;
      if (side === 1) fb /= 2;
      side = 1;
    }
  }
  return c;
}

/** The crossing of `boundary` in the monotonic piece p..q, by safeguarded Newton steps. */
function refineIngress(
  pos: (jd: number) => Sample,
  p: Sample,
  q: Sample,
  boundary: number,
): number {
  const dir = wrap180(q.lon - p.lon) >= 0 ? 1 : -1;
  const h = (s: Sample): number => wrap180(s.lon - boundary) * dir; // < 0 before, >= 0 after
  let lo = p.jd;
  let hi = q.jd;
  const hp = h(p);
  const hq = h(q);
  let x = hq - hp > 0 ? lo + ((hi - lo) * -hp) / (hq - hp) : (lo + hi) / 2;
  for (let i = 0; i < 100; i++) {
    const s = pos(x);
    const hx = h(s);
    if (hx < 0) lo = x;
    else hi = x;
    const d = s.speed * dir;
    let xn = d > 0 ? x - hx / d : Number.NaN;
    if (!(xn > lo && xn < hi)) xn = (lo + hi) / 2;
    if (Math.abs(xn - x) < INGRESS_TOL || hi - lo < INGRESS_TOL) return xn;
    x = xn;
  }
  return x;
}

export interface BodySearch {
  readonly ingresses: readonly RawIngress[];
  readonly stations: readonly RawStation[];
  /** Sign at the search start. */
  readonly startSign: SignIndex;
}

/**
 * Ingresses of one sampled body (not Ketu) over [startJd, endJd], and its stations inside
 * `stationRange` (default: none are guaranteed; some outside it may still appear).
 */
export function searchBody(
  swe: Swe,
  g: Sampled,
  startJd: number,
  endJd: number,
  opts: SearchOptions,
  stationRange: readonly [number, number] = [startJd, endJd],
): BodySearch {
  const pos = positionFn(swe, g, opts);
  const step = STEP_DAYS(g, opts.node);
  const reach = MAX_SPEED[g] * step;
  const n = Math.max(1, Math.ceil((endJd - startJd) / step));
  const trueNode = g === 'Rahu' && opts.node === 'true';
  const ingresses: RawIngress[] = [];
  const stations: RawStation[] = [];

  const crossing = (p: Sample, q: Sample): void => {
    const from = signIndex(p.lon);
    const to = signIndex(q.lon);
    if (to === from) return;
    const back = wrap180(q.lon - p.lon) < 0;
    const boundary = back ? from * 30 : ((from + 1) % 12) * 30;
    const jd = refineIngress(pos, p, q, boundary);
    const top = ingresses[ingresses.length - 1];
    if (
      trueNode &&
      top !== undefined &&
      top.from === to &&
      top.to === from &&
      jd - top.jd < NOISE_PAIR_DAYS
    ) {
      ingresses.pop(); // ephemeris jitter at the boundary, not a real excursion
      return;
    }
    ingresses.push({ graha: g, jd, from, to, retrograde: back });
  };

  /** True node: halve while a boundary is within reach, then treat the piece as monotonic. */
  const fine = (p: Sample, q: Sample): void => {
    if (boundaryDist(p.lon) > TRUE_NODE_MAX_SPEED * (q.jd - p.jd)) return;
    if (q.jd - p.jd <= MIN_SUBSTEP) {
      crossing(p, q);
      return;
    }
    const m = pos((p.jd + q.jd) / 2);
    fine(p, m);
    fine(m, q);
  };

  let p = pos(startJd);
  const startSign = signIndex(p.lon);
  for (let i = 1; i <= n; i++) {
    const q = pos(i === n ? endJd : startJd + i * step);
    if (trueNode) {
      fine(p, q);
    } else if (forward(p) !== forward(q)) {
      const reported = q.jd > stationRange[0] && p.jd < stationRange[1];
      const near = boundaryDist(p.lon) <= reach || boundaryDist(q.lon) <= reach;
      if (reported || near) {
        const s = refineStation(pos, p, q);
        stations.push({
          graha: g,
          jd: s.jd,
          kind: forward(p) ? 'retrograde' : 'direct',
          lon: s.lon,
        });
        crossing(p, s);
        crossing(s, q);
      }
      // else: no boundary within reach during the step, so no crossing
    } else {
      crossing(p, q);
    }
    p = q;
  }
  return { ingresses, stations, startSign };
}

const opposite = (s: SignIndex): SignIndex => ((s + 6) % 12) as SignIndex;

/** Ketu's search from Rahu's: same instants, six signs on. */
export function ketuFromRahu(rahu: BodySearch): BodySearch {
  return {
    ingresses: rahu.ingresses.map((x) => ({
      ...x,
      graha: 'Ketu',
      from: opposite(x.from),
      to: opposite(x.to),
    })),
    stations: rahu.stations.map((s) => ({ ...s, graha: 'Ketu', lon: norm(s.lon + 180) })),
    startSign: opposite(rahu.startSign),
  };
}

/** Every sign ingress of `g` in [startJd, endJd], in time order (retrograde re-entries included). */
export function signIngresses(
  swe: Swe,
  g: TransitGraha,
  startJd: number,
  endJd: number,
  opts: SearchOptions,
): readonly RawIngress[] {
  const r =
    g === 'Ketu'
      ? ketuFromRahu(searchBody(swe, 'Rahu', startJd, endJd, opts, [0, 0]))
      : searchBody(swe, g, startJd, endJd, opts, [0, 0]);
  return r.ingresses;
}

/** Retrograde and direct stations of `g` in [startJd, endJd], in time order. */
export function stations(
  swe: Swe,
  g: Exclude<TransitGraha, 'Ketu' | 'Rahu' | 'Sun'>,
  startJd: number,
  endJd: number,
  opts: SearchOptions,
): readonly RawStation[] {
  return searchBody(swe, g, startJd, endJd, opts).stations.filter(
    (s) => s.jd >= startJd && s.jd <= endJd,
  );
}
