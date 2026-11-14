/**
 * Ashtakavarga reductions (shodhana), the shodhya pinda, the kakshya divisions and the
 * non-longevity applications built on them. Variant choices are in ADR 0020. Numbering is
 * Santhanam's; "checked" means checked against the Sanskrit e-text at
 * enjoylearningsanskrit.com/scriptures/parashara (same numbering) or the named source in
 * November 2026, "memory" means given from memory and not checked.
 *
 * Reductions and pinda
 * - Trikona shodhana, BPHS 67.1-5 (checked): in each triad of trine signs subtract the smallest
 *   count from all three; a triad holding a 0 is unchanged; equal counts all go to 0.
 * - Ekadhipatya shodhana, BPHS 68.1-6 (checked), on the trikona-reduced row, for the five pairs
 *   of signs with one lord (Cancer and Leo excluded, 68.6). Cases, "occupied" meaning the sign
 *   holds one of the seven grahas:
 *   (a) either sign has 0: no reduction (Phaladeepika 24.22, checked at siva.sh; BPHS is silent);
 *   (b) both occupied: no reduction (68.3);
 *   (c) one occupied with fewer bindus: the empty sign is made equal to it (68.3-4);
 *   (d) one occupied with more bindus: the empty sign goes to 0 (68.4);
 *   (e) one occupied, counts equal: the empty sign goes to 0 (68.5);
 *   (f) both empty, counts equal: both go to 0 (68.5);
 *   (g) both empty, counts unequal: the larger is made equal to the smaller (68.2).
 * - Rashi gunakara, BPHS 69.1-3 (checked): Aries 7, Taurus 10, Gemini 8, Cancer 4, Leo 10,
 *   Virgo 5, Libra 7, Scorpio 8, Sagittarius 9, Capricorn 5, Aquarius 11, Pisces 12.
 * - Graha gunakara, BPHS 69.4 (checked): Jupiter 10, Mars 8, Venus 7, Mercury 5, the rest 5.
 * - Rashi pinda = sum of reduced bindus x rashi gunakara; graha pinda = for each of the seven
 *   grahas, the reduced bindus of its sign x its gunakara; shodhya (yoga) pinda = their sum
 *   (69.1-2, checked).
 *
 * Kakshya (BPHS gives no kakshya verse; Phaladeepika 23.16 and 23.19, checked at siva.sh)
 * - Each sign is cut into eight parts of 3 deg 45 min, ruled in orbital order: Saturn, Jupiter,
 *   Mars, Sun, Venus, Mercury, Moon, Lagna. A graha transiting a sign gives the result of a
 *   bindu when it crosses the part whose lord gave that bindu in its own BAV.
 *
 * Applications returned as data (no prose)
 * - SAV per house from the lagna, BPHS 72.3-8 (checked): above 30 good, 25-30 middling, below
 *   25 weak; 72.29 (checked) above 40 is better still ('excellent').
 * - SAV transit test, Phaladeepika 23.20 (checked): a sign with more than 28 is favourable for
 *   transits, fewer is unfavourable; exactly 28 is left 'neutral'.
 * - SAV in three sections of four houses from the lagna, with the grahas in each, BPHS 72.9-10
 *   (checked; the section totals are our reading of "divide like a dasha").
 * - Zero-bindu signs: in the Sun's BAV (months of the Sun's transit unfit for auspicious acts,
 *   70.19), the Moon's (70.21) and Saturn's (Saturn's transit there is adverse, 70.43). Checked.
 * - Mars: bindus in the 3rd from Mars in its BAV, the siblings' house (70.24), and the signs
 *   with the most bindus in its trikona-reduced BAV (gain of land, 70.25). Checked.
 * - Mercury: bindus in the 4th from Mercury in its BAV (kin and friends, 70.28). Checked.
 * - Jupiter: bindus in the 5th from Jupiter in its BAV, and that count less the bindus given by
 *   grahas in an enemy's sign or debilitated, which 70.31 gives as the number of children
 *   (70.30-31, checked). The caller says which contributors to drop.
 *
 * Deliberately left out (longevity, death or death timing; STYLE.md forbids them)
 * - 70.5-11, 70.22-23, 70.27, 70.29, 70.32-33, 70.36: the shodhya pinda multiplied by a house's
 *   bindus and divided by 27 or 12, giving the nakshatra or sign whose Saturn transit times harm
 *   or death to father, mother, siblings, kin, children or spouse.
 * - 70.37-42: the 8th from Saturn as the house of death, years of illness from summed bindus
 *   (70.38-39, whose sum 70.40 makes a death year) and the native's death transit (70.41-42).
 * - 71.1-4: ayurdaya from the ashtakavarga.
 * - 72.11-28: monthly bindu totals read as fear of death and other dangers, with remedies.
 * Also not taken: 70.12-18 (father rules without ashtakavarga arithmetic) and 70.34 (no
 * computable rule).
 */
import type {
  Ashtakavarga,
  AshtakavargaContributor,
  SignIndex,
  SignPoints,
  StrengthGraha,
} from '../contracts.js';
import { SEVEN_GRAHAS } from './ashtakavarga.js';

/** Signs of the seven grahas (Rahu and Ketu do not occupy a sign for these rules, ADR 0020). */
export type GrahaSigns = Readonly<Record<StrengthGraha, SignIndex>>;

const at = (row: SignPoints, s: number): number => row[((s % 12) + 12) % 12] ?? 0;

/** BPHS 67.4-5: subtract each trine triad's minimum from its three signs. */
export function trikonaShodhana(bav: SignPoints): number[] {
  const out = Array.from({ length: 12 }, (_, s) => at(bav, s));
  for (let first = 0; first < 4; first++) {
    const triad = [first, first + 4, first + 8];
    const min = Math.min(...triad.map((s) => at(bav, s)));
    for (const s of triad) out[s] = at(bav, s) - min;
  }
  return out;
}

/** Sign pairs with one lord: Aries/Scorpio, Taurus/Libra, Gemini/Virgo, Sagittarius/Pisces, Capricorn/Aquarius. */
export const EKADHIPATYA_PAIRS: readonly (readonly [SignIndex, SignIndex])[] = [
  [0, 7],
  [1, 6],
  [2, 5],
  [8, 11],
  [9, 10],
];

/** BPHS 68 on a trikona-reduced row; `occupied[s]` is true when one of the seven grahas is in s. */
export function ekadhipatyaShodhana(trikona: SignPoints, occupied: readonly boolean[]): number[] {
  const out = Array.from({ length: 12 }, (_, s) => at(trikona, s));
  for (const [a, b] of EKADHIPATYA_PAIRS) {
    const va = at(trikona, a);
    const vb = at(trikona, b);
    const oa = occupied[a] === true;
    const ob = occupied[b] === true;
    if (va === 0 || vb === 0 || (oa && ob)) continue; // (a), (b)
    if (oa !== ob) {
      const [full, empty] = oa ? [a, b] : [b, a];
      const vf = at(trikona, full);
      const ve = at(trikona, empty);
      out[empty] = vf < ve ? vf : 0; // (c); (d), (e)
    } else if (va === vb) {
      out[a] = 0; // (f)
      out[b] = 0;
    } else {
      const m = Math.min(va, vb); // (g)
      out[a] = m;
      out[b] = m;
    }
  }
  return out;
}

/** BPHS 69.2-3, index = sign (0 = Aries). */
export const RASHI_GUNAKARA: readonly number[] = [7, 10, 8, 4, 10, 5, 7, 8, 9, 5, 11, 12];

/** BPHS 69.4. */
export const GRAHA_GUNAKARA: Readonly<Record<StrengthGraha, number>> = {
  Sun: 5,
  Moon: 5,
  Mars: 8,
  Mercury: 5,
  Jupiter: 10,
  Venus: 7,
  Saturn: 5,
};

export interface ShodhyaPinda {
  /** After trikona shodhana. */
  readonly trikona: SignPoints;
  /** After ekadhipatya shodhana: the reduced row the pindas use. */
  readonly reduced: SignPoints;
  readonly rashiPinda: number;
  readonly grahaPinda: number;
  /** rashiPinda + grahaPinda. */
  readonly shodhyaPinda: number;
}

export function occupiedSigns(grahaSigns: GrahaSigns): boolean[] {
  const occ = new Array<boolean>(12).fill(false);
  for (const g of SEVEN_GRAHAS) occ[grahaSigns[g]] = true;
  return occ;
}

/** Both reductions and the pindas of one BAV row. */
export function shodhyaPinda(bav: SignPoints, grahaSigns: GrahaSigns): ShodhyaPinda {
  const trikona = trikonaShodhana(bav);
  const reduced = ekadhipatyaShodhana(trikona, occupiedSigns(grahaSigns));
  const rashiPinda = reduced.reduce((t, v, s) => t + v * (RASHI_GUNAKARA[s] ?? 0), 0);
  const grahaPinda = SEVEN_GRAHAS.reduce(
    (t, g) => t + at(reduced, grahaSigns[g]) * GRAHA_GUNAKARA[g],
    0,
  );
  return { trikona, reduced, rashiPinda, grahaPinda, shodhyaPinda: rashiPinda + grahaPinda };
}

/** The shodhya pinda of each of the seven grahas' BAV. */
export function shodhyaPindas(
  av: Ashtakavarga,
  grahaSigns: GrahaSigns,
): Record<StrengthGraha, ShodhyaPinda> {
  const out = {} as Record<StrengthGraha, ShodhyaPinda>;
  for (const g of SEVEN_GRAHAS) out[g] = shodhyaPinda(av.bav[g], grahaSigns);
  return out;
}

// ---- Kakshya (Phaladeepika 23.16, 23.19)

/** Lords of the eight kakshyas of every sign, in order from 0 deg. */
export const KAKSHYA_LORDS: readonly AshtakavargaContributor[] = [
  'Saturn',
  'Jupiter',
  'Mars',
  'Sun',
  'Venus',
  'Mercury',
  'Moon',
  'Lagna',
];

export const KAKSHYA_SPAN = 30 / 8; // 3 deg 45 min

export interface Kakshya {
  readonly sign: SignIndex;
  /** 0-7 within the sign. */
  readonly index: number;
  readonly lord: AshtakavargaContributor;
  /** Degrees within the sign. */
  readonly start: number;
  readonly end: number;
}

/** The kakshya holding a sidereal longitude (degrees). */
export function kakshyaOf(longitude: number): Kakshya {
  const lon = ((longitude % 360) + 360) % 360;
  const sign = Math.floor(lon / 30) as SignIndex;
  const index = Math.min(7, Math.floor((lon - sign * 30) / KAKSHYA_SPAN));
  return {
    sign,
    index,
    lord: KAKSHYA_LORDS[index] ?? 'Lagna',
    start: index * KAKSHYA_SPAN,
    end: (index + 1) * KAKSHYA_SPAN,
  };
}

export interface KakshyaTransit {
  readonly kakshya: Kakshya;
  /** True when the kakshya's lord gave a bindu to this sign in the transiting graha's BAV. */
  readonly bindu: boolean;
}

/** Judge a graha's transit at `longitude` by its own BAV prastara. */
export function kakshyaTransit(
  av: Ashtakavarga,
  graha: StrengthGraha,
  longitude: number,
): KakshyaTransit {
  const kakshya = kakshyaOf(longitude);
  return { kakshya, bindu: at(av.prastara[graha][kakshya.lord], kakshya.sign) === 1 };
}

// ---- Applications (BPHS 70, 72; Phaladeepika 23.20)

export type SavBand = 'excellent' | 'good' | 'middling' | 'weak';
export type SavTransit = 'favourable' | 'neutral' | 'unfavourable';

/** BPHS 72.3-4, 72.29. */
export function savBand(bindus: number): SavBand {
  if (bindus > 40) return 'excellent';
  if (bindus > 30) return 'good';
  if (bindus >= 25) return 'middling';
  return 'weak';
}

/** Phaladeepika 23.20. */
export function savTransit(bindus: number): SavTransit {
  if (bindus > 28) return 'favourable';
  if (bindus < 28) return 'unfavourable';
  return 'neutral';
}

export interface SavHouse {
  /** 1-12 from the lagna. */
  readonly house: number;
  readonly sign: SignIndex;
  readonly bindus: number;
  readonly band: SavBand;
  readonly transit: SavTransit;
}

export interface SavSection {
  /** First and last house of the section. */
  readonly houses: readonly [number, number];
  readonly bindus: number;
  readonly grahas: readonly StrengthGraha[];
}

export interface HouseBindus {
  readonly sign: SignIndex;
  readonly bindus: number;
}

export interface AshtakavargaApplications {
  /** BPHS 72.3-8, 72.29; Phaladeepika 23.20. */
  readonly savHouses: readonly SavHouse[];
  /** BPHS 72.9-10: houses 1-4, 5-8, 9-12. */
  readonly savSections: readonly SavSection[];
  /** BPHS 70.19, 70.21, 70.43: signs with no bindu in that graha's BAV. */
  readonly zeroBinduSigns: Readonly<Record<'Sun' | 'Moon' | 'Saturn', readonly SignIndex[]>>;
  /** BPHS 70.24: 3rd from Mars, in Mars's BAV. */
  readonly marsThird: HouseBindus;
  /** BPHS 70.25: signs with the most bindus in Mars's trikona-reduced BAV. */
  readonly marsMostAfterTrikona: readonly SignIndex[];
  /** BPHS 70.28: 4th from Mercury, in Mercury's BAV. */
  readonly mercuryFourth: HouseBindus;
  /** BPHS 70.30-31: 5th from Jupiter, in Jupiter's BAV, and the count without the dropped contributors. */
  readonly jupiterFifth: HouseBindus & { readonly withoutDropped: number };
}

const signAt = (s: number): SignIndex => (((s % 12) + 12) % 12) as SignIndex;

function houseBindus(row: SignPoints, from: SignIndex, house: number): HouseBindus {
  const sign = signAt(from + house - 1);
  return { sign, bindus: at(row, sign) };
}

/**
 * The applications listed in the module comment. `jupiterFifthDrop` are the contributors in an
 * enemy's sign or debilitated (70.31); the caller decides them from its dignity rules.
 */
export function ashtakavargaApplications(
  av: Ashtakavarga,
  grahaSigns: GrahaSigns,
  lagna: SignIndex,
  jupiterFifthDrop: readonly StrengthGraha[] = [],
): AshtakavargaApplications {
  const savHouses = Array.from({ length: 12 }, (_, i): SavHouse => {
    const sign = signAt(lagna + i);
    const bindus = at(av.sav, sign);
    return { house: i + 1, sign, bindus, band: savBand(bindus), transit: savTransit(bindus) };
  });
  const savSections = [0, 1, 2].map((k): SavSection => {
    const hs = savHouses.slice(k * 4, k * 4 + 4);
    const signs = new Set(hs.map((h) => h.sign));
    return {
      houses: [k * 4 + 1, k * 4 + 4],
      bindus: hs.reduce((t, h) => t + h.bindus, 0),
      grahas: SEVEN_GRAHAS.filter((g) => signs.has(grahaSigns[g])),
    };
  });
  const zeros = (row: SignPoints): SignIndex[] =>
    Array.from({ length: 12 }, (_, s) => signAt(s)).filter((s) => at(row, s) === 0);
  const marsTrikona = trikonaShodhana(av.bav.Mars);
  const marsMax = Math.max(...marsTrikona);
  const fifth = houseBindus(av.bav.Jupiter, grahaSigns.Jupiter, 5);
  const dropped = jupiterFifthDrop.reduce((t, g) => t + at(av.prastara.Jupiter[g], fifth.sign), 0);
  return {
    savHouses,
    savSections,
    zeroBinduSigns: {
      Sun: zeros(av.bav.Sun),
      Moon: zeros(av.bav.Moon),
      Saturn: zeros(av.bav.Saturn),
    },
    marsThird: houseBindus(av.bav.Mars, grahaSigns.Mars, 3),
    marsMostAfterTrikona:
      marsMax > 0
        ? Array.from({ length: 12 }, (_, s) => signAt(s)).filter((s) => marsTrikona[s] === marsMax)
        : [],
    mercuryFourth: houseBindus(av.bav.Mercury, grahaSigns.Mercury, 4),
    jupiterFifth: { ...fifth, withoutDropped: fifth.bindus - dropped },
  };
}
