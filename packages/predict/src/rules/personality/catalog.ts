/**
 * Personality rules (M3b), house 1 from the lagna and from the Moon (BPHS 12.11),
 * karakas the Sun (BPHS 32.34) and the Moon (BJ 2.1a). Each rule names its verse
 * clause; the reading and interpretation are in packages/predict/provenance/<id>@1.json.
 * Rules with a health twin (decision-tables.md section 13) are built by ../twins.ts.
 */
import type { DignityState, Graha } from '@jyotir/engine';
import type { Rule } from '../../types.js';
import {
  DIGNIFIED,
  ILL_PLACED,
  KENDRA_TRIKONA,
  draftRef,
  isInsufficientLord,
  lordOf,
  neechaBhangaException,
  occupantRule,
} from '../common.js';
import { matchOf } from '../match.js';
import { withoutMoon, yogaCancelException, yogaRule } from '../yoga-finding.js';
import type { BaseGrahas } from '../yoga-finding.js';
import type { YogaId } from '../../yogas/types.js';
import {
  beneficAspects1st,
  beneficIn1st,
  lagnaLordCombust,
  lagnaLordDebilitatedOrEnemy,
  lagnaLordInDusthana,
  lagnaLordInHouses,
  lagnaLordInKendraOrTrikona,
  lagnaLordNeechaBhanga,
  lagnaLordOwnOrExalted,
  lagnaLordWithMalefic,
  maleficAspects1stWithoutBenefic,
} from '../twins.js';

// ------------------------------------------------------------------ bhava

/** BPHS 12.4 'lagne saumye surūpaḥ', 'saumyakhetair yute': a benefic in the 1st. */
export const BENEFIC_IN_1ST = beneficIn1st({
  id: 'personality.bhava.benefic-in-1st',
  domain: 'personality',
  provenanceRef: draftRef('personality.bhava.benefic-in-1st', 'BPHS', '12.4'),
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
export const BENEFIC_ASPECTS_1ST = beneficAspects1st({
  id: 'personality.bhava.benefic-aspects-1st',
  domain: 'personality',
  provenanceRef: draftRef('personality.bhava.benefic-aspects-1st', 'BPHS', '12.4'),
});

/** BPHS 12.3 'krūragrahair dṛṣṭe … śubhadṛṣṭivihīne': malefic aspect with no benefic aspect. */
export const MALEFIC_ASPECTS_1ST = maleficAspects1stWithoutBenefic({
  id: 'personality.bhava.malefic-aspects-1st-without-benefic',
  domain: 'personality',
  provenanceRef: draftRef('personality.bhava.malefic-aspects-1st-without-benefic', 'BPHS', '12.3'),
});

// ------------------------------------------------------------------ bhavesh

/** BJ 20.11: the 1st lord exalted, in moolatrikona or own sign. */
export const LORD_OWN_OR_EXALTED = lagnaLordOwnOrExalted({
  id: 'personality.bhavesh.lord-own-or-exalted',
  domain: 'personality',
  provenanceRef: draftRef('personality.bhavesh.lord-own-or-exalted', 'BJ', '20.11'),
});

/** BPHS 12.2 'nīce śatrubhe': the 1st lord debilitated or in an enemy's sign. */
export const LORD_DEBILITATED_OR_ENEMY = lagnaLordDebilitatedOrEnemy({
  id: 'personality.bhavesh.lord-debilitated-or-enemy',
  domain: 'personality',
  provenanceRef: draftRef('personality.bhavesh.lord-debilitated-or-enemy', 'BPHS', '12.2'),
});

/** PD 7.26: the 1st lord's debilitation cancelled; exception that modifies lord-debilitated-or-enemy. */
export const LORD_NEECHA_BHANGA = lagnaLordNeechaBhanga(
  {
    id: 'personality.bhavesh.lord-neecha-bhanga',
    domain: 'personality',
    provenanceRef: draftRef('personality.bhavesh.lord-neecha-bhanga', 'PD', '7.26'),
  },
  LORD_DEBILITATED_OR_ENEMY,
);

/** BPHS 12.2 'lagnapo 'staṅgataḥ': the 1st lord combust; exception over lord-own-or-exalted. */
export const LORD_COMBUST = lagnaLordCombust(
  {
    id: 'personality.bhavesh.lord-combust',
    domain: 'personality',
    provenanceRef: draftRef('personality.bhavesh.lord-combust', 'BPHS', '12.2'),
  },
  LORD_OWN_OR_EXALTED,
);

/** BPHS 12.1b 'kendre koṇe sthito 'ṅgeśaḥ': the 1st lord in a kendra or trikona. */
export const LORD_IN_KENDRA_OR_TRIKONA = lagnaLordInKendraOrTrikona({
  id: 'personality.bhavesh.lord-in-kendra-or-trikona',
  domain: 'personality',
  provenanceRef: draftRef('personality.bhavesh.lord-in-kendra-or-trikona', 'BPHS', '12.1'),
});

/** BPHS 12.1a 'aṣṭārivyayago': the 1st lord in the 6th, 8th or 12th. */
export const LORD_IN_DUSTHANA = lagnaLordInDusthana({
  id: 'personality.bhavesh.lord-in-dusthana',
  domain: 'personality',
  provenanceRef: draftRef('personality.bhavesh.lord-in-dusthana', 'BPHS', '12.1'),
});

/**
 * BPHS 12.1a 'sapāpo dehapaḥ': malefics join the 1st lord. Base facts [lord, malefic], the lord
 * first as the subject (section 2.2); version 1 listed the malefic only.
 */
export const LORD_WITH_MALEFIC = lagnaLordWithMalefic({
  id: 'personality.bhavesh.lord-with-malefic',
  domain: 'personality',
  provenanceRef: draftRef('personality.bhavesh.lord-with-malefic', 'BPHS', '12.1', 2),
});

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
    return lagnaLordInHouses(BENEFIC_LORD_IN_KENDRA, KENDRA_TRIKONA)(facts, frame);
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

/** PD 7.26: the Sun's or the Moon's debilitation cancelled; exception over the rule above. */
export const KARAKA_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'personality.karaka.sun-or-moon-neecha-bhanga',
  target: KARAKA_DEBILITATED_OR_ENEMY,
});

// ------------------------------------------------------------------ yoga (U2)
// Catalog yogas read as findings (rules/yoga-finding.ts), placement rung. The five great-person
// yogas are counted from the lagna only (the from-Moon variants are popular, BPHS 75 does not say
// them). Frequency (ADR 0027 sample, test/yoga-readings-frequency-wealth-personality.test.ts):
// each deciding rule is found in under 1 chart in 7. Left out for exceeding that, even gated on
// combustion and uncancelled debilitation: gajakesari, sunapha, anapha, vesi, vasi, ubhayachari.

const mahapurusha = (yoga: 'ruchaka' | 'bhadra' | 'hamsa' | 'malavya' | 'shasha'): Rule =>
  yogaRule({
    id: `personality.yoga.${yoga}`,
    domain: 'personality',
    yoga,
    direction: 'supports',
    text: 'BPHS',
    locator: '75.1-2',
    gate: 'strong',
  });

/** BPHS 75: Mars, Mercury, Jupiter, Venus or Saturn in own or exalted sign in a kendra. */
export const RUCHAKA: Rule = mahapurusha('ruchaka');
export const BHADRA: Rule = mahapurusha('bhadra');
export const HAMSA: Rule = mahapurusha('hamsa');
export const MALAVYA: Rule = mahapurusha('malavya');
export const SHASHA: Rule = mahapurusha('shasha');

/** BPHS 37.7, 37.10: a graha other than the Sun on both sides of the Moon. */
export const DURUDHARA: Rule = yogaRule({
  id: 'personality.yoga.durudhara',
  domain: 'personality',
  yoga: 'durudhara',
  direction: 'supports',
  text: 'BPHS',
  locator: '37.7',
  gate: 'flanks',
  base: withoutMoon,
});

/**
 * BPHS 37.11-12: no graha but the Sun in the 1st, 2nd or 12th from the Moon, or no graha but the
 * Moon in a kendra from the lagna.
 */
export const KEMADRUMA: Rule = yogaRule({
  id: 'personality.yoga.kemadruma',
  domain: 'personality',
  yoga: 'kemadruma',
  direction: 'afflicts',
  text: 'BPHS',
  locator: '37.11-12',
  lagnaRoute: true,
});

/** A graha in a kendra from the Moon (common practice, ch. 37): exception over kemadruma. */
export const KEMADRUMA_CANCELLED: Rule = yogaCancelException({
  id: 'personality.yoga.kemadruma-cancelled',
  target: KEMADRUMA,
  by: 'kemadruma-cancelled',
  text: 'BPHS',
  locator: '37.11-12',
});

const pravrajya = (slug: string, yoga: YogaId, locator: string, base?: BaseGrahas): Rule =>
  yogaRule({
    id: `personality.yoga.${slug}`,
    domain: 'personality',
    yoga,
    direction: 'modifies',
    text: 'BPHS',
    locator,
    ...(base === undefined ? {} : { base }),
  });

/** BPHS 79: the pravrajya yogas, a leaning to a withdrawn life; shown, never deciding. */
export const PRAVRAJYA_RULES: readonly Rule[] = [
  pravrajya('pravrajya', 'pravrajya', '79.2-4'),
  pravrajya('pravrajya-janma-lord', 'pravrajya-janma-lord', '79.6-7', withoutMoon),
  pravrajya('pravrajya-tirthakrit', 'pravrajya-tirthakrit', '79.14'),
  pravrajya('pravrajya-diksita-raja', 'pravrajya-diksita-raja', '79.15'),
];

export const PERSONALITY_RULES: readonly Rule[] = [
  BENEFIC_IN_1ST,
  MALEFIC_IN_1ST,
  BENEFIC_ASPECTS_1ST,
  MALEFIC_ASPECTS_1ST,
  LORD_OWN_OR_EXALTED,
  LORD_DEBILITATED_OR_ENEMY,
  LORD_NEECHA_BHANGA,
  LORD_COMBUST,
  LORD_IN_KENDRA_OR_TRIKONA,
  LORD_IN_DUSTHANA,
  LORD_WITH_MALEFIC,
  BENEFIC_LORD_IN_KENDRA,
  KARAKA_DIGNIFIED,
  KARAKA_DEBILITATED_OR_ENEMY,
  KARAKA_NEECHA_BHANGA,
  RUCHAKA,
  BHADRA,
  HAMSA,
  MALAVYA,
  SHASHA,
  DURUDHARA,
  KEMADRUMA,
  KEMADRUMA_CANCELLED,
  ...PRAVRAJYA_RULES,
];
