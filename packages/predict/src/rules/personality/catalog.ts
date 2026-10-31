/**
 * Personality rules (M3b), house 1 from the lagna and from the Moon (BPHS 12.11),
 * karakas the Sun (BPHS 32.34) and the Moon (BJ 2.1a). Each rule names its verse
 * clause; the reading and interpretation are in packages/predict/provenance/<id>@1.json.
 */
import type { DignityState, Graha } from '@jyotir/engine';
import type { Rule } from '../../types.js';
import {
  DIGNIFIED,
  DUSTHANA,
  ILL_PLACED,
  KENDRA_TRIKONA,
  aspectRule,
  companyOf,
  draftRef,
  isInsufficientLord,
  lordOf,
  occupantRule,
  single,
} from '../common.js';
import { matchOf } from '../match.js';

// ------------------------------------------------------------------ bhava

/** BPHS 12.4 'lagne saumye surūpaḥ', 'saumyakhetair yute': a benefic in the 1st. */
export const BENEFIC_IN_1ST = occupantRule({
  id: 'personality.bhava.benefic-in-1st',
  domain: 'personality',
  house: 1,
  nature: 'benefic',
  direction: 'supports',
  frames: ['lagna', 'moon'],
  ref: draftRef('personality.bhava.benefic-in-1st', 'BPHS', '12.4'),
});

/** BPHS 12.4 'krūre rūpavivarjitaḥ', 12.3 'krūragrahair … yute': a malefic in the 1st. */
export const MALEFIC_IN_1ST = occupantRule({
  id: 'personality.bhava.malefic-in-1st',
  domain: 'personality',
  house: 1,
  nature: 'malefic',
  direction: 'afflicts',
  frames: ['lagna', 'moon'],
  ref: draftRef('personality.bhava.malefic-in-1st', 'BPHS', '12.4'),
});

/** BPHS 12.4 'saumyakhetair … dṛṣṭe lagne': a benefic aspects the 1st. */
export const BENEFIC_ASPECTS_1ST = aspectRule({
  id: 'personality.bhava.benefic-aspects-1st',
  domain: 'personality',
  house: 1,
  nature: 'benefic',
  direction: 'supports',
  frames: ['lagna', 'moon'],
  ref: draftRef('personality.bhava.benefic-aspects-1st', 'BPHS', '12.4'),
});

/** BPHS 12.3 'krūragrahair dṛṣṭe … śubhadṛṣṭivihīne': malefic aspect with no benefic aspect. */
export const MALEFIC_ASPECTS_1ST = aspectRule({
  id: 'personality.bhava.malefic-aspects-1st-without-benefic',
  domain: 'personality',
  house: 1,
  nature: 'malefic',
  direction: 'afflicts',
  frames: ['lagna', 'moon'],
  unlessNature: 'benefic',
  ref: draftRef('personality.bhava.malefic-aspects-1st-without-benefic', 'BPHS', '12.3'),
});

// ------------------------------------------------------------------ bhavesh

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

/** BJ 20.11: the 1st lord exalted, in moolatrikona or own sign. */
export const LORD_OWN_OR_EXALTED: Rule = {
  id: 'personality.bhavesh.lord-own-or-exalted',
  version: 1,
  domain: 'personality',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('personality.bhavesh.lord-own-or-exalted', 'BJ', '20.11'),
  evaluate: (facts, frame) => lordDignity(LORD_OWN_OR_EXALTED, DIGNIFIED)(facts, frame),
};

/** BPHS 12.2 'nīce śatrubhe': the 1st lord debilitated or in an enemy's sign. */
export const LORD_DEBILITATED_OR_ENEMY: Rule = {
  id: 'personality.bhavesh.lord-debilitated-or-enemy',
  version: 1,
  domain: 'personality',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('personality.bhavesh.lord-debilitated-or-enemy', 'BPHS', '12.2'),
  evaluate: (facts, frame) => lordDignity(LORD_DEBILITATED_OR_ENEMY, ILL_PLACED)(facts, frame),
};

/** BPHS 12.2 'lagnapo 'staṅgataḥ': the 1st lord combust; exception over lord-own-or-exalted. */
export const LORD_COMBUST: Rule = {
  id: 'personality.bhavesh.lord-combust',
  version: 1,
  domain: 'personality',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: 'personality.bhavesh.lord-own-or-exalted@1',
  direction: 'afflicts',
  provenanceRef: draftRef('personality.bhavesh.lord-combust', 'BPHS', '12.2'),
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

/** BPHS 12.1b 'kendre koṇe sthito 'ṅgeśaḥ': the 1st lord in a kendra or trikona. */
export const LORD_IN_KENDRA_OR_TRIKONA: Rule = {
  id: 'personality.bhavesh.lord-in-kendra-or-trikona',
  version: 1,
  domain: 'personality',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('personality.bhavesh.lord-in-kendra-or-trikona', 'BPHS', '12.1'),
  evaluate: (facts, frame) => lordInHouses(LORD_IN_KENDRA_OR_TRIKONA, KENDRA_TRIKONA)(facts, frame),
};

/** BPHS 12.1a 'aṣṭārivyayago': the 1st lord in the 6th, 8th or 12th. */
export const LORD_IN_DUSTHANA: Rule = {
  id: 'personality.bhavesh.lord-in-dusthana',
  version: 1,
  domain: 'personality',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'afflicts',
  provenanceRef: draftRef('personality.bhavesh.lord-in-dusthana', 'BPHS', '12.1'),
  evaluate: (facts, frame) => lordInHouses(LORD_IN_DUSTHANA, DUSTHANA)(facts, frame),
};

/**
 * BPHS 12.1a 'sapāpo dehapaḥ': malefics join the 1st lord. Base facts [lord, malefic], the lord
 * first as the subject (section 2.2); version 1 listed the malefic only.
 */
export const LORD_WITH_MALEFIC: Rule = {
  id: 'personality.bhavesh.lord-with-malefic',
  version: 2,
  domain: 'personality',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'afflicts',
  provenanceRef: draftRef('personality.bhavesh.lord-with-malefic', 'BPHS', '12.1', 2),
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

// ------------------------------------------------------------------ yoga

const BENEFIC_LORDS: readonly Graha[] = ['Mercury', 'Jupiter', 'Venus'];

/** BPHS 12.5: the 1st lord is Mercury, Jupiter or Venus, in a kendra or trikona. */
export const BENEFIC_LORD_IN_KENDRA: Rule = {
  id: 'personality.yoga.benefic-lagna-lord-in-kendra-or-trikona',
  version: 1,
  domain: 'personality',
  family: 'yoga',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef(
    'personality.yoga.benefic-lagna-lord-in-kendra-or-trikona',
    'BPHS',
    '12.5',
  ),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 1);
    if (isInsufficientLord(l)) return l;
    if (!BENEFIC_LORDS.includes(l.lord)) return [];
    return lordInHouses(BENEFIC_LORD_IN_KENDRA, KENDRA_TRIKONA)(facts, frame);
  },
};

// ------------------------------------------------------------------ karaka (Sun, Moon)

const KARAKAS: readonly Graha[] = ['Sun', 'Moon'];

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

/** BJ 20.11 for the Sun (BPHS 32.34; the soul, BJ 2.1a) and the Moon (the mind, BJ 2.1a). */
export const KARAKA_DIGNIFIED: Rule = {
  id: 'personality.karaka.sun-or-moon-dignified',
  version: 1,
  domain: 'personality',
  family: 'karaka',
  frames: ['lagna'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('personality.karaka.sun-or-moon-dignified', 'BJ', '20.11'),
  evaluate: (facts, frame) => karakaDignity(KARAKA_DIGNIFIED, DIGNIFIED)(facts, frame),
};

/** BJ 20.11 ('little', 'fruitless'): the Sun or the Moon debilitated or in an enemy's sign. */
export const KARAKA_DEBILITATED_OR_ENEMY: Rule = {
  id: 'personality.karaka.sun-or-moon-debilitated-or-enemy',
  version: 1,
  domain: 'personality',
  family: 'karaka',
  frames: ['lagna'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('personality.karaka.sun-or-moon-debilitated-or-enemy', 'BJ', '20.11'),
  evaluate: (facts, frame) => karakaDignity(KARAKA_DEBILITATED_OR_ENEMY, ILL_PLACED)(facts, frame),
};

export const PERSONALITY_RULES: readonly Rule[] = [
  BENEFIC_IN_1ST,
  MALEFIC_IN_1ST,
  BENEFIC_ASPECTS_1ST,
  MALEFIC_ASPECTS_1ST,
  LORD_OWN_OR_EXALTED,
  LORD_DEBILITATED_OR_ENEMY,
  LORD_COMBUST,
  LORD_IN_KENDRA_OR_TRIKONA,
  LORD_IN_DUSTHANA,
  LORD_WITH_MALEFIC,
  BENEFIC_LORD_IN_KENDRA,
  KARAKA_DIGNIFIED,
  KARAKA_DEBILITATED_OR_ENEMY,
];
