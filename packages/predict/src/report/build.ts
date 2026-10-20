/**
 * Report assembly: Facts -> domain verdicts (decision tables), marriage timing,
 * the popular-tradition block, and the catalogue text for each, in one
 * AssembledReport. It is a superset of contracts.ts `Report`, so it can be
 * used wherever a Report is expected.
 */
import { NORTH_INDIAN_V1 } from '@jyotir/engine';
import type {
  ConventionProfile,
  Diagnostic,
  DomainState,
  Facts,
  FamilyState,
  FamilyVerdict,
  Graha,
  IsoDate,
  Report,
  Result,
  RuleMatch,
  TimeSegment,
} from '@jyotir/engine';
import type { DomainSpec } from '../domain/spec.js';
import { MARRIAGE, PERSONALITY } from '../domain/spec.js';
import type { CountedUnderReason, SegmentEvaluation } from '../domain/evaluate.js';
import { countedUnderKey, evaluateDomain } from '../domain/evaluate.js';
import { snapshotAt } from '../facts/segments.js';
import type { FactsSource } from '../facts/view.js';
import { factsView } from '../facts/view.js';
import type { PopularMangal } from '../popular/mangal.js';
import { popularMangal } from '../popular/mangal.js';
import { RULES } from '../rules/catalog.js';
import { BJ_SCHEME, BPHS_SCHEME } from '../rules/common.js';
import type { TimingReading } from '../timing/marriage.js';
import { DASHA_OF_VENUS, TIMING_RULES, marriageTiming } from '../timing/marriage.js';
import type { DomainVerdict, FactsView, Rule } from '../types.js';
import { ruleKey, rungRank } from '../types.js';
import type { Args, Catalog, ContentLocale, Text } from './content.js';
import { catalog, glossary, render, termUses } from './content.js';
import { familyLineOrder } from './order.js';

export type ReportFacts = FactsSource & Pick<Facts, 'dasha' | 'provenance'>;

export interface ReportOptions {
  /** BirthInput.asOf, echoed in the report; it also drops timing windows already over. */
  readonly asOf?: IsoDate;
  readonly gender?: 'male' | 'female' | 'unspecified';
  /** Defaults to the production catalogue (tests pass schematic rules). */
  readonly rules?: readonly Rule[];
}

/**
 * How a match took part in its family verdict. 'alternative': the match does
 * not hold at the stated birth time but does at another instant of the
 * birth-time window.
 */
export type FindingRole = 'counted' | 'lower-rung' | 'outweighed' | 'counted-under' | 'alternative';

export interface FindingLine {
  readonly ruleKey: string;
  readonly role: FindingRole;
  readonly match: RuleMatch;
  /** Set when several lower-rung matches of one rule are said in one sentence (match is the first). */
  readonly collapsed?: readonly RuleMatch[];
  readonly text: Text;
  /** Set unless the finding decided: lower rung, outweighed, or counted once elsewhere. */
  readonly roleLabel?: Text;
  /** 'time-sensitive': the match holds in only part of the birth-time window. */
  readonly certainty: 'stable' | 'time-sensitive';
  /** Data and Why panels only; the reader-facing text never prints it. */
  readonly locator: string;
}

export interface FamilyReport extends FamilyVerdict {
  readonly title: Text;
  readonly frameLabel: Text;
  readonly stateLabel: Text;
  readonly lines: readonly FindingLine[];
  /** Notes shown in place of lines that would only repeat another heading. */
  readonly notes: readonly Text[];
  /** One line per missing-fact code, when rules could not be evaluated (the birth time is said once per domain). */
  readonly unevaluatedLabels: readonly Text[];
}

export interface DomainReport extends DomainVerdict {
  readonly title: Text;
  readonly summary: Text;
  readonly stateLabel: Text;
  /** Set when other instants of the birth-time window give another state. */
  readonly timeSensitive?: Text;
  /** Set once when findings could not be read for want of the birth time. */
  readonly timeNeeded?: Text;
  /** Set when the Moon frame merged into the lagna frame. */
  readonly mergeNote?: Text;
  readonly families: readonly FamilyReport[];
}

export interface TimingLine {
  readonly window: TimingReading;
  readonly text: Text;
  readonly why: Text;
  /** The timing rule the period is read by (the 7th-lord rule first when both apply), for Why?. */
  readonly ruleKey: string;
  /** Data and Why panels only, as FindingLine.locator; the reader-facing text never prints it. */
  readonly locator: string;
}

export interface TimingReport {
  readonly domain: 'marriage';
  /** Absent when no period is listed. */
  readonly intro?: Text;
  /** Windows not yet over at asOf (all of them in DomainVerdict.timing). */
  readonly lines: readonly TimingLine[];
  readonly none?: Text;
}

export interface PopularBlock {
  readonly label: Text;
  readonly mangal: PopularMangal;
  /** popular.mangal.present, or popular.mangal.absent when no point counted has it. */
  readonly text: Text;
}

export interface AssembledReport extends Report {
  readonly locale: ContentLocale;
  readonly domains: readonly DomainReport[];
  readonly timing: readonly TimingReport[];
  readonly popularBlock: PopularBlock;
  /**
   * Ids of the glossary entries (content/<locale>/glossary.json) the report's text uses, in
   * glossary order: the union of every Text.terms.
   */
  readonly glossary: readonly string[];
  readonly diagnostics: readonly Diagnostic[];
}

const ORDINAL = [
  '',
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth',
  'eleventh',
  'twelfth',
] as const;
export const ordinal = (n: number): string => ORDINAL[n] ?? String(n);

/** ICU select keys cannot hold '-' or '/': 'leans-favourable' -> 'leansfavourable', 'n/a' -> 'na'. */
export const stateKey = (s: string): string => s.replace(/[^a-z]/g, '');

export const genderArg = (g: ReportOptions['gender']): string =>
  g === 'male' || g === 'female' ? g : 'other';

/** "the Sun", "the Moon", "Mars": the planet as it reads mid-sentence. Display only, never a select key. */
export const grahaName = (g: string): string => (g === 'Sun' || g === 'Moon' ? `the ${g}` : g);
const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** "The Moon, ..." -> "the Moon, ..." when a line is quoted mid-sentence. */
const lowerFirst = (s: string): string => (s.startsWith('The ') ? `the ${s.slice(4)}` : s);

/** "Mars", "Mars and Rahu", "Mars, Rahu and the Sun". */
function listOf(items: readonly string[], and: string): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1] ?? ''}`;
}

/** BPHS 3.11 natural malefics other than the Moon and Mercury, whose malefic nature is conditional. */
const BASE_MALEFIC: readonly Graha[] = ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu'];

/** Kendra (1, 4, 7, 10), trikona (1, 5, 9) or both: which one a house is (BPHS 12.1b). */
export function houseKind(h: number | undefined): 'both' | 'kendra' | 'trikona' | 'none' {
  if (h === 1) return 'both';
  if (h === 4 || h === 7 || h === 10) return 'kendra';
  if (h === 5 || h === 9) return 'trikona';
  return 'none';
}

/**
 * Why `g` counts as a malefic (BPHS 3.11) when it is not a malefic by itself:
 * the waning Moon, or Mercury in a malefic's company. 'natural' for the
 * others, 'benefic' when it is not a malefic here. Needs the chart (`view`).
 */
export function natureReason(
  g: Graha,
  view: FactsView | undefined,
): 'waningmoon' | 'mercury' | 'natural' | 'benefic' {
  if (!view || view.nature(g) !== 'malefic') return 'benefic';
  if (g === 'Moon') return 'waningmoon';
  if (g === 'Mercury') return 'mercury';
  return 'natural';
}

/** The malefics whose company makes Mercury a malefic (BPHS 3.11 'krūrayuto budhaḥ'). */
export function mercuryAssociates(view: FactsView): readonly Graha[] {
  return view
    .conjunctWith('Mercury')
    .filter((x) => BASE_MALEFIC.includes(x) || (x === 'Moon' && view.moonWaning()));
}

/**
 * ICU arguments for a rule line, read from the match itself (and from the
 * chart, for the BPHS 3.11 nature reason). Select arguments are raw keys
 * (`grahaKey`, `lordKey`, `dignity`, `frame`, ...); `graha`, `Graha`, `lord`
 * and `Lord` are display names and are never select keys.
 */
export function matchArgs(m: RuleMatch, gender: string, view?: FactsView, and = 'and'): Args {
  const lordFact = m.facts.find((f) => f.path.endsWith('.lord'))?.value;
  const graha = m.baseFacts[0].graha;
  const lord = String(lordFact ?? graha);
  const dignity = m.facts.find(
    (f) => f.path.startsWith('dignity.') || f.path.endsWith('.dignity'),
  )?.value;
  const house = m.facts.find((f) => f.path.includes('planetHouses'))?.value;
  const joins = m.facts.some((f) => f.path.endsWith('.occupants') && f.value === lord);
  const nature = graha === 'Lagna' ? 'benefic' : natureReason(graha, view);
  return {
    graha: grahaName(graha),
    Graha: capitalise(grahaName(graha)),
    grahaKey: graha,
    lord: grahaName(lord),
    Lord: capitalise(grahaName(lord)),
    lordKey: lord,
    how: joins ? 'joins' : 'aspects',
    dignity: String(dignity ?? 'none'),
    house: typeof house === 'number' ? ordinal(house) : '',
    houseKind: houseKind(typeof house === 'number' ? house : undefined),
    frame: m.frame,
    gender,
    nature,
    associate:
      nature === 'mercury' && view ? listOf(mercuryAssociates(view).map(grahaName), and) : '',
  };
}

/** Identity of a finding across segments: same rule, frame, facts and base facts. */
const lineKey = (m: RuleMatch): string =>
  [ruleKey(m), m.frame, JSON.stringify(m.facts), JSON.stringify(m.baseFacts)].join('|');

const familyMatches = (f: FamilyVerdict | undefined): readonly RuleMatch[] =>
  f ? [...f.because, ...(f.overriddenBy ?? []), ...(f.countedUnder ?? [])] : [];

interface SegmentContext {
  readonly segments: readonly TimeSegment<SegmentEvaluation>[];
  readonly statedIndex: number;
  /** The chart at the start of each segment (the stated instant for the stated one). */
  readonly views: readonly FactsView[];
}

function familyReport(
  cat: Catalog,
  spec: DomainSpec,
  v: FamilyVerdict,
  ctx: SegmentContext,
  reasons: ReadonlyMap<string, CountedUnderReason>,
  gender: string,
  wanted: (k: string) => boolean,
): FamilyReport {
  const and = render(cat, 'label.and').text;
  const view = ctx.views[ctx.statedIndex];
  const others = ctx.segments.filter((_, i) => i !== ctx.statedIndex);
  const findIn = (s: SegmentEvaluation) =>
    s.families.find((f) => f.family === v.family && f.frame === v.frame);
  const otherKeys = others.map((s) => new Set(familyMatches(findIn(s.value)).map(lineKey)));
  const certaintyOf = (m: RuleMatch): FindingLine['certainty'] =>
    otherKeys.every((ks) => ks.has(lineKey(m))) ? 'stable' : 'time-sensitive';

  const argsOf = (m: RuleMatch, at: FactsView | undefined = view) => matchArgs(m, gender, at, and);
  const wrap = (t: Text, role: FindingRole, certainty: FindingLine['certainty']): Text => {
    if (role === 'alternative')
      return { ...t, text: render(cat, 'label.alternative', { text: lowerFirst(t.text) }).text };
    if (certainty === 'time-sensitive')
      return { ...t, text: render(cat, 'label.dependsOnTime', { text: lowerFirst(t.text) }).text };
    return t;
  };
  const outweighedBy = (m: RuleMatch): string => {
    const exc = v.because.find((e) => e.precedence === 'exception' && e.exceptionOf === ruleKey(m));
    const id = exc ? `cause.${ruleKey(exc)}` : undefined;
    return exc && id && cat.entries.has(id)
      ? render(cat, id, argsOf(exc)).text
      : render(cat, 'label.outweighedFallback').text;
  };
  const line = (m: RuleMatch, role: FindingRole, at: FactsView | undefined = view): FindingLine => {
    const certainty = role === 'alternative' ? 'time-sensitive' : certaintyOf(m);
    const reason = role === 'counted-under' ? reasons.get(countedUnderKey(m)) : undefined;
    const base =
      reason === 'same-graha'
        ? render(cat, 'label.sameGraha', { ...argsOf(m, at), domain: spec.domain })
        : render(cat, `rule.${ruleKey(m)}`, argsOf(m, at));
    const label =
      role === 'lower-rung'
        ? render(cat, 'label.lowerRung')
        : role === 'outweighed'
          ? render(cat, 'label.outweighed', { by: outweighedBy(m) })
          : role === 'counted-under' && reason !== 'same-graha'
            ? render(cat, 'label.countedUnder')
            : undefined;
    return {
      ruleKey: ruleKey(m),
      role,
      match: m,
      text: wrap(base, role, certainty),
      ...(label ? { roleLabel: label } : {}),
      certainty,
      locator: m.provenance.locator,
    };
  };

  // The rung that decided (decision-tables.md section 2 step 3); lower rungs are display only.
  const decisive = v.because.filter((m) => m.direction !== 'modifies');
  const top = Math.min(...decisive.map((m) => rungRank(m.precedence)));
  const statedKeys = new Set(familyMatches(v).map(lineKey));
  const alternatives = new Map<string, FindingLine>();
  others.forEach((s) => {
    const i = ctx.segments.indexOf(s);
    for (const m of findIn(s.value)?.because ?? [])
      if (!statedKeys.has(lineKey(m)) && !alternatives.has(lineKey(m)))
        alternatives.set(lineKey(m), line(m, 'alternative', ctx.views[i]));
  });
  let lines = [
    ...v.because.map((m) => line(m, rungRank(m.precedence) > top ? 'lower-rung' : 'counted')),
    ...(v.overriddenBy ?? []).map((m) => line(m, 'outweighed')),
    ...(v.countedUnder ?? []).map((m) => line(m, 'counted-under')),
    ...alternatives.values(),
  ].filter((l) => wanted(l.ruleKey));
  lines = collapseLowerRung(cat, lines, argsOf, and);

  // S4: the Moon ruling its own sign makes the Moon-frame lord lines repeat the Moon's own condition.
  const notes: Text[] = [];
  if (
    spec.domain === 'personality' &&
    v.frame === 'moon' &&
    v.family === 'bhavesh' &&
    view?.houseLord('moon', 1) === 'Moon' &&
    lines.length > 0
  ) {
    lines = [];
    notes.push(render(cat, 'label.moonOwnSign'));
  }

  const codes = new Map<string, number>();
  for (const u of v.unevaluated ?? [])
    if (u.code !== 'TIME_UNKNOWN') codes.set(u.code, (codes.get(u.code) ?? 0) + 1);
  const stateText = (s: FamilyState) => render(cat, 'label.state', { state: stateKey(s) }).text;
  // 'n/a': no deciding finding; when the family's findings are counted under another heading
  // (the same graha, or vargottama) or replaced by a note, say so rather than nothing.
  const countedElsewhere =
    v.state === 'n/a' && (notes.length > 0 || lines.some((l) => l.role === 'counted-under'));
  const ownState = countedElsewhere ? 'countedelsewhere' : stateKey(v.state);
  const otherStates = [
    ...new Set(others.map((s) => findIn(s.value)?.state).filter((s) => s !== undefined)),
  ].filter((s) => s !== v.state);
  return {
    ...v,
    title: render(cat, 'label.family', { domain: spec.domain, family: v.family, frame: v.frame }),
    frameLabel: render(cat, 'label.frame', {
      frame: v.frame,
      family: v.family,
      domain: spec.domain,
    }),
    stateLabel:
      otherStates.length === 0
        ? render(cat, 'label.state', { state: ownState })
        : render(cat, 'label.stateAlt', {
            state: render(cat, 'label.state', { state: ownState }).text,
            alts: listOf(
              otherStates.map((s) => stateText(s).toLowerCase()),
              'or',
            ),
          }),
    lines,
    notes,
    unevaluatedLabels: [...codes].map(([code, count]) =>
      render(cat, 'label.unevaluated', { code, count }),
    ),
  };
}

/**
 * S1: several lower-rung matches of one rule become one sentence, when the
 * catalogue has a collapse.<rule> entry, every match holds over the whole
 * birth-time window, and none needs its own BPHS 3.11 nature reason.
 */
function collapseLowerRung(
  cat: Catalog,
  lines: readonly FindingLine[],
  argsOf: (m: RuleMatch) => Args,
  and: string,
): FindingLine[] {
  const groups = new Map<string, FindingLine[]>();
  for (const l of lines) {
    if (l.role !== 'lower-rung' || l.certainty !== 'stable') continue;
    if (!cat.entries.has(`collapse.${l.ruleKey}`)) continue;
    const n = argsOf(l.match).nature;
    if (n === 'waningmoon' || n === 'mercury') continue;
    const g = groups.get(l.ruleKey) ?? [];
    g.push(l);
    groups.set(l.ruleKey, g);
  }
  const out: FindingLine[] = [];
  const done = new Set<string>();
  for (const l of lines) {
    const g = groups.get(l.ruleKey);
    if (!g || g.length < 2 || !g.includes(l)) {
      out.push(l);
      continue;
    }
    if (done.has(l.ruleKey)) continue;
    done.add(l.ruleKey);
    const names = g.map((x) => grahaName(x.match.baseFacts[0].graha));
    const grahas = listOf(names, and);
    out.push({
      ...l,
      collapsed: g.map((x) => x.match),
      text: render(cat, `collapse.${l.ruleKey}`, {
        ...argsOf(l.match),
        grahas,
        Grahas: capitalise(grahas),
        plural: 'yes',
      }),
    });
  }
  return out;
}

const year = (iso: string): string => iso.slice(0, 4);
/** Report display only: periods starting within this many years of asOf (all are in DomainVerdict.timing). */
export const HORIZON_YEARS = 30;

/** The ICU arguments of one timing window line. */
export function timingArgs(w: TimingReading): Args {
  const parent = w.period.parentLords[0];
  const start = year(w.startUtc);
  const end = year(w.endUtc);
  return {
    level: w.period.level,
    lord: grahaName(w.period.lord),
    parent: parent ?? 'none',
    parentName: parent ? grahaName(parent) : '',
    single: start === end ? 'yes' : 'no',
    start,
    end,
    direction: w.direction,
    approx: w.approximate ? 'yes' : 'no',
  };
}

/** "fourth and seventh houses", "sixth house". */
function housesPhrase(cat: Catalog, houses: readonly number[], and: string): string {
  return render(cat, 'label.houses', {
    plural: houses.length > 1 ? 'yes' : 'no',
    list: listOf(houses.map(ordinal), and),
  }).text;
}

/** Reasons as a list; items that hold commas themselves are set off with semicolons. */
function reasonList(items: readonly string[], and: string): string {
  if (!items.some((x) => x.includes(','))) return listOf(items, and);
  return items.length <= 1
    ? items.join('')
    : `${items.slice(0, -1).join('; ')}; ${and} ${items[items.length - 1] ?? ''}`;
}

/** The verse a period line cites first ("BPHS 60.1"), as a locator, with the rule whose record holds it. */
const CITE = /\((BPHS|Brihat Jataka) (\d+\.\d+)\)/;

/** One period's reason: its activation, its functional role and the leans for and against. */
function timingWhy(cat: Catalog, w: TimingReading, firstForGraha: boolean, and: string): Text {
  const g = w.period.lord;
  const lord = capitalise(grahaName(g));
  const others = w.ruledHouses.filter((h) => h !== 1);
  const hasRule = firstForGraha && w.functionalRule !== 'node';
  const ruleText = hasRule
    ? render(cat, 'timing.marriage.rule', {
        rule: w.functionalRule,
        houses: housesPhrase(cat, w.ruledHouses, and),
        others: housesPhrase(cat, others, and),
        hasOthers: others.length > 0 ? 'yes' : 'no',
        plural: w.ruledHouses.length > 1 ? 'yes' : 'no',
      }).text
    : '';
  const kind = houseKind(w.house);
  const reason = (k: string): string =>
    render(cat, 'timing.marriage.reason', {
      kind: k,
      fn: w.functional,
      house: ordinal(w.house),
      good: kind !== 'none' ? 'yes' : 'no',
      houseKind: kind,
      api: [3, 6, 8, 11].includes(w.house) ? 'yes' : 'no',
      benefic: w.evenBenefic ? 'yes' : 'no',
      joined: listOf(
        w.joinedBy.map(
          (x, i) =>
            render(cat, 'timing.marriage.joined', {
              Graha: capitalise(grahaName(x)),
              houses: housesPhrase(cat, w.joinedHouses[i] ?? [], and),
            }).text,
        ),
        and,
      ),
      weak: w.weak || 'none',
      cite: w.activates.includes('karaka')
        ? 'venus'
        : w.activates.includes('owns')
          ? 'lord'
          : 'other',
    }).text;
  const pos = w.reasons.for.map(reason);
  const neg = w.reasons.against.map(reason);
  const reasons = render(cat, 'timing.marriage.reasons', {
    direction: w.direction,
    side:
      pos.length > 0 && neg.length > 0
        ? 'both'
        : pos.length > 0
          ? 'pos'
          : neg.length > 0
            ? 'neg'
            : 'none',
    pos: reasonList(pos, and),
    neg: reasonList(neg, and),
  }).text;
  return render(cat, 'timing.marriage.why', {
    Lord: lord,
    why: w.activates[0] ?? 'karaka',
    fn: w.functional,
    house: ordinal(w.house),
    inSeventh: w.house === 7 ? 'yes' : 'no',
    hasRule: hasRule ? 'yes' : 'no',
    ruleText,
    again: firstForGraha ? 'no' : 'yes',
    reasons,
    caution: w.caution ? 'yes' : 'no',
  });
}

/**
 * The Why? of a period line opens the verse the line cites (R1a S6): its first citation, read
 * from the rule whose record holds it; a line citing nothing opens its rule's own verse.
 */
export function timingSource(
  w: TimingReading,
  why: string,
): { readonly ruleKey: string; readonly locator: string } {
  const m = CITE.exec(why);
  const cite = m ? `${m[1] === 'BPHS' ? 'BPHS' : 'BJ'} ${m[2] ?? ''}` : undefined;
  const rules = w.ruleIds.length > 0 ? w.ruleIds : [DASHA_OF_VENUS];
  const holder = cite
    ? TIMING_RULES.find((r) => rules.includes(r.key) && r.cites.includes(cite))
    : undefined;
  const rule = holder ?? TIMING_RULES.find((r) => r.key === rules[0]);
  if (!rule) return { ruleKey: rules[0] ?? DASHA_OF_VENUS, locator: '' };
  if (!holder || !cite) return { ruleKey: rule.key, locator: rule.provenanceRef.locator };
  return {
    ruleKey: rule.key,
    locator: `${cite} (${cite.startsWith('BJ') ? BJ_SCHEME : BPHS_SCHEME})`,
  };
}

function timingReport(
  cat: Catalog,
  windows: readonly TimingReading[],
  asOfMs: number,
  timeKnown: boolean,
): TimingReport {
  const horizon = asOfMs + HORIZON_YEARS * 365.25 * 86_400_000;
  const current = windows.filter(
    (w) => Date.parse(w.endUtc) > asOfMs && Date.parse(w.startUtc) < horizon,
  );
  const from = year(new Date(asOfMs).toISOString());
  const and = render(cat, 'label.and').text;
  // S2/S11: each ruler's functional rule is said the first time it rules a period, then referred back.
  const said = new Set<string>();
  const lines = current.map((w) => {
    const first = !said.has(w.period.lord);
    said.add(w.period.lord);
    const why = timingWhy(cat, w, first, and);
    return {
      window: w,
      ...timingSource(w, why.text),
      text: render(cat, 'timing.marriage.window', timingArgs(w)),
      why,
    };
  });
  return {
    domain: 'marriage',
    ...(lines.length > 0 ? { intro: render(cat, 'timing.marriage.intro', { from }) } : {}),
    lines,
    ...(!timeKnown
      ? { none: render(cat, 'timing.marriage.none') }
      : lines.length === 0
        ? { none: render(cat, 'timing.marriage.empty', { from }) }
        : {}),
  };
}

function frameList(frames: readonly string[], and: string): string {
  return listOf(
    frames.map((f) => (f === 'Venus' ? 'Venus' : `the ${f}`)),
    and,
  );
}

/**
 * The popular-tradition block (M9): the houses counted, and the classical state with its reason;
 * when no point has it, the neutral popular.mangal.absent ('absent', or the lagna not known).
 */
export function popularText(cat: Catalog, mangal: PopularMangal): Text {
  if (!mangal.present)
    return render(cat, 'popular.mangal.absent', {
      classical: mangal.classical === 'absent' ? 'absent' : 'unknown',
    });
  const and = render(cat, 'label.and').text;
  const houses = listOf(
    mangal.raw.map(
      (r, i) =>
        render(cat, 'popular.mangal.from', {
          first: i === 0 ? 'yes' : 'no',
          house: ordinal(r.house),
          frame: r.frame,
        }).text,
    ),
    and,
  );
  const conj = mangal.beneficConjunct.map(grahaName);
  const asp = mangal.beneficAspect.filter((g) => !mangal.beneficConjunct.includes(g));
  const reason = render(cat, 'popular.mangal.reason', {
    conj: listOf(conj, and),
    hasConj: conj.length > 0 ? 'yes' : 'no',
    asp: listOf(asp.map(grahaName), and),
    hasAsp: asp.length > 0 ? 'yes' : 'no',
    both: conj.length > 0 && asp.length > 0 ? 'yes' : 'no',
  }).text;
  const classical =
    mangal.classical === 'absent' && mangal.inMangalHouse ? 'cancelled' : mangal.classical;
  return render(cat, 'popular.mangal.present', {
    both: conj.length + asp.length > 1 ? 'yes' : 'no',
    houses,
    frames: frameList(mangal.frames, and),
    classical,
    reason,
  });
}

/** M10: "Your seventh house and Venus speak well for marriage; the lord of your seventh house is under strain". */
export function summaryClauses(
  cat: Catalog,
  domain: string,
  inputs: Readonly<Record<string, FamilyState>>,
): string {
  const and = render(cat, 'label.and').text;
  const side = (state: FamilyState, key: string): string | undefined => {
    const syms = Object.keys(inputs).filter((s) => inputs[s] === state);
    if (syms.length === 0) return undefined;
    const parts = syms.map((part) => render(cat, 'summary.part', { domain, part }).text);
    const plural = syms.length > 1 || (domain === 'personality' && syms[0] === 'K');
    return render(cat, 'summary.clause', {
      side: key,
      parts: listOf(parts, and),
      plural: plural ? 'yes' : 'no',
      domain,
    }).text;
  };
  const clauses = [
    side('favourable', 'good'),
    side('challenging', 'strain'),
    side('mixed', 'mixed'),
  ].filter((c): c is string => c !== undefined);
  return capitalise(clauses.join('; '));
}

/** Sets Text.terms on a run of texts read in order: each glossary term marked at its first use. */
function glossRun(locale: ContentLocale, run: readonly Text[]): Map<Text, Text> {
  const uses = termUses(
    locale,
    run.map((t) => t.text),
  );
  return new Map(run.map((t, i) => [t, { ...t, terms: uses[i] ?? [] }]));
}

/** A domain's texts as a reader meets them: time note, summary, notes, then each family. */
function glossDomain(locale: ContentLocale, d: DomainReport): DomainReport {
  const run: Text[] = [];
  const add = (t: Text | undefined) => {
    if (t) run.push(t);
  };
  add(d.timeSensitive);
  add(d.summary);
  add(d.mergeNote);
  add(d.timeNeeded);
  for (const f of d.families) {
    const { deciding, more } = familyLineOrder(f);
    deciding.forEach((l) => run.push(l.text));
    f.notes.forEach(add);
    more.forEach((l) => run.push(l.text));
  }
  const g = glossRun(locale, run);
  const at = (t: Text): Text => g.get(t) ?? t;
  return {
    ...d,
    summary: at(d.summary),
    ...(d.timeSensitive ? { timeSensitive: at(d.timeSensitive) } : {}),
    ...(d.mergeNote ? { mergeNote: at(d.mergeNote) } : {}),
    ...(d.timeNeeded ? { timeNeeded: at(d.timeNeeded) } : {}),
    families: d.families.map((f) => ({
      ...f,
      lines: f.lines.map((l) => ({ ...l, text: at(l.text) })),
      notes: f.notes.map(at),
    })),
  };
}

/** The periods: intro, the no-period line, then each period's line and reason. */
function glossTiming(locale: ContentLocale, t: TimingReport): TimingReport {
  const run: Text[] = [];
  if (t.intro) run.push(t.intro);
  if (t.none) run.push(t.none);
  for (const l of t.lines) run.push(l.text, l.why);
  const g = glossRun(locale, run);
  const at = (x: Text): Text => g.get(x) ?? x;
  return {
    ...t,
    ...(t.intro ? { intro: at(t.intro) } : {}),
    ...(t.none ? { none: at(t.none) } : {}),
    lines: t.lines.map((l) => ({ ...l, text: at(l.text), why: at(l.why) })),
  };
}

/** Glossary ids used anywhere in the report, in glossary order. */
function usedGlossary(
  locale: ContentLocale,
  d: readonly DomainReport[],
  t: readonly TimingReport[],
  p: PopularBlock,
): string[] {
  const ids = new Set<string>();
  const note = (x: Text | undefined) => x?.terms?.forEach((u) => ids.add(u.id));
  for (const x of d) {
    [x.timeSensitive, x.summary, x.mergeNote, x.timeNeeded].forEach(note);
    for (const f of x.families) {
      f.lines.forEach((l) => {
        note(l.text);
      });
      f.notes.forEach(note);
    }
  }
  for (const x of t) {
    [x.intro, x.none].forEach(note);
    x.lines.forEach((l) => {
      note(l.text);
      note(l.why);
    });
  }
  note(p.text);
  return glossary(locale)
    .map((g) => g.id)
    .filter((id) => ids.has(id));
}

/**
 * Build the report for one chart. `profile` must be the profile the facts were
 * computed under (PROFILE_MISMATCH otherwise). Rules, tables and content are
 * deterministic: the same facts, options and locale give the same report.
 */
export function buildReport(
  facts: ReportFacts,
  profile: ConventionProfile = NORTH_INDIAN_V1,
  contentLocale: ContentLocale = 'en',
  options: ReportOptions = {},
): Result<AssembledReport> {
  // Both are 'north-indian@1' today; the check guards the day a second profile exists.
  const want: string = profile.id;
  const have: string = facts.provenance.profile;
  if (want !== have)
    return {
      ok: false,
      diagnostics: [
        {
          code: 'PROFILE_MISMATCH',
          severity: 'error',
          message: `facts computed under ${have}, report asked for ${want}`,
        },
      ],
    };
  const cat = catalog(contentLocale);
  const gender = genderArg(options.gender);
  const rules = options.rules ?? RULES;
  const diagnostics: Diagnostic[] = [];
  const asOf = options.asOf ?? (facts.resolved.utc.slice(0, 10) as IsoDate);
  if (!options.asOf)
    diagnostics.push({
      code: 'INVALID_INPUT',
      severity: 'warning',
      message:
        'asOf not supplied: the report uses the birth date, so every timing window is listed',
    });

  const statedMs = Date.parse(facts.resolved.utc);
  const timing = marriageTiming(facts);
  diagnostics.push(...timing.diagnostics);
  const known = new Set(rules.map((r) => `${r.id}@${String(r.version)}`));
  const domains: DomainReport[] = [];
  for (const spec of [MARRIAGE, PERSONALITY] as readonly DomainSpec[]) {
    const r = evaluateDomain(spec, rules, facts);
    if (!r.ok) return r;
    diagnostics.push(...r.diagnostics);
    const v = r.value.verdict;
    const segments = r.value.segments;
    const statedIndex = Math.max(
      0,
      segments.findIndex((s) => s.value === r.value.stated),
    );
    const ctx: SegmentContext = {
      segments,
      statedIndex,
      views: segments.map((s, i) =>
        factsView(snapshotAt(facts, i === statedIndex ? statedMs : Date.parse(s.fromUtc))),
      ),
    };
    const vgKeys = new Set(
      Object.values(spec.vargottama).map((x) => `${x.ruleId}@${String(x.ruleVersion)}`),
    );
    const wanted = (k: string) => known.has(k) || vgKeys.has(k);
    const stateText = (s: DomainState) => render(cat, 'label.state', { state: stateKey(s) }).text;
    const altStates = [...new Set(v.bySegment.map((s) => s.value.state))].filter(
      (s) => s !== v.state,
    );
    const families = v.families.map((f) =>
      familyReport(cat, spec, f, ctx, r.value.stated.countedUnderReasons, gender, wanted),
    );
    const needsTime = v.families.some((f) =>
      (f.unevaluated ?? []).some((u) => u.code === 'TIME_UNKNOWN'),
    );
    domains.push({
      ...v,
      timing: spec.domain === 'marriage' ? timing.windows : [],
      title: render(cat, `label.domain.${spec.domain}`),
      summary: render(cat, `row.${v.decisionRow}`, {
        gender,
        clauses: summaryClauses(cat, spec.domain, r.value.stated.inputs),
      }),
      stateLabel: render(cat, 'label.state', { state: stateKey(v.state) }),
      ...(altStates.length > 0
        ? {
            timeSensitive: render(cat, 'label.timeSensitive', {
              alts: listOf(
                altStates.map((s) => stateText(s).toLowerCase()),
                'or',
              ),
            }),
          }
        : {}),
      ...(needsTime
        ? { timeNeeded: render(cat, 'label.timeNeeded', { domain: spec.domain }) }
        : {}),
      ...(v.families.some((f) => f.mergedFrames.includes('moon'))
        ? { mergeNote: render(cat, 'label.mergeNote') }
        : {}),
      families,
    });
  }

  const snapshot = snapshotAt(facts, statedMs);
  const mangal = popularMangal(snapshot, profile);
  const popular = popularText(cat, mangal);
  const popularBlock: PopularBlock = {
    label: render(cat, 'popular.label'),
    mangal,
    text: glossRun(contentLocale, [popular]).get(popular) ?? popular,
  };
  const timingReports = [
    timingReport(cat, timing.windows, Date.parse(asOf), snapshot.lagnaFrame !== undefined),
  ].map((t) => glossTiming(contentLocale, t));
  const glossedDomains = domains.map((d) => glossDomain(contentLocale, d));

  return {
    ok: true,
    value: {
      asOf,
      locale: contentLocale,
      contentVersion: cat.contentVersion,
      provenance: { ...facts.provenance, contentVersion: cat.contentVersion },
      domains: glossedDomains,
      timing: timingReports,
      popular: mangal.match ? [mangal.match] : [],
      popularBlock,
      glossary: usedGlossary(contentLocale, glossedDomains, timingReports, popularBlock),
      diagnostics,
    },
    diagnostics,
  };
}
