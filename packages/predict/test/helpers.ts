/**
 * Test builders: schematic charts (FactsSource) and rules with test-only
 * provenance. Charts are described by sign and dignity, as the spec's worked
 * examples are; no ephemeris is involved.
 */
import { GRAHAS, SIGN_LORDS } from '@jyotir/engine';
import type {
  BaseFact,
  Degrees,
  DignityState,
  Graha,
  HouseNumber,
  IsoUtc,
  LagnaFrame,
  NonEmpty,
  Paksha,
  PlanetFact,
  Segmented,
  SignIndex,
  TimeSegment,
  Aspect,
  VargaChart,
  FamilyId,
  Frame,
  Precedence,
  RuleMatch,
} from '@jyotir/engine';
import type {
  DomainSpec,
  FactsSource,
  FactsView,
  Insufficient,
  Rule,
  RuleKind,
} from '../src/index.js';
import { DOMAIN_SPECS, matchOf } from '../src/index.js';

export const utc = (s: string): IsoUtc => s as IsoUtc;
const deg = (n: number): Degrees => n as Degrees;

export const SIGN = {
  Aries: 0,
  Taurus: 1,
  Gemini: 2,
  Cancer: 3,
  Leo: 4,
  Virgo: 5,
  Libra: 6,
  Scorpio: 7,
  Sagittarius: 8,
  Capricorn: 9,
  Aquarius: 10,
  Pisces: 11,
} as const satisfies Record<string, SignIndex>;

export interface PlanetSpec {
  readonly sign: SignIndex;
  readonly dignity?: DignityState;
  readonly combust?: boolean;
  readonly deg?: number;
}

export interface Seg<T> {
  readonly from: string;
  readonly to: string;
  readonly value: T;
}

export interface ChartSpec {
  /** undefined: birth time unknown. A list: lagna segments. */
  readonly lagna?: SignIndex | readonly Seg<SignIndex>[];
  readonly planets?: Partial<Record<Graha, PlanetSpec>>;
  /** Moon segments over the window (overrides planets.Moon). */
  readonly moon?: readonly Seg<PlanetSpec>[];
  readonly d9?: { readonly lagna?: SignIndex; readonly signs?: Partial<Record<Graha, SignIndex>> };
  /** D10 segments over the window (a time-sensitive varga, owner O8); absent: no D10. */
  readonly d10?: readonly Seg<{
    readonly lagna: SignIndex;
    readonly signs?: Partial<Record<Graha, SignIndex>>;
  }>[];
  /** D7 segments over the window (a time-sensitive varga, owner O8); absent: no D7. */
  readonly d7?: readonly Seg<{
    readonly lagna: SignIndex;
    readonly signs?: Partial<Record<Graha, SignIndex>>;
  }>[];
  readonly aspects?: readonly Aspect[];
  readonly paksha?: Paksha;
  readonly window?: readonly [string, string];
  readonly stated?: string;
}

const T0 = '2000-01-01T06:00:00Z';

function segmented<T>(
  segs: readonly Seg<T>[] | undefined,
  fallback: T,
  window: readonly [string, string],
): Segmented<T> {
  const list: TimeSegment<T>[] = (
    segs ?? [{ from: window[0], to: window[1], value: fallback }]
  ).map((s) => ({
    fromUtc: utc(s.from),
    toUtc: utc(s.to),
    value: s.value,
  }));
  const [first, ...rest] = list;
  if (!first) throw new Error('empty segments');
  return [first, ...rest];
}

function planetFact(g: Graha, p: PlanetSpec): PlanetFact {
  const d = p.deg ?? 15;
  return {
    graha: g,
    lon: deg(p.sign * 30 + d),
    sign: p.sign,
    degInSign: deg(d),
    nakshatra: 0,
    pada: 1,
    speed: 1,
    retro: false,
    combust: p.combust ?? false,
    dignity: { state: p.dignity ?? 'neutral', basis: 'naisargika' },
    margin: { deg: deg(5), minutes: 600, boundary: 'sign' },
  };
}

function lagnaFrame(lagna: SignIndex, signs: Readonly<Record<Graha, SignIndex>>): LagnaFrame {
  const house = (s: SignIndex): HouseNumber =>
    (((((s - lagna) % 12) + 12) % 12) + 1) as HouseNumber;
  const houses = Array.from({ length: 12 }, (_, i) => {
    const sign = ((lagna + i) % 12) as SignIndex;
    return {
      num: (i + 1) as HouseNumber,
      sign,
      lord: SIGN_LORDS[sign] ?? 'Sun',
      occupants: GRAHAS.filter((g) => signs[g] === sign),
    };
  }) as unknown as LagnaFrame['houses'];
  const lordship = Object.fromEntries(
    GRAHAS.map((g) => [g, houses.filter((h) => h.lord === g).map((h) => h.num)]),
  ) as Record<Graha, HouseNumber[]>;
  const planetHouses = Object.fromEntries(GRAHAS.map((g) => [g, house(signs[g])])) as Record<
    Graha,
    HouseNumber
  >;
  return {
    lagna: {
      lon: deg(lagna * 30 + 10),
      sign: lagna,
      degInSign: deg(10),
      nakshatra: 0,
      pada: 1,
      margin: { deg: deg(5), minutes: 600, boundary: 'sign' },
    },
    houses,
    lordship,
    planetHouses,
  };
}

/** Default sign of a graha not mentioned: one that gives it no dignity worth a rule here. */
const DEFAULT: PlanetSpec = { sign: SIGN.Gemini, dignity: 'neutral' };

export function chart(spec: ChartSpec): FactsSource {
  const window = spec.window ?? [T0, T0];
  const stated = spec.stated ?? window[0];
  const base = (g: Graha): PlanetSpec => spec.planets?.[g] ?? DEFAULT;
  const moonSegs: readonly Seg<PlanetSpec>[] = spec.moon ?? [
    { from: window[0], to: window[1], value: base('Moon') },
  ];
  const planets = Object.fromEntries(
    GRAHAS.map((g) => [
      g,
      g === 'Moon'
        ? segmented(
            moonSegs.map((s) => ({ ...s, value: planetFact('Moon', s.value) })),
            planetFact('Moon', base('Moon')),
            window,
          )
        : segmented(undefined, planetFact(g, base(g)), window),
    ]),
  ) as Record<Graha, Segmented<PlanetFact>>;
  const signsAt = (moonSign: SignIndex): Record<Graha, SignIndex> =>
    Object.fromEntries(GRAHAS.map((g) => [g, g === 'Moon' ? moonSign : base(g).sign])) as Record<
      Graha,
      SignIndex
    >;

  let lagnaSegs: Segmented<LagnaFrame> | undefined;
  if (spec.lagna !== undefined) {
    const ls: readonly Seg<SignIndex>[] =
      typeof spec.lagna === 'number'
        ? [{ from: window[0], to: window[1], value: spec.lagna }]
        : spec.lagna;
    // One lagna-frame segment per (lagna segment x Moon segment) overlap, so occupants stay right.
    const cuts = [...new Set([...ls.map((s) => s.from), ...moonSegs.map((s) => s.from)])].sort(
      (a, b) => Date.parse(a) - Date.parse(b),
    );
    const at = <T>(segs: readonly Seg<T>[], t: string): T => {
      let v = segs[0]?.value;
      for (const s of segs) if (Date.parse(s.from) <= Date.parse(t)) v = s.value;
      if (v === undefined) throw new Error('no segment');
      return v;
    };
    lagnaSegs = segmented(
      cuts.map((c, i) => ({
        from: c,
        to: cuts[i + 1] ?? window[1],
        value: lagnaFrame(at(ls, c), signsAt(at(moonSegs, c).sign)),
      })),
      lagnaFrame(SIGN.Aries, signsAt(base('Moon').sign)),
      window,
    );
  }

  const d9Signs = Object.fromEntries(
    GRAHAS.map((g) => [g, spec.d9?.signs?.[g] ?? (((base(g).sign + 5) % 12) as SignIndex)]),
  ) as Record<Graha, SignIndex>;
  const d9: VargaChart = {
    varga: 'D9',
    ...(spec.lagna !== undefined && spec.d9?.lagna !== undefined
      ? { lagnaSign: spec.d9.lagna }
      : {}),
    ...(spec.lagna !== undefined && spec.d9?.lagna === undefined ? { lagnaSign: SIGN.Aries } : {}),
    signs: d9Signs,
    vargottama: GRAHAS.filter((g) => g !== 'Moon' && d9Signs[g] === base(g).sign),
    margins: {},
  };

  return {
    resolved: {
      utc: utc(stated),
      jdUt: 2451545,
      offsetSec: 0,
      offsetSource: 'tzdb',
      tzdbVersion: '2025b',
      window: [utc(window[0]), utc(window[1])],
      warnings: [],
    },
    ...(lagnaSegs ? { lagnaFrame: lagnaSegs } : {}),
    planets,
    vargas: {
      D9: segmented(undefined, d9, window),
      ...(spec.d7
        ? {
            D7: segmented(
              spec.d7.map((s) => ({ ...s, value: d10Chart(s.value, base, 'D7') })),
              d10Chart({ lagna: SIGN.Aries }, base, 'D7'),
              window,
            ),
          }
        : {}),
      ...(spec.d10
        ? {
            D10: segmented(
              spec.d10.map((s) => ({ ...s, value: d10Chart(s.value, base) })),
              d10Chart({ lagna: SIGN.Aries }, base),
              window,
            ),
          }
        : {}),
    },
    aspects: segmented(undefined, spec.aspects ?? [], window),
    conjunctions: segmented(undefined, [], window),
    paksha: segmented(undefined, spec.paksha ?? 'shukla', window),
  };
}

function d10Chart(
  v: { readonly lagna: SignIndex; readonly signs?: Partial<Record<Graha, SignIndex>> },
  base: (g: Graha) => PlanetSpec,
  varga: 'D7' | 'D10' = 'D10',
): VargaChart {
  return {
    varga,
    lagnaSign: v.lagna,
    signs: Object.fromEntries(GRAHAS.map((g) => [g, v.signs?.[g] ?? base(g).sign])) as Record<
      Graha,
      SignIndex
    >,
    vargottama: [],
    margins: {},
  };
}

export const TEST_PROVENANCE = {
  locator: 'TEST (schematic rule, no record)',
  reviewStatus: 'draft',
} as const;

export interface TestRuleSpec {
  readonly id: string;
  readonly family: FamilyId;
  readonly frames?: NonEmpty<Frame>;
  readonly precedence: Precedence;
  /**
   * Section 2.2 kind. Default: 'combination' for a yoga, else by rung: exception 'combustion',
   * dignity 'dignity', placement 'placement', aspect 'placement' for bhava, else 'association'.
   */
  readonly kind?: RuleKind;
  readonly direction?: 'supports' | 'afflicts' | 'modifies';
  readonly exceptionOf?: string;
  readonly house?: HouseNumber;
  readonly karaka?: Graha;
  readonly domain?: Rule['domain'];
  /** Return base facts when the rule fires, null when not, or Insufficient. */
  readonly fire: (v: FactsView, frame: Frame) => NonEmpty<BaseFact> | null | Insufficient;
}

function defaultKind(s: TestRuleSpec): RuleKind {
  if (s.family === 'yoga') return 'combination';
  switch (s.precedence) {
    case 'exception':
      return 'combustion';
    case 'dignity':
      return 'dignity';
    case 'placement':
      return 'placement';
    default:
      return s.family === 'bhava' ? 'placement' : 'association';
  }
}

/** A schematic rule for tests; its id is test-only and never enters the production catalogue. */
export function testRule(s: TestRuleSpec): Rule {
  const common = {
    id: s.id,
    version: 1,
    domain: s.domain ?? 'marriage',
    family: s.family,
    ...(s.house !== undefined ? { house: s.house } : {}),
    ...(s.karaka !== undefined ? { karaka: s.karaka } : {}),
    kind: s.kind ?? defaultKind(s),
    frames: s.frames ?? (['lagna'] as NonEmpty<Frame>),
    direction: s.direction ?? 'supports',
    provenanceRef: { ruleId: s.id, ruleVersion: 1, ...TEST_PROVENANCE },
  };
  const rule: Rule =
    s.precedence === 'exception'
      ? {
          ...common,
          precedence: 'exception',
          exceptionOf: s.exceptionOf ?? '',
          evaluate: (v, frame) => run(v, frame),
        }
      : { ...common, precedence: s.precedence, evaluate: (v, frame) => run(v, frame) };
  function run(v: FactsView, frame: Frame): readonly RuleMatch[] | Insufficient {
    const out = s.fire(v, frame);
    if (out === null) return [];
    if ('kind' in out) return out;
    return [matchOf(rule, frame, [], out)];
  }
  return rule;
}

/** A bare RuleMatch for family-level tests. */
export function m(
  id: string,
  precedence: Precedence,
  direction: RuleMatch['direction'],
  grahas: readonly (Graha | 'Lagna')[],
  opts: { exceptionOf?: string; frame?: Frame; family?: FamilyId; varga?: 'D1' | 'D9' } = {},
): RuleMatch {
  const baseFacts = grahas.map((graha) => ({
    graha,
    varga: opts.varga ?? 'D1',
  })) as unknown as NonEmpty<BaseFact>;
  const common = {
    ruleId: id,
    ruleVersion: 1,
    family: opts.family ?? 'bhavesh',
    frame: opts.frame ?? 'lagna',
    direction,
    facts: [],
    baseFacts,
    provenance: { ruleId: id, ruleVersion: 1, ...TEST_PROVENANCE },
  };
  return precedence === 'exception'
    ? { ...common, precedence, exceptionOf: opts.exceptionOf ?? '' }
    : { ...common, precedence };
}

/**
 * The table input a vargottama fixture tests: the input whose `spec.vargottama` ref is the
 * fixture's rule (file.rule, `<id>@<version>`), so wealth.bhavesh.11th-lord-vargottama@1 reads
 * the L11 input, the bhavesh verdict with house 11. A fixture names its input only by its rule.
 */
export function vargottamaInput(
  file: { readonly rule: string },
  specs: readonly DomainSpec[] = DOMAIN_SPECS,
): { readonly spec: DomainSpec; readonly family: FamilyId; readonly house?: HouseNumber } {
  for (const spec of specs)
    for (const [sym, ref] of Object.entries(spec.vargottama)) {
      if (`${ref.ruleId}@${String(ref.ruleVersion)}` !== file.rule) continue;
      const inp = spec.table.inputs[sym];
      if (inp?.kind !== 'd1') throw new Error(`${file.rule}: input ${sym} is not a d1 input`);
      const housed = (inp.family === 'bhava' || inp.family === 'bhavesh') && spec.houses.length > 1;
      return {
        spec,
        family: inp.family,
        ...(housed ? { house: inp.house ?? spec.houses[0] } : {}),
      };
    }
  throw new Error(`no domain registers vargottama rule ${file.rule}`);
}
