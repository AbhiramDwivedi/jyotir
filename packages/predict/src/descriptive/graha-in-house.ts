/**
 * Graha in house (ADR 0030): what the texts read for each of the nine grahas in each of the
 * twelve whole-sign houses counted from the lagna. 107 entries (the Moon in the 8th has none); the English text lives in
 * content/en/descriptive/graha-in-house.json under the same ids.
 *
 * Sources. Phaladipika ch. 8 (Mantreswara) gives every graha, Rahu and Ketu included, in every
 * house; its verse numbers follow V. Subrahmanya Sastri's edition (1950), checked against the
 * archive.org scans. BPHS (Santhanam numbering, checked against the enjoylearningsanskrit.com
 * e-text) gives a usable single-graha result only for the Moon, Jupiter and Venus in the 7th
 * (18.7, 18.8, 18.3); those three cite BPHS. ADR 0030 lists the BPHS verses left aside and why.
 */
import { GRAHAS } from '@jyotir/engine';
import type { Graha, HouseNumber } from '@jyotir/engine';
import type { FactsView } from '../types.js';
import type { DescriptiveEntry } from './types.js';

type GrahaKey = Lowercase<Graha>;
export type GrahaInHouseId = `graha-in-house.${GrahaKey}.${HouseNumber}`;

const LONG_LIFE = 'longevity clause omitted (STYLE.md section 2)';
const SHORT_LIFE = 'short-life clause omitted (STYLE.md section 2)';
const FATHER = "loss-of-father clause omitted (a parent's death, STYLE.md section 2)";
const MOTHER = "loss-of-mother clause omitted (a parent's death, STYLE.md section 2)";
const WIFE = 'loss-of-wife clause omitted (widowhood, STYLE.md section 2)';
const NO_WIFE = "'without a wife' said gently as plans for marriage taking longer to settle";
const NO_CHILD = 'said gently as plans for a family needing more patience';
const NONE_IN_PLACE = 'nothing put in its place';
const BODY = 'disease and body-part clause omitted (STYLE.md section 2)';
const EIGHTH = 'no health read from this house (STYLE.md section 2)';
const join = (...xs: string[]): string => xs.join('; ');

/** [Phaladipika 8 verse, omitted] per house 1..12. */
type Row = readonly (readonly [string, string?])[];

const PHALADIPIKA: Readonly<Record<Graha, Row>> = {
  Sun: [
    [
      '8.1',
      join(
        'scanty-hair and eye clauses omitted (body parts)',
        'the Libra-lagna clause on poverty and children omitted',
      ),
    ],
    ['8.2'],
    ['8.2', "'inimical to relations' rendered as strained ties with kin"],
    ['8.2'],
    ['8.3', join(SHORT_LIFE, `'without sons' ${NO_CHILD}`)],
    ['8.3'],
    ['8.3', join("'deformed' omitted (STYLE.md section 2)", NO_WIFE)],
    ['8.3', join(LONG_LIFE, 'eyesight clause omitted', EIGHTH)],
    ['8.4', FATHER],
    ['8.4', "'he will be a king' rendered as a mark of authority"],
    ['8.4', LONG_LIFE],
    ['8.4', join('eyesight clause omitted (body parts)', `'without children' ${NO_CHILD}`)],
  ],
  Moon: [
    ['8.5', LONG_LIFE],
    ['8.5', "'defective of some limb' omitted (body parts)"],
    ['8.5'],
    ['8.6'],
    ['8.6'],
    ['8.6', join(SHORT_LIFE, BODY)],
    ['8.6'],
    ['8.7', join('the whole result (illness and short life) omitted', EIGHTH, 'no entry')],
    ['8.7'],
    ['8.7'],
    ['8.7', LONG_LIFE],
    ['8.7'],
  ],
  Mars: [
    ['8.8', join('injured-limb clause omitted (body parts)', SHORT_LIFE)],
    ['8.8', "'ugly-faced' omitted (STYLE.md section 2)"],
    ['8.8'],
    ['8.8', MOTHER],
    ['8.9', `'without children' ${NO_CHILD}`],
    ['8.9'],
    [
      '8.9',
      join(
        "'affliction through disease' kept only as a vague health tendency",
        WIFE,
        NONE_IN_PLACE,
      ),
    ],
    [
      '8.9',
      join("'deformed body' omitted", SHORT_LIFE, "'cursed by the people' rendered as disapproval"),
    ],
    [
      '8.10',
      join(
        "'fatherless' omitted (a parent's death)",
        'homicide clause omitted (killing, STYLE.md section 4)',
      ),
    ],
    ['8.10', "'cruel' left out"],
    ['8.10'],
    [
      '8.10',
      join('eye clause omitted (body parts)', NO_WIFE, "'mean wretch' omitted (stigmatising)"),
    ],
  ],
  Mercury: [
    ['8.11', LONG_LIFE],
    ['8.11'],
    ['8.11', "'of medium life' omitted (STYLE.md section 2)"],
    ['8.11'],
    ['8.12'],
    ['8.12'],
    ['8.12'],
    ['8.12', LONG_LIFE],
    ['8.13'],
    ['8.13'],
    ['8.13', LONG_LIFE],
    ['8.13', "'cruel' rendered as a harsh streak"],
  ],
  Jupiter: [
    ['8.14', LONG_LIFE],
    ['8.14'],
    ['8.14', "'commits sins, wickedly disposed' left out"],
    ['8.14'],
    ['8.15', "'distress through sons' rendered as worry over children"],
    ['8.15', "'clever in charms and exorcism' rendered as skill with mantras"],
    ['8.15'],
    ['8.15', join(LONG_LIFE, "'sinful' left out")],
    ['8.16'],
    ['8.16'],
    ['8.16', LONG_LIFE],
    ['8.16', join("'sinful' and 'menial' omitted (stigmatising)", `'no children' ${NO_CHILD}`)],
  ],
  Venus: [
    ['8.17', LONG_LIFE],
    ['8.17'],
    ['8.17', NO_WIFE],
    ['8.17'],
    ['8.18'],
    ['8.18', "'corrupted by young women' left out"],
    ['8.18'],
    ['8.18', LONG_LIFE],
    ['8.19'],
    ['8.19'],
    ['8.19', "'fond of the company of other women' left out"],
    ['8.19', "'sexual enjoyment' rendered as pleasure"],
  ],
  Saturn: [
    ['8.20', "'from his very childhood' kept as early hardship; 'slovenly' omitted"],
    ['8.21', "'ugly face' omitted; 'evil courses' left out"],
    ['8.21'],
    [
      '8.22',
      join(MOTHER, "'sickly in early years' kept only as a vague health tendency, with no age"),
    ],
    [
      '8.22',
      join(
        "'lost his reason' rendered as clouded judgement",
        "'evil-minded' omitted (stigmatising)",
      ),
    ],
    ['8.22', "'voracious eater' omitted"],
    ['8.22', "'a bad wife' left out (the spouse's character)"],
    ['8.23', join(BODY, "'unclean' and 'cruel-minded' rendered as a hard temper", EIGHTH)],
    ['8.24', join(FATHER, `'bereft of children' ${NO_CHILD}`, "'wicked' omitted")],
    ['8.24'],
    ['8.24', join(LONG_LIFE, "'free from disease' rendered as good health")],
    [
      '8.24',
      join(
        "'defective of some limb' omitted (body parts)",
        "'impudent' and 'stupid' omitted",
        `'childless' ${NO_CHILD}`,
      ),
    ],
  ],
  Rahu: [
    ['8.25', join(SHORT_LIFE, 'upper-body disease clause kept only as a vague health tendency')],
    ['8.25', 'mouth-and-face disease clause omitted (body parts)'],
    ['8.25', LONG_LIFE],
    ['8.25', join(SHORT_LIFE, "'a fool' rendered as poor judgement")],
    [
      '8.26',
      join('nasal-speech and belly-ache clauses omitted (body parts)', `'childless' ${NO_CHILD}`),
    ],
    ['8.26', join(LONG_LIFE, BODY, "'oppressed by demons' rendered as unseen troubles")],
    [
      '8.26',
      join(
        "'loses his manhood' omitted",
        "'separation from the beloved' rendered as time apart (no parting words, STYLE.md section 6)",
      ),
    ],
    [
      '8.26',
      join(
        SHORT_LIFE,
        'limb and wind-disease clauses omitted',
        EIGHTH,
        'the last clause is illegible in the scan',
      ),
    ],
    ['8.27'],
    ['8.27', "'will not do any good act' omitted"],
    ['8.27', join(LONG_LIFE, 'ear-disease clause omitted (body parts)')],
    ['8.27', 'water-disease clause omitted'],
  ],
  Ketu: [
    [
      '8.28',
      join(
        "'deformed body' omitted",
        "'outcast' left out; 'fallen from position' rendered as losing standing",
      ),
    ],
    ['8.28', "'sinister look' omitted"],
    ['8.29', join(LONG_LIFE, "'loss of a brother' omitted (a sibling's death)")],
    ['8.29', join(MOTHER, "'living on another's bounty' omitted (the scan breaks off)")],
    [
      '8.30',
      join(
        "'loss of children' omitted (a child's death, STYLE.md section 2)",
        NONE_IN_PLACE,
        'stomach-disease and goblin clauses omitted',
        "'wicked' omitted",
      ),
    ],
    ['8.30'],
    [
      '8.31',
      join(
        'bowel-disease clause omitted (body parts)',
        join(WIFE, NONE_IN_PLACE, "'vital power' omitted"),
      ),
    ],
    ['8.31', join(SHORT_LIFE, 'weapon-injury clause omitted (STYLE.md section 2)', EIGHTH)],
    ['8.32', join(FATHER, "'slanders the good' omitted")],
    ['8.32', "'impure' and 'vile acts' left out"],
    ['8.33'],
    [
      '8.33',
      join(
        'eye-disease clause omitted (body parts)',
        "'destroys wealth' rendered as heavy spending",
      ),
    ],
  ],
};

/** BPHS ch. 18 single-graha results for the 7th house, used in place of Phaladipika 8. */
const BPHS_SEVENTH: Partial<Record<Graha, readonly [string, string?]>> = {
  Moon: ['18.7'],
  Jupiter: ['18.8', "'association with a pregnant woman' omitted"],
  Venus: [
    '18.3',
    "second half (the wife's death when Venus is with a malefic) omitted (STYLE.md section 2)",
  ],
};

const HOUSES: readonly HouseNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const keyOf = (g: Graha): GrahaKey => g.toLowerCase() as GrahaKey;
const idOf = (g: Graha, h: HouseNumber): GrahaInHouseId =>
  `graha-in-house.${keyOf(g)}.${String(h)}` as GrahaInHouseId;

/** Phaladipika 8.7 (the Moon in the 8th): nothing remains once illness and lifespan go, so no entry (ADR 0030). */
const NO_ENTRY: ReadonlySet<string> = new Set(['graha-in-house.moon.8']);

export const GRAHA_IN_HOUSE_ENTRIES: readonly DescriptiveEntry<GrahaInHouseId>[] = GRAHAS.flatMap(
  (g) =>
    HOUSES.filter((h) => !NO_ENTRY.has(idOf(g, h))).map((h): DescriptiveEntry<GrahaInHouseId> => {
      const bphs = h === 7 ? BPHS_SEVENTH[g] : undefined;
      const [locator, omitted] = bphs ?? PHALADIPIKA[g][h - 1] ?? [''];
      return {
        id: idOf(g, h),
        source: {
          text: bphs ? 'BPHS' : 'Phaladipika',
          locator,
          locatorChecked: true,
        },
        tradition: 'classical',
        ...(omitted === undefined ? {} : { omitted }),
      };
    }),
);

const BY_ID = new Map(GRAHA_IN_HOUSE_ENTRIES.map((e) => [e.id, e]));

/** The nine entries for the chart, in GRAHAS order; [] when the birth time (lagna) is unknown. */
export function describeGrahaInHouse(view: FactsView): readonly DescriptiveEntry<GrahaInHouseId>[] {
  if (view.lagnaSign() === undefined) return [];
  return GRAHAS.flatMap((g) => {
    const h = view.houseOf('lagna', g);
    const e = h === undefined ? undefined : BY_ID.get(idOf(g, h));
    return e ? [e] : [];
  });
}
