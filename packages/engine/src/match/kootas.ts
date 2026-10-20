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
  TARA_NAMES,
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

/** How each koota's dosha is defined; documented in docs/handoff/M2b.md. */
export const DOSHA_RULES: Readonly<Record<KootaName, string>> = {
  Varna: "score 0: the bride's varna is higher (MC 6.22)",
  Vashya: 'score 0: no vashya relation',
  Tara: 'score 0: both taras inauspicious (MC 6.24)',
  Yoni: 'score 0: enemy yonis (MC 6.26)',
  'Graha Maitri': 'either rashi lord counts the other an enemy (kheṭāritva, MC 6.33)',
  Gana: 'one partner Rakshasa, the other not (MC 6.30)',
  Bhakoot: 'signs 2/12, 5/9 or 6/8 from each other (MC 6.31; match.py)',
  Nadi: 'same nadi (MC 6.34; match.py)',
};

/** match.py _tara(): tara 1..9 of `to` counted inclusively from `from`. */
export function tara(fromNak: number, toNak: number): number {
  return (pyMod(toNak - fromNak, 27) % 9) + 1;
}

const lord7 = (g: Graha): SevenGraha => g as SevenGraha;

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
    `groom ${VARNA_NAMES[gv] ?? ''}, bride ${VARNA_NAMES[bv] ?? ''}` +
      (gv >= bv ? '' : " (bride's varna higher)"),
    gv < bv,
  );

  const gw = vashyaIdx(g);
  const bw = vashyaIdx(b);
  const vashya = VASHYA_TABLE[gw]?.[bw] ?? 0;
  push(1, vashya, `groom ${g.vashya}, bride ${b.vashya}`, vashya === 0);

  const t1 = tara(b.nakshatra, g.nakshatra);
  const t2 = tara(g.nakshatra, b.nakshatra);
  const taraScore = 1.5 * [t1, t2].filter((t) => !BAD_TARAS.includes(t)).length;
  push(
    2,
    taraScore,
    `bride->groom ${String(t1)} (${TARA_NAMES[t1 - 1] ?? ''}), groom->bride ${String(t2)} ` +
      `(${TARA_NAMES[t2 - 1] ?? ''}); 3/5/7 inauspicious`,
    taraScore === 0,
  );

  const gy = NAK_YONI[g.nakshatra] ?? 0;
  const by = NAK_YONI[b.nakshatra] ?? 0;
  const yoni = YONI_TABLE[gy]?.[by] ?? 0;
  push(3, yoni, `groom ${YONI_ANIMALS[gy] ?? ''}, bride ${YONI_ANIMALS[by] ?? ''}`, yoni === 0);

  const gl = g.rashiLord;
  const bl = b.rashiLord;
  const m = maitri(gl, bl);
  const rel = (x: Graha, y: Graha): string => relationship(lord7(x), lord7(y));
  push(
    4,
    m,
    `lords ${gl} / ${bl}: ` +
      (gl === bl ? 'same lord' : `${gl}->${bl} ${rel(gl, bl)}, ${bl}->${gl} ${rel(bl, gl)}`),
    gl !== bl && (rel(gl, bl) === 'enemy' || rel(bl, gl) === 'enemy'),
  );

  const gg = NAK_GANA[g.nakshatra] ?? 0;
  const bg = NAK_GANA[b.nakshatra] ?? 0;
  push(
    5,
    GANA_TABLE[gg]?.[bg] ?? 0,
    `groom ${GANA_NAMES[gg] ?? ''}, bride ${GANA_NAMES[bg] ?? ''}`,
    (gg === 2) !== (bg === 2),
  );

  const [dist, back] = bhakootDistances(g.rashi, b.rashi);
  const bhakootBad = BAD_BHAKOOT.includes(dist);
  push(
    6,
    bhakootBad ? 0 : 7,
    `signs ${SIGNS[g.rashi]} / ${SIGNS[b.rashi]}: ${String(dist)}/${String(back)}` +
      (bhakootBad ? ' -> Bhakoot dosha' : ''),
    bhakootBad,
  );

  const gn = nadiIndex(g.nakshatra);
  const bn = nadiIndex(b.nakshatra);
  push(
    7,
    gn === bn ? 0 : 8,
    `groom ${NADI_NAMES[gn] ?? ''}, bride ${NADI_NAMES[bn] ?? ''}` +
      (gn === bn ? ' -> Nadi dosha' : ''),
    gn === bn,
  );
  return out;
}

export const nakshatraName = (n: number): string => NAKSHATRAS[n] ?? '';
