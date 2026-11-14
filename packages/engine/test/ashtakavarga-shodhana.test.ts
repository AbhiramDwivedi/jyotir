/**
 * Ashtakavarga shodhana, shodhya pinda and kakshya (ADR 0020).
 *
 * Shodhana and pinda: R. Santhanam, "Brihat Parasara Hora Sastra", vol. 2 (Ranjan Publications;
 * scan at archive.org, item BPHSEnglish, "BPHS - 2 RSanthanam"), the translator's notes to
 * ch. 67 (Trikona Sodhana, from p. 867) and ch. 69 (Pinda Sadhana, from p. 878). The example
 * horoscope there has the lagna in Aquarius, the Sun in Capricorn, the Moon (and Rahu) in Gemini,
 * Mars in Taurus, Mercury, Jupiter and Venus in Aquarius, Saturn in Scorpio (Ketu in
 * Sagittarius). The notes print the Sun's BAV, its trikona-reduced row, an unchanged
 * ekadhipatya row, rashi pinda 100, graha pinda 48 and shodhya pinda 148. (The scan's list of
 * graha multipliers shows the Sun as "6", an OCR slip: its Capricorn product is 3 x 5 = 15.)
 *
 * Kakshya: Phaladeepika 23.19 (siva.sh edition) says the first eighth of a sign belongs to
 * Saturn, the second to Jupiter, and the last to the lagna.
 */
import { describe, expect, it } from 'vitest';
import type { AshtakavargaContributor, SignIndex } from '../src/contracts.js';
import { ashtakavarga } from '../src/strength/ashtakavarga.js';
import { kakshyaOf, kakshyaTransit, shodhyaPinda } from '../src/strength/ashtakavarga-shodhana.js';

const SIGNS: Readonly<Record<AshtakavargaContributor, SignIndex>> = {
  Lagna: 10,
  Sun: 9,
  Moon: 2,
  Mars: 1,
  Mercury: 10,
  Jupiter: 10,
  Venus: 10,
  Saturn: 7,
};

describe("Santhanam BPHS ch. 67-69, the Sun's ashtakavarga", () => {
  it('reproduces the printed reductions and pindas', () => {
    const av = ashtakavarga(SIGNS);
    // Printed BAV, Aries to Pisces: confirms the chart was read correctly.
    expect(av.bav.Sun).toEqual([4, 3, 4, 6, 5, 2, 3, 6, 5, 5, 3, 2]);
    const p = shodhyaPinda(av.bav.Sun, SIGNS);
    expect(p.trikona).toEqual([0, 1, 1, 4, 1, 0, 0, 4, 1, 3, 0, 0]);
    expect(p.reduced).toEqual([0, 1, 1, 4, 1, 0, 0, 4, 1, 3, 0, 0]);
    expect(p.rashiPinda).toBe(100);
    expect(p.grahaPinda).toBe(48);
    expect(p.shodhyaPinda).toBe(148);
  });
});

describe('Phaladeepika 23.19, kakshya', () => {
  it('first part Saturn, second Jupiter, last the lagna, each 3 deg 45 min', () => {
    expect(kakshyaOf(30).lord).toBe('Saturn'); // 0 deg Taurus
    expect(kakshyaOf(30 + 3.75).lord).toBe('Jupiter');
    const last = kakshyaOf(59.9);
    expect([last.sign, last.index, last.lord, last.start]).toEqual([1, 7, 'Lagna', 26.25]);
    // The Sun transiting 12 deg Capricorn is in the Sun's own kakshya; in the chart above the
    // Sun gives itself a bindu in Capricorn (the 1st from itself), so the transit has a bindu.
    expect(kakshyaTransit(ashtakavarga(SIGNS), 'Sun', 270 + 12).bindu).toBe(true);
  });
});
