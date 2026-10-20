/**
 * One family verdict for one (family, frame): decision-tables.md section 2.
 * Precedence, not counting. Pure and independent of the order of its inputs.
 */
import type {
  Diagnostic,
  FamilyId,
  FamilyState,
  FamilyVerdict,
  Frame,
  Precedence,
  RuleMatch,
  UnevaluatedRule,
} from '../types.js';
import { RUNGS, ruleKey, rungRank } from '../types.js';
import type { Graha } from '@jyotir/engine';
import { compareUnevaluated, independent, sortMatches } from './order.js';

export interface FamilyInput {
  readonly family: FamilyId;
  readonly frame: Frame;
  readonly matches: readonly RuleMatch[];
  readonly unevaluated?: readonly UnevaluatedRule[];
  readonly mergedFrames?: readonly Frame[];
  readonly countedUnder?: readonly RuleMatch[];
  readonly vargottama?: readonly Graha[];
}

export interface FamilyEvaluation {
  readonly verdict: FamilyVerdict;
  /** The rung steps 2-4 selected from the evaluated matches; undefined when none (n/a). */
  readonly decidingRung: Precedence | undefined;
  readonly diagnostics: readonly Diagnostic[];
}

export interface ExceptionResolution {
  readonly surviving: readonly RuleMatch[];
  readonly overridden: readonly RuleMatch[];
  /** Matches caught in a cycle of exceptions: kept, and reported as a conflict. */
  readonly undecided: readonly RuleMatch[];
}

/**
 * Step 2. An exception match with exceptionOf = X removes the matches of rule X.
 * Resolved as a fixed point (the grounded reading), so the result does not
 * depend on the order in which exceptions are applied: a match is removed iff
 * some exception that itself survives targets it. In a chain A -> B -> C, A
 * removes B, so B removes nothing and C survives.
 */
export function resolveExceptions(matches: readonly RuleMatch[]): ExceptionResolution {
  const attackers = matches.map((m) =>
    matches.flatMap((e, j) =>
      e.precedence === 'exception' && e.exceptionOf === ruleKey(m) ? [j] : [],
    ),
  );
  const status: ('in' | 'out' | undefined)[] = matches.map(() => undefined);
  let changed = true;
  while (changed) {
    changed = false;
    attackers.forEach((att, i) => {
      if (status[i] !== undefined) return;
      const st = att.map((j) => status[j]);
      if (st.includes('in')) status[i] = 'out';
      else if (st.every((x) => x === 'out')) status[i] = 'in';
      else return;
      changed = true;
    });
  }
  return {
    surviving: matches.filter((_, i) => status[i] !== 'out'),
    overridden: matches.filter((_, i) => status[i] === 'out'),
    undecided: matches.filter((_, i) => status[i] === undefined),
  };
}

const conflict = (message: string, data: Record<string, string>): Diagnostic => ({
  code: 'RULE_CONFLICT',
  severity: 'warning',
  message,
  data,
});

export function evaluateFamily(input: FamilyInput): FamilyEvaluation {
  const { surviving, overridden, undecided } = resolveExceptions(input.matches);
  const diagnostics: Diagnostic[] = [];
  const undecidedIds = [...new Set(undecided.map(ruleKey))].sort();
  if (undecidedIds.length > 0)
    diagnostics.push(
      conflict(`exceptions form a cycle: ${undecidedIds.join(', ')}`, {
        rules: undecidedIds.join(','),
      }),
    );

  // Step 3/4: the highest rung that still has a supports or afflicts match.
  const decides = (m: RuleMatch): boolean => m.direction !== 'modifies';
  const decidingRung = RUNGS.find((r) => surviving.some((m) => m.precedence === r && decides(m)));
  const deciding = surviving.filter((m) => m.precedence === decidingRung && decides(m));

  let state: FamilyState;
  if (decidingRung === undefined) state = 'n/a';
  else {
    const sup = deciding.filter((m) => m.direction === 'supports');
    const aff = deciding.filter((m) => m.direction === 'afflicts');
    if (aff.length === 0) state = 'favourable';
    else if (sup.length === 0) state = 'challenging';
    else {
      state = 'mixed';
      // Non-independent disagreement is a catalogue defect: still mixed, plus a warning.
      const pairs = new Set<string>();
      for (const s of sup)
        for (const a of aff)
          if (!independent(s, a)) pairs.add([ruleKey(s), ruleKey(a)].sort().join(' vs '));
      for (const p of [...pairs].sort())
        diagnostics.push(
          conflict(`non-independent matches disagree on the ${decidingRung} rung: ${p}`, {
            rules: p,
            family: input.family,
            frame: input.frame,
          }),
        );
    }
  }

  // Step 1: an unevaluated rule at or above the deciding rung could have changed the result.
  const unevaluated = [...(input.unevaluated ?? [])].sort(compareUnevaluated);
  const couldChange = (u: UnevaluatedRule): boolean =>
    decidingRung === undefined || rungRank(u.precedence) <= rungRank(decidingRung);
  if (unevaluated.some(couldChange)) state = 'insufficient';

  const verdict: FamilyVerdict = {
    family: input.family,
    frame: input.frame,
    mergedFrames: [...(input.mergedFrames ?? [])],
    state,
    because: sortMatches(surviving),
    ...(overridden.length > 0 ? { overriddenBy: sortMatches(overridden) } : {}),
    ...(unevaluated.length > 0 ? { unevaluated } : {}),
    ...(input.countedUnder && input.countedUnder.length > 0
      ? { countedUnder: sortMatches(input.countedUnder) }
      : {}),
    ...(input.vargottama && input.vargottama.length > 0
      ? { vargottama: [...new Set(input.vargottama)].sort() }
      : {}),
  };
  return { verdict, decidingRung, diagnostics };
}
