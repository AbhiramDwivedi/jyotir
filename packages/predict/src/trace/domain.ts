/**
 * The domain part of the reasoning trace: for one report domain, which decision-table row
 * fired and on what inputs, each family's state and the rule matches behind it (with the ones
 * that were outranked, overridden by an exception, or counted elsewhere), and the dasha periods
 * that bring the domain forward with their reasons. It re-runs the same pure evaluation the
 * report runs (evaluateDomain, periodLines), so it always agrees with the report's verdicts.
 */
import { NORTH_INDIAN_V1 } from '@jyotir/engine';
import type { FullFacts, RuleMatch } from '@jyotir/engine';
import type { DomainFamilyVerdict } from '../domain/evaluate.js';
import { countedUnderKey, evaluateDomain } from '../domain/evaluate.js';
import { DOMAIN_SPECS } from '../domain/registry.js';
import type { DomainSpec } from '../domain/spec.js';
import { snapshotAt } from '../facts/segments.js';
import { popularMangal } from '../popular/mangal.js';
import { RULES } from '../rules/catalog.js';
import { periodLines, type TimingReading } from '../timing/period-lines.js';
import { RUNGS, ruleKey, rungRank } from '../types.js';
import type {
  DomainTrace,
  FamilyTrace,
  FindingTrace,
  MangalTrace,
  PeriodTrace,
  TraceDetail,
  TraceRole,
} from './types.js';

const day = (iso: string): string => iso.slice(0, 10);
/** "BPHS 21.2 (etext:...)" -> "BPHS 21.2". */
export const shortSource = (locator: string): string => locator.split(' (')[0] ?? locator;

/** How many years ahead of asOf the compact trace lists periods. */
export const COMPACT_YEARS_AHEAD = 10;
/** At most this many periods in the compact trace. */
export const COMPACT_MAX_PERIODS = 12;

const COMPACT_ROLES: ReadonlySet<TraceRole> = new Set(['decided', 'overridden', 'modifier']);

export const domainSpec = (domain: string): DomainSpec | undefined =>
  DOMAIN_SPECS.find((s) => s.domain === domain);

function factsOf(m: RuleMatch): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const f of m.facts) {
    const prev = out[f.path];
    out[f.path] = prev === undefined ? f.value : `${String(prev)}, ${String(f.value)}`;
  }
  return out;
}

function finding(
  m: RuleMatch,
  role: TraceRole,
  extra: Partial<Pick<FindingTrace, 'overriddenBy' | 'countedUnder'>> = {},
): FindingTrace {
  return {
    rule: ruleKey(m),
    role,
    direction: m.direction,
    rung: m.precedence,
    ...(m.precedence === 'exception' ? { cancels: m.exceptionOf } : {}),
    ...extra,
    grahas: m.baseFacts.map((b) => `${b.graha}@${b.varga}`),
    facts: factsOf(m),
    source: shortSource(m.provenance.locator),
    review: m.provenance.reviewStatus,
  };
}

/**
 * One family's findings with the role each played, by the family ladder (decision-tables.md
 * section 2): the highest rung holding a supports or afflicts match decides; an exception sets
 * aside the match it names; a match counted under a higher input is moved there.
 */
export function familyTrace(
  v: DomainFamilyVerdict,
  reasons: ReadonlyMap<string, string>,
  by: ReadonlyMap<string, { readonly match: RuleMatch }>,
  detail: TraceDetail,
): FamilyTrace {
  const decisive = v.because.filter((m) => m.direction !== 'modifies');
  const top = decisive.length > 0 ? Math.min(...decisive.map((m) => rungRank(m.precedence))) : -1;
  const exceptionFor = (m: RuleMatch): string | undefined => {
    const e = v.because.find((x) => x.precedence === 'exception' && x.exceptionOf === ruleKey(m));
    return e ? ruleKey(e) : undefined;
  };
  const all: FindingTrace[] = [
    ...v.because.map((m) =>
      finding(
        m,
        m.direction === 'modifies'
          ? 'modifier'
          : rungRank(m.precedence) > top
            ? 'lower-rung'
            : 'decided',
      ),
    ),
    ...(v.overriddenBy ?? []).map((m) => {
      const e = exceptionFor(m);
      return finding(m, 'overridden', e ? { overriddenBy: e } : {});
    }),
    ...(v.countedUnder ?? []).map((m) => {
      const k = countedUnderKey(m);
      const reason = reasons.get(k) ?? 'counted once elsewhere';
      const higher = by.get(k);
      return finding(m, 'counted-elsewhere', {
        countedUnder: { reason, ...(higher ? { by: ruleKey(higher.match) } : {}) },
      });
    }),
  ];
  const findings = detail === 'full' ? all : all.filter((f) => COMPACT_ROLES.has(f.role));
  const unevaluated = (v.unevaluated ?? []).map((u) => ({
    rule: u.ruleId,
    missing: [...u.missing],
  }));
  return {
    family: v.family,
    frame: v.frame,
    ...(v.house !== undefined ? { house: v.house } : {}),
    ...(v.mergedFrames.length > 0 ? { merged: [...v.mergedFrames] } : {}),
    state: v.state,
    ...(top >= 0 ? { decidedOn: RUNGS[top] ?? 'aspect' } : {}),
    findings,
    ...(unevaluated.length > 0 ? { unevaluated } : {}),
    ...(v.vargottama && v.vargottama.length > 0 ? { vargottama: [...v.vargottama] } : {}),
  };
}

function periodTrace(w: TimingReading, asOf: string): PeriodTrace {
  const start = day(w.startUtc);
  const end = day(w.endUtc);
  return {
    level: w.period.level,
    lord: w.period.lord,
    ...(w.period.parentLords.length > 0 ? { within: [...w.period.parentLords] } : {}),
    start,
    end,
    reads: w.direction,
    activates: [...w.activates],
    lordHouse: w.house,
    lordRules: [...w.ruledHouses],
    functional: w.functional,
    for: [...w.reasons.for],
    against: [...w.reasons.against],
    ...(w.weak ? { weak: true as const } : {}),
    ...(start <= asOf && asOf < end ? { now: true as const } : {}),
    rules: [...w.ruleIds],
  };
}

/** Periods for the trace: all of them at 'full'; at 'compact', the running and coming ones. */
export function selectPeriods(
  windows: readonly TimingReading[],
  asOf: string,
  detail: TraceDetail,
): { periods: PeriodTrace[]; omitted: number } {
  const all = windows.map((w) => periodTrace(w, asOf));
  if (detail === 'full') return { periods: all, omitted: 0 };
  const horizon = `${String(Number(asOf.slice(0, 4)) + COMPACT_YEARS_AHEAD)}${asOf.slice(4)}`;
  const kept = all
    .filter((p) => p.level !== 'PD' && p.end > asOf && p.start < horizon)
    .slice(0, COMPACT_MAX_PERIODS);
  return { periods: kept, omitted: all.length - kept.length };
}

/** The trace of one domain. Undefined for an unknown domain. */
export function domainTrace(
  facts: FullFacts,
  domain: string,
  asOf: string,
  detail: TraceDetail = 'compact',
): DomainTrace | undefined {
  const spec = domainSpec(domain);
  if (!spec) return undefined;
  const r = evaluateDomain(spec, RULES, facts);
  if (!r.ok) return undefined;
  const ev = r.value;
  const stated = ev.stated;
  const rows = spec.table.rows;
  const idx = rows.findIndex((x) => x.id === stated.decisionRow);
  const row = rows[idx];
  if (!row) return undefined;
  const families = stated.families
    .map((f) =>
      familyTrace(
        f,
        stated.countedUnderReasons as ReadonlyMap<string, string>,
        stated.countedUnderBy,
        detail,
      ),
    )
    .filter(
      (f) =>
        detail === 'full' ||
        f.state !== 'n/a' ||
        f.findings.length > 0 ||
        (f.unevaluated?.length ?? 0) > 0,
    );
  const sens = new Set(ev.timeSensitiveInputs);
  const others = ev.verdict.bySegment
    .map((s) => s.value)
    .filter((s) => s.state !== stated.state || s.decisionRow !== stated.decisionRow);
  const windows = spec.timing ? periodLines(facts, spec.timing).windows : [];
  const { periods, omitted } = selectPeriods(windows, asOf, detail);
  return {
    domain: spec.domain,
    verdict: stated.state,
    certainty: ev.verdict.certainty,
    ambiguous: ev.verdict.certainty !== 'stable',
    ...(others.length > 0
      ? { otherVerdicts: others.map((s) => ({ verdict: s.state, row: s.decisionRow })) }
      : {}),
    decision: {
      table: spec.table.version,
      row: row.id,
      when: row.spec,
      principle: row.principleText,
      basis: row.basis,
      verses: [...row.principle],
      inputs: Object.entries(spec.table.inputs).map(([sym, inp]) => ({
        input: sym,
        meaning: inp.meaning,
        state: stated.inputs[sym] ?? 'n/a',
        ...(sens.has(sym) ? { timeSensitive: true as const } : {}),
      })),
      ...(detail === 'full'
        ? {
            notMatched: rows
              .slice(0, idx)
              .map((x) => ({ row: x.id, verdict: x.state, when: x.spec })),
          }
        : {}),
    },
    families,
    periods,
    ...(omitted > 0 ? { periodsOmitted: omitted } : {}),
  };
}

/** The domains the report reads, in report order. */
export const TRACE_DOMAINS: readonly string[] = DOMAIN_SPECS.map((s) => s.domain);

/** The classical mangal dosha check at the stated instant, with what sets it aside. */
export function mangalTrace(facts: FullFacts): MangalTrace {
  const statedMs = Date.parse(facts.resolved.utc);
  const snap = snapshotAt(facts, statedMs);
  const m = popularMangal(snap, NORTH_INDIAN_V1);
  const cancel = [...new Set([...m.beneficConjunct, ...m.beneficAspect])];
  return {
    classical: m.classical,
    ...(snap.lagnaFrame ? { marsHouse: snap.lagnaFrame.planetHouses.Mars } : {}),
    ...(snap.lagnaFrame ? { inMangalHouse: m.inMangalHouse } : {}),
    ...(cancel.length > 0 ? { cancelledBy: cancel } : {}),
    popular: { present: m.present, frames: m.frames.map(String) },
    source: 'BPHS 80.47',
  };
}
