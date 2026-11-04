/**
 * Mangal (kuja) dosha.
 *
 * Classical, BPHS 80.47 (strijatakadhyaya; e-text sanskrit/raw_etexts @1ee0342b
 * jyotiSham/parashara_hora_shastra.md L8214-8215): Mars in the lagna, 12th, 4th, 7th or 8th,
 * without a benefic's aspect or conjunction. The verse counts from the lagna only and its house
 * set is pinned (CLASSICAL_MANGAL_HOUSES). BPHS 80.48 applies the same yoga to a man, and 80.49
 * cancels it when both partners have it (L8216-8220). Benefics are those of BPHS 3.11 (L111-112).
 *
 * Popular tradition (plan section 2, labelled): the same houses counted separately from the
 * lagna, the Moon and Venus, with no benefic condition, as reference/python chart.py does. Only
 * this block and `raw` read profile.mangalHouses.
 * The `raw` block reproduces chart.py exactly (V2).
 */
import type { Aspect, Graha, HouseNumber, SignIndex } from '../contracts.js';
import type { ChartFacts } from '../chart/facts.js';
import { GRAHAS } from '../chart/tables.js';
import { houseFrom, norm } from '../chart/zodiac.js';
import type { ConventionProfile } from '../profile/north-indian.js';

export interface MangalInput {
  /** Sign of every graha. */
  readonly signs: Readonly<Record<Graha, SignIndex>>;
  /** Absent when the birth time is unknown. */
  readonly lagnaSign?: SignIndex;
  /** Graha drishti (chart facts). */
  readonly aspects: readonly Aspect[];
  /** Sidereal Sun and Moon longitudes, for the waxing/waning Moon (BPHS 3.11). */
  readonly sunLon: number;
  readonly moonLon: number;
}

export type MangalFrame = 'lagna' | 'Moon' | 'Venus';

export interface MangalFrameResult {
  readonly frame: MangalFrame;
  readonly house: HouseNumber;
  /** Mars in one of profile.mangalHouses from this frame (chart.py "dosha"). */
  readonly dosha: boolean;
}

export const BPHS_80_47 = {
  text: 'Brihat Parashara Hora Shastra',
  locator: 'BPHS 80.47',
  etext: 'sanskrit/raw_etexts@1ee0342b jyotiSham/parashara_hora_shastra.md L8214-8215',
} as const;
/** BPHS 80.47 "lagne vyaye sukhe vāpi saptame cāṣṭame kuje": houses 1, 12, 4, 7, 8. */
export const CLASSICAL_MANGAL_HOUSES: readonly HouseNumber[] = [1, 4, 7, 8, 12];

export const BPHS_80_48_49 = {
  text: 'Brihat Parashara Hora Shastra',
  locator: 'BPHS 80.48-49',
  etext: 'sanskrit/raw_etexts@1ee0342b jyotiSham/parashara_hora_shastra.md L8216-8220',
} as const;
export const BPHS_3_11 = {
  text: 'Brihat Parashara Hora Shastra',
  locator: 'BPHS 3.11',
  etext: 'sanskrit/raw_etexts@1ee0342b jyotiSham/parashara_hora_shastra.md L111-112',
} as const;

export const POPULAR_LABEL = 'Popular tradition, not in classical texts';

export interface MangalDosha {
  /** chart.py mangal_dosha, frame by frame (lagna absent when the time is unknown). */
  readonly raw: readonly MangalFrameResult[];
  readonly classical: {
    readonly tradition: 'classical';
    readonly source: typeof BPHS_80_47;
    /** 'insufficient' when the birth time (lagna) is unknown. */
    readonly state: 'present' | 'absent' | 'insufficient';
    readonly marsHouse?: HouseNumber;
    readonly inMangalHouse?: boolean;
    /** Benefics (BPHS 3.11) conjunct Mars (same sign) or aspecting it (graha drishti). */
    readonly beneficConjunct: readonly Graha[];
    readonly beneficAspect: readonly Graha[];
  };
  readonly popular: {
    readonly tradition: 'popular';
    readonly label: typeof POPULAR_LABEL;
    readonly definition: string;
    /** Mars in a mangal house from any of the frames in `raw`. */
    readonly present: boolean;
    readonly frames: readonly MangalFrame[];
  };
}

/**
 * Natural benefics of BPHS 3.11: "the Sun, Saturn, Mars, the waning Moon, Rahu and Ketu are
 * malefic; the other grahas benefic; Mercury joined with a malefic is malefic". Waning is the
 * profile's reading of kshina (krishna paksha). Joined = same sign.
 */
export function naturalBenefics(
  signs: Readonly<Record<Graha, SignIndex>>,
  sunLon: number,
  moonLon: number,
  profile: ConventionProfile,
): Graha[] {
  const waning = { 'krishna-paksha': norm(moonLon - sunLon) >= 180 }[profile.waningMoon];
  const malefic = new Set<Graha>(['Sun', 'Saturn', 'Mars', 'Rahu', 'Ketu']);
  if (waning) malefic.add('Moon');
  const mercuryJoined = [...malefic].some((m) => signs[m] === signs.Mercury);
  if (mercuryJoined) malefic.add('Mercury');
  return GRAHAS.filter((g) => !malefic.has(g));
}

export function mangalDosha(input: MangalInput, profile: ConventionProfile): MangalDosha {
  const mars = input.signs.Mars;
  const frames: [MangalFrame, SignIndex | undefined][] = [
    ['lagna', input.lagnaSign],
    ['Moon', input.signs.Moon],
    ['Venus', input.signs.Venus],
  ];
  const raw: MangalFrameResult[] = [];
  for (const [frame, ref] of frames) {
    if (ref === undefined) continue;
    const house = houseFrom(mars, ref) as HouseNumber;
    raw.push({ frame, house, dosha: profile.mangalHouses.includes(house) });
  }
  const benefics = naturalBenefics(input.signs, input.sunLon, input.moonLon, profile);
  const beneficConjunct = benefics.filter((g) => g !== 'Mars' && input.signs[g] === mars);
  const beneficAspect = [
    ...new Set(
      input.aspects
        .filter(
          (a) =>
            a.target.kind === 'graha' && a.target.graha === 'Mars' && benefics.includes(a.from),
        )
        .map((a) => a.from),
    ),
  ];
  const lagna = raw.find((r) => r.frame === 'lagna');
  const inMangalHouse = lagna !== undefined && CLASSICAL_MANGAL_HOUSES.includes(lagna.house);
  const state =
    lagna === undefined
      ? 'insufficient'
      : inMangalHouse && beneficConjunct.length === 0 && beneficAspect.length === 0
        ? 'present'
        : 'absent';
  const popularFrames = raw.filter((r) => r.dosha).map((r) => r.frame);
  return {
    raw,
    classical: {
      tradition: 'classical',
      source: BPHS_80_47,
      state,
      ...(lagna === undefined ? {} : { marsHouse: lagna.house, inMangalHouse }),
      beneficConjunct,
      beneficAspect,
    },
    popular: {
      tradition: 'popular',
      label: POPULAR_LABEL,
      definition:
        `Mars in house ${profile.mangalHouses.join(', ')} counted separately from the lagna, ` +
        'the Moon and Venus, with no benefic condition',
      present: popularFrames.length > 0,
      frames: popularFrames,
    },
  };
}

/** Mangal dosha of exact-time chart facts (the first segment of each fact). */
export function mangalFromChart(facts: ChartFacts, profile: ConventionProfile): MangalDosha {
  const signs = {} as Record<Graha, SignIndex>;
  for (const g of GRAHAS) signs[g] = facts.planets[g][0].value.sign;
  const lagnaSign = facts.lagnaFrame?.[0].value.lagna.sign;
  return mangalDosha(
    {
      signs,
      ...(lagnaSign === undefined ? {} : { lagnaSign }),
      aspects: facts.aspects[0].value,
      sunLon: facts.planets.Sun[0].value.lon,
      moonLon: facts.planets.Moon[0].value.lon,
    },
    profile,
  );
}

export interface MangalMatch {
  readonly classical: {
    readonly tradition: 'classical';
    readonly state: 'none' | 'one-sided' | 'cancelled-both' | 'insufficient';
    /** BPHS 80.48-49 when both partners have the classical yoga. */
    readonly cancellation?: { readonly source: typeof BPHS_80_48_49; readonly condition: string };
  };
  readonly popular: {
    readonly tradition: 'popular';
    readonly label: typeof POPULAR_LABEL;
    readonly state: 'none' | 'one-sided' | 'both';
    readonly note?: string;
  };
}

export function mangalMatch(groom: MangalDosha, bride: MangalDosha): MangalMatch {
  const g = groom.classical.state;
  const b = bride.classical.state;
  const classical: MangalMatch['classical'] =
    g === 'insufficient' || b === 'insufficient'
      ? { tradition: 'classical', state: 'insufficient' }
      : g === 'present' && b === 'present'
        ? {
            tradition: 'classical',
            state: 'cancelled-both',
            cancellation: {
              source: BPHS_80_48_49,
              condition: 'both partners have the BPHS 80.47 yoga: it is cancelled (BPHS 80.49)',
            },
          }
        : g === 'present' || b === 'present'
          ? { tradition: 'classical', state: 'one-sided' }
          : { tradition: 'classical', state: 'none' };
  const n = Number(groom.popular.present) + Number(bride.popular.present);
  const popular: MangalMatch['popular'] = {
    tradition: 'popular',
    label: POPULAR_LABEL,
    state: n === 2 ? 'both' : n === 1 ? 'one-sided' : 'none',
    ...(n === 2
      ? {
          note:
            'Popular practice treats the dosha as matched when both partners have it, counted ' +
            'from any of the three points; BPHS 80.49 states this only for the classical (lagna) yoga.',
        }
      : {}),
  };
  return { classical, popular };
}
