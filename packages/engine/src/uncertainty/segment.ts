/**
 * Birth-time uncertainty (plan section 7): every chart, varga and dasha fact
 * as a Segmented<T> over the possible birth window, plus the BoundaryEvents
 * where something changes.
 *
 * 1. Every discrete field (fields.ts) is scanned over the window (scan.ts);
 *    each change is a Crossing located to 1 ms.
 * 2. Each fact family (lagnaFrame, planets.X, vargas.Dn, aspects, ...) takes
 *    its segment edges from the crossings of the fields it depends on.
 * 3. computeChartFacts is evaluated once per elementary interval (between
 *    consecutive edges of all families except dasha.currentAsOf); a family
 *    segment takes its value from the elementary interval holding its
 *    midpoint. Discrete content is constant across the segment; continuous
 *    content (longitudes, speeds, margins) is that of the representative.
 *    The representative is the interval's midpoint, except for the segment
 *    holding the anchor (the stated instant, or the window midpoint for an
 *    unknown time): it is evaluated at the anchor itself, so a report that
 *    shows "the chart at the stated time" prints that instant's degrees.
 * 4. Dasha bounds (balance years, Period start/end) are evaluated at both
 *    ends of each segment and reported as [min, max] / TimeBounds.
 * Adjacent segments whose discrete content is equal are merged, so adjacent
 * segments always differ (contracts.ts Segmented).
 */
import type { Swe } from '@jyotir/swe-wasm';
import type {
  BoundaryEvent,
  DashaFacts,
  Diagnostic,
  Graha,
  IsoLocal,
  IsoUtc,
  LagnaFrame,
  Margin,
  Period,
  PlanetFact,
  Segmented,
  TimeBounds,
  TimeSegment,
  VargaChart,
} from '../contracts.js';
import type { RashiAspect } from '../chart/aspects.js';
import {
  computeChartFacts,
  type ChartFacts,
  type CoreVargaId,
  type PointKey,
} from '../chart/facts.js';
import { jdToIsoUtc } from '../chart/instant.js';
import { GRAHAS } from '../chart/tables.js';
import { dashaAt, vimshottari, vimshottariBalance, type DashaSpan } from '../dasha/vimshottari.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import { formatIsoLocal, formatIsoUtc, julianDayUt } from '../time/civil.js';
import { ASC_BOUND_MAX_LAT } from './bounds.js';
import { buildFields, type FactField, type FieldContext } from './fields.js';
import { Sampler } from './sampler.js';
import { debounce, scanField, type Crossing } from './scan.js';

// ---------------------------------------------------------------- instants

/** IsoUtc with milliseconds only when they are non-zero ("...:05Z" or "...:05.123Z"). */
export function isoUtcMs(sec: number): IsoUtc {
  const ms = Math.round(sec * 1000);
  const whole = Math.floor(ms / 1000);
  const frac = ms - whole * 1000;
  return (
    frac === 0 ? formatIsoUtc(whole) : `${formatIsoLocal(whole)}.${String(frac).padStart(3, '0')}Z`
  ) as IsoUtc;
}

export function isoLocalMs(sec: number): IsoLocal {
  const ms = Math.round(sec * 1000);
  const whole = Math.floor(ms / 1000);
  const frac = ms - whole * 1000;
  return (
    frac === 0 ? formatIsoLocal(whole) : `${formatIsoLocal(whole)}.${String(frac).padStart(3, '0')}`
  ) as IsoLocal;
}

/** UTC seconds of an IsoUtc (with or without milliseconds). */
export const isoToSec = (iso: string): number => Date.parse(iso) / 1000;

// ---------------------------------------------------------------- inputs / outputs

export interface WindowInput {
  /** Possible birth instants, UTC seconds; t0 == t1 for an exact time. */
  readonly t0: number;
  readonly t1: number;
  /** The stated instant (exact or the window centre); absent for an unknown time. */
  readonly stated?: number;
  readonly lat: number;
  readonly lon: number;
  readonly asOf: string;
  readonly node: 'mean' | 'true';
  readonly timeKnown: boolean;
  readonly tzdbVersion: string;
  /** Local offset (s, east positive) in force at a UTC instant, for BoundaryEvent.atLocal. */
  readonly offsetAt: (utcSec: number) => number;
}

export interface TimeSensitiveFact {
  readonly point: PointKey;
  readonly path: string;
  readonly margin: Margin;
}

export interface UncertaintyStats {
  readonly fields: number;
  readonly crossings: number;
  readonly ephemerisSamples: number;
  readonly chartEvaluations: number;
  /** Brackets the scan could not settle within its budget (0 unless something is wrong). */
  readonly incomplete: number;
  /** Raw crossings merged as numerical flicker (scan.ts DEBOUNCE_SEC), e.g. at a station. */
  readonly debounced: number;
}

export interface UncertaintySummary {
  readonly window: readonly [IsoUtc, IsoUtc];
  readonly windowLocal: readonly [IsoLocal, IsoLocal];
  readonly durationSec: number;
  /** Balance of the birth MD over the whole window (plan section 7: always shown). */
  readonly dashaBalance: {
    readonly yearsMin: number;
    readonly yearsMax: number;
    readonly lords: readonly Graha[];
  };
  /** Facts within profile.timeSensitiveMinutes of a boundary at the stated instant. */
  readonly timeSensitive: readonly TimeSensitiveFact[];
  readonly stats: UncertaintyStats;
}

export interface SegmentedChartFacts {
  readonly chart: Omit<ChartFacts, 'utc' | 'margins' | 'ascendantRate' | 'provenance'> & {
    readonly provenance: ChartFacts['provenance'];
  };
  /** ChartFacts at the stated instant (exact or window centre): margins and the ascendant rate. */
  readonly stated?: ChartFacts;
  readonly changes: readonly BoundaryEvent[];
  readonly summary: UncertaintySummary;
  /** Every crossing, including those of extension fields, for extension segmentation. */
  readonly crossings: readonly Crossing[];
  /** Representative evaluation for any instant inside the window. */
  readonly representativeAt: (utcSec: number) => {
    readonly utcSec: number;
    readonly chart: ChartFacts;
  };
  /**
   * Segments any value over the window: edges are the crossings of the fields
   * `deps` accepts; the value is computed from the representative evaluation.
   */
  segmentBy<T>(
    deps: (fieldId: string) => boolean,
    value: (rep: {
      readonly utcSec: number;
      readonly chart: ChartFacts;
      /** The piece's first instant and its last verified-old instant (UTC s). */
      readonly span: { readonly from: number; readonly endSide: number };
    }) => T,
    discrete: (v: T) => string,
    /** Combines the values of adjacent pieces with equal projections (default: keep one). */
    merge?: (a: T, b: T) => T,
  ): Segmented<T>;
  readonly diagnostics: readonly Diagnostic[];
  readonly sampler: Sampler;
}

export class ChartError extends Error {
  constructor(readonly diagnostics: readonly Diagnostic[]) {
    super(diagnostics.map((d) => `${d.code}: ${d.message}`).join('; '));
  }
}

// ---------------------------------------------------------------- generic segmentation

interface Edge {
  /** Segment edge (first instant of the new value), UTC seconds at ms resolution. */
  readonly at: number;
  /** Last instant verified to carry the old value. */
  readonly before: number;
}

/** The window cut at the given edges: [start, endSide] per piece, endSide being verified-old. */
interface Piece {
  readonly from: number;
  readonly to: number;
  readonly endSide: number;
}

function piecesOf(t0: number, t1: number, edges: readonly Edge[]): Piece[] {
  const sorted = [...edges].sort((a, b) => a.at - b.at);
  const out: Piece[] = [];
  let from = t0;
  for (const e of sorted) {
    if (e.at <= from || e.at >= t1) continue;
    out.push({ from, to: e.at, endSide: Math.max(from, e.before) });
    from = e.at;
  }
  out.push({ from, to: t1, endSide: t1 });
  return out;
}

/** Whether instant t lies in the piece (the window end belongs to the last piece). */
const holds = (p: Piece, t: number, t1: number): boolean =>
  t >= p.from && (t < p.to || (p.to === t1 && t <= t1));

function toSegmented<T>(
  pieces: readonly Piece[],
  value: (p: Piece) => T,
  discrete: (v: T) => string,
  merge?: (a: T, b: T) => T,
  /** Without `merge`, a merged segment keeps the value of the piece this returns true for. */
  preferred: (p: Piece) => boolean = () => false,
): Segmented<T> {
  const segs: { from: number; to: number; value: T; key: string }[] = [];
  for (const p of pieces) {
    const v = value(p);
    const k = discrete(v);
    const last = segs[segs.length - 1];
    if (last !== undefined && last.key === k) {
      last.to = p.to;
      last.value = merge !== undefined ? merge(last.value, v) : preferred(p) ? v : last.value;
    } else {
      segs.push({ from: p.from, to: p.to, value: v, key: k });
    }
  }
  return segs.map((s): TimeSegment<T> => ({
    fromUtc: isoUtcMs(s.from),
    toUtc: isoUtcMs(s.to),
    value: s.value,
  })) as unknown as Segmented<T>;
}

// ---------------------------------------------------------------- discrete projections

const planetKey = (p: PlanetFact): string =>
  `${String(p.sign)}|${String(p.nakshatra)}|${String(p.pada)}|${String(p.retro)}|${String(p.combust)}|${p.dignity.state}`;
const lagnaKey = (f: LagnaFrame): string =>
  JSON.stringify([f.lagna.sign, f.lagna.nakshatra, f.lagna.pada, f.houses, f.planetHouses]);
const vargaKey = (v: VargaChart): string => JSON.stringify([v.lagnaSign, v.signs, v.vargottama]);

const minMax = (a: string, b: string): TimeBounds =>
  a <= b
    ? { earliest: a as IsoUtc, latest: b as IsoUtc }
    : { earliest: b as IsoUtc, latest: a as IsoUtc };

function periodOver(a: DashaSpan, b: DashaSpan | undefined): Period {
  const s0 = jdToIsoUtc(a.startJd);
  const e0 = jdToIsoUtc(a.endJd);
  const s1 = b === undefined ? s0 : jdToIsoUtc(b.startJd);
  const e1 = b === undefined ? e0 : jdToIsoUtc(b.endJd);
  return {
    level: a.level,
    lord: a.lord,
    start: minMax(s0, s1),
    end: minMax(e0, e1),
    parentLords: a.parentLords,
  };
}

const widen = (a: TimeBounds, b: TimeBounds): TimeBounds => ({
  earliest: a.earliest <= b.earliest ? a.earliest : b.earliest,
  latest: a.latest >= b.latest ? a.latest : b.latest,
});

const widenPeriods = <P extends readonly Period[]>(a: P, b: P): P =>
  a.map((p, i) => {
    const q = b[i];
    return q === undefined ? p : { ...p, start: widen(p.start, q.start), end: widen(p.end, q.end) };
  }) as unknown as P;

// ---------------------------------------------------------------- main

export interface SegmentOptions {
  readonly extraFields?: (ctx: FieldContext) => readonly FactField[];
}

export function segmentChartFacts(
  w: WindowInput,
  profile: ConventionProfile,
  swe: Swe,
  opts: SegmentOptions = {},
): SegmentedChartFacts {
  const { t0, t1 } = w;
  const geo = w.timeKnown ? { lat: w.lat, lon: w.lon } : undefined;
  const sampler = new Sampler(swe, w.node, geo, profile.ayanamsa.seSidMode);
  const asOfJd =
    Date.parse(/T/.test(w.asOf) ? w.asOf : `${w.asOf}T00:00:00Z`) / 86_400_000 + 2440587.5;
  const ctx: FieldContext = {
    sampler,
    profile,
    node: w.node,
    lat: w.lat,
    timeKnown: w.timeKnown,
    asOfJd,
  };
  const fields = [...buildFields(ctx), ...(opts.extraFields?.(ctx) ?? [])];
  const diagnostics: Diagnostic[] = [];

  // ---- 1. crossings
  const crossings: Crossing[] = [];
  let incomplete = 0;
  let debounced = 0;
  const byField = new Map<string, FactField>();
  for (const f of fields) {
    byField.set(f.id, f);
    const r = scanField(f, t0, t1);
    const d = debounce(r.crossings);
    crossings.push(...d.crossings.map((c) => f.settle?.(c, t0, t1) ?? c));
    debounced += d.merged;
    incomplete += r.exhausted;
  }
  if (incomplete > 0) {
    diagnostics.push({
      code: 'FACT_SEGMENTED',
      severity: 'warning',
      message: `boundary search did not finish in ${String(incomplete)} bracket(s); some changes inside the window may be missing`,
      data: { incomplete },
    });
  }
  if (w.timeKnown && Math.abs(w.lat) > ASC_BOUND_MAX_LAT && t1 > t0) {
    diagnostics.push({
      code: 'HIGH_LATITUDE',
      severity: 'warning',
      message: `no ascendant-rate bound beyond +-${String(ASC_BOUND_MAX_LAT)} deg latitude: lagna changes inside the window may be missed`,
      path: '/place/lat',
    });
  }
  const edgeOf = (c: Crossing): Edge => ({
    at: Math.min(t1, Math.ceil(c.after * 1000) / 1000),
    before: c.before,
  });
  const edgesFor = (pred: (id: string) => boolean): Edge[] =>
    crossings.filter((c) => pred(c.field)).map(edgeOf);

  // ---- 2. representative chart evaluations (one per elementary interval)
  const evals = new Map<number, { value: ChartFacts; diagnostics: readonly Diagnostic[] }>();
  const evaluateFull = (t: number): { value: ChartFacts; diagnostics: readonly Diagnostic[] } => {
    const hit = evals.get(t);
    if (hit !== undefined) return hit;
    const r = computeChartFacts(
      {
        jdUt: julianDayUt(t),
        lat: w.lat,
        lon: w.lon,
        asOf: w.asOf,
        node: w.node,
        timeKnown: w.timeKnown,
        tzdbVersion: w.tzdbVersion,
      },
      profile,
      swe,
    );
    if (!r.ok) throw new ChartError(r.diagnostics);
    if (evals.size === 0) {
      // instant-independent warnings once (SE warnings, date range); margins are handled below
      diagnostics.push(...r.diagnostics.filter((d) => d.code !== 'BOUNDARY_NEAR'));
    }
    const e = { value: r.value, diagnostics: r.diagnostics };
    evals.set(t, e);
    return e;
  };
  const evaluate = (t: number): ChartFacts => evaluateFull(t).value;
  const elementary = piecesOf(
    t0,
    t1,
    edgesFor((id) => !id.startsWith('dasha.') && byField.get(id)?.ownSegmentsOnly !== true),
  );
  const anchor = w.stated ?? (t0 + t1) / 2;
  const hasAnchor = (p: Piece): boolean => holds(p, anchor, t1);
  const representativeAt = (t: number): { utcSec: number; chart: ChartFacts } => {
    const p = elementary.find((q) => t >= q.from && t < q.to) ?? elementary[elementary.length - 1];
    const at = p === undefined ? t0 : hasAnchor(p) ? anchor : (p.from + p.to) / 2;
    return { utcSec: at, chart: evaluate(at) };
  };
  /** A family piece is represented at the anchor when it holds it, else at its midpoint. */
  const repOf = (p: Piece): { utcSec: number; chart: ChartFacts } =>
    hasAnchor(p)
      ? { utcSec: anchor, chart: evaluate(anchor) }
      : representativeAt((p.from + p.to) / 2);
  const rep = (p: Piece): ChartFacts => repOf(p).chart;
  /**
   * repOf, kept inside the piece. An ownSegmentsOnly field does not cut the elementary
   * intervals, so the elementary interval holding a piece's midpoint can reach past the piece;
   * then the piece is evaluated at its own midpoint.
   */
  const repWithin = (p: Piece): { utcSec: number; chart: ChartFacts } => {
    const r = repOf(p);
    if (hasAnchor(p) || (r.utcSec >= p.from && r.utcSec < p.to)) return r;
    const mid = (p.from + p.to) / 2;
    return { utcSec: mid, chart: evaluate(mid) };
  };
  const single = <T>(s: Segmented<T>): T => s[0].value;

  // ---- 3. families
  const signFields = (id: string): boolean => GRAHAS.some((g) => id === `${g}.sign`);
  const segs = <T>(
    deps: (id: string) => boolean,
    value: (c: ChartFacts) => T,
    discrete: (v: T) => string,
  ): Segmented<T> =>
    toSegmented(
      piecesOf(t0, t1, edgesFor(deps)),
      (p) => value(rep(p)),
      discrete,
      undefined,
      hasAnchor,
    );

  const planets = {} as Record<Graha, Segmented<PlanetFact>>;
  for (const g of GRAHAS) {
    planets[g] = segs(
      (id) =>
        id.startsWith(`${g}.`) &&
        !id.endsWith('.D7') &&
        !id.endsWith('.D9') &&
        !id.endsWith('.D10'),
      (c) => single(c.planets[g]),
      planetKey,
    );
  }
  const lagnaFrame = w.timeKnown
    ? segs(
        (id) => id === 'Lagna.sign' || id === 'Lagna.D9' || signFields(id),
        (c) => {
          if (c.lagnaFrame === undefined) throw new Error('lagna frame missing with a known time');
          return single(c.lagnaFrame);
        },
        lagnaKey,
      )
    : undefined;
  const vargaDeps: Readonly<Record<CoreVargaId, (id: string) => boolean>> = {
    D1: (id) => id.endsWith('.sign'),
    D7: (id) => id.endsWith('.D7'),
    D9: (id) => id.endsWith('.D9') || signFields(id),
    D10: (id) => id.endsWith('.D10'),
  };
  const vargas = {} as Record<CoreVargaId, Segmented<VargaChart>>;
  for (const v of ['D1', 'D7', 'D9', 'D10'] as const) {
    vargas[v] = segs(vargaDeps[v], (c) => single(c.vargas[v]), vargaKey);
  }
  const aspects = segs(
    signFields,
    (c) => single(c.aspects),
    (v) => JSON.stringify(v),
  );
  const rashiDrishti: Segmented<readonly RashiAspect[]> = segs(
    signFields,
    (c) => single(c.rashiDrishti),
    (v) => JSON.stringify(v),
  );
  const conjunctions = segs(
    signFields,
    (c) => single(c.conjunctions),
    (v) => JSON.stringify(v),
  );

  // ---- dasha
  const moonAt = (t: number): number => sampler.at('Moon', t).lon;
  const mdPieces = piecesOf(
    t0,
    t1,
    edgesFor((id) => id === 'Moon.nakshatra'),
  );
  const balanceYears = (t: number): number => vimshottariBalance(moonAt(t)).years;
  const balance = toSegmented(
    mdPieces,
    (p) => {
      const a = balanceYears(p.from);
      const b = balanceYears(p.endSide);
      return {
        lord: vimshottariBalance(moonAt((p.from + p.endSide) / 2)).lord,
        yearsMin: Math.min(a, b),
        yearsMax: Math.max(a, b),
      };
    },
    (v) => v.lord,
  );
  const periods = toSegmented(
    mdPieces,
    (p): readonly Period[] => {
      const a = vimshottari(moonAt(p.from), julianDayUt(p.from), profile).spans;
      const b =
        p.endSide === p.from
          ? a
          : vimshottari(moonAt(p.endSide), julianDayUt(p.endSide), profile).spans;
      return a.map((s, i) => periodOver(s, b.length === a.length ? b[i] : undefined));
    },
    (v) => v[0]?.lord ?? '',
    widenPeriods,
  );
  const currentAt = (t: number): readonly [DashaSpan, DashaSpan, DashaSpan] => {
    const d = dashaAt(moonAt(t), julianDayUt(t), asOfJd, profile);
    if (d === undefined) {
      throw new ChartError([
        {
          code: 'ASOF_BEYOND_DASHA',
          severity: 'error',
          message: 'asOf is beyond the computed dasha periods',
          path: '/asOf',
        },
      ]);
    }
    return d;
  };
  const currentAsOf = toSegmented(
    piecesOf(
      t0,
      t1,
      edgesFor((id) => id === 'dasha.current'),
    ),
    (p): readonly [Period, Period, Period] => {
      const a = currentAt(p.from);
      const b = currentAt(p.endSide);
      return [periodOver(a[0], b[0]), periodOver(a[1], b[1]), periodOver(a[2], b[2])];
    },
    (v) => v.map((x) => x.lord).join('/'),
    widenPeriods,
  );
  const dasha: DashaFacts = { balance, periods, currentAsOf };

  // ---- 4. events
  const changes: BoundaryEvent[] = crossings
    .map((c) => {
      const f = byField.get(c.field);
      const at = edgeOf(c).at;
      const e: BoundaryEvent = {
        kind: f?.kind ?? 'dasha-lord',
        ...(f?.point === undefined ? {} : { graha: f.point }),
        atUtc: isoUtcMs(at),
        atLocal: isoLocalMs(at + w.offsetAt(Math.floor(at))),
        from: f === undefined ? String(c.from) : f.label(c.from),
        to: f === undefined ? String(c.to) : f.label(c.to),
      };
      return { at, e };
    })
    .sort((a, b) => a.at - b.at)
    .map((x) => x.e);

  // ---- stated instant: margins, time-sensitive facts
  let stated: ChartFacts | undefined;
  const timeSensitive: TimeSensitiveFact[] = [];
  if (w.stated !== undefined) {
    const e = evaluateFull(w.stated);
    stated = e.value;
    diagnostics.push(...e.diagnostics.filter((d) => d.code === 'BOUNDARY_NEAR'));
    const m = single(stated.margins);
    for (const [point, detail] of Object.entries(m) as [
      PointKey,
      NonNullable<(typeof m)[PointKey]>,
    ][]) {
      // Same paths as the BOUNDARY_NEAR diagnostics of computeChartFacts.
      for (const margin of Object.values(detail)) {
        if (margin.minutes < profile.timeSensitiveMinutes) {
          const varga =
            margin.boundary === 'saptamsa'
              ? 'D7'
              : margin.boundary === 'navamsa'
                ? 'D9'
                : margin.boundary === 'dasamsa'
                  ? 'D10'
                  : undefined;
          timeSensitive.push({
            point,
            path:
              varga !== undefined
                ? `/vargas/${varga}/margins/${point}`
                : point === 'Lagna'
                  ? '/lagnaFrame/lagna'
                  : `/planets/${point}`,
            margin,
          });
        }
      }
    }
  }

  // ---- summary
  const lords = [...new Set(balance.map((s) => s.value.lord))];
  const summary: UncertaintySummary = {
    window: [isoUtcMs(t0), isoUtcMs(t1)],
    windowLocal: [isoLocalMs(t0 + w.offsetAt(t0)), isoLocalMs(t1 + w.offsetAt(t1))],
    durationSec: t1 - t0,
    dashaBalance: {
      yearsMin: Math.min(...balance.map((s) => s.value.yearsMin)),
      yearsMax: Math.max(...balance.map((s) => s.value.yearsMax)),
      lords,
    },
    timeSensitive,
    stats: {
      fields: fields.length,
      crossings: crossings.length,
      ephemerisSamples: sampler.evaluations,
      chartEvaluations: evals.size,
      incomplete,
      debounced,
    },
  };

  const first = representativeAt(t0).chart;
  return {
    chart: {
      provenance: first.provenance,
      ...(lagnaFrame === undefined ? {} : { lagnaFrame }),
      planets,
      vargas,
      aspects,
      rashiDrishti,
      conjunctions,
      dasha,
    },
    ...(stated === undefined ? {} : { stated }),
    changes,
    summary,
    crossings,
    representativeAt,
    segmentBy: (deps, value, discrete, merge) =>
      toSegmented(
        piecesOf(t0, t1, edgesFor(deps)),
        (p) => value({ ...repWithin(p), span: { from: p.from, endSide: p.endSide } }),
        discrete,
        merge,
        hasAnchor,
      ),
    diagnostics,
    sampler,
  };
}
