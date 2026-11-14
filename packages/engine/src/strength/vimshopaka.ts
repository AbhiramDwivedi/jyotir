/**
 * Vimshopaka bala, the 20-point varga strength of the seven grahas (BPHS ch. 7, Santhanam's
 * numbering). Choices are recorded in docs/adr/0015-shodashavarga-vimshopaka.md.
 *
 * - Weights (svavishva) per scheme: shadvarga 7.17, saptavarga 7.18-19, dashavarga 7.20-21,
 *   shodashavarga 7.22-24.
 * - Dignity points (varga vishva), 7.24-25: own varga 20, adhimitra 18, mitra 15, sama 10,
 *   shatru 7, adhishatru 5. These are the five compound (panchadha) relations of BPHS 3.55-57,
 *   with the temporal part taken from D1, as Santhanam's note to 7.26-27 says.
 * - Points in one varga = weight x vishva / 20 (7.26); the total grades the graha (7.26-27).
 *
 * All verses were checked against the Sanskrit e-text at enjoylearningsanskrit.com (chapter 7)
 * and Santhanam's BPHS vol. 1 (Ranjan, 1992; archive.org scan, pp. 95-99).
 */
import type { SignIndex } from '../contracts.js';
import { SIGN_LORDS, type SevenGraha } from '../chart/tables.js';
import { signIndex } from '../chart/zodiac.js';
import { vargaSignAny, type ShodashaVargaId } from '../varga/shodasha.js';
import { SEVEN_GRAHAS } from './ashtakavarga.js';
import { compoundRelation, type Compound } from './shadbala.js';

export type VimshopakaScheme = 'shadvarga' | 'saptavarga' | 'dashavarga' | 'shodashavarga';

/** Svavishva: the weight of each varga in each scheme. Each scheme sums to 20. */
export const VIMSHOPAKA_WEIGHTS: Readonly<
  Record<VimshopakaScheme, Readonly<Partial<Record<ShodashaVargaId, number>>>>
> = {
  shadvarga: { D1: 6, D2: 2, D3: 4, D9: 5, D12: 2, D30: 1 },
  saptavarga: { D1: 5, D2: 2, D3: 3, D7: 2.5, D9: 4.5, D12: 2, D30: 1 },
  dashavarga: {
    D1: 3,
    D2: 1.5,
    D3: 1.5,
    D7: 1.5,
    D9: 1.5,
    D10: 1.5,
    D12: 1.5,
    D16: 1.5,
    D30: 1.5,
    D60: 5,
  },
  shodashavarga: {
    D1: 3.5,
    D2: 1,
    D3: 1,
    D4: 0.5,
    D7: 0.5,
    D9: 3,
    D10: 0.5,
    D12: 0.5,
    D16: 2,
    D20: 0.5,
    D24: 0.5,
    D27: 0.5,
    D30: 1,
    D40: 0.5,
    D45: 0.5,
    D60: 4,
  },
};

export type VargaDignity = 'own' | Compound;

/** Varga vishva, BPHS 7.24-25. */
export const VARGA_VISHVA: Readonly<Record<VargaDignity, number>> = {
  own: 20,
  adhimitra: 18,
  mitra: 15,
  sama: 10,
  shatru: 7,
  adhishatru: 5,
};

/** BPHS 7.26-27: below 5 no result, then little, medium, and full above 15. */
export type VimshopakaGrade = 'none' | 'little' | 'medium' | 'full';

export interface VimshopakaEntry {
  readonly varga: ShodashaVargaId;
  readonly sign: SignIndex;
  readonly lord: SevenGraha;
  readonly dignity: VargaDignity;
  /** Svavishva of this varga in the scheme. */
  readonly weight: number;
  /** weight x vishva / 20. */
  readonly points: number;
}

export interface Vimshopaka {
  readonly graha: SevenGraha;
  readonly scheme: VimshopakaScheme;
  readonly entries: readonly VimshopakaEntry[];
  /** Out of 20. */
  readonly total: number;
  readonly grade: VimshopakaGrade;
}

export function vimshopakaGrade(total: number): VimshopakaGrade {
  if (total < 5) return 'none';
  if (total < 10) return 'little';
  if (total < 15) return 'medium';
  return 'full';
}

/**
 * Vimshopaka of one graha. `d1Signs` gives the rasi sign of each graha, for the temporal part of
 * the compound relation; only the lords of g's varga signs are read.
 */
export function vimshopakaOf(
  g: SevenGraha,
  lon: number,
  scheme: VimshopakaScheme,
  d1Signs: Readonly<Record<SevenGraha, number>>,
): Vimshopaka {
  const entries: VimshopakaEntry[] = [];
  for (const [varga, weight] of Object.entries(VIMSHOPAKA_WEIGHTS[scheme]) as [
    ShodashaVargaId,
    number,
  ][]) {
    const sign = vargaSignAny(varga, lon);
    const lord = SIGN_LORDS[sign] ?? g;
    const dignity: VargaDignity =
      lord === g ? 'own' : compoundRelation(g, lord, d1Signs[g], d1Signs[lord]);
    entries.push({
      varga,
      sign,
      lord,
      dignity,
      weight,
      points: (weight * VARGA_VISHVA[dignity]) / 20,
    });
  }
  const total = entries.reduce((a, e) => a + e.points, 0);
  return { graha: g, scheme, entries, total, grade: vimshopakaGrade(total) };
}

/** Vimshopaka of the seven grahas from their sidereal longitudes. */
export function vimshopaka(
  scheme: VimshopakaScheme,
  lons: Readonly<Record<SevenGraha, number>>,
): Readonly<Record<SevenGraha, Vimshopaka>> {
  const d1 = {} as Record<SevenGraha, number>;
  for (const g of SEVEN_GRAHAS) d1[g] = signIndex(lons[g]);
  const out = {} as Record<SevenGraha, Vimshopaka>;
  for (const g of SEVEN_GRAHAS) out[g] = vimshopakaOf(g, lons[g], scheme, d1);
  return out;
}
