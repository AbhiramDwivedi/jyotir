/**
 * Living or working away from home (pravāsa), a theme inside the career card
 * (decision-tables.md section 11.7, adopted 2026-11). It never feeds a career
 * input and never changes a CAR row. Three parts:
 *
 * - natal rules (11.7.2): 23.11, 23.12, 24.62, 24.70, 24.126 and Rajju, each
 *   with a tone, `supports` only where the verse says the native is happy away;
 * - timing (11.7.3): the period of a lord a fired natal rule names (editorial),
 *   the ch. 47 mahadasha rows and the ch. 52-60 antardasha rows;
 * - popular tradition (11.7.5): foreign travel and settlement, labelled, with no
 *   tone and no timing.
 *
 * Owner rulings (2026-11): multi-condition verses are joint conditions (as O12
 * reads 21.18); the aspect clause of 23.11/23.12 is satisfied by an aspect on
 * the 12th sign or on the 12th lord (the locative *sandṛṣṭe* agrees with both);
 * strength, varga and avasthā terms are left out. Lagna frame only.
 */
import type { DignityState, Graha, HouseNumber, Period, SignIndex } from '@jyotir/engine';
import { yogakarakas } from '../functional-nature/index.js';
import type { FactsView } from '../types.js';
import { detectNabhasa } from '../yogas/nabhasa.js';

export type PravasaTone = 'supports' | 'neutral' | 'caution';

export type PravasaNatalId =
  | '12th-afflicted'
  | '12th-benefic'
  | '6th-lord-in-2nd'
  | '6th-lord-in-10th'
  | '11th-lord-in-6th'
  | 'rajju';

/** One natal rule that fired (section 11.7.2). */
export interface PravasaFinding {
  readonly id: PravasaNatalId;
  /** `career.pravasa.<id>@1`. */
  readonly key: string;
  readonly tone: 'supports' | 'neutral';
  /** The lord the rule names (the 12th, 6th or 11th lord); absent for Rajju. */
  readonly lord?: Graha;
  /** The house that lord rules, with `lord`. */
  readonly lordOf?: HouseNumber;
  /** The other grahas the rule reads (the malefics or benefics of 23.11/23.12). */
  readonly grahas: readonly Graha[];
}

/** PRV-00 insufficient, PRV-01 supports, PRV-02 neutral, PRV-97 none (section 11.7.4). */
export type PravasaState = 'insufficient' | 'supports' | 'neutral' | 'none';

export const PRAVASA_ROW: Readonly<Record<PravasaState, string>> = {
  insufficient: 'PRV-00',
  supports: 'PRV-01',
  neutral: 'PRV-02',
  none: 'PRV-97',
};

export interface PravasaNatal {
  readonly state: PravasaState;
  readonly row: string;
  readonly findings: readonly PravasaFinding[];
}

/** Signs owned by Jupiter, Venus, Mercury or the Moon (editorial, section 11.7.2). */
export const BENEFIC_SIGNS: ReadonlySet<SignIndex> = new Set<SignIndex>([1, 2, 3, 5, 6, 8, 11]);
const KENDRA_TRIKONA: readonly number[] = [1, 4, 7, 10, 5, 9];
const GOOD_FROM: readonly number[] = [...KENDRA_TRIKONA, 3, 11];

/** House n of `b` counted from `a`'s sign (1 = the same sign). */
export const houseFromSign = (from: SignIndex, to: SignIndex): number =>
  ((to - from + 12) % 12) + 1;

/**
 * Chart helpers shared by the natal and timing rules. "With" is the same D1 sign. Mercury made
 * malefic only by the graha being judged does not count as a malefic companion of that graha
 * (editorial: otherwise the Sun would always be "with a malefic" when Mercury shares its sign,
 * because the Sun itself makes Mercury malefic, BPHS 3.11).
 */
function helpers(view: FactsView) {
  const sign = (g: Graha): SignIndex => view.planet(g).sign;
  const malefic = (g: Graha): boolean => view.nature(g) === 'malefic';
  const benefic = (g: Graha): boolean => view.nature(g) === 'benefic';
  const maleficFor = (other: Graha, subject: Graha): boolean => {
    if (other !== 'Mercury') return malefic(other);
    return view.conjunctWith('Mercury').some((x) => x !== subject && x !== 'Mercury' && malefic(x));
  };
  const withMalefic = (g: Graha): boolean => view.conjunctWith(g).some((x) => maleficFor(x, g));
  const withBenefic = (g: Graha): boolean =>
    view.conjunctWith(g).some((x) => !maleficFor(x, g) && view.nature(x) !== undefined);
  const aspectedByMalefic = (g: Graha): boolean =>
    view.aspectorsOfGraha(g).some((x) => maleficFor(x, g));
  const aspectedByBenefic = (g: Graha): boolean =>
    view.aspectorsOfGraha(g).some((x) => !maleficFor(x, g) && view.nature(x) !== undefined);
  const from = (a: Graha, b: Graha): number => houseFromSign(sign(a), sign(b));
  const dignity = (g: Graha): DignityState | undefined => view.dignityIn('lagna', g);
  const house = (g: Graha): HouseNumber | undefined => view.houseOf('lagna', g);
  const lord = (h: HouseNumber): Graha | undefined => view.houseLord('lagna', h);
  return {
    sign,
    malefic,
    maleficFor,
    benefic,
    withMalefic,
    withBenefic,
    aspectedByMalefic,
    aspectedByBenefic,
    from,
    dignity,
    house,
    lord,
  };
}

const key = (id: string): string => `career.pravasa.${id}@1`;

/** The natal rules of section 11.7.2 for one time segment. */
export function pravasaNatal(view: FactsView): PravasaNatal {
  const lagna = view.lagnaSign();
  if (lagna === undefined)
    return { state: 'insufficient', row: PRAVASA_ROW.insufficient, findings: [] };
  const h = helpers(view);
  const out: PravasaFinding[] = [];
  const l12 = h.lord(12);
  const l6 = h.lord(6);
  const l11 = h.lord(11);
  const sign12 = view.houseSign('lagna', 12);
  const in12 = view.occupants('lagna', 12) ?? [];

  if (l12 !== undefined && sign12 !== undefined) {
    // 23.11: the 12th lord with a malefic, a malefic in the 12th, and a malefic aspecting the
    // 12th sign or the 12th lord (joint; the aspect clause either way, owner 2026-11).
    const withL12 = view.conjunctWith(l12).filter((x) => h.maleficFor(x, l12));
    const maleficIn12 = in12.filter((x) => x !== l12 && h.malefic(x));
    const aspecting = [
      ...view.aspectorsOfSign(sign12).filter(h.malefic),
      ...view.aspectorsOfGraha(l12).filter(h.malefic),
    ];
    if (withL12.length > 0 && maleficIn12.length > 0 && aspecting.length > 0)
      out.push({
        id: '12th-afflicted',
        key: key('12th-afflicted'),
        tone: 'neutral',
        lord: l12,
        lordOf: 12,
        grahas: unique([...withL12, ...maleficIn12, ...aspecting]),
      });

    // 23.12: the 12th lord in a benefic's sign, a benefic in the 12th, and a benefic aspecting
    // the 12th sign or the 12th lord (joint).
    const beneficIn12 = in12.filter((x) => x !== l12 && h.benefic(x));
    const beneficAspecting = [
      ...view.aspectorsOfSign(sign12).filter(h.benefic),
      ...view.aspectorsOfGraha(l12).filter(h.benefic),
    ];
    if (BENEFIC_SIGNS.has(h.sign(l12)) && beneficIn12.length > 0 && beneficAspecting.length > 0)
      out.push({
        id: '12th-benefic',
        key: key('12th-benefic'),
        tone: 'neutral',
        lord: l12,
        lordOf: 12,
        grahas: unique([...beneficIn12, ...beneficAspecting]),
      });
  }
  if (l6 !== undefined && h.house(l6) === 2)
    out.push({
      id: '6th-lord-in-2nd',
      key: key('6th-lord-in-2nd'),
      tone: 'supports',
      lord: l6,
      lordOf: 6,
      grahas: [],
    });
  if (l6 !== undefined && h.house(l6) === 10)
    out.push({
      id: '6th-lord-in-10th',
      key: key('6th-lord-in-10th'),
      tone: 'supports',
      lord: l6,
      lordOf: 6,
      grahas: [],
    });
  if (l11 !== undefined && h.house(l11) === 6)
    out.push({
      id: '11th-lord-in-6th',
      key: key('11th-lord-in-6th'),
      tone: 'neutral',
      lord: l11,
      lordOf: 11,
      grahas: [],
    });
  const rajju = detectNabhasa(view).find((f) => f.id === 'rajju');
  if (rajju)
    out.push({ id: 'rajju', key: key('rajju'), tone: 'supports', grahas: [...rajju.grahas] });

  const state: PravasaState =
    out.length === 0 ? 'none' : out.every((f) => f.tone === 'supports') ? 'supports' : 'neutral';
  return { state, row: PRAVASA_ROW[state], findings: out };
}

function unique<T>(xs: readonly T[]): T[] {
  return [...new Set(xs)];
}

export type PravasaTimingRule =
  'dasha-of-indicator' | 'mahadasha-of-graha' | 'antardasha-from-mahadasha';

/** Why one period is a time of being away from home. */
export interface PravasaHit {
  readonly rule: PravasaTimingRule;
  /** `career.pravasa.<rule>@1`. */
  readonly key: string;
  readonly tone: PravasaTone;
  /**
   * The row: the natal rule id for an indicator ('indicator'), the graha for a mahadasha row,
   * `<MD>-<AD>-<verse>` for an antardasha row, e.g. 'Rahu-Sun-55.66'.
   */
  readonly row: string;
  /** For an indicator: the house the period lord rules (12, 6 or 11). */
  readonly lordOf?: HouseNumber;
}

/** Mahadasha rows of ch. 47 (section 11.7.3), joint as the owner ruled for Mars and Ketu. */
function mahadashaRow(
  view: FactsView,
  lord: Graha,
): { tone: PravasaTone; row: string } | undefined {
  const h = helpers(view);
  const house = h.house(lord);
  if (house === undefined) return undefined;
  switch (lord) {
    case 'Sun': {
      // 47.12-13, alternatives as the verse states them (durbala not computed).
      const dusthanaLords: readonly (Graha | undefined)[] = ([6, 8, 12] as const)
        .map((x) => h.lord(x))
        .filter((x) => x !== undefined && x !== 'Sun');
      const company = view.conjunctWith('Sun');
      const fires =
        h.dignity('Sun') === 'debilitated' ||
        [6, 8, 12].includes(house) ||
        h.withMalefic('Sun') ||
        company.some((x) => x === 'Rahu' || x === 'Ketu') ||
        company.some((x) => dusthanaLords.includes(x));
      return fires ? { tone: 'caution', row: 'Sun' } : undefined;
    }
    case 'Mars': {
      // 47.28-30, joint: (exalted, moolatrikona or own sign) and (a kendra, a trikona, the 2nd
      // or the 11th) and aspected by a natural benefic. Strength and amsha are left out.
      const d = h.dignity('Mars');
      const fires =
        (d === 'exalted' || d === 'moolatrikona' || d === 'own') &&
        [...KENDRA_TRIKONA, 2, 11].includes(house) &&
        h.aspectedByBenefic('Mars');
      return fires ? { tone: 'supports', row: 'Mars' } : undefined;
    }
    case 'Rahu':
      // 47.35-38a: Rahu in Taurus, his exaltation as 47.35 defines it.
      return h.sign('Rahu') === 1 ? { tone: 'supports', row: 'Rahu' } : undefined;
    case 'Mercury':
      // 47.65-66, alternatives as the verse states them: with or aspected by a malefic.
      return h.withMalefic('Mercury') || h.aspectedByMalefic('Mercury')
        ? { tone: 'caution', row: 'Mercury' }
        : undefined;
    case 'Ketu': {
      // 47.71-73, joint: (a kendra, a trikona or the 11th) and a benefic's sign and aspected by a
      // natural benefic. The "exalted or in a benefic's varga" term is left out (varga).
      const fires =
        [...KENDRA_TRIKONA, 11].includes(house) &&
        BENEFIC_SIGNS.has(h.sign('Ketu')) &&
        h.aspectedByBenefic('Ketu');
      return fires ? { tone: 'supports', row: 'Ketu' } : undefined;
    }
    default:
      return undefined;
  }
}

interface AdRow {
  readonly md: Graha;
  readonly ad: Graha;
  readonly verse: string;
  readonly tone: PravasaTone;
  readonly when: (view: FactsView) => boolean;
}

const DUSTHANA_FROM: readonly number[] = [6, 8, 12];
const EIGHT_TWELVE: readonly number[] = [8, 12];

/** Antardasha rows of ch. 52-60 (section 11.7.3): the AD lord's house from the MD lord. */
export const AD_ROWS: readonly AdRow[] = [
  {
    md: 'Rahu',
    ad: 'Sun',
    verse: '55.66',
    tone: 'supports',
    when: (v) => GOOD_FROM.includes(helpers(v).from('Rahu', 'Sun')),
  },
  {
    md: 'Mercury',
    ad: 'Moon',
    verse: '58.31',
    tone: 'supports',
    when: (v) => GOOD_FROM.includes(helpers(v).from('Mercury', 'Moon')),
  },
  {
    md: 'Ketu',
    ad: 'Jupiter',
    verse: '59.57',
    tone: 'supports',
    when: (v) => {
      const h = helpers(v);
      return GOOD_FROM.includes(h.from('Ketu', 'Jupiter')) && h.withBenefic('Jupiter');
    },
  },
  {
    md: 'Mars',
    ad: 'Sun',
    verse: '54.64',
    tone: 'supports',
    when: (v) => {
      const h = helpers(v);
      const lords: readonly (Graha | undefined)[] = [h.lord(9), h.lord(10)].filter(
        (x) => x !== 'Sun',
      );
      return v.conjunctWith('Sun').some((x) => lords.includes(x));
    },
  },
  {
    md: 'Rahu',
    ad: 'Sun',
    verse: '55.62',
    tone: 'supports',
    when: (v) => {
      const h = helpers(v);
      const [l9, l1, l10] = [h.lord(9), h.lord(1), h.lord(10)];
      const company = v.conjunctWith('Sun');
      return (
        l9 !== undefined &&
        l1 !== undefined &&
        l10 !== undefined &&
        l9 !== 'Sun' &&
        l1 !== 'Sun' &&
        company.includes(l9) &&
        company.includes(l1) &&
        v.aspectorsOfGraha('Sun').includes(l10)
      );
    },
  },
  {
    md: 'Mercury',
    ad: 'Ketu',
    verse: '58.7',
    tone: 'supports',
    when: (v) => {
      const lagna = v.lagnaSign();
      if (lagna === undefined) return false;
      const yk = yogakarakas(lagna);
      return (
        [1, 4, 7, 10, 11].includes(helpers(v).from('Mercury', 'Ketu')) &&
        v.conjunctWith('Ketu').some((x) => yk.includes(x))
      );
    },
  },
  {
    md: 'Sun',
    ad: 'Ketu',
    verse: '52.61',
    tone: 'caution',
    when: (v) => {
      const h = helpers(v);
      return EIGHT_TWELVE.includes(h.from('Sun', 'Ketu')) && h.withMalefic('Ketu');
    },
  },
  {
    md: 'Moon',
    ad: 'Sun',
    verse: '53.68',
    tone: 'caution',
    when: (v) => {
      const h = helpers(v);
      return EIGHT_TWELVE.includes(h.from('Moon', 'Sun')) && h.withMalefic('Sun');
    },
  },
  {
    md: 'Moon',
    ad: 'Venus',
    verse: '53.62',
    tone: 'caution',
    when: (v) => {
      const h = helpers(v);
      return DUSTHANA_FROM.includes(h.from('Moon', 'Venus')) && h.withMalefic('Venus');
    },
  },
  {
    md: 'Moon',
    ad: 'Jupiter',
    verse: '53.29',
    tone: 'caution',
    when: (v) => DUSTHANA_FROM.includes(helpers(v).from('Moon', 'Jupiter')),
  },
  {
    md: 'Rahu',
    ad: 'Saturn',
    verse: '55.27',
    tone: 'caution',
    when: (v) => {
      const h = helpers(v);
      return DUSTHANA_FROM.includes(h.from('Rahu', 'Saturn')) && h.withMalefic('Saturn');
    },
  },
  {
    md: 'Rahu',
    ad: 'Sun',
    verse: '55.64',
    tone: 'caution',
    when: (v) => DUSTHANA_FROM.includes(helpers(v).from('Rahu', 'Sun')),
  },
  {
    md: 'Jupiter',
    ad: 'Mercury',
    verse: '56.25',
    tone: 'caution',
    when: (v) => {
      const h = helpers(v);
      return (
        DUSTHANA_FROM.includes(h.from('Jupiter', 'Mercury')) &&
        h.withMalefic('Mercury') &&
        !h.aspectedByBenefic('Mercury')
      );
    },
  },
  {
    md: 'Saturn',
    ad: 'Jupiter',
    verse: '57.74',
    tone: 'caution',
    when: (v) => {
      const h = helpers(v);
      return (
        DUSTHANA_FROM.includes(h.from('Saturn', 'Jupiter')) &&
        (h.dignity('Jupiter') === 'debilitated' || h.withMalefic('Jupiter'))
      );
    },
  },
  {
    md: 'Ketu',
    ad: 'Sun',
    verse: '59.18',
    tone: 'caution',
    when: (v) => {
      const h = helpers(v);
      return EIGHT_TWELVE.includes(h.from('Ketu', 'Sun')) && h.withMalefic('Sun');
    },
  },
  {
    md: 'Venus',
    ad: 'Moon',
    verse: '60.25',
    tone: 'neutral',
    when: (v) => DUSTHANA_FROM.includes(helpers(v).from('Venus', 'Moon')),
  },
  {
    md: 'Venus',
    ad: 'Jupiter',
    verse: '60.49',
    tone: 'caution',
    when: (v) => {
      const h = helpers(v);
      return [6, 12].includes(h.from('Venus', 'Jupiter')) && h.withMalefic('Jupiter');
    },
  },
];

/** Every hit of one period (an MD or AD; pratyantars are not read). */
export function pravasaPeriodHits(
  view: FactsView,
  period: Period,
  natal: PravasaNatal,
): PravasaHit[] {
  if (view.lagnaSign() === undefined || period.level === 'PD') return [];
  const out: PravasaHit[] = [];
  const named = natal.findings.filter((f) => f.lord === period.lord);
  if (named.length > 0)
    out.push({
      rule: 'dasha-of-indicator',
      key: 'career.pravasa.dasha-of-indicator@1',
      tone: named.every((f) => f.tone === 'supports') ? 'supports' : 'neutral',
      row: 'indicator',
      ...(named[0]?.lordOf !== undefined ? { lordOf: named[0].lordOf } : {}),
    });
  if (period.level === 'MD') {
    const r = mahadashaRow(view, period.lord);
    if (r)
      out.push({ rule: 'mahadasha-of-graha', key: 'career.pravasa.mahadasha-of-graha@1', ...r });
  } else {
    const md = period.parentLords[0];
    for (const r of AD_ROWS)
      if (r.md === md && r.ad === period.lord && r.when(view))
        out.push({
          rule: 'antardasha-from-mahadasha',
          key: 'career.pravasa.antardasha-from-mahadasha@1',
          tone: r.tone,
          row: `${r.md}-${r.ad}-${r.verse}`,
        });
  }
  return out;
}

export type PopularPravasaId =
  '12th-lord-foreign-settlement' | 'rahu-foreign' | '9th-long-journeys' | 'movable-signs';

/** Popular tradition (section 11.7.5): no tone, no timing. */
export function pravasaPopular(view: FactsView): PopularPravasaId[] {
  const lagna = view.lagnaSign();
  if (lagna === undefined) return [];
  const h = helpers(view);
  const l12 = h.lord(12);
  const l9 = h.lord(9);
  const l1 = h.lord(1);
  if (l12 === undefined || l9 === undefined || l1 === undefined) return [];
  const out: PopularPravasaId[] = [];
  // "12L in the 12th, or a graha in the 12th joined with 12L": both mean 12L in the 12th.
  if (h.house(l12) === 12) out.push('12th-lord-foreign-settlement');
  const rahuHouse = h.house('Rahu');
  if (
    (rahuHouse !== undefined && [12, 9, 10].includes(rahuHouse)) ||
    (l12 !== 'Rahu' && view.conjunctWith('Rahu').includes(l12))
  )
    out.push('rahu-foreign');
  // The 9th lord joined with the 12th lord, or the 12th lord in the 9th.
  if ((l9 !== l12 && view.conjunctWith(l9).includes(l12)) || h.house(l12) === 9)
    out.push('9th-long-journeys');
  const sign12 = view.houseSign('lagna', 12);
  const movable = [lagna, sign12, h.sign(l1), h.sign(l12)].filter(
    (s) => s !== undefined && s % 3 === 0,
  ).length;
  if (movable >= 3) out.push('movable-signs');
  return out;
}
