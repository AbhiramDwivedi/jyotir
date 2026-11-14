/**
 * Transits over a report window (M6b): sign segments of each transiting graha with exact
 * ingress instants, houses counted whole-sign from the natal lagna and from the natal Moon sign,
 * stations, and Saturn's Moon-relative periods (Sade Sati, Kantaka and Ashtama dhaiya).
 *
 * Definitions (popular North Indian usage; not a BPHS rule):
 * - Sade Sati: Saturn in the 12th, 1st and 2nd sign from the natal Moon sign, phases rising
 *   (12th), peak (1st) and setting (2nd).
 * - Kantaka (Ardhashtama) dhaiya: Saturn in the 4th from the Moon. Ashtama Shani: the 8th.
 *
 * Instants are UTC. Segment and window intervals are half-open [fromUtc, toUtc).
 */
import type { Swe } from '@jyotir/swe-wasm';
import type { ZoneLoader } from '@jyotir/tzdata';
import type {
  BirthInput,
  Diagnostic,
  HouseNumber,
  IsoDate,
  IsoUtc,
  NonEmpty,
  Result,
  SignIndex,
} from '../contracts.js';
import { isoToJd, jdToIsoUtc } from '../chart/instant.js';
import { houseFrom } from '../chart/zodiac.js';
import type { FullFacts } from '../facts.js';
import { NORTH_INDIAN_V1, type ConventionProfile } from '../profile/north-indian.js';
import { daysFromCivil, JD_UNIX_EPOCH, parseIsoDate, SECONDS_PER_DAY } from '../time/civil.js';
import { typeAtUtc } from '../time/zone.js';
import {
  ketuFromRahu,
  searchBody,
  STATIONING_GRAHAS,
  TRANSIT_GRAHAS,
  TransitError,
  type BodySearch,
  type SearchOptions,
  type TransitGraha,
} from './search.js';

/** A half-open UTC interval [fromUtc, toUtc). */
export interface TransitWindow {
  readonly fromUtc: IsoUtc;
  readonly toUtc: IsoUtc;
}

/** The natal reference points transits are counted from. */
export interface TransitNatal {
  readonly moonSign: SignIndex;
  /** Absent when the birth time is unknown (no lagna). */
  readonly lagnaSign?: SignIndex;
  /** Birth instant (the stated instant; local noon for an unknown time). */
  readonly birthUtc: IsoUtc;
  /** True when the Moon sign changes inside the birth-time window (moonSign is at birthUtc). */
  readonly moonSignVaries: boolean;
  /** True when the lagna sign changes inside the birth-time window (lagnaSign is at birthUtc). */
  readonly lagnaSignVaries: boolean;
}

/** One stay of a graha in one sign. fromUtc/toUtc are the true ingress instants, not clipped. */
export interface SignSegment {
  readonly graha: TransitGraha;
  readonly sign: SignIndex;
  readonly fromUtc: IsoUtc;
  readonly toUtc: IsoUtc;
  readonly houseFromLagna?: HouseNumber;
  readonly houseFromMoon: HouseNumber;
  /** The segment began before the window start (fromUtc is still the true ingress). */
  readonly startsBeforeWindow: boolean;
  /** The segment ends after the window end (toUtc is still the true ingress). */
  readonly endsAfterWindow: boolean;
  /** No ingress was found before the window within the search pad: fromUtc is the pad edge. */
  readonly openStart?: true;
  /** No ingress was found after the window within the search pad: toUtc is the pad edge. */
  readonly openEnd?: true;
}

export interface SignIngress {
  readonly graha: TransitGraha;
  readonly atUtc: IsoUtc;
  readonly from: SignIndex;
  readonly to: SignIndex;
  /** Entered moving backward (a retrograde re-entry; the mean nodes always move backward). */
  readonly retrograde: boolean;
  readonly houseFromLagna?: HouseNumber;
  readonly houseFromMoon: HouseNumber;
}

export interface Station {
  readonly graha: TransitGraha;
  readonly atUtc: IsoUtc;
  /** 'retrograde': turns backward; 'direct': turns forward again. */
  readonly kind: 'retrograde' | 'direct';
  readonly sign: SignIndex;
  /** Sidereal longitude at the station, degrees. */
  readonly lon: number;
}

export type SaturnMoonKind = 'sade-sati' | 'kantaka' | 'ashtama';
export type SadeSatiPhase = 'rising' | 'peak' | 'setting';

/** One continuous stay of Saturn in one sign of a Moon-relative period. */
export interface SaturnMoonSegment {
  /** 'whole' for the dhaiyas, which have no phases. */
  readonly phase: SadeSatiPhase | 'whole';
  readonly houseFromMoon: HouseNumber;
  readonly sign: SignIndex;
  readonly fromUtc: IsoUtc;
  readonly toUtc: IsoUtc;
}

/**
 * One Sade Sati or dhaiya, from Saturn's first entry to its last exit (retrograde excursions out
 * and back are merged into one span; `segments` keeps every stay, so the excursions are the gaps).
 */
export interface SaturnMoonSpan {
  readonly kind: SaturnMoonKind;
  readonly fromUtc: IsoUtc;
  readonly toUtc: IsoUtc;
  readonly segments: readonly [SaturnMoonSegment, ...SaturnMoonSegment[]];
  /** Sade Sati only: each phase from its first entry to its last exit (may overlap on re-entry). */
  readonly phases?: Readonly<Partial<Record<SadeSatiPhase, TransitWindow>>>;
}

export interface TransitReport {
  readonly window: TransitWindow;
  readonly natal: TransitNatal;
  /** Sign segments overlapping the window, per graha, in time order. */
  readonly planets: Readonly<Record<TransitGraha, readonly SignSegment[]>>;
  /** Ingresses inside the window, all grahas, in time order. */
  readonly ingresses: readonly SignIngress[];
  /** Stations of Mars, Mercury, Jupiter, Venus and Saturn inside the window, in time order. */
  readonly stations: readonly Station[];
  readonly saturn: {
    /** Moon-relative Saturn periods overlapping the window. */
    readonly inWindow: readonly SaturnMoonSpan[];
    /** Every Moon-relative Saturn period overlapping [birth, birth + lifeYears]. */
    readonly lifetime: readonly SaturnMoonSpan[];
  };
}

export interface TransitOptions {
  readonly window: TransitWindow;
  readonly profile?: ConventionProfile;
  /** Overrides the profile's default node. */
  readonly node?: 'mean' | 'true';
  /** Years after birth covered by saturn.lifetime (default 100). */
  readonly lifeYears?: number;
}

const YEAR_DAYS = 365.25;
/** Search pad (days) on each side of the window: longer than the body's longest stay in a sign. */
const PAD_DAYS: Readonly<Record<Exclude<TransitGraha, 'Ketu'>, number>> = {
  Sun: 40,
  Mercury: 120,
  Venus: 200,
  Mars: 300,
  Jupiter: 500,
  Rahu: 650,
  Saturn: 1200,
};
/** Saturn's scan pad around the lifetime: longer than any Moon-relative period (7.5 y + retro). */
const SATURN_LIFE_PAD_DAYS = 9 * YEAR_DAYS;
/** Stays of one kind separated by less than this are one period (a retrograde excursion). */
const MERGE_GAP_DAYS = 3 * YEAR_DAYS;

const KIND_BY_HOUSE: Readonly<Partial<Record<number, SaturnMoonKind>>> = {
  12: 'sade-sati',
  1: 'sade-sati',
  2: 'sade-sati',
  4: 'kantaka',
  8: 'ashtama',
};
const PHASE_BY_HOUSE: Readonly<Partial<Record<number, SadeSatiPhase>>> = {
  12: 'rising',
  1: 'peak',
  2: 'setting',
};

const iso = (jd: number): IsoUtc => jdToIsoUtc(jd);
const house = (sign: SignIndex, ref: SignIndex): HouseNumber => houseFrom(sign, ref) as HouseNumber;

interface JdSegment {
  readonly sign: SignIndex;
  readonly fromJd: number;
  readonly toJd: number;
  readonly openStart: boolean;
  readonly openEnd: boolean;
}

/** The scan [a, b] cut into sign stays at each ingress. */
function jdSegments(s: BodySearch, a: number, b: number): JdSegment[] {
  const out: JdSegment[] = [];
  let sign = s.startSign;
  let from = a;
  for (const x of s.ingresses) {
    out.push({ sign, fromJd: from, toJd: x.jd, openStart: from === a, openEnd: false });
    sign = x.to;
    from = x.jd;
  }
  out.push({ sign, fromJd: from, toJd: b, openStart: from === a, openEnd: true });
  return out;
}

/** Saturn's stays merged into Moon-relative periods. */
function saturnMoonSpans(
  segs: readonly JdSegment[],
  moonSign: SignIndex,
): { readonly span: SaturnMoonSpan; readonly fromJd: number; readonly toJd: number }[] {
  type Open = { kind: SaturnMoonKind; fromJd: number; toJd: number; segs: SaturnMoonSegment[] };
  const done: Open[] = [];
  let cur: Open | undefined;
  for (const s of segs) {
    const h = house(s.sign, moonSign);
    const kind = KIND_BY_HOUSE[h];
    if (kind === undefined) continue;
    const seg: SaturnMoonSegment = {
      phase: kind === 'sade-sati' ? (PHASE_BY_HOUSE[h] ?? 'whole') : 'whole',
      houseFromMoon: h,
      sign: s.sign,
      fromUtc: iso(s.fromJd),
      toUtc: iso(s.toJd),
    };
    if (cur !== undefined && cur.kind === kind && s.fromJd - cur.toJd < MERGE_GAP_DAYS) {
      cur.segs.push(seg);
      cur.toJd = s.toJd;
    } else {
      if (cur !== undefined) done.push(cur);
      cur = { kind, fromJd: s.fromJd, toJd: s.toJd, segs: [seg] };
    }
  }
  if (cur !== undefined) done.push(cur);
  return done.map((o) => {
    const [first, ...rest] = o.segs as [SaturnMoonSegment, ...SaturnMoonSegment[]];
    const base: SaturnMoonSpan = {
      kind: o.kind,
      fromUtc: iso(o.fromJd),
      toUtc: iso(o.toJd),
      segments: [first, ...rest],
    };
    const jds = { fromJd: o.fromJd, toJd: o.toJd };
    if (o.kind !== 'sade-sati') return { span: base, ...jds };
    const phases: Partial<Record<SadeSatiPhase, TransitWindow>> = {};
    for (const p of ['rising', 'peak', 'setting'] as const) {
      const ps = o.segs.filter((s) => s.phase === p);
      const a = ps[0];
      const z = ps[ps.length - 1];
      if (a !== undefined && z !== undefined) phases[p] = { fromUtc: a.fromUtc, toUtc: z.toUtc };
    }
    return { span: { ...base, phases }, ...jds };
  });
}

const fail = <T>(d: Diagnostic, ...more: Diagnostic[]): Result<T> => ({
  ok: false,
  diagnostics: [d, ...more] as NonEmpty<Diagnostic>,
});

/** Transits of every graha but the Moon over `opts.window`, counted from `natal`. */
export function computeTransits(
  swe: Swe,
  natal: TransitNatal,
  opts: TransitOptions,
): Result<TransitReport> {
  const profile = opts.profile ?? NORTH_INDIAN_V1;
  const search: SearchOptions = {
    sidMode: profile.ayanamsa.seSidMode,
    node: opts.node ?? profile.node.default,
  };
  const w0 = isoToJd(opts.window.fromUtc);
  const w1 = isoToJd(opts.window.toUtc);
  const birthJd = isoToJd(natal.birthUtc);
  if (Number.isNaN(w0) || Number.isNaN(w1) || !(w0 < w1) || Number.isNaN(birthJd)) {
    return fail({
      code: 'INVALID_INPUT',
      severity: 'error',
      message: 'transit window must be two ISO UTC instants with fromUtc < toUtc',
      path: '/window',
    });
  }
  const lifeYears = opts.lifeYears ?? 100;
  const lifeEnd = birthJd + lifeYears * YEAR_DAYS;
  const houses = (sign: SignIndex) => ({
    ...(natal.lagnaSign === undefined ? {} : { houseFromLagna: house(sign, natal.lagnaSign) }),
    houseFromMoon: house(sign, natal.moonSign),
  });

  try {
    const planets = {} as Record<TransitGraha, SignSegment[]>;
    const ingresses: SignIngress[] = [];
    const stations: Station[] = [];
    let saturnSegs: JdSegment[] = [];

    const searches: [TransitGraha, BodySearch, number, number][] = [];
    for (const g of TRANSIT_GRAHAS) {
      if (g === 'Ketu') continue;
      let a = w0 - PAD_DAYS[g];
      let b = w1 + PAD_DAYS[g];
      if (g === 'Saturn') {
        a = Math.min(a, birthJd - SATURN_LIFE_PAD_DAYS);
        b = Math.max(b, lifeEnd + SATURN_LIFE_PAD_DAYS);
      }
      const s = searchBody(swe, g, a, b, search, [w0, w1]);
      searches.push([g, s, a, b]);
      if (g === 'Rahu') searches.push(['Ketu', ketuFromRahu(s), a, b]);
    }

    for (const [g, s, a, b] of searches) {
      const segs = jdSegments(s, a, b);
      if (g === 'Saturn') saturnSegs = segs;
      planets[g] = segs
        .filter((x) => x.toJd > w0 && x.fromJd < w1)
        .map((x) => ({
          graha: g,
          sign: x.sign,
          fromUtc: iso(x.fromJd),
          toUtc: iso(x.toJd),
          ...houses(x.sign),
          startsBeforeWindow: x.fromJd < w0,
          endsAfterWindow: x.toJd > w1,
          ...(x.openStart ? { openStart: true as const } : {}),
          ...(x.openEnd ? { openEnd: true as const } : {}),
        }));
      for (const x of s.ingresses) {
        if (x.jd < w0 || x.jd >= w1) continue;
        ingresses.push({
          graha: g,
          atUtc: iso(x.jd),
          from: x.from,
          to: x.to,
          retrograde: x.retrograde,
          ...houses(x.to),
        });
      }
      if (STATIONING_GRAHAS.includes(g)) {
        for (const st of s.stations) {
          if (st.jd < w0 || st.jd >= w1) continue;
          stations.push({
            graha: g,
            atUtc: iso(st.jd),
            kind: st.kind,
            sign: Math.floor(st.lon / 30) as SignIndex,
            lon: st.lon,
          });
        }
      }
    }
    ingresses.sort((x, y) => x.atUtc.localeCompare(y.atUtc));
    stations.sort((x, y) => x.atUtc.localeCompare(y.atUtc));

    const spans = saturnMoonSpans(saturnSegs, natal.moonSign);
    const report: TransitReport = {
      window: opts.window,
      natal,
      planets,
      ingresses,
      stations,
      saturn: {
        inWindow: spans.filter((s) => s.toJd > w0 && s.fromJd < w1).map((s) => s.span),
        lifetime: spans.filter((s) => s.toJd > birthJd && s.fromJd < lifeEnd).map((s) => s.span),
      },
    };
    const diagnostics: Diagnostic[] = [];
    const varies = (what: string, path: string, uses: string): void => {
      diagnostics.push({
        code: 'FACT_SEGMENTED',
        severity: 'warning',
        message: `The natal ${what} changes inside the possible birth-time window; ${uses} assume the sign at the stated time`,
        path,
      });
    };
    if (natal.moonSignVaries) {
      varies(
        'Moon sign',
        '/natal/moonSign',
        'houses from the Moon and the Sade Sati and dhaiya periods',
      );
    }
    if (natal.lagnaSignVaries) {
      varies('lagna sign', '/natal/lagnaSign', 'houses from the lagna');
    }
    return { ok: true, value: report, diagnostics };
  } catch (e) {
    if (e instanceof TransitError) {
      const [d, ...more] = e.diagnostics;
      if (d !== undefined) return fail(d, ...more);
    }
    throw e;
  }
}

/**
 * The default report window: 1 January of the asOf year, 00:00 local, to 1 January two years
 * later (so through 31 December of the following year), in the chart's time zone.
 * `offsetAt(utcSec)` gives the zone's UTC offset in seconds at a UTC instant.
 */
export function defaultTransitWindow(
  asOf: IsoDate,
  offsetAt: (utcSec: number) => number,
): TransitWindow | undefined {
  const d = parseIsoDate(asOf);
  if (d === undefined) return undefined;
  const at = (y: number): IsoUtc => {
    const local = daysFromCivil(y, 1, 1) * SECONDS_PER_DAY;
    const utc = local - offsetAt(local - offsetAt(local));
    return iso(utc / SECONDS_PER_DAY + JD_UNIX_EPOCH);
  };
  return { fromUtc: at(d.y), toUtc: at(d.y + 2) };
}

/** The natal Moon and lagna signs at the stated instant (local noon for an unknown time). */
export function transitNatalFromFacts(facts: FullFacts): TransitNatal {
  const t = facts.resolved.utc;
  const ms = Date.parse(t);
  const at = <T>(segs: readonly { fromUtc: IsoUtc; toUtc: IsoUtc; value: T }[]): T => {
    const hit =
      segs.find((s) => Date.parse(s.fromUtc) <= ms && ms < Date.parse(s.toUtc)) ??
      segs[segs.length - 1];
    if (hit === undefined) throw new Error('empty Segmented');
    return hit.value;
  };
  const moon = facts.planets.Moon;
  const lagna = facts.lagnaFrame;
  const moonSigns = new Set(moon.map((s) => s.value.sign));
  const lagnaSigns = new Set((lagna ?? []).map((s) => s.value.lagna.sign));
  return {
    moonSign: at(moon).sign,
    ...(lagna === undefined ? {} : { lagnaSign: at(lagna).lagna.sign }),
    birthUtc: t,
    moonSignVaries: moonSigns.size > 1,
    lagnaSignVaries: lagnaSigns.size > 1,
  };
}

export interface TransitDeps {
  readonly swe: Swe;
  readonly loader: ZoneLoader;
  readonly profile?: ConventionProfile;
}

/**
 * Transits for a chart already computed by computeFactsWith: the natal signs come from `facts`,
 * the node from the facts' provenance, and the default window from input.asOf in the chart's
 * time zone (place.tz loaded through the loader; a fixed offset for an override or LMT).
 */
export async function computeTransitsWith(
  input: BirthInput,
  facts: FullFacts,
  deps: TransitDeps,
  opts: { readonly window?: TransitWindow; readonly lifeYears?: number } = {},
): Promise<Result<TransitReport>> {
  let window = opts.window;
  if (window === undefined) {
    const fixed = facts.resolved.offsetSec;
    let offsetAt: (utcSec: number) => number = () => fixed;
    const tz = input.place.tz;
    if (facts.resolved.offsetSource === 'tzdb' && tz !== undefined) {
      const z = await deps.loader.zone(tz);
      if (!z.ok) {
        return fail({
          code: 'TZ_UNKNOWN_ZONE',
          severity: 'error',
          message: z.message,
          path: '/place/tz',
          data: { tz, reason: z.error },
        });
      }
      const table = z.value;
      offsetAt = (t: number): number => typeAtUtc(table, t).offsetSec;
    }
    window = defaultTransitWindow(input.asOf, offsetAt);
    if (window === undefined) {
      return fail({
        code: 'INVALID_INPUT',
        severity: 'error',
        message: 'asOf is not an ISO date',
        path: '/asOf',
      });
    }
  }
  return computeTransits(deps.swe, transitNatalFromFacts(facts), {
    window,
    ...(deps.profile === undefined ? {} : { profile: deps.profile }),
    node: facts.provenance.node,
    ...(opts.lifeYears === undefined ? {} : { lifeYears: opts.lifeYears }),
  });
}
