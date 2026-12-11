/** The reasoning trace (types.ts): the evidence behind each reading, as data. */
import type { FullFacts } from '@jyotir/engine';
import { domainTrace, TRACE_DOMAINS } from './domain.js';
import type { OverviewDomainTrace, TraceDetail } from './types.js';

export * from './types.js';
export { chartTrace, sensitivity, grahaTraces, conventions, FRAGILE_MINUTES } from './chart.js';
export {
  domainTrace,
  familyTrace,
  mangalTrace,
  selectPeriods,
  shortSource,
  TRACE_DOMAINS,
  COMPACT_MAX_PERIODS,
  COMPACT_YEARS_AHEAD,
} from './domain.js';
export { yogasTrace } from './yogas.js';

/** Every domain's verdict, the row that fired and the findings that decided it. */
export function overviewTrace(facts: FullFacts, asOf: string): OverviewDomainTrace[] {
  const out: OverviewDomainTrace[] = [];
  for (const d of TRACE_DOMAINS) {
    const t = domainTrace(facts, d, asOf, 'compact' satisfies TraceDetail);
    if (!t) continue;
    out.push({
      domain: t.domain,
      verdict: t.verdict,
      certainty: t.certainty,
      ambiguous: t.ambiguous,
      row: t.decision.row,
      when: t.decision.when,
      inputs: Object.fromEntries(t.decision.inputs.map((i) => [i.input, i.state])),
      decidedBy: [
        ...new Set(
          t.families.flatMap((f) =>
            f.findings
              .filter((x) => x.role === 'decided' || x.role === 'overridden')
              .map(
                (x) =>
                  `${x.rule} (${x.source}): ${x.grahas.join(' ')}, ${x.role === 'overridden' ? `overridden by ${x.overriddenBy ?? 'an exception'}` : x.direction}`,
              ),
          ),
        ),
      ],
    });
  }
  return out;
}
