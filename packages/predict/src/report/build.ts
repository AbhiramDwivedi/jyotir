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
  Facts,
  FamilyVerdict,
  IsoDate,
  Report,
  Result,
  RuleMatch,
} from '@jyotir/engine';
import type { DomainSpec } from '../domain/spec.js';
import { MARRIAGE, PERSONALITY } from '../domain/spec.js';
import { evaluateDomain } from '../domain/evaluate.js';
import { snapshotAt } from '../facts/segments.js';
import type { FactsSource } from '../facts/view.js';
import type { PopularMangal } from '../popular/mangal.js';
import { popularMangal } from '../popular/mangal.js';
import { RULES } from '../rules/catalog.js';
import type { TimingReading } from '../timing/marriage.js';
import { marriageTiming } from '../timing/marriage.js';
import type { DomainVerdict, Rule } from '../types.js';
import { ruleKey, rungRank } from '../types.js';
import type { Args, Catalog, ContentLocale, Text } from './content.js';
import { catalog, render } from './content.js';

export type ReportFacts = FactsSource & Pick<Facts, 'dasha' | 'provenance'>;

export interface ReportOptions {
  /** BirthInput.asOf, echoed in the report; it also drops timing windows already over. */
  readonly asOf?: IsoDate;
  readonly gender?: 'male' | 'female' | 'unspecified';
  /** Defaults to the production catalogue (tests pass schematic rules). */
  readonly rules?: readonly Rule[];
}

/** How a match took part in its family verdict. */
export type FindingRole = 'counted' | 'lower-rung' | 'outweighed' | 'counted-under';

export interface FindingLine {
  readonly ruleKey: string;
  readonly role: FindingRole;
  readonly match: RuleMatch;
  readonly text: Text;
  /** Set unless the finding decided: lower rung, outweighed, or counted once elsewhere. */
  readonly roleLabel?: Text;
  readonly locator: string;
}

export interface FamilyReport extends FamilyVerdict {
  readonly title: Text;
  readonly frameLabel: Text;
  readonly stateLabel: Text;
  readonly lines: readonly FindingLine[];
  /** One line per missing-fact code, when rules could not be evaluated. */
  readonly unevaluatedLabels: readonly Text[];
}

export interface DomainReport extends DomainVerdict {
  readonly title: Text;
  readonly summary: Text;
  readonly stateLabel: Text;
  readonly families: readonly FamilyReport[];
}

export interface TimingLine {
  readonly window: TimingReading;
  readonly text: Text;
  readonly why: Text;
}

export interface TimingReport {
  readonly domain: 'marriage';
  readonly intro: Text;
  /** Windows not yet over at asOf (all of them in DomainVerdict.timing). */
  readonly lines: readonly TimingLine[];
  readonly none?: Text;
}

export interface PopularBlock {
  readonly label: Text;
  readonly mangal: PopularMangal;
  readonly text?: Text;
}

export interface AssembledReport extends Report {
  readonly locale: ContentLocale;
  readonly domains: readonly DomainReport[];
  readonly timing: readonly TimingReport[];
  readonly popularBlock: PopularBlock;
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

const genderArg = (g: ReportOptions['gender']): string =>
  g === 'male' || g === 'female' ? g : 'other';

/** "the Sun", "the Moon", "Mars": the planet as it reads mid-sentence. */
export const grahaName = (g: string): string => (g === 'Sun' || g === 'Moon' ? `the ${g}` : g);
const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** ICU arguments for a rule line, read from the match itself. */
export function matchArgs(m: RuleMatch, gender: string): Args {
  const lordFact = m.facts.find((f) => f.path.endsWith('.lord'))?.value;
  const graha: string = m.baseFacts[0].graha;
  const lord = String(lordFact ?? graha);
  const dignity = m.facts.find(
    (f) => f.path.startsWith('dignity.') || f.path.endsWith('.dignity'),
  )?.value;
  const house = m.facts.find((f) => f.path.includes('planetHouses'))?.value;
  const joins = m.facts.some((f) => f.path.endsWith('.occupants') && f.value === lord);
  return {
    graha: grahaName(graha),
    Graha: capitalise(grahaName(graha)),
    lord: grahaName(lord),
    Lord: capitalise(grahaName(lord)),
    how: joins ? 'joins' : 'aspects',
    dignity: String(dignity ?? 'none'),
    house: typeof house === 'number' ? ordinal(house) : '',
    frame: m.frame,
    gender,
  };
}

function familyReport(
  cat: Catalog,
  v: FamilyVerdict,
  gender: string,
  wanted: (k: string) => boolean,
): FamilyReport {
  const ROLE_LABEL: Partial<Record<FindingRole, string>> = {
    'lower-rung': 'label.lowerRung',
    outweighed: 'label.outweighed',
    'counted-under': 'label.countedUnder',
  };
  const line = (m: RuleMatch, role: FindingRole): FindingLine => {
    const label = ROLE_LABEL[role];
    return {
      ruleKey: ruleKey(m),
      role,
      match: m,
      text: render(cat, `rule.${ruleKey(m)}`, matchArgs(m, gender)),
      ...(label ? { roleLabel: render(cat, label, { frame: m.frame }) } : {}),
      locator: m.provenance.locator,
    };
  };
  const codes = new Map<string, number>();
  for (const u of v.unevaluated ?? []) codes.set(u.code, (codes.get(u.code) ?? 0) + 1);
  // The rung that decided (decision-tables.md section 2 step 3); lower rungs are display only.
  const decisive = v.because.filter((m) => m.direction !== 'modifies');
  const top = Math.min(...decisive.map((m) => rungRank(m.precedence)));
  const lines = [
    ...v.because.map((m) => line(m, rungRank(m.precedence) > top ? 'lower-rung' : 'counted')),
    ...(v.overriddenBy ?? []).map((m) => line(m, 'outweighed')),
    ...(v.countedUnder ?? []).map((m) => line(m, 'counted-under')),
  ].filter((l) => wanted(l.ruleKey));
  return {
    ...v,
    title: render(cat, 'label.family', { family: v.family }),
    frameLabel: render(cat, 'label.frame', {
      frame: v.frame,
      merged: v.mergedFrames.includes('moon') ? 'yes' : 'no',
    }),
    stateLabel: render(cat, 'label.state', { state: stateKey(v.state) }),
    lines,
    unevaluatedLabels: [...codes].map(([code, count]) =>
      render(cat, 'label.unevaluated', { code, count }),
    ),
  };
}

const year = (iso: string): string => iso.slice(0, 4);
/** Report display only: periods starting within this many years of asOf (all are in DomainVerdict.timing). */
export const HORIZON_YEARS = 30;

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
  return {
    domain: 'marriage',
    intro: render(cat, 'timing.marriage.intro', { from: year(new Date(asOfMs).toISOString()) }),
    lines: current.map((w) => ({
      window: w,
      text: render(cat, 'timing.marriage.window', {
        level: w.period.level,
        lord: grahaName(w.period.lord),
        parent: w.period.parentLords[0] ? grahaName(w.period.parentLords[0]) : 'none',
        start: year(w.startUtc),
        end: year(w.endUtc),
        direction: w.direction,
        approx: w.approximate ? 'yes' : 'no',
      }),
      why: render(cat, 'timing.marriage.why', {
        Lord: capitalise(grahaName(w.period.lord)),
        why: w.activates[0] ?? 'karaka',
        fn: w.functional,
        house: ordinal(w.house),
      }),
    })),
    ...(timeKnown ? {} : { none: render(cat, 'timing.marriage.none') }),
  };
}

function frameList(frames: readonly string[]): string {
  const names = frames.map((f) => (f === 'Venus' ? 'Venus' : `the ${f}`));
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1] ?? ''}`;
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

  const timing = marriageTiming(facts);
  diagnostics.push(...timing.diagnostics);
  const known = new Set(rules.map((r) => `${r.id}@${String(r.version)}`));
  const domains: DomainReport[] = [];
  for (const spec of [MARRIAGE, PERSONALITY] as readonly DomainSpec[]) {
    const r = evaluateDomain(spec, rules, facts);
    if (!r.ok) return r;
    diagnostics.push(...r.diagnostics);
    const v = r.value.verdict;
    const vgKeys = new Set(
      Object.values(spec.vargottama).map((x) => `${x.ruleId}@${String(x.ruleVersion)}`),
    );
    const wanted = (k: string) => known.has(k) || vgKeys.has(k);
    domains.push({
      ...v,
      timing: spec.domain === 'marriage' ? timing.windows : [],
      title: render(cat, `label.domain.${spec.domain}`),
      summary: render(cat, `row.${v.decisionRow}`, { gender }),
      stateLabel: render(cat, 'label.state', { state: stateKey(v.state) }),
      families: v.families.map((f) => familyReport(cat, f, gender, wanted)),
    });
  }

  const snapshot = snapshotAt(facts, Date.parse(facts.resolved.utc));
  const mangal = popularMangal(snapshot, profile);
  const popularBlock: PopularBlock = {
    label: render(cat, 'popular.label'),
    mangal,
    ...(mangal.present
      ? {
          text: render(cat, 'popular.mangal.present', {
            frames: frameList(mangal.frames),
            classical: mangal.classical,
          }),
        }
      : {}),
  };

  return {
    ok: true,
    value: {
      asOf,
      locale: contentLocale,
      contentVersion: cat.contentVersion,
      provenance: { ...facts.provenance, contentVersion: cat.contentVersion },
      domains,
      timing: [
        timingReport(cat, timing.windows, Date.parse(asOf), snapshot.lagnaFrame !== undefined),
      ],
      popular: mangal.match ? [mangal.match] : [],
      popularBlock,
      diagnostics,
    },
    diagnostics,
  };
}
