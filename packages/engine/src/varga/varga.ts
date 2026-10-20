/**
 * Divisional signs. D9 as reference/python/horoscope/chart.py navamsa_sign;
 * D10 per BPHS 6.13 (dashamsha: from the sign itself in odd signs, from its
 * 9th in even signs). Both work on whole units of the division so that exact
 * boundaries (lon a multiple of the span) land in the later division.
 */
import type { Graha, SignIndex, VargaChart, VargaId } from '../contracts.js';
import { marginOf, type MarginKind } from '../chart/margin.js';
import { pyFloorDiv } from '../chart/pymath.js';
import { GRAHAS } from '../chart/tables.js';
import { norm, signIndex } from '../chart/zodiac.js';

/**
 * D9 sign. Navamsa n (0..107) counted from 0 Aries falls in sign n mod 12;
 * this equals BPHS 6.12 (movable signs count from themselves, fixed from the
 * 9th, dual from the 5th).
 */
export function navamsaSign(lon: number): SignIndex {
  return (Math.trunc(pyFloorDiv(norm(lon) * 3, 10)) % 12) as SignIndex;
}

/**
 * D10 sign. BPHS 6.13: "दशमांशाः स्वतश्चौजे युग्म तन्नवमात्" - in an odd sign
 * the dashamshas count from the sign itself, in an even sign from its 9th.
 * Sign index 0 (Aries) is odd.
 */
export function dasamsaSign(lon: number): SignIndex {
  const l = norm(lon);
  const s = signIndex(l);
  const part = Math.max(0, Math.min(Math.trunc(pyFloorDiv(l, 3)) - s * 10, 9));
  const start = s % 2 === 0 ? s : s + 8;
  return ((start + part) % 12) as SignIndex;
}

export function vargaSign(varga: VargaId, lon: number): SignIndex {
  if (varga === 'D9') return navamsaSign(lon);
  if (varga === 'D10') return dasamsaSign(lon);
  return signIndex(lon);
}

const VARGA_MARGIN: Readonly<Record<VargaId, MarginKind>> = {
  D1: 'sign',
  D9: 'navamsa',
  D10: 'dasamsa',
};

export interface VargaPoint {
  readonly lon: number;
  /** deg/day, for the birth-time margin. */
  readonly rate: number;
}

/** One varga chart from sidereal longitudes; `lagna` is absent when the birth time is unknown. */
export function vargaChart(
  varga: VargaId,
  planets: Readonly<Record<Graha, VargaPoint>>,
  lagna?: VargaPoint,
): VargaChart {
  const signs = {} as Record<Graha, SignIndex>;
  const margins: Partial<Record<Graha | 'Lagna', ReturnType<typeof marginOf>>> = {};
  for (const g of GRAHAS) {
    const p = planets[g];
    signs[g] = vargaSign(varga, p.lon);
    margins[g] = marginOf(p.lon, p.rate, VARGA_MARGIN[varga]);
  }
  const vargottama =
    varga === 'D9' ? GRAHAS.filter((g) => signs[g] === signIndex(planets[g].lon)) : [];
  if (lagna === undefined) return { varga, signs, vargottama, margins };
  margins.Lagna = marginOf(lagna.lon, lagna.rate, VARGA_MARGIN[varga]);
  return { varga, lagnaSign: vargaSign(varga, lagna.lon), signs, vargottama, margins };
}
