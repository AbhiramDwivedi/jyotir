/**
 * Children rules (M6a, decision-tables.md section 14): house 5 (BPHS 11.6, 32.33), karaka Jupiter
 * only (32.23, 32.34), varga D7 (7.2, 6.10). Each rule names its verse clause; the reading,
 * translation and interpretation are in packages/predict/provenance/<id>@1.json.
 *
 * Jyotish decisions made here (all editorial unless a verse is named):
 * - 16.1b-2a's 'vā' is read as 'in the 5th, or in a kendra or trikona' (section 14.6); the
 *   lagna-lord clause of 16.1b is not encoded.
 * - The D7 input N (owner O10) reuses the B rule benefic-in-5th, the 5th lord's dignity rules
 *   and Jupiter's dignity rules in the D7 frame (their `frames` list 'D7'), as marriage reads
 *   the D9 (section 6.2). There is no D7 lagna-lord rule. Aspects, company, combustion and the
 *   5th-from-Jupiter count are read in D1 only.
 * - No dusthana rule for the 5th lord (owner O16: its trigger would be 16.2b, aputrata) and no
 *   combustion rule for it (16.3 is must-not-use, OQ-DT-17). Combustion of Jupiter (karaka)
 *   is the section 2 encoding and does not rest on 16.3.
 * - The 5th lord 'with' a malefic means the same D1 sign (section 14.2); base facts [lord,
 *   malefic], the lord first as the subject (Rule.kind).
 * - The 5th-from-Jupiter rules read the occupants only (owner O9), in the lagna frame.
 */
import type { Graha } from '@jyotir/engine';
import type { Rule } from '../../types.js';
import { insufficient } from '../../types.js';
import {
  DIGNIFIED,
  ILL_PLACED,
  KENDRA_TRIKONA,
  companyOf,
  draftRef,
  frameMissing,
  isInsufficientLord,
  lordOf,
  lordShadbala,
  maleficTo,
  neechaBhangaException,
  single,
  vargaOf,
} from '../common.js';
import { matchOf } from '../match.js';
import { beneficAspects5th, beneficIn5th } from '../twins.js';

// ------------------------------------------------------------------ bhava

/** BPHS 11.14 (a benefic joins the house) with 24.53a (the 5th lord, with a benefic, in the 5th). */
export const BENEFIC_IN_5TH = beneficIn5th(
  {
    id: 'children.bhava.benefic-in-5th',
    domain: 'children',
    provenanceRef: draftRef('children.bhava.benefic-in-5th', 'BPHS', '11.14'),
  },
  { d7: true },
);

/** BPHS 11.14 with 16.12 by analogy (editorial, owner O11): a benefic aspects the 5th. */
export const BENEFIC_ASPECTS_5TH = beneficAspects5th({
  id: 'children.bhava.benefic-aspects-5th',
  domain: 'children',
  provenanceRef: draftRef('children.bhava.benefic-aspects-5th', 'BPHS', '11.14'),
});

// ------------------------------------------------------------------ bhavesh

/** BPHS 16.1b-2a, 24.53a, 24.55, 24.57: the 5th lord in the 5th, or in a kendra or trikona. */
export const LORD_IN_5TH_KENDRA_OR_TRIKONA: Rule = {
  id: 'children.bhavesh.5th-lord-in-5th-kendra-or-trikona',
  version: 1,
  domain: 'children',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('children.bhavesh.5th-lord-in-5th-kendra-or-trikona', 'BPHS', '16.1b-2a'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 5);
    if (isInsufficientLord(l)) return l;
    const h = facts.houseOf(frame, l.lord);
    if (h === undefined || !KENDRA_TRIKONA.includes(h)) return [];
    return single(
      LORD_IN_5TH_KENDRA_OR_TRIKONA,
      frame,
      [...l.refs, { path: `frames.${frame}.planetHouses.${l.lord}`, value: h }],
      [{ graha: l.lord, varga: 'D1' }],
    );
  },
};

/** BPHS 24.50 (editorial: an inference from a number verse): the 5th lord in the 2nd. */
export const LORD_IN_2ND: Rule = {
  id: 'children.bhavesh.5th-lord-in-2nd',
  version: 1,
  domain: 'children',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('children.bhavesh.5th-lord-in-2nd', 'BPHS', '24.50'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 5);
    if (isInsufficientLord(l)) return l;
    if (facts.houseOf(frame, l.lord) !== 2) return [];
    return single(
      LORD_IN_2ND,
      frame,
      [...l.refs, { path: `frames.${frame}.planetHouses.${l.lord}`, value: 2 }],
      [{ graha: l.lord, varga: 'D1' }],
    );
  },
};

function lordDignity(rule: Rule, set: ReadonlySet<string>): Rule['evaluate'] {
  return (facts, frame) => {
    const l = lordOf(facts, frame, 5);
    if (isInsufficientLord(l)) return l;
    const d = facts.dignityIn(frame, l.lord);
    if (d === undefined) return insufficient('FACT_NOT_COMPUTED', [`vargas.${frame}.signs`]);
    if (!set.has(d)) return [];
    return single(
      rule,
      frame,
      [...l.refs, { path: `dignity.${frame}.${l.lord}`, value: d }],
      [{ graha: l.lord, varga: vargaOf(frame) }],
    );
  };
}

/** BPHS 11.14-15 by analogy (editorial): the 5th lord in own sign, moolatrikona or exaltation. */
export const LORD_OWN_OR_EXALTED: Rule = {
  id: 'children.bhavesh.5th-lord-own-or-exalted',
  version: 1,
  domain: 'children',
  family: 'bhavesh',
  frames: ['lagna', 'moon', 'D7'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('children.bhavesh.5th-lord-own-or-exalted', 'BPHS', '11.14'),
  evaluate: (facts, frame) => lordDignity(LORD_OWN_OR_EXALTED, DIGNIFIED)(facts, frame),
};

/** BPHS 16.7 'suteśo nīcago' (editorial split), 16.8 by analogy: the 5th lord debilitated. */
export const LORD_DEBILITATED: Rule = {
  id: 'children.bhavesh.5th-lord-debilitated',
  version: 1,
  domain: 'children',
  family: 'bhavesh',
  frames: ['lagna', 'moon', 'D7'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('children.bhavesh.5th-lord-debilitated', 'BPHS', '16.7'),
  evaluate: (facts, frame) => lordDignity(LORD_DEBILITATED, new Set(['debilitated']))(facts, frame),
};

/** BPHS 11.15-16 by analogy (editorial): a malefic in the 5th lord's sign. */
export const LORD_WITH_MALEFIC: Rule = {
  id: 'children.bhavesh.5th-lord-with-malefic',
  version: 1,
  domain: 'children',
  family: 'bhavesh',
  frames: ['lagna', 'moon'],
  kind: 'association',
  precedence: 'aspect',
  direction: 'afflicts',
  provenanceRef: draftRef('children.bhavesh.5th-lord-with-malefic', 'BPHS', '11.15'),
  evaluate: (facts, frame) => {
    const l = lordOf(facts, frame, 5);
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

// ------------------------------------------------------------------ karaka (Jupiter)

function jupiterDignity(rule: Rule, set: ReadonlySet<string>): Rule['evaluate'] {
  return (facts, frame) => {
    const d = facts.dignityIn(frame, 'Jupiter');
    if (d === undefined)
      return (
        frameMissing(facts, frame) ?? insufficient('FACT_NOT_COMPUTED', [`vargas.${frame}.signs`])
      );
    if (!set.has(d)) return [];
    return single(
      rule,
      frame,
      [{ path: `dignity.${frame}.Jupiter`, value: d }],
      [{ graha: 'Jupiter', varga: vargaOf(frame) }],
    );
  };
}

/** BPHS 32.34 (Jupiter, kāraka of the 5th) with BJ 20.11: Jupiter in own sign, moolatrikona or exaltation. */
export const JUPITER_DIGNIFIED: Rule = {
  id: 'children.karaka.jupiter-dignified',
  version: 1,
  domain: 'children',
  family: 'karaka',
  karaka: 'Jupiter',
  frames: ['lagna', 'moon', 'D7'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('children.karaka.jupiter-dignified', 'BPHS', '32.34'),
  evaluate: (facts, frame) => jupiterDignity(JUPITER_DIGNIFIED, DIGNIFIED)(facts, frame),
};

/** BPHS 11.15-16 (editorial), BJ 20.11: Jupiter debilitated or in an enemy's sign. */
export const JUPITER_DEBILITATED_OR_ENEMY: Rule = {
  id: 'children.karaka.jupiter-debilitated-or-enemy',
  version: 1,
  domain: 'children',
  family: 'karaka',
  karaka: 'Jupiter',
  frames: ['lagna', 'moon', 'D7'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'afflicts',
  provenanceRef: draftRef('children.karaka.jupiter-debilitated-or-enemy', 'BPHS', '11.15'),
  evaluate: (facts, frame) =>
    jupiterDignity(JUPITER_DEBILITATED_OR_ENEMY, ILL_PLACED)(facts, frame),
};

/** Section 2 encoding: Jupiter combust, an exception over jupiter-dignified. */
export const JUPITER_COMBUST: Rule = {
  id: 'children.karaka.jupiter-combust',
  version: 1,
  domain: 'children',
  family: 'karaka',
  karaka: 'Jupiter',
  frames: ['lagna', 'moon'],
  kind: 'combustion',
  precedence: 'exception',
  exceptionOf: 'children.karaka.jupiter-dignified@1',
  direction: 'afflicts',
  provenanceRef: draftRef('children.karaka.jupiter-combust', 'BJ', '20.11'),
  evaluate: (facts, frame) => {
    if (!facts.planet('Jupiter').combust) return [];
    return single(
      JUPITER_COMBUST,
      frame,
      [{ path: 'planets.Jupiter.combust', value: true }],
      [
        { graha: 'Jupiter', varga: 'D1' },
        { graha: 'Sun', varga: 'D1' },
      ],
    );
  },
};

const OTHERS: readonly Graha[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Saturn',
  'Venus',
  'Rahu',
  'Ketu',
];

/** The occupants of the 5th sign from Jupiter (owner O9: occupants only, not Jupiter). */
function fifthFromJupiter(rule: Rule, nature: 'benefic' | 'malefic'): Rule['evaluate'] {
  return (facts, frame) => {
    const target = (facts.planet('Jupiter').sign + 4) % 12;
    return OTHERS.filter((g) => facts.planet(g).sign === target && facts.nature(g) === nature).map(
      (g) =>
        matchOf(
          rule,
          frame,
          [
            { path: 'karaka.Jupiter.house5.occupants', value: g },
            { path: `nature.${g}`, value: nature },
          ],
          [{ graha: g, varga: 'D1' }],
        ),
    );
  };
}

/** BPHS 32.23 'devejyāt pañcamāt putraḥ' with 11.14: a benefic in the 5th from Jupiter. */
export const BENEFIC_5TH_FROM_JUPITER: Rule = {
  id: 'children.karaka.benefic-in-5th-from-jupiter',
  version: 1,
  domain: 'children',
  family: 'karaka',
  karaka: 'Jupiter',
  frames: ['lagna'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'supports',
  provenanceRef: draftRef('children.karaka.benefic-in-5th-from-jupiter', 'BPHS', '32.23'),
  evaluate: (facts, frame) => fifthFromJupiter(BENEFIC_5TH_FROM_JUPITER, 'benefic')(facts, frame),
};

/** BPHS 32.23 with 11.15: a malefic in the 5th from Jupiter. */
export const MALEFIC_5TH_FROM_JUPITER: Rule = {
  id: 'children.karaka.malefic-in-5th-from-jupiter',
  version: 1,
  domain: 'children',
  family: 'karaka',
  karaka: 'Jupiter',
  frames: ['lagna'],
  kind: 'placement',
  precedence: 'placement',
  direction: 'afflicts',
  provenanceRef: draftRef('children.karaka.malefic-in-5th-from-jupiter', 'BPHS', '32.23'),
  evaluate: (facts, frame) => fifthFromJupiter(MALEFIC_5TH_FROM_JUPITER, 'malefic')(facts, frame),
};

// ------------------------------------------------------------------ strength

/** BPHS 16.12 'suteśe hi balānvite' (owner O3): the 5th lord strong, at or above its Shadbala minimum. */
export const LORD_STRONG: Rule = {
  id: 'children.strength.5th-lord-strong',
  version: 1,
  domain: 'children',
  family: 'strength',
  frames: ['lagna', 'moon'],
  kind: 'dignity',
  precedence: 'dignity',
  direction: 'supports',
  provenanceRef: draftRef('children.strength.5th-lord-strong', 'BPHS', '16.12'),
  evaluate: (facts, frame) => lordShadbala(() => LORD_STRONG, 5, true)(facts, frame),
};

// ------------------------------------------------------------------ neecha bhanga (PD 7.26)

/** PD 7.26: the 5th lord's debilitation cancelled; exception that modifies 5th-lord-debilitated. */
export const LORD_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'children.bhavesh.5th-lord-neecha-bhanga',
  target: LORD_DEBILITATED,
});

/** PD 7.26: Jupiter's debilitation cancelled; exception over karaka.jupiter-debilitated-or-enemy. */
export const JUPITER_NEECHA_BHANGA: Rule = neechaBhangaException({
  id: 'children.karaka.jupiter-neecha-bhanga',
  target: JUPITER_DEBILITATED_OR_ENEMY,
});

export const CHILDREN_RULES: readonly Rule[] = [
  BENEFIC_IN_5TH,
  BENEFIC_ASPECTS_5TH,
  LORD_IN_5TH_KENDRA_OR_TRIKONA,
  LORD_IN_2ND,
  LORD_OWN_OR_EXALTED,
  LORD_DEBILITATED,
  LORD_NEECHA_BHANGA,
  LORD_WITH_MALEFIC,
  JUPITER_DIGNIFIED,
  JUPITER_DEBILITATED_OR_ENEMY,
  JUPITER_NEECHA_BHANGA,
  JUPITER_COMBUST,
  BENEFIC_5TH_FROM_JUPITER,
  MALEFIC_5TH_FROM_JUPITER,
  LORD_STRONG,
];
