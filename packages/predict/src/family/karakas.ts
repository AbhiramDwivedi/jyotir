/**
 * Several karakas in one family (decision-tables.md section 2.4): each karaka is judged on its
 * own matches by the section 2 precedence, then the per-karaka verdicts are combined by a table,
 * without counting. Personality keeps one ladder over its two karakas (section 7.2, OQ-DT-13);
 * this is the 'per-karaka' combination mode.
 */
import type { Graha } from '@jyotir/engine';
import type {
  Diagnostic,
  FamilyState,
  FamilyVerdict,
  RuleMatch,
  UnevaluatedRule,
} from '../types.js';
import type { FamilyInput } from './evaluate.js';
import { evaluateFamily } from './evaluate.js';
import { compareUnevaluated, sortMatches } from './order.js';

/** Section 2.4 item 2, the combination table (first line that holds). */
export function combineKarakaStates(states: readonly FamilyState[]): FamilyState {
  if (states.includes('insufficient')) return 'insufficient';
  const fav = states.includes('favourable');
  const chal = states.includes('challenging');
  if (states.includes('mixed') || (fav && chal)) return 'mixed';
  if (fav) return 'favourable';
  if (chal) return 'challenging';
  return 'n/a';
}

/** One karaka's verdict within the family. */
export interface KarakaSlotVerdict {
  readonly graha: Graha;
  readonly verdict: FamilyVerdict;
}

/** A karaka family verdict combined from per-karaka verdicts. */
export interface KarakaFamilyVerdict extends FamilyVerdict {
  readonly karakas: readonly KarakaSlotVerdict[];
}

export interface PerKarakaInput extends FamilyInput {
  readonly karakas: readonly Graha[];
  /** The karaka a match belongs to (rule.karaka, else the first karaka in its base facts). */
  readonly karakaOf: (m: RuleMatch) => Graha | undefined;
  /** The karaka an unevaluated rule belongs to; undefined: it could change every karaka. */
  readonly unevaluatedKaraka: (u: UnevaluatedRule) => Graha | undefined;
}

export interface PerKarakaEvaluation {
  readonly verdict: KarakaFamilyVerdict;
  readonly diagnostics: readonly Diagnostic[];
}

/**
 * Section 2.4 items 1-4. Matches, countedUnder and unevaluated rules are split by karaka; each
 * karaka gets a section 2 verdict (so a karaka emptied by section 2.2 is n/a, item 3, and the
 * karaka vargottama match sits in its own slot, item 4); the family state is the item 2 table.
 * A match that names no karaka of the domain is an error: it cannot be judged.
 */
export function evaluatePerKaraka(
  input: PerKarakaInput,
): { ok: true; value: PerKarakaEvaluation } | { ok: false; message: string } {
  const of = (m: RuleMatch): Graha | undefined => {
    const g = input.karakaOf(m);
    return g !== undefined && input.karakas.includes(g) ? g : undefined;
  };
  for (const m of [...input.matches, ...(input.countedUnder ?? [])])
    if (of(m) === undefined)
      return { ok: false, message: `${m.ruleId}: a karaka match that names no karaka` };
  const diagnostics: Diagnostic[] = [];
  const karakas = input.karakas.map((graha): KarakaSlotVerdict => {
    const ev = evaluateFamily({
      family: input.family,
      frame: input.frame,
      matches: input.matches.filter((m) => of(m) === graha),
      unevaluated: (input.unevaluated ?? []).filter((u) => {
        const g = input.unevaluatedKaraka(u);
        return g === undefined || g === graha;
      }),
      mergedFrames: input.mergedFrames ?? [],
      countedUnder: (input.countedUnder ?? []).filter((m) => of(m) === graha),
      vargottama: (input.vargottama ?? []).filter((g) => g === graha),
    });
    diagnostics.push(...ev.diagnostics);
    return { graha, verdict: ev.verdict };
  });
  const all = <T>(pick: (v: FamilyVerdict) => readonly T[] | undefined): T[] =>
    karakas.flatMap((k) => pick(k.verdict) ?? []);
  const overridden = all((v) => v.overriddenBy);
  const unevaluated = [...new Set(input.unevaluated ?? [])].sort(compareUnevaluated);
  const countedUnder = input.countedUnder ?? [];
  const vargottama = [...new Set(input.vargottama ?? [])].sort();
  return {
    ok: true,
    value: {
      verdict: {
        family: input.family,
        frame: input.frame,
        mergedFrames: [...(input.mergedFrames ?? [])],
        state: combineKarakaStates(karakas.map((k) => k.verdict.state)),
        because: sortMatches(all((v) => v.because)),
        ...(overridden.length > 0 ? { overriddenBy: sortMatches(overridden) } : {}),
        ...(unevaluated.length > 0 ? { unevaluated } : {}),
        ...(countedUnder.length > 0 ? { countedUnder: sortMatches(countedUnder) } : {}),
        ...(vargottama.length > 0 ? { vargottama } : {}),
        karakas,
      },
      diagnostics,
    },
  };
}
