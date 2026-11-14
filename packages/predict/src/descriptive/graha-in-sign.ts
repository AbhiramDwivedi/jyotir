/**
 * Graha in sign (ADR 0029): what Varahamihira reads of each of the seven grahas, Sun to
 * Saturn, in each of the twelve signs. Brihat Jataka 17.1-12 gives the Moon and 18.1-19 the
 * other six; BPHS has no such chapter. Rahu and Ketu are left out, since these chapters do not
 * read them in signs. The text is in content/en/descriptive/graha-in-sign.json. Pure: it reads
 * only the D1 sign of each graha, so it needs neither the lagna nor the birth time.
 */
import { SIGNS } from '@jyotir/engine';
import type { SignIndex } from '@jyotir/engine';
import type { FactsView } from '../types.js';

type Seven = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn';
const SEVEN: readonly Seven[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
type SignName = (typeof SIGNS)[number];

export type GrahaInSignId = `graha-in-sign.${Lowercase<Seven>}.${Lowercase<SignName>}`;

/** One catalogue entry of a descriptive module (the integrator unifies this type later). */
export interface DescriptiveEntry<Id extends string> {
  readonly id: Id;
  readonly source: {
    readonly text: 'Brihat Jataka';
    readonly locator: string;
    readonly locatorChecked: boolean;
  };
  readonly tradition: 'classical' | 'popular';
  /** A clause of the verse left out of the text, and why. */
  readonly omitted?: string;
}

/**
 * Brihat Jataka verse for each graha in Aries..Pisces. Checked in this session against N.
 * Chidambaram Aiyar's edition (Madras, 1905; archive.org item brihatjataka00varaiala).
 */
const VERSE: Readonly<Record<Seven, readonly string[]>> = {
  Sun: [
    '18.1',
    '18.1',
    '18.2',
    '18.2',
    '18.2',
    '18.2',
    '18.3',
    '18.3',
    '18.3',
    '18.3',
    '18.4',
    '18.4',
  ],
  Moon: [
    '17.1',
    '17.2',
    '17.3',
    '17.4',
    '17.5',
    '17.6',
    '17.7',
    '17.8',
    '17.9',
    '17.10',
    '17.11',
    '17.12',
  ],
  Mars: [
    '18.5',
    '18.5',
    '18.6',
    '18.6',
    '18.7',
    '18.6',
    '18.5',
    '18.5',
    '18.7',
    '18.7',
    '18.7',
    '18.7',
  ],
  Mercury: [
    '18.8',
    '18.8',
    '18.9',
    '18.9',
    '18.10',
    '18.10',
    '18.8',
    '18.8',
    '18.11',
    '18.11',
    '18.11',
    '18.11',
  ],
  Jupiter: [
    '18.12',
    '18.12',
    '18.12',
    '18.13',
    '18.13',
    '18.12',
    '18.12',
    '18.12',
    '18.13',
    '18.13',
    '18.13',
    '18.13',
  ],
  Venus: [
    '18.14',
    '18.14',
    '18.15',
    '18.16',
    '18.16',
    '18.15',
    '18.14',
    '18.14',
    '18.16',
    '18.15',
    '18.15',
    '18.16',
  ],
  Saturn: [
    '18.17',
    '18.18',
    '18.17',
    '18.18',
    '18.18',
    '18.17',
    '18.18',
    '18.17',
    '18.19',
    '18.19',
    '18.19',
    '18.19',
  ],
};

const BODY = 'bodily features and marks omitted (STYLE.md: no body parts)';
const MORAL = 'stigmatising clauses omitted (STYLE.md)';
const SPOUSES = 'clause on several spouses omitted (STYLE.md)';

/** Clauses of each verse that the text leaves out, keyed by entry id. */
const OMITTED: Partial<Record<GrahaInSignId, string>> = {
  'graha-in-sign.sun.aries': "commentator's exaltation-degree variant not separated",
  'graha-in-sign.sun.taurus': 'dislike of women omitted (stigmatising, STYLE.md)',
  'graha-in-sign.sun.leo': 'the word for a fool rendered as less book learning',
  'graha-in-sign.sun.virgo': BODY,
  'graha-in-sign.sun.libra': `${MORAL}; wicked deeds rendered as conduct needing watching`,
  'graha-in-sign.sun.scorpio':
    'earning through poison omitted; the alternative reading (earnings become useless) used',
  'graha-in-sign.sun.capricorn': 'enjoying the property of others omitted',
  'graha-in-sign.sun.pisces': `${BODY} (the mole clause)`,
  'graha-in-sign.moon.aries': `${BODY}; sexual clauses, eldest sibling and fear of water omitted`,
  'graha-in-sign.moon.taurus': `${BODY}; ailment, daughters and separation from kin omitted`,
  'graha-in-sign.moon.gemini': `${BODY}; sexual clauses omitted`,
  'graha-in-sign.moon.cancer': `${BODY}; being ruled by women omitted`,
  'graha-in-sign.moon.leo': `${BODY}; ailments, few sons and dislike of women omitted`,
  'graha-in-sign.moon.virgo': `${BODY}; daughters, few sons and enjoying others' property omitted`,
  'graha-in-sign.moon.libra': `${BODY}; sickliness left to the health domain; the name clause omitted`,
  'graha-in-sign.moon.scorpio': `${BODY}; illness in youth omitted (STYLE.md: no age of illness); concealing faults omitted`,
  'graha-in-sign.moon.sagittarius': `${BODY}; inheritance from the father and dislike of kin omitted`,
  'graha-in-sign.moon.capricorn': `${BODY}; ${MORAL}`,
  'graha-in-sign.moon.aquarius': `${BODY}; ${MORAL}`,
  'graha-in-sign.moon.pisces': `${BODY}; ruled by women and hidden treasure omitted`,
  'graha-in-sign.mars.aries': `${BODY}; ${MORAL} (the thief clause)`,
  'graha-in-sign.mars.scorpio': `${BODY}; ${MORAL} (the thief clause)`,
  'graha-in-sign.mars.taurus': `${BODY}; ${MORAL}; ruled by women and timidity omitted`,
  'graha-in-sign.mars.libra': `${BODY}; ${MORAL}; ruled by women and timidity omitted`,
  'graha-in-sign.mars.gemini': 'sons, stinginess and begging omitted',
  'graha-in-sign.mars.virgo': 'sons, stinginess and begging omitted',
  'graha-in-sign.mars.cancer': `${BODY}; wickedness rendered as conduct needing watching`,
  'graha-in-sign.mars.leo': 'few wives and children rendered as a small family',
  'graha-in-sign.mars.aquarius': `${MORAL}; lying rendered as honesty needing watching`,
  'graha-in-sign.mercury.aries': `${MORAL} (gambling, liquor, theft, deceit); the spouse clause omitted`,
  'graha-in-sign.mercury.scorpio': `${MORAL} (gambling, liquor, theft, deceit); the spouse clause omitted`,
  'graha-in-sign.mercury.taurus': SPOUSES,
  'graha-in-sign.mercury.libra': SPOUSES,
  'graha-in-sign.mercury.leo': 'ignorance and the clauses on women omitted',
  'graha-in-sign.jupiter.aries': SPOUSES,
  'graha-in-sign.jupiter.scorpio': SPOUSES,
  'graha-in-sign.jupiter.aquarius':
    'the verse refers to the Moon in Cancer (17.4); only its temperament and wealth clauses are used',
  'graha-in-sign.venus.aries': `${MORAL}; the clause on others' spouses rendered as relationships needing care`,
  'graha-in-sign.venus.scorpio': `${MORAL}; the clause on others' spouses rendered as relationships needing care`,
  'graha-in-sign.venus.capricorn': MORAL,
  'graha-in-sign.venus.aquarius': MORAL,
  'graha-in-sign.venus.cancer': `${SPOUSES}; begging rendered as tight money`,
  'graha-in-sign.saturn.aries': 'the word for a fool rendered as judgement taking time',
  'graha-in-sign.saturn.scorpio':
    'imprisonment and blows rendered as restriction and harsh dealings',
  'graha-in-sign.saturn.gemini': `${MORAL}; the poor painter clause omitted`,
  'graha-in-sign.saturn.virgo': `${MORAL}; the poor painter clause omitted`,
  'graha-in-sign.saturn.taurus': `${SPOUSES}; ${MORAL}`,
  'graha-in-sign.saturn.cancer': `${BODY}; the word for a fool rendered as judgement taking time`,
  'graha-in-sign.saturn.sagittarius': 'clause on the manner of death omitted (STYLE.md)',
  'graha-in-sign.saturn.pisces': 'clause on the manner of death omitted (STYLE.md)',
  'graha-in-sign.saturn.capricorn': `${BODY}; ${MORAL}`,
  'graha-in-sign.saturn.aquarius': `${BODY}; ${MORAL}`,
};

const idOf = (g: Seven, s: SignIndex): GrahaInSignId =>
  `graha-in-sign.${g.toLowerCase() as Lowercase<Seven>}.${SIGNS[s].toLowerCase() as Lowercase<SignName>}`;

/** The 84 entries in graha order (Sun..Saturn), then sign order (Aries..Pisces). */
export const GRAHA_IN_SIGN_ENTRIES: readonly DescriptiveEntry<GrahaInSignId>[] = SEVEN.flatMap(
  (g) =>
    VERSE[g].map((locator, i): DescriptiveEntry<GrahaInSignId> => {
      const id = idOf(g, i as SignIndex);
      const omitted = OMITTED[id];
      return {
        id,
        source: { text: 'Brihat Jataka', locator, locatorChecked: true },
        tradition: 'classical',
        ...(omitted === undefined ? {} : { omitted }),
      };
    }),
);

const BY_ID = new Map(GRAHA_IN_SIGN_ENTRIES.map((e) => [e.id, e]));

/** The seven entries for the chart's D1 signs, Sun to Saturn. Needs no lagna. */
export function describeGrahaInSign(view: FactsView): readonly DescriptiveEntry<GrahaInSignId>[] {
  return SEVEN.flatMap((g) => {
    const e = BY_ID.get(idOf(g, view.planet(g).sign));
    return e === undefined ? [] : [e];
  });
}
