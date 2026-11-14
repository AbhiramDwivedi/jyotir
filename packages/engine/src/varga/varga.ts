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
 * D2 sign (hora), BPHS 6.5: in an odd sign the first 15 deg is the Sun's hora (Leo) and the
 * second the Moon's (Cancer); in an even sign the order is reversed. (6.6 also names a hora in
 * two cycles from Aries, the parivritti hora; we use 6.5, see ADR 0015.)
 */
export function horaSign(lon: number): SignIndex {
  const l = norm(lon);
  const s = signIndex(l);
  const firstHalf = Math.trunc(pyFloorDiv(l, 15)) - s * 2 === 0;
  const odd = s % 2 === 0;
  return odd === firstHalf ? 4 : 3;
}

/**
 * D3 sign (drekkana), BPHS 6.8: the sign itself, its 5th and its 9th for the three 10 deg parts.
 * (6.7 states the drekkanas as three cycles from Aries; we use 6.8, see ADR 0015.)
 */
export function drekkanaSign(lon: number): SignIndex {
  const l = norm(lon);
  const s = signIndex(l);
  const part = Math.max(0, Math.min(Math.trunc(pyFloorDiv(l, 10)) - s * 3, 2));
  return ((s + part * 4) % 12) as SignIndex;
}

/** D12 sign (dvadashamsha), BPHS 6.15: twelve parts of 2 deg 30' counted from the sign itself. */
export function dvadasamsaSign(lon: number): SignIndex {
  const l = norm(lon);
  const s = signIndex(l);
  const part = Math.max(0, Math.min(Math.trunc(pyFloorDiv(l * 2, 5)) - s * 12, 11));
  return ((s + part) % 12) as SignIndex;
}

/**
 * D30 sign (trimshamsha), BPHS 6.27: odd signs 5 deg Mars (Aries), 5 Saturn (Aquarius),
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

/** Index (0..n-1) of the n-th part of its sign that `lon` falls in, in whole units of 30/n deg. */
function partOf(lon: number, n: number): { readonly s: number; readonly p: number } {
  const l = norm(lon);
  const s = signIndex(l);
  return { s, p: Math.max(0, Math.min(Math.trunc(pyFloorDiv(l * n, 30)) - s * n, n - 1)) };
}

/** Start sign for a movable, fixed or dual sign (sign index mod 3 = 0, 1, 2). */
const byQuality = (s: number, movable: number, fixed: number, dual: number): number =>
  [movable, fixed, dual][s % 3] ?? movable;

/** D4 sign (chaturthamsha), BPHS 6.9: the lords of the four kendras from the sign itself. */
export function chaturthamsaSign(lon: number): SignIndex {
  const { s, p } = partOf(lon, 4);
  return ((s + p * 3) % 12) as SignIndex;
}

/** D16 sign (shodashamsha), BPHS 6.16: from Aries in movable, Leo in fixed, Sagittarius in dual signs. */
export function shodasamsaSign(lon: number): SignIndex {
  const { s, p } = partOf(lon, 16);
  return ((byQuality(s, 0, 4, 8) + p) % 12) as SignIndex;
}

/** D20 sign (vimshamsha), BPHS 6.17: from Aries in movable, Sagittarius in fixed, Leo in dual signs. */
export function vimsamsaSign(lon: number): SignIndex {
  const { s, p } = partOf(lon, 20);
  return ((byQuality(s, 0, 8, 4) + p) % 12) as SignIndex;
}

/** D24 sign (chaturvimshamsha, siddhamsha), BPHS 6.22: from Leo in odd signs, Cancer in even. */
export function siddhamsaSign(lon: number): SignIndex {
  const { s, p } = partOf(lon, 24);
  return (((s % 2 === 0 ? 4 : 3) + p) % 12) as SignIndex;
}

/**
 * D27 sign (bhamsha, saptavimshamsha), BPHS 6.26: counted from Aries and the other movable
 * signs in order, that is from Aries, Cancer, Libra and Capricorn for fiery, earthy, airy and
 * watery signs (sign index mod 4 = 0, 1, 2, 3).
 */
export function bhamsaSign(lon: number): SignIndex {
  const { s, p } = partOf(lon, 27);
  return (((s % 4) * 3 + p) % 12) as SignIndex;
}

/** D40 sign (khavedamsha), BPHS 6.29: from Aries in odd signs, from Libra in even signs. */
export function khavedamsaSign(lon: number): SignIndex {
  const { s, p } = partOf(lon, 40);
  return (((s % 2 === 0 ? 0 : 6) + p) % 12) as SignIndex;
}

/** D45 sign (akshavedamsha), BPHS 6.31: from Aries in movable, Leo in fixed, Sagittarius in dual signs. */
export function akshavedamsaSign(lon: number): SignIndex {
  const { s, p } = partOf(lon, 45);
  return ((byQuality(s, 0, 4, 8) + p) % 12) as SignIndex;
}

/**
 * D60 sign (shashtyamsha), BPHS 6.33: drop the sign, double the degrees, divide by 12, and
 * count the remainder plus one from that sign ("tad-rasheh"). So part p (0..59) of 30' falls in
 * the sign p mod 12 places on from the sign itself.
 */
export function shashtyamsaSign(lon: number): SignIndex {
  const { s, p } = partOf(lon, 60);
  return ((s + p) % 12) as SignIndex;
}

/**
 * The 60 shashtyamsha deities for odd signs, BPHS 6.34-39, in R. Santhanam's reading (BPHS
 * vol. 1, Ranjan 1992, notes to 6.33-41, checked against the archive.org scan). In even signs
 * the order is reversed (6.40).
 */
export const SHASHTYAMSA_DEITIES = [
  'Ghora',
  'Rakshasa',
  'Deva',
  'Kubera',
  'Yaksha',
  'Kinnara',
  'Bhrashta',
  'Kulaghna',
  'Garala',
  'Vahni',
  'Maya',
  'Purishaka',
  'Apampati',
  'Marutvan',
  'Kala',
  'Sarpa',
  'Amrita',
  'Indu',
  'Mridu',
  'Komala',
  'Heramba',
  'Brahma',
  'Vishnu',
  'Maheshvara',
  'Deva',
  'Ardra',
  'Kalinasha',
  'Kshitisha',
  'Kamalakara',
  'Gulika',
  'Mrityu',
  'Kala',
  'Davagni',
  'Ghora',
  'Yama',
  'Kantaka',
  'Sudha',
  'Amrita',
  'Purnachandra',
  'Vishadagdha',
  'Kulanasha',
  'Vamshakshaya',
  'Utpata',
  'Kala',
  'Saumya',
  'Komala',
  'Shitala',
  'Karaladamshtra',
  'Chandramukhi',
  'Pravina',
  'Kalapavaka',
  'Dandayudha',
  'Nirmala',
  'Saumya',
  'Krura',
  'Atishitala',
  'Amrita',
  'Payodhi',
  'Bhramana',
  'Chandrarekha',
] as const;

/** The deity of the shashtyamsha `lon` falls in (BPHS 6.34-40). */
export function shashtyamsaDeity(lon: number): (typeof SHASHTYAMSA_DEITIES)[number] {
  const { s, p } = partOf(lon, 60);
  return SHASHTYAMSA_DEITIES[s % 2 === 0 ? p : 59 - p] ?? 'Ghora';
}

const SIGN_FN: Readonly<Record<VargaId, (lon: number) => SignIndex>> = {
  D1: signIndex,
  D2: horaSign,
  D3: drekkanaSign,
  D4: chaturthamsaSign,
  D7: saptamsaSign,
  D9: navamsaSign,
  D10: dasamsaSign,
  D12: dvadasamsaSign,
  D16: shodasamsaSign,
  D20: vimsamsaSign,
  D24: siddhamsaSign,
  D27: bhamsaSign,
  D30: trimsamsaSign,
  D40: khavedamsaSign,
  D45: akshavedamsaSign,
  D60: shashtyamsaSign,
};

/** The sign that sidereal longitude `lon` occupies in `varga` (any of the sixteen). */
export function vargaSign(varga: VargaId, lon: number): SignIndex {
  return SIGN_FN[varga](lon);
}

const VARGA_MARGIN: Readonly<Record<VargaId, MarginKind>> = {
  D1: 'sign',
  D2: 'hora',
  D3: 'drekkana',
  D4: 'chaturthamsa',
  D7: 'saptamsa',
  D9: 'navamsa',
  D10: 'dasamsa',
  D12: 'dvadasamsa',
  D16: 'shodasamsa',
  D20: 'vimsamsa',
  D24: 'siddhamsa',
  D27: 'bhamsa',
  D30: 'trimsamsa',
  D40: 'khavedamsa',
  D45: 'akshavedamsa',
  D60: 'shashtyamsa',
};

/** The boundary kind of a varga's signs (for its margins and its scan fields). */
export const vargaMarginKind = (varga: VargaId): MarginKind => VARGA_MARGIN[varga];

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
