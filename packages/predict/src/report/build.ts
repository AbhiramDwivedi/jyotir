/**
 * Report assembly: Facts -> domain verdicts (decision tables), marriage timing,
 * the popular-tradition block, and the catalogue text for each, in one
 * AssembledReport. It is a superset of contracts.ts `Report`, so it can be
 * used wherever a Report is expected.
 */
import { NORTH_INDIAN_V1, SIGNS, YOGA_NAMES } from '@jyotir/engine';
import type {
  ConventionProfile,
  Diagnostic,
  Domain,
  DomainState,
  Facts,
  FamilyId,
  FamilyState,
  FamilyVerdict,
  Graha,
  HouseNumber,
  IsoDate,
  IsoUtc,
  Period,
  Report,
  Result,
  RuleMatch,
  TimeSegment,
} from '@jyotir/engine';
import type { InputSpec } from '../decision/types.js';
import type { DomainSpec } from '../domain/spec.js';
import { DOMAIN_SPECS } from '../domain/registry.js';
import type { DomainFamilyVerdict, SegmentEvaluation } from '../domain/evaluate.js';
import { countedUnderKey, evaluateDomain } from '../domain/evaluate.js';
import { describeChart, DESCRIPTIVE_MODULES } from '../descriptive/index.js';
import type {
  DescriptiveEntry,
  DescriptiveLean,
  DescriptiveModule,
  DescriptiveReadings,
  DescriptiveSource,
} from '../descriptive/index.js';
import { segmentFacts, snapshotAt, valueAt } from '../facts/segments.js';
import type { FactsSource } from '../facts/view.js';
import { factsView } from '../facts/view.js';
import type { PopularMangal } from '../popular/mangal.js';
import { popularMangal } from '../popular/mangal.js';
import { RULES } from '../rules/catalog.js';
import { BJ_SCHEME, BPHS_SCHEME } from '../rules/common.js';
import type { PeriodLineSpec, PeriodLines, TimingReading } from '../timing/period-lines.js';
import { periodLines } from '../timing/period-lines.js';
import type { DomainVerdict, FactsView, Rule } from '../types.js';
import { ruleKey, rungRank } from '../types.js';
import type { Args, Catalog, ContentLocale, Text } from './content.js';
import { catalog, glossary, render, renderImpact, termUses } from './content.js';
import { familyLineOrder } from './order.js';
import type { PravasaReport } from './pravasa.js';
import { pravasaReport } from './pravasa.js';
import { domainDriver, domainGrounds } from './grounds.js';
import { yogaReport } from '../yogas/index.js';

export type ReportFacts = FactsSource &
  Pick<Facts, 'dasha' | 'provenance'> &
  Partial<Pick<Facts, 'panchang'>>;

export interface ReportOptions {
  /** BirthInput.asOf, echoed in the report; timing windows already over by it are marked past. */
  readonly asOf?: IsoDate;
  readonly gender?: 'male' | 'female' | 'unspecified';
  /** IANA zone of the birth place, when the chart used one: timing dates then follow its DST. Absent for LMT or fixed-offset charts. */
  readonly zone?: string | undefined;
  /**
   * asOf is the reader's today: the 'now' line of When says how long ago the running periods
   * began ("4 months ago") rather than "4 months before 20 Oct 2026". predict never reads the clock.
   */
  readonly asOfIsToday?: boolean;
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
  /** Set when several alternative matches of one rule are said in one sentence (match is the first). */
  readonly alternatives?: readonly RuleMatch[];
  /** 'time-sensitive': the match holds in only part of the birth-time window. */
  readonly certainty: 'stable' | 'time-sensitive';
  /** Data and Why panels only; the reader-facing text never prints it. */
  readonly locator: string;
}

export interface FamilyReport extends FamilyVerdict {
  /** The house the family reads, set only in a domain with several houses (section 2.3). */
  readonly house?: HouseNumber;
  readonly title: Text;
  readonly frameLabel: Text;
  readonly stateLabel: Text;
  /**
   * Set when the state depends on the exact birth time (stateLabel then says so): the state at
   * the time given and the others within the birth-time range, shown under the label.
   */
  readonly stateNote?: Text;
  readonly lines: readonly FindingLine[];
  /** Notes shown in place of lines that would only repeat another heading. */
  readonly notes: readonly Text[];
  /** One line per missing-fact code, when rules could not be evaluated (the birth time is said once per domain). */
  readonly unevaluatedLabels: readonly Text[];
}

/**
 * R2: one sentence of the impact layer ("What this means for you"), in plain words and without
 * citations: the plain reading (ContentEntry.impact) of a deciding finding, or of the row.
 */
export interface ImpactLine {
  readonly text: Text;
  /** 'supports' / 'afflicts': from deciding findings; 'overall': the row's own plain line. */
  readonly side: 'supports' | 'afflicts' | 'overall';
  /** The rule keys whose deciding findings say this (several when they say the same), or the row id. */
  readonly from: readonly string[];
}

export interface DomainReport extends DomainVerdict {
  readonly title: Text;
  readonly summary: Text;
  readonly stateLabel: Text;
  /** R2: the state in plain words ("Some real support, some strain"), shown as the headline. */
  readonly headline: Text;
  /** R2: two to four plain sentences, what helps first, then what needs care, then the row's line. */
  readonly impact: readonly ImpactLine[];
  /** Set when other instants of the birth-time window give another state. */
  readonly timeSensitive?: Text;
  /** Set once when findings could not be read for want of the birth time. */
  readonly timeNeeded?: Text;
  /**
   * Owner O8 (plan section 7): one note per varga table input whose reading changes within the
   * birth-time window, from `label.timeSensitiveInput.<domain>` {input, varga}; absent when the
   * domain supplies no such entry or nothing changes.
   */
  readonly timeSensitiveInputs?: readonly Text[];
  /** Set when the Moon frame merged into the lagna frame. */
  readonly mergeNote?: Text;
  /**
   * The domain's fixed note (`label.careNote.<domain>`), shown once with the plain reading;
   * set when the spec asks for it (health: tendencies, what the reader can do, see a doctor).
   */
  readonly careNote?: Text;
  /**
   * The placements the verdict rests on, named in the chart's own terms ("In your chart: the
   * Moon rules your 10th house ..."), with the yogas that bear on the domain (grounds.ts).
   */
  readonly grounds?: Text;
  /** The mahadasha and antardasha running at asOf and how their rulers tie to the domain. */
  readonly driver?: Text;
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
  /** The period was over by asOf. */
  readonly past: boolean;
}

/**
 * R2: one plain line of 'When' ("1912 to 1932: the mahadasha of Venus. Venus is the planet of
 * affection and married life. A supportive stretch for marriage matters: ..."). Periods read the
 * same way are merged: one nested in another, or one following straight on.
 */
export interface WhenLine {
  readonly text: Text;
  readonly startUtc: string;
  readonly endUtc: string;
  /** 'none' only on a quiet line. */
  readonly direction: TimingReading['direction'] | 'none';
  /**
   * A stretch no listed period covers ("1992 to 1995: an ordinary time for work, ..."), so the
   * list runs on from birth to the horizon without holes. It stands for no period and never
   * counts toward the WHEN_SHOWN lines.
   */
  readonly quiet?: boolean;
  /** Running at asOf. */
  readonly current: boolean;
  /** Over by asOf: listed before the others, behind the chevron, never shown or current. */
  readonly past: boolean;
  /** Inside an earlier line of the list that reads differently. */
  readonly within: boolean;
  /** Shown before the chevron: the current lines and the next ones, at most three in all. */
  readonly shown: boolean;
  /** Indices into TimingReport.lines of the periods this line stands for. */
  readonly periods: readonly number[];
}

/** One of the periods running at asOf, as the 'now' line gives it. */
export interface NowPeriod {
  readonly lord: Graha;
  readonly startUtc: string;
  readonly endUtc: string;
}

/**
 * R2: the first line of When, always shown: the mahadasha and antardasha running at asOf, when
 * each began (counted back from asOf) and ends, then how they read for the domain, or that
 * neither bears specially on it. It names the periods, so it is the one plain line that may use
 * the words mahadasha and antardasha.
 */
export interface NowLine {
  readonly text: Text;
  readonly md: NowPeriod;
  readonly ad: NowPeriod;
  /** Neither ruler is among the domain's (its houses or karakas): no period reading is given. */
  readonly neutral: boolean;
  /** The reading of the period the line describes (the antardasha when listed, else the mahadasha). */
  readonly direction?: TimingReading['direction'];
  /** Technical layer, neutral only: why no reading is given, shown with the period reasons. */
  readonly reason?: Text;
  /** Indices into TimingReport.lines this line stands for (the current line it replaces). */
  readonly periods: readonly number[];
}

export interface TimingReport {
  readonly domain: Domain;
  /** Absent when no period is listed. */
  readonly intro?: Text;
  /**
   * Windows from birth to HORIZON_YEARS after asOf, in DomainVerdict.timing's order; those over
   * by asOf are marked `past`.
   */
  readonly lines: readonly TimingLine[];
  readonly none?: Text;
  /** R2: the running periods, said first and always shown; absent without the birth time. */
  readonly now?: NowLine;
  /** R2: the periods in plain words, merged where they read the same. */
  readonly when: readonly WhenLine[];
  /** R2: the plain form of `none`. */
  readonly whenNone?: Text;
}

export interface PopularBlock {
  readonly label: Text;
  readonly mangal: PopularMangal;
  /** popular.mangal.present, or popular.mangal.absent when no point counted has it. */
  readonly text: Text;
  /** R2: the plain reading of the same entry, shown first. */
  readonly impact: Text;
}

/** One descriptive reading (group D): where it is in the chart, what the text says, its verse. */
export interface PlacementReading {
  readonly id: string;
  /** The placement in plain words ("Mars in your tenth house"); the text itself does not name it. */
  readonly placement: Text;
  readonly text: Text;
  /** Technical layer: the verse, as the yogas show theirs. */
  readonly source: DescriptiveSource;
  readonly sourceText: Text;
  /**
   * ADR 0033: one label.placements.precedence line per domain whose verdict this reading's
   * direction disagrees with, shown right after the reading; absent when none disagrees.
   */
  readonly precedence?: readonly Text[];
}

export interface PlacementGroup {
  readonly module: DescriptiveModule;
  readonly title: Text;
  readonly readings: readonly PlacementReading[];
}

/**
 * "Your placements": the descriptive readings, one group per module in DESCRIPTIVE_MODULES
 * order (empty groups left out). A reading that does not hold over the whole birth-time window
 * is left out, and `timeNote` says so.
 */
export interface PlacementsReport {
  readonly title: Text;
  readonly intro: Text;
  readonly groups: readonly PlacementGroup[];
  /** label.careNote.health, once, when any reading here mentions health. */
  readonly careNote?: Text;
  /** Some readings differ over the birth-time window and are left out. */
  readonly timeNote?: Text;
  /** No lagna (birth time unknown): the house and house-ruler readings are absent. */
  readonly timeNeeded?: Text;
}

export interface AssembledReport extends Report {
  readonly locale: ContentLocale;
  readonly domains: readonly DomainReport[];
  readonly timing: readonly TimingReport[];
  readonly popularBlock: PopularBlock;
  /** Career: living or working away from home (decision-tables.md section 11.7). */
  readonly pravasa: PravasaReport;
  readonly placements: PlacementsReport;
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
/**
 * A finding's text after a prefix ("Depending on your exact birth time, ..."): a sentence-initial
 * common word is lowered; a name (a planet, a text's author) keeps its capital.
 */
const COMMON_INITIALS = /^(The|A|An|No|One|Four|Every|Planets|Kindly) /;
const lowerFirst = (s: string): string =>
  COMMON_INITIALS.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;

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
 * The one graha an association match records beside its subject (an `association.<subject>`
 * fact), e.g. the malefic of "the lagna lord with a malefic", whose base facts are [lord,
 * malefic] (decision-tables.md section 2.2). Undefined when the match records none or several.
 */
export function companionOf(m: RuleMatch): Graha | undefined {
  const a = m.facts.filter((f) => f.path.startsWith('association.'));
  return a.length === 1 ? (a[0]?.value as Graha) : undefined;
}

/** A rule text that names the companion (`{Companion}`, `{companionNature, select, ...}`). */
const namesCompanion = (cat: Catalog, ruleKey: string): boolean =>
  cat.entries.get(`rule.${ruleKey}`)?.text.includes('{companionNature,') ?? false;

/** The route of a kemadruma finding: 'moon' (BPHS 37.11), 'lagna' (the second half) or 'both'. */
function kemadrumaRoute(m: RuleMatch): string {
  const route = m.facts.find((f) => f.path === 'yogas.kemadruma.route')?.value;
  return typeof route === 'string' ? route : 'none';
}

/**
 * ICU arguments for a rule line, read from the match itself (and from the
 * chart, for the BPHS 3.11 nature reason). Select arguments are raw keys
 * (`grahaKey`, `lordKey`, `companionKey`, `dignity`, `frame`, ...); `graha`, `Graha`, `lord`,
 * `Lord`, `companion` and `Companion` are display names and are never select keys. `graha` is
 * the match's subject (its first base fact); `companion` is `companionOf(m)`, '' when none.
 */
export function matchArgs(m: RuleMatch, gender: string, view?: FactsView, and = 'and'): Args {
  const lordFact = m.facts.find((f) => f.path.endsWith('.lord'))?.value;
  const graha = m.baseFacts[0].graha;
  const companion = companionOf(m);
  const companionNature = companion === undefined ? 'none' : natureReason(companion, view);
  const lord = String(lordFact ?? graha);
  const rawDignity = m.facts.find(
    (f) => f.path.startsWith('dignity.') || f.path.endsWith('.dignity'),
  )?.value;
  // R1a S5: moolatrikona is a degree range of the birth chart; in a varga it is the own sign.
  const dignity =
    rawDignity === 'moolatrikona' && (m.frame === 'D7' || m.frame === 'D9' || m.frame === 'D10')
      ? 'own'
      : rawDignity;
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
    houseKey: typeof house === 'number' ? String(house) : 'none',
    houseKind: houseKind(typeof house === 'number' ? house : undefined),
    companion: companion === undefined ? '' : grahaName(companion),
    Companion: companion === undefined ? '' : capitalise(grahaName(companion)),
    companionKey: companion ?? 'none',
    frame: m.frame,
    gender,
    nature,
    companionNature,
    // Whether the companion shares the subject's sign or aspects it (one association fact
    // covers both in the wealth second-lord rule).
    companionHow:
      companion === undefined || graha === 'Lagna' || !view
        ? 'none'
        : view.conjunctWith(graha).includes(companion)
          ? 'joins'
          : 'aspects',
    // A Mercury companion is malefic through the company other than the subject (BPHS 3.11,
    // `maleficTo`), so the subject is not named as the reason.
    associate:
      nature === 'mercury' && view
        ? listOf(mercuryAssociates(view).map(grahaName), and)
        : companionNature === 'mercury' && view
          ? listOf(
              mercuryAssociates(view)
                .filter((x) => x !== graha)
                .map(grahaName),
              and,
            )
          : '',
    // R1a S11: Varahamihira's grading is said in full once per report, then referred back.
    bj: 'first',
    hasBridge: 'no',
    bridge: '',
    // Which formation route a kemadruma finding took (fact `yogas.kemadruma.route`).
    route: kemadrumaRoute(m),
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
  counted: Pick<SegmentEvaluation, 'countedUnderReasons' | 'countedUnderBy'>,
  gender: string,
  wanted: (k: string) => boolean,
): FamilyReport {
  const reasons = counted.countedUnderReasons;
  const and = render(cat, 'label.and').text;
  const view = ctx.views[ctx.statedIndex];
  const others = ctx.segments.filter((_, i) => i !== ctx.statedIndex);
  // A several-house domain has one verdict per house in each family and frame (section 2.3).
  const house = (v as DomainFamilyVerdict).house;
  const findIn = (s: SegmentEvaluation) =>
    s.families.find((f) => f.family === v.family && f.frame === v.frame && f.house === house);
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
  // Section 2.2 item 3: a moved match names the higher match: its rule text (by), its family
  // (byFamily), in a several-house domain the house of its input (byHouse, else 'none'), the
  // heading it is printed under (heading; a frame label is cut before its first parenthesis, as
  // the dashamsa's carries a whole note) and, for a house input, whether the planet occupies or
  // aspects the house (byHow).
  const byArgs = (m: RuleMatch, at: FactsView | undefined): Args => {
    const by = counted.countedUnderBy.get(countedUnderKey(m));
    if (!by) return { by: '', byFamily: 'none', byHouse: 'none', heading: '', byHow: 'none' };
    const id = `rule.${ruleKey(by.match)}`;
    const where = { family: by.family, frame: by.match.frame };
    const frameLabel = render(cat, `label.frame.${spec.domain}`, where).text;
    const subject = by.match.baseFacts[0].graha;
    const inHouse =
      subject !== 'Lagna' && at?.houseOf(by.match.frame, subject) === (by.house ?? spec.houses[0]);
    return {
      by: cat.entries.has(id) ? render(cat, id, argsOf(by.match)).text : '',
      byFamily: by.family,
      byHouse: by.house !== undefined ? String(by.house) : 'none',
      heading: `${render(cat, `label.family.${spec.domain}`, where).text}, ${frameLabel.split(' (')[0] ?? frameLabel}`,
      byHow: inHouse ? 'in' : 'aspects',
    };
  };
  const line = (m: RuleMatch, role: FindingRole, at: FactsView | undefined = view): FindingLine => {
    const certainty = role === 'alternative' ? 'time-sensitive' : certaintyOf(m);
    const reason = role === 'counted-under' ? reasons.get(countedUnderKey(m)) : undefined;
    const args = argsOf(m, at);
    const base =
      reason === 'same-graha'
        ? render(cat, `label.sameGraha.${spec.domain}`, { ...args, ...byArgs(m, at) })
        : render(cat, `rule.${ruleKey(m)}`, args);
    const label =
      role === 'lower-rung'
        ? render(cat, 'label.lowerRung')
        : role === 'outweighed'
          ? render(cat, 'label.outweighed', { by: outweighedBy(m) })
          : role === 'counted-under' && reason !== 'same-graha'
            ? render(cat, 'label.countedUnder')
            : undefined;
    const out: FindingLine = {
      ruleKey: ruleKey(m),
      role,
      match: m,
      text: wrap(base, role, certainty),
      ...(label ? { roleLabel: label } : {}),
      certainty,
      locator: m.provenance.locator,
    };
    if (reason !== 'same-graha')
      LATER.set(out, {
        args,
        render: (extra) =>
          wrap(render(cat, `rule.${ruleKey(m)}`, { ...args, ...extra }), role, certainty),
      });
    return out;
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
    ...collapseAlternatives(cat, [...alternatives.values()]),
  ].filter((l) => wanted(l.ruleKey));
  lines = dropLordAsOccupant(spec, lines);
  lines = collapseLowerRung(cat, lines, argsOf, and);

  // S4: the Moon ruling its own sign makes the Moon-frame lord lines repeat the Moon's own condition.
  const notes: Text[] = [];
  if (
    spec.report.moonOwnSignNote &&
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
    title: render(cat, `label.family.${spec.domain}`, { family: v.family, frame: v.frame }),
    frameLabel: render(cat, `label.frame.${spec.domain}`, {
      frame: v.frame,
      family: v.family,
    }),
    stateLabel:
      otherStates.length === 0
        ? render(cat, 'label.state', { state: ownState })
        : render(cat, 'label.stateAlt'),
    ...(otherStates.length > 0
      ? {
          stateNote: render(cat, 'label.stateAlts', {
            state: render(cat, 'label.state', { state: ownState }).text.toLowerCase(),
            alts: listOf(
              otherStates.map((s) => stateText(s).toLowerCase()),
              'or',
            ),
          }),
        }
      : {}),
    lines,
    notes,
    unevaluatedLabels: [...codes].map(([code, count]) =>
      render(cat, 'label.unevaluated', { code, count }),
    ),
  };
}

/** What a later pass needs to render a finding line again: its arguments and the renderer. */
interface Later {
  readonly args: Args;
  readonly render: (extra: Args) => Text;
}
/** Per finding line, until the report is assembled (never part of the report data). */
const LATER = new WeakMap<FindingLine, Later>();

/**
 * R1a S5: a house's lord sitting in its own house is one placement, so it is not also counted
 * as a benefic occupant of that house (BPHS 11.14 names the two separately): the lord's line
 * stays, the occupant's line of the same graha in the same frame goes. The rule keys are the
 * domain's (DomainPresentation.lordAsOccupant); a domain without them keeps every line.
 */
function dropLordAsOccupant(spec: DomainSpec, lines: readonly FindingLine[]): FindingLine[] {
  const keys = spec.report.lordAsOccupant;
  if (!keys) return [...lines];
  const lordIn = new Set(
    lines
      .filter((l) => l.ruleKey === keys.lord && LATER.get(l)?.args.how === 'joins')
      .map((l) => `${l.match.frame}|${String(LATER.get(l)?.args.lordKey)}|${l.role}`),
  );
  return lines.filter(
    (l) =>
      !(
        l.ruleKey === keys.occupant &&
        lordIn.has(`${l.match.frame}|${l.match.baseFacts[0].graha}|${l.role}`)
      ),
  );
}

/**
 * R1a S11: findings of one rule that hold only at another time within the birth-time window,
 * differing only in the planet, are brought together and said once: "At another time within your birth-time
 * range, the Sun, Rahu or Mars occupies ...". Lines with a BPHS 3.11 nature reason, or whose text
 * selects on the planet itself, stay separate. Only one named planet may vary within a group: the
 * subject, or the companion of a text that prints its name; "Saturn or Rahu shares a sign with
 * Venus" would pair each companion with the wrong lord. A line that stays separate does not split
 * the lines of its rule around it.
 */
function collapseAlternatives(cat: Catalog, unsorted: readonly FindingLine[]): FindingLine[] {
  // Findings of one rule are brought together, in the order each rule first appears.
  const firstAt = new Map<string, number>();
  unsorted.forEach((l, i) => {
    if (!firstAt.has(l.ruleKey)) firstAt.set(l.ruleKey, i);
  });
  const lines = [...unsorted].sort(
    (a, b) => (firstAt.get(a.ruleKey) ?? 0) - (firstAt.get(b.ruleKey) ?? 0),
  );
  const same = (a: FindingLine, b: FindingLine): boolean => {
    const x = LATER.get(a)?.args;
    const y = LATER.get(b)?.args;
    if (!x || !y || a.ruleKey !== b.ruleKey) return false;
    if (cat.entries.get(`rule.${a.ruleKey}`)?.text.includes('{grahaKey')) return false;
    const plain = (n: unknown) => n === 'natural' || n === 'benefic';
    // A text naming the companion gives the companion's nature reason, not the subject's.
    const n = namesCompanion(cat, a.ruleKey) ? 'companionNature' : 'nature';
    if (!plain(x[n]) || !plain(y[n])) return false;
    // `associate` is read only in a nature select's mercury branch, which a plain nature skips;
    // it is set whenever either the subject or the companion is a Mercury in malefic company.
    const skip = new Set([
      'graha',
      'Graha',
      'grahaKey',
      'nature',
      'associate',
      'companion',
      'Companion',
      'companionKey',
      'companionNature',
    ]);
    // Rules without a lord fact name the planet itself as 'lord'.
    if (x.lordKey === x.grahaKey && y.lordKey === y.grahaKey)
      ['lord', 'Lord', 'lordKey'].forEach((k) => skip.add(k));
    return Object.keys(x).every((k) => skip.has(k) || x[k] === y[k]);
  };
  // The printed planet slots in which a line differs from its group's first line.
  const printsCompanion = (ruleKey: string): boolean =>
    /\{[Cc]ompanion\}/.test(cat.entries.get(`rule.${ruleKey}`)?.text ?? '');
  const varying = (a: FindingLine, b: FindingLine): string[] => {
    const slots: string[] = [];
    if (a.match.baseFacts[0].graha !== b.match.baseFacts[0].graha) slots.push('subject');
    if (printsCompanion(a.ruleKey) && companionOf(a.match) !== companionOf(b.match))
      slots.push('companion');
    return slots;
  };
  const out: FindingLine[] = [];
  const grouped = new Set<FindingLine>();
  for (const [i, first] of lines.entries()) {
    if (grouped.has(first)) continue;
    const run = [first];
    const slots = new Set<string>();
    for (const next of lines.slice(i + 1)) {
      if (next.ruleKey !== first.ruleKey) break;
      if (grouped.has(next) || !same(first, next)) continue;
      const more = new Set([...slots, ...varying(first, next)]);
      if (more.size > 1) continue;
      more.forEach((v) => slots.add(v));
      run.push(next);
    }
    run.forEach((l) => grouped.add(l));
    const later = LATER.get(first);
    if (run.length > 1 && later) {
      // The slot that does not vary names one planet, once.
      const names = listOf(
        [...new Set(run.map((l) => grahaName(l.match.baseFacts[0].graha)))],
        'or',
      );
      const companions = listOf(
        [
          ...new Set(
            run.map((l) => {
              const c = companionOf(l.match);
              return c === undefined ? '' : grahaName(c);
            }),
          ),
        ],
        'or',
      );
      // Where every line's lord is its subject (a lord rule, or a rule without a lord fact),
      // the lord varies with the subject.
      const lordIsSubject = run.every((l) => {
        const a = LATER.get(l)?.args;
        return a !== undefined && a.lordKey === a.grahaKey;
      });
      const named = {
        graha: names,
        Graha: capitalise(names),
        ...(lordIsSubject ? { lord: names, Lord: capitalise(names) } : {}),
        companion: companions,
        Companion: capitalise(companions),
      };
      const merged: FindingLine = {
        ...first,
        alternatives: run.map((l) => l.match),
        text: later.render(named),
      };
      LATER.set(merged, {
        args: later.args,
        render: (extra) => later.render({ ...named, ...extra }),
      });
      out.push(merged);
    } else out.push(...run);
  }
  return out;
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
    const a = argsOf(l.match);
    const n = namesCompanion(cat, l.ruleKey) ? a.companionNature : a.nature;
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
    const names = g.map((x) =>
      grahaName(
        (namesCompanion(cat, l.ruleKey) ? companionOf(x.match) : undefined) ??
          x.match.baseFacts[0].graha,
      ),
    );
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
const MONTH_ABBR = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Where timing dates get day precision: the as-of year and the next, in the birth zone. `tz` is
 * the IANA name when the chart used one (so DST applies); `offsetSec` is the fixed offset used
 * when there is no `tz` (an LMT or override chart) or the runtime does not know the name.
 */
export interface WhenDates {
  readonly asOfMs: number;
  readonly offsetSec: number;
  readonly tz?: string | undefined;
  /**
   * The earliest possible birth instant. Nothing in When starts before it; with it the When list
   * gets its quiet lines (from birth to the horizon).
   */
  readonly birthMs?: number | undefined;
}

const zoneFormats = new Map<string, Intl.DateTimeFormat>();

/** Calendar year, month (0-based) and day of a UTC instant on the wall clock of the birth zone. */
export function zonedYmd(ms: number, dates: WhenDates): { y: number; mo: number; d: number } {
  if (dates.tz !== undefined) {
    try {
      let f = zoneFormats.get(dates.tz);
      if (f === undefined) {
        f = new Intl.DateTimeFormat('en-US', {
          timeZone: dates.tz,
          year: 'numeric',
          month: 'numeric',
          day: 'numeric',
          era: 'short',
        });
        zoneFormats.set(dates.tz, f);
      }
      const v: Record<string, string> = {};
      for (const p of f.formatToParts(ms)) v[p.type] = p.value;
      const y = Number(v.year);
      return { y: v.era === 'B' ? 1 - y : y, mo: Number(v.month) - 1, d: Number(v.day) };
    } catch {
      // A zone name the runtime does not know: use the fixed offset.
    }
  }
  const d = new Date(ms + dates.offsetSec * 1000);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate() };
}

/**
 * The two ends of a timing window as text. Precision belongs to the whole range: when either end
 * falls in the as-of year or the next, both are exact dates ("3 Jul 2026 to 20 Jan 2029");
 * otherwise both are years.
 */
export function whenRange(
  startIso: string,
  endIso: string,
  dates: WhenDates | undefined,
  exact: boolean,
): { start: string; end: string } {
  if (dates === undefined || !exact) return { start: year(startIso), end: year(endIso) };
  const s = zonedYmd(Date.parse(startIso), dates);
  const e = zonedYmd(Date.parse(endIso), dates);
  const asOfYear = zonedYmd(dates.asOfMs, dates).y;
  const near = (y: number): boolean => y === asOfYear || y === asOfYear + 1;
  if (!near(s.y) && !near(e.y)) return { start: String(s.y), end: String(e.y) };
  const day = (x: { y: number; mo: number; d: number }): string =>
    `${String(x.d)} ${MONTH_ABBR[x.mo] ?? ''} ${String(x.y)}`;
  return { start: day(s), end: day(e) };
}

/** Report display only: periods from birth to this many years after asOf (all are in DomainVerdict.timing). */
export const HORIZON_YEARS = 30;

/** The ICU arguments of one timing window line. */
export function timingArgs(w: TimingReading, dates?: WhenDates): Args {
  const parent = w.period.parentLords[0];
  const { start, end } = whenRange(w.startUtc, w.endUtc, dates, !w.approximate);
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

/** Reasons as a list; when an item before the last holds a comma, items are set off with semicolons. */
function reasonList(items: readonly string[], and: string): string {
  if (!items.slice(0, -1).some((x) => x.includes(','))) return listOf(items, and);
  return items.length <= 1
    ? items.join('')
    : `${items.slice(0, -1).join('; ')}; ${and} ${items[items.length - 1] ?? ''}`;
}

/** The verse a period line cites first ("BPHS 60.1"), as a locator, with the rule whose record holds it. */
const CITE = /\((BPHS|Brihat Jataka) (\d+\.\d+)\)/;

/** One period's reason: its activation, its functional role and the leans for and against. */
function timingWhy(
  cat: Catalog,
  spec: PeriodLineSpec,
  w: TimingReading,
  firstForGraha: boolean,
  and: string,
): Text {
  const key = `timing.${spec.domain}`;
  const g = w.period.lord;
  const lord = capitalise(grahaName(g));
  const others = w.ruledHouses.filter((h) => h !== 1);
  const hasRule = firstForGraha && w.functionalRule !== 'node';
  const ruleText = hasRule
    ? render(cat, `${key}.rule`, {
        rule: w.functionalRule,
        houses: housesPhrase(cat, w.ruledHouses, and),
        others: housesPhrase(cat, others, and),
        hasOthers: others.length > 0 ? 'yes' : 'no',
        plural: w.ruledHouses.length > 1 ? 'yes' : 'no',
      }).text
    : '';
  const kind = houseKind(w.house);
  const owned = w.roles.flatMap((r) => (r.activation === 'owns' ? [r.house] : []));
  const occupied = w.roles.some((r) => r.activation === 'occupies');
  const reason = (k: string): string =>
    render(cat, `${key}.reason`, {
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
            render(cat, `${key}.joined`, {
              Graha: capitalise(grahaName(x)),
              houses: housesPhrase(cat, w.joinedHouses[i] ?? [], and),
            }).text,
        ),
        and,
      ),
      weak: w.weak || 'none',
      cite: w.activates.includes('karaka')
        ? 'karaka'
        : w.activates.includes('owns')
          ? 'lord'
          : 'other',
    }).text;
  const pos = w.reasons.for.map(reason);
  const neg = w.reasons.against.map(reason);
  const reasons = render(cat, `${key}.reasons`, {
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
  return render(cat, `${key}.why`, {
    Lord: lord,
    why: w.activates[0] ?? 'karaka',
    fn: w.functional,
    house: ordinal(w.house),
    inHouse: spec.houses.includes(w.house) ? 'yes' : 'no',
    hasRule: hasRule ? 'yes' : 'no',
    ruleText,
    again: firstForGraha ? 'no' : 'yes',
    reasons,
    caution: w.caution ? 'yes' : 'no',
    // Section 10.3, one line per lord listing every role: the houses it owns, the house it
    // occupies, whether it is a karaka, and whether it is only a karaka.
    owned: housesPhrase(cat, owned, and),
    hasOwned: owned.length > 0 ? 'yes' : 'no',
    ownedPlural: owned.length > 1 ? 'yes' : 'no',
    occupies: occupied ? 'yes' : 'no',
    isKaraka: w.activates.includes('karaka') ? 'yes' : 'no',
    karakaOnly: w.karakaOnly ? 'yes' : 'no',
  });
}

/**
 * The Why? of a period line opens the verse the line cites (R1a S6): its first citation, read
 * from the rule whose record holds it; a line citing nothing opens its rule's own verse. A line
 * citing a verse by its number ('BPHS 48.4') opens the first half its record holds ('48.4a').
 */
export function timingSource(
  spec: PeriodLineSpec,
  w: TimingReading,
  why: string,
): { readonly ruleKey: string; readonly locator: string } {
  const m = CITE.exec(why);
  const cite = m ? `${m[1] === 'BPHS' ? 'BPHS' : 'BJ'} ${m[2] ?? ''}` : undefined;
  const fallback = spec.karakaRule ?? spec.rules[0]?.key ?? '';
  const rules = w.ruleIds.length > 0 ? w.ruleIds : [fallback];
  const holder = cite
    ? spec.rules.find(
        (r) => rules.includes(r.key) && (r.cites.includes(cite) || r.cites.includes(`${cite}a`)),
      )
    : undefined;
  const rule = holder ?? spec.rules.find((r) => r.key === rules[0]);
  if (!rule) return { ruleKey: rules[0] ?? fallback, locator: '' };
  if (!holder || !cite) return { ruleKey: rule.key, locator: rule.provenanceRef.locator };
  return {
    ruleKey: rule.key,
    locator: `${cite} (${cite.startsWith('BJ') ? BJ_SCHEME : BPHS_SCHEME})`,
  };
}

/** R2: how many plain period lines show before the chevron. */
export const WHEN_SHOWN = 3;

/**
 * R2: the plain 'When' lines. A period nested in a listed one that reads the same is part of it;
 * a period of the same reading that starts by the year the previous line ends (the precision the
 * lines are given in) extends it, unless either sits inside a line that reads otherwise. The current lines
 * and the next ones show (at most WHEN_SHOWN); the rest wait behind the chevron.
 */
export function whenLines(
  cat: Catalog,
  domain: Domain,
  lines: readonly TimingLine[],
  asOfMs: number,
  dates?: WhenDates,
  fold?: number,
  running?: readonly number[],
): WhenLine[] {
  return whenFolded(cat, domain, lines, asOfMs, dates, fold, running).when;
}

/** What the 'now' line takes over from the lines folded into it. */
export interface Folded {
  /** The easier time after the stretch the 'now' line reads, as its When line would say it. */
  readonly easeFrom?: string;
  /** The end of the longest running line folded into the 'now' line (all read alike). */
  readonly untilUtc?: string;
  readonly untilApprox?: boolean;
}

/**
 * whenLines, with what the 'now' line takes over. `fold` is the period the 'now' line reads;
 * `running` the other running periods (MD, AD), folded into it too when their line reads the
 * same.
 */
export function whenFolded(
  cat: Catalog,
  domain: Domain,
  lines: readonly TimingLine[],
  asOfMs: number,
  dates?: WhenDates,
  fold?: number,
  running: readonly number[] = [],
): { when: WhenLine[]; folded: Folded } {
  // Periods over by asOf are merged among themselves only, so the lines from asOf on read
  // exactly as they would without them; the earlier lines come first, never shown or current.
  // A past period nested in a later line that reads the same is part of that line.
  const none = new Set<number>();
  const out: { folded: Folded; spans: TimingReading[] } = { folded: {}, spans: [] };
  const later = whenGroup(cat, domain, lines, asOfMs, false, none, dates, fold, running, out);
  // The periods the 'now' line reads, when their lines are folded into it, still take the past
  // periods nested in them.
  const hosted = new Set<number>();
  const extra = new Map<WhenLine, number[]>();
  lines.forEach((l, i) => {
    const start = Date.parse(l.window.startUtc);
    const end = Date.parse(l.window.endUtc);
    if (end > asOfMs) return;
    const host = later.find(
      (w) =>
        w.direction === l.window.direction &&
        Date.parse(w.startUtc) <= start &&
        end <= Date.parse(w.endUtc),
    );
    if (!host) {
      if (
        out.spans.some(
          (f) =>
            f.direction === l.window.direction &&
            Date.parse(f.startUtc) <= start &&
            end <= Date.parse(f.endUtc),
        )
      )
        hosted.add(i);
      return;
    }
    hosted.add(i);
    extra.set(host, [...(extra.get(host) ?? []), i]);
  });
  const when = [
    ...whenGroup(cat, domain, lines, asOfMs, true, hosted, dates),
    ...later.map((w) => {
      const more = extra.get(w);
      return more ? changed(w, { periods: [...w.periods, ...more].sort((a, b) => a - b) }) : w;
    }),
  ];
  return {
    when: withQuiet(cat, domain, lines, when, out.spans, asOfMs, dates),
    folded: out.folded,
  };
}

/**
 * The When list with its quiet lines (user feedback, 2026-11: "the dasha section is not
 * contiguous"). Only periods whose ruler bears on the domain are listed (BPHS 48), so the list
 * has holes; each stretch from birth to the horizon (HORIZON_YEARS after asOf) that no line and
 * no period said in the 'now' line covers gets a quiet line, in its place in time. A hole that
 * would print as one point ("1995 to 1995", or the same day near asOf) is absorbed: at the
 * precision the lines are given in, the lines on either side already meet. Quiet lines are
 * shown only when current or before the last shown period line, so the shown lines read on
 * without a hole, and they never count toward WHEN_SHOWN. Without the birth instant (`dates`
 * without birthMs) nothing is added.
 */
function withQuiet(
  cat: Catalog,
  domain: Domain,
  lines: readonly TimingLine[],
  when: readonly WhenLine[],
  folded: readonly TimingReading[],
  asOfMs: number,
  dates: WhenDates | undefined,
): WhenLine[] {
  const birth = dates?.birthMs;
  if (dates === undefined || birth === undefined) return [...when];
  const horizon = asOfMs + HORIZON_YEARS * 365.25 * DAY_MS;
  const spans = [
    ...when.map((w) => [Date.parse(w.startUtc), Date.parse(w.endUtc)] as const),
    ...folded.map((w) => [Date.parse(w.startUtc), Date.parse(w.endUtc)] as const),
  ].sort((a, b) => a[0] - b[0]);
  const holes: (readonly [number, number])[] = [];
  let at = birth;
  for (const [s, e] of spans) {
    if (s > at && at < horizon) holes.push([at, Math.min(s, horizon)]);
    at = Math.max(at, e);
  }
  if (at < horizon) holes.push([at, horizon]);
  const exact = !lines.some((l) => l.window.approximate);
  const lastShown = Math.max(
    ...when.filter((w) => w.shown).map((w) => Date.parse(w.startUtc)),
    -Infinity,
  );
  // With no period from asOf on, `empty` already says the years ahead hold nothing special.
  const ahead = lines.some((l) => !l.past);
  const out = [...when];
  for (const [s, e] of holes) {
    const past = e <= asOfMs;
    if (!past && !ahead) continue;
    const startUtc = new Date(s).toISOString();
    const endUtc = new Date(e).toISOString();
    const { start, end } = whenRange(startUtc, endUtc, dates, exact);
    if (start === end) continue;
    const current = s <= asOfMs && asOfMs < e;
    const line = quietLine(
      cat,
      domain,
      s,
      e,
      start,
      end,
      asOfMs,
      !past && (current || s < lastShown),
    );
    // Before the first line that starts after the hole: lines before it start before the hole
    // and, not covering it, end by its start.
    const i = out.findIndex((w) => Date.parse(w.startUtc) >= e);
    out.splice(i < 0 ? out.length : i, 0, line);
  }
  return out;
}

/** One quiet line, from s to e, its ends already given as text. */
function quietLine(
  cat: Catalog,
  domain: Domain,
  s: number,
  e: number,
  start: string,
  end: string,
  asOfMs: number,
  shown: boolean,
): WhenLine {
  const current = s <= asOfMs && asOfMs < e;
  const args: Args = { start, end, current: current ? 'yes' : 'no' };
  return remember(
    {
      text: renderImpact(cat, `timing.${domain}.quiet`, args),
      startUtc: new Date(s).toISOString(),
      endUtc: new Date(e).toISOString(),
      direction: 'none',
      quiet: true,
      current,
      past: e <= asOfMs,
      within: false,
      shown,
      periods: [],
    },
    { ...args, single: 'no', within: 'no', approx: 'no', ease: 'no', easeFrom: '' },
  );
}

function whenGroup(
  cat: Catalog,
  domain: Domain,
  lines: readonly TimingLine[],
  asOfMs: number,
  past: boolean,
  skip: ReadonlySet<number>,
  dates?: WhenDates,
  fold?: number,
  running: readonly number[] = [],
  out?: { folded: Folded; spans: TimingReading[] },
): WhenLine[] {
  interface Item {
    start: number;
    end: number;
    direction: TimingReading['direction'];
    approx: boolean;
    within: boolean;
    periods: number[];
  }
  const order = lines
    .map((l, i) => ({
      l,
      i,
      start: Date.parse(l.window.startUtc),
      end: Date.parse(l.window.endUtc),
    }))
    .filter((x) => x.end <= asOfMs === past && !skip.has(x.i))
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const items: Item[] = [];
  for (const { l, i, start, end } of order) {
    const direction = l.window.direction;
    const outer = items.filter((x) => x.start <= start && end <= x.end);
    const same = outer.find((x) => x.direction === direction);
    if (same) {
      same.periods.push(i);
      same.approx ||= l.window.approximate;
      continue;
    }
    const last = items[items.length - 1];
    // A line inside another ends with the stretch it sits in: a period running past it starts
    // its own line rather than stretching one marked "inside the stretch above".
    if (
      last &&
      outer.length === 0 &&
      !last.within &&
      last.direction === direction &&
      new Date(start).getUTCFullYear() <= new Date(last.end).getUTCFullYear()
    ) {
      last.end = Math.max(last.end, end);
      last.periods.push(i);
      last.approx ||= l.window.approximate;
      continue;
    }
    items.push({
      start,
      end,
      direction,
      approx: l.window.approximate,
      within: outer.length > 0,
      periods: [i],
    });
  }
  // The line of the period the 'now' line reads is said there instead (TimingReport.now): the
  // line that spans just that period (with any nested in it that read the same). So is the line
  // of the other running period (the MD around the AD read, or the AD in the MD read) when it
  // reads the same. Lines that read otherwise inside them still show. A folded line takes no
  // place among the shown lines.
  const read = fold === undefined ? undefined : lines[fold]?.window;
  const spans = new Map<Item, TimingReading>();
  if (fold !== undefined && read)
    for (const p of [fold, ...running]) {
      const w = lines[p]?.window;
      const x = w
        ? items.find(
            (y) =>
              y.periods.includes(p) &&
              y.start === Date.parse(w.startUtc) &&
              y.end === Date.parse(w.endUtc),
          )
        : undefined;
      if (x && w && (x.periods.includes(fold) || x.direction === read.direction)) spans.set(x, w);
    }
  const kept = items.filter((x) => !spans.has(x));
  const isCurrent = (x: Item) => x.start <= asOfMs && asOfMs < x.end;
  const current = kept.filter(isCurrent);
  const next = kept.filter((x) => x.start > asOfMs);
  const shown = new Set([...current, ...next].slice(0, Math.max(WHEN_SHOWN, current.length)));
  const horizon = asOfMs + HORIZON_YEARS * 365.25 * DAY_MS;
  const easeAt = (x: Item): Ease | undefined =>
    x.direction === 'afflicts' ? easeAfter(lines, x.start, x.end, x.approx, horizon) : undefined;
  const easeLabel = (e: Ease): string => easeText(e, dates);
  if (out) {
    out.spans.push(...spans.values());
    // The 'now' line says the easier time after the stretch it reads, as that line would have.
    const own = [...spans.keys()].find((x) => fold !== undefined && x.periods.includes(fold));
    const ease = own && easeAt(own);
    // The running lines folded in all read as the 'now' line does: it says the time lasts to
    // the end of the longest of them.
    const longest = [...spans.keys()].sort((a, b) => b.end - a.end)[0];
    out.folded = {
      ...(ease ? { easeFrom: easeLabel(ease) } : {}),
      ...(longest
        ? { untilUtc: new Date(longest.end).toISOString(), untilApprox: longest.approx }
        : {}),
    };
  }
  return kept.map((x) => {
    const { start, end } = whenRange(
      new Date(x.start).toISOString(),
      new Date(x.end).toISOString(),
      dates,
      !x.approx,
    );
    const ease = easeAt(x);
    const easeFrom = ease ? easeLabel(ease) : '';
    // A line inside a stretch the 'now' line took over is marked too: the 'now' line is the
    // line above it (user feedback, 2026-11: a nested range is always marked).
    const args: Args = {
      start,
      end,
      single: start === end ? 'yes' : 'no',
      current: isCurrent(x) ? 'yes' : 'no',
      within: x.within ? 'yes' : 'no',
      direction: x.direction,
      approx: x.approx ? 'yes' : 'no',
      ease: easeSelect(ease ? easeFrom : undefined, end),
      easeFrom,
    };
    return remember(
      {
        text: renderImpact(cat, `timing.${domain}.window`, {
          ...args,
          ...whenRuler(cat, lines, x.periods),
        }),
        startUtc: new Date(x.start).toISOString(),
        endUtc: new Date(x.end).toISOString(),
        direction: x.direction,
        current: isCurrent(x),
        past,
        within: x.within,
        shown: shown.has(x),
        periods: [...x.periods].sort((a, b) => a - b),
      },
      args,
    );
  });
}

/** When a hard stretch is likely to get lighter, and whether that date is approximate. */
interface Ease {
  readonly ms: number;
  readonly approx: boolean;
}

/**
 * The easier time after a hard stretch from `start` to `end` (owner's feedback, 2026-11: every
 * hard When and Now line says when it is likely to get lighter), worked out from all the lines,
 * at the precision the lines are merged in (a line starting by the year another ends follows
 * straight on). At the stretch's end, a hard line still running, or starting by that year,
 * carries it on: one that starts after the stretch is a later line of the same hard run, and
 * the last line of the run says when the run ends, so nothing is said here; one that holds the
 * stretch (the longer hard time a nested line sits in) carries it to its own end. The time
 * after is easier when nothing of ups and downs runs then (a good line, or an ordinary time);
 * a run that ends at or past the horizon, with no good line running on, has no known end in the years shown. Otherwise
 * nothing is said.
 */
function easeAfter(
  lines: readonly TimingLine[],
  start: number,
  end: number,
  approx: boolean,
  horizon: number,
): Ease | undefined {
  const yearOf = (ms: number): number => new Date(ms).getUTCFullYear();
  let t = end;
  let inexact = approx;
  for (;;) {
    const at = t;
    const active = lines
      .map((l) => l.window)
      .filter((w) => yearOf(Date.parse(w.startUtc)) <= yearOf(at) && Date.parse(w.endUtc) > at);
    const hard = active.filter((w) => w.direction === 'afflicts');
    if (hard.length === 0) {
      // an ordinary time past the horizon is not known: no line there is listed
      if ((active.length === 0 && at >= horizon) || active.some((w) => w.direction !== 'supports'))
        return undefined;
      return { ms: at, approx: inexact || active.some((w) => w.approximate) };
    }
    if (hard.some((w) => Date.parse(w.startUtc) > start)) return undefined;
    t = Math.max(...hard.map((w) => Date.parse(w.endUtc)));
    inexact ||= hard.some((w) => w.approximate);
  }
}

/**
 * The `ease` select of a hard line: 'same' when the easing date is the last date the line already
 * gives (its own end, or the end of the longer time it names), so it says "Life often feels
 * lighter after that." rather than the date again (owner's feedback, 2026-11); 'yes' with a
 * different date; 'no' when nothing is said.
 */
export function easeSelect(easeFrom: string | undefined, lastDate: string): 'yes' | 'same' | 'no' {
  if (easeFrom === undefined || easeFrom === '') return 'no';
  return easeFrom === lastDate ? 'same' : 'yes';
}

/** The easing date as a When line gives its years: a year, or a day near asOf when exact. */
function easeText(e: Ease, dates: WhenDates | undefined): string {
  const iso = new Date(e.ms).toISOString();
  return whenRange(iso, iso, dates, !e.approx).start;
}

/**
 * The arguments each When line was rendered with, so a later pass can say it again in its short
 * form (`timing.again`) without working the dates out twice.
 */
const whenArgs = new WeakMap<WhenLine, Args>();

function remember(w: WhenLine, args: Args): WhenLine {
  whenArgs.set(w, args);
  return w;
}

/** A copy of a When line with some fields changed, keeping its render arguments. */
function changed(w: WhenLine, patch: Partial<WhenLine>, args?: Partial<Args>): WhenLine {
  const prev = whenArgs.get(w) ?? {};
  const next = { ...w, ...patch };
  whenArgs.set(next, { ...prev, ...(args ?? {}) } as Args);
  return next;
}

/**
 * The plain When line names the period that rules its stretch (the first it holds, which the
 * others nest in or follow) and what that planet stands for in this chart: the domain house it
 * rules (or both, for wealth), else the one it sits in, else its karaka role, by key so the
 * catalogue words it per domain. Planets ruling later periods of the same line that do not nest
 * in the first are named too.
 */
function whenRuler(cat: Catalog, lines: readonly TimingLine[], periods: readonly number[]): Args {
  const main = lines[periods[0] ?? -1]?.window;
  if (!main) return {};
  const owned = main.roles.flatMap((r) => (r.activation === 'owns' ? [r.house] : []));
  const occupied = main.roles.flatMap((r) => (r.activation === 'occupies' ? [r.house] : []));
  const karaka = main.activates.includes('karaka');
  const role = owned.length > 0 ? 'owns' : occupied.length > 0 ? 'occupies' : 'karaka';
  const house =
    owned.length > 1
      ? 'both'
      : role === 'owns'
        ? ordinal(owned[0] ?? 0)
        : role === 'occupies'
          ? ordinal(occupied[0] ?? 0)
          : 'none';
  const parent = main.period.parentLords[0];
  const [ms, me] = [Date.parse(main.startUtc), Date.parse(main.endUtc)];
  const others: Graha[] = [];
  for (const i of periods.slice(1)) {
    const w = lines[i]?.window;
    if (!w || w.period.lord === main.period.lord || others.includes(w.period.lord)) continue;
    if (ms <= Date.parse(w.startUtc) && Date.parse(w.endUtc) <= me) continue;
    others.push(w.period.lord);
  }
  return {
    lord: grahaName(main.period.lord),
    Lord: capitalise(grahaName(main.period.lord)),
    grahaKey: main.period.lord,
    level: main.period.level,
    parentName: parent ? grahaName(parent) : '',
    sameParent: parent === undefined || parent === main.period.lord ? 'yes' : 'no',
    role,
    roleHouse: house,
    karakaToo: role !== 'karaka' && karaka ? 'yes' : 'no',
    more: others.length > 0 ? 'yes' : 'no',
    others: listOf(others.map(grahaName), render(cat, 'label.and').text),
  };
}

/** The mahadasha and antardasha running at asOf, and how the 'now' line counts back to them. */
interface Running {
  readonly md: Period;
  readonly ad: Period;
  readonly asOf: IsoDate;
  readonly today: boolean;
}

/** The MD and AD running at t (with an inexact birth time, the latest to have begun by t). */
function runningPeriods(
  periods: readonly Period[],
  t: number,
): { md: Period; ad: Period } | undefined {
  const runs = (p: Period): boolean =>
    Date.parse(p.start.earliest) <= t && t < Date.parse(p.end.latest);
  const latest = (xs: readonly Period[]): Period | undefined =>
    [...xs].sort((a, b) => Date.parse(b.start.earliest) - Date.parse(a.start.earliest))[0];
  const md = latest(periods.filter((p) => p.level === 'MD' && runs(p)));
  if (!md) return undefined;
  const ad = latest(
    periods.filter((p) => p.level === 'AD' && p.parentLords[0] === md.lord && runs(p)),
  );
  return ad ? { md, ad } : undefined;
}

const samePeriod = (a: Period, b: Period): boolean =>
  a.level === b.level &&
  a.lord === b.lord &&
  a.start.earliest === b.start.earliest &&
  a.parentLords[0] === b.parentLords[0];

const DAY_MS = 86_400_000;

/** "20 Oct 2026" from an IsoDate. */
function dayLabel(d: IsoDate): string {
  const [y = '', m = '', day = ''] = d.split('-');
  return `${String(Number(day))} ${MONTH_ABBR[Number(m) - 1] ?? ''} ${y}`;
}

/**
 * How long before asOf a period began: days under a month, months under two years, years
 * beyond; "ago" when asOf is today, else "before 20 Oct 2026". A period that began before the
 * (earliest possible) birth began "at birth": the report starts there.
 */
function since(cat: Catalog, startMs: number, dates: WhenDates, run: Running): string {
  const asOfMs = dates.asOfMs;
  const days = Math.max(0, Math.floor((asOfMs - startMs) / DAY_MS));
  const months = days / (365.25 / 12);
  const [unit, n] =
    dates.birthMs !== undefined && startMs < dates.birthMs
      ? ['birth', 0]
      : days === 0
        ? ['none', 0]
        : months < 1
          ? ['day', days]
          : days < 2 * 365.25
            ? ['month', Math.max(1, Math.round(months))]
            : ['year', Math.round(days / 365.25)];
  return render(cat, 'label.since', {
    unit,
    n: String(n),
    one: n === 1 ? 'yes' : 'no',
    today: run.today ? 'yes' : 'no',
    asOf: dayLabel(run.asOf),
  }).text;
}

/** What the 'now' line takes over from the current When lines (foldCurrent). */
interface NowFold {
  /** It says the time lasts to here (a running line that reads the same, or a quiet one). */
  readonly untilMs?: number;
  readonly untilApprox?: boolean;
  /** The longer running line around it that reads otherwise, said in the same line. */
  readonly within?: {
    readonly direction: TimingReading['direction'];
    readonly endMs: number;
    readonly approx: boolean;
  };
  /** When the hard time it says (its own, or the longer one around it) is likely to get lighter. */
  readonly easeFrom?: string;
}

/**
 * The 'now' line. It reads the antardasha when that is listed for the domain, else the
 * mahadasha when that is; when neither is, it says so, and its reason says why.
 */
function nowLine(
  cat: Catalog,
  domain: Domain,
  lines: readonly TimingLine[],
  run: Running,
  described: number | undefined,
  periods: readonly number[],
  dates: WhenDates,
  fold: NowFold = {},
): NowLine {
  const key = `timing.${domain}.now`;
  const { md, ad } = run;
  const inexact = (p: Period): boolean =>
    p.start.earliest !== p.start.latest || p.end.earliest !== p.end.latest;
  const approx = inexact(md) || inexact(ad);
  // A date the line takes from a When line it folds in: a day, or a year when not exact.
  const label = (ms: number, inexactEnd: boolean): string => {
    const e = zonedYmd(ms, dates);
    return approx || inexactEnd
      ? String(e.y)
      : `${String(e.d)} ${MONTH_ABBR[e.mo] ?? ''} ${String(e.y)}`;
  };
  // A period running at birth is given from birth, as the When lines give it.
  const fromBirth = (iso: string): string =>
    dates.birthMs !== undefined && Date.parse(iso) < dates.birthMs
      ? new Date(dates.birthMs).toISOString()
      : iso;
  // The end as a date, or as a year when the birth time is not exact.
  const until = (p: Period): string => {
    if (approx) return year(p.end.latest);
    const e = zonedYmd(Date.parse(p.end.latest), dates);
    return `${String(e.d)} ${MONTH_ABBR[e.mo] ?? ''} ${String(e.y)}`;
  };
  const read = described === undefined ? undefined : lines[described]?.window;
  // The period read names its planet and what it stands for, as the When lines do.
  const ruler = read && described !== undefined ? whenRuler(cat, lines, [described]) : {};
  // The end the line gives: of the period read (else the antardasha), or later when a running
  // line that reads the same, or the ordinary time around a neutral one, is folded in.
  const readEnd = Date.parse(read?.period.level === 'MD' ? md.end.latest : ad.end.latest);
  const untilMs = Math.max(readEnd, fold.untilMs ?? readEnd);
  const untilText =
    untilMs === readEnd
      ? until(read?.period.level === 'MD' ? md : ad)
      : label(untilMs, fold.untilApprox === true);
  // the longer time is given in years, as the When lines give it
  const withinEnd = fold.within ? String(zonedYmd(fold.within.endMs, dates).y) : '';
  const text = renderImpact(cat, key, {
    until: untilText,
    within: fold.within?.direction ?? 'none',
    withinEnd,
    Lord: ruler.Lord ?? '',
    grahaKey: ruler.grahaKey ?? 'none',
    role: ruler.role ?? 'none',
    roleHouse: ruler.roleHouse ?? 'none',
    karakaToo: ruler.karakaToo ?? 'no',
    md: grahaName(md.lord),
    mdSince: since(cat, Date.parse(md.start.earliest), dates, run),
    mdEnd: until(md),
    ad: grahaName(ad.lord),
    adSince: since(cat, Date.parse(ad.start.earliest), dates, run),
    adEnd: until(ad),
    reading: read ? read.period.level : 'none',
    direction: read ? read.direction : 'none',
    approx: approx ? 'yes' : 'no',
    // The easier time after the hard time the line says (foldCurrent).
    // "after that" when the date is the last one the line gives: the longer time's end when the
    // line names one, else its own end.
    ease: easeSelect(fold.easeFrom, fold.within ? withinEnd : untilText),
    easeFrom: fold.easeFrom ?? '',
  });
  const period = (p: Period): NowPeriod => ({
    lord: p.lord,
    startUtc: fromBirth(p.start.earliest),
    endUtc: p.end.latest,
  });
  const base = { text, md: period(md), ad: period(ad), periods };
  if (read) return { ...base, neutral: false, direction: read.direction };
  const { start, end } = whenRange(
    fromBirth(ad.start.earliest),
    ad.end.latest,
    dates,
    !inexact(ad),
  );
  return {
    ...base,
    neutral: true,
    reason: render(cat, key, {
      md: grahaName(md.lord),
      ad: grahaName(ad.lord),
      Ad: capitalise(grahaName(ad.lord)),
      same: md.lord === ad.lord ? 'yes' : 'no',
      single: start === end ? 'yes' : 'no',
      start,
      end,
      approx: inexact(ad) ? 'yes' : 'no',
    }),
  };
}

/**
 * Does the domain's 'now' line say how long it lasts and the longer time around it? (The plain
 * domains' lines do; career's technical line, reworded separately, does not yet.)
 */
const nowFolds = (cat: Catalog, domain: Domain): boolean => {
  const t = cat.entries.get(`timing.${domain}.now`)?.impact ?? '';
  return t.includes('{until}') && t.includes('{within');
};

/**
 * One current line per domain (user feedback, 2026-11): the 'now' line takes over every current
 * When line that is not inside another. A running line that reads as it does extends it ("until"
 * its end); a longer running line that reads otherwise is said in the same line ("within a
 * longer time to 2034 of ups and downs"); with a neutral 'now' line, the ordinary time around it
 * (a current quiet line) extends it to the end of the mahadasha, any part of that quiet line
 * before the mahadasha staying as an earlier line and any part after it as a later one. The
 * folded lines' periods go to NowLine.periods, so every year stays in some line. The shown flags
 * are then worked out again, as whenGroup and withQuiet set them.
 */
function foldCurrent(
  cat: Catalog,
  domain: Domain,
  lines: readonly TimingLine[],
  when: readonly WhenLine[],
  folded: Folded,
  run: Running | undefined,
  described: number | undefined,
  dates: WhenDates,
  asOfMs: number,
): { when: WhenLine[]; fold: NowFold } {
  const base: NowFold = {
    ...(folded.untilUtc
      ? { untilMs: Date.parse(folded.untilUtc), untilApprox: folded.untilApprox === true }
      : {}),
    ...(folded.easeFrom === undefined ? {} : { easeFrom: folded.easeFrom }),
  };
  if (!run || !nowFolds(cat, domain)) return { when: [...when], fold: base };
  const read = described === undefined ? undefined : lines[described]?.window;
  const ms = (iso: string): number => Date.parse(iso);
  const birth = dates.birthMs ?? -Infinity;
  const mdStart = Math.max(birth, ms(run.md.start.earliest));
  const mdEnd = ms(run.md.end.latest);
  const exact = !lines.some((l) => l.window.approximate);
  let untilMs = base.untilMs;
  let untilApprox = base.untilApprox === true;
  let within: NowFold['within'];
  const out: WhenLine[] = [];
  const quietPart = (s: number, e: number): void => {
    const { start, end } = whenRange(
      new Date(s).toISOString(),
      new Date(e).toISOString(),
      dates,
      exact,
    );
    if (start !== end) out.push(quietLine(cat, domain, s, e, start, end, asOfMs, false));
  };
  for (const w of when) {
    if (!w.current || w.within || w.past) {
      out.push(w);
      continue;
    }
    const s = ms(w.startUtc);
    const e = ms(w.endUtc);
    if (w.quiet) {
      if (read) {
        out.push(w);
        continue;
      }
      // neutral: the ordinary time around it, as far as the mahadasha runs
      if (s < mdStart) quietPart(s, mdStart);
      const to = Math.min(e, mdEnd);
      untilMs = Math.max(untilMs ?? to, to);
      if (to < e) quietPart(to, e);
      continue;
    }
    if (!read) {
      out.push(w);
      continue;
    }
    const approx = lines.some((l, i) => w.periods.includes(i) && l.window.approximate);
    if (w.direction === read.direction) {
      if (untilMs === undefined || e > untilMs) {
        untilMs = e;
        untilApprox = approx;
      }
    } else if (!within || e > within.endMs)
      within = { direction: w.direction as TimingReading['direction'], endMs: e, approx };
    // a second line that reads otherwise could not be said in the one line: keep it
    else out.push(w);
  }
  // the parts kept before and after the mahadasha go in their place in time
  out.sort((a, b) => ms(a.startUtc) - ms(b.startUtc) || (a.within ? 1 : 0) - (b.within ? 1 : 0));
  // When the hard time the line says is likely to get lighter: its own, to the end it is given,
  // else the longer hard time around it, to that one's end.
  const horizon = asOfMs + HORIZON_YEARS * 365.25 * DAY_MS;
  const readStart = read ? Math.max(birth, ms(read.startUtc)) : asOfMs;
  const ease =
    read?.direction === 'afflicts'
      ? easeAfter(
          lines,
          readStart,
          Math.max(untilMs ?? ms(read.endUtc), ms(read.endUtc)),
          untilApprox || read.approximate,
          horizon,
        )
      : within?.direction === 'afflicts'
        ? easeAfter(lines, asOfMs, within.endMs, within.approx, horizon)
        : undefined;
  const fold: NowFold = {
    ...(untilMs !== undefined ? { untilMs, untilApprox } : {}),
    ...(within ? { within } : {}),
    ...(ease ? { easeFrom: easeText(ease, dates) } : {}),
  };
  return { when: reshown(out, asOfMs), fold };
}

/** The shown flags again, by whenGroup's and withQuiet's rules, after lines were folded. */
function reshown(when: readonly WhenLine[], asOfMs: number): WhenLine[] {
  const ahead = when.filter(
    (w) => !w.quiet && !w.past && (w.current || Date.parse(w.startUtc) > asOfMs),
  );
  const current = ahead.filter((w) => w.current);
  const order = [...current, ...ahead.filter((w) => !w.current)];
  const shown = new Set(order.slice(0, Math.max(WHEN_SHOWN, current.length)));
  const lastShown = Math.max(...[...shown].map((w) => Date.parse(w.startUtc)), -Infinity);
  return when.map((w) => {
    const is = w.quiet
      ? !w.past && (w.current || Date.parse(w.startUtc) < lastShown)
      : shown.has(w);
    return is === w.shown ? w : changed(w, { shown: is });
  });
}

/**
 * The full sentence once per kind (user feedback, 2026-11): in the order a reader meets them
 * (the 'now' line, the shown lines, the earlier ones, the later ones), a line that reads as one
 * already said in full is said again short ("1916 to 1918: an ordinary time.", "2041 to 2044:
 * another slower, harder time."). Only the domains whose 'now' line folds (nowFolds) are
 * shortened; career's lines name a different ruler each and are reworded separately.
 */
function shortForms(
  cat: Catalog,
  domain: Domain,
  nowKind: string | undefined,
  when: readonly WhenLine[],
): WhenLine[] {
  if (!nowFolds(cat, domain)) return [...when];
  const kindOfDirection = (d: string): string =>
    d === 'none' || d === 'supports' || d === 'afflicts' ? d : 'mixed';
  const kindOf = (w: WhenLine): string => (w.quiet ? 'none' : kindOfDirection(w.direction));
  const said = new Set<string>(nowKind === undefined ? [] : [kindOfDirection(nowKind)]);
  const order = [
    ...when.filter((w) => w.shown),
    ...when.filter((w) => w.past),
    ...when.filter((w) => !w.shown && !w.past),
  ];
  const short = new Map<WhenLine, WhenLine>();
  for (const w of order) {
    const kind = kindOf(w);
    if (!said.has(kind)) {
      said.add(kind);
      continue;
    }
    const args = whenArgs.get(w);
    if (!args) continue;
    short.set(
      w,
      changed(w, {
        text: renderImpact(cat, 'timing.again', {
          single: 'no',
          within: 'no',
          approx: 'no',
          ease: 'no',
          easeFrom: '',
          ...args,
          kind,
          domain,
        }),
      }),
    );
  }
  return when.map((w) => short.get(w) ?? w);
}

function timingReport(
  cat: Catalog,
  spec: PeriodLineSpec,
  windows: readonly TimingReading[],
  asOfMs: number,
  timeKnown: boolean,
  dates: WhenDates,
  run?: Running,
): TimingReport {
  const horizon = asOfMs + HORIZON_YEARS * 365.25 * 86_400_000;
  // Nothing before birth (user feedback, 2026-11): a period over by the earliest possible birth
  // instant is left out, and the one running at birth is listed from birth.
  const birth = dates.birthMs ?? -Infinity;
  const listed = windows
    .filter((w) => Date.parse(w.startUtc) < horizon && Date.parse(w.endUtc) > birth)
    .map((w): TimingReading =>
      Date.parse(w.startUtc) < birth
        ? { ...w, startUtc: new Date(birth).toISOString() as IsoUtc }
        : w,
    );
  const from = year(new Date(asOfMs).toISOString());
  const and = render(cat, 'label.and').text;
  // S2/S11: each ruler's functional rule is said the first time it rules a period, then referred back.
  const said = new Set<string>();
  const key = `timing.${spec.domain}`;
  const lines = listed.map((w) => {
    const first = !said.has(w.period.lord);
    said.add(w.period.lord);
    const why = timingWhy(cat, spec, w, first, and);
    return {
      window: w,
      ...timingSource(spec, w, why.text),
      text: render(cat, `${key}.window`, timingArgs(w, dates)),
      why,
      past: Date.parse(w.endUtc) <= asOfMs,
    };
  });
  // `empty` speaks of the thirty years from asOf: said when no period runs in them, even when
  // earlier ones are listed.
  const noneId = !timeKnown
    ? `${key}.none`
    : lines.every((l) => l.past)
      ? `${key}.empty`
      : undefined;
  // Without the birth time no period is read for the domain, so the 'now' line is left out too.
  const now = timeKnown ? run : undefined;
  const at = (p: Period): number | undefined => {
    const i = lines.findIndex((l) => samePeriod(l.window.period, p));
    return i < 0 ? undefined : i;
  };
  const running = now ? [at(now.ad), at(now.md)].filter((i) => i !== undefined) : [];
  const described = running[0];
  const { when: whenAll, folded } = whenFolded(
    cat,
    spec.domain,
    lines,
    asOfMs,
    dates,
    described,
    running.slice(1),
  );
  const current = foldCurrent(
    cat,
    spec.domain,
    lines,
    whenAll,
    folded,
    now,
    described,
    dates,
    asOfMs,
  );
  const covered = new Set(current.when.flatMap((w) => w.periods));
  const nowText = now
    ? nowLine(
        cat,
        spec.domain,
        lines,
        now,
        described,
        lines.flatMap((_, i) => (covered.has(i) ? [] : [i])),
        dates,
        current.fold,
      )
    : undefined;
  // The kind the 'now' line says in full; a line that also says the longer time around it
  // gives neither kind's advice, so the next line of each kind is said in full.
  const nowKind = !nowText || current.fold.within ? undefined : (nowText.direction ?? 'none');
  const when = shortForms(cat, spec.domain, nowKind, current.when);
  return {
    domain: spec.domain,
    ...(lines.length > 0 ? { intro: render(cat, `${key}.intro`, { from }) } : {}),
    lines,
    ...(noneId ? { none: render(cat, noneId, { from }) } : {}),
    ...(nowText ? { now: nowText } : {}),
    when,
    ...(noneId ? { whenNone: renderImpact(cat, noneId, { from }) } : {}),
  };
}

function frameList(frames: readonly string[], and: string): string {
  return listOf(
    frames.map((f) => (f === 'Venus' ? 'Venus' : `the ${f}`)),
    and,
  );
}

const TITHI_NAMES: Readonly<Record<string, string>> = {
  '1': 'Pratipada',
  '2': 'Dvitiya',
  '3': 'Tritiya',
  '4': 'Chaturthi',
  '5': 'Panchami',
  '6': 'Shashthi',
  '7': 'Saptami',
  '8': 'Ashtami',
  '9': 'Navami',
  '10': 'Dashami',
  '11': 'Ekadashi',
  '12': 'Dvadashi',
  '13': 'Trayodashi',
  '14': 'Chaturdashi',
  '15': 'Purnima',
  '30': 'Amavasya',
};

const titleCase = (k: string): string => k.charAt(0).toUpperCase() + k.slice(1);
const signName = (k: string): string => SIGNS.find((s) => s.toLowerCase() === k) ?? titleCase(k);

/** The placement of an entry in plain words, from its id (the ids name the placement). */
function placementText(cat: Catalog, module: DescriptiveModule, id: string): Text {
  const [, a = '', b = ''] = id.split('.');
  const graha = (k: string): string => capitalise(grahaName(titleCase(k)));
  switch (module) {
    case 'panchangBirth': {
      if (a === 'tithi') return render(cat, 'label.placement.tithi', { name: TITHI_NAMES[b] ?? b });
      if (a === 'yoga') {
        const name = YOGA_NAMES.find((y) => y.toLowerCase() === b) ?? titleCase(b);
        return render(cat, 'label.placement.yoga', { name });
      }
      return render(cat, 'label.placement.karana', { name: titleCase(b) });
    }
    case 'grahaInSign':
      return render(cat, 'label.placement.grahaInSign', { Graha: graha(a), sign: signName(b) });
    case 'grahaInHouse':
      return render(cat, 'label.placement.grahaInHouse', {
        Graha: graha(a),
        house: ordinal(Number(b)),
      });
    case 'lordInHouse':
      return render(cat, 'label.placement.lordInHouse', {
        lordOf: ordinal(Number(a)),
        placedIn: ordinal(Number(b)),
      });
    case 'striJataka':
      return a === 'spouse'
        ? render(cat, 'label.placement.striSpouse', { Graha: graha(b) })
        : render(cat, `label.placement.stri.${a}.${b}`);
  }
}

/** Health is mentioned in the reading's text: the section then carries the health care note. */
const MENTIONS_HEALTH = /\bhealth\b/i;

/** The domain states each reading direction disagrees with (ADR 0033). */
const DISAGREES: Readonly<Record<DescriptiveLean['direction'], readonly DomainState[]>> = {
  supportive: ['challenging', 'leans-challenging'],
  challenging: ['favourable', 'leans-favourable'],
};

/**
 * ADR 0033: a reading never stands flat against its domain's verdict. When the reading's
 * direction disagrees with one or more domains' verdicts (at the stated instant), one line saying
 * the overall reading takes precedence, naming the domain when there is only one (decision-tables
 * section 4: only the decision table combines the evidence, and one placement is one input to it).
 */
function precedenceLines(
  cat: Catalog,
  e: DescriptiveEntry,
  verdicts: ReadonlyMap<Domain, DomainState>,
): readonly Text[] {
  const against = (e.domains ?? []).filter((l) => {
    const state = verdicts.get(l.domain);
    return state !== undefined && DISAGREES[l.direction].includes(state);
  });
  // One short line per reading, however many domains it disagrees with: the section intro
  // already says single placements often disagree, so the note is never repeated on one item.
  const [first] = against;
  if (first === undefined) return [];
  const domain = against.length === 1 ? first.domain : 'several';
  return [render(cat, 'label.placements.precedence', { domain })];
}

/**
 * The descriptive readings over the birth-time window: describeChart on every segment, keeping
 * the readings every segment gives (in the stated instant's order). `verdicts` holds each
 * domain's state at the stated instant, for the precedence lines.
 */
export function placementsReport(
  cat: Catalog,
  facts: ReportFacts,
  gender: ReportOptions['gender'],
  statedMs: number,
  verdicts: ReadonlyMap<Domain, DomainState> = new Map(),
): PlacementsReport {
  const opts = { gender };
  const stated = describeChart(facts, factsView(snapshotAt(facts, statedMs)), opts);
  const all: DescriptiveReadings[] = segmentFacts(facts).map((s) =>
    describeChart(facts, factsView(s.value), opts),
  );
  let dropped = false;
  const groups: PlacementGroup[] = [];
  for (const module of DESCRIPTIVE_MODULES) {
    const entries: readonly DescriptiveEntry[] = stated[module];
    const everywhere = (e: DescriptiveEntry): boolean =>
      all.every((r) => (r[module] as readonly DescriptiveEntry[]).some((x) => x.id === e.id));
    const kept = entries.filter(everywhere);
    if (kept.length < entries.length || all.some((r) => r[module].length > kept.length))
      dropped = true;
    if (kept.length === 0) continue;
    groups.push({
      module,
      title: render(cat, 'label.placements.group', { module }),
      readings: kept.map((e) => {
        const precedence = precedenceLines(cat, e, verdicts);
        return {
          id: e.id,
          placement: placementText(cat, module, e.id),
          text: render(cat, e.id),
          source: e.source,
          sourceText: render(cat, 'label.placements.source', {
            text: e.source.text,
            locator: e.source.locator,
            checked: e.source.locatorChecked ? 'yes' : 'no',
          }),
          ...(precedence.length > 0 ? { precedence } : {}),
        };
      }),
    });
  }
  const health = groups.some((g) => g.readings.some((r) => MENTIONS_HEALTH.test(r.text.text)));
  return {
    title: render(cat, 'label.placements.title'),
    intro: render(cat, 'label.placements.intro'),
    groups,
    ...(health ? { careNote: render(cat, 'label.careNote.health') } : {}),
    ...(dropped ? { timeNote: render(cat, 'label.placements.timeNote') } : {}),
    ...(facts.lagnaFrame === undefined
      ? { timeNeeded: render(cat, 'label.placements.timeNeeded') }
      : {}),
  };
}

/**
 * The popular-tradition block (M9): the houses counted, and the classical state with its reason;
 * when no point has it, the neutral popular.mangal.absent ('absent', or the lagna not known).
 */
export function popularText(cat: Catalog, mangal: PopularMangal, view?: FactsView): Text {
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
  // R1a S4: a combust or debilitated benefic still sets it aside; the line says so.
  const weak = [...mangal.beneficConjunct, ...asp].flatMap((g) => {
    const p = view?.planet(g);
    if (!p) return [];
    const why = p.combust ? 'combust' : p.dignity === 'debilitated' ? 'debilitated' : undefined;
    return why
      ? [render(cat, 'popular.mangal.weak', { Graha: capitalise(grahaName(g)), why }).text]
      : [];
  });
  return render(cat, 'popular.mangal.present', {
    hasWeak: classical === 'cancelled' && weak.length > 0 ? 'yes' : 'no',
    weak: listOf(weak, and),
    both: conj.length + asp.length > 1 ? 'yes' : 'no',
    houses,
    frames: frameList(mangal.frames, and),
    classical,
    reason,
  });
}

/** R2: the popular block's plain first sentence, from the same entry as its text. */
export function popularImpact(cat: Catalog, mangal: PopularMangal): Text {
  if (!mangal.present)
    return renderImpact(cat, 'popular.mangal.absent', {
      classical: mangal.classical === 'absent' ? 'absent' : 'unknown',
    });
  return renderImpact(cat, 'popular.mangal.present', {
    classical:
      mangal.classical === 'absent' && mangal.inMangalHouse ? 'cancelled' : mangal.classical,
  });
}

/** The table input a family's verdict feeds: a D1 input of its family and house, or the varga input of its frame. */
function inputOf(spec: DomainSpec, f: FamilyReport): string | undefined {
  const house = f.house ?? spec.houses[0];
  const housed = f.family === 'bhava' || f.family === 'bhavesh';
  const sameHouse = (h: HouseNumber | undefined) => !housed || (h ?? spec.houses[0]) === house;
  const isVarga = f.frame === 'D7' || f.frame === 'D9' || f.frame === 'D10';
  return Object.entries(spec.table.inputs).find(([, inp]) =>
    inp.kind === 'd1'
      ? !isVarga && inp.family === f.family && sameHouse(inp.house)
      : inp.varga === f.frame && inp.families.includes(f.family) && sameHouse(inp.house),
  )?.[0];
}

/**
 * R1a S3: the summary's parts as the reader will see them, from the deciding lines shown (role
 * 'counted'): a part speaks well only when its shown findings are all in favour, is under
 * strain when all are against, and pulls both ways only when it shows both. With
 * summaryByKaraka (personality), the karakas are named by planet (KSun, KMoon), and together
 * only when all agree. A part with no shown finding is left out; with none at all, the
 * table's inputs are used. Parts follow the table's input order.
 */
export function shownInputs(
  spec: DomainSpec,
  families: readonly FamilyReport[],
  inputs: Readonly<Record<string, FamilyState>>,
): Record<string, FamilyState> {
  const byKaraka = spec.report.summaryByKaraka;
  const dirs = new Map<string, Set<string>>();
  for (const f of families) {
    const base = inputOf(spec, f);
    if (!base || !(base in inputs)) continue;
    const perKaraka =
      byKaraka && f.family === 'karaka' && !(spec.table.inputs[base]?.kind === 'varga');
    for (const l of f.lines) {
      if (l.role !== 'counted' || l.match.direction === 'modifies') continue;
      const sym = perKaraka ? `${base}${l.match.baseFacts[0].graha}` : base;
      const set = dirs.get(sym) ?? new Set<string>();
      set.add(l.match.direction);
      dirs.set(sym, set);
    }
  }
  if (dirs.size === 0) return { ...inputs };
  const out = new Map<string, FamilyState>();
  for (const [sym, d] of dirs)
    out.set(sym, d.size > 1 ? 'mixed' : d.has('supports') ? 'favourable' : 'challenging');
  const order: string[] = [];
  for (const [sym, inp] of Object.entries(spec.table.inputs)) {
    order.push(sym);
    if (!byKaraka || inp.kind !== 'd1' || inp.family !== 'karaka') continue;
    const each = spec.karakas.map((g) => `${sym}${g}`);
    order.push(...each);
    const first = out.get(each[0] ?? '');
    if (first !== undefined && each.every((k) => out.get(k) === first)) {
      out.set(sym, first);
      for (const k of each) out.delete(k);
    }
  }
  return Object.fromEntries(
    order.flatMap((k) => {
      const s = out.get(k);
      return s === undefined ? [] : [[k, s] as const];
    }),
  );
}

/** Rule key -> how a supporting finding names the planet's role, for a bridging clause (S4). */
const BRIDGE_ROLE: Readonly<Record<string, string>> = Object.assign(
  {},
  ...DOMAIN_SPECS.map((d) => d.report.bridgeRoles),
) as Record<string, string>;

/**
 * The finding lines' last pass, in reading order (R1a):
 * - S11: Varahamihira's grading (BJ 20.11) is said in full once per report, then referred back;
 * - S4: a line that counts a planet as a malefic for a reason of the chart (the waning Moon,
 *   Mercury in a malefic's company) says, in one clause, that the planet also counts in favour
 *   when a counted line of the same domain says so (as lord in dignity, as karaka, ...). When no
 *   counted line does, a lower-rung one may, as it is still shown beside it; but only while
 *   "What this means for you" (domainImpact, counted lines only) has a favourable sentence, so the
 *   clause's "in favour" is never the only favour the domain shows (R2).
 */
function finishLines(cat: Catalog, domains: readonly DomainReport[]): DomainReport[] {
  const extra = new Map<FindingLine, Record<string, string>>();
  const add = (l: FindingLine, x: Record<string, string>) =>
    extra.set(l, { ...(extra.get(l) ?? {}), ...x });
  let bjSaid = false;
  for (const d of domains) {
    const ordered = d.families.flatMap((f) => {
      const o = familyLineOrder(f);
      return [...o.deciding, ...o.more];
    });
    for (const l of ordered) {
      if (!cat.entries.get(`rule.${l.ruleKey}`)?.text.includes('{bj,')) continue;
      if (bjSaid) add(l, { bj: 'again' });
      bjSaid = true;
    }
    const supporting = ordered.filter(
      (l) => l.match.direction === 'supports' && BRIDGE_ROLE[l.ruleKey] !== undefined,
    );
    const plainFavour = d.impact.some((i) => i.side === 'supports');
    const support = [
      ...supporting.filter((l) => l.role === 'counted'),
      ...(plainFavour ? supporting.filter((l) => l.role === 'lower-rung') : []),
    ];
    for (const l of ordered) {
      const a = LATER.get(l)?.args;
      if (!a || l.role === 'alternative') continue;
      // The planet the clause is about: the companion, when the text names it.
      const c = namesCompanion(cat, l.ruleKey);
      const nature = c ? a.companionNature : a.nature;
      if (nature !== 'waningmoon' && nature !== 'mercury') continue;
      const s = support.find(
        (x) => LATER.get(x)?.args.lordKey === (c ? a.companionKey : a.grahaKey),
      );
      const sa = s && LATER.get(s)?.args;
      if (!s || !sa) continue;
      add(l, {
        hasBridge: 'yes',
        bridge: render(cat, `bridge.role.${d.domain}`, {
          rule: BRIDGE_ROLE[s.ruleKey] ?? 'other',
          frame: String(sa.frame),
          dignity: String(sa.dignity),
          grahaKey: String(sa.grahaKey),
        }).text,
      });
    }
  }
  const redo = (l: FindingLine): FindingLine => {
    const x = extra.get(l);
    const later = LATER.get(l);
    return x && later ? { ...l, text: later.render(x) } : l;
  };
  return domains.map((d) => ({
    ...d,
    families: d.families.map((f) => ({ ...f, lines: f.lines.map(redo) })),
  }));
}

/**
 * R2: at most this many findings speak in a domain's impact layer. Each finding's plain reading
 * is two or three sentences and the row's closing passage two to four, so the paragraph runs to
 * about 90-180 words (the user's length decision, 2026-11; STYLE.md section 6). The readings one
 * rule gives for different planets take one place between them.
 */
export const IMPACT_MAX_FINDINGS = 3;
/** The most readings one place holds: one rule read for two different planets. */
export const IMPACT_SLOT_READINGS = 2;

/**
 * "Married life may ..." -> "married life may ..." after "Depending on your exact birth time, ".
 * The impact layer names no planet (STYLE.md section 6), sign or author, so no reading opens on
 * a name that would keep its capital.
 */
export const lowerInitial = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * R2: "What this means for you". The plain readings of the deciding findings (role 'counted',
 * for or against), each said once however many findings share it, what helps first and then
 * what needs care, then the row's own plain line. A finding that holds over only part of the
 * birth-time window says so. With findings on both sides, both sides are said. Only the
 * families the table's inputs read (`read`, all when absent) speak here: the strength family is
 * listed, but no row reads it (OQ-DT-5), so it does not decide and is not said.
 *
 * Each rule reading gets its finding's arguments (matchArgs: `grahaKey`, `frame`,
 * `companionKey`, ...) and `again`: 'yes' when an earlier reading in the paragraph is about the
 * same planet from the other side, so the text can say "Even so, ...", 'also' when it is from
 * the same side, and 'more' for a second planet of one rule. The text names no planet (the
 * user's decision, 2026-11-16): `grahaKey` may only vary the wording by the planet's nature.
 */
export function domainImpact(
  cat: Catalog,
  row: string,
  families: readonly FamilyReport[],
  gender: string,
  read?: ReadonlySet<FamilyId>,
): ImpactLine[] {
  interface Said {
    /** The plain sentence: the key it is said once by. */
    readonly text: Text;
    readonly args: Args;
    stable: boolean;
    readonly from: string[];
  }
  /** One place among IMPACT_MAX_FINDINGS: a rule's readings, one per planet it names. */
  type Slot = Said[];
  const overall = renderImpact(cat, `row.${row}`, { gender });
  const sides: Record<'supports' | 'afflicts', Slot[]> = { supports: [], afflicts: [] };
  for (const f of families) {
    if (read && !read.has(f.family)) continue;
    for (const l of familyLineOrder(f).deciding) {
      const side = l.match.direction;
      if (l.role !== 'counted' || (side !== 'supports' && side !== 'afflicts')) continue;
      const args = LATER.get(l)?.args ?? { gender };
      const text = renderImpact(cat, `rule.${l.ruleKey}`, { ...args, again: 'no' });
      const stable = l.certainty === 'stable';
      // A rule read for the same planet in another frame (from the Moon, in a division) is the
      // same reading: the catalogue words it for its frame, but it is said once.
      const prior = sides[side]
        .flat()
        .find(
          (x) =>
            x.text.text === text.text ||
            (x.from[0] === l.ruleKey &&
              x.args.grahaKey !== undefined &&
              x.args.grahaKey === args.grahaKey &&
              x.args.companionKey === args.companionKey),
        );
      if (!prior) {
        const said: Said = { text, args, stable, from: [l.ruleKey] };
        const slot = sides[side].find((s) => s[0]?.from[0] === l.ruleKey);
        if (!slot) {
          sides[side].push([said]);
          continue;
        }
        // The impact names no planet (STYLE.md section 6), so a rule read for a second planet
        // would say its idea again. It adds a short continuation (`again` 'more') only where the
        // catalogue words one, for a planet or frame whose reading means something different;
        // otherwise the rule's one reading speaks for both. A rule read for a third planet is
        // not said: two readings of one rule are the most a place holds.
        const more = renderImpact(cat, `rule.${l.ruleKey}`, { ...args, again: 'more' });
        if (more.text === text.text) {
          const first = slot[0];
          if (first) first.stable ||= stable;
        } else if (slot.length < IMPACT_SLOT_READINGS) slot.push(said);
        continue;
      }
      if (!prior.from.includes(l.ruleKey)) prior.from.push(l.ruleKey);
      prior.stable ||= stable;
    }
  }
  type Picked = ImpactLine & { readonly stable: boolean; readonly args: Args };
  const pickFor = (room: number): Picked[] => {
    const [s, a] = [sides.supports, sides.afflicts];
    if (room <= 0) return [];
    // Never more than the room: with one place and both sides, what helps is said.
    let nS = Math.min(s.length, room);
    let nA = Math.min(a.length, room - nS);
    if (s.length > 0 && a.length > 0 && room >= 2) {
      // Both sides: one of each, and any place left to the side with more to say.
      const spare = room - 2;
      const toA = a.length > s.length;
      nS = Math.min(s.length, 1 + (toA ? 0 : spare));
      nA = Math.min(a.length, 1 + (toA ? spare : 0));
    }
    const pick = (xs: readonly Slot[], n: number, side: 'supports' | 'afflicts'): Picked[] =>
      xs
        .slice(0, n)
        .flat()
        .map((x) => ({ text: x.text, side, from: x.from, stable: x.stable, args: x.args }));
    return [...pick(s, nS, 'supports'), ...pick(a, nA, 'afflicts')];
  };
  // The same planet read again by another rule says so: from the other side `again` is 'yes'
  // ("Even so, ..."), from the same side 'also'. A second planet read by the same rule gets
  // 'more' (whatever was said of it before): its short continuation, so the rule's opening line
  // is not said twice. A catalogue without the branch says its usual text.
  const again = (xs: readonly Picked[]): Picked[] =>
    xs.map((x, i) => {
      const earlier = xs.slice(0, i);
      const before = earlier.filter(
        (y) => y.args.grahaKey !== undefined && y.args.grahaKey === x.args.grahaKey,
      );
      const sameRule = earlier.some((y) => y.side === x.side && y.from[0] === x.from[0]);
      if (before.length === 0 && !sameRule) return x;
      // 'more' first: after its rule's opening line, "Even so" or a repeated lead would echo it.
      const value = sameRule ? 'more' : before.some((y) => y.side !== x.side) ? 'yes' : 'also';
      return {
        ...x,
        text: renderImpact(cat, `rule.${x.from[0] ?? ''}`, { ...x.args, again: value }),
      };
    });
  // A finding holding over only part of the birth-time window says so, once: one lead sentence
  // opens the paragraph whenever any finding said is such a finding, rather than "Depending on
  // your exact birth time, ..." opening sentence after sentence (novice review, 2026-11-19).
  const picked = again(pickFor(IMPACT_MAX_FINDINGS));
  const lead = picked.some((x) => !x.stable);
  const said = ({ text, side, from, stable }: Picked): ImpactLine => ({
    side,
    from,
    text:
      lead || stable
        ? text
        : {
            ...text,
            text: render(cat, 'label.dependsOnTime', { text: lowerInitial(text.text) }).text,
          },
  });
  return [
    ...(lead
      ? [{ text: render(cat, 'label.impactDependsOnTime'), side: 'overall' as const, from: [] }]
      : []),
    ...picked.map(said),
    { text: overall, side: 'overall', from: [row] },
  ];
}

/** The families a domain's decision-table inputs read. */
const readFamilies = (spec: DomainSpec): ReadonlySet<FamilyId> =>
  new Set(
    Object.values<InputSpec>(spec.table.inputs).flatMap((i) =>
      i.kind === 'd1' ? [i.family] : i.families,
    ),
  );

/** M10: "Your seventh house and Venus speak well for marriage; the lord of your seventh house is under strain". */
export function summaryClauses(
  cat: Catalog,
  domain: Domain,
  inputs: Readonly<Record<string, FamilyState>>,
): string {
  // The karaka input of a summaryByKaraka domain names several planets.
  const spec = DOMAIN_SPECS.find((d) => d.domain === domain);
  const several = new Set(
    spec?.report.summaryByKaraka
      ? Object.entries(spec.table.inputs)
          .filter(([, inp]) => inp.kind === 'd1' && inp.family === 'karaka')
          .map(([sym]) => sym)
      : [],
  );
  const and = render(cat, 'label.and').text;
  const side = (state: FamilyState, key: string): string | undefined => {
    const syms = Object.keys(inputs).filter((s) => inputs[s] === state);
    if (syms.length === 0) return undefined;
    const parts = syms.map((part) => render(cat, `summary.part.${domain}`, { part }).text);
    // The yoga input 'Y' names several combinations, so it is plural on its own.
    const plural = syms.length > 1 || several.has(syms[0] ?? '') || syms[0] === 'Y';
    return render(cat, 'summary.clause', {
      side: key,
      parts: listOf(parts, and),
      plural: plural ? 'yes' : 'no',
      goodFor: render(cat, `summary.goodFor.${domain}`).text,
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
  d.timeSensitiveInputs?.forEach(add);
  add(d.grounds);
  add(d.driver);
  add(d.summary);
  add(d.mergeNote);
  add(d.timeNeeded);
  add(d.careNote);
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
    ...(d.timeSensitiveInputs ? { timeSensitiveInputs: d.timeSensitiveInputs.map(at) } : {}),
    ...(d.mergeNote ? { mergeNote: at(d.mergeNote) } : {}),
    ...(d.timeNeeded ? { timeNeeded: at(d.timeNeeded) } : {}),
    ...(d.careNote ? { careNote: at(d.careNote) } : {}),
    ...(d.grounds ? { grounds: at(d.grounds) } : {}),
    ...(d.driver ? { driver: at(d.driver) } : {}),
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
  if (t.now?.reason) run.push(t.now.reason);
  const g = glossRun(locale, run);
  const at = (x: Text): Text => g.get(x) ?? x;
  return {
    ...t,
    ...(t.intro ? { intro: at(t.intro) } : {}),
    ...(t.now?.reason ? { now: { ...t.now, reason: at(t.now.reason) } } : {}),
    ...(t.none ? { none: at(t.none) } : {}),
    lines: t.lines.map((l) => ({ ...l, text: at(l.text), why: at(l.why) })),
  };
}

/**
 * The away-from-home block (section 11.7) in reading order: its classical texts (label, plain
 * paragraph, findings, When lines with their reasons), then the popular block's texts.
 */
function glossPravasa(locale: ContentLocale, p: PravasaReport): PravasaReport {
  const run: Text[] = [p.label];
  if (p.impact) run.push(p.impact);
  run.push(...p.findings);
  if (p.whenLead) run.push(p.whenLead);
  for (const w of p.when) run.push(w.text, ...w.reasons);
  if (p.popular) run.push(p.popular.label, ...p.popular.impact, ...p.popular.findings);
  const g = glossRun(locale, run);
  const at = (x: Text): Text => g.get(x) ?? x;
  return {
    ...p,
    label: at(p.label),
    ...(p.impact ? { impact: at(p.impact) } : {}),
    findings: p.findings.map(at),
    ...(p.whenLead ? { whenLead: at(p.whenLead) } : {}),
    when: p.when.map((w) => ({ ...w, text: at(w.text), reasons: w.reasons.map(at) })),
    ...(p.popular
      ? {
          popular: {
            label: at(p.popular.label),
            impact: p.popular.impact.map(at),
            findings: p.popular.findings.map(at),
          },
        }
      : {}),
  };
}

/** Glossary ids used anywhere in the report, in glossary order. */
function usedGlossary(
  locale: ContentLocale,
  d: readonly DomainReport[],
  t: readonly TimingReport[],
  p: PopularBlock,
  pravasa: PravasaReport,
): string[] {
  const ids = new Set<string>();
  const note = (x: Text | undefined) => x?.terms?.forEach((u) => ids.add(u.id));
  [
    pravasa.label,
    pravasa.impact,
    ...pravasa.findings,
    pravasa.whenLead,
    ...pravasa.when.flatMap((w) => [w.text, ...w.reasons]),
    pravasa.popular?.label,
    ...(pravasa.popular?.impact ?? []),
    ...(pravasa.popular?.findings ?? []),
  ].forEach(note);
  for (const x of d) {
    [
      x.timeSensitive,
      ...(x.timeSensitiveInputs ?? []),
      x.grounds,
      x.driver,
      x.summary,
      x.mergeNote,
      x.timeNeeded,
      x.careNote,
    ].forEach(note);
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
  // Period lines of every domain that has them, read before the domains (diagnostics order).
  const timings: { spec: PeriodLineSpec; lines: PeriodLines }[] = [];
  for (const s of DOMAIN_SPECS)
    if (s.timing) timings.push({ spec: s.timing, lines: periodLines(facts, s.timing) });
  for (const t of timings) diagnostics.push(...t.lines.diagnostics);
  const known = new Set(rules.map((r) => `${r.id}@${String(r.version)}`));
  // The chart behind each verdict (grounds.ts), read at the stated birth time.
  const statedView = factsView(snapshotAt(facts, statedMs));
  const yogasFound = (() => {
    const y = yogaReport(facts);
    return y.ok ? y.value.found : [];
  })();
  const groundsOf = (spec: DomainSpec): { grounds: Text } | undefined => {
    const g = domainGrounds(cat, spec, statedView, yogasFound);
    return g ? { grounds: g } : undefined;
  };
  const domains: DomainReport[] = [];
  for (const spec of DOMAIN_SPECS) {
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
      familyReport(cat, spec, f, ctx, r.value.stated, gender, wanted),
    );
    const tsId = `label.timeSensitiveInput.${spec.domain}`;
    const tsNotes = cat.entries.has(tsId)
      ? r.value.timeSensitiveInputs.flatMap((sym) => {
          const inp = spec.table.inputs[sym];
          return inp?.kind === 'varga' ? [render(cat, tsId, { input: sym, varga: inp.varga })] : [];
        })
      : [];
    const needsTime = v.families.some((f) =>
      (f.unevaluated ?? []).some((u) => u.code === 'TIME_UNKNOWN'),
    );
    domains.push({
      ...v,
      timing: timings.find((t) => t.spec.domain === spec.domain)?.lines.windows ?? [],
      title: render(cat, `label.domain.${spec.domain}`),
      summary: render(cat, `row.${v.decisionRow}`, {
        gender,
        clauses: summaryClauses(
          cat,
          spec.domain,
          shownInputs(spec, families, r.value.stated.inputs),
        ),
      }),
      stateLabel: render(cat, 'label.state', { state: stateKey(v.state) }),
      headline: render(cat, `label.headline.${spec.domain}`, { state: stateKey(v.state) }),
      impact: domainImpact(cat, v.decisionRow, families, gender, readFamilies(spec)),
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
      ...(needsTime ? { timeNeeded: render(cat, `label.timeNeeded.${spec.domain}`) } : {}),
      ...(tsNotes.length > 0 ? { timeSensitiveInputs: tsNotes } : {}),
      ...(v.families.some((f) => f.mergedFrames.includes('moon'))
        ? { mergeNote: render(cat, 'label.mergeNote') }
        : {}),
      ...(spec.report.careNote ? { careNote: render(cat, `label.careNote.${spec.domain}`) } : {}),
      ...(groundsOf(spec) ?? {}),
      families,
    });
  }

  const snapshot = snapshotAt(facts, statedMs);
  const mangal = popularMangal(snapshot, profile);
  const popular = popularText(cat, mangal, factsView(snapshot));
  const popularBlock: PopularBlock = {
    label: render(cat, 'popular.label'),
    mangal,
    text: glossRun(contentLocale, [popular]).get(popular) ?? popular,
    impact: popularImpact(cat, mangal),
  };
  const asOfMs = Date.parse(asOf);
  const running = runningPeriods(valueAt(facts.dasha.periods, statedMs), asOfMs);
  const run: Running | undefined = running && {
    ...running,
    asOf,
    today: options.asOfIsToday === true,
  };
  const timingReports = timings
    .map((t) =>
      timingReport(
        cat,
        t.spec,
        t.lines.windows,
        asOfMs,
        snapshot.lagnaFrame !== undefined,
        {
          asOfMs,
          offsetSec: facts.resolved.offsetSec,
          tz: options.zone,
          birthMs: Date.parse(facts.resolved.window[0]),
        },
        run,
      ),
    )
    .map((t) => glossTiming(contentLocale, t));
  const periodEnd = (p: Period): string => {
    const exact = p.end.earliest === p.end.latest && p.start.earliest === p.start.latest;
    const e = zonedYmd(Date.parse(p.end.latest), {
      asOfMs,
      offsetSec: facts.resolved.offsetSec,
      tz: options.zone,
    });
    return exact ? `${String(e.d)} ${MONTH_ABBR[e.mo] ?? ''} ${String(e.y)}` : String(e.y);
  };
  const withDriver = (d: DomainReport): DomainReport => {
    const spec = DOMAIN_SPECS.find((s) => s.domain === d.domain);
    const now = timingReports.find((t) => t.domain === d.domain)?.now;
    const driver =
      spec &&
      domainDriver(
        cat,
        spec,
        statedView,
        yogasFound,
        running,
        periodEnd,
        now && !now.neutral ? now.direction : undefined,
      );
    return driver ? { ...d, driver } : d;
  };
  const glossedDomains = finishLines(cat, domains)
    .map(withDriver)
    .map((d) => glossDomain(contentLocale, d));
  const whenDates: WhenDates = {
    asOfMs,
    offsetSec: facts.resolved.offsetSec,
    tz: options.zone,
  };
  const pravasa = glossPravasa(
    contentLocale,
    pravasaReport(cat, factsView(snapshot), valueAt(facts.dasha.periods, statedMs), {
      asOfMs,
      horizonMs: asOfMs + HORIZON_YEARS * 365.25 * DAY_MS,
      shownMax: WHEN_SHOWN,
      range: (s, e, exact) => whenRange(s, e, whenDates, exact),
    }),
  );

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
      pravasa,
      placements: placementsReport(
        cat,
        facts,
        options.gender,
        statedMs,
        new Map(glossedDomains.map((d) => [d.domain, d.state])),
      ),
      glossary: usedGlossary(contentLocale, glossedDomains, timingReports, popularBlock, pravasa),
      diagnostics,
    },
    diagnostics,
  };
}
