/**
 * Yogas as findings in the career reading (docs/handoff/yogas-in-readings.md, unit U2). Each
 * rule reads the yoga section's findings (rules/yoga-readings.ts), supports only, lagna frame,
 * placement rung. The catalog `meaning` of each id says why it is career: rise to authority,
 * rulership, renown or ties to power. The non-`common` raja ids are grouped by the shape of
 * their verses so that each rule holds in under one chart in seven on the ADR 0027 sample
 * (test/yoga-readings-frequency-career.test.ts); the record of a rule lists every verse of its
 * group. `raja-sambandha-1st-10th-exchange` (BPHS 40.13) is left out: it repeats
 * `career.yoga.10th-and-lagna-lords-exchange`. `raja-exalted-in-2nd` (prosperity) is wealth's.
 */
import type { Graha } from '@jyotir/engine';
import type { FactsView, Rule } from '../../types.js';
import { DIGNIFIED, KENDRA_TRIKONA, draftRef } from '../common.js';
import type { YogaGate } from '../yoga-readings.js';
import { allStrong, strongAmong, yogaReadingRule } from '../yoga-readings.js';
import { classicalNeechaBhanga } from '../yogas.js';

const inKendraOrTrikona = (facts: FactsView, g: Graha): boolean => {
  const h = facts.houseOf('lagna', g);
  return h !== undefined && KENDRA_TRIKONA.includes(h);
};
const dignified = (facts: FactsView, g: Graha): boolean => {
  const d = facts.planet(g).dignity;
  return DIGNIFIED.has(d);
};

/**
 * Career relevance (editorial; a yoga is read in the domain whose bhava it touches): at least one
 * forming graha is the 10th lord from the lagna, occupies the 10th house, or casts graha drishti
 * on the 10th house. Added to every career yoga support rule after the union frequency, measured
 * on the real-sky sample (test/real-sky-sample.ts), stayed above 20% with the strength gates alone.
 */
export const touchesTenth = (facts: FactsView, grahas: readonly Graha[]): boolean => {
  const lord = facts.houseLord('lagna', 10);
  const sign = facts.houseSign('lagna', 10);
  const aspecting = sign === undefined ? [] : facts.aspectorsOfSign(sign);
  return grahas.some(
    (g) => g === lord || facts.houseOf('lagna', g) === 10 || aspecting.includes(g),
  );
};

/** The relevance cut after a rule's own gate: an unknown or failed gate wins over the cut. */
const withTenth =
  (gate?: YogaGate): YogaGate =>
  (facts, f) => {
    const g = gate === undefined ? true : gate(facts, f);
    if (g !== true) return g;
    return touchesTenth(facts, f.grahas);
  };

/**
 * Tightened strength gate (yogas-in-readings handoff, decision 4: "tighten the gate and record
 * the reason"). The plain gate alone found the raja yoga in 24% and the yogakaraka in 51% of the
 * ADR 0027 sample. The strong form needs, besides the gate, every forming graha in a kendra or
 * trikona (BPHS 34.13 'kendre kone sthito vāsau viśeṣād yogakārakaḥ': especially so there) and
 * at least one in its own, moolatrikona or exalted sign (BJ 20.11 grades those half or more).
 * `core` picks the grahas that must stand in a kendra or trikona: a node is there by definition.
 */
const tightened =
  (
    core: (f: { readonly id: string; readonly grahas: readonly Graha[] }) => readonly Graha[],
  ): YogaGate =>
  (facts, f) => {
    const strong = allStrong(facts, f);
    if (strong !== true) return strong;
    const need = core(f);
    return need.every((g) => inKendraOrTrikona(facts, g)) && need.some((g) => dignified(facts, g));
  };

/** BPHS 34.11-12: the lord of a kendra and the lord of a trikona joined or exchanged, both strong. */
export const RAJA_YOGA_STRONG: Rule = yogaReadingRule({
  id: 'career.yoga.raja-yoga-strong',
  domain: 'career',
  ids: ['raja-yoga'],
  direction: 'supports',
  provenanceRef: draftRef('career.yoga.raja-yoga-strong', 'BPHS', '34.11-12'),
  gate: withTenth(tightened((f) => f.grahas)),
});

/** BPHS 34.13 and 34.17: a graha owning a kendra and a trikona, or a node so linked, strong. */
export const YOGAKARAKA_STRONG: Rule = yogaReadingRule({
  id: 'career.yoga.yogakaraka-strong',
  domain: 'career',
  ids: ['yogakaraka', 'node-yogakaraka'],
  direction: 'supports',
  provenanceRef: draftRef('career.yoga.yogakaraka-strong', 'BPHS', '34.13'),
  gate: withTenth(
    tightened((f) =>
      f.id === 'node-yogakaraka' ? f.grahas.filter((g) => g !== 'Rahu' && g !== 'Ketu') : f.grahas,
    ),
  ),
});

/** BPHS 37.5 (from the Moon) and Phaladipika 6.42 (from the lagna): benefics in the 6th, 7th, 8th. */
export const ADHI: Rule = yogaReadingRule({
  id: 'career.yoga.adhi',
  domain: 'career',
  ids: ['adhi', 'lagna-adhi'],
  direction: 'supports',
  provenanceRef: draftRef('career.yoga.adhi', 'BPHS', '37.5'),
  gate: withTenth(),
});

/** BPHS 39.19-21, 39.28, 39.29-30: lords of the lagna, work and the like watching the lagna. */
export const RAJA_LORDS_WATCH_LAGNA: Rule = yogaReadingRule({
  id: 'career.yoga.raja-lords-watching-lagna',
  domain: 'career',
  ids: [
    'raja-debilitated-in-3-6-8',
    'raja-trika-lords-weak',
    'raja-10th-lord-aspects-lagna',
    'raja-trika-lord-debilitated-aspects-lagna',
    'raja-lords-aspect-lagna',
  ],
  direction: 'supports',
  provenanceRef: draftRef('career.yoga.raja-lords-watching-lagna', 'BPHS', '39.19'),
  // Editorial tightening (frequency gate): the lagna lord passes the strength gate.
  gate: withTenth((facts) => {
    const lord = facts.houseLord('lagna', 1);
    return lord === undefined ? false : strongAmong(facts, [lord]);
  }),
});

/**
 * BPHS 39.35-39: the lords of home, work, children, fortune and the lagna meeting, and Jupiter at
 * home in the 9th with the 5th lord. Jupiter with Venus alone never touches the 10th, so only the
 * 5th-lord partner (Mars for a Cancer lagna) passes the relevance cut.
 */
export const RAJA_LORDS_MEET: Rule = yogaReadingRule({
  id: 'career.yoga.raja-lords-meeting',
  domain: 'career',
  ids: [
    'raja-4th-10th-exchange',
    'raja-lords-with-9th-lord',
    'raja-4th-10th-with-trikona-lord',
    'raja-5th-lord-in-kendra',
    'raja-jupiter-9th-venus',
  ],
  direction: 'supports',
  provenanceRef: draftRef('career.yoga.raja-lords-meeting', 'BPHS', '39.35'),
  gate: withTenth(),
});

/** BPHS 40.2 and 40.15: the raja sambandha yogas, ties to those in power. */
export const RAJA_SAMBANDHA: Rule = yogaReadingRule({
  id: 'career.yoga.raja-sambandha',
  domain: 'career',
  ids: ['raja-sambandha-11th-lord', 'raja-sambandha-1st-5th-lords'],
  direction: 'supports',
  provenanceRef: draftRef('career.yoga.raja-sambandha', 'BPHS', '40.2'),
  // Editorial tightening (frequency gate): both lords pass the strength gate.
  gate: withTenth(allStrong),
});

/** BPHS 39.17, 39.43, 39.44-46, 39.47, 39.48: benefics and exalted grahas giving high standing. */
export const RAJA_EXALTED_AND_BENEFICS: Rule = yogaReadingRule({
  id: 'career.yoga.raja-exalted-and-benefics',
  domain: 'career',
  ids: [
    'raja-benefics-1-2-4',
    'raja-vargottama-lagna',
    'raja-exalted-count',
    'raja-exalted-benefic-kendra',
    'raja-benefics-kendra-malefics-upachaya',
  ],
  direction: 'supports',
  provenanceRef: draftRef('career.yoga.raja-exalted-and-benefics', 'BPHS', '39.17'),
  gate: withTenth(),
});

/**
 * PD 7.26: a debilitated graha whose debilitation is classically cancelled makes the native a
 * king; read as a career support only when that graha is the lagna lord or the 10th lord.
 */
export const NEECHA_BHANGA_RAJA: Rule = yogaReadingRule({
  id: 'career.yoga.neecha-bhanga-raja',
  domain: 'career',
  ids: ['neecha-bhanga'],
  direction: 'supports',
  provenanceRef: draftRef('career.yoga.neecha-bhanga-raja', 'PD', '7.26'),
  // Editorial tightening (frequency gate): the debilitated graha stands in a kendra or trikona
  // from the lagna, and a cancelling lord (the finding's other grahas) passes the strength gate.
  gate: withTenth((facts, f) => {
    const [debilitated, ...lords] = f.grahas;
    if (debilitated === undefined || !inKendraOrTrikona(facts, debilitated)) return false;
    const states = lords.map((g) => strongAmong(facts, [g]));
    if (states.includes(true)) return true;
    return states.find((x) => x !== false) ?? false;
  }),
  keep: (facts, f) => {
    const cancelled = f.key.slice('neecha-bhanga:'.length);
    const lagnaLord = facts.houseLord('lagna', 1);
    const tenthLord = facts.houseLord('lagna', 10);
    return (
      (cancelled === lagnaLord || cancelled === tenthLord) &&
      classicalNeechaBhanga(facts, cancelled) !== undefined
    );
  },
});

export const CAREER_YOGA_RULES: readonly Rule[] = [
  RAJA_YOGA_STRONG,
  YOGAKARAKA_STRONG,
  ADHI,
  RAJA_LORDS_WATCH_LAGNA,
  RAJA_LORDS_MEET,
  RAJA_SAMBANDHA,
  RAJA_EXALTED_AND_BENEFICS,
  NEECHA_BHANGA_RAJA,
];
