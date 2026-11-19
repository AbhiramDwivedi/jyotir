/**
 * A catalog yoga as a rule of a domain's yoga family (docs/handoff/yogas-in-readings.md, unit U2).
 * The rule reads the finding the "Yogas in your chart" section reads (rules/yogas.ts `yogasOf`),
 * so the two never disagree. Every such rule is a 'combination' on the placement rung; its base
 * facts are the grahas the yoga names, in D1.
 *
 * Frames. A lagna yoga is read in the lagna frame only (and says TIME_UNKNOWN when the yoga needs
 * the lagna and there is none). A Moon yoga is read in the Moon frame;
 * when the Moon stands in the lagna sign that frame is merged into the lagna frame
 * (decision-tables.md section 3.1) and is never evaluated, so the rule then speaks in the lagna
 * frame instead. A rule built here never lists a frame it does not read.
 */
import type { BaseFact, Domain, FactRef, Graha, NonEmpty, RuleMatch } from '@jyotir/engine';
import type { FactsView, Insufficient, Rule } from '../types.js';
import { isInsufficient } from '../types.js';
import { moonMergesIntoLagna } from '../frames/dedupe.js';
import { KEMADRUMA_VIA, yogaDefinition } from '../yogas/catalog.js';
import { reliefGrahas } from '../yogas/detect.js';
import type { YogaFinding, YogaId } from '../yogas/types.js';
import { draftRef, frameMissing } from './common.js';
import { matchOf } from './match.js';
import { classicalNeechaBhanga, strongYogaGraha, yogasOf } from './yogas.js';

/**
 * The gate on the grahas a yoga names (the frequency gate of the yogas-in-readings plan):
 * - 'strong': every graha passes `strongYogaGraha` (not combust, not in 6, 8 or 12, at or above
 *   its Shadbala minimum, not debilitated unless classically cancelled);
 * - 'sound': no graha is combust, and none is debilitated unless classically cancelled;
 * - 'flanks': for a yoga formed by grahas on both sides of the Moon (durudhara), at least one
 *   graha in the 2nd from the Moon and at least one in the 12th pass `strongYogaGraha`; the
 *   Moon itself is not gated.
 */
export type YogaGate = 'strong' | 'sound' | 'flanks';

/** The grahas that are a rule's base facts, when not every graha the finding names. */
export type BaseGrahas = (f: YogaFinding) => readonly Graha[];

/** The finding's grahas without the Moon: the pivot the yoga is read from, not a forming graha. */
export const withoutMoon: BaseGrahas = (f) => f.grahas.filter((g) => g !== 'Moon');

export interface YogaRuleOptions {
  /** `<domain>.yoga.<slug>`. */
  readonly id: string;
  readonly domain: Domain;
  readonly yoga: YogaId;
  readonly direction: 'supports' | 'afflicts' | 'modifies';
  /** The text the rule cites and the locator inside it (provenance keeps the whole reading). */
  readonly text: 'BPHS' | 'PD';
  readonly locator: string;
  readonly gate?: YogaGate;
  /** Base facts when they are not every graha of the finding (the gate still reads all of them). */
  readonly base?: BaseGrahas;
  /**
   * The yoga has a second formation route that reads the lagna (kemadruma, BPHS 37.11-12): with
   * no finding and no lagna the rule cannot rule it out, so it says TIME_UNKNOWN.
   */
  readonly lagnaRoute?: boolean;
}

const sound = (view: FactsView, g: Graha): boolean => {
  const p = view.planet(g);
  if (p.combust) return false;
  return p.dignity !== 'debilitated' || classicalNeechaBhanga(view, g) !== undefined;
};

/** The findings of one yoga id that pass the gate; insufficient when a needed fact is unknown. */
function gated(
  view: FactsView,
  id: YogaId,
  gate: YogaGate | undefined,
): readonly YogaFinding[] | Insufficient {
  const found = yogasOf(view).filter((f) => f.id === id);
  if (gate === undefined) return found;
  const kept: YogaFinding[] = [];
  let unknown: Insufficient | undefined;
  for (const f of found) {
    if (gate === 'sound') {
      if (f.grahas.every((g) => sound(view, g))) kept.push(f);
      continue;
    }
    if (gate === 'flanks') {
      const side = (house: number): readonly (boolean | Insufficient)[] =>
        f.grahas.flatMap((g, i) => (f.houses[i] === house ? [strongYogaGraha(view, g)] : []));
      const sides = [side(2), side(12)];
      if (sides.every((xs) => xs.includes(true))) kept.push(f);
      else if (sides.every((xs) => xs.includes(true) || xs.some((x) => typeof x === 'object')))
        unknown ??= sides.flat().find((x): x is Insufficient => typeof x === 'object');
      continue;
    }
    const states = f.grahas.map((g) => strongYogaGraha(view, g));
    if (states.includes(false)) continue;
    const missing = states.find((x): x is Insufficient => typeof x === 'object');
    if (missing === undefined) kept.push(f);
    else unknown ??= missing;
  }
  return unknown ?? kept;
}

const baseOf = (f: YogaFinding, base?: BaseGrahas): NonEmpty<BaseFact> => {
  const named = base === undefined ? f.grahas : base(f);
  const gs: readonly Graha[] = named.length > 0 ? named : ['Moon'];
  const [first, ...rest] = gs.map((g): BaseFact => ({ graha: g, varga: 'D1' }));
  return [first as BaseFact, ...rest];
};

const KEMADRUMA_ROUTE = 'yogas.kemadruma.route';

/** Which route formed a kemadruma finding: 'moon', 'lagna' or 'both' (the text says which). */
const kemadrumaRoute = (f: YogaFinding): string => {
  const moon = f.via.includes(KEMADRUMA_VIA.moon);
  const lagna = f.via.includes(KEMADRUMA_VIA.lagna);
  return moon && lagna ? 'both' : lagna ? 'lagna' : 'moon';
};

const factsOf = (f: YogaFinding): readonly FactRef[] => [
  { path: `yogas.${f.id}`, value: f.key },
  ...(f.id === 'kemadruma'
    ? [{ path: KEMADRUMA_ROUTE, value: kemadrumaRoute(f) } satisfies FactRef]
    : []),
  ...f.grahas.map((g, i): FactRef => ({ path: `yogas.${f.id}.${g}`, value: f.houses[i] ?? 0 })),
];

/** The frames a yoga rule lists, from its catalog frame. */
export function yogaFrames(yoga: YogaId): NonEmpty<'lagna' | 'moon'> {
  return yogaDefinition(yoga).frame === 'lagna' ? ['lagna'] : ['moon', 'lagna'];
}

export function yogaRule(o: YogaRuleOptions): Rule {
  const def = yogaDefinition(o.yoga);
  const rule: Rule = {
    id: o.id,
    version: 1,
    domain: o.domain,
    family: 'yoga',
    frames: yogaFrames(o.yoga),
    kind: 'combination',
    precedence: 'placement',
    direction: o.direction,
    provenanceRef: draftRef(o.id, o.text, o.locator),
    evaluate: (facts, frame) => {
      if (def.frame === 'moon' && frame === 'lagna' && !moonMergesIntoLagna(facts)) return [];
      if (def.needsLagna) {
        const missing = frameMissing(facts, 'lagna');
        if (missing) return missing;
      }
      const found = gated(facts, o.yoga, o.gate);
      if (!Array.isArray(found)) return found as Insufficient;
      if (o.lagnaRoute && found.length === 0) {
        // No finding and no lagna: route 1 failed and route 2 cannot be checked. If the popular
        // relief holds (a graha in a kendra from the Moon) the net reading is neutral whichever way
        // route 2 would fall (kemadruma then cancelled, or not formed), so there is nothing to say
        // and nothing to cancel. Only without the relief does the unknown route 2 matter.
        if (reliefGrahas(facts).length > 0) return [];
        const missing = frameMissing(facts, 'lagna');
        if (missing) return missing;
      }
      return (found as readonly YogaFinding[]).map((f) =>
        matchOf(rule, frame, factsOf(f), baseOf(f, o.base)),
      );
    },
  };
  return rule;
}

/**
 * The exception over a yoga rule: a finding of the cancelling yoga `by` removes the target's
 * match, so the next rung decides (`modifies`, never favourable). The cancelling finding's own
 * grahas are the base facts.
 */
export function yogaCancelException(o: {
  readonly id: string;
  readonly target: Rule;
  readonly by: YogaId;
  readonly text: 'BPHS' | 'PD';
  readonly locator: string;
}): Rule {
  const rule: Rule = {
    id: o.id,
    version: 1,
    domain: o.target.domain,
    family: o.target.family,
    frames: o.target.frames,
    kind: o.target.kind,
    precedence: 'exception',
    exceptionOf: `${o.target.id}@${String(o.target.version)}`,
    direction: 'modifies',
    provenanceRef: draftRef(o.id, o.text, o.locator),
    evaluate: (facts, frame) => {
      const target = o.target.evaluate(facts, frame);
      if (isInsufficient(target) || target.length === 0) return target;
      return yogasOf(facts)
        .filter((f) => f.id === o.by)
        .map((f): RuleMatch =>
          matchOf(
            rule,
            frame,
            // The target's route fact reaches this rule's text args too.
            [
              ...factsOf(f),
              ...target.flatMap((t) => t.facts.filter((x) => x.path === KEMADRUMA_ROUTE)),
            ],
            baseOf(f),
          ),
        );
    },
  };
  return rule;
}
