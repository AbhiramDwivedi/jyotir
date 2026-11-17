/**
 * Yogas as findings in a domain reading (docs/handoff/yogas-in-readings.md, unit U2). A rule
 * built here reads the same yoga findings as the "Yogas in your chart" section (rules/yogas.ts
 * `yogasOf`), keeps those of the catalog ids it names, and makes one `combination` match whose
 * base facts are the forming grahas. Lagna frame only, placement rung, like the M6a yoga rules.
 * An optional gate decides per finding: a graha that must be strong (`strongYogaGraha`) makes
 * the rule insufficient (TIME_UNKNOWN or FACT_NOT_COMPUTED) when the strength is unknown and
 * nothing else is known to fail.
 */
import type { BaseFact, Domain, Graha, NonEmpty } from '@jyotir/engine';
import type { FactsView, Insufficient, ProvenanceRef, Rule } from '../types.js';
import type { YogaFinding, YogaId } from '../yogas/types.js';
import { frameMissing, single } from './common.js';
import { strongYogaGraha, yogasOf } from './yogas.js';

export type YogaGate = (facts: FactsView, finding: YogaFinding) => boolean | Insufficient;

/** The gate "every forming graha passes the strength gate" (decision 4). */
export const allStrong: YogaGate = (facts, f) => strongAmong(facts, f.grahas);

/** The gate "these grahas pass the strength gate"; a known failure wins over an unknown. */
export function strongAmong(facts: FactsView, grahas: readonly Graha[]): boolean | Insufficient {
  let unknown: Insufficient | undefined;
  for (const g of grahas) {
    const s = strongYogaGraha(facts, g);
    if (s === false) return false;
    if (s !== true) unknown ??= s;
  }
  return unknown ?? true;
}

export interface YogaReadingSpec {
  /** `<domain>.yoga.<slug>`, without the version. */
  readonly id: string;
  readonly domain: Domain;
  readonly ids: readonly YogaId[];
  readonly direction: 'supports' | 'afflicts';
  readonly provenanceRef: ProvenanceRef;
  readonly gate?: YogaGate;
  /** Extra per-finding filter that never yields insufficient. */
  readonly keep?: (facts: FactsView, finding: YogaFinding) => boolean;
}

export function yogaReadingRule(spec: YogaReadingSpec): Rule {
  const rule: Rule = {
    id: spec.id,
    version: spec.provenanceRef.ruleVersion,
    domain: spec.domain,
    family: 'yoga',
    frames: ['lagna'],
    kind: 'combination',
    precedence: 'placement',
    direction: spec.direction,
    provenanceRef: spec.provenanceRef,
    evaluate: (facts, frame) => {
      const missing = frameMissing(facts, frame);
      if (missing) return missing;
      const hits: YogaFinding[] = [];
      let unknown: Insufficient | undefined;
      for (const f of yogasOf(facts)) {
        if (!spec.ids.includes(f.id)) continue;
        if (spec.keep !== undefined && !spec.keep(facts, f)) continue;
        const g = spec.gate === undefined ? true : spec.gate(facts, f);
        if (g === true) hits.push(f);
        else if (g !== false) unknown ??= g;
      }
      if (hits.length === 0) return unknown ?? [];
      const grahas = [...new Set(hits.flatMap((f) => f.grahas))];
      const base = grahas.map((g): BaseFact => ({ graha: g, varga: 'D1' }));
      return single(
        rule,
        frame,
        hits.map((f) => ({ path: `yogas.${f.key}`, value: f.grahas.join('+') })),
        base as unknown as NonEmpty<BaseFact>,
      );
    },
  };
  return rule;
}
