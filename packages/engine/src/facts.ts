/**
 * computeFacts: the top-level engine entry point (plan section 5).
 *
 *   BirthInput --resolveBirthTime--> Resolved (instant + possible window)
 *              --segmentChartFacts--> chart, varga and dasha facts as
 *                                     Segmented<T> over the window, with
 *                                     BoundaryEvents and margins
 *              --extensions--------> panchang, avakhada (built in,
 *                                     facts-extensions.ts) and paksha, plus
 *                                     any caller extensions
 *
 * Ambiguous or non-existent local times (TZ_AMBIGUOUS / TZ_GAP) without an
 * ambiguityChoice are returned as the failure diagnostic; nothing is
 * defaulted. An unknown time never assumes noon: the window is the whole
 * local civil day (23 h or 25 h on DST-change days) and every lagna-dependent
 * fact is absent.
 *
 * Extension point: `deps.extensions`. An extension may add scan fields (e.g.
 * tithi, karana, yoga as FactFields with their own keys and exclusion tests),
 * says which field ids start a new segment of its value, and evaluates its
 * value at a representative instant of each segment (with the chart facts of
 * that instant). Panchang and Avakhada are built in this way and land in
 * `FullFacts.panchang` / `.avakhada` (so the result is the full `Facts` of
 * contracts.ts); caller extensions land in `extensions[id]`.
 */
import type { Swe } from '@jyotir/swe-wasm';
import type { ZoneLoader, ZoneTable } from '@jyotir/tzdata';
import type {
  BirthInput,
  Diagnostic,
  Facts,
  NonEmpty,
  Paksha,
  Result,
  Segmented,
} from './contracts.js';
import type { RashiAspect } from './chart/aspects.js';
import type { PointKey } from './chart/facts.js';
import { ENGINE_VERSION } from './chart/facts.js';
import { fnv1a64 } from './chart/fingerprint.js';
import { isoToJd } from './chart/instant.js';
import type { MarginDetail } from './chart/margin.js';
import { NORTH_INDIAN_V1, type ConventionProfile } from './profile/north-indian.js';
import { resolveBirthTime } from './time/resolve.js';
import { julianDayUt } from './time/civil.js';
import { typeAtUtc } from './time/zone.js';
import type { AvakhadaFacts } from './avakhada/avakhada.js';
import type { BirthPanchang } from './panchang/panchang.js';
import {
  avakhadaExtension,
  panchangExtension,
  projectSegments,
  strengthExtension,
  type StrengthValue,
} from './facts-extensions.js';
import {
  aprakashaExtension,
  birthBphsExtension,
  jaiminiExtension,
  shodashavargaExtension,
  type BirthBphsValue,
  type JaiminiValue,
  type ShodashavargaValue,
} from './bphs-extensions.js';
import {
  ashtottariExtension,
  charaExtension,
  narayanaExtension,
  yoginiExtension,
  type AshtottariValue,
  type OtherDashaValue,
  type RashiDashaValue,
} from './dasha-extensions.js';
import type { AprakashaGrahas } from './special/aprakasha.js';
import type { FactsExtension } from './uncertainty/extension.js';
import { SampleError } from './uncertainty/sampler.js';
import {
  ChartError,
  isoToSec,
  segmentChartFacts,
  type UncertaintySummary,
} from './uncertainty/segment.js';

export type { ExtensionInstant, FactsExtension } from './uncertainty/extension.js';

export interface FactsDeps {
  readonly swe: Swe;
  /** The tzdata table for place.tz (needed when the offset comes from tzdb). */
  readonly zone?: ZoneTable;
  readonly profile?: ConventionProfile;
  /** Overrides the profile's default node. */
  readonly node?: 'mean' | 'true';
  readonly extensions?: readonly FactsExtension[];
}

/** Facts without the parts other modules own (panchang, avakhada, paksha), plus uncertainty detail. */
export type CoreFacts = Omit<Facts, 'panchang' | 'avakhada' | 'paksha'> & {
  /** Rashi drishti (BPHS 8.2-5), segmented like aspects. */
  readonly rashiDrishti: Segmented<readonly RashiAspect[]>;
  /** Margins of every boundary kind at the stated instant (absent for an unknown time). */
  readonly margins?: Readonly<Partial<Record<PointKey, MarginDetail>>>;
  /** deg/day at the stated instant (absent for an unknown time). */
  readonly ascendantRate?: number;
  readonly uncertainty: UncertaintySummary;
  readonly extensions: Readonly<Record<string, Segmented<unknown>>>;
};

/**
 * The full Facts of contracts.ts (CoreFacts plus panchang, avakhada and paksha, each Segmented
 * over the window) with the engine's richer panchang and avakhada values.
 */
export type FullFacts = CoreFacts & {
  readonly panchang: Segmented<BirthPanchang>;
  readonly avakhada: Segmented<AvakhadaFacts>;
  readonly paksha: Segmented<Paksha>;
  /** The BPHS coverage of group A (bphs-extensions.ts, docs/handoff/bphs-a.md). */
  readonly bphs: BphsFacts;
};

/** Group A facts, each Segmented over the window (bphs-extensions.ts). */
export interface BphsFacts {
  /** The twelve vargas outside `vargas`, Vimshopaka and the shashtyamsha deities. */
  readonly shodashavarga: Segmented<ShodashavargaValue>;
  /** Chara karakas and karakamsha; arudha padas and argala when the time is known. */
  readonly jaimini: Segmented<JaiminiValue>;
  readonly aprakasha: Segmented<AprakashaGrahas>;
  /**
   * Bhava bala, avasthas, ishta/kashta, special lagnas, Gulika/Mandi and Ashtakavarga
   * shodhana. Absent when the birth time is unknown (all need the lagna or the time of day).
   */
  readonly birth?: Segmented<BirthBphsValue>;
  /** Group B dashas beside Vimshottari (dasha-extensions.ts, docs/handoff/bphs-b.md). */
  readonly ashtottari: Segmented<AshtottariValue>;
  readonly yogini: Segmented<OtherDashaValue>;
  /** Jaimini rashi dashas; absent when the birth time is unknown (they need the lagna). */
  readonly chara?: Segmented<RashiDashaValue>;
  readonly narayana?: Segmented<RashiDashaValue>;
}

const fail = <T>(d: Diagnostic, ...more: Diagnostic[]): Result<T> => ({
  ok: false,
  diagnostics: [d, ...more] as NonEmpty<Diagnostic>,
});

const FAMILY_PATHS = (f: FullFacts): [string, readonly unknown[]][] => [
  ...(f.lagnaFrame === undefined
    ? []
    : [['/lagnaFrame', f.lagnaFrame] as [string, readonly unknown[]]]),
  ...Object.entries(f.planets).map(([g, s]): [string, readonly unknown[]] => [`/planets/${g}`, s]),
  ...Object.entries(f.vargas).map(([v, s]): [string, readonly unknown[]] => [`/vargas/${v}`, s]),
  ['/aspects', f.aspects],
  ['/conjunctions', f.conjunctions],
  ['/dasha/balance', f.dasha.balance],
  ['/dasha/currentAsOf', f.dasha.currentAsOf],
  ['/panchang', f.panchang],
  ['/avakhada', f.avakhada],
  ['/paksha', f.paksha],
  ['/bphs/shodashavarga', f.bphs.shodashavarga],
  ['/bphs/jaimini', f.bphs.jaimini],
  ['/bphs/aprakasha', f.bphs.aprakasha],
  ...(f.bphs.birth === undefined
    ? []
    : [['/bphs/birth', f.bphs.birth] as [string, readonly unknown[]]]),
  ['/bphs/ashtottari', f.bphs.ashtottari],
  ['/bphs/yogini', f.bphs.yogini],
  ...(f.bphs.chara === undefined
    ? []
    : [['/bphs/chara', f.bphs.chara] as [string, readonly unknown[]]]),
  ...(f.bphs.narayana === undefined
    ? []
    : [['/bphs/narayana', f.bphs.narayana] as [string, readonly unknown[]]]),
  ...(f.strength === undefined
    ? []
    : ([
        ['/strength/shadbala', f.strength.shadbala],
        ['/strength/ashtakavarga', f.strength.ashtakavarga],
      ] as [string, readonly unknown[]][])),
  ...Object.entries(f.extensions).map(([id, s]): [string, readonly unknown[]] => [
    `/extensions/${id}`,
    s,
  ]),
];

export function computeFacts(input: BirthInput, deps: FactsDeps): Result<FullFacts> {
  const profile = deps.profile ?? NORTH_INDIAN_V1;
  const node = deps.node ?? profile.node.default;
  const res = resolveBirthTime(input, deps.zone);
  if (!res.ok) return res; // includes TZ_AMBIGUOUS / TZ_GAP without a choice
  const resolved = res.value;
  const timeKnown = input.timeAccuracy !== 'unknown';
  const t0 = isoToSec(resolved.window[0]);
  const t1 = isoToSec(resolved.window[1]);

  const asOfJd = isoToJd(input.asOf);
  if (Number.isNaN(asOfJd)) {
    return fail({
      code: 'INVALID_INPUT',
      severity: 'error',
      message: 'asOf is not an ISO date or UTC instant',
      path: '/asOf',
    });
  }
  if (asOfJd < julianDayUt(t1)) {
    return fail({
      code: 'ASOF_BEFORE_BIRTH',
      severity: 'error',
      message: `asOf precedes the latest possible birth instant ${resolved.window[1]}`,
      path: '/asOf',
      data: { latestBirthUtc: resolved.window[1] },
    });
  }

  const zone = deps.zone;
  const offsetAt =
    resolved.offsetSource === 'tzdb' && zone !== undefined
      ? (t: number): number => typeAtUtc(zone, t).offsetSec
      : (): number => resolved.offsetSec;
  const extensions = deps.extensions ?? [];
  const panchangExt = panchangExtension({
    swe: deps.swe,
    lat: input.place.lat,
    lon: input.place.lon,
    t0,
    t1,
  });
  const avakhadaExt = avakhadaExtension();
  const strengthExt = strengthExtension({
    swe: deps.swe,
    lat: input.place.lat,
    lon: input.place.lon,
    t0,
    t1,
  });
  const place = { swe: deps.swe, lat: input.place.lat, lon: input.place.lon, t0, t1 };
  const builtins: readonly FactsExtension[] = [
    panchangExt,
    avakhadaExt,
    ...(timeKnown ? [strengthExt as FactsExtension] : []),
    shodashavargaExtension(place),
    jaiminiExtension(),
    aprakashaExtension(),
    ...(timeKnown ? [birthBphsExtension(place) as FactsExtension] : []),
    ashtottariExtension(),
    yoginiExtension(),
    ...(timeKnown ? [charaExtension() as FactsExtension, narayanaExtension()] : []),
  ];
  const allExtensions = [...builtins, ...extensions];

  let seg: ReturnType<typeof segmentChartFacts>;
  try {
    seg = segmentChartFacts(
      {
        t0,
        t1,
        ...(timeKnown ? { stated: isoToSec(resolved.utc) } : {}),
        lat: input.place.lat,
        lon: input.place.lon,
        asOf: input.asOf,
        node,
        timeKnown,
        tzdbVersion: resolved.tzdbVersion,
        offsetAt,
      },
      profile,
      deps.swe,
      { extraFields: (ctx) => allExtensions.flatMap((e) => e.fields?.(ctx) ?? []) },
    );
  } catch (e) {
    if (e instanceof ChartError || e instanceof SampleError) {
      const [d, ...more] = e.diagnostics;
      if (d !== undefined) return fail(d, ...more);
    }
    throw e;
  }

  // ---- extensions
  const extOut: Record<string, Segmented<unknown>> = {};
  for (const ext of allExtensions) {
    let failure: readonly Diagnostic[] | undefined;
    const s = seg.segmentBy(
      (id) => ext.dependsOn(id),
      (rep) => {
        const r = ext.evaluate({
          utcSec: rep.utcSec,
          jdUt: julianDayUt(rep.utcSec),
          input,
          resolved,
          chart: rep.chart,
          swe: deps.swe,
          profile,
          span: rep.span,
          lonAt: (point, t) => seg.sampler.at(point, t).lon,
        });
        if (!r.ok) {
          failure = r.diagnostics;
          return undefined;
        }
        return r.value;
      },
      (v) => (v === undefined ? '' : ext.discrete(v)),
      ext.merge === undefined
        ? undefined
        : (a, b) => (a === undefined || b === undefined ? a : ext.merge?.(a, b)),
    );
    if (failure !== undefined) {
      const [d, ...more] = failure;
      if (d !== undefined) return fail(d, ...more);
    }
    extOut[ext.id] = s;
  }

  // ---- provenance
  const p = seg.chart.provenance;
  const versions = {
    engineVersion: ENGINE_VERSION,
    seVersion: p.seVersion,
    ephemeris: p.ephemeris,
    ayanamsa: p.ayanamsa,
    node: p.node,
    tzdbVersion: resolved.tzdbVersion,
    profile: p.profile,
  } as const;
  const fingerprint = fnv1a64(
    JSON.stringify({
      input,
      extensions: extensions.map((e) => e.id),
      // the whole profile, not only its name: two profiles sharing a name must not share a key
      profileHash: fnv1a64(JSON.stringify(profile)),
      ...versions,
    }),
  );

  const {
    panchang: panchangSegs,
    avakhada: avakhadaSegs,
    strength: strengthSegs,
    shodashavarga: shodashavargaSegs,
    jaimini: jaiminiSegs,
    aprakasha: aprakashaSegs,
    bphs: birthSegs,
    ashtottari: ashtottariSegs,
    yogini: yoginiSegs,
    chara: charaSegs,
    narayana: narayanaSegs,
    ...userExt
  } = extOut;
  if (
    panchangSegs === undefined ||
    avakhadaSegs === undefined ||
    shodashavargaSegs === undefined ||
    jaiminiSegs === undefined ||
    aprakashaSegs === undefined ||
    ashtottariSegs === undefined ||
    yoginiSegs === undefined
  ) {
    throw new Error('a built-in extension produced no segments');
  }
  const panchang = panchangSegs as Segmented<BirthPanchang>;
  const facts: FullFacts = {
    ...seg.chart,
    provenance: { fingerprint, ...versions },
    resolved,
    changes: seg.changes,
    ...(seg.stated === undefined
      ? {}
      : {
          margins: seg.stated.margins[0].value,
          ...(seg.stated.ascendantRate === undefined
            ? {}
            : { ascendantRate: seg.stated.ascendantRate }),
        }),
    uncertainty: seg.summary,
    paksha: projectSegments(panchang, (p) => p.tithi.paksha),
    panchang,
    avakhada: avakhadaSegs as Segmented<AvakhadaFacts>,
    ...(strengthSegs === undefined
      ? {}
      : {
          strength: {
            variant: profile.shadbala.variant,
            shadbala: projectSegments(
              strengthSegs as Segmented<StrengthValue>,
              (v) => v.shadbala,
              JSON.stringify,
            ),
            ashtakavarga: projectSegments(
              strengthSegs as Segmented<StrengthValue>,
              (v) => v.ashtakavarga,
              JSON.stringify,
            ),
          },
        }),
    bphs: {
      shodashavarga: shodashavargaSegs as Segmented<ShodashavargaValue>,
      jaimini: jaiminiSegs as Segmented<JaiminiValue>,
      aprakasha: aprakashaSegs as Segmented<AprakashaGrahas>,
      ...(birthSegs === undefined ? {} : { birth: birthSegs as Segmented<BirthBphsValue> }),
      ashtottari: ashtottariSegs as Segmented<AshtottariValue>,
      yogini: yoginiSegs as Segmented<OtherDashaValue>,
      ...(charaSegs === undefined ? {} : { chara: charaSegs as Segmented<RashiDashaValue> }),
      ...(narayanaSegs === undefined
        ? {}
        : { narayana: narayanaSegs as Segmented<RashiDashaValue> }),
    },
    extensions: userExt,
  };

  // ---- diagnostics
  const diagnostics: Diagnostic[] = [...res.diagnostics];
  if (!timeKnown) {
    diagnostics.push({
      code: 'TIME_UNKNOWN',
      severity: 'info',
      message:
        'Birth time unknown: no lagna, houses, lordship or varga lagnas; facts are segmented over the whole local day',
      path: '/timeAccuracy',
      data: { windowStart: resolved.window[0], windowEnd: resolved.window[1] },
    });
  }
  diagnostics.push(...seg.diagnostics);
  for (const [path, s] of FAMILY_PATHS(facts)) {
    if (s.length > 1) {
      diagnostics.push({
        code: 'FACT_SEGMENTED',
        severity: 'info',
        message: `${path} takes ${String(s.length)} values inside the possible birth-time window`,
        path,
        data: { segments: s.length },
      });
    }
  }
  return { ok: true, value: facts, diagnostics };
}

/** computeFacts with place.tz loaded through a ZoneLoader when the offset comes from tzdb. */
export async function computeFactsWith(
  input: BirthInput,
  deps: Omit<FactsDeps, 'zone'> & { readonly loader: ZoneLoader },
): Promise<Result<FullFacts>> {
  const p = input.place;
  if (p.offsetOverrideSec !== undefined || p.lmt === true || p.tz === undefined) {
    return computeFacts(input, deps);
  }
  const z = await deps.loader.zone(p.tz);
  if (!z.ok) {
    return fail({
      code: 'TZ_UNKNOWN_ZONE',
      severity: 'error',
      message: z.message,
      path: '/place/tz',
      data: { tz: p.tz, reason: z.error },
    });
  }
  return computeFacts(input, { ...deps, zone: z.value });
}
