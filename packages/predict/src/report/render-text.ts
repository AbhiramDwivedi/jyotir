/** Plain-text rendering of an AssembledReport (handoff samples, print previews, tests). */
import type { AssembledReport } from './build.js';

const DRAFT = '[draft]';

export function renderReportText(r: AssembledReport): string {
  const out: string[] = [];
  const badge = (s: string) => (s === 'reviewed' ? '' : ` ${DRAFT}`);
  for (const d of r.domains) {
    out.push(`## ${d.title.text}: ${d.stateLabel.text} (row ${d.decisionRow}, ${d.tableVersion})`);
    if (d.certainty === 'time-sensitive')
      out.push('(This reading changes within the birth-time range.)');
    out.push('', `${d.summary.text}${badge(d.summary.status)}`, '');
    for (const f of d.families) {
      if (f.lines.length === 0 && f.state === 'n/a') continue;
      out.push(`### ${f.title.text}, ${f.frameLabel.text}: ${f.stateLabel.text}`);
      for (const l of f.lines) {
        const role =
          l.role === 'outweighed'
            ? ' (outweighed)'
            : l.role === 'counted-under'
              ? ' (counted under the lord)'
              : '';
        out.push(`- ${l.text.text}${role} [${l.locator}]${badge(l.text.status)}`);
      }
      for (const u of f.unevaluated ?? []) out.push(`- Not evaluated: ${u.ruleId} (${u.code})`);
      out.push('');
    }
    if (d.domain === 'marriage')
      for (const t of r.timing) {
        out.push('### Periods', t.intro.text);
        if (t.none) out.push(t.none.text);
        for (const l of t.lines) out.push(`- ${l.text.text} ${l.why.text}`);
        out.push('');
      }
  }
  if (r.popularBlock.text)
    out.push(`## ${r.popularBlock.label.text}`, r.popularBlock.text.text, '');
  out.push(`Content ${r.contentVersion}; as of ${r.asOf}.`);
  return out.join('\n');
}
