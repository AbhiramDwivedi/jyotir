/**
 * Facts -> rule matches -> family verdicts -> decision table, per elementary
 * time segment (decision-tables.md sections 2-5, 7.5).
 */
import type {
  Diagnostic,
  DomainState,
  FamilyId,
  FamilyState,
  FamilyVerdict,
  Frame,
  Graha,
  IsoUtc,
  Result,
  RuleMatch,
  Segmented,
  TimeSegment,
  UnevaluatedRule,
} from '@jyotir/engine';
import { decide } from '../decision/engine.js';
import type { DomainVerdict } from '../types.js';
import { segmentFacts } from '../facts/segments.js';
import type { FactsSource } from '../facts/view.js';
import { factsView } from '../facts/view.js';
import { evaluateFamily } from '../family/evaluate.js';
import { splitSameGraha } from '../family/same-graha.js';
import type { Role } from '../frames/dedupe.js';
import { applyVargottama, moonMergesIntoLagna } from '../frames/dedupe.js';
import { combineVarga, mergeD1 } from '../frames/merge.js';
import type { FactsView, Rule } from '../types.js';
import { isInsufficient, ruleKey } from '../types.js';
import type { DomainSpec } from './spec.js';

const FAMILY_ORDER: readonly FamilyId[] = ['bhava', 'bhavesh', 'karaka', 'yoga', 'strength'];
const FRAME_ORDER: readonly Frame[] = ['lagna', 'moon', 'D7', 'D9', 'D10'];

/**
 * Why a match was dropped from its family and listed in `countedUnder`:
 * section 3.3 (a D9 finding counted once in D1, the graha being vargottama) or
 * section 2.2 (the same graha is both lord and karaka; it counts under bhavesh).
 */
export type CountedUnderReason = 'vargottama' | 'same-graha';

/** Identifies a match within one segment: its family, frame, rule and base facts. */
export const countedUnderKey = (m: RuleMatch): string =>
  [m.family, m.frame, ruleKey(m), ...m.baseFacts.map((b) => `${b.graha}/${b.varga}`)].join('|');

/** Everything decided for one elementary segment. */
export interface SegmentEvaluation {
  readonly moonMerged: boolean;
  readonly lagnaAvailable: boolean;
  readonly inputs: Readonly<Record<string, FamilyState>>;
  readonly families: readonly FamilyVerdict[];
  readonly state: DomainState;
  readonly decisionRow: string;
  /** The reason behind every match in a family's `countedUnder`, by countedUnderKey. */
  readonly countedUnderReasons: ReadonlyMap<string, CountedUnderReason>;
}

export interface DomainEvaluation {
  readonly verdict: DomainVerdict;
  /** The stated segment's evaluation (the one whose verdict is `verdict.state`). */
  readonly stated: SegmentEvaluation;
  readonly segments: Segmented<SegmentEvaluation>;
}

type Bucket = { matches: RuleMatch[]; unevaluated: UnevaluatedRule[] };
const key = (family: FamilyId, frame: Frame): string => `${family}|${frame}`;

function fail(message: string): Result<never> {
  return { ok: false, diagnostics: [{ code: 'INVALID_INPUT', severity: 'error', message }] };
}

/** Evaluate one domain over one segment's view. */
export function evaluateSegment(
  spec: DomainSpec,
  rules: readonly Rule[],
  view: FactsView,
): Result<SegmentEvaluation> {
  const diagnostics: Diagnostic[] = [];
  const moonMerged = moonMergesIntoLagna(view);
  const frames = spec.frames.filter((f) => !(moonMerged && f === 'moon'));
  const buckets = new Map<string, Bucket>();
  const bucket = (family: FamilyId, frame: Frame): Bucket => {
    const k = key(family, frame);
    let b = buckets.get(k);
    if (!b) buckets.set(k, (b = { matches: [], unevaluated: [] }));
    return b;
  };

  for (const rule of rules) {
    if (rule.domain !== spec.domain) continue;
    for (const frame of rule.frames) {
      if (!frames.includes(frame)) continue;
      const out = rule.evaluate(view, frame);
      if (isInsufficient(out)) {
        bucket(rule.family, frame).unevaluated.push({
          ruleId: rule.id,
          precedence: rule.precedence,
          missing: out.missing,
          code: out.code,
        });
        continue;
      }
      for (const m of out) {
        if (
          m.ruleId !== rule.id ||
          m.ruleVersion !== rule.version ||
          m.family !== rule.family ||
          m.frame !== frame ||
          m.precedence !== rule.precedence ||
          m.exceptionOf !== rule.exceptionOf
        )
          return fail(
            `rule ${rule.id}@${String(rule.version)} emitted a match that is not its own`,
          );
        bucket(rule.family, frame).matches.push(m);
      }
    }
  }

  // Section 3.3: vargottama, in the D1 lagna frame.
  const roles: Role[] = spec.karakas.map((graha) => ({ family: 'karaka', graha }));
  const lord = view.houseLord('lagna', spec.house);
  if (lord !== undefined) roles.unshift({ family: 'bhavesh', graha: lord });
  const d9Dropped = new Map<FamilyId, RuleMatch[]>();
  const listed = new Map<FamilyId, readonly Graha[]>();
  // A domain without a D9 frame (personality) still gets the D1 vargottama
  // finding: the D9 chart is read only to see which grahas are vargottama.
  {
    const allD9 = FAMILY_ORDER.flatMap((f) => buckets.get(key(f, 'D9'))?.matches ?? []);
    const vg = applyVargottama(view, roles, allD9, spec.vargottama);
    for (const f of FAMILY_ORDER) {
      const b = buckets.get(key(f, 'D9'));
      if (b) b.matches = b.matches.filter((m) => !vg.droppedD9.includes(m));
      const dropped = vg.droppedD9.filter((m) => m.family === f);
      if (dropped.length > 0) d9Dropped.set(f, dropped);
    }
    for (const m of vg.added) {
      if (m.family === 'popular') continue;
      bucket(m.family, 'lagna').matches.push(m);
    }
    for (const f of FAMILY_ORDER) {
      const gs = vg.listed[f];
      if (gs) listed.set(f, gs);
    }
  }

  // Section 2.2: same graha as lord and karaka counts under bhavesh.
  const countedUnder = new Map<string, readonly RuleMatch[]>();
  const countedUnderReasons = new Map<string, CountedUnderReason>();
  for (const frame of frames) {
    const k = buckets.get(key('karaka', frame));
    const b = buckets.get(key('bhavesh', frame));
    if (!k || !b) continue;
    const split = splitSameGraha(k.matches, b.matches);
    k.matches = [...split.kept];
    if (split.countedUnder.length > 0) countedUnder.set(key('karaka', frame), split.countedUnder);
    for (const m of split.countedUnder) countedUnderReasons.set(countedUnderKey(m), 'same-graha');
  }
  for (const [f, dropped] of d9Dropped) {
    countedUnder.set(key(f, 'D9'), [...(countedUnder.get(key(f, 'D9')) ?? []), ...dropped]);
    for (const m of dropped) countedUnderReasons.set(countedUnderKey(m), 'vargottama');
  }

  // Family verdicts for every family the table reads, plus any family with output.
  const familiesNeeded = new Set<FamilyId>();
  for (const spec_ of Object.values(spec.table.inputs))
    for (const f of spec_.kind === 'd1' ? [spec_.family] : spec_.families) familiesNeeded.add(f);
  for (const k of buckets.keys()) familiesNeeded.add(k.split('|')[0] as FamilyId);

  const verdicts = new Map<string, FamilyVerdict>();
  const families: FamilyVerdict[] = [];
  for (const frame of FRAME_ORDER) {
    if (!frames.includes(frame)) continue;
    for (const family of FAMILY_ORDER) {
      if (!familiesNeeded.has(family)) continue;
      const b = buckets.get(key(family, frame));
      const ev = evaluateFamily({
        family,
        frame,
        matches: b?.matches ?? [],
        unevaluated: b?.unevaluated ?? [],
        mergedFrames: frame === 'lagna' && moonMerged ? ['moon'] : [],
        countedUnder: countedUnder.get(key(family, frame)) ?? [],
        vargottama: frame === 'lagna' ? (listed.get(family) ?? []) : [],
      });
      diagnostics.push(...ev.diagnostics);
      verdicts.set(key(family, frame), ev.verdict);
      families.push(ev.verdict);
    }
  }
  const stateOf = (family: FamilyId, frame: Frame): FamilyState =>
    verdicts.get(key(family, frame))?.state ?? 'n/a';

  const inputs: Record<string, FamilyState> = {};
  for (const [sym, inp] of Object.entries(spec.table.inputs)) {
    if (inp.kind === 'd1') {
      const lagna = stateOf(inp.family, 'lagna');
      inputs[sym] =
        moonMerged || !frames.includes('moon')
          ? lagna
          : mergeD1(lagna, stateOf(inp.family, 'moon'));
    } else inputs[sym] = combineVarga(inp.families.map((f) => stateOf(f, inp.varga)));
  }

  const decision = decide(spec.table, { lagnaAvailable: view.timeKnown, inputs });
  if (!decision.ok) return decision;
  if (!view.timeKnown)
    diagnostics.push({
      code: 'TIME_UNKNOWN',
      severity: 'info',
      message: `${spec.domain}: lagna frame unavailable; Moon-frame findings are shown, not judged`,
    });
  return {
    ok: true,
    value: {
      moonMerged,
      lagnaAvailable: view.timeKnown,
      inputs,
      families,
      state: decision.value.state,
      decisionRow: decision.value.row.id,
      countedUnderReasons,
    },
    diagnostics,
  };
}

const dedupeDiagnostics = (ds: readonly Diagnostic[]): Diagnostic[] => {
  const seen = new Set<string>();
  return ds.filter((d) => {
    const k = JSON.stringify(d);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

/** Adjacent segments with equal {state, decisionRow} merged (section 7.5). */
export function mergeBySegment(
  segs: Segmented<SegmentEvaluation>,
): Segmented<{ readonly state: DomainState; readonly decisionRow: string }> {
  const out: TimeSegment<{ state: DomainState; decisionRow: string }>[] = [];
  for (const s of segs) {
    const prev = out[out.length - 1];
    if (
      prev &&
      prev.value.state === s.value.state &&
      prev.value.decisionRow === s.value.decisionRow
    )
      out[out.length - 1] = { ...prev, toUtc: s.toUtc };
    else
      out.push({
        fromUtc: s.fromUtc,
        toUtc: s.toUtc,
        value: { state: s.value.state, decisionRow: s.value.decisionRow },
      });
  }
  const [first, ...rest] = out;
  if (!first) throw new Error('unreachable: Segmented input is non-empty');
  return [first, ...rest];
}

/** The segment containing the stated instant (the last one starting at or before it). */
function statedIndex(segs: Segmented<unknown>, utc: IsoUtc): number {
  const t = Date.parse(utc);
  let idx = 0;
  segs.forEach((s, i) => {
    if (Date.parse(s.fromUtc) <= t) idx = i;
  });
  return idx;
}

export function evaluateDomain(
  spec: DomainSpec,
  rules: readonly Rule[],
  facts: FactsSource,
): Result<DomainEvaluation> {
  const diagnostics: Diagnostic[] = [];
  const evals: TimeSegment<SegmentEvaluation>[] = [];
  for (const seg of segmentFacts(facts)) {
    const r = evaluateSegment(spec, rules, factsView(seg.value));
    if (!r.ok) return r;
    diagnostics.push(...r.diagnostics);
    evals.push({ fromUtc: seg.fromUtc, toUtc: seg.toUtc, value: r.value });
  }
  const [first, ...rest] = evals;
  if (!first) return fail('no time segments');
  const segments: Segmented<SegmentEvaluation> = [first, ...rest];
  const stated = segments[statedIndex(segments, facts.resolved.utc)] ?? first;
  const bySegment = mergeBySegment(segments);
  return {
    ok: true,
    value: {
      verdict: {
        domain: spec.domain,
        state: stated.value.state,
        decisionRow: stated.value.decisionRow,
        tableVersion: spec.table.version,
        families: stated.value.families,
        timing: [], // dasha timing arrives with M3b
        certainty: bySegment.length > 1 ? 'time-sensitive' : 'stable',
        bySegment,
      },
      stated: stated.value,
      segments,
    },
    diagnostics: dedupeDiagnostics(diagnostics),
  };
}
