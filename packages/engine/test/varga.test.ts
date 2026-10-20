/**
 * V3 traditional fidelity: D9 and D10 against textbook cases and against the verse rules
 * themselves (BPHS 6.12 navamsa, 6.13 dashamsha, read in sanskrit/raw_etexts@1ee0342b), with
 * exact-boundary tests (a boundary belongs to the later division).
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { SIGNS, dasamsaSign, navamsaSign, vargaSign } from '../src/index.js';

const name = (s: number): string => SIGNS[s] ?? '?';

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

  it('equals BPHS 6.12: movable from itself, fixed from its 9th, dual from its 5th', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 360, maxExcluded: true, noNaN: true }), (lon) => {
        const s = Math.floor(lon / 30);
        const part = Math.floor((lon - s * 30) / (10 / 3));
        fc.pre(Math.abs((lon - s * 30) / (10 / 3) - Math.round((lon - s * 30) / (10 / 3))) > 1e-9);
        const start = [s, s + 8, s + 4][s % 3] ?? s;
        expect(navamsaSign(lon)).toBe((start + part) % 12);
      }),
    );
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

  it('exact 3-degree boundaries fall in the later dashamsha', () => {
    for (let k = 0; k < 120; k++) {
      const s = Math.floor(k / 10);
      const start = s % 2 === 0 ? s : s + 8;
      expect(dasamsaSign(k * 3)).toBe((start + (k % 10)) % 12);
    }
  });

  it('equals the verse rule for any longitude', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 360, maxExcluded: true, noNaN: true }), (lon) => {
        const s = Math.floor(lon / 30);
        const part = Math.floor((lon - s * 30) / 3);
        fc.pre(Math.abs((lon - s * 30) / 3 - Math.round((lon - s * 30) / 3)) > 1e-9);
        expect(dasamsaSign(lon)).toBe(((s % 2 === 0 ? s : s + 8) + part) % 12);
      }),
    );
  });

  it('vargaSign dispatches D1/D9/D10', () => {
    expect(vargaSign('D1', 45)).toBe(1);
    expect(vargaSign('D9', 45)).toBe(navamsaSign(45));
    expect(vargaSign('D10', 45)).toBe(dasamsaSign(45));
  });
});
