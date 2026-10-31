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
  HouseNumber,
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
import { evaluatePerKaraka } from '../family/karakas.js';
import { baseFactKey } from '../family/order.js';
import { splitSameGraha } from '../family/same-graha.js';
import type { Role, VargottamaRuleRef } from '../frames/dedupe.js';
import { applyVargottama, moonMergesIntoLagna } from '../frames/dedupe.js';
import { combineVarga, mergeD1 } from '../frames/merge.js';
import type { FactsView, Rule, RuleKind } from '../types.js';
import { isInsufficient, ruleKey } from '../types.js';
import type { DomainSpec } from './spec.js';

const FAMILY_ORDER: readonly FamilyId[] = ['bhava', 'bhavesh', 'karaka', 'yoga', 'strength'];
const FRAME_ORDER: readonly Frame[] = ['lagna', 'moon', 'D7', 'D9', 'D10'];

/**
 * Why a match was dropped from its family and listed in `countedUnder`:
 * section 3.3 (a D9 finding counted once in D1, the graha being vargottama) or
 * the counting order (review-M6a D1, section 2.2: the same graha's condition counts in the
 * highest input, e.g. under bhavesh when it is both lord and karaka).
 */
export type CountedUnderReason = 'vargottama' | 'same-graha';

/** The higher match a moved match is counted under. */
export interface CountedUnderBy {
  readonly match: RuleMatch;
  readonly family: FamilyId;
  readonly house?: HouseNumber;
}

/** Identifies a match within one segment: its family, frame, rule and base facts. */
export const countedUnderKey = (m: RuleMatch): string =>
  [m.family, m.frame, ruleKey(m), ...m.baseFacts.map((b) => `${b.graha}/${b.varga}`)].join('|');

/** Everything decided for one elementary segment. */
export interface SegmentEvaluation {
  readonly moonMerged: boolean;
  readonly lagnaAvailable: boolean;
  readonly inputs: Readonly<Record<string, FamilyState>>;
  readonly families: readonly DomainFamilyVerdict[];
  readonly state: DomainState;
  readonly decisionRow: string;
  /** The reason behind every match in a family's `countedUnder`, by countedUnderKey. */
  readonly countedUnderReasons: ReadonlyMap<string, CountedUnderReason>;
  /**
   * For a 'same-graha' move, by countedUnderKey: the higher input's match it is counted under
   * (section 2.2 item 3), and that input's house in a several-house domain.
   */
  readonly countedUnderBy: ReadonlyMap<string, CountedUnderBy>;
}

export interface DomainEvaluation {
  readonly verdict: DomainVerdict;
  /** The stated segment's evaluation (the one whose verdict is `verdict.state`). */
  readonly stated: SegmentEvaluation;
  readonly segments: Segmented<SegmentEvaluation>;
  /**
   * Table inputs whose reading changes within the birth-time window (plan section 7, owner O8):
   * the input's state or any of its families' matches (counted, outweighed, counted under or
   * unevaluated) differ between segments, or, for a varga input, the varga lagna does. In
   * table input order. An uncertain time never makes such an input insufficient: each segment
   * is judged on its own chart; only an unknown time (no lagna) does, through the rules.
   */
  readonly timeSensitiveInputs: readonly string[];
}

/** Table inputs whose reading differs between the segments of a birth-time window. */
export function timeSensitiveInputs(
  spec: DomainSpec,
  segments: readonly SegmentEvaluation[],
  vargaLagnas: readonly Partial<Record<Frame, number | undefined>>[],
): string[] {
  const sig = (m: RuleMatch): string => JSON.stringify([ruleKey(m), m.frame, m.facts, m.baseFacts]);
  const familySig = (e: SegmentEvaluation, slot: Slot, frame: Frame): string => {
    const f = e.families.find(
      (x) => x.family === slot.family && x.frame === frame && x.house === slot.house,
    );
    if (!f) return '';
    return JSON.stringify([
      f.state,
      f.because.map(sig),
      (f.overriddenBy ?? []).map(sig),
      (f.countedUnder ?? []).map(sig),
      (f.unevaluated ?? []).map((u) => [u.ruleId, u.code]),
    ]);
  };
  const out: string[] = [];
  for (const [sym, inp] of Object.entries(spec.table.inputs)) {
    const fams = inp.kind === 'd1' ? [inp.family] : inp.families;
    const frames: readonly Frame[] = inp.kind === 'd1' ? ['lagna', 'moon'] : [inp.varga];
    const house = inp.house ?? spec.houses[0];
    const signature = (e: SegmentEvaluation, i: number): string =>
      JSON.stringify([
        e.inputs[sym],
        inp.kind === 'd1' ? null : (vargaLagnas[i]?.[inp.varga] ?? null),
        fams.flatMap((family) =>
          frames.map((frame) =>
            familySig(
              e,
              {
                slot: '',
                family,
                ...((family === 'bhava' || family === 'bhavesh') && spec.houses.length > 1
                  ? { house }
                  : {}),
              },
              frame,
            ),
          ),
        ),
      ]);
    const first = segments[0] ? signature(segments[0], 0) : '';
    if (segments.some((e, i) => signature(e, i) !== first)) out.push(sym);
  }
  return out;
}

type Bucket = { matches: RuleMatch[]; unevaluated: UnevaluatedRule[] };
const key = (slot: string, frame: Frame): string => `${slot}|${frame}`;

/**
 * The input slot a family's matches go to: the family itself, or `<family>@<house>` for a
 * bhava or bhavesh input of a domain's secondary house (section 2.3: `bhavesh@11`).
 */
export function slotOf(spec: DomainSpec, family: FamilyId, house?: HouseNumber): string {
  const housed = family === 'bhava' || family === 'bhavesh';
  return housed && house !== undefined && house !== spec.houses[0]
    ? `${family}@${String(house)}`
    : family;
}

/** A family verdict as the domain layer gives it: the house it reads in a several-house domain. */
export type DomainFamilyVerdict = FamilyVerdict & { readonly house?: HouseNumber };

/** The slots of a domain in verdict order: bhava and bhavesh once per house, primary first. */
type Slot = { slot: string; family: FamilyId; house?: HouseNumber };
function slotOrder(spec: DomainSpec): Slot[] {
  return FAMILY_ORDER.flatMap((family): Slot[] =>
    family === 'bhava' || family === 'bhavesh'
      ? spec.houses.map((house) => ({ slot: slotOf(spec, family, house), family, house }))
      : [{ slot: family, family }],
  );
}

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
  const slots = slotOrder(spec);
  const lordSlots = spec.houses.map((h) => ({ slot: slotOf(spec, 'bhavesh', h), house: h }));
  const buckets = new Map<string, Bucket>();
  const bucket = (slot: string, frame: Frame): Bucket => {
    const k = key(slot, frame);
    let b = buckets.get(k);
    if (!b) buckets.set(k, (b = { matches: [], unevaluated: [] }));
    return b;
  };

  for (const rule of rules) {
    if (rule.domain !== spec.domain) continue;
    const slot = slotOf(spec, rule.family, rule.house);
    for (const frame of rule.frames) {
      if (!frames.includes(frame)) continue;
      const out = rule.evaluate(view, frame);
      if (isInsufficient(out)) {
        bucket(slot, frame).unevaluated.push({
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
        bucket(slot, frame).matches.push(m);
      }
    }
  }

  const ruleById = new Map(rules.map((r) => [r.id, r]));
  const vgRules: Record<string, VargottamaRuleRef> = {};
  for (const [sym, ref] of Object.entries(spec.vargottama)) {
    const inp = spec.table.inputs[sym];
    if (inp?.kind === 'd1') vgRules[slotOf(spec, inp.family, inp.house)] = ref;
  }
  const vgIds = new Set(Object.values(spec.vargottama).map((r) => r.ruleId));
  const countedUnder = new Map<string, readonly RuleMatch[]>();
  const countedUnderReasons = new Map<string, CountedUnderReason>();
  const countedUnderBy = new Map<string, CountedUnderBy>();
  const slotInfo = new Map(slots.map((x) => [x.slot, x]));
  const byOf = (match: RuleMatch, slot: string): CountedUnderBy => {
    const info = slotInfo.get(slot);
    const house = info?.house;
    return {
      match,
      family: info?.family ?? 'bhavesh',
      ...(spec.houses.length > 1 && house !== undefined ? { house } : {}),
    };
  };
  const moveUnder = (slot: string, frame: Frame, moved: readonly RuleMatch[]): void => {
    if (moved.length === 0) return;
    countedUnder.set(key(slot, frame), [...(countedUnder.get(key(slot, frame)) ?? []), ...moved]);
  };

  // Section 3.3: vargottama, in the D1 lagna frame. Roles: each lord input, then the karakas
  // (the section 2.2 order); the rule refs are keyed by table input, so map each to its slot.
  // 'subject-kind' (section 2.3(b)): one role per graha, the first whose input has a ref.
  const vargottamaStep = (): void => {
    const all: Role[] = [];
    for (const { slot, house } of lordSlots) {
      const lord = view.houseLord('lagna', house);
      if (lord !== undefined) all.push({ family: 'bhavesh', graha: lord, slot });
    }
    for (const graha of spec.karakas) all.push({ family: 'karaka', graha, slot: 'karaka' });
    const roles =
      spec.counting === 'subject-kind'
        ? all.filter((r, i) => {
            const mine = all.filter((x) => x.graha === r.graha);
            const chosen = mine.find((x) => vgRules[x.slot ?? x.family]) ?? mine[0];
            return chosen === all[i];
          })
        : all;
    // A domain without a D9 frame (personality) still gets the D1 vargottama
    // finding: the D9 chart is read only to see which grahas are vargottama.
    const allD9 = slots.flatMap(({ slot }) => buckets.get(key(slot, 'D9'))?.matches ?? []);
    const vg = applyVargottama(view, roles, allD9, vgRules);
    for (const { slot } of slots) {
      const b = buckets.get(key(slot, 'D9'));
      if (!b) continue;
      const dropped = b.matches.filter((m) => vg.droppedD9.includes(m));
      b.matches = b.matches.filter((m) => !vg.droppedD9.includes(m));
      if (dropped.length > 0) d9Dropped.set(slot, dropped);
    }
    vg.added.forEach((m, i) => {
      if (m.family === 'popular') return;
      bucket(vg.addedSlots[i] ?? m.family, 'lagna').matches.push(m);
    });
    for (const { slot } of slots) {
      const gs = vg.listed[slot];
      if (gs) listed.set(slot, gs);
    }
  };
  const d9Dropped = new Map<string, RuleMatch[]>();
  const listed = new Map<string, readonly Graha[]>();

  if (spec.counting === 'base-fact') {
    // Marriage and personality (section 2.2, last paragraph): vargottama first, then a karaka
    // match sharing a base fact with any match a lord input emitted in the frame moves.
    vargottamaStep();
    for (const frame of frames) {
      const higher: RuleMatch[] = [];
      const higherSlot = new Map<RuleMatch, string>();
      for (const slot of [...lordSlots.map((l) => l.slot), 'karaka']) {
        const b = buckets.get(key(slot, frame));
        if (!b) continue;
        const emitted = b.matches;
        if (higher.length > 0) {
          const split = splitSameGraha(emitted, higher);
          b.matches = [...split.kept];
          moveUnder(slot, frame, split.countedUnder);
          for (const m of split.countedUnder) {
            countedUnderReasons.set(countedUnderKey(m), 'same-graha');
            const keys = new Set(m.baseFacts.map(baseFactKey));
            const by = higher.find((h) => h.baseFacts.some((x) => keys.has(baseFactKey(x))));
            if (by) countedUnderBy.set(countedUnderKey(m), byOf(by, higherSlot.get(by) ?? ''));
          }
        }
        higher.push(...emitted);
        for (const m of emitted) higherSlot.set(m, slot);
      }
    }
  } else {
    // Section 2.2 (the M6a domains): identity is (subject, kind); compared against every match
    // a higher input emitted in the frame, including ones an exception later overrides. Then
    // section 2.3(b) adds the vargottama matches (section 2.4, order of steps).
    const kindOf = (m: RuleMatch): RuleKind | undefined =>
      ruleById.get(m.ruleId)?.kind ?? (vgIds.has(m.ruleId) ? 'dignity' : undefined);
    const identity = (m: RuleMatch): string | undefined => {
      const kind = kindOf(m);
      const subject = m.baseFacts[0].graha;
      return kind === undefined || kind === 'combination' ? undefined : `${subject}|${kind}`;
    };
    const levels = [
      ...lordSlots.map((l) => l.slot),
      'karaka',
      'yoga',
      ...spec.houses.map((h) => slotOf(spec, 'bhava', h)),
    ];
    for (const frame of frames) {
      const higher = new Map<string, CountedUnderBy>();
      for (const slot of levels) {
        const b = buckets.get(key(slot, frame));
        if (!b) continue;
        const emitted = b.matches;
        const kept: RuleMatch[] = [];
        const moved: RuleMatch[] = [];
        for (const m of emitted) {
          const id = identity(m);
          const by = id === undefined ? undefined : higher.get(id);
          if (by) {
            moved.push(m);
            countedUnderReasons.set(countedUnderKey(m), 'same-graha');
            countedUnderBy.set(countedUnderKey(m), by);
          } else kept.push(m);
        }
        b.matches = kept;
        moveUnder(slot, frame, moved);
        for (const m of emitted) {
          const id = identity(m);
          if (id !== undefined && !higher.has(id)) higher.set(id, byOf(m, slot));
        }
      }
    }
    vargottamaStep();
  }
  for (const [slot, dropped] of d9Dropped) {
    moveUnder(slot, 'D9', dropped);
    for (const m of dropped) countedUnderReasons.set(countedUnderKey(m), 'vargottama');
  }

  // Family verdicts for every slot the table reads, plus any slot with output.
  const needed = new Set<string>();
  for (const inp of Object.values(spec.table.inputs))
    for (const f of inp.kind === 'd1' ? [inp.family] : inp.families)
      needed.add(slotOf(spec, f, inp.house));
  for (const k of buckets.keys()) needed.add(k.split('|')[0] ?? '');

  const karakaOf = (m: RuleMatch): Graha | undefined =>
    ruleById.get(m.ruleId)?.karaka ??
    m.baseFacts.map((b) => b.graha).find((g): g is Graha => spec.karakas.includes(g as Graha));

  const verdicts = new Map<string, FamilyVerdict>();
  const families: DomainFamilyVerdict[] = [];
  for (const frame of FRAME_ORDER) {
    if (!frames.includes(frame)) continue;
    for (const { slot, family, house } of slots) {
      if (!needed.has(slot)) continue;
      const b = buckets.get(key(slot, frame));
      const input = {
        family,
        frame,
        matches: b?.matches ?? [],
        unevaluated: b?.unevaluated ?? [],
        mergedFrames: frame === 'lagna' && moonMerged ? (['moon'] as const) : [],
        countedUnder: countedUnder.get(key(slot, frame)) ?? [],
        vargottama: frame === 'lagna' ? (listed.get(slot) ?? []) : [],
      };
      let verdict: FamilyVerdict;
      if (family === 'karaka' && spec.karakaMode === 'per-karaka') {
        // Section 2.4, within this frame (review-M6a D9); frames merge afterwards.
        const ev = evaluatePerKaraka({
          ...input,
          karakas: spec.karakas,
          karakaOf,
          unevaluatedKaraka: (u) => ruleById.get(u.ruleId)?.karaka,
        });
        if (!ev.ok) return fail(`${spec.domain}: ${ev.message}`);
        diagnostics.push(...ev.value.diagnostics);
        verdict = ev.value.verdict;
      } else {
        const ev = evaluateFamily(input);
        diagnostics.push(...ev.diagnostics);
        verdict = ev.verdict;
      }
      verdicts.set(key(slot, frame), verdict);
      families.push(
        spec.houses.length > 1 && house !== undefined ? { ...verdict, house } : verdict,
      );
    }
  }
  const stateOf = (slot: string, frame: Frame): FamilyState =>
    verdicts.get(key(slot, frame))?.state ?? 'n/a';

  const inputs: Record<string, FamilyState> = {};
  for (const [sym, inp] of Object.entries(spec.table.inputs)) {
    if (inp.kind === 'd1') {
      const slot = slotOf(spec, inp.family, inp.house);
      const lagna = stateOf(slot, 'lagna');
      inputs[sym] =
        moonMerged || !frames.includes('moon') ? lagna : mergeD1(lagna, stateOf(slot, 'moon'));
    } else
      inputs[sym] = combineVarga(
        inp.families.map((f) => stateOf(slotOf(spec, f, inp.house), inp.varga)),
      );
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
      countedUnderBy,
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
  const vargaLagnas: Partial<Record<Frame, number | undefined>>[] = [];
  for (const seg of segmentFacts(facts)) {
    vargaLagnas.push({
      D7: seg.value.vargas.D7?.lagnaSign,
      D9: seg.value.vargas.D9?.lagnaSign,
      D10: seg.value.vargas.D10?.lagnaSign,
    });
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
      timeSensitiveInputs: timeSensitiveInputs(
        spec,
        segments.map((s) => s.value),
        vargaLagnas,
      ),
    },
    diagnostics: dedupeDiagnostics(diagnostics),
  };
}
