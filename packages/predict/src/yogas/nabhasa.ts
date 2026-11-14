/**
 * The 32 nabhasa yogas of BPHS ch. 35 (Santhanam numbering, checked against
 * https://enjoylearningsanskrit.com/scriptures/parashara/chapter-35): 3 ashraya,
 * 2 dala, 20 akriti and 7 sankhya. Definitions are in 35.7-17 and results in
 * 35.18-49. Only the seven grahas count, never Rahu or Ketu. Houses are
 * whole-sign from the lagna. The choices where the verse is terse are in
 * docs/adr/0024-nabhasa-yogas.md.
 *
 * Not yet wired into catalog.ts / detect.ts: the integrator adds the ids and
 * the 'nabhasa' group to the closed unions in types.ts.
 */
import { GRAHAS } from '@jyotir/engine';
import type { Graha, HouseNumber, SignIndex } from '@jyotir/engine';
import type { FactsView } from '../types.js';
import type { YogaDefinition, YogaFinding, YogaSource } from './types.js';

export type NabhasaYogaId =
  | 'rajju'
  | 'musala'
  | 'nala'
  | 'mala'
  | 'sarpa'
  | 'gada'
  | 'sakata'
  | 'vihaga'
  | 'sringataka'
  | 'hala'
  | 'vajra'
  | 'yava'
  | 'kamala'
  | 'vapi'
  | 'yupa'
  | 'sara'
  | 'shakti'
  | 'danda'
  | 'nauka'
  | 'kuta'
  | 'chatra'
  | 'chapa'
  | 'ardhachandra'
  | 'chakra'
  | 'samudra'
  | 'vallaki'
  | 'damini'
  | 'pasha'
  | 'kedara'
  | 'shoola'
  | 'yuga'
  | 'gola';

export type NabhasaGroup = 'nabhasa';

export interface NabhasaSource extends Omit<YogaSource, 'text'> {
  readonly text: 'BPHS' | 'Brihat Jataka';
}

export type NabhasaDefinition = Omit<YogaDefinition, 'id' | 'group' | 'source'> & {
  readonly id: NabhasaYogaId;
  readonly group: NabhasaGroup;
  readonly source: NabhasaSource;
};

export type NabhasaFinding = Omit<YogaFinding, 'id' | 'group' | 'source'> & {
  readonly id: NabhasaYogaId;
  readonly group: NabhasaGroup;
  readonly source: NabhasaSource;
};

/** BPHS 35, definition verse and result verse, both read in the e-text above. */
const bphs = (def: string, result: number): NabhasaSource => ({
  text: 'BPHS',
  locator: `35.${def}, 35.${String(result)}`,
  locatorChecked: true,
  reviewStatus: 'draft',
});

type Seven = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn';
const SEVEN: readonly Seven[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
/** Natural benefics and malefics, fixed (ADR 0024 item 3, as ADR 0013 item 5). */
const BENEFIC: readonly Seven[] = ['Moon', 'Mercury', 'Jupiter', 'Venus'];
const MALEFIC: readonly Seven[] = ['Sun', 'Mars', 'Saturn'];
const KENDRA: readonly HouseNumber[] = [1, 4, 7, 10];

const mod12 = (n: number): number => ((n % 12) + 12) % 12;
const houseFrom = (anchor: SignIndex, sign: SignIndex): HouseNumber =>
  (mod12(sign - anchor) + 1) as HouseNumber;
/** `len` consecutive houses starting at house `start`. */
const span = (start: number, len: number): HouseNumber[] =>
  Array.from({ length: len }, (_, i) => (mod12(start - 1 + i) + 1) as HouseNumber);
const ord = (n: number): string => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${String(n)}${s[(v - 20) % 10] ?? s[v] ?? 'th'}`;
};
const list = (hs: readonly number[]): string => hs.map(ord).join(', ');

interface Shape {
  readonly id: NabhasaYogaId;
  readonly houses: readonly HouseNumber[];
}

/** Akriti yogas defined as "all seven grahas in exactly these houses, each occupied" (35.9-15). */
const SHAPES: readonly Shape[] = [
  { id: 'sakata', houses: [1, 7] },
  { id: 'vihaga', houses: [4, 10] },
  { id: 'sringataka', houses: [1, 5, 9] },
  { id: 'kamala', houses: [1, 4, 7, 10] },
  { id: 'yupa', houses: span(1, 4) },
  { id: 'sara', houses: span(4, 4) },
  { id: 'shakti', houses: span(7, 4) },
  { id: 'danda', houses: span(10, 4) },
  { id: 'nauka', houses: span(1, 7) },
  { id: 'kuta', houses: span(4, 7) },
  { id: 'chatra', houses: span(7, 7) },
  { id: 'chapa', houses: span(10, 7) },
  { id: 'chakra', houses: [1, 3, 5, 7, 9, 11] },
  { id: 'samudra', houses: [2, 4, 6, 8, 10, 12] },
];
/** Gada: two adjacent kendras (35.9). */
const GADA_PAIRS: readonly (readonly HouseNumber[])[] = [
  [1, 4],
  [4, 7],
  [7, 10],
  [10, 1],
];
/** Hala: the trikonas counted from a house other than the lagna (35.10). */
const HALA_SETS: readonly (readonly HouseNumber[])[] = [
  [2, 6, 10],
  [3, 7, 11],
  [4, 8, 12],
];
/** Ardhachandra: seven houses from a house that is not a kendra (Brihat Jataka ch. 12). */
const ARDHA_STARTS: readonly HouseNumber[] = [2, 3, 5, 6, 8, 9, 11, 12];
/** Sankhya by the number of occupied signs (35.16-17). */
const SANKHYA: Readonly<Record<number, NabhasaYogaId>> = {
  1: 'gola',
  2: 'yuga',
  3: 'shoola',
  4: 'kedara',
  5: 'pasha',
  6: 'damini',
  7: 'vallaki',
};

const ALL7 = 'All seven grahas (Sun to Saturn, no nodes)';
const def = (
  id: NabhasaYogaId,
  name: string,
  sanskrit: string,
  condition: string,
  meaning: string,
  source: NabhasaSource,
  needsLagna = true,
): NabhasaDefinition => ({
  id,
  group: 'nabhasa',
  name: `${name} yoga`,
  sanskrit,
  frame: 'lagna',
  condition,
  meaning,
  source,
  tradition: 'classical',
  needsLagna,
});
const shapeCond = (where: string): string =>
  `${ALL7} in ${where} from the lagna, with each of those houses occupied.`;
const sankhyaCond = (n: string): string =>
  `${ALL7} spread over exactly ${n}, counted only when no dala or akriti nabhasa yoga holds.`;

export const NABHASA_DEFINITIONS: readonly NabhasaDefinition[] = [
  // Ashraya (35.7)
  def(
    'rajju',
    'Rajju',
    'रज्जु योग',
    `${ALL7} in movable signs (Aries, Cancer, Libra, Capricorn).`,
    'The texts read every graha in a movable sign as a liking for travel, good looks and gains away from home, with a tendency to harshness to be kept in check.',
    bphs('7', 18),
    false,
  ),
  def(
    'musala',
    'Musala',
    'मुसल योग',
    `${ALL7} in fixed signs (Taurus, Leo, Scorpio, Aquarius).`,
    'The texts read every graha in a fixed sign as learning, wealth, respect and the favour of those in authority.',
    bphs('7', 19),
    false,
  ),
  def(
    'nala',
    'Nala',
    'नल योग',
    `${ALL7} in dual signs (Gemini, Virgo, Sagittarius, Pisces).`,
    'The texts read every graha in a dual sign as skill, a knack for gathering wealth and an uneven constitution.',
    bphs('7', 20),
    false,
  ),
  // Dala (35.8)
  def(
    'mala',
    'Mala',
    'माला योग',
    'The benefics (Moon, Mercury, Jupiter, Venus) occupy exactly three of the four kendras (1, 4, 7, 10) from the lagna, and no malefic (Sun, Mars, Saturn) is in a kendra.',
    'The texts read benefics holding three angles as comfort, good things to enjoy and a pleasant married life.',
    bphs('8', 21),
  ),
  def(
    'sarpa',
    'Sarpa',
    'सर्प योग',
    'The malefics (Sun, Mars, Saturn) occupy exactly three of the four kendras (1, 4, 7, 10) from the lagna, and no benefic (Moon, Mercury, Jupiter, Venus) is in a kendra.',
    'The texts read malefics holding three angles as a tendency to hardship, scarce means and leaning on others, to be met with steady effort.',
    bphs('8', 22),
  ),
  // Akriti (35.9-15)
  def(
    'gada',
    'Gada',
    'गदा योग',
    shapeCond('two adjacent kendras (1 and 4, 4 and 7, 7 and 10, or 10 and 1)'),
    'The texts read the grahas gathered in two neighbouring angles as effort towards wealth, learning in the scriptures and religious observance.',
    bphs('9', 23),
  ),
  def(
    'sakata',
    'Sakata',
    'शकट योग',
    shapeCond('the 1st and 7th houses'),
    'The texts read the grahas split between the lagna and the 7th as a tendency to poor health and scarce means, a difficulty to be met with patience.',
    bphs('9', 24),
  ),
  def(
    'vihaga',
    'Vihaga',
    'विहग योग',
    shapeCond('the 4th and 10th houses'),
    'The texts read the grahas split between the 4th and the 10th as a restless life of errands and travel, with a quarrelsome streak.',
    bphs('9', 25),
  ),
  def(
    'sringataka',
    'Sringataka',
    'शृङ्गाटक योग',
    shapeCond('the 1st, 5th and 9th houses'),
    'The texts read the grahas in the three trines from the lagna as a contentious nature that still brings comfort, wealth and a good spouse.',
    bphs('10', 26),
  ),
  def(
    'hala',
    'Hala',
    'हल योग',
    shapeCond('one of the trine sets 2, 6, 10 or 3, 7, 11 or 4, 8, 12'),
    'The texts read the grahas in trines from a house other than the lagna as a living from the land or from service, with modest means.',
    bphs('10', 27),
  ),
  def(
    'vajra',
    'Vajra',
    'वज्र योग',
    'The benefics (Moon, Mercury, Jupiter, Venus) all in the 1st and 7th houses and the malefics (Sun, Mars, Saturn) all in the 4th and 10th, with each of the four houses occupied.',
    'The texts read benefics in the lagna and 7th with malefics in the 4th and 10th as comfort early and late in life, with courage and some friction with others.',
    bphs('11', 28),
  ),
  def(
    'yava',
    'Yava',
    'यव योग',
    'The malefics (Sun, Mars, Saturn) all in the 1st and 7th houses and the benefics (Moon, Mercury, Jupiter, Venus) all in the 4th and 10th, with each of the four houses occupied.',
    'The texts read malefics in the lagna and 7th with benefics in the 4th and 10th as devotion, generosity and wealth, with comfort in the middle of life.',
    bphs('11', 29),
  ),
  def(
    'kamala',
    'Kamala',
    'कमल योग',
    shapeCond('the four kendras (1, 4, 7, 10)'),
    'The texts read every graha in the angles as wealth, a good name, clean conduct and high standing.',
    bphs('12', 30),
  ),
  def(
    'vapi',
    'Vapi',
    'वापी योग',
    `${ALL7} outside the kendras, in houses other than 1, 4, 7 and 10 from the lagna.`,
    'The texts read every graha away from the angles as skill with money, steady prosperity and children.',
    bphs('12', 31),
  ),
  def(
    'yupa',
    'Yupa',
    'यूप योग',
    shapeCond('the four houses from the 1st (1 to 4)'),
    'The texts read the grahas in the four houses from the lagna as self-knowledge, devotion to ritual and good conduct.',
    bphs('13', 32),
  ),
  def(
    'sara',
    'Sara',
    'शर योग',
    shapeCond('the four houses from the 4th (4 to 7)'),
    'The texts read the grahas in the four houses from the 4th as a living from crafts or the outdoors, with a hard edge to be softened.',
    bphs('13', 33),
  ),
  def(
    'shakti',
    'Shakti',
    'शक्ति योग',
    shapeCond('the four houses from the 7th (7 to 10)'),
    'The texts read the grahas in the four houses from the 7th as courage alongside a tendency to modest means and setbacks, to be met with persistence.',
    bphs('13', 34),
  ),
  def(
    'danda',
    'Danda',
    'दण्ड योग',
    shapeCond('the four houses from the 10th (10 to 1)'),
    'The texts read the grahas in the four houses from the 10th as a tendency to scarce means and distance from kin, a hardship to be met with patience.',
    bphs('13', 35),
  ),
  def(
    'nauka',
    'Nauka',
    'नौका योग',
    shapeCond('the seven houses from the 1st (1 to 7)'),
    'The texts read the grahas in the seven houses from the lagna as wealth and a known name, with a tendency to hold money too tightly.',
    bphs('14', 36),
  ),
  def(
    'kuta',
    'Kuta',
    'कूट योग',
    shapeCond('the seven houses from the 4th (4 to 10)'),
    'The texts read the grahas in the seven houses from the 4th as a tendency to scarce means and hard dealings, to be met with honest effort.',
    bphs('14', 37),
  ),
  def(
    'chatra',
    'Chatra',
    'छत्र योग',
    shapeCond('the seven houses from the 7th (7 to 1)'),
    'The texts read the grahas in the seven houses from the 7th as kindness, support for others, comfort and high standing.',
    bphs('14', 38),
  ),
  def(
    'chapa',
    'Chapa',
    'चाप योग',
    shapeCond('the seven houses from the 10th (10 to 4)'),
    'The texts read the grahas in the seven houses from the 10th as a restless, risk-taking temperament, with better fortune in the middle of life.',
    bphs('14', 39),
  ),
  def(
    'ardhachandra',
    'Ardhachandra',
    'अर्धचन्द्र योग',
    shapeCond(
      'seven consecutive houses starting from a house that is not a kendra (2, 3, 5, 6, 8, 9, 11 or 12)',
    ),
    'The texts read the grahas in a half-moon of seven houses as good looks, leadership and the favour of those in authority.',
    {
      text: 'Brihat Jataka',
      locator: 'ch. 12 (nābhasa yogas); result BPHS 35.40',
      locatorChecked: false,
      reviewStatus: 'draft',
    },
  ),
  def(
    'chakra',
    'Chakra',
    'चक्र योग',
    shapeCond('the six alternate houses from the 1st (1, 3, 5, 7, 9, 11)'),
    'The texts read the grahas in alternate houses from the lagna as rising to high rank and authority.',
    bphs('15', 41),
  ),
  def(
    'samudra',
    'Samudra',
    'समुद्र योग',
    shapeCond('the six alternate houses from the 2nd (2, 4, 6, 8, 10, 12)'),
    'The texts read the grahas in alternate houses from the 2nd as wealth, enjoyment, children and good conduct.',
    bphs('15', 42),
  ),
  // Sankhya (35.16-17)
  def(
    'vallaki',
    'Vallaki (Veena)',
    'वल्लकी (वीणा) योग',
    sankhyaCond('seven signs'),
    'The texts read the grahas spread over seven signs as a love of music, skill, comfort and a following.',
    bphs('17', 43),
  ),
  def(
    'damini',
    'Damini (Dama)',
    'दामिनी (दाम) योग',
    sankhyaCond('six signs'),
    'The texts read the grahas spread over six signs as generosity, learning, a good name and courage.',
    bphs('17', 44),
  ),
  def(
    'pasha',
    'Pasha',
    'पाश योग',
    sankhyaCond('five signs'),
    'The texts read the grahas spread over five signs as skill and a ready tongue, with a tendency to get bound up in obligations.',
    bphs('17', 45),
  ),
  def(
    'kedara',
    'Kedara',
    'केदार योग',
    sankhyaCond('four signs'),
    'The texts read the grahas spread over four signs as truthfulness, usefulness to many and gains from the land.',
    bphs('16', 46),
  ),
  def(
    'shoola',
    'Shoola',
    'शूल योग',
    sankhyaCond('three signs'),
    'The texts read the grahas spread over three signs as a sharp, combative temperament and modest means, with recognition won through struggle.',
    bphs('16', 47),
  ),
  def(
    'yuga',
    'Yuga',
    'युग योग',
    sankhyaCond('two signs'),
    'The texts read the grahas gathered in two signs as a tendency to scarce means and an unconventional path, to be met with steady effort.',
    bphs('16', 48),
  ),
  def(
    'gola',
    'Gola',
    'गोल योग',
    sankhyaCond('one sign'),
    'The texts read every graha in one sign as strength alongside a tendency to scarce means and little schooling, a hardship to be met with effort.',
    bphs('16', 49),
  ),
];

const DEF_BY_ID = new Map(NABHASA_DEFINITIONS.map((d) => [d.id, d]));
export function nabhasaDefinition(id: NabhasaYogaId): NabhasaDefinition {
  const d = DEF_BY_ID.get(id);
  if (d === undefined) throw new Error(`unknown nabhasa yoga ${id}`);
  return d;
}

/** Every nabhasa yoga present in one time segment, in definition order. */
export function detectNabhasa(view: FactsView): NabhasaFinding[] {
  const lagna = view.lagnaSign();
  const signOf = (g: Seven): SignIndex => view.planet(g).sign;
  const grahaOrder = (gs: readonly Seven[]): Graha[] =>
    GRAHAS.filter((g) => gs.includes(g as Seven));

  const found = new Map<NabhasaYogaId, NabhasaFinding>();
  const push = (id: NabhasaYogaId, grahas: readonly Seven[], via: readonly string[]): void => {
    const d = nabhasaDefinition(id);
    const gs = grahaOrder(grahas);
    found.set(id, {
      id,
      key: id,
      group: 'nabhasa',
      name: d.name,
      sanskrit: d.sanskrit,
      frame: 'lagna',
      grahas: gs,
      houses: lagna === undefined ? [] : gs.map((g) => houseFrom(lagna, view.planet(g).sign)),
      lordships: [],
      via,
      meaning: d.meaning,
      source: d.source,
      tradition: d.tradition,
    });
  };

  // Ashraya: sign quality (movable 0, fixed 1, dual 2 by SignIndex mod 3).
  const qualities = new Set(SEVEN.map((g) => signOf(g) % 3));
  if (qualities.size === 1) {
    const q = [...qualities][0];
    const [id, label] =
      q === 0
        ? (['rajju', 'movable'] as const)
        : q === 1
          ? (['musala', 'fixed'] as const)
          : (['nala', 'dual'] as const);
    push(id, SEVEN, [`all seven in ${label} signs`]);
  }

  if (lagna !== undefined) {
    const h = (g: Seven): HouseNumber => houseFrom(lagna, signOf(g));
    const occupied = new Set(SEVEN.map(h));
    const isShape = (hs: readonly HouseNumber[]): boolean =>
      occupied.size === hs.length && hs.every((x) => occupied.has(x));
    const via = (hs: readonly HouseNumber[]): string[] => [`all seven in houses ${list(hs)}`];

    // Dala (35.8)
    const kendrasWith = (gs: readonly Seven[]): HouseNumber[] =>
      KENDRA.filter((k) => gs.some((g) => h(g) === k));
    const dala = (id: NabhasaYogaId, own: readonly Seven[], other: readonly Seven[]): void => {
      const ks = kendrasWith(own);
      if (ks.length === 3 && kendrasWith(other).length === 0)
        push(
          id,
          own.filter((g) => KENDRA.includes(h(g))),
          [`${id === 'mala' ? 'benefics' : 'malefics'} in kendras ${list(ks)}`],
        );
    };
    dala('mala', BENEFIC, MALEFIC);
    dala('sarpa', MALEFIC, BENEFIC);

    // Akriti (35.9-15, Ardhachandra from Brihat Jataka ch. 12)
    const gada = GADA_PAIRS.find(isShape);
    if (gada) push('gada', SEVEN, via(gada));
    for (const s of SHAPES) if (isShape(s.houses)) push(s.id, SEVEN, via(s.houses));
    const hala = HALA_SETS.find(isShape);
    if (hala) push('hala', SEVEN, via(hala));
    const inAll = (gs: readonly Seven[], hs: readonly HouseNumber[]): boolean =>
      gs.every((g) => hs.includes(h(g)));
    const fourKendrasOccupied = KENDRA.every((k) => occupied.has(k));
    if (fourKendrasOccupied && inAll(BENEFIC, [1, 7]) && inAll(MALEFIC, [4, 10]))
      push('vajra', SEVEN, ['benefics in houses 1st, 7th', 'malefics in houses 4th, 10th']);
    if (fourKendrasOccupied && inAll(MALEFIC, [1, 7]) && inAll(BENEFIC, [4, 10]))
      push('yava', SEVEN, ['malefics in houses 1st, 7th', 'benefics in houses 4th, 10th']);
    if (SEVEN.every((g) => !KENDRA.includes(h(g)))) push('vapi', SEVEN, ['no graha in a kendra']);
    const ardha = ARDHA_STARTS.map((st) => span(st, 7)).find(isShape);
    if (ardha) push('ardhachandra', SEVEN, via(ardha));

    // Sankhya (35.16-17): only when no dala or akriti yoga holds (ADR 0024 item 1).
    const ashraya: readonly NabhasaYogaId[] = ['rajju', 'musala', 'nala'];
    const blocked = [...found.keys()].some((id) => !ashraya.includes(id));
    const n = new Set(SEVEN.map(signOf)).size;
    const sankhya = SANKHYA[n];
    if (!blocked && sankhya !== undefined)
      push(sankhya, SEVEN, [`grahas in ${String(n)} sign${n === 1 ? '' : 's'}`]);
  }

  const order = new Map(NABHASA_DEFINITIONS.map((d, i) => [d.id, i]));
  return [...found.values()].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}
