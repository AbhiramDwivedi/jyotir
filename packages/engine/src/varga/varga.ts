/**
 * Divisional signs. D9 as reference/python/horoscope/chart.py navamsa_sign;
 * D7 per BPHS 6.10 (saptamsha: from the sign itself in odd signs, from its
 * 7th in even signs); D10 per BPHS 6.13 (dashamsha: from the sign itself in
 * odd signs, from its 9th in even signs). All work on whole units of the
 * division so that exact boundaries (lon a multiple of the span) land in the
 * later division.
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
 * D7 sign. BPHS 6.10: "सप्तांशपास्त्वोजगृहे गणनीया निजेशतः युग्मराशौ तु
 * विज्ञेयाः सप्तमर्क्षादिनायकात्" - in an odd sign the saptamshas (30/7 deg
 * each) count from the sign itself, in an even sign from its 7th. Saptamsha n
 * (0..83) counted from 0 Aries is found as floor(lon * 7 / 30), so the span
 * 30/7 (not exact in floating point) is never formed.
 */
export function saptamsaSign(lon: number): SignIndex {
  const l = norm(lon);
  const s = signIndex(l);
  const part = Math.max(0, Math.min(Math.trunc(pyFloorDiv(l * 7, 30)) - s * 7, 6));
  const start = s % 2 === 0 ? s : s + 6;
  return ((start + part) % 12) as SignIndex;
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

/**
 * D2 sign (hora), BPHS 6.5-6: in an odd sign the first 15 deg is the Sun's hora (Leo) and the
 * second the Moon's (Cancer); in an even sign the order is reversed.
 */
export function horaSign(lon: number): SignIndex {
  const l = norm(lon);
  const s = signIndex(l);
  const firstHalf = Math.trunc(pyFloorDiv(l, 15)) - s * 2 === 0;
  const odd = s % 2 === 0;
  return odd === firstHalf ? 4 : 3;
}

/** D3 sign (drekkana), BPHS 6.7: the sign itself, its 5th and its 9th for the three 10 deg parts. */
export function drekkanaSign(lon: number): SignIndex {
  const l = norm(lon);
  const s = signIndex(l);
  const part = Math.max(0, Math.min(Math.trunc(pyFloorDiv(l, 10)) - s * 3, 2));
  return ((s + part * 4) % 12) as SignIndex;
}

/** D12 sign (dvadashamsha), BPHS 6.14: twelve parts of 2 deg 30' counted from the sign itself. */
export function dvadasamsaSign(lon: number): SignIndex {
  const l = norm(lon);
  const s = signIndex(l);
  const part = Math.max(0, Math.min(Math.trunc(pyFloorDiv(l * 2, 5)) - s * 12, 11));
  return ((s + part) % 12) as SignIndex;
}

/**
 * D30 sign (trimshamsha), BPHS 6.15-17: odd signs 5 deg Mars (Aries), 5 Saturn (Aquarius),
 * 8 Jupiter (Sagittarius), 7 Mercury (Gemini), 5 Venus (Libra); even signs reversed: 5 Venus
 * (Taurus), 7 Mercury (Virgo), 8 Jupiter (Pisces), 5 Saturn (Capricorn), 5 Mars (Scorpio).
 */
export function trimsamsaSign(lon: number): SignIndex {
  const l = norm(lon);
  const s = signIndex(l);
  const d = l - s * 30;
  if (s % 2 === 0) return d < 5 ? 0 : d < 10 ? 10 : d < 18 ? 8 : d < 25 ? 2 : 6;
  return d < 5 ? 1 : d < 12 ? 5 : d < 20 ? 11 : d < 25 ? 9 : 7;
}

export function vargaSign(varga: VargaId, lon: number): SignIndex {
  if (varga === 'D7') return saptamsaSign(lon);
  if (varga === 'D9') return navamsaSign(lon);
  if (varga === 'D10') return dasamsaSign(lon);
  return signIndex(lon);
}

const VARGA_MARGIN: Readonly<Record<VargaId, MarginKind>> = {
  D1: 'sign',
  D7: 'saptamsa',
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
