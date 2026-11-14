/**
 * The discrete facts that can change inside a birth-time window, each as a
 * ScanField over UTC seconds: its key (the discrete value, computed with the
 * same functions computeChartFacts uses), a human label, a scan step and the
 * change-exclusion test. See scan.ts for why the exclusion makes the search
 * complete, and docs/handoff/M2c.md for the step sizes.
 */
import type { BoundaryKind, Graha } from '../contracts.js';
import { isCombust, isRetrograde, separation } from '../chart/combustion.js';
import { dignityState, exaltationSign } from '../chart/dignity.js';
import { SPANS, gridDistance } from '../chart/margin.js';
import {
  DASHA_YEARS,
  EXALT_RANGE,
  GRAHAS,
  MOOLATRIKONA,
  NAKSHATRAS,
  SIGNS,
  isNode,
} from '../chart/tables.js';
import {
  NAK_SPAN,
  degInSign,
  PADA_SPAN,
  nakshatra,
  nakshatraLord,
  norm,
  padaUnits,
  signIndex,
} from '../chart/zodiac.js';
import { dashaAt, lordsFrom } from '../dasha/vimshottari.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import { VASHYA_GROUPS, vashyaIndex } from '../avakhada/tables.js';
import { karanaOf, TITHI_NAMES, VARAS, YOGA_NAMES } from '../panchang/tables.js';
import { julianDayUt } from '../time/civil.js';
import { dasamsaSign, navamsaSign, saptamsaSign } from '../varga/varga.js';
import { bodyBound, lagnaVmax, type MotionBound } from './bounds.js';
import type { BodySample, Sampler } from './sampler.js';
import type { Crossing, Key, ScanField } from './scan.js';

export type Point = Graha | 'Lagna';

export interface FactField extends ScanField<number> {
  readonly kind: BoundaryKind;
  readonly point?: Point;
  label(k: Key): string;
  /**
   * True: the field's crossings segment only the families that depend on it and do not cut the
   * elementary intervals whose midpoints represent the chart families (segment.ts), so adding
   * the field leaves every other family's values unchanged (bphs-extensions.ts).
   */
  readonly ownSegmentsOnly?: true;
  /** Moves a crossing's bracket out of a numerical noise band (see retroField). */
  settle?(c: Crossing, t0: number, t1: number): Crossing;
}

const SEC_PER_DAY = 86400;
/** Slack against float differences between a boundary's analytic position and the key function. */
const SLACK_DEG = 1e-9;

const signName = (k: Key): string => SIGNS[Number(k)] ?? String(k);
const padaName = (k: Key): string => {
  const p = Number(k);
  return `${NAKSHATRAS[Math.floor(p / 4)] ?? String(p)}-${String((p % 4) + 1)}`;
};

export interface FieldContext {
  readonly sampler: Sampler;
  readonly profile: ConventionProfile;
  readonly node: 'mean' | 'true';
  readonly lat: number;
  readonly timeKnown: boolean;
  /** JD UT of BirthInput.asOf (DashaFacts.currentAsOf). */
  readonly asOfJd: number;
}

/** Most arc a point can cover between two samples dtDays apart. */
export function maxTravel(
  point: Point,
  ctx: FieldContext,
  a: BodySample,
  b: BodySample,
  dtDays: number,
): number {
  if (point === 'Lagna') return lagnaVmax(ctx.lat) * dtDays;
  const m: MotionBound = bodyBound(point === 'Ketu' ? 'Rahu' : point, ctx.node);
  // |v(t)| <= min(vmax, |v(a)| + amax (t - a), |v(b)| + amax (b - t)); integrate the mean of the last two.
  const viaAccel =
    ((Math.abs(a.speed) + Math.abs(b.speed)) / 2) * dtDays + (m.amax * dtDays * dtDays) / 2;
  return Math.min(m.vmax * dtDays, viaAccel);
}

function vmaxOf(point: Point, ctx: FieldContext): number {
  return point === 'Lagna'
    ? lagnaVmax(ctx.lat)
    : bodyBound(point === 'Ketu' ? 'Rahu' : point, ctx.node).vmax;
}

/**
 * A key that changes only where the point's longitude crosses a boundary
 * whose distance is `dist(lon)`. A bracket is change-free when the path
 * lon(a) -> boundary -> lon(b) is longer than the point can travel.
 */
export function positional(
  ctx: FieldContext,
  point: Point,
  id: string,
  kind: BoundaryKind,
  spacingDeg: number,
  key: (lon: number) => Key,
  dist: (lon: number) => number,
  label: (k: Key) => string,
): FactField {
  const s = (t: number): BodySample => ctx.sampler.at(point, t);
  return {
    id,
    kind,
    point,
    stepSec: (spacingDeg / vmaxOf(point, ctx)) * SEC_PER_DAY,
    sample: (t) => t,
    key: (t) => key(s(t).lon),
    excludes: (a, b, dt) => {
      const sa = s(a);
      const sb = s(b);
      return dist(sa.lon) + dist(sb.lon) - 2 * SLACK_DEG > maxTravel(point, ctx, sa, sb, dt);
    },
    label,
  };
}

export const grid = (span: number) => (lon: number) => gridDistance(lon, span);

/** Circular distance (deg) from lon to the nearest of `points`. */
function nearest(lon: number, points: readonly number[]): number {
  let d = Number.POSITIVE_INFINITY;
  for (const p of points) d = Math.min(d, separation(lon, p));
  return d;
}

/** Longitudes where dignityState can change for a graha besides sign boundaries. */
function dignityPoints(g: Graha, profile: ConventionProfile): number[] {
  if (isNode(g)) return [];
  const pts: number[] = [];
  const range = EXALT_RANGE[g];
  if (range !== undefined) {
    const ex = exaltationSign(g, profile) * 30;
    pts.push(ex + range[0], ex + range[1]);
  }
  const mt = MOOLATRIKONA[g];
  pts.push(mt.sign * 30 + mt.from, mt.sign * 30 + mt.to);
  return pts.map(norm);
}

function dignityField(ctx: FieldContext, g: Graha): FactField {
  const pts = dignityPoints(g, ctx.profile);
  return positional(
    ctx,
    g,
    `${g}.dignity`,
    'dignity',
    3,
    (lon) => dignityState(g, lon, ctx.profile),
    (lon) => Math.min(gridDistance(lon, 30), nearest(lon, pts)),
    String,
  );
}

/** No station between two samples: speed cannot reach 0 and come back within dt. */
function noStation(g: Graha, ctx: FieldContext, a: BodySample, b: BodySample, dt: number): boolean {
  if (isNode(g)) return true; // nodes are always retrograde by convention
  const { amax } = bodyBound(g, ctx.node);
  return (
    Math.sign(a.speed) === Math.sign(b.speed) && Math.abs(a.speed) + Math.abs(b.speed) > amax * dt
  );
}

/**
 * Noise in the Moshier speed (deg/day). Swiss Ephemeris derives the Moshier
 * speed numerically, so at a station its sign flickers (Saturn 1970-01-03:
 * 81 flips within 2 s). Measured at 30 stations per planet (1800-2100): the
 * largest residual from a straight line over +-30 s was 4.6e-7 (Mercury),
 * 5.1e-7 (Venus), 3.4e-7 (Mars), 4.7e-8 (Jupiter), 3.8e-8 (Saturn), and the
 * flicker reached at most 2.1 s from the station. Values: ~5x those residuals.
 * Where |speed| is below this, the instantaneous retro flag is noise.
 */
export const SPEED_NOISE: Readonly<Partial<Record<Graha, number>>> = {
  Mercury: 3e-6,
  Venus: 3e-6,
  Mars: 3e-6,
  Jupiter: 3e-7,
  Saturn: 3e-7,
};
/** Half-width (s) and spacing (s) of the speed samples fitted at a station. */
const FIT_HALF = 30;
const FIT_STEP = 1;

/**
 * The station as the zero of a least-squares line through the speed over
 * +-30 s around the scan's bracket: the scan may have stopped on any one of
 * the noise flips, while the fitted zero is the noise-free station.
 */
function fittedStation(speed: (t: number) => number, near: number): number | undefined {
  let n = 0;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (let x = -FIT_HALF; x <= FIT_HALF; x += FIT_STEP) {
    const y = speed(near + x);
    n++;
    sx += x;
    sy += y;
    sxx += x * x;
    sxy += x * y;
  }
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  if (!Number.isFinite(slope) || slope === 0) return undefined;
  const x0 = (sy - slope * sx) / n; // intercept
  const z = -x0 / slope;
  return Math.abs(z) <= FIT_HALF ? near + z : undefined;
}

function retroField(ctx: FieldContext, g: Graha): FactField {
  const s = (t: number): BodySample => ctx.sampler.at(g, t);
  const { amax } = bodyBound(g === 'Ketu' ? 'Rahu' : g, ctx.node);
  return {
    id: `${g}.retro`,
    kind: 'retrograde',
    point: g,
    // a station needs |speed| to fall to 0: at least |v| / amax; one day keeps brackets short
    stepSec: Math.min(1, 0.05 / amax) * SEC_PER_DAY,
    sample: (t) => t,
    key: (t) => (isRetrograde(g, s(t).speed) ? 1 : 0),
    excludes: (a, b, dt) => noStation(g, ctx, s(a), s(b), dt),
    label: (k) => (k === 1 ? 'retrograde' : 'direct'),
    // Within the noise band the scan's acceleration bound does not hold and the flag flickers:
    // put the edge at the fitted station instead of wherever the bisection stopped.
    settle: (c, t0, t1) => {
      const z = fittedStation((t) => s(t).speed, (c.before + c.after) / 2);
      if (z === undefined) return c;
      const after = Math.min(t1, Math.max(t0 + 0.001, z));
      return { ...c, before: Math.max(t0, after - 0.001), after };
    },
  };
}

function combustField(ctx: FieldContext, g: Graha): FactField | undefined {
  const orb = ctx.profile.combustion[g];
  if (orb === undefined) return undefined;
  const s = (t: number): BodySample => ctx.sampler.at(g, t);
  const sun = (t: number): BodySample => ctx.sampler.at('Sun', t);
  const dist = (t: number): number => {
    const sep = separation(s(t).lon, sun(t).lon);
    return Math.min(Math.abs(sep - orb.direct), Math.abs(sep - orb.retrograde));
  };
  return {
    id: `${g}.combust`,
    kind: 'combustion',
    point: g,
    stepSec:
      ((2 * Math.min(orb.direct, orb.retrograde)) / (vmaxOf(g, ctx) + vmaxOf('Sun', ctx))) *
      SEC_PER_DAY,
    sample: (t) => t,
    key: (t) => {
      const p = s(t);
      return isCombust(g, p.lon, sun(t).lon, isRetrograde(g, p.speed), ctx.profile) ? 1 : 0;
    },
    excludes: (a, b, dt) =>
      noStation(g, ctx, s(a), s(b), dt) &&
      dist(a) + dist(b) - 2 * SLACK_DEG >
        maxTravel(g, ctx, s(a), s(b), dt) + maxTravel('Sun', ctx, sun(a), sun(b), dt),
    label: (k) => (k === 1 ? 'combust' : 'not combust'),
  };
}

/** AD boundaries inside a nakshatra lie at the cumulative AD fractions of its lord's MD. */
function dashaBirthDistance(lon: number): number {
  const { index } = nakshatra(lon);
  const lords = lordsFrom(nakshatraLord(index));
  const base = index * NAK_SPAN;
  let cum = 0;
  let d = Number.POSITIVE_INFINITY;
  for (const l of lords) {
    d = Math.min(d, Math.abs(norm(lon) - (base + (cum / 120) * NAK_SPAN)));
    cum += DASHA_YEARS[l];
  }
  return Math.min(d, Math.abs(base + NAK_SPAN - norm(lon)));
}

function dashaKey(moonLon: number, birthJd: number, jd: number, ctx: FieldContext): string {
  const d = dashaAt(moonLon, birthJd, jd, ctx.profile);
  return d === undefined ? 'none' : d.map((s) => s.lord).join('/');
}

/** Smallest AD of any MD: Sun's 6 of 120 years, as a fraction of a nakshatra. */
const MIN_AD_ARC = (6 / 120) * NAK_SPAN;

function dashaBirthField(ctx: FieldContext): FactField {
  const moon = (t: number): number => ctx.sampler.at('Moon', t).lon;
  return {
    ...positional(
      ctx,
      'Moon',
      'dasha.birth',
      'dasha-lord',
      MIN_AD_ARC,
      () => 0,
      dashaBirthDistance,
      String,
    ),
    key: (t) => {
      const jd = julianDayUt(t);
      return dashaKey(moon(t), jd, jd, ctx).split('/').slice(0, 2).join('/');
    },
    label: (k) => `MD/AD ${String(k)}`,
  };
}

/**
 * MD/AD/PD covering asOf. The absolute dasha dates move monotonically with
 * the birth instant (their start shifts by -years(MD) * yearDays * dfrac/dt,
 * at least 6 * 365.25 * 11.76 / 13.33 ~ 1,900 days per day of birth time,
 * against +1 from the birth instant itself) and continuously across
 * nakshatra boundaries, so the lord triple steps forward through the
 * sequence without repeating until a full 120-year cycle has passed: equal
 * keys prove no change while the bracket is shorter than the time that takes
 * (>= 43,830 / (20 * 365.25 * 16 / 13.33) ~ 5 days). Brackets are capped at 4 days.
 */
function dashaCurrentField(ctx: FieldContext): FactField {
  const moon = (t: number): number => ctx.sampler.at('Moon', t).lon;
  return {
    id: 'dasha.current',
    kind: 'dasha-current',
    stepSec: 3600,
    sample: (t) => t,
    key: (t) => dashaKey(moon(t), julianDayUt(t), ctx.asOfJd, ctx),
    excludes: (_a, _b, dt) => dt < 4,
    label: (k) => `MD/AD/PD ${String(k)}`,
  };
}

// ---------------------------------------------------------------- panchang and avakhada fields

/**
 * A key of an angle of the Sun and Moon (elongation Moon - Sun, or sum Moon + Sun, both
 * sidereal, from the same samples computePanchang's calls give) that changes only where the
 * angle crosses a multiple of `span`. Exclusion: the angle's path between the samples is at
 * most the Moon's travel plus the Sun's travel (|d(m -+ s)| <= |dm| + |ds|), each bounded by
 * maxTravel exactly as for the positional fields. Step: span / (vmax Moon + vmax Sun) =
 * span / 17.1 deg/day, i.e. 6 deg (half-tithi) 8.4 h, 12 deg (tithi) 16.8 h, 13 deg 20' (yoga)
 * 18.7 h, so a step normally holds at most one boundary. Neither angle has stations (the Moon's
 * speed never drops below 11.7 deg/day, the Sun's never exceeds 1.02), but completeness does
 * not rest on that: it rests on the exclusion test.
 */
function sunMoonField(
  ctx: FieldContext,
  id: string,
  kind: BoundaryKind,
  which: 'elongation' | 'sum',
  span: number,
  key: (angle: number) => Key,
  label: (k: Key) => string,
): FactField {
  const angle = (t: number): number => {
    const m = ctx.sampler.at('Moon', t).lon;
    const s = ctx.sampler.at('Sun', t).lon;
    return norm(which === 'elongation' ? m - s : m + s);
  };
  const travel = (p: Point, a: number, b: number, dt: number): number =>
    maxTravel(p, ctx, ctx.sampler.at(p, a), ctx.sampler.at(p, b), dt);
  return {
    id,
    kind,
    stepSec: (span / (vmaxOf('Moon', ctx) + vmaxOf('Sun', ctx))) * SEC_PER_DAY,
    sample: (t) => t,
    key: (t) => key(angle(t)),
    excludes: (a, b, dt) =>
      gridDistance(angle(a), span) + gridDistance(angle(b), span) - 2 * SLACK_DEG >
      travel('Moon', a, b, dt) + travel('Sun', a, b, dt),
    label,
  };
}

/** Half-tithi 1..60 of an elongation, as computePanchang counts it. */
export const halfTithiOf = (elong: number): number => Math.min(Math.floor(elong / 6), 59) + 1;
/** Tithi 1..30 of an elongation, derived from the half-tithi as computePanchang does. */
export const tithiOf = (elong: number): number => Math.floor((halfTithiOf(elong) - 1) / 2) + 1;
/** Yoga 0..26 of the sidereal Sun + Moon sum (x*3/40, as computePanchang). */
export const yogaOf = (sum: number): number => Math.min(Math.floor((sum * 3) / 40), 26);

/** Tithi, karana (half-tithi) and yoga fields: ids `panchang.tithi|karana|yoga`. */
export function panchangAngleFields(ctx: FieldContext): FactField[] {
  return [
    sunMoonField(ctx, 'panchang.tithi', 'tithi', 'elongation', 12, tithiOf, (k) => {
      const i = Number(k);
      return `${TITHI_NAMES[i] ?? String(i)} (${i <= 15 ? 'shukla' : 'krishna'})`;
    }),
    sunMoonField(ctx, 'panchang.karana', 'karana', 'elongation', 6, halfTithiOf, (k) => {
      const h = Number(k);
      return `${karanaOf(h).name} (half-tithi ${String(h)})`;
    }),
    sunMoonField(ctx, 'panchang.yoga', 'yoga', 'sum', 40 / 3, yogaOf, (k) =>
      String(YOGA_NAMES[Number(k)] ?? k),
    ),
  ];
}

/**
 * The vara (weekday of the most recent sunrise) from the sunrises around the window, UTC
 * seconds in increasing order, the first at or before the window start. The key changes only
 * at a listed sunrise, so a bracket is change-free exactly when no sunrise falls in (a, b]:
 * one step over the whole window suffices and bisection locates each sunrise to 1 ms.
 * `weekdayOf(i)` is the weekday index (0 = Sunday) of sunrise i.
 */
export function varaField(
  sunrises: readonly number[],
  weekdayOf: (i: number) => number,
  windowSec: number,
): FactField {
  const idx = (t: number): number => {
    let i = 0;
    while (i + 1 < sunrises.length && (sunrises[i + 1] ?? Infinity) <= t) i++;
    return i;
  };
  return {
    id: 'panchang.vara',
    kind: 'vara',
    stepSec: Math.max(windowSec, 1),
    sample: (t) => t,
    key: (t) => weekdayOf(idx(t)),
    excludes: (a, b) => idx(a) === idx(b),
    label: (k) => VARAS[Number(k)] ?? String(k),
  };
}

/** Vashya changes inside Sagittarius and Capricorn at 15 deg (match.py), besides sign edges. */
const VASHYA_POINTS = [8 * 30 + 15, 9 * 30 + 15];

/** The Moon's Vashya group (Avakhada): changes at sign boundaries and at 15 Sag / 15 Cap. */
export function moonVashyaField(ctx: FieldContext): FactField {
  return positional(
    ctx,
    'Moon',
    'Moon.vashya',
    'moon-vashya',
    15,
    (lon) => vashyaIndex(signIndex(lon), degInSign(lon)),
    (lon) => Math.min(gridDistance(lon, 30), nearest(lon, VASHYA_POINTS)),
    (k) => VASHYA_GROUPS[Number(k)] ?? String(k),
  );
}

/** Every field tracked for one window. Lagna fields only when the time is known. */
export function buildFields(ctx: FieldContext): FactField[] {
  const out: FactField[] = [];
  if (ctx.timeKnown) {
    out.push(
      positional(ctx, 'Lagna', 'Lagna.sign', 'lagna-sign', 30, signIndex, grid(30), signName),
      // navamsa changes at every pada boundary, so this also segments the lagna's nakshatra and pada
      positional(
        ctx,
        'Lagna',
        'Lagna.D9',
        'navamsa-sign',
        PADA_SPAN,
        padaUnits,
        grid(PADA_SPAN),
        (k) => signName(Number(k) % 12),
      ),
      positional(
        ctx,
        'Lagna',
        'Lagna.D7',
        'saptamsa-sign',
        SPANS.saptamsa,
        saptamsaSign,
        grid(SPANS.saptamsa),
        signName,
      ),
      positional(ctx, 'Lagna', 'Lagna.D10', 'dasamsa-sign', 3, dasamsaSign, grid(3), signName),
    );
  }
  for (const g of GRAHAS) {
    const moon = g === 'Moon';
    out.push(
      positional(
        ctx,
        g,
        `${g}.sign`,
        moon ? 'moon-sign' : 'planet-sign',
        30,
        signIndex,
        grid(30),
        signName,
      ),
      positional(
        ctx,
        g,
        `${g}.pada`,
        moon ? 'moon-pada' : 'planet-nakshatra',
        PADA_SPAN,
        padaUnits,
        grid(PADA_SPAN),
        padaName,
      ),
      positional(
        ctx,
        g,
        `${g}.D9`,
        'navamsa-sign',
        PADA_SPAN,
        navamsaSign,
        grid(PADA_SPAN),
        signName,
      ),
      positional(
        ctx,
        g,
        `${g}.D7`,
        'saptamsa-sign',
        SPANS.saptamsa,
        saptamsaSign,
        grid(SPANS.saptamsa),
        signName,
      ),
      positional(ctx, g, `${g}.D10`, 'dasamsa-sign', 3, dasamsaSign, grid(3), signName),
      dignityField(ctx, g),
    );
    if (moon) {
      out.push(
        positional(
          ctx,
          g,
          'Moon.nakshatra',
          'moon-nakshatra',
          NAK_SPAN,
          (lon) => nakshatra(lon).index,
          grid(NAK_SPAN),
          (k) => NAKSHATRAS[Number(k)] ?? String(k),
        ),
      );
    }
    if (!isNode(g) && g !== 'Sun' && g !== 'Moon') out.push(retroField(ctx, g));
    const c = combustField(ctx, g);
    if (c !== undefined) out.push(c);
  }
  out.push(dashaBirthField(ctx), dashaCurrentField(ctx));
  return out;
}
