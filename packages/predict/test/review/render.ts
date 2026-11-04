/**
 * The one step from a review chart's committed facts to the text file content
 * of test/review/__out__/<id>.txt. The generator writes it and the gate test
 * (review-output.test.ts) compares it, so the two cannot drift. Deterministic:
 * the only date is the chart's own asOf.
 */
import { NORTH_INDIAN_V1 } from '@jyotir/engine';
import { buildReport, renderReportText } from '../../src/index.js';
import { REVIEW_CHARTS } from './charts.js';
import { reviewFacts, reviewOptions } from './facts.js';

export function renderReviewOutput(id: string): string {
  const c = REVIEW_CHARTS.find((x) => x.id === id);
  if (!c) throw new Error(`no review chart ${id}`);
  const rep = buildReport(reviewFacts(id), NORTH_INDIAN_V1, 'en', reviewOptions(id));
  if (!rep.ok) throw new Error(`${id}: ${rep.diagnostics.map((d) => d.message).join('; ')}`);
  return `# ${c.label}\n\n${renderReportText(rep.value)}\n`;
}
