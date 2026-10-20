/**
 * Popular tradition, not in classical texts (plan section 2): mangal dosha
 * counted from the lagna, the Moon and Venus with no benefic condition
 * (record marriage.popular.mangal-dosha-moon-venus@1). Computed by the
 * engine's mangalDosha; this module only turns it into a `popular`-family
 * RuleMatch for Report.popular and keeps the classical state beside it.
 * Never a decision-table input.
 */
import { GRAHAS, NORTH_INDIAN_V1, mangalDosha } from '@jyotir/engine';
import type {
  ConventionProfile,
  Graha,
  MangalDosha,
  MangalFrame,
  MangalFrameResult,
  RuleMatch,
  SignIndex,
} from '@jyotir/engine';
import type { FactsSnapshot } from '../facts/view.js';
import { draftRef } from '../rules/common.js';

export const MANGAL_POPULAR = 'marriage.popular.mangal-dosha-moon-venus';

export interface PopularMangal {
  readonly match?: RuleMatch;
  readonly present: boolean;
  readonly frames: readonly MangalFrame[];
  readonly classical: MangalDosha['classical']['state'];
  /** Mars's house from each point counted (the lagna is absent when the time is unknown). */
  readonly raw: readonly MangalFrameResult[];
  /** Classical: Mars in one of the BPHS 80.47 houses from the lagna (set aside or not). */
  readonly inMangalHouse: boolean;
  /** Classical: the benefics whose company or aspect sets it aside (BPHS 80.47). */
  readonly beneficConjunct: readonly Graha[];
  readonly beneficAspect: readonly Graha[];
  readonly definition: string;
  readonly label: string;
}

export function popularMangal(
  s: FactsSnapshot,
  profile: ConventionProfile = NORTH_INDIAN_V1,
): PopularMangal {
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, s.planets[g].sign])) as Record<
    Graha,
    SignIndex
  >;
  const lagnaSign = s.lagnaFrame?.lagna.sign;
  const m = mangalDosha(
    {
      signs,
      ...(lagnaSign === undefined ? {} : { lagnaSign }),
      aspects: s.aspects,
      sunLon: s.planets.Sun.lon,
      moonLon: s.planets.Moon.lon,
    },
    profile,
  );
  const base = {
    present: m.popular.present,
    frames: m.popular.frames,
    classical: m.classical.state,
    raw: m.raw,
    inMangalHouse: m.classical.inMangalHouse ?? false,
    beneficConjunct: m.classical.beneficConjunct,
    beneficAspect: m.classical.beneficAspect,
    definition: m.popular.definition,
    label: m.popular.label,
  };
  if (!m.popular.present) return base;
  const match: RuleMatch = {
    ruleId: MANGAL_POPULAR,
    ruleVersion: 1,
    family: 'popular',
    frame: m.popular.frames.includes('lagna') ? 'lagna' : 'moon',
    direction: 'afflicts',
    precedence: 'placement',
    facts: [
      { path: 'mangal.popular.frames', value: m.popular.frames.join(',') },
      ...m.raw.map((r) => ({ path: `mangal.raw.${r.frame}.house`, value: r.house })),
    ],
    baseFacts: [{ graha: 'Mars', varga: 'D1' }],
    provenance: draftRef(MANGAL_POPULAR, 'BPHS', '80.47'),
  };
  return { ...base, match };
}
