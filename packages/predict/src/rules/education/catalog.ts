/**
 * Education rules (M6a, decision-tables.md section 15). Two houses: the 5th (BPHS 11.6, primary)
 * and the 4th (secondary, supports-only); karakas Jupiter (BPHS 3.13, 3.27) and Mercury (PD 15.15).
 * Each rule names its verse clause; the reading is in packages/predict/provenance/<id>@1.json.
 *
 * Reused rules (section 15.2): the children benefic-in-5th and benefic-aspects-5th rules are
 * reused under education's own ids (`education.bhava.benefic-in-5th`, `education.bhava.
 * benefic-aspects-5th`): the catalogue holds one rule per id and a rule belongs to one domain, so
 * a rule firing in two domains is two rules, one per domain (section 15.2, last bullets).
 */
import type { DignityState, Graha, HouseNumber } from '@jyotir/engine';
import type { Rule } from '../../types.js';
import {
  DIGNIFIED,
  ILL_PLACED,
  aspectRule,
  companyOf,
  draftRef,
  isInsufficientLord,
  lordOf,
  occupantRule,
  single,
} from '../common.js';
import { matchOf } from '../match.js';

// ------------------------------------------------------------------ bhava (5th, supports-only)

/** BPHS 11.14 (reused from children): a benefic in the 5th. */
export const BENEFIC_IN_5TH = occupantRule({
  id: 'education.bhava.benefic-in-5th',
  domain: 'education',
  house: 5,
  nature: 'benefic',
  direction: 'supports',
  frames: ['lagna', 'moon'],
  ref: draftRef('education.bhava.benefic-in-5th', 'BPHS', '11.14'),
});

/** BPHS 11.14 (reused from children): a benefic aspects the 5th. */
export const BENEFIC_ASPECTS_5TH = aspectRule({
  id: 'education.bhava.benefic-aspects-5th',
  domain: 'education',
  house: 5,
  nature: 'benefic',
  direction: 'supports',
  frames: ['lagna', 'moon'],
  ref: draftRef('education.bhava.benefic-aspects-5th', 'BPHS', '11.14'),
});

/** BPHS 24.113 'karmeśe sutabhāvasthe sarvavidyāsamanvitaḥ': the 10th lord in the 5th. */
export const TENTH_LORD_IN_5TH: Rule = {
  id: 'education.bhava.10th-lord-in-5th',
  version: 1,
  domain: 'education',
  family: 'bhava',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('education.bhava.10th-lord-in-5th', 'BPHS', '24.113'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 10);
    if (isInsufficientLord(l)) return l;
    if (facts.houseOf(frame, l.lord) !== 5) return [];
    return single(
      TENTH_LORD_IN_5TH,
      frame,
      [...l.refs, { path: `frames.${frame}.planetHouses.${l.lord}`, value: 5 }],
      [{ graha: l.lord, varga: 'D1' }],
    );
  },
};

// ------------------------------------------------------------------ bhavesh (5th lord, 4th lord)

function lordInHouses(
  rule: Rule,
  lordOfHouse: HouseNumber,
  houses: readonly number[],
): Rule['evaluate'] {
  return (facts, frame) => {
    const l = lordOf(facts, frame, lordOfHouse);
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

function fifthLordDignity(rule: Rule, set: ReadonlySet<DignityState>): Rule['evaluate'] {
  return (facts, frame) => {
    const l = lordOf(facts, frame, 5);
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

/**
 * BPHS 24.49a, 24.52, 24.57, 24.59: the 5th lord in the 1st (learned), 4th (good intellect),
 * 9th (an author) or 11th (learned, an author). 24.49b and the other houses' clauses are not used.
 */
export const FIFTH_LORD_IN_1_4_9_11: Rule = {
  id: 'education.bhavesh.5th-lord-in-1st-4th-9th-11th',
  version: 1,
  domain: 'education',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('education.bhavesh.5th-lord-in-1st-4th-9th-11th', 'BPHS', '24.49'),
  evaluate: (facts, frame) =>
    lordInHouses(FIFTH_LORD_IN_1_4_9_11, 5, [1, 4, 9, 11])(facts, frame),
};

/** BPHS 11.14 'patidṛṣṭayuk' (editorial, section 2.2 item 5): the 5th lord in the 5th. */
export const FIFTH_LORD_IN_5TH: Rule = {
  id: 'education.bhavesh.5th-lord-in-5th',
  version: 1,
  domain: 'education',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('education.bhavesh.5th-lord-in-5th', 'BPHS', '11.14'),
  evaluate: (facts, frame) => lordInHouses(FIFTH_LORD_IN_5TH, 5, [5])(facts, frame),
};

/** BPHS 11.14-15 (editorial): the 5th lord exalted, in moolatrikona or in its own sign. */
export const FIFTH_LORD_OWN_OR_EXALTED: Rule = {
  id: 'education.bhavesh.5th-lord-own-or-exalted',
  version: 1,
  domain: 'education',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('education.bhavesh.5th-lord-own-or-exalted', 'BPHS', '11.14'),
  evaluate: (facts, frame) => fifthLordDignity(FIFTH_LORD_OWN_OR_EXALTED, DIGNIFIED)(facts, frame),
};

/** BPHS 11.15-16 read as pīḍita (editorial): the 5th lord debilitated or in an enemy's sign. */
export const FIFTH_LORD_DEBILITATED_OR_ENEMY: Rule = {
  id: 'education.bhavesh.5th-lord-debilitated-or-enemy',
  version: 1,
  domain: 'education',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('education.bhavesh.5th-lord-debilitated-or-enemy', 'BPHS', '11.15'),
  evaluate: (facts, frame) =>
    fifthLordDignity(FIFTH_LORD_DEBILITATED_OR_ENEMY, ILL_PLACED)(facts, frame),
};

/** Section 2 'one encoding' of combustion: the 5th lord combust; exception over own-or-exalted. */
export const FIFTH_LORD_COMBUST: Rule = {
  id: 'education.bhavesh.5th-lord-combust',
  version: 1,
  domain: 'education',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: 'education.bhavesh.5th-lord-own-or-exalted@1',
  direction: 'afflicts',
  provenanceRef: draftRef('education.bhavesh.5th-lord-combust', 'BPHS', '11.15'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 5);
    if (isInsufficientLord(l)) return l;
    if (!facts.planet(l.lord).combust) return [];
    return single(
      FIFTH_LORD_COMBUST,
      frame,
      [...l.refs, { path: `planets.${l.lord}.combust`, value: true }],
      [
        { graha: l.lord, varga: 'D1' },
        { graha: 'Sun', varga: 'D1' },
      ],
    );
  },
};

/** BPHS 24.37, 24.40, 24.43: the 4th lord in the 1st (adorned with learning), 4th, 7th (much learning). */
export const FOURTH_LORD_IN_1_4_7: Rule = {
  id: 'education.bhavesh.4th-lord-in-1st-4th-7th',
  version: 1,
  domain: 'education',
  house: 4,
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('education.bhavesh.4th-lord-in-1st-4th-7th', 'BPHS', '24.37'),
  evaluate: (facts, frame) => lordInHouses(FOURTH_LORD_IN_1_4_7, 4, [1, 4, 7])(facts, frame),
};

// ------------------------------------------------------------------ karaka (Jupiter, Mercury)

/** BPHS 3.13, 3.27 (Jupiter), PD 15.15 (Mercury); display order only (decided D8). */
export const KARAKAS: readonly Graha[] = ['Jupiter', 'Mercury'];

function karakaDignity(rule: Rule, set: ReadonlySet<DignityState>): Rule['evaluate'] {
  return (facts, frame) =>
    KARAKAS.filter((g) => set.has(facts.planet(g).dignity)).map((g) =>
      matchOf(
        rule,
        frame,
        [{ path: `planets.${g}.dignity`, value: facts.planet(g).dignity }],
        [{ graha: g, varga: 'D1' }],
      ),
    );
}

/** BJ 20.11 for Jupiter (BPHS 3.13, 3.27) and Mercury (PD 15.15): own sign, moolatrikona, exaltation. */
export const KARAKA_DIGNIFIED: Rule = {
  id: 'education.karaka.dignified',
  version: 1,
  domain: 'education',
  family: 'karaka',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('education.karaka.dignified', 'BJ', '20.11'),
  evaluate: (facts, frame) => karakaDignity(KARAKA_DIGNIFIED, DIGNIFIED)(facts, frame),
};

/** BPHS 11.15-16 (editorial), BJ 20.11: a kāraka debilitated or in an enemy's sign. */
export const KARAKA_DEBILITATED_OR_ENEMY: Rule = {
  id: 'education.karaka.debilitated-or-enemy',
  version: 1,
  domain: 'education',
  family: 'karaka',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('education.karaka.debilitated-or-enemy', 'BJ', '20.11'),
  evaluate: (facts, frame) => karakaDignity(KARAKA_DEBILITATED_OR_ENEMY, ILL_PLACED)(facts, frame),
};

/** Section 2 combustion encoding: a kāraka combust; exception over karaka.dignified (OQ-DT-11 for Mercury). */
export const KARAKA_COMBUST: Rule = {
  id: 'education.karaka.combust',
  version: 1,
  domain: 'education',
  family: 'karaka',
  frames: ['lagna', 'moon'],
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: 'education.karaka.dignified@1',
  direction: 'afflicts',
  provenanceRef: draftRef('education.karaka.combust', 'BJ', '20.11'),
  evaluate: (facts, frame) =>
    KARAKAS.filter((g) => facts.planet(g).combust).map((g) =>
      matchOf(
        KARAKA_COMBUST,
        frame,
        [{ path: `planets.${g}.combust`, value: true }],
        [
          { graha: g, varga: 'D1' },
          { graha: 'Sun', varga: 'D1' },
        ],
      ),
    ),
};

function karakaCompany(rule: Rule, nature: 'benefic' | 'malefic'): Rule['evaluate'] {
  return (facts, frame) =>
    KARAKAS.flatMap((k) =>
      companyOf(facts, frame, k)
        .filter((g) => facts.nature(g) === nature)
        .map((g) =>
          matchOf(
            rule,
            frame,
            [{ path: `association.${k}`, value: g }],
            [
              { graha: k, varga: 'D1' },
              { graha: g, varga: 'D1' },
            ],
          ),
        ),
    );
}

/** BPHS 11.14 by analogy (editorial): a kāraka joined by a benefic. */
export const KARAKA_WITH_BENEFIC: Rule = {
  id: 'education.karaka.with-benefic',
  version: 1,
  domain: 'education',
  family: 'karaka',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'supports',
  provenanceRef: draftRef('education.karaka.with-benefic', 'BPHS', '11.14'),
  evaluate: (facts, frame) => karakaCompany(KARAKA_WITH_BENEFIC, 'benefic')(facts, frame),
};

/** BPHS 11.15 by analogy (editorial); BJ 2.5b for Mercury: a kāraka joined by a malefic. */
export const KARAKA_WITH_MALEFIC: Rule = {
  id: 'education.karaka.with-malefic',
  version: 1,
  domain: 'education',
  family: 'karaka',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'afflicts',
  provenanceRef: draftRef('education.karaka.with-malefic', 'BPHS', '11.15'),
  evaluate: (facts, frame) => karakaCompany(KARAKA_WITH_MALEFIC, 'malefic')(facts, frame),
};

export const EDUCATION_RULES: readonly Rule[] = [
  BENEFIC_IN_5TH,
  BENEFIC_ASPECTS_5TH,
  TENTH_LORD_IN_5TH,
  FIFTH_LORD_IN_1_4_9_11,
  FIFTH_LORD_IN_5TH,
  FIFTH_LORD_OWN_OR_EXALTED,
  FIFTH_LORD_DEBILITATED_OR_ENEMY,
  FIFTH_LORD_COMBUST,
  FOURTH_LORD_IN_1_4_7,
  KARAKA_DIGNIFIED,
  KARAKA_DEBILITATED_OR_ENEMY,
  KARAKA_COMBUST,
  KARAKA_WITH_BENEFIC,
  KARAKA_WITH_MALEFIC,
];
