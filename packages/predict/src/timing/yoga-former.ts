/**
 * Hook: the lord of a period is a graha that forms a yoga the domain's yoga rules actually found
 * (docs/handoff/yogas-in-readings.md, decision 5; U3 stage A). A yoga gives its results in the
 * periods of the grahas that form it. The hook runs the domain's own yoga rules' evaluate, so
 * every gate of those rules (strength, combustion, uncancelled debilitation) applies unchanged.
 * It does not run family exceptions or the decision table; no career, wealth or health yoga
 * support rule currently has an exception. The timing can never lean on a yoga the reading did
 * not count. A rule that is insufficient (no lagna, no strength facts) matches nothing, so no
 * lean is given.
 * Source: BPHS 33.95b-96a (raw_etexts jyotiSham/parashara_hora_shastra.md, lines 2624-2625):
 * 'atra adhyāye ca ye yogāḥ saphalāḥ kathitā mayā / yogakartṛdaśāyānte jñeyāḥ sarve
 * phalapradāḥ', the yogas of that chapter bear their fruit at the end of the daśā of the planet
 * that forms them. The verse speaks of ch. 33's yogas and of the end of the daśā; applying it to
 * the yogas of other chapters, and to the whole period, is editorial.
 */
import type { Graha } from '@jyotir/engine';
import type { FactsView, Rule } from '../types.js';
import { isInsufficient } from '../types.js';
import type { Lean, LeanHook } from './period-lines.js';

/** The grahas that form the yogas `rules` find, in `view`. */
function formers(view: FactsView, rules: readonly Rule[]): ReadonlySet<Graha> {
  const out = new Set<Graha>();
  for (const rule of rules) {
    for (const frame of rule.frames) {
      const found = rule.evaluate(view, frame);
      if (isInsufficient(found)) continue;
      for (const m of found) for (const b of m.baseFacts) if (b.graha !== 'Lagna') out.add(b.graha);
    }
  }
  return out;
}

const CACHE = new WeakMap<FactsView, Map<string, ReadonlySet<Graha>>>();

export function yogaFormer(o: {
  readonly rules: readonly Rule[];
  readonly reason: string;
  readonly lean: Lean;
}): LeanHook {
  const key = o.rules.map((r) => r.id).join('|');
  return {
    reason: o.reason,
    lean: (view, g) => {
      let byKey = CACHE.get(view);
      if (byKey === undefined) CACHE.set(view, (byKey = new Map<string, ReadonlySet<Graha>>()));
      let set = byKey.get(key);
      if (set === undefined) byKey.set(key, (set = formers(view, o.rules)));
      return set.has(g) ? o.lean : 0;
    },
  };
}
