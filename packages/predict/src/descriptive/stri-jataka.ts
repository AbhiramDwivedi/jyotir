/**
 * Stri jataka (BPHS ch. 80, female horoscopy; ADR 0031): the chapter's readings of temperament,
 * fortune, marriage and family, read for the native herself. The caller decides that the chart is
 * a woman's; this module does not look at gender. Mangal dosha (80.47-49) lives in
 * popular/mangal.ts and is not repeated here. Widowhood, death, verdicts on chastity or character
 * and readings that predict harm are left out (ADR 0031 lists each verse). Pure: reads D1 signs,
 * whole-sign houses from the lagna, the D9 7th, graha drishti, natural nature and Shadbala.
 */
import { SIGN_LORDS } from '@jyotir/engine';
import type { Graha, SignIndex } from '@jyotir/engine';
import type { FactsView } from '../types.js';

export interface DescriptiveSource {
  readonly text: 'BPHS';
  /** chapter.verse in the Santhanam numbering of the enjoylearningsanskrit.com e-text. */
  readonly locator: string;
  readonly locatorChecked: boolean;
}

export interface DescriptiveEntry<Id extends string> {
  readonly id: Id;
  readonly source: DescriptiveSource;
  readonly tradition: 'classical' | 'popular';
  /** A clause of the verse left out, and why. */
  readonly omitted?: string;
}

export type StriJatakaId =
  | 'stri-jataka.temperament.even'
  | 'stri-jataka.temperament.even-gentle-aspect'
  | 'stri-jataka.temperament.odd'
  | 'stri-jataka.temperament.mixed'
  | 'stri-jataka.spouse.sun'
  | 'stri-jataka.spouse.moon'
  | 'stri-jataka.spouse.mars'
  | 'stri-jataka.spouse.mercury'
  | 'stri-jataka.spouse.jupiter'
  | 'stri-jataka.spouse.venus'
  | 'stri-jataka.spouse.saturn'
  | 'stri-jataka.marriage.movable-empty'
  | 'stri-jataka.marriage.gentle-occupants'
  | 'stri-jataka.marriage.gentle-ninth-part'
  | 'stri-jataka.family.mercury-rising-moon-venus'
  | 'stri-jataka.fortune.moon-mercury-venus-rising'
  | 'stri-jataka.fortune.jupiter-rising'
  | 'stri-jataka.learning.four-strong'
  | 'stri-jataka.calling.renunciation';

const bphs = (locator: string): DescriptiveSource => ({
  text: 'BPHS',
  locator,
  locatorChecked: true,
});

/** Catalogue order is the order describeStriJataka returns entries in. */
export const STRI_JATAKA_ENTRIES: readonly DescriptiveEntry<StriJatakaId>[] = [
  { id: 'stri-jataka.temperament.even', source: bphs('80.5'), tradition: 'classical' },
  {
    id: 'stri-jataka.temperament.even-gentle-aspect',
    source: bphs('80.6'),
    tradition: 'classical',
  },
  {
    id: 'stri-jataka.temperament.odd',
    source: bphs('80.6-7'),
    tradition: 'classical',
    omitted:
      'duhshila under malefic aspect (80.6) and gunairhina with malefics (80.7): character verdicts (ADR 0031)',
  },
  { id: 'stri-jataka.temperament.mixed', source: bphs('80.7'), tradition: 'classical' },
  {
    id: 'stri-jataka.spouse.sun',
    source: bphs('80.24'),
    tradition: 'classical',
    omitted: 'ativamriduh ("very harsh") softened to "firm in manner" (ADR 0031)',
  },
  {
    id: 'stri-jataka.spouse.moon',
    source: bphs('80.25'),
    tradition: 'classical',
    omitted: 'kami ("passionate") left out as a verdict on conduct',
  },
  {
    id: 'stri-jataka.spouse.mars',
    source: bphs('80.22'),
    tradition: 'classical',
    omitted: 'strilolah, a verdict on the spouse’s fidelity (ADR 0031)',
  },
  { id: 'stri-jataka.spouse.mercury', source: bphs('80.22'), tradition: 'classical' },
  { id: 'stri-jataka.spouse.jupiter', source: bphs('80.23'), tradition: 'classical' },
  {
    id: 'stri-jataka.spouse.venus',
    source: bphs('80.23'),
    tradition: 'classical',
    omitted: 'strijanavallabhah ("favoured by women"), a fidelity hint (ADR 0031)',
  },
  {
    id: 'stri-jataka.spouse.saturn',
    source: bphs('80.24'),
    tradition: 'classical',
    omitted: 'murkhah ("foolish"), a disparaging verdict on the spouse (ADR 0031)',
  },
  {
    id: 'stri-jataka.marriage.movable-empty',
    source: bphs('80.17'),
    tradition: 'classical',
    omitted: 'kapurusha and kliba clauses: disparaging verdicts on the spouse (ADR 0031)',
  },
  {
    id: 'stri-jataka.marriage.gentle-occupants',
    source: bphs('80.19'),
    tradition: 'classical',
    omitted:
      'sati (a chastity verdict), the widowhood clause for malefics and the remarriage clause for mixed planets (ADR 0031)',
  },
  {
    id: 'stri-jataka.marriage.gentle-ninth-part',
    source: bphs('80.35'),
    tradition: 'classical',
    omitted: '80.35a, Mars’s navamsa in the 7th aspected by Saturn: a bodily affliction (STYLE.md)',
  },
  {
    id: 'stri-jataka.family.mercury-rising-moon-venus',
    source: bphs('80.36'),
    tradition: 'classical',
  },
  {
    id: 'stri-jataka.fortune.moon-mercury-venus-rising',
    source: bphs('80.37'),
    tradition: 'classical',
  },
  { id: 'stri-jataka.fortune.jupiter-rising', source: bphs('80.37'), tradition: 'classical' },
  { id: 'stri-jataka.learning.four-strong', source: bphs('80.52'), tradition: 'classical' },
  {
    id: 'stri-jataka.calling.renunciation',
    source: bphs('80.53'),
    tradition: 'classical',
    omitted: 'the kind of renunciation by the malefic is not rendered',
  },
];

const BY_ID = new Map(STRI_JATAKA_ENTRIES.map((e) => [e.id, e]));
const ORDER = new Map(STRI_JATAKA_ENTRIES.map((e, i) => [e.id, i]));

/** SignIndex 0 is Aries, an odd sign; odd indices are the even (sama) signs. */
const isEven = (s: SignIndex): boolean => s % 2 === 1;
/** Aries, Cancer, Libra, Capricorn: the movable (chara) signs. */
const isMovable = (s: SignIndex): boolean => s % 3 === 0;
const SPOUSE_ID: Readonly<Record<string, StriJatakaId>> = {
  Sun: 'stri-jataka.spouse.sun',
  Moon: 'stri-jataka.spouse.moon',
  Mars: 'stri-jataka.spouse.mars',
  Mercury: 'stri-jataka.spouse.mercury',
  Jupiter: 'stri-jataka.spouse.jupiter',
  Venus: 'stri-jataka.spouse.venus',
  Saturn: 'stri-jataka.spouse.saturn',
};
const FOUR: readonly Graha[] = ['Mars', 'Mercury', 'Jupiter', 'Venus'];

/** The BPHS 80 entries that apply to one time segment, in catalogue order; [] without the lagna. */
export function describeStriJataka(view: FactsView): readonly DescriptiveEntry<StriJatakaId>[] {
  const lagna = view.lagnaSign();
  if (lagna === undefined) return [];
  const moon = view.planet('Moon').sign;
  const benefic = (g: Graha): boolean => view.nature(g) === 'benefic';
  const malefic = (g: Graha): boolean => view.nature(g) === 'malefic';
  const inHouse = (h: 1 | 7 | 9): readonly Graha[] => view.occupants('lagna', h) ?? [];
  const ids = new Set<StriJatakaId>();

  // 80.5-7: the lagna and the Moon in even or odd signs.
  if (isEven(lagna) && isEven(moon)) {
    ids.add('stri-jataka.temperament.even');
    // 80.6a continues the even case: both aspected by benefics.
    if (view.aspectorsOfSign(lagna).some(benefic) && view.aspectorsOfGraha('Moon').some(benefic))
      ids.add('stri-jataka.temperament.even-gentle-aspect');
  } else if (!isEven(lagna) && !isEven(moon)) ids.add('stri-jataka.temperament.odd');
  else ids.add('stri-jataka.temperament.mixed');

  // 80.22-25: the 7th sign, and the navamsa of the 7th (the 7th from the D9 lagna), by its lord.
  const seventh = view.houseSign('lagna', 7);
  const seventhD9 = view.houseSign('D9', 7);
  for (const s of [seventh, seventhD9]) {
    const id = s === undefined ? undefined : SPOUSE_ID[SIGN_LORDS[s] ?? ''];
    if (id) ids.add(id);
  }

  // 80.17: the 7th in a movable sign with no occupant.
  const occ7 = inHouse(7);
  if (seventh !== undefined && isMovable(seventh) && occ7.length === 0)
    ids.add('stri-jataka.marriage.movable-empty');
  // 80.19b: benefics (only) in the 7th.
  if (occ7.length > 0 && occ7.every(benefic)) ids.add('stri-jataka.marriage.gentle-occupants');
  // 80.35b: the 7th navamsa is a benefic's; read as Jupiter's or Venus's (ADR 0031).
  if (seventhD9 !== undefined && ['Jupiter', 'Venus'].includes(SIGN_LORDS[seventhD9] ?? ''))
    ids.add('stri-jataka.marriage.gentle-ninth-part');

  // 80.36: a sign of Mercury rising, with the Moon and Venus in it.
  const occ1 = inHouse(1);
  if (SIGN_LORDS[lagna] === 'Mercury' && occ1.includes('Moon') && occ1.includes('Venus'))
    ids.add('stri-jataka.family.mercury-rising-moon-venus');
  // 80.37: the Moon, Mercury and Venus in the lagna; Jupiter in the lagna.
  if (occ1.includes('Moon') && occ1.includes('Mercury') && occ1.includes('Venus'))
    ids.add('stri-jataka.fortune.moon-mercury-venus-rising');
  if (occ1.includes('Jupiter')) ids.add('stri-jataka.fortune.jupiter-rising');

  // 80.52: Mars, Mercury, Jupiter and Venus strong (Shadbala minimum met), the lagna in an even sign.
  if (isEven(lagna) && FOUR.every((g) => view.shadbala(g)?.meetsMinimum === true))
    ids.add('stri-jataka.learning.four-strong');

  // 80.53: a malefic in the 7th and any graha in the 9th.
  if (occ7.some(malefic) && inHouse(9).length > 0) ids.add('stri-jataka.calling.renunciation');

  return [...ids]
    .sort((a, b) => (ORDER.get(a) ?? 0) - (ORDER.get(b) ?? 0))
    .flatMap((id) => {
      const e = BY_ID.get(id);
      return e ? [e] : [];
    });
}
