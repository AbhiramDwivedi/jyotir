/**
 * V3 traditional fidelity: D9 and D10 against textbook cases and against the verse rules
 * themselves (BPHS 6.12 navamsa, 6.13 dashamsha, read in sanskrit/raw_etexts@1ee0342b), with
 * exact-boundary tests (a boundary belongs to the later division).
 */
import { describe, expect, it } from 'vitest';
import { SIGNS, dasamsaSign, navamsaSign, vargaSign } from '../src/index.js';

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
