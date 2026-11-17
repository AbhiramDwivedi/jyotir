/**
 * Career rules (M6a, decision-tables.md section 11): house 10 from the lagna, the Moon and the
 * D10; kārakas the Sun, Mercury, Jupiter and Saturn (PD 15.17, BPHS 32.34 and 70.2b for
 * Mercury). Each rule names its verse clause; the reading and interpretation are in
 * packages/predict/provenance/<id>@1.json. Every rule declares its `kind`; for every rule
 * except a combination the first base fact of a match is its subject.
 *
 * Jyotish decisions taken here (the spec is silent or ambiguous):
 * - The D10 input N (section 11.2) reads the dignity rules in the D10 frame: the 10th lord's
 *   (own-or-exalted, debilitated) and each kāraka's (dignified, debilitated-or-enemy), besides
 *   the two bhava rules. BPHS 7.3 'daśāṃśe mahat phalam' gives no D10 judging rules, so this
 *   is an interpretation (OQ-DT-16).
 * - Graha drishti in the D10 frame is counted between D10 signs with the profile's drishti
 *   kinds (BPHS 26.3-4), as the D1 aspects are.
 * - "Own" includes moolatrikona (BJ 20.11 grades moolatrikona above own), as personality does.
 */
import type { BaseFact, DignityState, Frame, Graha, NonEmpty, SignIndex } from '@jyotir/engine';
import { GRAHAS, NORTH_INDIAN_V1 } from '@jyotir/engine';
import type { FactsView, Rule } from '../../types.js';
import { insufficient } from '../../types.js';
import {
  DIGNIFIED,
  DUSTHANA,
  ILL_PLACED,
  KENDRA_TRIKONA,
  aspectRule,
  besideHasNature,
  companyOf,
  draftRef,
  frameMissing,
  isInsufficientLord,
  lordOf,
  lordShadbala,
  neechaBhangaException,
  occupantRule,
  occupantsOf,
  single,
  vargaOf,
} from '../common.js';
import { matchOf } from '../match.js';
import { CAREER_YOGA_RULES } from './yogas.js';

const OWN_OR_EXALTED = 'career.bhavesh.10th-lord-own-or-exalted@1';
const KARAKA_DIGNIFIED_ID = 'career.karaka.dignified@1';

/** The career kārakas: PD 15.17 (10th: jīva-bhānu-jña-mandāḥ); BPHS 32.34 and 70.2b for Mercury. */
export const CAREER_KARAKAS: readonly Graha[] = ['Sun', 'Mercury', 'Jupiter', 'Saturn'];

/** BPHS 24.109-113, 115, 117-119: the 10th lord in the 1st-5th, 7th, 9th-11th gives good results. */
const GOOD_HOUSES = [1, 2, 3, 4, 5, 7, 9, 10, 11] as const;

// ------------------------------------------------------------------ bhava

/** BPHS 11.14 'yo yo śubhair yuto … bhāvo': a benefic joins the 10th. */
export const BENEFIC_IN_10TH = occupantRule({
  id: 'career.bhava.benefic-in-10th',
  domain: 'career',
  house: 10,
  nature: 'benefic',
  direction: 'supports',
  frames: ['lagna', 'moon', 'D10'],
  ref: draftRef('career.bhava.benefic-in-10th', 'BPHS', '11.14'),
});

const BENEFIC_ASPECTS_D1 = aspectRule({
  id: 'career.bhava.benefic-aspects-10th',
  domain: 'career',
  house: 10,
  nature: 'benefic',
  direction: 'supports',
  frames: ['lagna', 'moon'],
  ref: draftRef('career.bhava.benefic-aspects-10th', 'BPHS', '11.14'),
});

/** Grahas casting graha drishti (BPHS 26.3-4) on the D10 10th, counted between D10 signs. */
function d10Aspectors(facts: FactsView): readonly Graha[] {
  const target = facts.houseSign('D10', 10);
  if (target === undefined) return [];
  return GRAHAS.filter((g) => {
    const s = facts.signIn('D10', g);
    return (
      s !== undefined &&
      NORTH_INDIAN_V1.grahaDrishti[g].some(
        (kind) => (((s + kind - 1) % 12) as SignIndex) === target,
      )
    );
  });
}

/** BPHS 11.14 'dṛṣṭo', 11.15 'tadīkṣaṇavaśāt': a benefic aspects the 10th. */
export const BENEFIC_ASPECTS_10TH: Rule = {
  ...BENEFIC_ASPECTS_D1,
  frames: ['lagna', 'moon', 'D10'],
  evaluate: (facts, frame) => {
    if (frame !== 'D10') return BENEFIC_ASPECTS_D1.evaluate(facts, frame);
    const missing = frameMissing(facts, frame);
    if (missing) return missing;
    return d10Aspectors(facts)
      .filter((g) => facts.nature(g) === 'benefic')
      .map((g) =>
        matchOf(
          BENEFIC_ASPECTS_10TH,
          frame,
          [
            { path: 'frames.D10.houses.10.aspectedBy', value: g },
            { path: `nature.${g}`, value: 'benefic' },
          ],
          [{ graha: g, varga: 'D10' }],
        ),
      );
  },
};

// ------------------------------------------------------------------ bhavesh

function dignityOfLord(
  rule: () => Rule,
  set: ReadonlySet<DignityState>,
): (facts: FactsView, frame: Frame) => ReturnType<Rule['evaluate']> {
  return (facts, frame) => {
    const l = lordOf(facts, frame, 10);
    if (isInsufficientLord(l)) return l;
    const d = facts.dignityIn(frame, l.lord);
    if (d === undefined) return insufficient('FACT_NOT_COMPUTED', [`vargas.${frame}.signs`]);
    if (!set.has(d)) return [];
    return single(
      rule(),
      frame,
      [...l.refs, { path: `dignity.${frame}.${l.lord}`, value: d }],
      [{ graha: l.lord, varga: vargaOf(frame) }],
    );
  };
}

/** BPHS 21.2 'sabale … svocce svāṃśe svarāśige', 21.14: the 10th lord in own sign or exalted. */
export const LORD_OWN_OR_EXALTED: Rule = {
  id: 'career.bhavesh.10th-lord-own-or-exalted',
  version: 1,
  domain: 'career',
  family: 'bhavesh',
  frames: ['lagna', 'moon', 'D10'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('career.bhavesh.10th-lord-own-or-exalted', 'BPHS', '21.2'),
  evaluate: (facts, frame) => dignityOfLord(() => LORD_OWN_OR_EXALTED, DIGNIFIED)(facts, frame),
};

const DEBILITATED: ReadonlySet<DignityState> = new Set(['debilitated']);

/** BPHS 21.3a 'karmādhipo balonaś cet', read as debilitation (owner O3: no enemy-sign proxy). */
export const LORD_DEBILITATED: Rule = {
  id: 'career.bhavesh.10th-lord-debilitated',
  version: 1,
  domain: 'career',
  family: 'bhavesh',
  frames: ['lagna', 'moon', 'D10'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('career.bhavesh.10th-lord-debilitated', 'BPHS', '21.3'),
  evaluate: (facts, frame) => dignityOfLord(() => LORD_DEBILITATED, DEBILITATED)(facts, frame),
};

/** BPHS 21.3a read with combustion as loss of strength (editorial); exception over own-or-exalted. */
export const LORD_COMBUST: Rule = {
  id: 'career.bhavesh.10th-lord-combust',
  version: 1,
  domain: 'career',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: OWN_OR_EXALTED,
  direction: 'afflicts',
  provenanceRef: draftRef('career.bhavesh.10th-lord-combust', 'BPHS', '21.3'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 10);
    if (isInsufficientLord(l)) return l;
    if (!facts.planet(l.lord).combust) return [];
    return single(
      LORD_COMBUST,
      frame,
      [...l.refs, { path: `planets.${l.lord}.combust`, value: true }],
      [
        { graha: l.lord, varga: 'D1' },
        { graha: 'Sun', varga: 'D1' },
      ],
    );
  },
};

function lordInHouses(rule: () => Rule, houses: readonly number[]): Rule['evaluate'] {
  return (facts, frame) => {
    const l = lordOf(facts, frame, 10);
    if (isInsufficientLord(l)) return l;
    const h = facts.houseOf(frame, l.lord);
    if (h === undefined || !houses.includes(h)) return [];
    return single(
      rule(),
      frame,
      [...l.refs, { path: `frames.${frame}.planetHouses.${l.lord}`, value: h }],
      [{ graha: l.lord, varga: 'D1' }],
    );
  };
}

/** BPHS 24.109-113, 115, 117-119 (and 21.14): the 10th lord in a good house of ch. 24. */
export const LORD_IN_GOOD_HOUSE: Rule = {
  id: 'career.bhavesh.10th-lord-in-good-house',
  version: 1,
  domain: 'career',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('career.bhavesh.10th-lord-in-good-house', 'BPHS', '24.109'),
  evaluate: (facts, frame) => lordInHouses(() => LORD_IN_GOOD_HOUSE, GOOD_HOUSES)(facts, frame),
};

/** BPHS 24.114, 116, 120 (and 21.4 'anyathā'): the 10th lord in the 6th, 8th or 12th. */
export const LORD_IN_DUSTHANA: Rule = {
  id: 'career.bhavesh.10th-lord-in-dusthana',
  version: 1,
  domain: 'career',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'afflicts',
  provenanceRef: draftRef('career.bhavesh.10th-lord-in-dusthana', 'BPHS', '24.114'),
  evaluate: (facts, frame) => lordInHouses(() => LORD_IN_DUSTHANA, DUSTHANA)(facts, frame),
};

function lordWith(rule: () => Rule, nature: 'benefic' | 'malefic'): Rule['evaluate'] {
  return (facts, frame) => {
    const l = lordOf(facts, frame, 10);
    if (isInsufficientLord(l)) return l;
    return companyOf(facts, frame, l.lord)
      .filter((g) => besideHasNature(facts, g, l.lord, nature))
      .map((g) =>
        matchOf(
          rule(),
          frame,
          [...l.refs, { path: `association.${l.lord}`, value: g }],
          [
            { graha: l.lord, varga: 'D1' },
            { graha: g, varga: 'D1' },
          ],
        ),
      );
  };
}

/** BPHS 21.4 'karmeśe śubhasaṃyukte': the 10th lord in the same sign as a benefic. */
export const LORD_WITH_BENEFIC: Rule = {
  id: 'career.bhavesh.10th-lord-with-benefic',
  version: 1,
  domain: 'career',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'supports',
  provenanceRef: draftRef('career.bhavesh.10th-lord-with-benefic', 'BPHS', '21.4'),
  evaluate: (facts, frame) => lordWith(() => LORD_WITH_BENEFIC, 'benefic')(facts, frame),
};

/** BPHS 21.4 'anyathā': the 10th lord in the same sign as a malefic. */
export const LORD_WITH_MALEFIC: Rule = {
  id: 'career.bhavesh.10th-lord-with-malefic',
  version: 1,
  domain: 'career',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'afflicts',
  provenanceRef: draftRef('career.bhavesh.10th-lord-with-malefic', 'BPHS', '21.4'),
  evaluate: (facts, frame) => lordWith(() => LORD_WITH_MALEFIC, 'malefic')(facts, frame),
};

// ------------------------------------------------------------------ yoga

const baseOf = (gs: readonly Graha[]): NonEmpty<BaseFact> =>
  [...new Set(gs)].map((g): BaseFact => ({
    graha: g,
    varga: 'D1',
  })) as unknown as NonEmpty<BaseFact>;

/** BPHS 21.18: the 10th lord debilitated, a malefic in the 10th and a malefic in the 7th (10th from the 10th). */
export const DEBILITATED_MALEFICS_IN_10TH_AND_7TH: Rule = {
  id: 'career.yoga.10th-lord-debilitated-malefics-in-10th-and-7th',
  version: 1,
  domain: 'career',
  family: 'yoga',
  frames: ['lagna', 'moon'],
  kind: 'combination',
  precedence: 'dignity', // editorial: the verse includes a debilitation (section 11.2)
  direction: 'afflicts',
  provenanceRef: draftRef(
    'career.yoga.10th-lord-debilitated-malefics-in-10th-and-7th',
    'BPHS',
    '21.18',
  ),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 10);
    if (isInsufficientLord(l)) return l;
    if (facts.dignityIn(frame, l.lord) !== 'debilitated') return [];
    const in10 = occupantsOf(facts, frame, 10).filter((g) => facts.nature(g) === 'malefic');
    const in7 = occupantsOf(facts, frame, 7).filter((g) => facts.nature(g) === 'malefic');
    if (in10.length === 0 || in7.length === 0) return [];
    return single(
      DEBILITATED_MALEFICS_IN_10TH_AND_7TH,
      frame,
      [
        ...l.refs,
        { path: `dignity.${frame}.${l.lord}`, value: 'debilitated' },
        ...in10.map((g) => ({ path: `frames.${frame}.houses.10.occupants`, value: g })),
        ...in7.map((g) => ({ path: `frames.${frame}.houses.7.occupants`, value: g })),
      ],
      baseOf([l.lord, ...in10, ...in7]),
    );
  },
};

/** The 10th and lagna lords when they are two grahas (Virgo and Pisces: one graha, no yoga). */
function twoLords(facts: FactsView, frame: Frame): { ten: Graha; lagna: Graha } | undefined {
  const ten = facts.houseLord(frame, 10);
  const lagna = facts.houseLord(frame, 1);
  if (ten === undefined || lagna === undefined || ten === lagna) return undefined;
  return { ten, lagna };
}

/** BPHS 48.17b-18a with 21.22: the 10th lord in the lagna sign and the lagna lord in the 10th. */
export const LORDS_EXCHANGE: Rule = {
  id: 'career.yoga.10th-and-lagna-lords-exchange',
  version: 1,
  domain: 'career',
  family: 'yoga',
  frames: ['lagna'],
  kind: 'combination',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('career.yoga.10th-and-lagna-lords-exchange', 'BPHS', '48.17b-18a'),
  evaluate: (facts, frame) => {
    const missing = frameMissing(facts, frame);
    if (missing) return missing;
    const t = twoLords(facts, frame);
    if (!t) return [];
    if (facts.houseOf(frame, t.ten) !== 1 || facts.houseOf(frame, t.lagna) !== 10) return [];
    return single(
      LORDS_EXCHANGE,
      frame,
      [
        { path: `frames.${frame}.houses.10.lord`, value: t.ten },
        { path: `frames.${frame}.houses.1.lord`, value: t.lagna },
        { path: `frames.${frame}.planetHouses.${t.ten}`, value: 1 },
        { path: `frames.${frame}.planetHouses.${t.lagna}`, value: 10 },
      ],
      baseOf([t.ten, t.lagna]),
    );
  },
};

/** BPHS 21.15: the 10th lord in the lagna with the lagna lord, and the Moon in a kendra or trikona. */
export const LORD_WITH_LAGNA_LORD_IN_LAGNA: Rule = {
  id: 'career.yoga.10th-lord-with-lagna-lord-in-lagna',
  version: 1,
  domain: 'career',
  family: 'yoga',
  frames: ['lagna'],
  kind: 'combination',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('career.yoga.10th-lord-with-lagna-lord-in-lagna', 'BPHS', '21.15'),
  evaluate: (facts, frame) => {
    const missing = frameMissing(facts, frame);
    if (missing) return missing;
    const t = twoLords(facts, frame);
    if (!t) return [];
    const moonHouse = facts.houseOf(frame, 'Moon');
    if (
      facts.houseOf(frame, t.ten) !== 1 ||
      facts.houseOf(frame, t.lagna) !== 1 ||
      moonHouse === undefined ||
      !KENDRA_TRIKONA.includes(moonHouse)
    )
      return [];
    return single(
      LORD_WITH_LAGNA_LORD_IN_LAGNA,
      frame,
      [
        { path: `frames.${frame}.houses.10.lord`, value: t.ten },
        { path: `frames.${frame}.houses.1.lord`, value: t.lagna },
        { path: `frames.${frame}.planetHouses.${t.ten}`, value: 1 },
        { path: `frames.${frame}.planetHouses.${t.lagna}`, value: 1 },
        { path: `frames.${frame}.planetHouses.Moon`, value: moonHouse },
      ],
      baseOf([t.ten, t.lagna, 'Moon']),
    );
  },
};

// ------------------------------------------------------------------ karaka (per κ)

function karakaDignity(rule: () => Rule, set: ReadonlySet<DignityState>): Rule['evaluate'] {
  return (facts, frame) => {
    const out = [];
    for (const g of CAREER_KARAKAS) {
      const d = facts.dignityIn(frame, g);
      if (d === undefined)
        return (
          frameMissing(facts, frame) ?? insufficient('FACT_NOT_COMPUTED', [`vargas.${frame}.signs`])
        );
      if (set.has(d))
        out.push(
          matchOf(
            rule(),
            frame,
            [{ path: `dignity.${frame}.${g}`, value: d }],
            [{ graha: g, varga: vargaOf(frame) }],
          ),
        );
    }
    return out;
  };
}

/** PD 15.17 with BJ 20.11 (complete / three-quarters / half): a kāraka in own sign or exalted. */
export const KARAKA_DIGNIFIED: Rule = {
  id: 'career.karaka.dignified',
  version: 1,
  domain: 'career',
  family: 'karaka',
  frames: ['lagna', 'moon', 'D10'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('career.karaka.dignified', 'BJ', '20.11'),
  evaluate: (facts, frame) => karakaDignity(() => KARAKA_DIGNIFIED, DIGNIFIED)(facts, frame),
};

/** BPHS 11.15-16 read as pīḍita (editorial), BJ 20.11: a kāraka debilitated or in an enemy's sign. */
export const KARAKA_DEBILITATED_OR_ENEMY: Rule = {
  id: 'career.karaka.debilitated-or-enemy',
  version: 1,
  domain: 'career',
  family: 'karaka',
  frames: ['lagna', 'moon', 'D10'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('career.karaka.debilitated-or-enemy', 'BPHS', '11.16'),
  evaluate: (facts, frame) =>
    karakaDignity(() => KARAKA_DEBILITATED_OR_ENEMY, ILL_PLACED)(facts, frame),
};

/** Combustion of a kāraka (section 2 encoding); not the Sun (OQ-DT-11 for Mercury). Exception over dignified. */
export const KARAKA_COMBUST: Rule = {
  id: 'career.karaka.combust',
  version: 1,
  domain: 'career',
  family: 'karaka',
  frames: ['lagna', 'moon'],
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: KARAKA_DIGNIFIED_ID,
  direction: 'afflicts',
  provenanceRef: draftRef('career.karaka.combust', 'BJ', '20.11'),
  evaluate: (facts, frame) =>
    CAREER_KARAKAS.filter((g) => g !== 'Sun' && facts.planet(g).combust).map((g) =>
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

function karakaWith(rule: () => Rule, nature: 'benefic' | 'malefic'): Rule['evaluate'] {
  return (facts, frame) =>
    CAREER_KARAKAS.flatMap((k) =>
      companyOf(facts, frame, k)
        .filter((g) => besideHasNature(facts, g, k, nature))
        .map((g) =>
          matchOf(
            rule(),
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

/** BPHS 11.14: a kāraka in the same sign as a benefic. */
export const KARAKA_WITH_BENEFIC: Rule = {
  id: 'career.karaka.with-benefic',
  version: 1,
  domain: 'career',
  family: 'karaka',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'supports',
  provenanceRef: draftRef('career.karaka.with-benefic', 'BPHS', '11.14'),
  evaluate: (facts, frame) => karakaWith(() => KARAKA_WITH_BENEFIC, 'benefic')(facts, frame),
};

/** BPHS 11.15-16; BJ 2.5b (Mercury joined with malefics counts as one): a kāraka with a malefic. */
export const KARAKA_WITH_MALEFIC: Rule = {
  id: 'career.karaka.with-malefic',
  version: 1,
  domain: 'career',
  family: 'karaka',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'afflicts',
  provenanceRef: draftRef('career.karaka.with-malefic', 'BPHS', '11.16'),
  evaluate: (facts, frame) => karakaWith(() => KARAKA_WITH_MALEFIC, 'malefic')(facts, frame),
};

// ------------------------------------------------------------------ strength (M5)

function strengthRule(
  id: string,
  direction: 'supports' | 'afflicts',
  loc: string,
  self: () => Rule,
): Rule {
  return {
    id,
    version: 1,
    domain: 'career',
    family: 'strength',
    frames: ['lagna', 'moon'],
    kind: 'dignity',
    precedence: 'dignity',
    direction,
    provenanceRef: draftRef(id, 'BPHS', loc),
    evaluate: (facts, frame) => lordShadbala(self, 10, direction === 'supports')(facts, frame),
  };
}

/** BPHS 21.2 'sabale': the 10th lord strong, at or above its Shadbala minimum. */
export const LORD_STRONG: Rule = strengthRule(
  'career.strength.10th-lord-strong',
  'supports',
  '21.2',
  () => LORD_STRONG,
);
/** BPHS 21.3a 'balona': the 10th lord weak, below its Shadbala minimum. */
export const LORD_WEAK: Rule = strengthRule(
  'career.strength.10th-lord-weak',
  'afflicts',
  '21.3',
  () => LORD_WEAK,
);

// ------------------------------------------------------------------ neecha bhanga (PD 7.26)

/** PD 7.26: the 10th lord's debilitation cancelled; exception that modifies 10th-lord-debilitated. */
export const LORD_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'career.bhavesh.10th-lord-neecha-bhanga',
  target: LORD_DEBILITATED,
});

/** PD 7.26: the debilitated 10th lord of BPHS 21.18 cancelled; exception over that yoga. */
export const DEBILITATED_MALEFICS_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'career.yoga.10th-lord-debilitated-malefics-neecha-bhanga',
  target: DEBILITATED_MALEFICS_IN_10TH_AND_7TH,
});

/** PD 7.26: a kāraka's debilitation cancelled; exception over karaka.debilitated-or-enemy. */
export const KARAKA_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'career.karaka.neecha-bhanga',
  target: KARAKA_DEBILITATED_OR_ENEMY,
});

export const CAREER_RULES: readonly Rule[] = [
  BENEFIC_IN_10TH,
  BENEFIC_ASPECTS_10TH,
  LORD_OWN_OR_EXALTED,
  LORD_DEBILITATED,
  LORD_NEECHA_BHANGA,
  LORD_COMBUST,
  LORD_IN_GOOD_HOUSE,
  LORD_IN_DUSTHANA,
  LORD_WITH_BENEFIC,
  LORD_WITH_MALEFIC,
  DEBILITATED_MALEFICS_IN_10TH_AND_7TH,
  DEBILITATED_MALEFICS_NEECHA_BHANGA,
  LORDS_EXCHANGE,
  LORD_WITH_LAGNA_LORD_IN_LAGNA,
  KARAKA_DIGNIFIED,
  KARAKA_DEBILITATED_OR_ENEMY,
  KARAKA_NEECHA_BHANGA,
  KARAKA_COMBUST,
  KARAKA_WITH_BENEFIC,
  KARAKA_WITH_MALEFIC,
  LORD_STRONG,
  LORD_WEAK,
  ...CAREER_YOGA_RULES,
];
