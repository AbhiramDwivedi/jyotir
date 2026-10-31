/**
 * Health rules (M6a, decision-tables.md section 13): tendencies only. House 1 (the body, BPHS
 * 11.2) from the lagna and from the Moon (BPHS 12.11, 12.3), kāraka the Sun (BPHS 32.34, 70.1).
 * The 6th house is read only inside the 17.13b-14a yoga; the 8th is never read.
 *
 * Section 13 says health reuses personality's inputs "by reference". Rule ids are unique and
 * the evaluator reads a rule only for its own domain, so each reused rule is a `health.*` twin
 * of the personality rule, with the same clause, rung and direction (the twin's record cites
 * the same verse). The twins are `health.bhava.benefic-in-1st`, `health.bhava.benefic-aspects-1st`,
 * `health.bhava.malefic-aspects-1st-without-benefic` (section 13.2) and the seven
 * `health.bhavesh.*` rules below. The 12.3 rule here (@2) sits beside the malefic-aspect twin
 * and states only a malefic joining the 1st; the twin states the aspecting one, so each malefic
 * gives one line. Both are on the aspect rung and afflict.
 * Not reused: `personality.bhava.malefic-in-1st` (12.4a, looks), every `personality.yoga.*` and
 * personality's kāraka rules.
 */
import type { BaseFact, DignityState, Graha, NonEmpty } from '@jyotir/engine';
import type { Rule } from '../../types.js';
import {
  DIGNIFIED,
  DUSTHANA,
  ILL_PLACED,
  KENDRA_TRIKONA,
  aspectRule,
  aspectorsOfHouse,
  aspectorsOfLord,
  companyOf,
  draftRef,
  frameMissing,
  isInsufficientLord,
  lordOf,
  occupantRule,
  occupantsOf,
  single,
} from '../common.js';
import { matchOf } from '../match.js';

/** D1 base facts of `first` then `rest`; the first is the match's subject. */
const bases = (first: Graha, rest: readonly Graha[]): NonEmpty<BaseFact> => [
  { graha: first, varga: 'D1' },
  ...rest.map((graha): BaseFact => ({ graha, varga: 'D1' })),
];

// ------------------------------------------------------------------ bhava (B)

/** BPHS 12.4b 'saumyakhetair yute … dehasukhānvitaḥ': a benefic in the 1st (the health clause only). */
export const BENEFIC_IN_1ST = occupantRule({
  id: 'health.bhava.benefic-in-1st',
  domain: 'health',
  house: 1,
  nature: 'benefic',
  direction: 'supports',
  frames: ['lagna', 'moon'],
  ref: draftRef('health.bhava.benefic-in-1st', 'BPHS', '12.4'),
});

/**
 * BPHS 11.14 (section 13.2's lead cite) and 12.4b 'saumyakhetair … dṛṣṭe lagne': a benefic
 * aspects the 1st.
 */
export const BENEFIC_ASPECTS_1ST = aspectRule({
  id: 'health.bhava.benefic-aspects-1st',
  domain: 'health',
  house: 1,
  nature: 'benefic',
  direction: 'supports',
  frames: ['lagna', 'moon'],
  ref: draftRef('health.bhava.benefic-aspects-1st', 'BPHS', '11.14'),
});

/**
 * Twin of personality's 12.3 aspect rule (section 13.2): a malefic aspects the 1st and no
 * benefic aspects it.
 */
export const MALEFIC_ASPECTS_1ST = aspectRule({
  id: 'health.bhava.malefic-aspects-1st-without-benefic',
  domain: 'health',
  house: 1,
  nature: 'malefic',
  direction: 'afflicts',
  frames: ['lagna', 'moon'],
  unlessNature: 'benefic',
  ref: draftRef('health.bhava.malefic-aspects-1st-without-benefic', 'BPHS', '12.3'),
});

/**
 * BPHS 12.3 'lagne candre'thavā krūragrahair dṛṣṭe'thavā yute śubhadṛṣṭivihīne', @2: a malefic
 * joins the 1st and no benefic aspects it. One match per joining malefic. The verse's other
 * clause, a malefic aspecting the 1st with no benefic aspect ('dṛṣṭe'), is stated by the twin
 * `MALEFIC_ASPECTS_1ST` above, which fires on exactly that condition; @1 stated it here as well,
 * so one aspecting malefic gave two lines for one finding. @2 leaves it to the twin, and as the
 * twin fires whenever this rule would, @2 never states an aspecting malefic. Still on the
 * aspect rung (the verse's condition is the missing benefic aspect), so the family state is
 * unchanged. A benefic that only joins the 1st is not an aspect and does not cancel (the verse
 * says 'dṛṣṭi'). The Moon is the anchor of the Moon frame, never its own joiner. 'The lagna or
 * the Moon' is the two frames.
 */
export const MALEFIC_JOINS_OR_ASPECTS_1ST: Rule = {
  id: 'health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect',
  version: 2,
  domain: 'health',
  family: 'bhava',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'aspect',
  direction: 'afflicts',
  provenanceRef: {
    ...draftRef('health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect', 'BPHS', '12.3'),
    ruleVersion: 2,
  },
  evaluate: (facts, frame) => {
    const missing = frameMissing(facts, frame);
    if (missing) return missing;
    if (aspectorsOfHouse(facts, frame, 1).some((g) => facts.nature(g) === 'benefic')) return [];
    return occupantsOf(facts, frame, 1)
      .filter((g) => facts.nature(g) === 'malefic')
      .map((g) =>
        matchOf(
          MALEFIC_JOINS_OR_ASPECTS_1ST,
          frame,
          [
            { path: `frames.${frame}.houses.1.occupants`, value: g },
            { path: `nature.${g}`, value: 'malefic' },
          ],
          [{ graha: g, varga: 'D1' }],
        ),
      );
  },
};

// ------------------------------------------------------------------ bhavesh (L)

function lordDignity(rule: Rule, set: ReadonlySet<DignityState>): Rule['evaluate'] {
  return (facts, frame) => {
    const l = lordOf(facts, frame, 1);
    if (isInsufficientLord(l)) return l;
    const d = facts.planet(l.lord).dignity;
    if (!set.has(d)) return [];
    return single(
      rule,
      frame,
      [...l.refs, { path: `planets.${l.lord}.dignity`, value: d }],
      [{ graha: l.lord, varga: 'D1' }],
    );
  };
}

function lordInHouses(rule: Rule, houses: readonly number[]): Rule['evaluate'] {
  return (facts, frame) => {
    const l = lordOf(facts, frame, 1);
    if (isInsufficientLord(l)) return l;
    const h = facts.houseOf(frame, l.lord);
    if (h === undefined || !houses.includes(h)) return [];
    return single(
      rule,
      frame,
      [...l.refs, { path: `frames.${frame}.planetHouses.${l.lord}`, value: h }],
      [{ graha: l.lord, varga: 'D1' }],
    );
  };
}

/** BJ 20.11 (twin of personality.bhavesh.lord-own-or-exalted): the lagna lord exalted, in moolatrikona or own sign. */
export const LORD_OWN_OR_EXALTED: Rule = {
  id: 'health.bhavesh.lord-own-or-exalted',
  version: 1,
  domain: 'health',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('health.bhavesh.lord-own-or-exalted', 'BJ', '20.11'),
  evaluate: (facts, frame) => lordDignity(LORD_OWN_OR_EXALTED, DIGNIFIED)(facts, frame),
};

/** BPHS 12.2 'nīce śatrubhe rogakṛd': the lagna lord debilitated or in an enemy's sign. */
export const LORD_DEBILITATED_OR_ENEMY: Rule = {
  id: 'health.bhavesh.lord-debilitated-or-enemy',
  version: 1,
  domain: 'health',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('health.bhavesh.lord-debilitated-or-enemy', 'BPHS', '12.2'),
  evaluate: (facts, frame) => lordDignity(LORD_DEBILITATED_OR_ENEMY, ILL_PLACED)(facts, frame),
};

/** BPHS 12.2 'lagnapo 'staṅgataḥ': the lagna lord combust; exception over lord-own-or-exalted. */
export const LORD_COMBUST: Rule = {
  id: 'health.bhavesh.lord-combust',
  version: 1,
  domain: 'health',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: 'health.bhavesh.lord-own-or-exalted@1',
  direction: 'afflicts',
  provenanceRef: draftRef('health.bhavesh.lord-combust', 'BPHS', '12.2'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 1);
    if (isInsufficientLord(l)) return l;
    if (!facts.planet(l.lord).combust) return [];
    return single(
      LORD_COMBUST,
      frame,
      [...l.refs, { path: `planets.${l.lord}.combust`, value: true }],
      [{ graha: l.lord, varga: 'D1' }],
    );
  },
};

/** BPHS 12.1b 'kendre koṇe sthito 'ṅgeśaḥ': the lagna lord in a kendra or trikona. */
export const LORD_IN_KENDRA_OR_TRIKONA: Rule = {
  id: 'health.bhavesh.lord-in-kendra-or-trikona',
  version: 1,
  domain: 'health',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('health.bhavesh.lord-in-kendra-or-trikona', 'BPHS', '12.1'),
  evaluate: (facts, frame) => lordInHouses(LORD_IN_KENDRA_OR_TRIKONA, KENDRA_TRIKONA)(facts, frame),
};

/** BPHS 12.1a 'aṣṭārivyayago': the lagna lord in the 6th, 8th or 12th (worded as a difficult house). */
export const LORD_IN_DUSTHANA: Rule = {
  id: 'health.bhavesh.lord-in-dusthana',
  version: 1,
  domain: 'health',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'afflicts',
  provenanceRef: draftRef('health.bhavesh.lord-in-dusthana', 'BPHS', '12.1'),
  evaluate: (facts, frame) => lordInHouses(LORD_IN_DUSTHANA, DUSTHANA)(facts, frame),
};

/** BPHS 12.1a 'sapāpo dehapaḥ': malefics join the lagna lord. */
export const LORD_WITH_MALEFIC: Rule = {
  id: 'health.bhavesh.lord-with-malefic',
  version: 1,
  domain: 'health',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'afflicts',
  provenanceRef: draftRef('health.bhavesh.lord-with-malefic', 'BPHS', '12.1'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 1);
    if (isInsufficientLord(l)) return l;
    return companyOf(facts, frame, l.lord)
      .filter((g) => facts.nature(g) === 'malefic')
      .map((g) =>
        matchOf(
          LORD_WITH_MALEFIC,
          frame,
          [...l.refs, { path: `association.${l.lord}`, value: g }],
          [
            { graha: l.lord, varga: 'D1' },
            { graha: g, varga: 'D1' },
          ],
        ),
      );
  },
};

/** The movable signs (Aries, Cancer, Libra, Capricorn): sign index 0, 3, 6, 9. */
const isMovable = (sign: number): boolean => sign % 3 === 0;

/**
 * BPHS 12.6 'lagneśe cararāśisthe śubhagrahanirīkṣite … dehasaukhyasamanvitaḥ': the lagna lord
 * in a movable sign and aspected by benefics. Only the last clause (bodily ease) is used.
 * One match per aspecting benefic, base facts [lord, benefic] (subject: the lord). Editorial
 * reading (section 13.2): 'aspected by benefics' is read as at least one benefic aspect.
 */
export const LORD_MOVABLE_BENEFIC_ASPECT: Rule = {
  id: 'health.bhavesh.lagna-lord-movable-benefic-aspect',
  version: 1,
  domain: 'health',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'supports',
  provenanceRef: draftRef('health.bhavesh.lagna-lord-movable-benefic-aspect', 'BPHS', '12.6'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 1);
    if (isInsufficientLord(l)) return l;
    const sign = facts.planet(l.lord).sign;
    if (!isMovable(sign)) return [];
    return aspectorsOfLord(facts, frame, l.lord)
      .filter((g) => facts.nature(g) === 'benefic')
      .map((g) =>
        matchOf(
          LORD_MOVABLE_BENEFIC_ASPECT,
          frame,
          [...l.refs, { path: `aspectedBy.${l.lord}`, value: g }],
          [
            { graha: l.lord, varga: 'D1' },
            { graha: g, varga: 'D1' },
          ],
        ),
      );
  },
};

// ------------------------------------------------------------------ karaka (K: the Sun)

/** BPHS 32.34, 70.1 with BJ 20.11: the Sun exalted, in moolatrikona or in its own sign. */
export const SUN_DIGNIFIED: Rule = {
  id: 'health.karaka.sun-dignified',
  version: 1,
  domain: 'health',
  family: 'karaka',
  karaka: 'Sun',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('health.karaka.sun-dignified', 'BPHS', '32.34'),
  evaluate: (facts, frame) => {
    const d = facts.planet('Sun').dignity;
    if (!DIGNIFIED.has(d)) return [];
    return single(
      SUN_DIGNIFIED,
      frame,
      [{ path: 'planets.Sun.dignity', value: d }],
      [{ graha: 'Sun', varga: 'D1' }],
    );
  },
};

/** BPHS 11.15-16 (editorial) with BJ 20.11: the Sun debilitated or in an enemy's sign. */
export const SUN_DEBILITATED_OR_ENEMY: Rule = {
  id: 'health.karaka.sun-debilitated-or-enemy',
  version: 1,
  domain: 'health',
  family: 'karaka',
  karaka: 'Sun',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('health.karaka.sun-debilitated-or-enemy', 'BPHS', '11.15'),
  evaluate: (facts, frame) => {
    const d = facts.planet('Sun').dignity;
    if (!ILL_PLACED.has(d)) return [];
    return single(
      SUN_DEBILITATED_OR_ENEMY,
      frame,
      [{ path: 'planets.Sun.dignity', value: d }],
      [{ graha: 'Sun', varga: 'D1' }],
    );
  },
};

// ------------------------------------------------------------------ yoga (Y, lagna frame only)

const KENDRA_TRIKONA_HOUSES: readonly number[] = KENDRA_TRIKONA;

/**
 * BPHS 12.2b 'śubhāḥ kendratrikoṇasthāḥ sarvarogaharāḥ smṛtāḥ': every one of Jupiter, Venus
 * and Mercury (Mercury only when benefic, BPHS 3.11) is in a kendra or trikona from the lagna.
 * The Moon is left out (its nature varies with the phase and the verse does not name it);
 * 'all' is the strict reading (OQ-DT-15). One combination match, the grahas counted.
 */
export const BENEFICS_IN_KENDRA_TRIKONA: Rule = {
  id: 'health.yoga.benefics-in-kendra-trikona',
  version: 1,
  domain: 'health',
  family: 'yoga',
  frames: ['lagna'],
  kind: 'combination',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('health.yoga.benefics-in-kendra-trikona', 'BPHS', '12.2'),
  evaluate: (facts, frame) => {
    const missing = frameMissing(facts, frame);
    if (missing) return missing;
    const counted = (['Jupiter', 'Venus', 'Mercury'] as const).filter(
      (g) => facts.nature(g) === 'benefic',
    );
    const houses = counted.map((g) => facts.houseOf(frame, g));
    if (houses.some((h) => h === undefined || !KENDRA_TRIKONA_HOUSES.includes(h))) return [];
    const [first, ...rest] = counted;
    if (first === undefined) return [];
    return [
      matchOf(
        BENEFICS_IN_KENDRA_TRIKONA,
        frame,
        counted.map((g, i) => ({
          path: `frames.${frame}.planetHouses.${g}`,
          value: houses[i] ?? 0,
        })),
        bases(first, rest),
      ),
    ];
  },
};

/**
 * BPHS 17.13b-14a 'rogasthānagate pāpe tadīśe pāpasaṃyute rāhuṇā saṃyute mande': a malefic in
 * the 6th, the 6th lord joined with a malefic, and Saturn joined with Rahu - all three parts
 * (editorial: a partial match does not count). One combination match whose grahas are the
 * malefics in the 6th, the 6th lord, Saturn and Rahu (Ketu is a malefic, BPHS 3.11).
 */
export const MALEFIC_6TH_LORD_SATURN_RAHU: Rule = {
  id: 'health.yoga.malefic-6th-lord-saturn-rahu',
  version: 1,
  domain: 'health',
  family: 'yoga',
  frames: ['lagna'],
  kind: 'combination',
  precedence: 'placement',
  direction: 'afflicts',
  provenanceRef: draftRef('health.yoga.malefic-6th-lord-saturn-rahu', 'BPHS', '17.13b-14a'),
  evaluate: (facts, frame) => {
    const l6 = lordOf(facts, frame, 6);
    if (isInsufficientLord(l6)) return l6;
    const inSixth = (facts.occupants(frame, 6) ?? []).filter((g) => facts.nature(g) === 'malefic');
    if (inSixth.length === 0) return [];
    if (!companyOf(facts, frame, l6.lord).some((g) => facts.nature(g) === 'malefic')) return [];
    if (!companyOf(facts, frame, 'Saturn').includes('Rahu')) return [];
    const grahas = [...new Set([...inSixth, l6.lord, 'Saturn' as const, 'Rahu' as const])];
    const [first, ...rest] = grahas;
    if (first === undefined) return [];
    return [
      matchOf(
        MALEFIC_6TH_LORD_SATURN_RAHU,
        frame,
        [
          ...l6.refs,
          { path: `frames.${frame}.houses.6.occupants`, value: inSixth.join('+') },
          { path: 'association.Saturn', value: 'Rahu' },
        ],
        bases(first, rest),
      ),
    ];
  },
};

export const HEALTH_RULES: readonly Rule[] = [
  BENEFIC_IN_1ST,
  BENEFIC_ASPECTS_1ST,
  MALEFIC_ASPECTS_1ST,
  MALEFIC_JOINS_OR_ASPECTS_1ST,
  LORD_OWN_OR_EXALTED,
  LORD_DEBILITATED_OR_ENEMY,
  LORD_COMBUST,
  LORD_IN_KENDRA_OR_TRIKONA,
  LORD_IN_DUSTHANA,
  LORD_WITH_MALEFIC,
  LORD_MOVABLE_BENEFIC_ASPECT,
  SUN_DIGNIFIED,
  SUN_DEBILITATED_OR_ENEMY,
  BENEFICS_IN_KENDRA_TRIKONA,
  MALEFIC_6TH_LORD_SATURN_RAHU,
];
