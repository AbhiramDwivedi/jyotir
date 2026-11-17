/**
 * Shared pieces for the M3b rule catalogue: frame availability, house sets,
 * dignity sets, and builders for the house-occupant and house-aspect rules
 * that marriage and personality both read (BPHS 11.14, 12.3, 12.4, 18.16).
 * Every rule's own file says which verse clause it encodes.
 */
import type {
  BaseFact,
  DignityState,
  Domain,
  FactRef,
  Frame,
  Graha,
  HouseNumber,
  NonEmpty,
  ProvenanceRef,
  RuleMatch,
} from '@jyotir/engine';
import type { FactsView, Insufficient, Nature, Rule } from '../types.js';
import { insufficient, isInsufficient } from '../types.js';
import { matchOf } from './match.js';
import { classicalNeechaBhanga } from './yogas.js';

export const BPHS_SCHEME = 'etext:sanskrit/raw_etexts@1ee0342b';
export const BJ_SCHEME = 'etext:wujastyk/GRETIL-mirror@0baf718 brhajj_u.htm';
/** Phaladipika, as cited for PD 15.17 (scripts/provenance/verses/career.mjs `PD.scheme`). */
export const PD_SCHEME = 'etext:sanskritdocuments.org phaladIpika.itx';
const SCHEMES = { BPHS: BPHS_SCHEME, BJ: BJ_SCHEME, PD: PD_SCHEME } as const;

/**
 * ProvenanceRef of a draft M3b rule; `locator` is the first source of its record. `version` is
 * the rule's version (1 unless the rule's matches have changed since).
 */
export function draftRef(
  ruleId: string,
  text: keyof typeof SCHEMES,
  locator: string,
  version = 1,
): ProvenanceRef {
  return {
    ruleId,
    ruleVersion: version,
    locator: `${text} ${locator} (${SCHEMES[text]})`,
    reviewStatus: 'draft',
  };
}

/** BPHS 12.1b, 48.12: kendras (1, 4, 7, 10) and trikonas (1, 5, 9). */
export const KENDRA_TRIKONA: readonly HouseNumber[] = [1, 4, 5, 7, 9, 10];
/** BPHS 12.1a, 18.2: the 6th, 8th and 12th. */
export const DUSTHANA: readonly HouseNumber[] = [6, 8, 12];
/** Own sign, moolatrikona, exaltation: BJ 20.11's grades of half or more; 'strong' before M5 (OQ-DT-5). */
export const DIGNIFIED: ReadonlySet<DignityState> = new Set(['own', 'moolatrikona', 'exalted']);
/** Debilitation and an enemy's sign (BPHS 12.2, 18.5; BJ 20.11 'little', 'fruitless'). */
export const ILL_PLACED: ReadonlySet<DignityState> = new Set(['debilitated', 'enemy']);

export const vargaOf = (frame: Frame): 'D1' | 'D7' | 'D9' | 'D10' =>
  frame === 'D7' || frame === 'D9' || frame === 'D10' ? frame : 'D1';

/** Insufficient when the frame's anchor is absent (no lagna, or no varga lagna). */
export function frameMissing(facts: FactsView, frame: Frame): Insufficient | undefined {
  if (facts.anchorSign(frame) !== undefined) return undefined;
  if (frame === 'lagna') return insufficient('TIME_UNKNOWN', ['lagnaFrame']);
  if (frame === 'moon') return insufficient('FACT_NOT_COMPUTED', ['planets.Moon']);
  return facts.timeKnown
    ? insufficient('FACT_NOT_COMPUTED', [`vargas.${frame}`])
    : insufficient('TIME_UNKNOWN', [`vargas.${frame}.lagnaSign`]);
}

/** Occupants of a house, without the Moon in the Moon frame (the anchor is not an occupant). */
export function occupantsOf(facts: FactsView, frame: Frame, house: HouseNumber): readonly Graha[] {
  const occ = facts.occupants(frame, house) ?? [];
  return frame === 'moon' ? occ.filter((g) => g !== 'Moon') : occ;
}

/** Grahas aspecting a house of a D1 frame, without the Moon in the Moon frame. */
export function aspectorsOfHouse(
  facts: FactsView,
  frame: Frame,
  house: HouseNumber,
): readonly Graha[] {
  const sign = facts.houseSign(frame, house);
  if (sign === undefined) return [];
  const asp = facts.aspectorsOfSign(sign);
  return frame === 'moon' ? asp.filter((g) => g !== 'Moon') : asp;
}

/** Grahas joining `g` (same D1 sign), without the Moon in the Moon frame (the anchor). */
export function companyOf(facts: FactsView, frame: Frame, g: Graha): readonly Graha[] {
  const c = facts.conjunctWith(g);
  return frame === 'moon' ? c.filter((x) => x !== 'Moon') : c;
}

/**
 * Whether `g` acts as a malefic on `subject` (BPHS 3.11 'krūraḥ krūrayuto budhaḥ'). Mercury is
 * cruel only through cruel company: it takes on that company's nature and does not act back on
 * it, so it is a malefic beside `subject` only when a cruel graha other than `subject` joins it.
 * Every other graha's nature does not depend on its company.
 */
export function maleficTo(facts: FactsView, g: Graha, subject: Graha): boolean {
  if (facts.nature(g) !== 'malefic') return false;
  if (g !== 'Mercury') return true;
  return facts.conjunctWith('Mercury').some((x) => x !== subject && facts.nature(x) === 'malefic');
}

/** `g` beside `subject` has `nature`; a malefic is read through `maleficTo`. */
export const besideHasNature = (
  facts: FactsView,
  g: Graha,
  subject: Graha,
  nature: Nature,
): boolean => (nature === 'malefic' ? maleficTo(facts, g, subject) : facts.nature(g) === nature);

/** Grahas aspecting `g`, without the Moon in the Moon frame. */
export function aspectorsOfLord(facts: FactsView, frame: Frame, g: Graha): readonly Graha[] {
  const a = facts.aspectorsOfGraha(g);
  return frame === 'moon' ? a.filter((x) => x !== 'Moon') : a;
}

const one = (g: Graha, frame: Frame): NonEmpty<BaseFact> => [{ graha: g, varga: vargaOf(frame) }];

/** `<domain>.bhava.<slug>`: one placement match per occupant of `house` whose nature is `nature`. */
export function occupantRule(o: {
  readonly id: string;
  readonly domain: Domain;
  readonly house: HouseNumber;
  readonly nature: Nature;
  readonly direction: 'supports' | 'afflicts';
  readonly frames: NonEmpty<Frame>;
  readonly ref: ProvenanceRef;
}): Rule {
  const rule: Rule = {
    id: o.id,
    version: o.ref.ruleVersion,
    domain: o.domain,
    family: 'bhava',
    frames: o.frames,
    kind: 'placement',
    precedence: 'placement',
    direction: o.direction,
    provenanceRef: o.ref,
    evaluate: (facts, frame) => {
      const missing = frameMissing(facts, frame);
      if (missing) return missing;
      return occupantsOf(facts, frame, o.house)
        .filter((g) => facts.nature(g) === o.nature)
        .map((g) =>
          matchOf(
            rule,
            frame,
            [
              { path: `frames.${frame}.houses.${String(o.house)}.occupants`, value: g },
              { path: `nature.${g}`, value: o.nature },
            ],
            one(g, frame),
          ),
        );
    },
  };
  return rule;
}

/**
 * `<domain>.bhava.<slug>`: one aspect match per graha of `nature` aspecting `house`
 * (D1 graha drishti). `unlessNature`: the rule is silent when any graha of that
 * nature also aspects the house (BPHS 12.3 'śubhadṛṣṭivihīne').
 */
export function aspectRule(o: {
  readonly id: string;
  readonly domain: Domain;
  readonly house: HouseNumber;
  readonly nature: Nature;
  readonly direction: 'supports' | 'afflicts';
  readonly frames: NonEmpty<Frame>;
  readonly ref: ProvenanceRef;
  readonly unlessNature?: Nature;
}): Rule {
  const rule: Rule = {
    id: o.id,
    version: o.ref.ruleVersion,
    domain: o.domain,
    family: 'bhava',
    frames: o.frames,
    kind: 'placement',
    precedence: 'aspect',
    direction: o.direction,
    provenanceRef: o.ref,
    evaluate: (facts, frame) => {
      const missing = frameMissing(facts, frame);
      if (missing) return missing;
      const asp = aspectorsOfHouse(facts, frame, o.house);
      if (o.unlessNature && asp.some((g) => facts.nature(g) === o.unlessNature)) return [];
      return asp
        .filter((g) => facts.nature(g) === o.nature)
        .map((g) =>
          matchOf(
            rule,
            frame,
            [
              { path: `frames.${frame}.houses.${String(o.house)}.aspectedBy`, value: g },
              { path: `nature.${g}`, value: o.nature },
            ],
            one(g, frame),
          ),
        );
    },
  };
  return rule;
}

/** The lord of `house` in a frame and the FactRefs every lord rule starts with. */
export function lordOf(
  facts: FactsView,
  frame: Frame,
  house: HouseNumber,
): { readonly lord: Graha; readonly refs: FactRef[] } | Insufficient {
  const missing = frameMissing(facts, frame);
  if (missing) return missing;
  const lord = facts.houseLord(frame, house);
  if (lord === undefined) return insufficient('FACT_NOT_COMPUTED', [`frames.${frame}.houses`]);
  return { lord, refs: [{ path: `frames.${frame}.houses.${String(house)}.lord`, value: lord }] };
}

export const isInsufficientLord = (
  x: { readonly lord: Graha; readonly refs: FactRef[] } | Insufficient,
): x is Insufficient => 'kind' in x;

/** A rule whose match is fixed except for facts/base facts (helper for single-match rules). */
export function single(
  rule: Rule,
  frame: Frame,
  facts: readonly FactRef[],
  baseFacts: NonEmpty<BaseFact>,
): readonly RuleMatch[] {
  return [matchOf(rule, frame, facts, baseFacts)];
}

/**
 * Strength family (M5): the lord of `house` meets (`meets: true`) or falls short of
 * (`meets: false`) its required Shadbala minimum (ADR 0013). Shadbala is a D1 fact of the graha,
 * the same in every frame. Shadbala needs the birth time: without it the rule is insufficient
 * with TIME_UNKNOWN (also in the Moon frame), and with FACT_NOT_COMPUTED when the time is known
 * but the facts carry no strength.
 */
export function lordShadbala(
  rule: () => Rule,
  house: HouseNumber,
  meets: boolean,
): Rule['evaluate'] {
  return (facts, frame) => {
    const l = lordOf(facts, frame, house);
    if (isInsufficientLord(l)) return l;
    const sb = facts.shadbala(l.lord);
    if (sb === undefined)
      return insufficient(facts.timeKnown ? 'FACT_NOT_COMPUTED' : 'TIME_UNKNOWN', [
        'strength.shadbala',
      ]);
    if (sb.meetsMinimum !== meets) return [];
    return single(
      rule(),
      frame,
      [
        ...l.refs,
        { path: `strength.shadbala.${l.lord}.rupas`, value: sb.rupas },
        { path: `strength.shadbala.${l.lord}.requiredRupas`, value: sb.requiredRupas },
      ],
      [{ graha: l.lord, varga: 'D1' }],
    );
  };
}

/**
 * Neecha bhanga over a debilitation rule (docs/handoff/yogas-in-readings.md, decision 1; spec
 * section 2 step 2 and section 6.6): an `exception` that `modifies` `target`, so the debilitation
 * is cancelled and the next rung decides; it does not make the result favourable. One match per
 * match of `target` in the same frame whose subject (first base fact) has D1 dignity exactly
 * 'debilitated' and a classically cancelled debilitation (PD 7.26, `classicalNeechaBhanga`); an
 * enemy-sign match of the target stays, and nothing fires where the target does not. Read in
 * the target's lagna and Moon frames only: PD 7.26 is a rasi-chart rule, so there is no D7 or D10
 * cancellation. The family, house and kāraka slot are the target's, so the match lands in the
 * target's bucket; its first base fact is the debilitated graha (the subject, and the kāraka a
 * per-kāraka domain files it under), then the grahas that cancel. Without the birth time the
 * cancellation is checked from the Moon only, as the yogas section does; the debilitation then
 * stands unless the Moon shows the cancellation.
 */
export function neechaBhangaException(o: {
  readonly id: string;
  readonly target: Rule;
  /** A twin's own ref (twins.ts); else the draft PD 7.26 ref of `id`. */
  readonly ref?: ProvenanceRef;
}): Rule {
  const ref = o.ref ?? draftRef(o.id, 'PD', '7.26');
  // The target's D1 frames: a lagna-only kāraka rule gets a lagna-only exception, so the
  // exception never stands in a frame where there is nothing for it to cancel.
  const frames = o.target.frames.filter((f) => f === 'lagna' || f === 'moon');
  if (frames[0] === undefined) throw new Error(`${o.id}: ${o.target.id} has no D1 frame`);
  const rule: Rule = {
    id: o.id,
    version: ref.ruleVersion,
    domain: o.target.domain,
    family: o.target.family,
    ...(o.target.house !== undefined ? { house: o.target.house } : {}),
    ...(o.target.karaka !== undefined ? { karaka: o.target.karaka } : {}),
    frames: [frames[0], ...frames.slice(1)],
    // The target's kind: 'dignity', or 'combination' over the 21.18 yoga (section 2.2: a yoga
    // rule is a combination).
    kind: o.target.kind,
    precedence: 'exception',
    exceptionOf: `${o.target.id}@${String(o.target.version)}`,
    direction: 'modifies',
    provenanceRef: ref,
    evaluate: (facts, frame) => {
      const target = o.target.evaluate(facts, frame);
      if (isInsufficient(target)) return target;
      const out: RuleMatch[] = [];
      const seen = new Set<Graha>();
      for (const m of target) {
        const graha = m.baseFacts[0].graha;
        if (graha === 'Lagna' || seen.has(graha)) continue;
        seen.add(graha);
        if (facts.planet(graha).dignity !== 'debilitated') continue;
        const nb = classicalNeechaBhanga(facts, graha);
        if (nb === undefined) continue;
        const cancelling = nb.grahas.filter((g) => g !== graha);
        const base: NonEmpty<BaseFact> = [
          { graha, varga: 'D1' },
          ...cancelling.map((g): BaseFact => ({ graha: g, varga: 'D1' })),
        ];
        out.push(
          matchOf(
            rule,
            frame,
            [
              ...m.facts,
              { path: `planets.${graha}.dignity`, value: 'debilitated' },
              ...cancelling.map((g) => ({ path: `yogas.neecha-bhanga.${graha}`, value: g })),
            ],
            base,
          ),
        );
      }
      return out;
    },
  };
  return rule;
}
