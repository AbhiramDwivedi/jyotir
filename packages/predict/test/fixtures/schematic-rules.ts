/**
 * Schematic rules for the semantic fixtures (decision-tables.md sections 6-8).
 * They encode the worked examples' findings, not reviewed content: their ids
 * are test-only and they never enter the production catalogue.
 */
import type { DignityState, Frame, Graha, HouseNumber } from '@jyotir/engine';
import type { FactsView, Rule, VargottamaRuleRef } from '../../src/index.js';
import { insufficient } from '../../src/index.js';
import { testRule } from '../helpers.js';

const KENDRA_TRIKONA = new Set<number>([1, 4, 5, 7, 9, 10]);
const DUSTHANA = new Set<number>([6, 8, 12]);
const BENEFIC: readonly Graha[] = ['Jupiter', 'Venus', 'Mercury'];
const MALEFIC: readonly Graha[] = ['Saturn', 'Mars', 'Sun', 'Rahu', 'Ketu'];

function aspectorsOf(v: FactsView, frame: Frame, house: HouseNumber): Graha[] {
  const sign = v.houseSign(frame, house);
  if (sign === undefined) return [];
  return v
    .aspects()
    .filter((a) => a.target.kind === 'sign' && a.target.sign === sign)
    .map((a) => a.from);
}

/** bhava: a benefic aspects the house (aspect rung). One match per benefic. */
export const beneficAspect = (
  domain: Rule['domain'],
  house: HouseNumber,
  frames: Frame[] = ['lagna', 'moon'],
): Rule[] =>
  BENEFIC.map((g) =>
    testRule({
      id: `${domain}.bhava.test-${g.toLowerCase()}-aspects-${String(house)}`,
      domain,
      family: 'bhava',
      frames: frames as [Frame, ...Frame[]],
      precedence: 'aspect',
      fire: (v, f) => (aspectorsOf(v, f, house).includes(g) ? [{ graha: g, varga: 'D1' }] : null),
    }),
  );

export const maleficAspect = (
  domain: Rule['domain'],
  house: HouseNumber,
  frames: Frame[] = ['lagna', 'moon'],
): Rule[] =>
  MALEFIC.map((g) =>
    testRule({
      id: `${domain}.bhava.test-${g.toLowerCase()}-aspects-${String(house)}`,
      domain,
      family: 'bhava',
      frames: frames as [Frame, ...Frame[]],
      precedence: 'aspect',
      direction: 'afflicts',
      fire: (v, f) => (aspectorsOf(v, f, house).includes(g) ? [{ graha: g, varga: 'D1' }] : null),
    }),
  );

/** bhavesh: the lord's dignity is in a set (dignity rung). */
export const lordDignity = (
  domain: Rule['domain'],
  house: HouseNumber,
  slug: string,
  states: readonly DignityState[],
  direction: 'supports' | 'afflicts',
  frames: Frame[] = ['lagna', 'moon'],
): Rule =>
  testRule({
    id: `${domain}.bhavesh.test-lord-${slug}`,
    domain,
    family: 'bhavesh',
    frames: frames as [Frame, ...Frame[]],
    precedence: 'dignity',
    direction,
    fire: (v, f) => {
      const lord = v.houseLord(f, house);
      if (lord === undefined) return insufficient('TIME_UNKNOWN', ['lagnaFrame']);
      return states.includes(v.planet(lord).dignity) ? [{ graha: lord, varga: 'D1' }] : null;
    },
  });

/** bhavesh: lord in kendra/trikona (supports) or dusthana (afflicts), placement rung. */
export const lordPlacement = (
  domain: Rule['domain'],
  house: HouseNumber,
  frames: Frame[] = ['lagna', 'moon'],
): Rule[] => [
  testRule({
    id: `${domain}.bhavesh.test-lord-kendra-trikona`,
    domain,
    family: 'bhavesh',
    frames: frames as [Frame, ...Frame[]],
    precedence: 'placement',
    fire: (v, f) => {
      const lord = v.houseLord(f, house);
      if (lord === undefined) return insufficient('TIME_UNKNOWN', ['lagnaFrame']);
      return KENDRA_TRIKONA.has(v.houseOf(f, lord) ?? 0) ? [{ graha: lord, varga: 'D1' }] : null;
    },
  }),
  testRule({
    id: `${domain}.bhavesh.test-lord-dusthana`,
    domain,
    family: 'bhavesh',
    frames: frames as [Frame, ...Frame[]],
    precedence: 'placement',
    direction: 'afflicts',
    fire: (v, f) => {
      const lord = v.houseLord(f, house);
      if (lord === undefined) return insufficient('TIME_UNKNOWN', ['lagnaFrame']);
      return DUSTHANA.has(v.houseOf(f, lord) ?? 0) ? [{ graha: lord, varga: 'D1' }] : null;
    },
  }),
];

/** karaka: the graha's D1 dignity (dignity rung). */
export const karakaDignity = (
  domain: Rule['domain'],
  graha: Graha,
  slug: string,
  states: readonly DignityState[],
  direction: 'supports' | 'afflicts',
  frames: Frame[] = ['lagna'],
): Rule =>
  testRule({
    id: `${domain}.karaka.test-${graha.toLowerCase()}-${slug}`,
    domain,
    family: 'karaka',
    frames: frames as [Frame, ...Frame[]],
    precedence: 'dignity',
    direction,
    fire: (v) => (states.includes(v.planet(graha).dignity) ? [{ graha, varga: 'D1' }] : null),
  });

/** karaka in D9: own sign in D9 (dignity rung), base fact (graha, D9). */
export const karakaD9Own = (graha: Graha, ownSigns: readonly number[]): Rule =>
  testRule({
    id: `marriage.karaka.test-${graha.toLowerCase()}-d9-own`,
    family: 'karaka',
    frames: ['D9'],
    precedence: 'dignity',
    fire: (v) =>
      ownSigns.includes(v.vargaSign('D9', graha) ?? -1) ? [{ graha, varga: 'D9' }] : null,
  });

/** karaka in a dusthana from the lagna (placement rung, afflicts). */
export const karakaDusthana = (domain: Rule['domain'], graha: Graha): Rule =>
  testRule({
    id: `${domain}.karaka.test-${graha.toLowerCase()}-dusthana`,
    domain,
    family: 'karaka',
    precedence: 'placement',
    direction: 'afflicts',
    fire: (v, f) => (DUSTHANA.has(v.houseOf(f, graha) ?? 0) ? [{ graha, varga: 'D1' }] : null),
  });

/** DomainSpec.vargottama refs, keyed by the table's lord (L) and karaka (K) inputs. */
export const vargottamaRefs = (domain: Rule['domain']): Record<'L' | 'K', VargottamaRuleRef> => ({
  L: {
    ruleId: `${domain}.bhavesh.vargottama`,
    ruleVersion: 1,
    provenance: {
      ruleId: `${domain}.bhavesh.vargottama`,
      ruleVersion: 1,
      locator: 'TEST',
      reviewStatus: 'draft',
    },
  },
  K: {
    ruleId: `${domain}.karaka.vargottama`,
    ruleVersion: 1,
    provenance: {
      ruleId: `${domain}.karaka.vargottama`,
      ruleVersion: 1,
      locator: 'TEST',
      reviewStatus: 'draft',
    },
  },
});
