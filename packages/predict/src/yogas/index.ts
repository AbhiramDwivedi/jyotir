/**
 * The yoga list for a whole chart: detectYogas over every elementary time
 * segment of the birth window. A yoga present in every segment is `found`; one
 * present in only some is `timeDependent`, so an uncertain birth time never
 * asserts a lagna-based yoga it cannot be sure of.
 */
import type { Diagnostic, Result } from '@jyotir/engine';
import { factsView, type FactsSource } from '../facts/view.js';
import { segmentFacts } from '../facts/segments.js';
import { YOGA_DEFINITIONS } from './catalog.js';
import { detectYogas } from './detect.js';
import type { YogaCheck, YogaFinding, YogaReport } from './types.js';

export type * from './types.js';
export { YOGA_DEFINITIONS, yogaDefinition } from './catalog.js';
export { detectYogas } from './detect.js';

const ORDER = new Map(YOGA_DEFINITIONS.map((d, i) => [d.id, i]));
const byCatalog = (a: YogaFinding, b: YogaFinding): number =>
  (ORDER.get(a.id) ?? 0) - (ORDER.get(b.id) ?? 0) || a.key.localeCompare(b.key);

/** Classical yogas in a chart (FullFacts satisfies FactsSource). Never fails; diagnostics say what was skipped. */
export function yogaReport(facts: FactsSource): Result<YogaReport> {
  const segments = segmentFacts(facts);
  const seen = new Map<string, { finding: YogaFinding; count: number; varies: boolean }>();
  const details = (f: YogaFinding): string =>
    JSON.stringify([f.grahas, f.houses, f.lordships, f.via]);
  for (const seg of segments)
    for (const f of detectYogas(factsView(seg.value))) {
      const s = seen.get(f.key);
      if (s) {
        s.count += 1;
        if (details(f) !== details(s.finding)) s.varies = true;
      } else seen.set(f.key, { finding: f, count: 1, varies: false });
    }
  const all = [...seen.values()];
  const found = all
    .filter((s) => s.count === segments.length)
    .map((s): YogaFinding => (s.varies ? { ...s.finding, detailsVary: true } : s.finding));
  const timeDependent = all.filter((s) => s.count < segments.length).map((s) => s.finding);

  const timeKnown = facts.lagnaFrame !== undefined;
  const checked = YOGA_DEFINITIONS.map((d): YogaCheck => ({
    definition: d,
    status:
      timeKnown || !d.needsLagna
        ? !timeKnown && (d.group === 'neecha-bhanga' || d.id.startsWith('kemadruma'))
          ? 'partial'
          : 'evaluated'
        : 'not-evaluated',
  }));

  const diagnostics: Diagnostic[] = [];
  if (!timeKnown)
    diagnostics.push({
      code: 'TIME_UNKNOWN',
      severity: 'info',
      message:
        'birth time unknown: yogas counted from the lagna were not evaluated, neecha bhanga only from the Moon',
    });
  if (timeDependent.length > 0)
    diagnostics.push({
      code: 'FACT_SEGMENTED',
      severity: 'warning',
      message: `${String(timeDependent.length)} yoga(s) hold for part of the possible birth-time range only`,
      data: { yogas: timeDependent.map((f) => f.key).join(', ') },
    });
  return {
    ok: true,
    value: {
      found: found.sort(byCatalog),
      timeDependent: timeDependent.sort(byCatalog),
      checked,
    },
    diagnostics,
  };
}
