/** Helpers for rule authors: a match built from its rule, so ids and rungs cannot drift. */
import type { BaseFact, FactRef, Frame, NonEmpty, RuleMatch } from '@jyotir/engine';
import type { Rule } from '../types.js';

export function matchOf(
  rule: Rule,
  frame: Frame,
  facts: readonly FactRef[],
  baseFacts: NonEmpty<BaseFact>,
  direction: RuleMatch['direction'] = rule.direction,
): RuleMatch {
  const common = {
    ruleId: rule.id,
    ruleVersion: rule.version,
    family: rule.family,
    frame,
    direction,
    facts,
    baseFacts,
    provenance: rule.provenanceRef,
  };
  return rule.precedence === 'exception'
    ? { ...common, precedence: 'exception', exceptionOf: rule.exceptionOf }
    : { ...common, precedence: rule.precedence };
}
