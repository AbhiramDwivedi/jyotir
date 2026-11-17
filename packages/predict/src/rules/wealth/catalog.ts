/**
 * Wealth rules (M6a), the 2nd house (BPHS 11.3) and the 11th (BPHS 11.12) from the lagna and
 * from the Moon, kāraka Jupiter (BPHS 32.34, 70.3a). decision-tables.md section 12. Each rule
 * names its verse clause; the reading is in packages/predict/provenance/<id>@1.json.
 *
 * Two-house shape (section 2.3): the bhava and bhavesh rules carry `house` (2 or 11), so the
 * table's B2, L2, B11 and L11 inputs read their own rules. Every non-combination rule follows the
 * subject convention: the FIRST base fact is the subject (the lord, the kāraka, the occupant or
 * aspecting graha); an association rule lists [subject, associate].
 *
 * Jyotish decisions (recorded here and in the provenance records):
 * - 'with' in the 2nd-lord association rules is the same D1 sign or graha drishti (13.5 'yute
 *   dṛṣṭe', 13.6 'yuktau vā dṛṣṭau'); the 11th lord in a trika with a malefic is conjunction only
 *   (22.11 'samanvite').
 * - Own sign includes moolatrikona (as the marriage rules). The 11th lord's debilitation has no
 *   enemy-sign proxy (owner O3, 22.11 'nīcabhe').
 * - 13.2a ('trikastho dhanahānikṛt') has no dignity exception, unlike 18.2 for the 7th lord.
 */
import type { BaseFact, FactRef, Graha, HouseNumber, NonEmpty } from '@jyotir/engine';
import type { FactsView, Rule } from '../../types.js';
import { insufficient } from '../../types.js';
import {
  DIGNIFIED,
  DUSTHANA,
  ILL_PLACED,
  KENDRA_TRIKONA,
  aspectRule,
  aspectorsOfLord,
  besideHasNature,
  companyOf,
  draftRef,
  frameMissing,
  isInsufficientLord,
  lordOf,
  maleficTo,
  neechaBhangaException,
  occupantRule,
} from '../common.js';
import { matchOf } from '../match.js';
import { yogaRule } from '../yoga-finding.js';
import type { YogaId } from '../../yogas/types.js';

const FRAMES = ['lagna', 'moon'] as const;

/** An occupantRule or aspectRule feeding the input of `house`. */
const at = (house: HouseNumber, rule: Rule): Rule => ({ ...rule, house });

// ------------------------------------------------------------------ bhava (B2, B11)

/** BPHS 13.2b 'dhanadaś ca dhane saumyaḥ': a benefic in the 2nd gives wealth. */
export const BENEFIC_IN_2ND = at(
  2,
  occupantRule({
    id: 'wealth.bhava.benefic-in-2nd',
    domain: 'wealth',
    house: 2,
    nature: 'benefic',
    direction: 'supports',
    frames: FRAMES,
    ref: draftRef('wealth.bhava.benefic-in-2nd', 'BPHS', '13.1-2'),
  }),
);

/** BPHS 13.2b 'pāpo dhanavināśakṛt', softened: a malefic in the 2nd. */
export const MALEFIC_IN_2ND = at(
  2,
  occupantRule({
    id: 'wealth.bhava.malefic-in-2nd',
    domain: 'wealth',
    house: 2,
    nature: 'malefic',
    direction: 'afflicts',
    frames: FRAMES,
    ref: draftRef('wealth.bhava.malefic-in-2nd', 'BPHS', '13.1-2'),
  }),
);

/** BPHS 11.14 'dṛṣṭo': a benefic aspects the 2nd. */
export const BENEFIC_ASPECTS_2ND = at(
  2,
  aspectRule({
    id: 'wealth.bhava.benefic-aspects-2nd',
    domain: 'wealth',
    house: 2,
    nature: 'benefic',
    direction: 'supports',
    frames: FRAMES,
    ref: draftRef('wealth.bhava.benefic-aspects-2nd', 'BPHS', '11.14'),
  }),
);

/** BPHS 11.14 'yo yo śubhair yuto': a benefic joins the 11th. */
export const BENEFIC_IN_11TH = at(
  11,
  occupantRule({
    id: 'wealth.bhava.benefic-in-11th',
    domain: 'wealth',
    house: 11,
    nature: 'benefic',
    direction: 'supports',
    frames: FRAMES,
    ref: draftRef('wealth.bhava.benefic-in-11th', 'BPHS', '11.14'),
  }),
);

/** BPHS 11.14 'dṛṣṭo': a benefic aspects the 11th. */
export const BENEFIC_ASPECTS_11TH = at(
  11,
  aspectRule({
    id: 'wealth.bhava.benefic-aspects-11th',
    domain: 'wealth',
    house: 11,
    nature: 'benefic',
    direction: 'supports',
    frames: FRAMES,
    ref: draftRef('wealth.bhava.benefic-aspects-11th', 'BPHS', '11.14'),
  }),
);

// ------------------------------------------------------------------ shared builders

const d1 = (g: Graha): BaseFact => ({ graha: g, varga: 'D1' });

interface Fired {
  readonly facts: readonly FactRef[];
  readonly base: NonEmpty<BaseFact>;
}
type Fires = (
  facts: FactsView,
  frame: Parameters<Rule['evaluate']>[1],
  g: Graha,
) => Fired | undefined;

interface RuleSpec {
  readonly id: string;
  readonly family: 'bhavesh' | 'karaka';
  readonly house?: HouseNumber;
  readonly kind: 'dignity' | 'combustion' | 'placement';
  readonly precedence: 'dignity' | 'placement' | 'exception';
  readonly exceptionOf?: string;
  readonly direction: 'supports' | 'afflicts';
  readonly verse: string;
  readonly fires: Fires;
}

/** A single-subject rule: the lord of `house` (bhavesh) or Jupiter (karaka) fires or not. */
function subjectRule(s: RuleSpec): Rule {
  const prec =
    s.precedence === 'exception'
      ? { precedence: 'exception' as const, exceptionOf: s.exceptionOf ?? '' }
      : { precedence: s.precedence };
  const rule: Rule = {
    id: s.id,
    version: 1,
    domain: 'wealth',
    family: s.family,
    ...(s.house !== undefined ? { house: s.house } : { karaka: 'Jupiter' as const }),
    frames: FRAMES,
    kind: s.kind,
    ...prec,
    direction: s.direction,
    provenanceRef: draftRef(s.id, 'BPHS', s.verse),
    evaluate: (facts, frame) => {
      if (s.house === undefined) {
        // Jupiter's dignity and combustion need no lagna, so the kāraka is judged with an
        // unknown birth time too (as marriage's Venus).
        if (facts.dignityIn(frame, 'Jupiter') === undefined)
          return (
            frameMissing(facts, frame) ??
            insufficient('FACT_NOT_COMPUTED', [`vargas.${frame}.signs`])
          );
        const r = s.fires(facts, frame, 'Jupiter');
        return r ? [matchOf(rule, frame, r.facts, r.base)] : [];
      }
      const l = lordOf(facts, frame, s.house);
      if (isInsufficientLord(l)) return l;
      const r = s.fires(facts, frame, l.lord);
      return r ? [matchOf(rule, frame, [...l.refs, ...r.facts], r.base)] : [];
    },
  };
  return rule;
}

const dignityFires =
  (set: ReadonlySet<string>): Fires =>
  (facts, _frame, g) => {
    const dignity = facts.planet(g).dignity;
    return set.has(dignity)
      ? { facts: [{ path: `planets.${g}.dignity`, value: dignity }], base: [d1(g)] }
      : undefined;
  };

/** The subject and the Sun, as the spec lists the base facts of a combustion rule. */
const combustFires: Fires = (facts, _frame, g) =>
  facts.planet(g).combust
    ? { facts: [{ path: `planets.${g}.combust`, value: true }], base: [d1(g), d1('Sun')] }
    : undefined;

const inHouses =
  (houses: readonly HouseNumber[]): Fires =>
  (facts, frame, g) => {
    const h = facts.houseOf(frame, g);
    return h !== undefined && houses.includes(h)
      ? { facts: [{ path: `frames.${frame}.planetHouses.${g}`, value: h }], base: [d1(g)] }
      : undefined;
  };

/** 'with' = the same D1 sign or graha drishti (13.5, 13.6): one match per associate of `nature`. */
function withRule(o: {
  readonly slug: string;
  readonly nature: 'benefic' | 'malefic';
  readonly direction: 'supports' | 'afflicts';
  readonly verse: string;
}): Rule {
  const id = `wealth.bhavesh.${o.slug}`;
  const rule: Rule = {
    id,
    version: 1,
    domain: 'wealth',
    family: 'bhavesh',
    house: 2,
    frames: FRAMES,
    kind: 'association',
    precedence: 'aspect',
    direction: o.direction,
    provenanceRef: draftRef(id, 'BPHS', o.verse),
    evaluate: (facts, frame) => {
      const l = lordOf(facts, frame, 2);
      if (isInsufficientLord(l)) return l;
      const company = [
        ...new Set([...companyOf(facts, frame, l.lord), ...aspectorsOfLord(facts, frame, l.lord)]),
      ]
        .filter((g) => g !== l.lord && besideHasNature(facts, g, l.lord, o.nature))
        .sort();
      return company.map((g) =>
        matchOf(
          rule,
          frame,
          [...l.refs, { path: `association.${l.lord}`, value: g }],
          [d1(l.lord), d1(g)],
        ),
      );
    },
  };
  return rule;
}

const IN_2ND_KENDRA_KONA: readonly HouseNumber[] = [2, ...KENDRA_TRIKONA];
const IN_11TH_KENDRA_TRIKONA: readonly HouseNumber[] = [11, ...KENDRA_TRIKONA];

// ------------------------------------------------------------------ bhavesh: the 2nd lord (L2)

const L2_OWN = 'wealth.bhavesh.2nd-lord-own-or-exalted@1';
const L11_OWN = 'wealth.bhavesh.11th-lord-own-or-exalted@1';
const K_DIGNIFIED = 'wealth.karaka.jupiter-dignified@1';

/** BPHS 13.10 'svabhoccasthe dhanādhīśe': the 2nd lord in its own or exaltation sign. */
export const L2_OWN_OR_EXALTED = subjectRule({
  id: 'wealth.bhavesh.2nd-lord-own-or-exalted',
  family: 'bhavesh',
  house: 2,
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  verse: '13.10',
  fires: dignityFires(DIGNIFIED),
});

/** BPHS 11.15-16 read as pīḍita (editorial): the 2nd lord debilitated or in an enemy's sign. */
export const L2_DEBILITATED_OR_ENEMY = subjectRule({
  id: 'wealth.bhavesh.2nd-lord-debilitated-or-enemy',
  family: 'bhavesh',
  house: 2,
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  verse: '11.16',
  fires: dignityFires(ILL_PLACED),
});

/** BPHS 11.16 (the section 2 encoding): the 2nd lord combust; exception over own-or-exalted. */
export const L2_COMBUST = subjectRule({
  id: 'wealth.bhavesh.2nd-lord-combust',
  family: 'bhavesh',
  house: 2,
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: L2_OWN,
  direction: 'afflicts',
  verse: '11.16',
  fires: combustFires,
});

/** BPHS 13.1b 'dhanabhāvastha, kendrakoṇagata'; 24.14a, 24.16a: the 2nd lord in the 2nd, a kendra or koṇa. */
export const L2_IN_2ND_KENDRA_OR_KONA = subjectRule({
  id: 'wealth.bhavesh.2nd-lord-in-2nd-kendra-or-kona',
  family: 'bhavesh',
  house: 2,
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  verse: '13.1-2',
  fires: inHouses(IN_2ND_KENDRA_KONA),
});

/** BPHS 13.4 'dhaneśe lābhabhāvasthe', 22.9, 24.23: the 2nd lord in the 11th (read as an alternative, editorial). */
export const L2_IN_11TH = subjectRule({
  id: 'wealth.bhavesh.2nd-lord-in-11th',
  family: 'bhavesh',
  house: 2,
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  verse: '13.4',
  fires: inHouses([11]),
});

/** BPHS 13.2a 'trikastho dhanahānikṛt', 24.24a, softened: the 2nd lord in the 6th, 8th or 12th (no dignity exception). */
export const L2_IN_TRIKA = subjectRule({
  id: 'wealth.bhavesh.2nd-lord-in-trika',
  family: 'bhavesh',
  house: 2,
  kind: 'placement',
  precedence: 'placement',
  direction: 'afflicts',
  verse: '13.1-2',
  fires: inHouses(DUSTHANA),
});

/** BPHS 13.5 by analogy (editorial, owner O11): the 2nd lord with any benefic (joined or aspected). */
export const L2_WITH_BENEFIC = withRule({
  slug: '2nd-lord-with-benefic',
  nature: 'benefic',
  direction: 'supports',
  verse: '13.5',
});

/** BPHS 13.6b, single lord (editorial), softened: the 2nd lord with a malefic (joined or aspected). */
export const L2_WITH_MALEFIC = withRule({
  slug: '2nd-lord-with-malefic',
  nature: 'malefic',
  direction: 'afflicts',
  verse: '13.6',
});

// ------------------------------------------------------------------ bhavesh: the 11th lord (L11)

/** BPHS 22.2b (exalted); own sign by analogy with 13.10 (editorial): the 11th lord in own sign or exalted. */
export const L11_OWN_OR_EXALTED = subjectRule({
  id: 'wealth.bhavesh.11th-lord-own-or-exalted',
  family: 'bhavesh',
  house: 11,
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  verse: '22.2',
  fires: dignityFires(DIGNIFIED),
});

/** BPHS 22.11 'nīcabhe': the 11th lord debilitated; no enemy-sign proxy (owner O3). */
export const L11_DEBILITATED = subjectRule({
  id: 'wealth.bhavesh.11th-lord-debilitated',
  family: 'bhavesh',
  house: 11,
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  verse: '22.11',
  fires: dignityFires(new Set(['debilitated'])),
});

/** BPHS 22.11 'aste': the 11th lord combust; exception over own-or-exalted. */
export const L11_COMBUST = subjectRule({
  id: 'wealth.bhavesh.11th-lord-combust',
  family: 'bhavesh',
  house: 11,
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: L11_OWN,
  direction: 'afflicts',
  verse: '22.11',
  fires: combustFires,
});

/** BPHS 22.2a, 24.121, 24.131: the 11th lord in the 11th, a kendra or a trikoṇa. */
export const L11_IN_11TH_KENDRA_OR_TRIKONA = subjectRule({
  id: 'wealth.bhavesh.11th-lord-in-11th-kendra-or-trikona',
  family: 'bhavesh',
  house: 11,
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  verse: '22.2',
  fires: inHouses(IN_11TH_KENDRA_TRIKONA),
});

/** BPHS 13.4 'lābheśe vā dhanaṃ gate', 22.9, 24.122: the 11th lord in the 2nd. */
export const L11_IN_2ND = subjectRule({
  id: 'wealth.bhavesh.11th-lord-in-2nd',
  family: 'bhavesh',
  house: 11,
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  verse: '13.4',
  fires: inHouses([2]),
});

/** BPHS 22.11 'trike pāpasamanvite', softened: the 11th lord in the 6th, 8th or 12th with a malefic (joined). */
export const L11_IN_TRIKA_WITH_MALEFIC: Rule = {
  id: 'wealth.bhavesh.11th-lord-in-trika-with-malefic',
  version: 1,
  domain: 'wealth',
  family: 'bhavesh',
  house: 11,
  frames: FRAMES,
  kind: 'placement',
  precedence: 'placement',
  direction: 'afflicts',
  provenanceRef: draftRef('wealth.bhavesh.11th-lord-in-trika-with-malefic', 'BPHS', '22.11'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 11);
    if (isInsufficientLord(l)) return l;
    const h = facts.houseOf(frame, l.lord);
    if (h === undefined || !DUSTHANA.includes(h)) return [];
    return companyOf(facts, frame, l.lord)
      .filter((g) => maleficTo(facts, g, l.lord))
      .map((g) =>
        matchOf(
          L11_IN_TRIKA_WITH_MALEFIC,
          frame,
          [
            ...l.refs,
            { path: `frames.${frame}.planetHouses.${l.lord}`, value: h },
            { path: `association.${l.lord}`, value: g },
          ],
          [d1(l.lord), d1(g)],
        ),
      );
  },
};

// ------------------------------------------------------------------ karaka (Jupiter)

/** BPHS 32.34, 70.3a with BJ 20.11: Jupiter, the kāraka of the 2nd and 11th, in own sign, moolatrikona or exaltation. */
export const JUPITER_DIGNIFIED = subjectRule({
  id: 'wealth.karaka.jupiter-dignified',
  family: 'karaka',
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  verse: '32.34',
  fires: dignityFires(DIGNIFIED),
});

/** BPHS 11.15-16 (editorial): Jupiter debilitated or in an enemy's sign. */
export const JUPITER_DEBILITATED_OR_ENEMY = subjectRule({
  id: 'wealth.karaka.jupiter-debilitated-or-enemy',
  family: 'karaka',
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  verse: '11.16',
  fires: dignityFires(ILL_PLACED),
});

/** The section 2 encoding: Jupiter combust; exception over jupiter-dignified. */
export const JUPITER_COMBUST = subjectRule({
  id: 'wealth.karaka.jupiter-combust',
  family: 'karaka',
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: K_DIGNIFIED,
  direction: 'afflicts',
  verse: '32.34',
  fires: combustFires,
});

// ------------------------------------------------------------------ neecha bhanga (PD 7.26)

/** PD 7.26: the 2nd lord's debilitation cancelled; exception over 2nd-lord-debilitated-or-enemy. */
export const L2_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'wealth.bhavesh.2nd-lord-neecha-bhanga',
  target: L2_DEBILITATED_OR_ENEMY,
});

/** PD 7.26: the 11th lord's debilitation cancelled; exception over 11th-lord-debilitated. */
export const L11_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'wealth.bhavesh.11th-lord-neecha-bhanga',
  target: L11_DEBILITATED,
});

/** PD 7.26: Jupiter's debilitation cancelled; exception over karaka.jupiter-debilitated-or-enemy. */
export const JUPITER_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'wealth.karaka.jupiter-neecha-bhanga',
  target: JUPITER_DEBILITATED_OR_ENEMY,
});

// ------------------------------------------------------------------ yoga (U2)
// Catalog yogas read as findings (rules/yoga-finding.ts), lagna frame only, placement rung.
// Frequency (ADR 0027 sample, test/yoga-readings-frequency-wealth-personality.test.ts): each is
// found in under 1 chart in 7; the common ids (daridra-malefic-lagna, daridra-trika-lords) and
// the popular dhana-yoga-extended (27% even gated) are left out.

/** BPHS 41.16: the 2nd or 11th lord in one sign with the 5th or 9th lord; both lords strong. */
export const DHANA_YOGA: Rule = yogaRule({
  id: 'wealth.yoga.dhana-yoga',
  domain: 'wealth',
  yoga: 'dhana-yoga',
  direction: 'supports',
  text: 'BPHS',
  locator: '41.16',
  gate: 'strong',
});

/** BPHS 39.18: the Moon, Mercury, Jupiter or Venus exalted in the 2nd. */
export const EXALTED_IN_2ND: Rule = yogaRule({
  id: 'wealth.yoga.raja-exalted-in-2nd',
  domain: 'wealth',
  yoga: 'raja-exalted-in-2nd',
  direction: 'supports',
  text: 'BPHS',
  locator: '39.18',
});

const daridra = (
  slug: string,
  yoga: YogaId,
  locator: string,
): Rule =>
  yogaRule({
    id: `wealth.yoga.${slug}`,
    domain: 'wealth',
    yoga,
    direction: 'afflicts',
    text: 'BPHS',
    locator,
  });

/** BPHS 42.2-18: the daridra (poverty) yogas that are not common; one rule per verse. */
export const DARIDRA_RULES: readonly Rule[] = [
  daridra('daridra-lagna-12-exchange', 'daridra-lagna-12-exchange', '42.2'),
  daridra('daridra-lagna-6-exchange', 'daridra-lagna-6-exchange', '42.3'),
  daridra('daridra-ketu-moon-lagna', 'daridra-ketu-moon-lagna', '42.4'),
  daridra('daridra-lagna-lord-trika', 'daridra-lagna-lord-trika', '42.5'),
  daridra('daridra-lagna-lord-afflicted', 'daridra-lagna-lord-afflicted', '42.6'),
  daridra('daridra-5-9-lords', 'daridra-5-9-lords', '42.7'),
  daridra('daridra-reversed', 'daridra-reversed', '42.12'),
  daridra('daridra-second-mars-saturn', 'daridra-second-mars-saturn', '42.16-17'),
  daridra('daridra-second-sun-saturn', 'daridra-second-sun-saturn', '42.17-18'),
];

export const WEALTH_RULES: readonly Rule[] = [
  BENEFIC_IN_2ND,
  MALEFIC_IN_2ND,
  BENEFIC_ASPECTS_2ND,
  L2_OWN_OR_EXALTED,
  L2_DEBILITATED_OR_ENEMY,
  L2_NEECHA_BHANGA,
  L2_COMBUST,
  L2_IN_2ND_KENDRA_OR_KONA,
  L2_IN_11TH,
  L2_IN_TRIKA,
  L2_WITH_BENEFIC,
  L2_WITH_MALEFIC,
  BENEFIC_IN_11TH,
  BENEFIC_ASPECTS_11TH,
  L11_OWN_OR_EXALTED,
  L11_DEBILITATED,
  L11_NEECHA_BHANGA,
  L11_COMBUST,
  L11_IN_11TH_KENDRA_OR_TRIKONA,
  L11_IN_2ND,
  L11_IN_TRIKA_WITH_MALEFIC,
  JUPITER_DIGNIFIED,
  JUPITER_DEBILITATED_OR_ENEMY,
  JUPITER_NEECHA_BHANGA,
  JUPITER_COMBUST,
  DHANA_YOGA,
  EXALTED_IN_2ND,
  ...DARIDRA_RULES,
];
