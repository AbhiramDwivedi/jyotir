/**
 * Builders for the twin rules: a rule that one domain reads under its own id because another
 * domain's spec section reuses it (decision-tables.md section 13 for health, section 15.2 for
 * education). The evaluator reads a rule only for its own domain, so a reused rule needs its own
 * `<domain>.*` id; each builder here is the one evaluate body of its pair, and a twin differs
 * from its original only in identity (id, domain, provenance ref and so version). Pairs, as
 * original <- twin:
 *
 * - personality.bhava.benefic-in-1st <- health.bhava.benefic-in-1st
 * - personality.bhava.benefic-aspects-1st <- health.bhava.benefic-aspects-1st
 * - personality.bhava.malefic-aspects-1st-without-benefic <- health.bhava.malefic-aspects-1st-without-benefic
 * - personality.bhavesh.lord-own-or-exalted <- health.bhavesh.lord-own-or-exalted
 * - personality.bhavesh.lord-debilitated-or-enemy <- health.bhavesh.lord-debilitated-or-enemy
 * - personality.bhavesh.lord-neecha-bhanga <- health.bhavesh.lord-neecha-bhanga
 * - personality.bhavesh.lord-combust <- health.bhavesh.lord-combust
 * - personality.bhavesh.lord-in-kendra-or-trikona <- health.bhavesh.lord-in-kendra-or-trikona
 * - personality.bhavesh.lord-in-dusthana <- health.bhavesh.lord-in-dusthana
 * - personality.bhavesh.lord-with-malefic <- health.bhavesh.lord-with-malefic
 * - children.bhava.benefic-in-5th <- education.bhava.benefic-in-5th
 * - children.bhava.benefic-aspects-5th <- education.bhava.benefic-aspects-5th
 *
 * test/twins.test.ts holds the same list and checks that both rules of a pair give the same
 * matches. Each rule's verse clause is named where the catalog builds it.
 */
import type { DignityState, Domain, ProvenanceRef } from '@jyotir/engine';
import type { Rule } from '../types.js';
import {
  DIGNIFIED,
  DUSTHANA,
  ILL_PLACED,
  KENDRA_TRIKONA,
  aspectRule,
  companyOf,
  isInsufficientLord,
  lordOf,
  maleficTo,
  neechaBhangaException,
  occupantRule,
  single,
} from './common.js';
import { matchOf } from './match.js';

/** What the two rules of a twin pair may differ in. The version is `provenanceRef.ruleVersion`. */
export interface TwinIdentity {
  readonly id: string;
  readonly domain: Domain;
  readonly provenanceRef: ProvenanceRef;
}

const bhava = (i: TwinIdentity) => ({ id: i.id, domain: i.domain, ref: i.provenanceRef });

// ------------------------------------------------------------------ bhava, house 1

/** A benefic in the 1st, one match per occupant (BPHS 12.4). */
export const beneficIn1st = (i: TwinIdentity): Rule =>
  occupantRule({
    ...bhava(i),
    house: 1,
    nature: 'benefic',
    direction: 'supports',
    frames: ['lagna', 'moon'],
  });

/** A benefic aspects the 1st, one match per aspecting benefic (BPHS 12.4, 11.14). */
export const beneficAspects1st = (i: TwinIdentity): Rule =>
  aspectRule({
    ...bhava(i),
    house: 1,
    nature: 'benefic',
    direction: 'supports',
    frames: ['lagna', 'moon'],
  });

/** A malefic aspects the 1st and no benefic aspects it (BPHS 12.3 'śubhadṛṣṭivihīne'). */
export const maleficAspects1stWithoutBenefic = (i: TwinIdentity): Rule =>
  aspectRule({
    ...bhava(i),
    house: 1,
    nature: 'malefic',
    direction: 'afflicts',
    frames: ['lagna', 'moon'],
    unlessNature: 'benefic',
  });

// ------------------------------------------------------------------ bhava, house 5

/**
 * A benefic in the 5th (BPHS 11.14). `d7`: the rule is also read in the D7 frame, as children's
 * input N does (owner O10, children/catalog.ts header); education reads no D7.
 */
export const beneficIn5th = (i: TwinIdentity, o: { readonly d7: boolean }): Rule =>
  occupantRule({
    ...bhava(i),
    house: 5,
    nature: 'benefic',
    direction: 'supports',
    frames: o.d7 ? ['lagna', 'moon', 'D7'] : ['lagna', 'moon'],
  });

/** A benefic aspects the 5th (BPHS 11.14). */
export const beneficAspects5th = (i: TwinIdentity): Rule =>
  aspectRule({
    ...bhava(i),
    house: 5,
    nature: 'benefic',
    direction: 'supports',
    frames: ['lagna', 'moon'],
  });

// ------------------------------------------------------------------ bhavesh, the 1st lord

const lagnaLord = (i: TwinIdentity) =>
  ({
    id: i.id,
    version: i.provenanceRef.ruleVersion,
    domain: i.domain,
    family: 'bhavesh',
    frames: ['lagna', 'moon'],
    provenanceRef: i.provenanceRef,
  }) as const;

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

/** One placement match when the 1st lord occupies one of `houses` of the frame. */
export function lagnaLordInHouses(rule: Rule, houses: readonly number[]): Rule['evaluate'] {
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

/** The 1st lord exalted, in moolatrikona or own sign (BJ 20.11). */
export function lagnaLordOwnOrExalted(i: TwinIdentity): Rule {
  const rule: Rule = {
    ...lagnaLord(i),
    kind: 'dignity',
    precedence: 'dignity',
    direction: 'supports',
    evaluate: (facts, frame) => lordDignity(rule, DIGNIFIED)(facts, frame),
  };
  return rule;
}

/** The 1st lord debilitated or in an enemy's sign (BPHS 12.2 'nīce śatrubhe'). */
export function lagnaLordDebilitatedOrEnemy(i: TwinIdentity): Rule {
  const rule: Rule = {
    ...lagnaLord(i),
    kind: 'dignity',
    precedence: 'dignity',
    direction: 'afflicts',
    evaluate: (facts, frame) => lordDignity(rule, ILL_PLACED)(facts, frame),
  };
  return rule;
}

/**
 * The 1st lord combust (BPHS 12.2 'lagnapo 'staṅgataḥ'), an exception over `ownOrExalted`, the
 * same domain's lord-own-or-exalted rule.
 */
export function lagnaLordCombust(i: TwinIdentity, ownOrExalted: Rule): Rule {
  const rule: Rule = {
    ...lagnaLord(i),
    kind: 'combustion',
    precedence: 'exception',
    exceptionOf: `${ownOrExalted.id}@${String(ownOrExalted.version)}`,
    direction: 'afflicts',
    evaluate: (facts, frame) => {
      const l = lordOf(facts, frame, 1);
      if (isInsufficientLord(l)) return l;
      if (!facts.planet(l.lord).combust) return [];
      return single(
        rule,
        frame,
        [...l.refs, { path: `planets.${l.lord}.combust`, value: true }],
        [{ graha: l.lord, varga: 'D1' }],
      );
    },
  };
  return rule;
}

/**
 * The 1st lord's debilitation classically cancelled (PD 7.26), an exception that modifies
 * `debilitatedOrEnemy`, the same domain's lord-debilitated-or-enemy rule
 * (docs/handoff/yogas-in-readings.md, decision 1; common.ts `neechaBhangaException`).
 */
export const lagnaLordNeechaBhanga = (i: TwinIdentity, debilitatedOrEnemy: Rule): Rule =>
  neechaBhangaException({
    id: i.id,
    target: debilitatedOrEnemy,
    ref: i.provenanceRef,
  });

/** The 1st lord in a kendra or trikona (BPHS 12.1b 'kendre koṇe sthito 'ṅgeśaḥ'). */
export function lagnaLordInKendraOrTrikona(i: TwinIdentity): Rule {
  const rule: Rule = {
    ...lagnaLord(i),
    kind: 'placement',
    precedence: 'placement',
    direction: 'supports',
    evaluate: (facts, frame) => lagnaLordInHouses(rule, KENDRA_TRIKONA)(facts, frame),
  };
  return rule;
}

/** The 1st lord in the 6th, 8th or 12th (BPHS 12.1a 'aṣṭārivyayago'). */
export function lagnaLordInDusthana(i: TwinIdentity): Rule {
  const rule: Rule = {
    ...lagnaLord(i),
    kind: 'placement',
    precedence: 'placement',
    direction: 'afflicts',
    evaluate: (facts, frame) => lagnaLordInHouses(rule, DUSTHANA)(facts, frame),
  };
  return rule;
}

/**
 * Malefics join the 1st lord (BPHS 12.1a 'sapāpo dehapaḥ'), one match per malefic sharing its
 * sign. Base facts [lord, malefic], the lord first as the subject (section 2.2).
 */
export function lagnaLordWithMalefic(i: TwinIdentity): Rule {
  const rule: Rule = {
    ...lagnaLord(i),
    kind: 'association',
    precedence: 'aspect',
    direction: 'afflicts',
    evaluate: (facts, frame) => {
      const l = lordOf(facts, frame, 1);
      if (isInsufficientLord(l)) return l;
      return companyOf(facts, frame, l.lord)
        .filter((g) => maleficTo(facts, g, l.lord))
        .map((g) =>
          matchOf(
            rule,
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
  return rule;
}
