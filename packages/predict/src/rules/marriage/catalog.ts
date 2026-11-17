/**
 * Marriage rules (M3b), house 7, karaka Venus. Each rule names its verse
 * clause; the full reading, translation and interpretation are in
 * packages/predict/provenance/<id>@1.json. The example rule
 * marriage.bhavesh.7th-lord-own-or-exalted@1 (BPHS 18.1) lives in its own file.
 */
import type { BaseFact, Graha, NonEmpty } from '@jyotir/engine';
import type { Rule } from '../../types.js';
import { insufficient } from '../../types.js';
import {
  DIGNIFIED,
  DUSTHANA,
  ILL_PLACED,
  aspectRule,
  aspectorsOfHouse,
  aspectorsOfLord,
  companyOf,
  draftRef,
  frameMissing,
  isInsufficientLord,
  lordOf,
  maleficTo,
  neechaBhangaException,
  occupantRule,
  single,
  vargaOf,
} from '../common.js';
import { matchOf } from '../match.js';

const OWN_OR_EXALTED = 'marriage.bhavesh.7th-lord-own-or-exalted@1';

// ------------------------------------------------------------------ bhava

/** BPHS 11.14 'yo yo śubhair yuto … bhāvo': a benefic joins the 7th. */
export const BENEFIC_IN_7TH = occupantRule({
  id: 'marriage.bhava.benefic-in-7th',
  domain: 'marriage',
  house: 7,
  nature: 'benefic',
  direction: 'supports',
  frames: ['lagna', 'moon', 'D9'],
  ref: draftRef('marriage.bhava.benefic-in-7th', 'BPHS', '11.14'),
});

/** BPHS 11.14 'dṛṣṭo', 11.15 'tadīkṣaṇavaśāt': a benefic aspects the 7th. */
export const BENEFIC_ASPECTS_7TH = aspectRule({
  id: 'marriage.bhava.benefic-aspects-7th',
  domain: 'marriage',
  house: 7,
  nature: 'benefic',
  direction: 'supports',
  frames: ['lagna', 'moon'],
  ref: draftRef('marriage.bhava.benefic-aspects-7th', 'BPHS', '11.14'),
});

/** BPHS 18.16 'kalatre … pāpagrahasamanvite': a malefic joins the 7th. */
export const MALEFIC_IN_7TH = occupantRule({
  id: 'marriage.bhava.malefic-in-7th',
  domain: 'marriage',
  house: 7,
  nature: 'malefic',
  direction: 'afflicts',
  frames: ['lagna', 'moon', 'D9'],
  ref: draftRef('marriage.bhava.malefic-in-7th', 'BPHS', '18.16'),
});

/** BPHS 11.14 'bhāvo vā patidṛṣṭayuk': the 7th joined or aspected by its own lord. */
export const LORD_IN_OR_ASPECTING_7TH: Rule = {
  id: 'marriage.bhava.lord-in-or-aspecting-7th',
  version: 1,
  domain: 'marriage',
  family: 'bhava',
  frames: ['lagna', 'moon', 'D9'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('marriage.bhava.lord-in-or-aspecting-7th', 'BPHS', '11.14'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 7);
    if (isInsufficientLord(l)) return l;
    const joins = facts.houseOf(frame, l.lord) === 7;
    const aspects =
      frame !== 'D9' && frame !== 'D10' && aspectorsOfHouse(facts, frame, 7).includes(l.lord);
    if (!joins && !aspects) return [];
    return single(
      LORD_IN_OR_ASPECTING_7TH,
      frame,
      [
        ...l.refs,
        { path: `frames.${frame}.houses.7.${joins ? 'occupants' : 'aspectedBy'}`, value: l.lord },
      ],
      [{ graha: l.lord, varga: vargaOf(frame) }],
    );
  },
};

// ------------------------------------------------------------------ bhavesh

/** BPHS 18.5 'nīce śatrugṛhe … kalatrape': the 7th lord debilitated or in an enemy's sign. */
export const LORD_DEBILITATED_OR_ENEMY: Rule = {
  id: 'marriage.bhavesh.7th-lord-debilitated-or-enemy',
  version: 1,
  domain: 'marriage',
  family: 'bhavesh',
  frames: ['lagna', 'moon', 'D9'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('marriage.bhavesh.7th-lord-debilitated-or-enemy', 'BPHS', '18.5'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 7);
    if (isInsufficientLord(l)) return l;
    const d = facts.dignityIn(frame, l.lord);
    if (d === undefined) return insufficient('FACT_NOT_COMPUTED', [`vargas.${frame}.signs`]);
    if (!ILL_PLACED.has(d)) return [];
    return single(
      LORD_DEBILITATED_OR_ENEMY,
      frame,
      [...l.refs, { path: `dignity.${frame}.${l.lord}`, value: d }],
      [{ graha: l.lord, varga: vargaOf(frame) }],
    );
  },
};

/** BPHS 18.5 'aste': the 7th lord combust; exception over the own-sign/exalted rule (section 2). */
export const LORD_COMBUST: Rule = {
  id: 'marriage.bhavesh.7th-lord-combust',
  version: 1,
  domain: 'marriage',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: OWN_OR_EXALTED,
  direction: 'afflicts',
  provenanceRef: draftRef('marriage.bhavesh.7th-lord-combust', 'BPHS', '18.5'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 7);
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

/** BPHS 18.2: the 7th lord in the 12th, 6th or 8th, unless in own sign or exaltation. */
export const LORD_IN_DUSTHANA: Rule = {
  id: 'marriage.bhavesh.7th-lord-in-dusthana',
  version: 1,
  domain: 'marriage',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'afflicts',
  provenanceRef: draftRef('marriage.bhavesh.7th-lord-in-dusthana', 'BPHS', '18.2'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 7);
    if (isInsufficientLord(l)) return l;
    const h = facts.houseOf(frame, l.lord);
    if (h === undefined || !DUSTHANA.includes(h)) return [];
    if (DIGNIFIED.has(facts.planet(l.lord).dignity)) return []; // 'vinā svarkṣaṃ … tuṅgādikaṃ vinā'
    return single(
      LORD_IN_DUSTHANA,
      frame,
      [...l.refs, { path: `frames.${frame}.planetHouses.${l.lord}`, value: h }],
      [{ graha: l.lord, varga: 'D1' }],
    );
  },
};

/** BPHS 18.4 'śubhair yukto dṛṣṭo vā balasaṃyutaḥ': the 7th lord with benefics, and strong. */
export const LORD_WITH_BENEFIC: Rule = {
  id: 'marriage.bhavesh.7th-lord-with-benefic',
  version: 1,
  domain: 'marriage',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'supports',
  provenanceRef: draftRef('marriage.bhavesh.7th-lord-with-benefic', 'BPHS', '18.4'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 7);
    if (isInsufficientLord(l)) return l;
    const dignity = facts.planet(l.lord).dignity;
    if (!DIGNIFIED.has(dignity)) return []; // 'balasaṃyutaḥ', strength by dignity until M5
    const company = [
      ...new Set([...companyOf(facts, frame, l.lord), ...aspectorsOfLord(facts, frame, l.lord)]),
    ]
      .filter((g) => g !== l.lord && facts.nature(g) === 'benefic')
      .sort();
    if (company.length === 0) return [];
    const base: NonEmpty<BaseFact> = [
      { graha: l.lord, varga: 'D1' },
      ...company.map((g): BaseFact => ({ graha: g, varga: 'D1' })),
    ];
    return single(
      LORD_WITH_BENEFIC,
      frame,
      [
        ...l.refs,
        { path: `planets.${l.lord}.dignity`, value: dignity },
        ...company.map((g) => ({ path: `association.${l.lord}`, value: g })),
      ],
      base,
    );
  },
};

/**
 * BPHS 18.16 'tatpatau vāpi pāpagrahasamanvite': malefics join the 7th lord. Base facts [lord,
 * malefic], the lord first as the subject (section 2.2); version 1 listed the malefic only.
 */
export const LORD_WITH_MALEFIC: Rule = {
  id: 'marriage.bhavesh.7th-lord-with-malefic',
  version: 2,
  domain: 'marriage',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'afflicts',
  provenanceRef: draftRef('marriage.bhavesh.7th-lord-with-malefic', 'BPHS', '18.16', 2),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 7);
    if (isInsufficientLord(l)) return l;
    return companyOf(facts, frame, l.lord)
      .filter((g) => maleficTo(facts, g, l.lord))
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

/** BPHS 18.1 with 7.3a: the D9 7th lord in own sign or exaltation (by sign). */
export const D9_LORD_OWN_OR_EXALTED: Rule = {
  id: 'marriage.bhavesh.d9-7th-lord-own-or-exalted',
  version: 1,
  domain: 'marriage',
  family: 'bhavesh',
  frames: ['D9'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('marriage.bhavesh.d9-7th-lord-own-or-exalted', 'BPHS', '18.1'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 7);
    if (isInsufficientLord(l)) return l;
    const d = facts.dignityIn(frame, l.lord);
    if (d === undefined) return insufficient('FACT_NOT_COMPUTED', [`vargas.${frame}.signs`]);
    if (!DIGNIFIED.has(d)) return [];
    return single(
      D9_LORD_OWN_OR_EXALTED,
      frame,
      [...l.refs, { path: `dignity.${frame}.${l.lord}`, value: d }],
      [{ graha: l.lord, varga: vargaOf(frame) }],
    );
  },
};

// ------------------------------------------------------------------ karaka (Venus)

function venusDignity(rule: Rule, set: ReadonlySet<string>): Rule['evaluate'] {
  return (facts, frame) => {
    const d = facts.dignityIn(frame, 'Venus');
    if (d === undefined)
      return (
        frameMissing(facts, frame) ?? insufficient('FACT_NOT_COMPUTED', [`vargas.${frame}.signs`])
      );
    if (!set.has(d)) return [];
    return single(
      rule,
      frame,
      [{ path: `dignity.${frame}.Venus`, value: d }],
      [{ graha: 'Venus', varga: vargaOf(frame) }],
    );
  };
}

/** BJ 20.11 (complete / three-quarters / half) for Venus, the karaka of the 7th (BPHS 32.34). */
export const VENUS_DIGNIFIED: Rule = {
  id: 'marriage.karaka.venus-dignified',
  version: 1,
  domain: 'marriage',
  family: 'karaka',
  frames: ['lagna', 'D9'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('marriage.karaka.venus-dignified', 'BJ', '20.11'),
  evaluate: (facts, frame) => venusDignity(VENUS_DIGNIFIED, DIGNIFIED)(facts, frame),
};

/** BJ 20.11 ('little', 'fruitless'), BPHS 18.18 'kārako balahīnaḥ': Venus debilitated or in an enemy's sign. */
export const VENUS_DEBILITATED_OR_ENEMY: Rule = {
  id: 'marriage.karaka.venus-debilitated-or-enemy',
  version: 1,
  domain: 'marriage',
  family: 'karaka',
  frames: ['lagna', 'D9'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('marriage.karaka.venus-debilitated-or-enemy', 'BJ', '20.11'),
  evaluate: (facts, frame) => venusDignity(VENUS_DEBILITATED_OR_ENEMY, ILL_PLACED)(facts, frame),
};

/** BJ 20.11 'arkagaiḥ … niṣphalam': Venus combust; exception over venus-dignified. */
export const VENUS_COMBUST: Rule = {
  id: 'marriage.karaka.venus-combust',
  version: 1,
  domain: 'marriage',
  family: 'karaka',
  frames: ['lagna'],
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: 'marriage.karaka.venus-dignified@1',
  direction: 'afflicts',
  provenanceRef: draftRef('marriage.karaka.venus-combust', 'BJ', '20.11'),
  evaluate: (facts, frame) =>
    facts.planet('Venus').combust
      ? single(
          VENUS_COMBUST,
          frame,
          [{ path: 'planets.Venus.combust', value: true }],
          [{ graha: 'Venus', varga: 'D1' }],
        )
      : [],
};

function seventhFromVenus(rule: Rule, nature: 'benefic' | 'malefic'): Rule['evaluate'] {
  return (facts, frame) => {
    const target = (facts.planet('Venus').sign + 6) % 12;
    return (['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Saturn', 'Rahu', 'Ketu'] as const)
      .filter((g) => facts.planet(g).sign === target && facts.nature(g) === nature)
      .map((g) =>
        matchOf(
          rule,
          frame,
          [
            { path: 'karaka.Venus.house7.occupants', value: g },
            { path: `nature.${g}`, value: nature },
          ],
          [{ graha: g, varga: 'D1' }],
        ),
      );
  };
}

/** BPHS 32.23 'dārāḥ śukrāc ca saptame' with 11.14: a benefic in the 7th from Venus. */
export const BENEFIC_7TH_FROM_VENUS: Rule = {
  id: 'marriage.karaka.benefic-in-7th-from-venus',
  version: 1,
  domain: 'marriage',
  family: 'karaka',
  frames: ['lagna'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('marriage.karaka.benefic-in-7th-from-venus', 'BPHS', '32.23'),
  evaluate: (facts, frame) => seventhFromVenus(BENEFIC_7TH_FROM_VENUS, 'benefic')(facts, frame),
};

/** BPHS 32.23 with 18.16: a malefic in the 7th from Venus. */
export const MALEFIC_7TH_FROM_VENUS: Rule = {
  id: 'marriage.karaka.malefic-in-7th-from-venus',
  version: 1,
  domain: 'marriage',
  family: 'karaka',
  frames: ['lagna'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'afflicts',
  provenanceRef: draftRef('marriage.karaka.malefic-in-7th-from-venus', 'BPHS', '32.23'),
  evaluate: (facts, frame) => seventhFromVenus(MALEFIC_7TH_FROM_VENUS, 'malefic')(facts, frame),
};

// ------------------------------------------------------------------ yoga

/**
 * BPHS 18.18: Moon in the 7th, its lord in the 12th, the karaka devoid of strength. "Devoid of
 * strength" (balahīnaḥ) is read as Venus's Shadbala falling below its required minimum (M5),
 * as the strength family does; the pre-M5 dignity proxy (debilitated, an enemy's sign or
 * combust) is gone. The placements are checked first, so the rule is insufficient only when
 * both hold but Shadbala cannot be read: TIME_UNKNOWN without a birth time, FACT_NOT_COMPUTED
 * with a time but no strength facts (the shape of lordShadbala).
 */
export const MOON_7TH_LORD_12TH_WEAK_KARAKA: Rule = {
  id: 'marriage.yoga.moon-7th-lord-12th-weak-karaka',
  version: 1,
  domain: 'marriage',
  family: 'yoga',
  frames: ['lagna'],
  kind: 'combination',
  precedence: 'placement',
  direction: 'afflicts',
  provenanceRef: draftRef('marriage.yoga.moon-7th-lord-12th-weak-karaka', 'BPHS', '18.18'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 7);
    if (isInsufficientLord(l)) return l;
    if (facts.houseOf(frame, 'Moon') !== 7 || facts.houseOf(frame, l.lord) !== 12) return [];
    const sb = facts.shadbala('Venus');
    if (sb === undefined)
      return insufficient(facts.timeKnown ? 'FACT_NOT_COMPUTED' : 'TIME_UNKNOWN', [
        'strength.shadbala',
      ]);
    if (sb.meetsMinimum) return [];
    const base: Graha[] = ['Moon', l.lord, 'Venus'];
    return single(
      MOON_7TH_LORD_12TH_WEAK_KARAKA,
      frame,
      [
        { path: `frames.${frame}.planetHouses.Moon`, value: 7 },
        ...l.refs,
        { path: `frames.${frame}.planetHouses.${l.lord}`, value: 12 },
        { path: 'strength.shadbala.Venus.rupas', value: sb.rupas },
        { path: 'strength.shadbala.Venus.requiredRupas', value: sb.requiredRupas },
      ],
      [...new Set(base)].map((g): BaseFact => ({
        graha: g,
        varga: 'D1',
      })) as unknown as NonEmpty<BaseFact>,
    );
  },
};

// ------------------------------------------------------------------ neecha bhanga (PD 7.26)

/** PD 7.26: the 7th lord's debilitation cancelled; exception over 7th-lord-debilitated-or-enemy. */
export const LORD_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'marriage.bhavesh.7th-lord-neecha-bhanga',
  target: LORD_DEBILITATED_OR_ENEMY,
});

/** PD 7.26: Venus's debilitation cancelled; exception over karaka.venus-debilitated-or-enemy. */
export const VENUS_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'marriage.karaka.venus-neecha-bhanga',
  target: VENUS_DEBILITATED_OR_ENEMY,
});

export const MARRIAGE_RULES: readonly Rule[] = [
  BENEFIC_IN_7TH,
  BENEFIC_ASPECTS_7TH,
  LORD_IN_OR_ASPECTING_7TH,
  MALEFIC_IN_7TH,
  LORD_DEBILITATED_OR_ENEMY,
  LORD_NEECHA_BHANGA,
  LORD_COMBUST,
  LORD_IN_DUSTHANA,
  LORD_WITH_BENEFIC,
  LORD_WITH_MALEFIC,
  D9_LORD_OWN_OR_EXALTED,
  VENUS_DIGNIFIED,
  VENUS_DEBILITATED_OR_ENEMY,
  VENUS_NEECHA_BHANGA,
  VENUS_COMBUST,
  BENEFIC_7TH_FROM_VENUS,
  MALEFIC_7TH_FROM_VENUS,
  MOON_7TH_LORD_12TH_WEAK_KARAKA,
];
