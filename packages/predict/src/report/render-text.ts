/**
 * Plain-text rendering of an AssembledReport (handoff samples, print previews,
 * tests). Reader-facing: no e-text locators, row ids or table versions (those
 * stay in the report data and the Why panels).
 *
 * R2: impact first. Each domain opens with its plain headline, "What this means for you" and,
 * for marriage, "When"; what the web keeps behind a chevron (closed <details>) follows a
 * "▸" line: the full period list, then "Why we say this" with the technical findings (and, when
 * no period is listed, the technical reason why).
 */
import type {
  AssembledReport,
  DomainReport,
  FamilyReport,
  PlacementsReport,
  TimingReport,
} from './build.js';
import type { PravasaReport } from './pravasa.js';

/** The chevron labels, as the web shows them. */
export const CHEVRON = {
  why: 'Why we say this',
  periods: 'All periods and their reasons',
  earlier: 'Earlier periods',
  later: 'Later periods',
  reasons: 'Each period and the reasons for it',
  popular: 'How this is worked out',
  sources: 'Sources',
} as const;

function families(out: string[], fs: readonly FamilyReport[]): void {
  for (const f of fs) {
    if (f.lines.length === 0 && f.notes.length === 0 && f.unevaluatedLabels.length === 0) continue;
    out.push(`#### ${f.title.text}, ${f.frameLabel.text}: ${f.stateLabel.text}`);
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
}

function when(out: string[], t: TimingReport): void {
  // "When:" heads its lines once, and only when it has some.
  const shown = t.when.filter((w) => w.shown);
  if (t.now || t.whenNone || shown.length > 0) {
    out.push('When:');
    if (t.now) out.push(`- ${t.now.text.text}`);
    if (t.whenNone) out.push(t.whenNone.text);
    for (const w of shown) out.push(`- ${w.text.text}`);
    out.push('');
  }
  const reason = t.now?.reason;
  if (t.lines.length === 0 && !reason) return;
  out.push(`▸ ${CHEVRON.periods}`);
  const earlier = t.when.filter((w) => w.past);
  if (earlier.length > 0) out.push(`${CHEVRON.earlier}:`);
  for (const w of earlier) out.push(`- ${w.text.text}`);
  if (earlier.length > 0) out.push('');
  const later = t.when.filter((w) => !w.shown && !w.past);
  if (later.length > 0) out.push(`${CHEVRON.later}:`);
  for (const w of later) out.push(`- ${w.text.text}`);
  if (later.length > 0) out.push('');
  if (t.lines.length > 0 || reason) out.push(`${CHEVRON.reasons}:`);
  if (t.intro) out.push(t.intro.text);
  // A neutral 'now' line's reason sits where the running periods fall: after the past ones.
  const at = t.lines.findIndex((l) => !l.past);
  t.lines.forEach((l, i) => {
    if (reason && i === at) out.push(`- ${reason.text}`);
    out.push(`- ${l.text.text} ${l.why.text}`);
  });
  if (reason && at < 0) out.push(`- ${reason.text}`);
  out.push('');
}

/**
 * The career card's "away from home" block (section 11.7): the plain paragraph, its own When
 * lines, the findings and every period's reason behind one chevron, then the popular block.
 * Nothing is printed when no rule fires, no period applies and no popular reading applies.
 */
function pravasa(out: string[], p: PravasaReport): void {
  const shown = p.when.filter((w) => w.shown);
  const hidden = p.when.filter((w) => !w.shown);
  if (p.impact || p.when.length > 0) {
    out.push(`### ${p.label.text}`);
    if (p.impact) out.push(p.impact.text);
    if (p.whenLead) out.push(p.whenLead.text);
    for (const w of shown) out.push(`- ${w.text.text}`);
    out.push('');
    if (p.findings.length > 0 || p.when.length > 0) {
      out.push(`▸ ${CHEVRON.why}`);
      for (const f of p.findings) out.push(`- ${f.text}`);
      if (hidden.length > 0) out.push(`${CHEVRON.periods}:`);
      for (const w of hidden) out.push(`- ${w.text.text}`);
      if (p.when.length > 0) out.push(`${CHEVRON.reasons}:`);
      for (const w of p.when) for (const r of w.reasons) out.push(`- ${r.text}`);
      out.push('');
    }
  }
  if (p.popular) {
    out.push(`### ${p.popular.label.text}`);
    for (const i of p.popular.impact) out.push(`- ${i.text}`);
    out.push('', `▸ ${CHEVRON.popular}`);
    for (const f of p.popular.findings) out.push(`- ${f.text}`);
    out.push('');
  }
}

function domain(
  out: string[],
  d: DomainReport,
  timing: readonly TimingReport[],
  away?: PravasaReport,
): void {
  out.push(`## ${d.title.text}: ${d.headline.text}`);
  if (d.timeSensitive) out.push(d.timeSensitive.text);
  for (const t of d.timeSensitiveInputs ?? []) out.push(t.text);
  if (d.grounds || d.driver) out.push('');
  if (d.grounds) out.push(d.grounds.text);
  if (d.driver) out.push(d.driver.text);
  out.push('', `What this means for you: ${d.impact.map((i) => i.text.text).join(' ')}`, '');
  if (d.careNote) out.push(d.careNote.text, '');
  for (const t of timing) if (t.domain === d.domain) when(out, t);
  if (away) pravasa(out, away);
  out.push(`▸ ${CHEVRON.why}`);
  out.push(`Overall: ${d.stateLabel.text}.`, '', d.summary.text, '');
  if (d.mergeNote) out.push(d.mergeNote.text, '');
  if (d.timeNeeded) out.push(d.timeNeeded.text, '');
  families(out, d.families);
  // No periods: the plain line stands under "When", the technical reason here (as the web).
  for (const t of timing) if (t.domain === d.domain && t.none) out.push(t.none.text, '');
}

/**
 * "Your placements": each group's readings with the placement beside the text, then the verses
 * behind the sources chevron (the web prints each verse in small type under its reading, as the
 * yogas section does).
 */
function placements(out: string[], p: PlacementsReport): void {
  if (p.groups.length === 0) return;
  out.push(`## ${p.title.text}`, p.intro.text, '');
  if (p.timeNote) out.push(p.timeNote.text, '');
  if (p.timeNeeded) out.push(p.timeNeeded.text, '');
  if (p.careNote) out.push(p.careNote.text, '');
  for (const g of p.groups) {
    out.push(`### ${g.title.text}`);
    for (const r of g.readings) {
      out.push(`- ${r.placement.text}. ${r.text.text}`);
      for (const p of r.precedence ?? []) out.push(`  ${p.text}`);
    }
    out.push('');
  }
  out.push(`▸ ${CHEVRON.sources}`);
  for (const g of p.groups)
    for (const r of g.readings) out.push(`- ${r.placement.text}: ${r.sourceText.text}`);
  out.push('');
}

export function renderReportText(r: AssembledReport): string {
  const out: string[] = [];
  const draft = r.domains.some((d) => d.summary.status !== 'reviewed');
  if (draft) out.push('Draft: not yet reviewed by a qualified reader.', '');
  for (const d of r.domains)
    domain(out, d, r.timing, d.domain === 'career' ? r.pravasa : undefined);
  out.push(`## ${r.popularBlock.label.text}`, r.popularBlock.impact.text, '');
  out.push(`▸ ${CHEVRON.popular}`, r.popularBlock.text.text, '');
  placements(out, r.placements);
  out.push(`Content ${r.contentVersion}; as of ${r.asOf}.`);
  return out.join('\n');
}
