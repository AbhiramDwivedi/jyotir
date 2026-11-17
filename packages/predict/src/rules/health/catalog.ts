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
 * `health.bhavesh.*` rules below; each twin is built with its personality original by
 * ../twins.ts. The 12.3 rule here (@2) sits beside the malefic-aspect twin
 * and states only a malefic joining the 1st; the twin states the aspecting one, so each malefic
 * gives one line. Both are on the aspect rung and afflict.
 * Not reused: `personality.bhava.malefic-in-1st` (12.4a, looks), every `personality.yoga.*` and
 * personality's kāraka rules.
 */
import type { BaseFact, Graha, NonEmpty } from '@jyotir/engine';
import type { Rule } from '../../types.js';
import { insufficient } from '../../types.js';
import {
  DIGNIFIED,
  ILL_PLACED,
  KENDRA_TRIKONA,
  aspectorsOfHouse,
  aspectorsOfLord,
  companyOf,
  draftRef,
  frameMissing,
  isInsufficientLord,
  lordOf,
  maleficTo,
  neechaBhangaException,
  occupantsOf,
  single,
} from '../common.js';
import { matchOf } from '../match.js';
import { yogaReadingRule } from '../yoga-readings.js';
import { classicalNeechaBhanga } from '../yogas.js';
import {
  beneficAspects1st,
  beneficIn1st,
  lagnaLordCombust,
  lagnaLordDebilitatedOrEnemy,
  lagnaLordInDusthana,
  lagnaLordInKendraOrTrikona,
  lagnaLordNeechaBhanga,
  lagnaLordOwnOrExalted,
  lagnaLordWithMalefic,
  maleficAspects1stWithoutBenefic,
} from '../twins.js';

/** D1 base facts of `first` then `rest`; the first is the match's subject. */
const bases = (first: Graha, rest: readonly Graha[]): NonEmpty<BaseFact> => [
  { graha: first, varga: 'D1' },
  ...rest.map((graha): BaseFact => ({ graha, varga: 'D1' })),
];

// ------------------------------------------------------------------ bhava (B)

/** BPHS 12.4b 'saumyakhetair yute … dehasukhānvitaḥ': a benefic in the 1st (the health clause only). */
export const BENEFIC_IN_1ST = beneficIn1st({
  id: 'health.bhava.benefic-in-1st',
  domain: 'health',
  provenanceRef: draftRef('health.bhava.benefic-in-1st', 'BPHS', '12.4'),
});

/**
 * BPHS 11.14 (section 13.2's lead cite) and 12.4b 'saumyakhetair … dṛṣṭe lagne': a benefic
 * aspects the 1st.
 */
export const BENEFIC_ASPECTS_1ST = beneficAspects1st({
  id: 'health.bhava.benefic-aspects-1st',
  domain: 'health',
  provenanceRef: draftRef('health.bhava.benefic-aspects-1st', 'BPHS', '11.14'),
});

/**
 * Twin of personality's 12.3 aspect rule (section 13.2): a malefic aspects the 1st and no
 * benefic aspects it.
 */
export const MALEFIC_ASPECTS_1ST = maleficAspects1stWithoutBenefic({
  id: 'health.bhava.malefic-aspects-1st-without-benefic',
  domain: 'health',
  provenanceRef: draftRef('health.bhava.malefic-aspects-1st-without-benefic', 'BPHS', '12.3'),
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

/** BJ 20.11 (twin of personality.bhavesh.lord-own-or-exalted): the lagna lord exalted, in moolatrikona or own sign. */
export const LORD_OWN_OR_EXALTED = lagnaLordOwnOrExalted({
  id: 'health.bhavesh.lord-own-or-exalted',
  domain: 'health',
  provenanceRef: draftRef('health.bhavesh.lord-own-or-exalted', 'BJ', '20.11'),
});

/** BPHS 12.2 'nīce śatrubhe rogakṛd': the lagna lord debilitated or in an enemy's sign. */
export const LORD_DEBILITATED_OR_ENEMY = lagnaLordDebilitatedOrEnemy({
  id: 'health.bhavesh.lord-debilitated-or-enemy',
  domain: 'health',
  provenanceRef: draftRef('health.bhavesh.lord-debilitated-or-enemy', 'BPHS', '12.2'),
});

/** PD 7.26 (twin of personality.bhavesh.lord-neecha-bhanga): the lagna lord's debilitation cancelled. */
export const LORD_NEECHA_BHANGA = lagnaLordNeechaBhanga(
  {
    id: 'health.bhavesh.lord-neecha-bhanga',
    domain: 'health',
    provenanceRef: draftRef('health.bhavesh.lord-neecha-bhanga', 'PD', '7.26'),
  },
  LORD_DEBILITATED_OR_ENEMY,
);

/** BPHS 12.2 'lagnapo 'staṅgataḥ': the lagna lord combust; exception over lord-own-or-exalted. */
export const LORD_COMBUST = lagnaLordCombust(
  {
    id: 'health.bhavesh.lord-combust',
    domain: 'health',
    provenanceRef: draftRef('health.bhavesh.lord-combust', 'BPHS', '12.2'),
  },
  LORD_OWN_OR_EXALTED,
);

/** BPHS 12.1b 'kendre koṇe sthito 'ṅgeśaḥ': the lagna lord in a kendra or trikona. */
export const LORD_IN_KENDRA_OR_TRIKONA = lagnaLordInKendraOrTrikona({
  id: 'health.bhavesh.lord-in-kendra-or-trikona',
  domain: 'health',
  provenanceRef: draftRef('health.bhavesh.lord-in-kendra-or-trikona', 'BPHS', '12.1'),
});

/** BPHS 12.1a 'aṣṭārivyayago': the lagna lord in the 6th, 8th or 12th (worded as a difficult house). */
export const LORD_IN_DUSTHANA = lagnaLordInDusthana({
  id: 'health.bhavesh.lord-in-dusthana',
  domain: 'health',
  provenanceRef: draftRef('health.bhavesh.lord-in-dusthana', 'BPHS', '12.1'),
});

/** BPHS 12.1a 'sapāpo dehapaḥ': malefics join the lagna lord. */
export const LORD_WITH_MALEFIC = lagnaLordWithMalefic({
  id: 'health.bhavesh.lord-with-malefic',
  domain: 'health',
  provenanceRef: draftRef('health.bhavesh.lord-with-malefic', 'BPHS', '12.1'),
});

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
    if (!companyOf(facts, frame, l6.lord).some((g) => maleficTo(facts, g, l6.lord))) return [];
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

/** PD 7.26: the Sun's debilitation cancelled; exception over karaka.sun-debilitated-or-enemy. */
export const SUN_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'health.karaka.sun-neecha-bhanga',
  target: SUN_DEBILITATED_OR_ENEMY,
});

/**
 * Phaladipika ch. 6, Harsha yoga: the lord of the 6th in the 6th, 8th or 12th, read as strength
 * against disease and rivals. Tightened (the plain finding holds in 25% of the ADR 0027 sample):
 * the lord must not be combust, not debilitated without a classical cancellation, must meet its
 * Shadbala minimum, and must have no natural malefic with it. Lagna frame only.
 */
export const HARSHA: Rule = yogaReadingRule({
  id: 'health.yoga.harsha',
  domain: 'health',
  ids: ['harsha'],
  direction: 'supports',
  provenanceRef: draftRef('health.yoga.harsha', 'PD', '6.NOT LOCATED'),
  gate: (facts, f) => {
    const lord = f.grahas[0];
    if (lord === undefined) return false;
    if (facts.planet(lord).combust) return false;
    if (
      facts.planet(lord).dignity === 'debilitated' &&
      classicalNeechaBhanga(facts, lord) === undefined
    )
      return false;
    if (companyOf(facts, 'lagna', lord).some((g) => maleficTo(facts, g, lord))) return false;
    const sb = facts.shadbala(lord);
    if (sb === undefined)
      return insufficient(facts.timeKnown ? 'FACT_NOT_COMPUTED' : 'TIME_UNKNOWN', [
        'strength.shadbala',
      ]);
    return sb.meetsMinimum;
  },
});

export const HEALTH_RULES: readonly Rule[] = [
  BENEFIC_IN_1ST,
  BENEFIC_ASPECTS_1ST,
  MALEFIC_ASPECTS_1ST,
  MALEFIC_JOINS_OR_ASPECTS_1ST,
  LORD_OWN_OR_EXALTED,
  LORD_DEBILITATED_OR_ENEMY,
  LORD_NEECHA_BHANGA,
  LORD_COMBUST,
  LORD_IN_KENDRA_OR_TRIKONA,
  LORD_IN_DUSTHANA,
  LORD_WITH_MALEFIC,
  LORD_MOVABLE_BENEFIC_ASPECT,
  SUN_DIGNIFIED,
  SUN_DEBILITATED_OR_ENEMY,
  SUN_NEECHA_BHANGA,
  BENEFICS_IN_KENDRA_TRIKONA,
  MALEFIC_6TH_LORD_SATURN_RAHU,
  HARSHA,
];
