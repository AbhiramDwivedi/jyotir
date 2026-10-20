/**
 * Plain-text rendering of an AssembledReport (handoff samples, print previews,
 * tests). Reader-facing: no e-text locators, row ids or table versions (those
 * stay in the report data and the Why panels).
 */
import type { AssembledReport } from './build.js';

export function renderReportText(r: AssembledReport): string {
  const out: string[] = [];
  const draft = r.domains.some((d) => d.summary.status !== 'reviewed');
  if (draft) out.push('Draft: not yet reviewed by a qualified reader.', '');
  for (const d of r.domains) {
    out.push(`## ${d.title.text}: ${d.stateLabel.text}`);
    if (d.timeSensitive) out.push(d.timeSensitive.text);
    out.push('', d.summary.text, '');
    if (d.mergeNote) out.push(d.mergeNote.text, '');
    if (d.timeNeeded) out.push(d.timeNeeded.text, '');
    for (const f of d.families) {
      if (f.lines.length === 0 && f.notes.length === 0 && f.unevaluatedLabels.length === 0)
        continue;
      out.push(`### ${f.title.text}, ${f.frameLabel.text}: ${f.stateLabel.text}`);
      if (f.stateNote) out.push(f.stateNote.text);
      for (const l of f.lines) {
        const label = l.roleLabel?.text ?? '';
        const role = label
          ? ` (${label.charAt(0).toLowerCase()}${label.slice(1).replace(/\.$/, '')})`
          : '';
        out.push(`- ${l.text.text}${role}`);
      }
      for (const n of f.notes) out.push(`- ${n.text}`);
      for (const u of f.unevaluatedLabels) out.push(`- ${u.text}`);
      out.push('');
    }
    if (d.domain === 'marriage')
      for (const t of r.timing) {
        out.push('### Periods');
        if (t.intro) out.push(t.intro.text);
        if (t.none) out.push(t.none.text);
        for (const l of t.lines) out.push(`- ${l.text.text} ${l.why.text}`);
        out.push('');
      }
  }
  out.push(`## ${r.popularBlock.label.text}`, r.popularBlock.text.text, '');
  out.push(`Content ${r.contentVersion}; as of ${r.asOf}.`);
  return out.join('\n');
}
