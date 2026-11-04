/**
 * V3 traditional fidelity: D7, D9 and D10 against textbook cases and against the verse rules
 * themselves (BPHS 6.10 saptamsha, 6.12 navamsa, 6.13 dashamsha, read in
 * sanskrit/raw_etexts@1ee0342b), with exact-boundary tests (a boundary belongs to the later
 * division).
 */
import { describe, expect, it } from 'vitest';
import { SIGNS, dasamsaSign, navamsaSign, saptamsaSign, vargaSign } from '../src/index.js';

const name = (s: number): string => SIGNS[s] ?? '?';

/** Sign abbreviations for the hand-written tables below. */
const AB: Readonly<Record<string, number>> = {
  Ar: 0,
  Ta: 1,
  Ge: 2,
  Cn: 3,
  Le: 4,
  Vi: 5,
  Li: 6,
  Sc: 7,
  Sg: 8,
  Cp: 9,
  Aq: 10,
  Pi: 11,
};
const abbr = (s: number): string => Object.keys(AB).find((k) => AB[k] === s) ?? '?';
const row = (r: string): string[] => r.split(' ');

/**
 * D9, written out by hand from BPHS 6.12 (movable signs count from themselves, fixed from the
 * 9th, dual from the 5th): rows = D1 sign Aries..Pisces, columns = the 9 navamsas.
 */
const D9_TABLE: readonly (readonly string[])[] = [
  row('Ar Ta Ge Cn Le Vi Li Sc Sg'), // Aries (movable): from Aries
  row('Cp Aq Pi Ar Ta Ge Cn Le Vi'), // Taurus (fixed): from Capricorn
  row('Li Sc Sg Cp Aq Pi Ar Ta Ge'), // Gemini (dual): from Libra
  row('Cn Le Vi Li Sc Sg Cp Aq Pi'), // Cancer
  row('Ar Ta Ge Cn Le Vi Li Sc Sg'), // Leo: from Aries
  row('Cp Aq Pi Ar Ta Ge Cn Le Vi'), // Virgo: from Capricorn
  row('Li Sc Sg Cp Aq Pi Ar Ta Ge'), // Libra
  row('Cn Le Vi Li Sc Sg Cp Aq Pi'), // Scorpio: from Cancer
  row('Ar Ta Ge Cn Le Vi Li Sc Sg'), // Sagittarius: from Aries
  row('Cp Aq Pi Ar Ta Ge Cn Le Vi'), // Capricorn
  row('Li Sc Sg Cp Aq Pi Ar Ta Ge'), // Aquarius: from Libra
  row('Cn Le Vi Li Sc Sg Cp Aq Pi'), // Pisces: from Cancer
];

/**
 * D10, written out by hand from BPHS 6.13 (odd sign: from itself; even sign: from its 9th):
 * rows = D1 sign Aries..Pisces, columns = the 10 dashamshas of 3 degrees.
 */
const D10_TABLE: readonly (readonly string[])[] = [
  row('Ar Ta Ge Cn Le Vi Li Sc Sg Cp'), // Aries (odd): from Aries
  row('Cp Aq Pi Ar Ta Ge Cn Le Vi Li'), // Taurus (even): 9th = Capricorn
  row('Ge Cn Le Vi Li Sc Sg Cp Aq Pi'), // Gemini (odd)
  row('Pi Ar Ta Ge Cn Le Vi Li Sc Sg'), // Cancer: 9th = Pisces
  row('Le Vi Li Sc Sg Cp Aq Pi Ar Ta'), // Leo (odd)
  row('Ta Ge Cn Le Vi Li Sc Sg Cp Aq'), // Virgo: 9th = Taurus
  row('Li Sc Sg Cp Aq Pi Ar Ta Ge Cn'), // Libra (odd)
  row('Cn Le Vi Li Sc Sg Cp Aq Pi Ar'), // Scorpio: 9th = Cancer
  row('Sg Cp Aq Pi Ar Ta Ge Cn Le Vi'), // Sagittarius (odd)
  row('Vi Li Sc Sg Cp Aq Pi Ar Ta Ge'), // Capricorn: 9th = Virgo
  row('Aq Pi Ar Ta Ge Cn Le Vi Li Sc'), // Aquarius (odd)
  row('Sc Sg Cp Aq Pi Ar Ta Ge Cn Le'), // Pisces: 9th = Scorpio
];

/**
 * D7, written out by hand from BPHS 6.10 ("सप्तांशपास्त्वोजगृहे गणनीया निजेशतः युग्मराशौ तु
 * विज्ञेयाः सप्तमर्क्षादिनायकात्": odd sign from itself, even sign from its 7th): rows = D1 sign
 * Aries..Pisces, columns = the 7 saptamshas of 30/7 degrees.
 */
const D7_TABLE: readonly (readonly string[])[] = [
  row('Ar Ta Ge Cn Le Vi Li'), // Aries (odd): from Aries
  row('Sc Sg Cp Aq Pi Ar Ta'), // Taurus (even): 7th = Scorpio
  row('Ge Cn Le Vi Li Sc Sg'), // Gemini (odd)
  row('Cp Aq Pi Ar Ta Ge Cn'), // Cancer: 7th = Capricorn
  row('Le Vi Li Sc Sg Cp Aq'), // Leo (odd)
  row('Pi Ar Ta Ge Cn Le Vi'), // Virgo: 7th = Pisces
  row('Li Sc Sg Cp Aq Pi Ar'), // Libra (odd)
  row('Ta Ge Cn Le Vi Li Sc'), // Scorpio: 7th = Taurus
  row('Sg Cp Aq Pi Ar Ta Ge'), // Sagittarius (odd)
  row('Cn Le Vi Li Sc Sg Cp'), // Capricorn: 7th = Cancer
  row('Aq Pi Ar Ta Ge Cn Le'), // Aquarius (odd)
  row('Vi Li Sc Sg Cp Aq Pi'), // Pisces: 7th = Virgo
];

const ulpBelow = (x: number): number => {
  const v = new DataView(new ArrayBuffer(8));
  v.setFloat64(0, x);
  v.setBigUint64(0, v.getBigUint64(0) - 1n);
  return v.getFloat64(0);
};

describe('D9 navamsa', () => {
  it.each([
    [0, 'Aries'],
    [3.5, 'Taurus'],
    [30, 'Capricorn'],
    [60, 'Libra'],
    [90, 'Cancer'],
    [120, 'Aries'],
    [150, 'Capricorn'],
    [29.99, 'Sagittarius'],
    [359.99, 'Pisces'],
  ] as const)('%f deg -> %s', (lon, want) => {
    expect(name(navamsaSign(lon))).toBe(want);
  });

  it('exact boundaries fall in the later navamsa', () => {
    expect(name(navamsaSign(10 / 3))).toBe('Taurus');
    expect(name(navamsaSign(20 / 3))).toBe('Gemini');
    expect(name(navamsaSign(10))).toBe('Cancer');
    expect(name(navamsaSign(90 - 1e-9))).toBe('Gemini'); // last navamsa of Gemini (from Libra, 9th)
  });

  it('matches the hand-written BPHS 6.12 table: start and middle of every navamsa', () => {
    for (let sign = 0; sign < 12; sign++)
      for (let n = 0; n < 9; n++) {
        const start = sign * 30 + (n * 10) / 3;
        const want = D9_TABLE[sign]?.[n];
        expect(abbr(navamsaSign(start + 1e-9)), `${String(sign)}/${String(n)} start`).toBe(want);
        expect(abbr(navamsaSign(start + 5 / 3)), `${String(sign)}/${String(n)} middle`).toBe(want);
      }
  });
});

describe('D10 dashamsha (BPHS 6.13)', () => {
  it.each([
    [0, 'Aries'], // odd sign: from itself
    [3, 'Taurus'],
    [29.99, 'Capricorn'],
    [30, 'Capricorn'], // Taurus (even): from its 9th, Capricorn
    [33, 'Aquarius'],
    [59.99, 'Libra'],
    [60, 'Gemini'], // Gemini (odd): from itself
    [90, 'Pisces'], // Cancer (even): from its 9th, Pisces
    [120, 'Leo'],
    [150, 'Taurus'], // Virgo (even): its 9th is Taurus
    [330, 'Scorpio'], // Pisces (even): its 9th is Scorpio
    [359.99, 'Leo'], // last dashamsha of Pisces: from Scorpio, 10th
  ] as const)('%f deg -> %s', (lon, want) => {
    expect(name(dasamsaSign(lon))).toBe(want);
  });

  it('matches the hand-written BPHS 6.13 table: start and middle of every dashamsha', () => {
    for (let sign = 0; sign < 12; sign++)
      for (let d = 0; d < 10; d++) {
        const want = D10_TABLE[sign]?.[d];
        expect(
          abbr(dasamsaSign(sign * 30 + d * 3 + 0.001)),
          `${String(sign)}/${String(d)} start`,
        ).toBe(want);
        expect(
          abbr(dasamsaSign(sign * 30 + d * 3 + 1.5)),
          `${String(sign)}/${String(d)} middle`,
        ).toBe(want);
      }
  });

  it('exact 3-degree multiples fall in the later dashamsha, one ulp below in the earlier', () => {
    for (let k = 0; k < 120; k++) {
      const sign = Math.floor(k / 10);
      const d = k % 10;
      expect(abbr(dasamsaSign(k * 3)), `${String(k * 3)} exact`).toBe(D10_TABLE[sign]?.[d]);
      if (k === 0) continue;
      const prev = D10_TABLE[Math.floor((k - 1) / 10)]?.[(k - 1) % 10];
      expect(abbr(dasamsaSign(ulpBelow(k * 3))), `${String(k * 3)} - 1ulp`).toBe(prev);
    }
  });

  it('vargaSign dispatches D1/D9/D10', () => {
    expect(vargaSign('D1', 45)).toBe(1);
    expect(vargaSign('D9', 45)).toBe(navamsaSign(45));
    expect(vargaSign('D10', 45)).toBe(dasamsaSign(45));
  });
});

describe('D7 saptamsha (BPHS 6.10)', () => {
  const SPAN = 30 / 7;
  it.each([
    [0, 'Aries'], // odd sign: from itself
    [29.9, 'Libra'], // last saptamsha of Aries: its 7th
    [30, 'Scorpio'], // Taurus (even): from its 7th, Scorpio
    [59.9, 'Taurus'], // last saptamsha of Taurus: Scorpio + 6 = Taurus itself
    [100, 'Pisces'], // Cancer 10 deg, saptamsha 2 (0-based): Capricorn + 2
    [150, 'Pisces'], // Virgo (even): its 7th is Pisces
    [330, 'Virgo'], // Pisces (even): its 7th is Virgo
    [359.99, 'Pisces'], // last saptamsha of Pisces: Virgo + 6
  ] as const)('%f deg -> %s', (lon, want) => {
    expect(name(saptamsaSign(lon))).toBe(want);
  });

  it('matches the hand-written BPHS 6.10 table: start and middle of every saptamsha', () => {
    for (let sign = 0; sign < 12; sign++)
      for (let d = 0; d < 7; d++) {
        const want = D7_TABLE[sign]?.[d];
        const start = sign * 30 + (d * 30) / 7;
        expect(abbr(saptamsaSign(start + 1e-9)), `${String(sign)}/${String(d)} start`).toBe(want);
        expect(abbr(saptamsaSign(start + SPAN / 2)), `${String(sign)}/${String(d)} middle`).toBe(
          want,
        );
      }
  });

  it('exact sign boundaries fall in the later saptamsha, one ulp below in the earlier', () => {
    for (let sign = 1; sign < 12; sign++) {
      expect(abbr(saptamsaSign(sign * 30)), `${String(sign * 30)} exact`).toBe(D7_TABLE[sign]?.[0]);
      expect(abbr(saptamsaSign(ulpBelow(sign * 30))), `${String(sign * 30)} - 1ulp`).toBe(
        D7_TABLE[sign - 1]?.[6],
      );
    }
  });

  it('every inner boundary k*30/7 splits the saptamshas either side of it', () => {
    // 30/7 is not a double, so the boundary is bracketed 1e-9 deg either side.
    for (let k = 1; k < 84; k++) {
      const b = (k * 30) / 7;
      const prev = D7_TABLE[Math.floor((k - 1) / 7)]?.[(k - 1) % 7];
      const next = D7_TABLE[Math.floor(k / 7)]?.[k % 7];
      expect(abbr(saptamsaSign(b - 1e-9)), `${String(k)} below`).toBe(prev);
      expect(abbr(saptamsaSign(b + 1e-9)), `${String(k)} above`).toBe(next);
    }
  });

  it('vargaSign dispatches D7', () => {
    expect(vargaSign('D7', 45)).toBe(saptamsaSign(45));
    expect(name(vargaSign('D7', 100))).toBe('Pisces');
  });
});
