/**
 * The BPHS dashas of group B beside Vimshottari (docs/handoff/bphs-b.md): Ashtottari and Yogini
 * from the Moon (ADR 0021), and the Jaimini rashi dashas Chara and Narayana from the lagna and the
 * grahas' signs (ADR 0022). Each is a FactsExtension, segmented over the birth-time window.
 *
 * Periods carry TimeBounds over their segment, as DashaFacts.periods does: the Moon dashas are
 * evaluated at both ends of each piece (the dates move monotonically with the Moon), the rashi
 * dashas start at birth, so their dates shift one for one with the birth instant.
 *
 * Every scan field here is ownSegmentsOnly, so the existing families keep their segments and
 * representative instants (bphs-a.md).
 */
import type { Graha, IsoUtc, Result, SignIndex, TimeBounds } from './contracts.js';
import type { ChartFacts } from './chart/facts.js';
import { isoToJd, jdToIsoUtc } from './chart/instant.js';
import { GRAHAS, SIGN_LORDS, SIGNS } from './chart/tables.js';
import { signIndex } from './chart/zodiac.js';
import { ashtottari, ashtottariApplies } from './dasha/ashtottari.js';
import { charaDasha } from './dasha/chara.js';
import { narayanaDasha } from './dasha/narayana.js';
import type { Direction, RashiDashaInput, RashiDashaSpan } from './dasha/rashi-dasha.js';
import { yogini } from './dasha/yogini.js';
import type { ConventionProfile } from './profile/north-indian.js';
import { julianDayUt } from './time/civil.js';
import type { ExtensionInstant, FactsExtension } from './uncertainty/extension.js';
import type { FactField, FieldContext } from './uncertainty/fields.js';

export type OtherDashaSystem = 'ashtottari' | 'yogini' | 'chara' | 'narayana';

/** One MD or AD of a dasha other than Vimshottari. */
export interface OtherPeriod {
  readonly level: 'MD' | 'AD';
  /** The lord (Ashtottari), the yogini (Yogini) or the sign name (Chara, Narayana). */
  readonly name: string;
  /** The ruling graha: the lord, or the yogini's planet. Absent for the rashi dashas. */
  readonly lord?: Graha;
  /** The sign of a rashi dasha period. */
  readonly sign?: SignIndex;
  /** Nominal length in years (the whole period, also for an MD that began before birth). */
  readonly years: number;
  /** Over the segment's birth instants; equal bounds for an exact time. */
  readonly start: TimeBounds;
  /** Exclusive. */
  readonly end: TimeBounds;
}

export interface OtherDashaValue {
  readonly system: OtherDashaSystem;
  /** MDs, each followed by its ADs, up to the 120-year horizon (no PDs). */
  readonly periods: readonly OtherPeriod[];
  /** The MD and AD covering BirthInput.asOf; absent when asOf is past the horizon. */
  readonly currentAsOf?: readonly [OtherPeriod, OtherPeriod];
}

export interface AshtottariValue extends OtherDashaValue {
  readonly system: 'ashtottari';
  /**
   * BPHS 46.17: Rahu in a kendra or trikona from the lagna lord, not in the lagna. Absent without
   * a lagna. The dasha is computed either way.
   */
  readonly applies?: boolean;
}

export interface RashiDashaValue extends OtherDashaValue {
  readonly system: 'chara' | 'narayana';
  /** The first MD sign: the lagna (Chara) or the stronger of lagna and 7th (Narayana). */
  readonly startSign: SignIndex;
  readonly direction: Direction;
}

/** The four group B dashas; Chara and Narayana only when the lagna is known. */
export interface OtherDashas {
  readonly ashtottari: AshtottariValue;
  readonly yogini: OtherDashaValue;
  readonly chara?: RashiDashaValue;
  readonly narayana?: RashiDashaValue;
}

// ---------------------------------------------------------------- shared

interface RawSpan {
  readonly level: string;
  readonly name: string;
  readonly lord?: Graha;
  readonly sign?: SignIndex;
  readonly startJd: number;
  readonly endJd: number;
}

const minMax = (a: IsoUtc, b: IsoUtc): TimeBounds =>
  a <= b ? { earliest: a, latest: b } : { earliest: b, latest: a };

function periodOver(a: RawSpan, b: RawSpan, yearDays: number): OtherPeriod {
  return {
    level: a.level as 'MD' | 'AD',
    name: a.name,
    ...(a.lord === undefined ? {} : { lord: a.lord }),
    ...(a.sign === undefined ? {} : { sign: a.sign }),
    years: (a.endJd - a.startJd) / yearDays,
    start: minMax(jdToIsoUtc(a.startJd), jdToIsoUtc(b.startJd)),
    end: minMax(jdToIsoUtc(a.endJd), jdToIsoUtc(b.endJd)),
  };
}

const holds = (s: RawSpan, jd: number): boolean => s.startJd <= jd && jd < s.endJd;

/** MD and AD lords (names) covering jd, 'none' past the horizon: the key of the current fields. */
function currentKey(spans: readonly RawSpan[], jd: number): string {
  const md = spans.find((s) => s.level === 'MD' && holds(s, jd));
  const ad = spans.find((s) => s.level === 'AD' && holds(s, jd));
  return md === undefined || ad === undefined ? 'none' : `${md.name}/${ad.name}`;
}

/** Periods over a piece from the spans at its two ends (equal names, index by index). */
function overPiece(
  a: readonly RawSpan[],
  b: readonly RawSpan[],
  asOfJd: number,
  yearDays: number,
): Pick<OtherDashaValue, 'periods' | 'currentAsOf'> {
  const n = Math.min(a.length, b.length);
  const periods: OtherPeriod[] = [];
  let md: OtherPeriod | undefined;
  let ad: OtherPeriod | undefined;
  for (let i = 0; i < n; i++) {
    const x = a[i];
    const y = b[i];
    if (x === undefined || y === undefined || x.name !== y.name) break;
    const p = periodOver(x, y, yearDays);
    periods.push(p);
    if (holds(x, asOfJd)) {
      if (x.level === 'MD') md = p;
      else ad = p;
    }
  }
  return {
    periods,
    ...(md === undefined || ad === undefined ? {} : { currentAsOf: [md, ad] as const }),
  };
}

const widen = (a: TimeBounds, b: TimeBounds): TimeBounds => ({
  earliest: a.earliest <= b.earliest ? a.earliest : b.earliest,
  latest: a.latest >= b.latest ? a.latest : b.latest,
});
const widenPeriod = (a: OtherPeriod, b: OtherPeriod): OtherPeriod => ({
  ...a,
  start: widen(a.start, b.start),
  end: widen(a.end, b.end),
});

/** Merges two adjacent pieces with equal projections: bounds widen, names are equal. */
function mergeValues<V extends OtherDashaValue>(a: V, b: V): V {
  const n = Math.min(a.periods.length, b.periods.length);
  const periods = a.periods.slice(0, n).map((p, i) => {
    const q = b.periods[i];
    return q === undefined ? p : widenPeriod(p, q);
  });
  const c = a.currentAsOf;
  const d = b.currentAsOf;
  return {
    ...a,
    periods,
    ...(c === undefined || d === undefined
      ? {}
      : { currentAsOf: [widenPeriod(c[0], d[0]), widenPeriod(c[1], d[1])] as const }),
  };
}

const discreteOf = (v: OtherDashaValue): string =>
  JSON.stringify([
    v.periods.map((p) => p.name),
    v.currentAsOf?.map((p) => p.name) ?? null,
    'applies' in v ? ((v as AshtottariValue).applies ?? null) : null,
    'startSign' in v ? [(v as RashiDashaValue).startSign, (v as RashiDashaValue).direction] : null,
  ]);

const SYSTEM_LABEL: Readonly<Record<OtherDashaSystem, string>> = {
  ashtottari: 'Ashtottari',
  yogini: 'Yogini',
  chara: 'Chara',
  narayana: 'Narayana',
};

/** The MD/AD at asOf of one system, as a scan field (kind 'dasha-other-current'). */
function currentField(
  system: OtherDashaSystem,
  stepSec: number,
  excludes: (dtDays: number) => boolean,
  spansAt: (t: number) => readonly RawSpan[],
  asOfJd: number,
): FactField {
  return {
    id: `${system}.current`,
    kind: 'dasha-other-current',
    stepSec,
    sample: (t) => t,
    key: (t) => currentKey(spansAt(t), asOfJd),
    excludes: (_a, _b, dt) => excludes(dt),
    ownSegmentsOnly: true,
    label: (k) => `${SYSTEM_LABEL[system]} MD/AD ${String(k)}`,
  };
}

const signName = (s: SignIndex): string => SIGNS[s];

// ---------------------------------------------------------------- Moon dashas

function ashtottariSpans(moonLon: number, jd: number, profile: ConventionProfile): RawSpan[] {
  return ashtottari(moonLon, jd, profile)
    .spans.filter((s) => s.level !== 'PD')
    .map((s) => ({
      level: s.level,
      name: s.lord,
      lord: s.lord,
      startJd: s.startJd,
      endJd: s.endJd,
    }));
}

function yoginiSpans(moonLon: number, jd: number, profile: ConventionProfile): RawSpan[] {
  return yogini(moonLon, jd, profile)
    .spans.filter((s) => s.level !== 'PD')
    .map((s) => ({
      level: s.level,
      name: s.yogini,
      lord: s.lord,
      startJd: s.startJd,
      endJd: s.endJd,
    }));
}

type MoonSpans = (moonLon: number, jd: number, profile: ConventionProfile) => RawSpan[];

/** The Moon's longitude at t: the scan's sampler, or the chart at the representative instant. */
const moonLonAt = (at: ExtensionInstant, t: number): number =>
  at.lonAt?.('Moon', t) ?? at.chart.planets.Moon[0].value.lon;

function moonValue(
  at: ExtensionInstant,
  spans: MoonSpans,
): Pick<OtherDashaValue, 'periods' | 'currentAsOf'> {
  const r = at.span ?? { from: at.utcSec, endSide: at.utcSec };
  const a = spans(moonLonAt(at, r.from), julianDayUt(r.from), at.profile);
  const b =
    r.endSide === r.from ? a : spans(moonLonAt(at, r.endSide), julianDayUt(r.endSide), at.profile);
  return overPiece(a, b, isoToJd(at.input.asOf), at.profile.dasha.yearDays);
}

/**
 * The current MD/AD of a Moon dasha moves monotonically with the birth instant: its dates shift by
 * at least years(MD) * yearDays * (Moon speed / arc of the MD) per day of birth time, against +1
 * from the birth instant. That is at least 1 * 365.25 * 11.76 / 13.33 ~ 320 days per day for
 * Yogini (36-year cycle: a repeat needs ~40 days) and 6 * 365.25 * 11.76 / 53.33 ~ 480 days per
 * day for Ashtottari (108 years: ~80 days). Equal keys over a bracket under 4 days prove no change.
 */
const moonExcludes = (dt: number): boolean => dt < 4;

function moonDashaField(
  ctx: FieldContext,
  system: 'ashtottari' | 'yogini',
  spans: MoonSpans,
): FactField {
  return currentField(
    system,
    3600,
    moonExcludes,
    (t) => spans(ctx.sampler.at('Moon', t).lon, julianDayUt(t), ctx.profile),
    ctx.asOfJd,
  );
}

const lagnaSignOf = (chart: ChartFacts): SignIndex | undefined =>
  chart.lagnaFrame?.[0].value.lagna.sign;

export function ashtottariExtension(): FactsExtension<AshtottariValue> {
  return {
    id: 'ashtottari',
    fields: (ctx) => [moonDashaField(ctx, 'ashtottari', ashtottariSpans)],
    // the MD at birth changes with the Moon's nakshatra; applies with the lagna and graha signs
    dependsOn: (id) =>
      id === 'ashtottari.current' || id === 'Moon.nakshatra' || id.endsWith('.sign'),
    evaluate: (at) => {
      const lagna = lagnaSignOf(at.chart);
      const signOf = (g: Graha): SignIndex => at.chart.planets[g][0].value.sign;
      const applies =
        lagna === undefined
          ? undefined
          : ashtottariApplies(signOf('Rahu'), signOf(SIGN_LORDS[lagna] ?? 'Sun'), lagna);
      const value: AshtottariValue = {
        system: 'ashtottari',
        ...moonValue(at, ashtottariSpans),
        ...(applies === undefined ? {} : { applies }),
      };
      return { ok: true, value, diagnostics: [] };
    },
    discrete: discreteOf,
    merge: mergeValues,
  };
}

export function yoginiExtension(): FactsExtension<OtherDashaValue> {
  return {
    id: 'yogini',
    fields: (ctx) => [moonDashaField(ctx, 'yogini', yoginiSpans)],
    dependsOn: (id) => id === 'yogini.current' || id === 'Moon.nakshatra',
    evaluate: (at) => ({
      ok: true,
      value: { system: 'yogini', ...moonValue(at, yoginiSpans) },
      diagnostics: [],
    }),
    discrete: discreteOf,
    merge: mergeValues,
  };
}

// ---------------------------------------------------------------- rashi dashas

interface RashiResult {
  readonly startSign: SignIndex;
  readonly direction: Direction;
  readonly spans: readonly RashiDashaSpan[];
}

type RashiFn = (input: RashiDashaInput, profile: ConventionProfile) => RashiResult;

const charaFn: RashiFn = (input, profile) => {
  const d = charaDasha(input, profile);
  return { startSign: d.start, direction: d.direction, spans: d.spans };
};
const narayanaFn: RashiFn = (input, profile) => {
  const d = narayanaDasha(input, profile);
  return { startSign: d.seed, direction: d.direction, spans: d.spans };
};

const rawRashi = (s: RashiDashaSpan, shiftDays: number): RawSpan => ({
  level: s.level,
  name: signName(s.sign),
  sign: s.sign,
  startJd: s.startJd + shiftDays,
  endJd: s.endJd + shiftDays,
});

/**
 * Within a fixed sign configuration the rashi dasha dates shift one for one with the birth
 * instant, and an AD lasts at least a month, so the key at asOf steps forward at most once in a
 * ten-minute bracket. A lagna or graha sign change can jump the key; a jump and a return inside
 * one bracket would need two sign changes in ten minutes, which the lagna does not make below the
 * scan's latitude bound.
 */
const RASHI_STEP_SEC = 600;
const rashiExcludes = (dt: number): boolean => dt <= RASHI_STEP_SEC / 86400;

function rashiField(ctx: FieldContext, system: 'chara' | 'narayana', fn: RashiFn): FactField {
  const spansAt = (t: number): RawSpan[] => {
    const longitudes = Object.fromEntries(
      GRAHAS.map((g): [Graha, number] => [g, ctx.sampler.at(g, t).lon]),
    ) as Record<Graha, number>;
    const lagnaSign = signIndex(ctx.sampler.at('Lagna', t).lon);
    return fn({ lagnaSign, longitudes, birthJdUt: julianDayUt(t) }, ctx.profile).spans.map((s) =>
      rawRashi(s, 0),
    );
  };
  return currentField(system, RASHI_STEP_SEC, rashiExcludes, spansAt, ctx.asOfJd);
}

function rashiExtension(
  system: 'chara' | 'narayana',
  fn: RashiFn,
  extraDeps: (id: string) => boolean,
): FactsExtension<RashiDashaValue> {
  return {
    id: system,
    fields: (ctx) => (ctx.timeKnown ? [rashiField(ctx, system, fn)] : []),
    dependsOn: (id) => id === `${system}.current` || id.endsWith('.sign') || extraDeps(id),
    evaluate: (at): Result<RashiDashaValue> => {
      const lagnaSign = lagnaSignOf(at.chart);
      if (lagnaSign === undefined) {
        return {
          ok: false,
          diagnostics: [
            {
              code: 'INVALID_INPUT',
              severity: 'error',
              message: `${SYSTEM_LABEL[system]} dasha needs the lagna (a known birth time)`,
              path: '/timeAccuracy',
            },
          ],
        };
      }
      const longitudes = Object.fromEntries(
        GRAHAS.map((g): [Graha, number] => [g, at.chart.planets[g][0].value.lon]),
      ) as Record<Graha, number>;
      const d = fn({ lagnaSign, longitudes, birthJdUt: at.jdUt }, at.profile);
      const r = at.span ?? { from: at.utcSec, endSide: at.utcSec };
      // the sequence is taken at the representative instant and shifted to the piece's ends
      const a = d.spans.map((s) => rawRashi(s, julianDayUt(r.from) - at.jdUt));
      const b = d.spans.map((s) => rawRashi(s, julianDayUt(r.endSide) - at.jdUt));
      const value: RashiDashaValue = {
        system,
        startSign: d.startSign,
        direction: d.direction,
        ...overPiece(a, b, isoToJd(at.input.asOf), at.profile.dasha.yearDays),
      };
      return { ok: true, value, diagnostics: [] };
    },
    discrete: discreteOf,
    merge: mergeValues,
  };
}

export const charaExtension = (): FactsExtension<RashiDashaValue> =>
  rashiExtension('chara', charaFn, () => false);

/** Narayana's sign strength also reads the lords' dignity (moolatrikona degrees). */
export const narayanaExtension = (): FactsExtension<RashiDashaValue> =>
  rashiExtension('narayana', narayanaFn, (id) => id.endsWith('.dignity'));
