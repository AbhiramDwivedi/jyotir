/** Frame de-duplication: Moon in the lagna sign (section 3.1) and vargottama (section 3.3). */
import type { Graha } from '@jyotir/engine';
import type { FactsView, FamilyId, ProvenanceRef, RuleMatch } from '../types.js';

/** Section 3.1: the Moon frame is the lagna frame when the Moon's sign is the lagna sign. */
export function moonMergesIntoLagna(view: FactsView): boolean {
  const lagna = view.lagnaSign();
  return lagna !== undefined && view.planet('Moon').sign === lagna;
}

/** The rule that emits the D1 vargottama match of one family (content: one record per domain/family). */
export interface VargottamaRuleRef {
  readonly ruleId: string; // e.g. "marriage.bhavesh.vargottama"
  readonly ruleVersion: number;
  readonly provenance: ProvenanceRef;
}

/** A graha's role in a domain's lagna frame. */
export interface Role {
  readonly family: Extract<FamilyId, 'bhavesh' | 'karaka'>;
  readonly graha: Graha;
}

export interface VargottamaResult {
  /** Matches to add to the D1 lagna frame, per family. */
  readonly added: readonly RuleMatch[];
  /** D9 dignity matches removed because the D1 vargottama finding counts them. */
  readonly droppedD9: readonly RuleMatch[];
  readonly keptD9: readonly RuleMatch[];
  /** Vargottama grahas to list on each family's lagna-frame verdict. */
  readonly listed: Readonly<Partial<Record<FamilyId, readonly Graha[]>>>;
}

const READS_VARGOTTAMA_DIGNITY = new Set(['debilitated', 'enemy']);

/**
 * Section 3.3. For each vargottama graha:
 * 1. drop every D9-frame dignity-rung match whose base facts include (graha, D9);
 * 2. add one dignity-rung `supports` match to the D1 lagna frame for each family
 *    in which the graha plays a role, unless its D1 dignity is debilitated or
 *    enemy (OQ-DT-6 policy); the graha is listed on that family either way;
 * 3. keep its other D9 findings.
 * A family with no configured vargottama rule gets no match, only the listing.
 */
export function applyVargottama(
  view: FactsView,
  roles: readonly Role[],
  d9Matches: readonly RuleMatch[],
  rules: Readonly<Partial<Record<FamilyId, VargottamaRuleRef>>>,
): VargottamaResult {
  const vg = new Set(view.vargottama());
  const isDropped = (m: RuleMatch): boolean =>
    m.frame === 'D9' &&
    m.precedence === 'dignity' &&
    m.baseFacts.some((b) => b.varga === 'D9' && b.graha !== 'Lagna' && vg.has(b.graha));
  const added: RuleMatch[] = [];
  const listed: Partial<Record<FamilyId, Graha[]>> = {};
  for (const { family, graha } of roles) {
    if (!vg.has(graha)) continue;
    (listed[family] ??= []).push(graha);
    const rule = rules[family];
    const dignity = view.planet(graha).dignity;
    if (!rule || READS_VARGOTTAMA_DIGNITY.has(dignity)) continue;
    added.push({
      ruleId: rule.ruleId,
      ruleVersion: rule.ruleVersion,
      family,
      frame: 'lagna',
      direction: 'supports',
      precedence: 'dignity',
      facts: [
        { path: 'vargas.D9.vargottama', value: graha },
        { path: `planets.${graha}.dignity`, value: dignity },
      ],
      baseFacts: [
        { graha, varga: 'D1' },
        { graha, varga: 'D9' },
      ],
      provenance: rule.provenance,
    });
  }
  return {
    added,
    droppedD9: d9Matches.filter(isDropped),
    keptD9: d9Matches.filter((m) => !isDropped(m)),
    listed,
  };
}
