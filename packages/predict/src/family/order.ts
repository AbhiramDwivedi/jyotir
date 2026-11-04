/** Canonical orderings, so every output is independent of input rule order. */
import type { BaseFact, Frame, RuleMatch, UnevaluatedRule } from '../types.js';
import { rungRank } from '../types.js';

const cmp = (a: string | number, b: string | number): number => (a < b ? -1 : a > b ? 1 : 0);

export const baseFactKey = (b: BaseFact): string => `${b.graha}/${b.varga}`;

export function compareMatches(a: RuleMatch, b: RuleMatch): number {
  return (
    cmp(rungRank(a.precedence), rungRank(b.precedence)) ||
    cmp(a.ruleId, b.ruleId) ||
    cmp(a.ruleVersion, b.ruleVersion) ||
    cmp(a.frame, b.frame) ||
    cmp(a.direction, b.direction) ||
    cmp(
      a.baseFacts.map(baseFactKey).sort().join(','),
      b.baseFacts.map(baseFactKey).sort().join(','),
    ) ||
    cmp(JSON.stringify(a.facts), JSON.stringify(b.facts)) ||
    cmp(a.exceptionOf ?? '', b.exceptionOf ?? '')
  );
}

export function compareUnevaluated(a: UnevaluatedRule, b: UnevaluatedRule): number {
  return (
    cmp(rungRank(a.precedence), rungRank(b.precedence)) ||
    cmp(a.ruleId, b.ruleId) ||
    cmp(a.code, b.code) ||
    cmp(a.missing.join(','), b.missing.join(','))
  );
}

export const sortMatches = (ms: readonly RuleMatch[]): RuleMatch[] => [...ms].sort(compareMatches);

/**
 * The frame's anchor is not a base fact of a match in that frame
 * (decision-tables.md section 2.1): the lagna in the lagna frame, the Moon in
 * the Moon frame, the varga lagna in a varga frame.
 */
export function anchorKey(frame: Frame): string {
  switch (frame) {
    case 'lagna':
      return 'Lagna/D1';
    case 'moon':
      return 'Moon/D1';
    case 'D7':
    case 'D9':
    case 'D10':
      return `Lagna/${frame}`;
  }
}

/** Base-fact keys of a match, without its frame's anchor. */
export function baseFactKeys(m: RuleMatch): Set<string> {
  const anchor = anchorKey(m.frame);
  return new Set(m.baseFacts.map(baseFactKey).filter((k) => k !== anchor));
}

/** Independent iff the base-fact sets (anchor excluded) are disjoint. */
export function independent(a: RuleMatch, b: RuleMatch): boolean {
  const ka = baseFactKeys(a);
  for (const k of baseFactKeys(b)) if (ka.has(k)) return false;
  return true;
}
