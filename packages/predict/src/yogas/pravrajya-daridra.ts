/**
 * Pravrajya (renunciation) yogas, BPHS ch. 79, and daridra (poverty) yogas,
 * BPHS ch. 42 (Santhanam numbering, checked against the e-text at
 * https://enjoylearningsanskrit.com/scriptures/parashara/chapter-79 and
 * chapter-42 in November 2026). Choices and exclusions: docs/adr/0026-pravrajya-daridra-arishta.md.
 *
 * Detection reads only the FactsView: D1 signs, house lords from the lagna, the
 * engine's graha drishti and, to name the kind of renunciant only, Shadbala.
 * Drishti counts only the seven grahas Sun to Saturn as aspectors, because the
 * node aspects are editorial (docs/handoff/M2a.md) and BPHS 26 gives none.
 * Both groups describe tendencies, never certainties (STYLE.md section 2).
 */
import { GRAHAS, SIGN_LORDS } from '@jyotir/engine';
import type { Graha, HouseNumber, SignIndex } from '@jyotir/engine';
import type { FactsView } from '../types.js';
import type { YogaDefinition, YogaFinding, YogaSource } from './types.js';

export type PravrajyaDaridraId =
  | 'pravrajya'
  | 'pravrajya-janma-lord'
  | 'pravrajya-tirthakrit'
  | 'pravrajya-diksita-raja'
  | 'daridra-lagna-12-exchange'
  | 'daridra-lagna-6-exchange'
  | 'daridra-ketu-moon-lagna'
  | 'daridra-lagna-lord-trika'
  | 'daridra-lagna-lord-afflicted'
  | 'daridra-5-9-lords'
  | 'daridra-malefic-lagna'
  | 'daridra-trika-lords'
  | 'daridra-reversed'
  | 'daridra-second-mars-saturn'
  | 'daridra-second-sun-saturn';

export type PravrajyaDaridraGroup = 'pravrajya' | 'daridra';

export type PravrajyaDaridraSource = Omit<YogaSource, 'text'> & { readonly text: 'BPHS' };

export type PravrajyaDaridraDefinition = Omit<YogaDefinition, 'id' | 'group' | 'source'> & {
  readonly id: PravrajyaDaridraId;
  readonly group: PravrajyaDaridraGroup;
  readonly source: PravrajyaDaridraSource;
};

export type PravrajyaDaridraFinding = Omit<YogaFinding, 'id' | 'group' | 'source'> & {
  readonly id: PravrajyaDaridraId;
  readonly group: PravrajyaDaridraGroup;
  readonly source: PravrajyaDaridraSource;
};

// Every locator below was read in the e-text in this session.
const bphs = (locator: string): PravrajyaDaridraSource => ({
  text: 'BPHS',
  locator,
  locatorChecked: true,
  reviewStatus: 'draft',
});

const PRAVRAJYA_MEANING =
  'The texts read this as a leaning toward a spiritual or withdrawn life, such as that of a renunciant.';
const DARIDRA_MEANING =
  'The texts read this as a leaning toward financial strain, to be met with steady care over money.';

const pravrajya = (
  d: Omit<PravrajyaDaridraDefinition, 'group' | 'tradition' | 'sanskrit'> & { sanskrit?: string },
): PravrajyaDaridraDefinition => ({
  sanskrit: 'प्रव्रज्या योग',
  ...d,
  group: 'pravrajya',
  tradition: 'classical',
});
const daridra = (
  id: PravrajyaDaridraId,
  locator: string,
  condition: string,
): PravrajyaDaridraDefinition => ({
  id,
  group: 'daridra',
  name: 'Daridra yoga',
  sanskrit: 'दरिद्र योग',
  frame: 'lagna',
  condition,
  meaning: DARIDRA_MEANING,
  source: bphs(locator),
  tradition: 'classical',
  needsLagna: true,
});

export const PRAVRAJYA_DEFINITIONS: readonly PravrajyaDaridraDefinition[] = [
  pravrajya({
    id: 'pravrajya',
    name: 'Pravrajya yoga',
    frame: 'lagna',
    condition:
      'Four or more of the seven grahas Sun to Saturn in one sign, the kind of renunciant named by the one with the highest Shadbala when strength is known.',
    meaning: PRAVRAJYA_MEANING,
    source: bphs('79.2-4'),
    needsLagna: false,
  }),
  pravrajya({
    id: 'pravrajya-janma-lord',
    name: 'Pravrajya yoga (lord of the Moon sign)',
    frame: 'moon',
    condition:
      'The lord of the Moon sign, not the Moon or Saturn itself, is aspected by no graha but Saturn, and either aspects Saturn or lacks Shadbala strength while Saturn aspects it.',
    meaning: PRAVRAJYA_MEANING,
    source: bphs('79.6-7'),
    needsLagna: false,
  }),
  pravrajya({
    id: 'pravrajya-tirthakrit',
    name: 'Pravrajya yoga (founder of a path)',
    sanskrit: 'तीर्थकृत् योग',
    frame: 'lagna',
    condition:
      'Jupiter in the 9th house from the lagna, and Saturn aspects the Moon, Jupiter and the lagna sign.',
    meaning:
      'The texts read this as a leaning toward religious leadership, such as founding or guiding a spiritual path.',
    source: bphs('79.14'),
    needsLagna: true,
  }),
  pravrajya({
    id: 'pravrajya-diksita-raja',
    name: 'Pravrajya yoga (initiated ruler)',
    sanskrit: 'दीक्षित राज योग',
    frame: 'lagna',
    condition:
      'Saturn in the 9th house from the lagna, aspected by none of the other grahas Sun to Venus.',
    meaning:
      'The texts read this as worldly standing held together with a formal spiritual commitment.',
    source: bphs('79.15'),
    needsLagna: true,
  }),
];

export const DARIDRA_DEFINITIONS: readonly PravrajyaDaridraDefinition[] = [
  daridra(
    'daridra-lagna-12-exchange',
    '42.2',
    'The lagna lord in the 12th and the 12th lord in the lagna, either joined or aspected by a different lord of the 2nd or 7th.',
  ),
  daridra(
    'daridra-lagna-6-exchange',
    '42.3',
    'The lagna lord in the 6th and the 6th lord in the lagna, either joined or aspected by a different lord of the 2nd or 7th.',
  ),
  daridra(
    'daridra-ketu-moon-lagna',
    '42.4',
    'The Moon and Ketu in the lagna, and the lagna lord in the 8th, joined or aspected by a different lord of the 2nd or 7th.',
  ),
  daridra(
    'daridra-lagna-lord-trika',
    '42.5',
    'The lagna lord in the 6th, 8th or 12th with a malefic, and the 2nd lord in an enemy sign or debilitated.',
  ),
  daridra(
    'daridra-lagna-lord-afflicted',
    '42.6',
    'The lagna lord joined with a different lord of the 6th, 8th or 12th, aspected by a malefic or joined with Saturn, and aspected by no benefic.',
  ),
  daridra(
    'daridra-5-9-lords',
    '42.7',
    'The 5th lord in the 6th and the 9th lord in the 12th, each aspected by a different lord of the 2nd or 7th.',
  ),
  daridra(
    'daridra-malefic-lagna',
    '42.8',
    'A malefic that owns neither the 9th nor the 10th in the lagna, joined or aspected by a different lord of the 2nd or 7th.',
  ),
  daridra(
    'daridra-trika-lords',
    '42.9',
    'A lord of the 6th, 8th or 12th in a house whose own, different lord is in the 6th, 8th or 12th, the first joined or aspected by a malefic.',
  ),
  daridra(
    'daridra-reversed',
    '42.12',
    'Every malefic among the seven grahas in a kendra or trikona, and every benefic among them in the 6th, 8th or 12th.',
  ),
  daridra(
    'daridra-second-mars-saturn',
    '42.16-17',
    'Mars and Saturn both in the 2nd house, with no aspect from Mercury.',
  ),
  daridra(
    'daridra-second-sun-saturn',
    '42.17-18',
    'The Sun in the 2nd house aspected by Saturn, or Saturn in the 2nd house aspected by the Sun.',
  ),
];

const DEFS = new Map(
  [...PRAVRAJYA_DEFINITIONS, ...DARIDRA_DEFINITIONS].map((d) => [d.id, d] as const),
);
const def = (id: PravrajyaDaridraId): PravrajyaDaridraDefinition => {
  const d = DEFS.get(id);
  if (d === undefined) throw new Error(`no definition for ${id}`);
  return d;
};

/** BPHS 79.2-3: the kind of renunciant each graha gives as the strongest of the group. */
export const RENUNCIANT_KIND: Readonly<Record<Seven, string>> = {
  Sun: 'tapasvi, an ascetic given to austerity',
  Moon: 'kapali, an ascetic of the Kapalika order',
  Mars: 'an ascetic in red robes',
  Mercury: 'ekadandi, an ascetic with a single staff',
  Jupiter: 'yati, a disciplined monk',
  Venus: 'chakradhara, a devotee bearing the discus',
  Saturn: 'nirgrantha, an ascetic without possessions',
};

type Seven = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn';
const SEVEN: readonly Seven[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const KENDRA_TRIKONA: readonly HouseNumber[] = [1, 4, 5, 7, 9, 10];
const DUSTHANA: readonly HouseNumber[] = [6, 8, 12];

const SIGN_KEY = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

const mod12 = (n: number): SignIndex => (((n % 12) + 12) % 12) as SignIndex;
const houseFrom = (anchor: SignIndex, sign: SignIndex): HouseNumber =>
  (mod12(sign - anchor) + 1) as HouseNumber;
const byGrahaOrder = (gs: readonly Graha[]): Graha[] => GRAHAS.filter((g) => gs.includes(g));
const ord = (n: number): string => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${String(n)}${s[(v - 20) % 10] ?? s[v] ?? 'th'}`;
};

type Push = (
  id: PravrajyaDaridraId,
  keyPart: string,
  grahas: readonly Graha[],
  via: readonly string[],
  withLordships?: boolean,
) => void;

function collector(view: FactsView): { out: PravrajyaDaridraFinding[]; push: Push } {
  const lagna = view.lagnaSign();
  const sign = (g: Graha): SignIndex => view.planet(g).sign;
  const out: PravrajyaDaridraFinding[] = [];
  const push: Push = (id, keyPart, grahas, via, withLordships = false) => {
    const d = def(id);
    const gs = byGrahaOrder(grahas);
    const anchor = d.frame === 'lagna' ? lagna : d.frame === 'moon' ? sign('Moon') : sign('Sun');
    out.push({
      id,
      key: keyPart === '' ? id : `${id}:${keyPart}`,
      group: d.group,
      name: d.name,
      sanskrit: d.sanskrit,
      frame: d.frame,
      grahas: gs,
      houses: anchor === undefined ? [] : gs.map((g) => houseFrom(anchor, sign(g))),
      lordships:
        withLordships && lagna !== undefined
          ? gs.map((g) => ({
              graha: g,
              houses: ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const).filter(
                (h) => SIGN_LORDS[mod12(lagna + h - 1)] === g,
              ),
            }))
          : [],
      via,
      meaning: d.meaning,
      source: d.source,
      tradition: d.tradition,
    });
  };
  return { out, push };
}

/** Graha drishti from the seven grahas only (the node aspects are editorial). */
const sevenAspectors = (view: FactsView, g: Graha): Seven[] =>
  SEVEN.filter((x) => view.aspectorsOfGraha(g).includes(x));

/** Pravrajya yogas of BPHS ch. 79 in one time segment. */
export function detectPravrajya(view: FactsView): PravrajyaDaridraFinding[] {
  const { out, push } = collector(view);
  const sign = (g: Graha): SignIndex => view.planet(g).sign;
  const lagna = view.lagnaSign();

  // 79.2-4: four or more in one sign; the strongest names the kind.
  for (let s = 0; s < 12; s++) {
    const group = SEVEN.filter((g) => sign(g) === s);
    if (group.length < 4) continue;
    const via = [`${String(group.length)} grahas in one sign`];
    const strengths = group.map((g) => ({ g, v: view.shadbala(g)?.virupas }));
    if (strengths.every((x) => x.v !== undefined)) {
      const top = Math.max(...strengths.map((x) => x.v ?? 0));
      const strongest = strengths.filter((x) => x.v === top).map((x) => x.g);
      if (strongest.length === 1 && strongest[0] !== undefined) {
        const g = strongest[0];
        via.push(`${g} strongest by Shadbala: ${RENUNCIANT_KIND[g]}`);
        if (g !== 'Sun' && view.planet(g).combust)
          via.push(`${g} combust: devotion without formal initiation`);
      } else via.push('strongest graha tied, kind not named');
    } else via.push('strength not known, kind not named');
    push('pravrajya', SIGN_KEY[s] ?? String(s), group, via);
  }

  // 79.6-7: the lord of the Moon sign seen by Saturn alone.
  const lord = SIGN_LORDS[sign('Moon')] as Seven;
  if (lord !== 'Moon' && lord !== 'Saturn') {
    const seenBy = sevenAspectors(view, lord);
    if (seenBy.every((x) => x === 'Saturn')) {
      const via: string[] = [];
      if (view.aspectorsOfGraha('Saturn').includes(lord))
        via.push(`${lord}, lord of the Moon sign, unaspected by others and aspecting Saturn`);
      const sb = view.shadbala(lord);
      if (seenBy.includes('Saturn') && sb !== undefined && !sb.meetsMinimum)
        via.push(`${lord}, lord of the Moon sign, lacking strength and aspected by Saturn alone`);
      if (via.length > 0) push('pravrajya-janma-lord', '', ['Moon', lord, 'Saturn'], via);
    }
  }

  if (lagna !== undefined) {
    // 79.14: Jupiter in the 9th; Saturn aspects the Moon, Jupiter and the lagna.
    const sat = (g: Graha): boolean => view.aspectorsOfGraha(g).includes('Saturn');
    if (
      houseFrom(lagna, sign('Jupiter')) === 9 &&
      sat('Moon') &&
      sat('Jupiter') &&
      view.aspectorsOfSign(lagna).includes('Saturn')
    )
      push(
        'pravrajya-tirthakrit',
        '',
        ['Moon', 'Jupiter', 'Saturn'],
        ['Jupiter 9th from the lagna', 'Saturn aspects the Moon, Jupiter and the lagna'],
      );
    // 79.15: Saturn in the 9th, unaspected.
    if (houseFrom(lagna, sign('Saturn')) === 9 && sevenAspectors(view, 'Saturn').length === 0)
      push(
        'pravrajya-diksita-raja',
        '',
        ['Saturn'],
        ['Saturn 9th from the lagna, aspected by no graha'],
      );
  }
  return out;
}

/** Daridra yogas of BPHS ch. 42 in one time segment; all need the lagna. */
export function detectDaridra(view: FactsView): PravrajyaDaridraFinding[] {
  const lagna = view.lagnaSign();
  if (lagna === undefined) return [];
  const { out, push } = collector(view);
  const sign = (g: Graha): SignIndex => view.planet(g).sign;
  const houseOf = (g: Graha): HouseNumber => houseFrom(lagna, sign(g));
  const lordOf = (h: HouseNumber): Seven => SIGN_LORDS[mod12(lagna + h - 1)] as Seven;
  const ownsAny = (g: Graha, hs: readonly HouseNumber[]): boolean =>
    hs.some((h) => lordOf(h) === g);
  const aspects = (from: Graha, to: Graha): boolean => view.aspectorsOfGraha(to).includes(from);
  const malefic = (g: Graha): boolean => view.nature(g) === 'malefic';
  const benefic = (g: Graha): boolean => view.nature(g) === 'benefic';
  const L1 = lordOf(1);

  /** The different 2nd or 7th lords joining or aspecting `x` (BPHS 42's mārakeśa). */
  const secondSeventh = (x: Graha, exclude: readonly Graha[] = []): string[] =>
    SEVEN.filter((m) => m !== x && !exclude.includes(m) && ownsAny(m, [2, 7])).flatMap((m) => [
      ...(sign(m) === sign(x) ? [`${m}, lord of the 2nd or 7th, joins ${x}`] : []),
      ...(aspects(m, x) ? [`${m}, lord of the 2nd or 7th, aspects ${x}`] : []),
    ]);

  // 42.2 and 42.3: the lagna lord exchanged with the 12th or the 6th lord.
  for (const [h, id] of [
    [12, 'daridra-lagna-12-exchange'],
    [6, 'daridra-lagna-6-exchange'],
  ] as const) {
    const Lh = lordOf(h);
    if (Lh === L1 || houseOf(L1) !== h || houseOf(Lh) !== 1) continue;
    const via = [...secondSeventh(L1, [Lh]), ...secondSeventh(Lh, [L1])];
    if (via.length > 0)
      push(
        id,
        '',
        [L1, Lh],
        [`lagna lord in the ${ord(h)}, ${ord(h)} lord in the lagna`, ...via],
        true,
      );
  }

  // 42.4: the Moon and Ketu in the lagna, the lagna lord in the 8th.
  if (houseOf('Moon') === 1 && houseOf('Ketu') === 1 && houseOf(L1) === 8) {
    const via = secondSeventh(L1);
    if (via.length > 0)
      push(
        'daridra-ketu-moon-lagna',
        '',
        ['Moon', 'Ketu', L1],
        ['Moon and Ketu in the lagna', 'lagna lord in the 8th', ...via],
        true,
      );
  }

  // 42.5: the lagna lord in a trika house with a malefic; the 2nd lord in an enemy sign or debilitated.
  {
    const L2 = lordOf(2);
    const withMalefic = view.conjunctWith(L1).filter(malefic);
    const d2 = view.planet(L2).dignity;
    if (
      DUSTHANA.includes(houseOf(L1)) &&
      withMalefic.length > 0 &&
      (d2 === 'enemy' || d2 === 'debilitated')
    )
      push(
        'daridra-lagna-lord-trika',
        '',
        [L1, ...withMalefic, L2],
        [
          `lagna lord in the ${ord(houseOf(L1))} with ${withMalefic.join(', ')}`,
          `2nd lord ${d2 === 'enemy' ? 'in an enemy sign' : 'debilitated'}`,
        ],
        true,
      );
  }

  // 42.6: the lagna lord with a trika lord, afflicted, and no benefic aspect.
  {
    const trikaLords = view.conjunctWith(L1).filter((g) => ownsAny(g, DUSTHANA));
    const maleficAspect = sevenAspectors(view, L1).filter(malefic);
    const withSaturn = L1 !== 'Saturn' && sign('Saturn') === sign(L1);
    const beneficAspect = sevenAspectors(view, L1).some(benefic);
    if (trikaLords.length > 0 && (maleficAspect.length > 0 || withSaturn) && !beneficAspect)
      push(
        'daridra-lagna-lord-afflicted',
        '',
        [L1, ...trikaLords, ...maleficAspect, ...(withSaturn ? ['Saturn' as const] : [])],
        [
          `lagna lord with ${trikaLords.join(', ')}, lord of the 6th, 8th or 12th`,
          ...(maleficAspect.length > 0 ? [`aspected by ${maleficAspect.join(', ')}`] : []),
          ...(withSaturn ? ['joined with Saturn'] : []),
          'no benefic aspect',
        ],
        true,
      );
  }

  // 42.7: the 5th lord in the 6th, the 9th lord in the 12th, both aspected by a 2nd or 7th lord.
  {
    const L5 = lordOf(5);
    const L9 = lordOf(9);
    const seen = (x: Graha): Seven[] =>
      SEVEN.filter((m) => m !== x && ownsAny(m, [2, 7]) && aspects(m, x));
    if (houseOf(L5) === 6 && houseOf(L9) === 12 && seen(L5).length > 0 && seen(L9).length > 0)
      push(
        'daridra-5-9-lords',
        '',
        [L5, L9, ...seen(L5), ...seen(L9)],
        [
          '5th lord in the 6th, 9th lord in the 12th',
          `aspected by ${[...new Set([...seen(L5), ...seen(L9)])].join(', ')}, lord of the 2nd or 7th`,
        ],
        true,
      );
  }

  // 42.8: a malefic not owning the 9th or 10th in the lagna, linked to a 2nd or 7th lord.
  for (const g of GRAHAS) {
    if (houseOf(g) !== 1 || !malefic(g) || ownsAny(g, [9, 10])) continue;
    const via = secondSeventh(g);
    if (via.length > 0) push('daridra-malefic-lagna', g, [g], [`${g} in the lagna`, ...via], true);
  }

  // 42.9: a trika lord in a house whose lord sits in a trika house, the first afflicted by a malefic.
  for (const t of SEVEN) {
    if (!ownsAny(t, DUSTHANA)) continue;
    const host = lordOf(houseOf(t));
    if (host === t || !DUSTHANA.includes(houseOf(host))) continue;
    const afflict = [
      ...view.conjunctWith(t).filter(malefic),
      ...sevenAspectors(view, t).filter(malefic),
    ];
    if (afflict.length === 0) continue;
    push(
      'daridra-trika-lords',
      t,
      [t, host],
      [
        `${t}, lord of the 6th, 8th or 12th, in the ${ord(houseOf(t))}, whose lord ${host} is in the ${ord(houseOf(host))}`,
        `${[...new Set(afflict)].join(', ')} afflicting ${t}`,
      ],
      true,
    );
  }

  // 42.12: malefics in good houses and benefics in bad ones, all seven grahas.
  {
    const bad = SEVEN.filter(
      (g) =>
        (malefic(g) && !KENDRA_TRIKONA.includes(houseOf(g))) ||
        (benefic(g) && !DUSTHANA.includes(houseOf(g))),
    );
    if (bad.length === 0)
      push('daridra-reversed', '', SEVEN, [
        'every malefic in a kendra or trikona',
        'every benefic in the 6th, 8th or 12th',
      ]);
  }

  // 42.16-17: Mars and Saturn in the 2nd, not aspected by Mercury (Mercury's aspect reverses it).
  if (houseOf('Mars') === 2 && houseOf('Saturn') === 2 && !aspects('Mercury', 'Mars'))
    push(
      'daridra-second-mars-saturn',
      '',
      ['Mars', 'Saturn'],
      ['Mars and Saturn in the 2nd', 'no aspect from Mercury'],
    );

  // 42.17-18: the Sun in the 2nd seen by Saturn, or Saturn in the 2nd seen by the Sun.
  const sunSat = [
    ...(houseOf('Sun') === 2 && aspects('Saturn', 'Sun')
      ? ['Sun in the 2nd aspected by Saturn']
      : []),
    ...(houseOf('Saturn') === 2 && aspects('Sun', 'Saturn')
      ? ['Saturn in the 2nd aspected by the Sun']
      : []),
  ];
  if (sunSat.length > 0) push('daridra-second-sun-saturn', '', ['Sun', 'Saturn'], sunSat);

  return out;
}
