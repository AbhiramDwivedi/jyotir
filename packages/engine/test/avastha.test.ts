/**
 * Ishta and kashta phala against B.V. Raman, "Graha and Bhava Balas" (Raman Publications; the
 * archive.org scan of the 1996 printing used by shadbala-raman.test.ts), examples 60-63, p. 102-103,
 * for his Standard Horoscope. The longitudes and ayanamsa are Raman's (art. 6, example 32). The
 * chesta of Mars to Saturn is his printed example 51 value, because ours uses modern mean elements
 * (ADR 0013 item 9); the function takes chesta as an input, so this tests the phala formula.
 *
 * Raman's printed figures carry slips, found by redoing his arithmetic from his own factors:
 * - The Sun's chesta: 67 deg 50' / 3 is 22.61, printed 22.66. We use 22.61.
 * - Mars: example 62 prints chesta 22.03, but example 51 and example 63 use 22.23, and the printed
 *   ishta 28.70 is sqrt(37.06 x 22.23). His Mars uchcha is 37.06 where his longitude gives 37.17.
 * - Kashta of Mercury is printed 49.16 and of Jupiter 13.19, but his own factors give 17.81
 *   (sqrt(5.50 x 57.70)) and 9.53 (sqrt(3.67 x 24.74)). We check those two against 17.81 and 9.53.
 * - Saturn: his factors give ishta 27.12 and kashta 31.29, printed 27.00 and 31.50.
 * - Venus: his factors give ishta 3.41, printed 3.49.
 * The tolerance is therefore 0.25 virupa.
 *
 * Avasthas: we found no published worked example we could verify. Santhanam's BPHS notes were not
 * reachable, and the online examples we found for shayanadi do not survive their own arithmetic.
 * So, as the brief allows, each avastha set is tested on hand-built cases taken directly from the
 * verses (BPHS 45.3, 45.5, 45.8-9 and 45.32-37, Santhanam numbering).
 */
import { describe, expect, it } from 'vitest';
import type { Graha, SignIndex } from '../src/contracts.js';
import {
  baladi,
  deeptadi,
  ishtaKashtaPhala,
  jagradadi,
  shayanadi,
  shayanadiNumber,
  shayanadiSubState,
  sunPhalaChesta,
} from '../src/strength/avastha.js';

const dms = (d: number, m: number, s = 0): number => d + m / 60 + s / 3600;

describe("ishta and kashta phala: Raman's Standard Horoscope (examples 60-63)", () => {
  const lons = {
    Sun: dms(180, 53, 55),
    Moon: dms(311, 17, 19),
    Mars: dms(229, 30, 34),
    Mercury: dms(181, 31, 34),
    Jupiter: dms(84, 0, 49),
    Venus: dms(171, 9, 56),
    Saturn: dms(124, 22, 41),
  };
  const ayanamsa = dms(21, 16);
  const phala = ishtaKashtaPhala({
    lons,
    ayanamsa,
    chesta: { Mars: 22.23, Mercury: 2.3, Jupiter: 35.26, Venus: 5.95, Saturn: 21.14 },
  });
  // [ishta, kashta] as printed, except Mercury and Jupiter kashta (his factors; see header).
  const RAMAN = {
    Sun: [8.25, 46.13],
    Moon: [37.73, 21.23],
    Mars: [28.7, 29.44],
    Mercury: [11.2, 17.81],
    Jupiter: [44.57, 9.53],
    Venus: [3.49, 56.0],
    Saturn: [27.0, 31.5],
  } as const;

  it("the Sun's chesta is (sayana Sun + 90) folded / 3 (example 60, 67 deg 50')", () => {
    expect(sunPhalaChesta(lons.Sun, ayanamsa)).toBeCloseTo(dms(67, 50) / 3, 2);
  });

  it('ishta and kashta agree with the printed values within 0.25', () => {
    for (const [g, [ishta, kashta]] of Object.entries(RAMAN)) {
      const p = phala[g as keyof typeof RAMAN];
      expect(Math.abs(p.ishta - ishta), `${g} ishta ${p.ishta.toFixed(2)}`).toBeLessThan(0.25);
      expect(Math.abs(p.kashta - kashta), `${g} kashta ${p.kashta.toFixed(2)}`).toBeLessThan(0.25);
    }
  });
});

describe('avasthas, hand-built from BPHS 45', () => {
  it('baladi: six-degree parts, reversed in even signs (45.3)', () => {
    expect(baladi(7)).toBe('kumara'); // Aries 7 deg, odd sign, second part
    expect(baladi(30 + 7)).toBe('vriddha'); // Taurus 7 deg, even sign, reversed
    expect(baladi(60 + 29)).toBe('mrita'); // Gemini 29 deg
  });

  // Signs: Aries 0 ... Pisces 11.
  const signs = (over: Partial<Record<Graha, SignIndex>>): Record<Graha, SignIndex> => ({
    Sun: 0,
    Moon: 1,
    Mars: 2,
    Mercury: 3,
    Jupiter: 4,
    Venus: 5,
    Saturn: 6,
    Rahu: 8,
    Ketu: 2,
    ...over,
  });

  it('jagradadi: own or exaltation, friend or neutral, enemy or debilitation (45.5)', () => {
    expect(jagradadi('Jupiter', signs({ Jupiter: 3 }))).toBe('jagrat'); // exalted in Cancer
    expect(jagradadi('Saturn', signs({ Saturn: 0 }))).toBe('sushupti'); // debilitated in Aries
    // Mars in Leo, the Sun (natural friend) in Virgo, the 2nd from Mars: adhimitra.
    expect(jagradadi('Mars', signs({ Mars: 4, Sun: 5 }))).toBe('svapna');
  });

  it('deeptadi: dignity by compound relation, plus vikala and kopa (45.8-9)', () => {
    expect(deeptadi('Venus', signs({ Venus: 11 }), false)).toEqual(['deepta']);
    expect(deeptadi('Venus', signs({ Venus: 1 }), false)).toEqual(['svastha']);
    // Mars in Leo with the Sun in Virgo (2nd, temporal friend): adhimitra, pramudita.
    expect(deeptadi('Mars', signs({ Mars: 4, Sun: 5 }), false)).toEqual(['pramudita']);
    // Mars in Leo with the Sun in Leo (1st, temporal enemy): natural friend -> sama, dina;
    // with a malefic (the Sun), vikala; combust, kopa.
    expect(deeptadi('Mars', signs({ Mars: 4, Sun: 4 }), true)).toEqual(['dina', 'vikala', 'kopa']);
    // The Sun in Aquarius with Saturn (natural enemy, temporal enemy): adhishatru, khala; vikala.
    expect(deeptadi('Sun', signs({ Sun: 10, Saturn: 10 }), false)).toEqual(['khala', 'vikala']);
  });

  it('shayanadi: (nakshatra x serial x navamsa + janma + ghatis + lagna) mod 12 (45.32-37)', () => {
    // The Moon at Cancer 10 deg (Pushya, 8); lagna Leo (5); 10.6 ghatis (10 completed).
    const base = { moonLon: 100, ghatis: 10.6, lagnaSign: 4 as SignIndex };
    // The Sun at Aries 5 deg: Ashwini (1) x 1 x 2nd navamsa = 2; 2 + 8 + 10 + 5 = 25 -> 1.
    expect(shayanadiNumber('Sun', { ...base, lon: 5 })).toBe(1);
    expect(shayanadi('Sun', { ...base, lon: 5 })).toBe('shayana');
    // The Moon: Pushya (8) x 2 x 4th navamsa = 64; 64 + 8 + 10 + 5 = 87 -> 3, netrapani.
    expect(shayanadi('Moon', { ...base, lon: 100 })).toBe('netrapani');
    // Sub-state: (1 x 1 + 3) mod 12 = 4; + Sun's 5 = 9; mod 3 = 0 -> vicheshta.
    expect(shayanadiSubState('Sun', 1, 3)).toBe('vicheshta');
    // (3 x 3 + 2) mod 12 = 11; + Moon's 2 = 13; mod 3 = 1 -> drishti.
    expect(shayanadiSubState('Moon', 3, 2)).toBe('drishti');
  });
});
