/**
 * No double counting across families (decision-tables.md section 2.2): in one
 * frame, a karaka match whose base facts overlap any bhavesh match is dropped
 * and listed under countedUnder; the graha's condition counts under bhavesh.
 */
import type { RuleMatch } from '../types.js';
import { baseFactKeys } from './order.js';

export interface SameGrahaSplit {
  readonly kept: readonly RuleMatch[];
  readonly countedUnder: readonly RuleMatch[];
}

/**
 * `bhavesh` is every bhavesh match emitted in the same frame, including ones
 * an exception later removes: the graha's condition belongs to the lordship
 * whatever the bhavesh family then decides.
 */
export function splitSameGraha(
  karaka: readonly RuleMatch[],
  bhavesh: readonly RuleMatch[],
): SameGrahaSplit {
  const kept: RuleMatch[] = [];
  const countedUnder: RuleMatch[] = [];
  for (const k of karaka) {
    const keys = baseFactKeys(k);
    const overlaps = bhavesh.some(
      (b) => b.frame === k.frame && [...baseFactKeys(b)].some((x) => keys.has(x)),
    );
    (overlaps ? countedUnder : kept).push(k);
  }
  return { kept, countedUnder };
}
