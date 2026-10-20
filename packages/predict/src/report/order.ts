/**
 * The reading order of a family's lines, shared by buildReport (glossary terms are marked at
 * their first use in this order) and the web (which shows the lines in it). Types only, so
 * the web can import it without the rules or the catalogue.
 */
import type { FindingLine, FindingRole } from './build.js';

/**
 * Lines counted for less (shown under 'More detail'): lower rung, outweighed, or counted
 * under another heading with a role label. A counted-under line without a label (the same
 * graha, said once) is itself the explanation and stays with the deciding lines.
 */
export const isLowerLine = (l: FindingLine): boolean =>
  l.role === 'lower-rung' ||
  l.role === 'outweighed' ||
  (l.role === 'counted-under' && l.roleLabel !== undefined);

/**
 * A family's lines in reading order: the deciding lines (counted, then counted under another
 * heading, then those holding only at another birth time) and those counted for less.
 */
export function familyLineOrder(f: { readonly lines: readonly FindingLine[] }): {
  readonly deciding: readonly FindingLine[];
  readonly more: readonly FindingLine[];
} {
  const pick = (role: FindingRole) => f.lines.filter((l) => !isLowerLine(l) && l.role === role);
  return {
    deciding: [...pick('counted'), ...pick('counted-under'), ...pick('alternative')],
    more: f.lines.filter(isLowerLine),
  };
}
