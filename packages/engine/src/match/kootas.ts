/**
 * Raw Ashtakoota scores, ported exactly from reference/python/horoscope/match.py guna_milan():
 * same groom/bride directionality, tables and scores. Exceptions never change these numbers;
 * they are separate findings (exceptions.ts).
 */
import type { Graha, KootaInputs, SignIndex } from '../contracts.js';
import { relationship } from '../chart/dignity.js';
import { NAKSHATRAS, SIGNS, type SevenGraha } from '../chart/tables.js';
import { pyMod } from '../chart/pymath.js';
import {
  GANA_NAMES,
  NAK_GANA,
  NAK_YONI,
  NADI_NAMES,
  VARNA_NAMES,
  VASHYA_GROUPS,
  YONI_ANIMALS,
  nadiIndex,
  varnaRank,
} from '../avakhada/tables.js';
import {
  BAD_BHAKOOT,
  BAD_TARAS,
  GANA_TABLE,
  KOOTAS,
  VASHYA_TABLE,
  YONI_TABLE,
  type KootaName,
} from './tables.js';

export interface RawKoota {
  readonly koota: KootaName;
  readonly max: number;
  readonly score: number;
  readonly detail: string;
  /** Whether this koota's dosha holds before any exception (see DOSHA_RULES). */
  readonly dosha: boolean;
}

/**
 * How each koota's dosha is defined, as reader text (one sentence, no final full stop), citing
 * the verse by work and number only; documented in docs/handoff/M2b.md.
 */
export const DOSHA_RULES: Readonly<Record<KootaName, string>> = {
  Varna: "the bride's varna is higher than the groom's (Muhurta Chintamani 6.22)",
  Vashya: 'neither Moon sign belongs to a group drawn to the other (no vashya)',
  Tara: 'both taras are unfavourable (Muhurta Chintamani 6.24)',
  Yoni: 'the two yonis are enemies (Muhurta Chintamani 6.26)',
  'Graha Maitri': 'one Moon-sign lord counts the other an enemy (Muhurta Chintamani 6.33)',
  Gana: "one partner's gana is Rakshasa and the other's is not (Muhurta Chintamani 6.30)",
  Bhakoot:
    'the Moon signs are second and twelfth, fifth and ninth, or sixth and eighth from each other (Muhurta Chintamani 6.31)',
  Nadi: 'both Moons are in nakshatras of the same nadi (Muhurta Chintamani 6.34)',
};

const ORDINAL = [
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth',
  'eleventh',
  'twelfth',
] as const;
const ordinal = (n: number): string => ORDINAL[n - 1] ?? String(n);

/** match.py _tara(): tara 1..9 of `to` counted inclusively from `from`. */
export function tara(fromNak: number, toNak: number): number {
  return (pyMod(toNak - fromNak, 27) % 9) + 1;
}

/** The inclusive nakshatra count (1-27) from one Moon's nakshatra to the other's (MC 6.24). */
const count = (fromNak: number, toNak: number): number => pyMod(toNak - fromNak, 27) + 1;

const lord7 = (g: Graha): SevenGraha => g as SevenGraha;
const article = (r: string): string =>
  r === 'enemy' ? 'an enemy' : r === 'friend' ? 'a friend' : r;

/** match.py _maitri(): Graha Maitri points from the two rashi lords. */
export function maitri(a: Graha, b: Graha): number {
  if (a === b) return 5;
  const pair = [relationship(lord7(a), lord7(b)), relationship(lord7(b), lord7(a))].sort();
  const key = pair.join('/');
  const table: Readonly<Record<string, number>> = {
    'friend/friend': 5,
    'friend/neutral': 4,
    'neutral/neutral': 3,
    'enemy/friend': 1,
    'enemy/neutral': 0.5,
    'enemy/enemy': 0,
  };
  return table[key] ?? 0;
}

/** Same lord, or each lord a natural friend of the other (Graha Maitri 5). */
export function lordsFriendly(a: Graha, b: Graha): boolean {
  return (
    a === b ||
    (relationship(lord7(a), lord7(b)) === 'friend' && relationship(lord7(b), lord7(a)) === 'friend')
  );
}

const vashyaIdx = (k: KootaInputs): number => VASHYA_GROUPS.indexOf(k.vashya);

/** Bhakoot distance of the bride's sign counted from the groom's, and back (1..12). */
export function bhakootDistances(g: SignIndex, b: SignIndex): readonly [number, number] {
  return [pyMod(b - g, 12) + 1, pyMod(g - b, 12) + 1];
}

export function rawKootas(groom: KootaInputs, bride: KootaInputs): readonly RawKoota[] {
  const g = groom;
  const b = bride;
  const out: RawKoota[] = [];
  const push = (i: number, score: number, detail: string, dosha: boolean): void => {
    const [koota, max] = KOOTAS[i] ?? KOOTAS[0];
    out.push({ koota, max, score, detail, dosha });
  };

  const gv = varnaRank(g.rashi);
  const bv = varnaRank(b.rashi);
  push(
    0,
    gv >= bv ? 1 : 0,
    `The groom's varna is ${VARNA_NAMES[gv] ?? ''} and the bride's ${VARNA_NAMES[bv] ?? ''}` +
      (gv >= bv ? '.' : "; the bride's varna is the higher one."),
    gv < bv,
  );

  const gw = vashyaIdx(g);
  const bw = vashyaIdx(b);
  const vashya = VASHYA_TABLE[gw]?.[bw] ?? 0;
  push(
    1,
    vashya,
    `The groom's Moon sign is in the ${g.vashya} vashya group and the bride's in ${b.vashya}.`,
    vashya === 0,
  );

  const t1 = tara(b.nakshatra, g.nakshatra);
  const t2 = tara(g.nakshatra, b.nakshatra);
  const taraScore = 1.5 * [t1, t2].filter((t) => !BAD_TARAS.includes(t)).length;
  // Reader text gives the count and whether it is favourable; the tara names (TARA_NAMES) stay
  // out of it, as some of them are bare words for misfortune (tables.ts keeps them).
  const taraWord = (t: number): string =>
    BAD_TARAS.includes(t) ? 'an unfavourable tara' : 'a favourable tara';
  push(
    2,
    taraScore,
    'Tara counts the nakshatras from one Moon to the other in groups of nine; the third, fifth ' +
      `and seventh are unfavourable. Counted from the bride's nakshatra, the groom's is number ` +
      `${String(count(b.nakshatra, g.nakshatra))} and falls in tara ${String(t1)}, ${taraWord(t1)}; ` +
      `counted from the groom's, the bride's is number ${String(count(g.nakshatra, b.nakshatra))} ` +
      `and falls in tara ${String(t2)}, ${taraWord(t2)}.`,
    taraScore === 0,
  );

  const gy = NAK_YONI[g.nakshatra] ?? 0;
  const by = NAK_YONI[b.nakshatra] ?? 0;
  const yoni = YONI_TABLE[gy]?.[by] ?? 0;
  push(
    3,
    yoni,
    `The groom's yoni is ${YONI_ANIMALS[gy] ?? ''} and the bride's ${YONI_ANIMALS[by] ?? ''}.`,
    yoni === 0,
  );

  const gl = g.rashiLord;
  const bl = b.rashiLord;
  const m = maitri(gl, bl);
  const rel = (x: Graha, y: Graha): string => relationship(lord7(x), lord7(y));
  push(
    4,
    m,
    gl === bl
      ? `Both Moon signs have the same lord, ${gl}.`
      : `The Moon-sign lords are ${gl} (groom) and ${bl} (bride): ${gl} counts ${bl} ` +
          `${article(rel(gl, bl))}, and ${bl} counts ${gl} ${article(rel(bl, gl))}.`,
    gl !== bl && (rel(gl, bl) === 'enemy' || rel(bl, gl) === 'enemy'),
  );

  const gg = NAK_GANA[g.nakshatra] ?? 0;
  const bg = NAK_GANA[b.nakshatra] ?? 0;
  push(
    5,
    GANA_TABLE[gg]?.[bg] ?? 0,
    `The groom's gana is ${GANA_NAMES[gg] ?? ''} and the bride's ${GANA_NAMES[bg] ?? ''}.`,
    (gg === 2) !== (bg === 2),
  );

  const [dist, back] = bhakootDistances(g.rashi, b.rashi);
  const bhakootBad = BAD_BHAKOOT.includes(dist);
  push(
    6,
    bhakootBad ? 0 : 7,
    `The Moon signs are ${SIGNS[g.rashi]} (groom) and ${SIGNS[b.rashi]} (bride): the bride's ` +
      `is the ${ordinal(dist)} sign from the groom's, and the groom's the ${ordinal(back)} from ` +
      "the bride's" +
      (bhakootBad ? ', a pairing that gives Bhakoot dosha.' : '.'),
    bhakootBad,
  );

  const gn = nadiIndex(g.nakshatra);
  const bn = nadiIndex(b.nakshatra);
  push(
    7,
    gn === bn ? 0 : 8,
    gn === bn
      ? `Both Moons are in nakshatras of the ${NADI_NAMES[gn] ?? ''} nadi, which gives Nadi dosha.`
      : `The groom's nadi is ${NADI_NAMES[gn] ?? ''} and the bride's ${NADI_NAMES[bn] ?? ''}.`,
    gn === bn,
  );
  return out;
}

export const nakshatraName = (n: number): string => NAKSHATRAS[n] ?? '';
