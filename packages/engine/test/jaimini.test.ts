/**
 * Jaimini-style factors of BPHS (chara karakas, karakamsha, arudha padas, rashi drishti,
 * argala), ADR 0017.
 *
 * The published example is B.V. Raman, "Studies in Jaimini Astrology" (Raman Publications,
 * Bangalore; archive.org item studies-in-jaimini-astrology-by-b-v-raman-127930441). Its
 * Standard Horoscope has the lagna in Taurus. The positions are those of Example 1 (p. 10):
 * Jupiter Aquarius 21 deg 38', Venus Sagittarius 20 deg 33', Moon Aries 18 deg 29', Mercury
 * Aquarius 11 deg 27', Rahu Aries 6 deg 9', Ketu Libra 6 deg 9', Saturn Gemini 3 deg 20',
 * Sun Aquarius 1 deg 12', Mars Libra 0 deg 53'. The OCR of the scan garbles Mercury ("I 27")
 * and the Sun ("t12"). The table is printed in descending order, which puts Mercury between
 * 6 deg 9' and 18 deg 29' and the Sun between 0 deg 53' and 3 deg 20'; the readings above
 * satisfy that, and no test result depends on the exact figures. Saturn's 3 deg 20' is
 * confirmed in Example 14 (p. 28).
 *
 * No published worked example of the upapada (UL) by the BPHS rule was found (Raman defines
 * it in a footnote to art. 126 but does not compute it; Rangacharya's "Manual of Jaimini
 * Astrology" uses a different, sex-dependent rule). The UL test therefore applies the two
 * examples of BPHS 29.5 to Raman's chart. Argala is likewise tested on a case built from
 * BPHS 31.3-7, because Raman's Example 14 follows Jaimini's longitude rule for obstruction,
 * not BPHS 31.4's count rule.
 */
import { describe, expect, it } from 'vitest';
import type { Graha, SignIndex } from '../src/contracts.js';
import { argalas } from '../src/jaimini/argala.js';
import { arudhaPadas } from '../src/jaimini/arudha.js';
import { grahasAspectingSign, rashiAspects } from '../src/jaimini/drishti.js';
import { charaKarakas, karakamsha } from '../src/jaimini/karakas.js';

const at = (sign: number, d: number, m: number): number => sign * 30 + d + m / 60;
const [ARI, TAU, GEM, CAN, LEO, VIR, LIB, SCO, SAG, CAP, AQU, PIS] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
] as const satisfies readonly SignIndex[];

/** Raman, "Studies in Jaimini Astrology", Example 1 (p. 10). */
const RAMAN: Record<Graha, number> = {
  Jupiter: at(AQU, 21, 38),
  Venus: at(SAG, 20, 33),
  Moon: at(ARI, 18, 29),
  Mercury: at(AQU, 11, 27),
  Rahu: at(ARI, 6, 9),
  Ketu: at(LIB, 6, 9),
  Saturn: at(GEM, 3, 20),
  Sun: at(AQU, 1, 12),
  Mars: at(LIB, 0, 53),
};

describe('chara karakas and karakamsha (Raman, Studies in Jaimini Astrology, Ex. 1 and 31)', () => {
  it('ranks the seven grahas by degrees in the sign', () => {
    const k = charaKarakas(RAMAN);
    // Example 1, p. 10-11: Guru atma, Sukra amatya, Chandra bhratru, Budha matru, Sani putra,
    // Ravi gnathi, Kuja dara.
    expect(k.byRole).toEqual({
      atma: ['Jupiter'],
      amatya: ['Venus'],
      bhratri: ['Moon'],
      matri: ['Mercury'],
      putra: ['Saturn'],
      gnati: ['Sun'],
      dara: ['Mars'],
    });
    expect(k.lost).toEqual([]);
    // Example 31, p. 83: the karakamsha lord is Mars. Jupiter at Aquarius 21 deg 38' is in the
    // 7th navamsa of a fixed sign, counted from Libra: Aries.
    expect(karakamsha(RAMAN, k.atmakaraka)).toBe(ARI);
  });
});

describe('arudha padas (BPHS 29.2-5)', () => {
  it('AL of the Standard Horoscope is Cancer (Raman, Studies in Jaimini Astrology, Ex. 2)', () => {
    // Taurus lagna; Venus in Sagittarius, the 8th; the 8th from Sagittarius is Cancer.
    expect(arudhaPadas(RAMAN, TAU).al).toBe(CAN);
  });

  it('UL follows the two examples of BPHS 29.5', () => {
    // Raman's chart: the 12th is Aries and Mars is in Libra, its 7th. The raw pada is Aries
    // itself, so by BPHS 29.5 the 10th from Aries, Capricorn, is the pada.
    expect(arudhaPadas(RAMAN, TAU).ul).toBe(CAP);
    // Lord in the 4th: Mars moved to Cancer, the 4th from Aries. The raw pada is Libra, the
    // 7th from Aries, so the 4th, Cancer itself, is the pada.
    expect(arudhaPadas({ ...RAMAN, Mars: at(CAN, 10, 0) }, TAU).ul).toBe(CAN);
  });
});

describe('rashi drishti (BPHS 8.2-3; Raman, Studies in Jaimini Astrology, art. 41 and Ex. 13)', () => {
  it('aspects the published signs and grahas', () => {
    expect(rashiAspects(ARI)).toEqual([LEO, SCO, AQU]);
    expect(rashiAspects(TAU)).toEqual([CAN, LIB, CAP]);
    expect(rashiAspects(GEM)).toEqual([VIR, SAG, PIS]);
    // Example 13: Venus (Sagittarius) is aspected only by Saturn, and Saturn only by Venus.
    expect(grahasAspectingSign(RAMAN, SAG)).toEqual(['Saturn']);
    expect(grahasAspectingSign(RAMAN, GEM)).toEqual(['Venus']);
  });
});

describe('argala (BPHS 31.3-7, a case built from the verses)', () => {
  it('counts causers against obstructors and reverses the nodes', () => {
    const lons: Partial<Record<Graha, number>> = {
      Moon: at(TAU, 5, 0), // 2nd from Aries, nothing in the 12th except Rahu (reversed)
      Rahu: at(PIS, 5, 0), // counted backwards from Aries, Pisces is the 2nd: a causer
      Jupiter: at(CAN, 5, 0), // 4th
      Venus: at(CAN, 9, 0), // 4th
      Saturn: at(CAP, 5, 0), // 10th: obstructs the 4th, outnumbered
      Mars: at(LEO, 5, 0), // 5th
      Sun: at(SAG, 5, 0), // 9th
      Mercury: at(SAG, 9, 0), // 9th: two obstruct one
    };
    const byPlace = Object.fromEntries(argalas(lons, ARI).map((a) => [a.place, a]));
    expect(byPlace[2]).toMatchObject({
      causers: ['Moon', 'Rahu'],
      outcome: 'unobstructed',
      grade: 'middling',
    });
    expect(byPlace[4]).toMatchObject({ obstructors: ['Saturn'], outcome: 'unobstructed' });
    expect(byPlace[5]).toMatchObject({ causers: ['Mars'], outcome: 'obstructed', grade: 'minor' });
    expect(byPlace[11]).toBeUndefined();
  });
});
