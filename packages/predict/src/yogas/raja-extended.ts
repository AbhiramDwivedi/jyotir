/**
 * The named raja yogas of BPHS ch. 39 (raja yogas) and ch. 40 (yogas for royal
 * association), and Adhi yoga (BPHS 37.5, Phaladipika 6.42). Only the verse
 * rules that can be evaluated from D1 signs, lordship from the lagna and the
 * engine's whole-sign graha drishti are here (plus one D9 vargottama check,
 * BPHS 39.43). The choices and the verses left out are in
 * docs/adr/0025-raja-and-adhi-yogas.md. The integrator wires these into
 * types.ts, catalog.ts and detect.ts; until then this file stands alone.
 */
import { EXALT, GRAHAS, SIGN_LORDS } from '@jyotir/engine';
import type { Graha, HouseNumber, SignIndex } from '@jyotir/engine';
import type { FactsView } from '../types.js';
import type { YogaDefinition, YogaFinding, YogaLordship, YogaSource } from './types.js';

export type RajaExtendedGroup = 'raja-extended' | 'adhi';

export type RajaExtendedId =
  | 'raja-benefics-1-2-4'
  | 'raja-exalted-in-2nd'
  | 'raja-debilitated-in-3-6-8'
  | 'raja-trika-lords-weak'
  | 'raja-10th-lord-aspects-lagna'
  | 'raja-trika-lord-debilitated-aspects-lagna'
  | 'raja-lords-aspect-lagna'
  | 'raja-debilitated-upachaya'
  | 'raja-5th-9th-lords'
  | 'raja-4th-10th-exchange'
  | 'raja-lords-with-9th-lord'
  | 'raja-4th-10th-with-trikona-lord'
  | 'raja-5th-lord-in-kendra'
  | 'raja-jupiter-9th-venus'
  | 'raja-moon-venus'
  | 'raja-vargottama-lagna'
  | 'raja-exalted-count'
  | 'raja-exalted-benefic-kendra'
  | 'raja-benefics-kendra-malefics-upachaya'
  | 'raja-sambandha-11th-lord'
  | 'raja-sambandha-1st-10th-exchange'
  | 'raja-sambandha-1st-5th-lords'
  | 'adhi'
  | 'lagna-adhi';

export type RajaExtendedSource = Omit<YogaSource, 'text'> & {
  readonly text: 'BPHS' | 'Phaladipika';
};

export type RajaExtendedDefinition = Omit<YogaDefinition, 'id' | 'group' | 'source'> & {
  readonly id: RajaExtendedId;
  readonly group: RajaExtendedGroup;
  readonly source: RajaExtendedSource;
};

export type RajaExtendedFinding = Omit<YogaFinding, 'id' | 'group' | 'source'> & {
  readonly id: RajaExtendedId;
  readonly group: RajaExtendedGroup;
  readonly source: RajaExtendedSource;
};

// Every BPHS locator below was read against the ELS e-text in this session
// (https://enjoylearningsanskrit.com/scriptures/parashara/chapter-37, -39, -40).
// Phaladipika 6.42 was read on wisdomlib (Subrahmanya Sastri translation, ch. 6 page doc1621578).
const src = (text: RajaExtendedSource['text'], locator: string): RajaExtendedSource => ({
  text,
  locator,
  locatorChecked: true,
  reviewStatus: 'draft',
});

const RAJA = 'राजयोग';
const SAMBANDHA = 'राजसम्बन्धयोग';

const def = (
  id: RajaExtendedId,
  name: string,
  condition: string,
  meaning: string,
  locator: string,
  sanskrit = RAJA,
): RajaExtendedDefinition => ({
  id,
  group: 'raja-extended',
  name,
  sanskrit,
  frame: 'lagna',
  condition,
  meaning,
  source: src('BPHS', locator),
  tradition: 'classical',
  needsLagna: true,
});

export const RAJA_EXTENDED_DEFINITIONS: readonly RajaExtendedDefinition[] = [
  def(
    'raja-benefics-1-2-4',
    'Raja yoga (benefics in the 1st, 2nd and 4th)',
    'At least one natural benefic (BPHS 3.10-11) in each of houses 1, 2 and 4 from the lagna, and at least one natural malefic (Rahu and Ketu included) in house 3.',
    'Parashara reads benefics in the first, second and fourth with a malefic in the third as standing equal to a ruler.',
    '39.17',
  ),
  def(
    'raja-exalted-in-2nd',
    'Raja yoga (exalted benefic in the 2nd)',
    'The Moon, Mercury, Jupiter or Venus in its exaltation sign in house 2 from the lagna.',
    'Parashara reads an exalted Moon, Mercury, Jupiter or Venus in the second as a sign of prosperity.',
    '39.18',
  ),
  def(
    'raja-debilitated-in-3-6-8',
    'Raja yoga (debilitated grahas in the 3rd, 6th or 8th)',
    'At least one of the seven grahas in its debilitation sign in house 3, 6 or 8 from the lagna, and the lagna lord in its own or exaltation sign casting graha drishti on the lagna sign.',
    'Parashara reads weak grahas in difficult houses, with a dignified lagna lord watching the lagna, as a rise to authority.',
    '39.19',
  ),
  def(
    'raja-trika-lords-weak',
    'Raja yoga (weak lords of the 6th, 8th and 12th)',
    'Every lord of house 6, 8 or 12 other than the lagna lord is debilitated, in a natural enemy sign or combust, and the lagna lord is in its own or exaltation sign casting graha drishti on the lagna sign.',
    'Parashara reads the lords of difficult houses weakened, with a dignified lagna lord watching the lagna, as a rise to authority.',
    '39.20',
  ),
  def(
    'raja-10th-lord-aspects-lagna',
    'Raja yoga (dignified 10th lord aspects the lagna)',
    'The 10th lord in its own or exaltation sign casting graha drishti on the lagna sign.',
    'Parashara reads a dignified lord of the tenth watching the lagna as a rise to authority.',
    '39.21',
  ),
  def(
    'raja-trika-lord-debilitated-aspects-lagna',
    'Raja yoga (debilitated trika lord aspects the lagna)',
    'A lord of house 6, 8 or 12 in its debilitation sign casting graha drishti on the lagna sign.',
    'Parashara reads even a weakened lord of a difficult house watching the lagna as a support to standing.',
    '39.28',
  ),
  def(
    'raja-lords-aspect-lagna',
    'Raja yoga (lords of the 2nd, 4th, 10th and 11th aspect the lagna)',
    'Every lord of houses 2, 4, 10 and 11 casts graha drishti on the lagna sign.',
    'Parashara reads the lords of wealth, home, work and gains all watching the lagna as standing equal to a ruler.',
    '39.29-30',
  ),
  def(
    'raja-debilitated-upachaya',
    'Raja yoga (debilitated graha in the 3rd, 6th, 8th or 11th)',
    'One of the seven grahas in its debilitation sign in house 3, 6, 8 or 11 from the lagna, or casting graha drishti on the lagna sign.',
    'Parashara reads a weakened graha placed in these houses, or watching the lagna, as standing equal to a ruler.',
    '39.30-31',
  ),
  def(
    'raja-5th-9th-lords',
    'Raja yoga (5th and 9th lords)',
    'The 5th lord and the 9th lord in the same sign or in mutual graha drishti.',
    'Parashara reads the lords of the fifth and ninth joining or facing each other as a rise to authority.',
    '39.33-34',
  ),
  def(
    'raja-4th-10th-exchange',
    'Raja yoga (4th and 10th lords exchanged)',
    'The 4th lord in house 10 and the 10th lord in house 4, two different grahas, with the 5th lord and the 9th lord each casting graha drishti on one of them.',
    'Parashara reads the lords of home and work exchanged, watched by the lords of the fifth and ninth, as a rise to authority.',
    '39.35',
  ),
  def(
    'raja-lords-with-9th-lord',
    'Raja yoga (lords of the 1st, 4th, 5th and 10th with the 9th lord)',
    'The lords of houses 1, 4, 5 and 10 all in the same sign as the 9th lord.',
    'Parashara reads the lords of the lagna, home, children and work joining the lord of fortune as wide renown.',
    '39.36',
  ),
  def(
    'raja-4th-10th-with-trikona-lord',
    'Raja yoga (4th and 10th lords with a 5th or 9th lord)',
    'The 4th lord and the 10th lord, two different grahas, in one sign together with a third graha that owns house 5 or 9.',
    'Parashara reads the lords of home and work joined by the lord of the fifth or ninth as a rise to authority.',
    '39.37',
  ),
  def(
    'raja-5th-lord-in-kendra',
    'Raja yoga (5th lord with the 9th or lagna lord in a kendra)',
    'The 5th lord in one sign with the 9th lord or the lagna lord, a different graha, and that sign is house 1, 4 or 10 from the lagna.',
    'Parashara reads the lord of the fifth joined by the lord of fortune or of the lagna in an angle as a rise to authority.',
    '39.38',
  ),
  def(
    'raja-jupiter-9th-venus',
    'Raja yoga (Jupiter in the 9th with Venus)',
    'Jupiter in its own sign in house 9 from the lagna, in the same sign as Venus.',
    'Parashara reads Jupiter at home in the ninth with Venus as a rise to authority.',
    '39.39',
  ),
  def(
    'raja-moon-venus',
    'Raja yoga (Moon and Venus)',
    'The Moon and Venus each in the 3rd or 11th from the other, or in mutual graha drishti.',
    'Parashara reads the Moon and Venus in this relation as a rise to authority.',
    '39.41',
  ),
  def(
    'raja-vargottama-lagna',
    'Raja yoga (vargottama lagna aspected by four grahas)',
    'The lagna in the same sign in the D1 and the navamsa, and the lagna sign receives graha drishti from at least four of the Sun, Mars, Mercury, Jupiter, Venus and Saturn.',
    'Parashara reads a lagna steady in both charts and watched by four or more grahas as a rise to authority.',
    '39.43',
  ),
  def(
    'raja-exalted-count',
    'Raja yoga (three or more grahas exalted)',
    'At least three of the seven grahas in their exaltation signs; the finding names the grade (three, four or five, six or more).',
    'Parashara reads several exalted grahas as high standing, rising with the number of them.',
    '39.44-46',
  ),
  def(
    'raja-exalted-benefic-kendra',
    'Raja yoga (exalted Jupiter, Venus or Mercury in a kendra)',
    'Jupiter, Venus or Mercury in its exaltation sign in house 1, 4, 7 or 10 from the lagna, in the same sign as another natural benefic.',
    'Parashara reads one exalted benefic in an angle, joined by another benefic, as standing equal to a ruler.',
    '39.47',
  ),
  def(
    'raja-benefics-kendra-malefics-upachaya',
    'Raja yoga (benefics in kendras, malefics in the 3rd, 6th and 11th)',
    'Every natural benefic among the seven grahas in house 1, 4, 7 or 10 from the lagna, and every natural malefic among them in house 3, 6 or 11.',
    'Parashara reads all benefics in the angles and the malefics in the houses of effort as high standing whatever the family background.',
    '39.48',
  ),
  def(
    'raja-sambandha-11th-lord',
    'Raja sambandha yoga (11th lord aspects the 11th)',
    'The 11th lord casts graha drishti on house 11, and no natural malefic occupies or casts graha drishti on house 10.',
    'Parashara reads the lord of gains watching its own house, with the tenth clear of malefics, as a leading place in the service of those in power.',
    '40.2',
    SAMBANDHA,
  ),
  def(
    'raja-sambandha-1st-10th-exchange',
    'Raja sambandha yoga (lagna and 10th lords exchanged)',
    'The lagna lord in house 10 and the 10th lord in house 1, two different grahas.',
    'Parashara reads the lords of the lagna and the tenth exchanged as a strong tie with those in power.',
    '40.13',
    SAMBANDHA,
  ),
  def(
    'raja-sambandha-1st-5th-lords',
    'Raja sambandha yoga (lagna and 5th lords together)',
    'The lagna lord and the 5th lord in the same sign, which is house 1, 4, 5, 7, 9 or 10 from the lagna.',
    'Parashara reads the lords of the lagna and the fifth joined in an angle or trine as friendship with those in power.',
    '40.15',
    SAMBANDHA,
  ),
  {
    id: 'adhi',
    group: 'adhi',
    name: 'Adhi yoga',
    sanskrit: 'अधियोग',
    frame: 'moon',
    condition:
      'Mercury, Jupiter and Venus all in houses 6, 7 or 8 from the Moon, in any distribution; the grade by strength is not evaluated.',
    meaning:
      'Parashara reads the benefics around the seventh from the Moon as leadership, ranging from command to high office with their strength.',
    source: src('BPHS', '37.5'),
    tradition: 'classical',
    needsLagna: false,
  },
  {
    id: 'lagna-adhi',
    group: 'adhi',
    name: 'Adhi yoga from the lagna',
    sanskrit: 'लग्नाधियोग',
    frame: 'lagna',
    condition:
      'Mercury, Jupiter and Venus all in houses 6, 7 or 8 from the lagna, in any distribution.',
    meaning:
      'Mantreswara reads the benefics around the seventh from the lagna, as from the Moon, as leadership and lasting means.',
    source: src('Phaladipika', '6.42'),
    tradition: 'classical',
    needsLagna: true,
  },
];

const BY_ID = new Map(RAJA_EXTENDED_DEFINITIONS.map((d) => [d.id, d]));
/** The definition for an id; total because the table has one entry per id. */
export function rajaExtendedDefinition(id: RajaExtendedId): RajaExtendedDefinition {
  const d = BY_ID.get(id);
  if (d === undefined) throw new Error(`no definition for ${id}`);
  return d;
}

type Seven = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn';
const SEVEN: readonly Seven[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const ADHI_BENEFICS: readonly Graha[] = ['Mercury', 'Jupiter', 'Venus'];
const HOUSES: readonly HouseNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const KENDRA: readonly HouseNumber[] = [1, 4, 7, 10];
const ADHI_HOUSES: readonly HouseNumber[] = [6, 7, 8];

const mod12 = (n: number): SignIndex => (((n % 12) + 12) % 12) as SignIndex;
const houseFrom = (anchor: SignIndex, sign: SignIndex): HouseNumber =>
  (mod12(sign - anchor) + 1) as HouseNumber;
const exalted = (g: Seven, s: SignIndex): boolean => EXALT[g] === s;
const debilitated = (g: Seven, s: SignIndex): boolean => mod12(EXALT[g] + 6) === s;
const ownOrExalted = (g: Seven, s: SignIndex): boolean => SIGN_LORDS[s] === g || exalted(g, s);
const byGrahaOrder = (gs: readonly Graha[]): Graha[] => GRAHAS.filter((g) => gs.includes(g));
const ord = (n: number): string => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${String(n)}${s[(v - 20) % 10] ?? s[v] ?? 'th'}`;
};

/** Every BPHS ch. 39-40 raja yoga and Adhi yoga present in one time segment, in table order. */
export function detectRajaExtended(view: FactsView): RajaExtendedFinding[] {
  const sign = (g: Graha): SignIndex => view.planet(g).sign;
  const lagna = view.lagnaSign();
  const moon = sign('Moon');
  const out: RajaExtendedFinding[] = [];

  const lordshipOf = (g: Graha): HouseNumber[] =>
    lagna === undefined ? [] : HOUSES.filter((h) => SIGN_LORDS[mod12(lagna + h - 1)] === g);
  const push = (
    id: RajaExtendedId,
    keyPart: string,
    grahas: readonly Graha[],
    via: readonly string[],
    withLordships = false,
  ): void => {
    const d = rajaExtendedDefinition(id);
    const gs = byGrahaOrder(grahas);
    const anchor = d.frame === 'moon' ? moon : lagna;
    out.push({
      id,
      key: keyPart === '' ? id : `${id}:${keyPart}`,
      group: d.group,
      name: d.name,
      sanskrit: d.sanskrit,
      frame: d.frame,
      grahas: gs,
      houses: anchor === undefined ? [] : gs.map((g) => houseFrom(anchor, sign(g))),
      lordships: withLordships
        ? gs.map((g): YogaLordship => ({ graha: g, houses: lordshipOf(g) }))
        : [],
      via,
      meaning: d.meaning,
      source: d.source,
      tradition: d.tradition,
    });
  };

  const adhi = (id: 'adhi' | 'lagna-adhi', anchor: SignIndex, label: string): void => {
    const hs = ADHI_BENEFICS.map((g) => houseFrom(anchor, sign(g)));
    if (hs.every((h) => ADHI_HOUSES.includes(h)))
      push(
        id,
        '',
        ADHI_BENEFICS,
        ADHI_BENEFICS.map((g, i) => `${g} ${ord(hs[i] ?? 0)} from the ${label}`),
      );
  };
  // BPHS 37.5: from the Moon. Needs no birth time.
  adhi('adhi', moon, 'Moon');

  if (lagna === undefined) return out;

  const house = (g: Graha): HouseNumber => houseFrom(lagna, sign(g));
  const lord = (h: HouseNumber): Seven => SIGN_LORDS[mod12(lagna + h - 1)] as Seven;
  const benefic = (g: Graha): boolean => view.nature(g) === 'benefic';
  const malefic = (g: Graha): boolean => view.nature(g) === 'malefic';
  const aspects = (from: Graha, to: Graha): boolean => view.aspectorsOfGraha(to).includes(from);
  const aspectsSign = (from: Graha, s: SignIndex): boolean =>
    view.aspectorsOfSign(s).includes(from);
  const aspectsLagna = (g: Graha): boolean => aspectsSign(g, lagna);
  const mutual = (a: Graha, b: Graha): boolean => aspects(a, b) && aspects(b, a);
  const together = (a: Graha, b: Graha): boolean => a !== b && sign(a) === sign(b);
  const inHouse = (h: HouseNumber): Graha[] => GRAHAS.filter((g) => house(g) === h);
  const lagnaLord = lord(1);
  const dignifiedLagnaLordAspects =
    ownOrExalted(lagnaLord, sign(lagnaLord)) && aspectsLagna(lagnaLord);
  const at = (g: Graha): string => `${g} in the ${ord(house(g))}`;

  // 39.17: benefics in 1, 2 and 4, a malefic in 3.
  {
    const b1 = inHouse(1).filter(benefic);
    const b2 = inHouse(2).filter(benefic);
    const m3 = inHouse(3).filter(malefic);
    const b4 = inHouse(4).filter(benefic);
    if (b1.length > 0 && b2.length > 0 && m3.length > 0 && b4.length > 0) {
      const gs = [...b1, ...b2, ...m3, ...b4];
      push('raja-benefics-1-2-4', '', gs, byGrahaOrder(gs).map(at));
    }
  }

  // 39.18: an exalted Moon, Mercury, Jupiter or Venus in the 2nd.
  for (const g of ['Moon', 'Mercury', 'Jupiter', 'Venus'] as const)
    if (house(g) === 2 && exalted(g, sign(g)))
      push('raja-exalted-in-2nd', g, [g], [`${g} exalted in the 2nd`]);

  // 39.19: debilitated grahas in 3, 6, 8 and a dignified lagna lord aspecting the lagna.
  if (dignifiedLagnaLordAspects) {
    const weak = SEVEN.filter((g) => [3, 6, 8].includes(house(g)) && debilitated(g, sign(g)));
    if (weak.length > 0)
      push(
        'raja-debilitated-in-3-6-8',
        '',
        [...weak, lagnaLord],
        [
          ...weak.map((g) => `${g} debilitated in the ${ord(house(g))}`),
          `${lagnaLord}, lagna lord, aspects the lagna`,
        ],
        true,
      );
  }

  // 39.20: the trika lords weak, and a dignified lagna lord aspecting the lagna.
  if (dignifiedLagnaLordAspects) {
    const trika = [...new Set([lord(6), lord(8), lord(12)])].filter((g) => g !== lagnaLord);
    const why = (g: Seven): string | undefined =>
      debilitated(g, sign(g))
        ? 'debilitated'
        : view.planet(g).dignity === 'enemy'
          ? 'in an enemy sign'
          : view.planet(g).combust
            ? 'combust'
            : undefined;
    const reasons = trika.map(why);
    if (trika.length > 0 && reasons.every((r) => r !== undefined))
      push(
        'raja-trika-lords-weak',
        '',
        [...trika, lagnaLord],
        [
          ...trika.map((g, i) => `${g} ${reasons[i] ?? ''}`),
          `${lagnaLord}, lagna lord, aspects the lagna`,
        ],
        true,
      );
  }

  // 39.21 (first half): a dignified 10th lord aspecting the lagna.
  {
    const l10 = lord(10);
    if (ownOrExalted(l10, sign(l10)) && aspectsLagna(l10))
      push(
        'raja-10th-lord-aspects-lagna',
        l10,
        [l10],
        [`${l10}, 10th lord, aspects the lagna`],
        true,
      );
  }

  // 39.28: a debilitated lord of 6, 8 or 12 aspecting the lagna.
  for (const g of [...new Set([lord(6), lord(8), lord(12)])])
    if (debilitated(g, sign(g)) && aspectsLagna(g))
      push(
        'raja-trika-lord-debilitated-aspects-lagna',
        g,
        [g],
        [`${g} debilitated, aspects the lagna`],
        true,
      );

  // 39.29: the lords of 4, 10, 2 and 11 all aspect the lagna.
  {
    const lords = [...new Set([lord(2), lord(4), lord(10), lord(11)])];
    if (lords.every(aspectsLagna))
      push(
        'raja-lords-aspect-lagna',
        '',
        lords,
        lords.map((g) => `${g} aspects the lagna`),
        true,
      );
  }

  // 39.30-31: a debilitated graha in 3, 6, 8 or 11, or aspecting the lagna.
  for (const g of SEVEN) {
    if (!debilitated(g, sign(g))) continue;
    const via = [
      ...([3, 6, 8, 11].includes(house(g)) ? [`${g} debilitated in the ${ord(house(g))}`] : []),
      ...(aspectsLagna(g) ? [`${g} debilitated, aspects the lagna`] : []),
    ];
    if (via.length > 0) push('raja-debilitated-upachaya', g, [g], via);
  }

  // 39.33-34: the 5th and 9th lords joined or in mutual aspect.
  {
    const [a, b] = [lord(5), lord(9)];
    const via = [
      ...(together(a, b) ? ['conjunction'] : []),
      ...(a !== b && mutual(a, b) ? ['mutual aspect'] : []),
    ];
    if (via.length > 0) push('raja-5th-9th-lords', '', [a, b], via, true);
  }

  // 39.35: the 4th and 10th lords exchanged, each of the 5th and 9th lords aspecting one of them.
  {
    const [l4, l10] = [lord(4), lord(10)];
    const pair = [l4, l10];
    const watches = (w: Graha): boolean => pair.some((p) => p !== w && aspects(w, p));
    if (l4 !== l10 && house(l4) === 10 && house(l10) === 4 && watches(lord(5)) && watches(lord(9)))
      push(
        'raja-4th-10th-exchange',
        '',
        [l4, l10, lord(5), lord(9)],
        [`${l4} in the 10th`, `${l10} in the 4th`, `${lord(5)} and ${lord(9)} aspect them`],
        true,
      );
  }

  // 39.36: the lords of 1, 4, 5 and 10 with the 9th lord.
  {
    const gs = [...new Set([lord(1), lord(4), lord(5), lord(10), lord(9)])];
    if (gs.length > 1 && gs.every((g) => sign(g) === sign(lord(9))))
      push('raja-lords-with-9th-lord', '', gs, [`all in the ${ord(house(lord(9)))}`], true);
  }

  // 39.37: the 4th and 10th lords with a third graha owning the 5th or 9th.
  {
    const [l4, l10] = [lord(4), lord(10)];
    if (together(l4, l10)) {
      const third = [...new Set([lord(5), lord(9)])].filter(
        (g) => g !== l4 && g !== l10 && sign(g) === sign(l4),
      );
      if (third.length > 0)
        push(
          'raja-4th-10th-with-trikona-lord',
          '',
          [l4, l10, ...third],
          [`conjunction in the ${ord(house(l4))}`],
          true,
        );
    }
  }

  // 39.38: the 5th lord with the 9th or lagna lord, in house 1, 4 or 10.
  {
    const l5 = lord(5);
    const partners = [...new Set([lord(9), lagnaLord])].filter((g) => together(l5, g));
    if (partners.length > 0 && [1, 4, 10].includes(house(l5)))
      push(
        'raja-5th-lord-in-kendra',
        '',
        [l5, ...partners],
        [`conjunction in the ${ord(house(l5))}`],
        true,
      );
  }

  // 39.39: Jupiter in its own sign in the 9th, with Venus.
  if (
    house('Jupiter') === 9 &&
    SIGN_LORDS[sign('Jupiter')] === 'Jupiter' &&
    together('Jupiter', 'Venus')
  )
    push(
      'raja-jupiter-9th-venus',
      '',
      ['Jupiter', 'Venus'],
      ['Jupiter in own sign in the 9th, with Venus'],
    );

  // 39.41: the Moon and Venus 3rd and 11th from each other, or in mutual aspect.
  {
    const rel = houseFrom(sign('Moon'), sign('Venus'));
    const via = [
      ...(rel === 3 || rel === 11 ? [`Venus ${ord(rel)} from the Moon`] : []),
      ...(mutual('Moon', 'Venus') ? ['mutual aspect'] : []),
    ];
    if (via.length > 0) push('raja-moon-venus', '', ['Moon', 'Venus'], via);
  }

  // 39.43: a vargottama lagna aspected by four or more grahas other than the Moon.
  if (view.vargaLagnaSign('D9') === lagna) {
    const watchers = SEVEN.filter((g) => g !== 'Moon' && aspectsLagna(g));
    if (watchers.length >= 4)
      push('raja-vargottama-lagna', '', watchers, [
        'lagna vargottama',
        `${String(watchers.length)} grahas aspect the lagna`,
      ]);
  }

  // 39.44-46: three or more grahas exalted, graded by the count.
  {
    const ex = SEVEN.filter((g) => exalted(g, sign(g)));
    if (ex.length >= 3) {
      const grade =
        ex.length >= 6
          ? 'six or more exalted'
          : ex.length >= 4
            ? 'four or five exalted'
            : 'three exalted';
      push('raja-exalted-count', '', ex, [grade]);
    }
  }

  // 39.47: exalted Jupiter, Venus or Mercury in a kendra, joined by a benefic.
  for (const g of ['Mercury', 'Jupiter', 'Venus'] as const) {
    if (!exalted(g, sign(g)) || !KENDRA.includes(house(g))) continue;
    const with_ = GRAHAS.filter((x) => together(g, x) && benefic(x));
    if (with_.length > 0)
      push(
        'raja-exalted-benefic-kendra',
        g,
        [g, ...with_],
        [`${g} exalted in the ${ord(house(g))}`, `joined by ${with_.join(' and ')}`],
      );
  }

  // 39.48: every benefic in a kendra, every malefic in 3, 6 or 11 (the seven grahas).
  {
    const bs = SEVEN.filter(benefic);
    const ms = SEVEN.filter(malefic);
    if (
      bs.length > 0 &&
      bs.every((g) => KENDRA.includes(house(g))) &&
      ms.every((g) => [3, 6, 11].includes(house(g)))
    )
      push('raja-benefics-kendra-malefics-upachaya', '', SEVEN, SEVEN.map(at));
  }

  // 40.2: the 11th lord aspects the 11th, the 10th free of malefics.
  {
    const l11 = lord(11);
    const tenth = mod12(lagna + 9);
    const afflicted = GRAHAS.filter(
      (g) => malefic(g) && (sign(g) === tenth || aspectsSign(g, tenth)),
    );
    if (aspectsSign(l11, mod12(lagna + 10)) && afflicted.length === 0)
      push(
        'raja-sambandha-11th-lord',
        '',
        [l11],
        [`${l11}, 11th lord, aspects the 11th`, 'no malefic in or aspecting the 10th'],
        true,
      );
  }

  // 40.13: the lagna and 10th lords exchanged.
  {
    const l10 = lord(10);
    if (lagnaLord !== l10 && house(lagnaLord) === 10 && house(l10) === 1)
      push(
        'raja-sambandha-1st-10th-exchange',
        '',
        [lagnaLord, l10],
        [`${lagnaLord} in the 10th`, `${l10} in the 1st`],
        true,
      );
  }

  // 40.15: the lagna and 5th lords together in a kendra or trikona.
  {
    const l5 = lord(5);
    if (together(lagnaLord, l5) && [1, 4, 5, 7, 9, 10].includes(house(l5)))
      push(
        'raja-sambandha-1st-5th-lords',
        '',
        [lagnaLord, l5],
        [`conjunction in the ${ord(house(l5))}`],
        true,
      );
  }

  // Phaladipika 6.42: Adhi yoga from the lagna.
  adhi('lagna-adhi', lagna, 'lagna');

  return out;
}
