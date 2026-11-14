/**
 * Nabhasa yogas (BPHS ch. 35). No published chart named as having a nabhasa
 * yoga could be checked in this session: B.V. Raman's "Three Hundred Important
 * Combinations" gives example charts, but no copy was available to read, and
 * recall of its chart data is not good enough to test against. So each case is
 * built by hand straight from the verse (35.7 ashraya, 35.9 Sakata, 35.16-17
 * sankhya) and the expected keys follow from the verse alone.
 */
import { describe, expect, it } from 'vitest';
import { factsView } from '../src/facts/view.js';
import { segmentFacts } from '../src/facts/segments.js';
import { detectNabhasa } from '../src/yogas/nabhasa.js';
import { positionsChart } from './positions.js';

type P = Parameters<typeof positionsChart>[0]['planets'];
const keys = (lagna: string | null, planets: P): string[] =>
  detectNabhasa(factsView(segmentFacts(positionsChart({ lagna, planets }))[0].value))
    .map((f) => f.key)
    .sort();

describe('nabhasa yogas, BPHS 35', () => {
  it('35.7 and 35.9: all seven in Taurus and Scorpio from a Taurus lagna give Musala and Sakata; Yuga gives way', () => {
    // Taurus and Scorpio are fixed signs (Musala) and the 1st and 7th houses (Sakata).
    // Two signs would be Yuga (35.16), but a sankhya yoga counts only when no akriti holds.
    // Rahu in Leo is ignored: the nabhasa yogas use the seven grahas only.
    const planets: P = {
      Sun: 'Taurus 10',
      Mercury: 'Taurus 20',
      Venus: 'Taurus 25',
      Saturn: 'Taurus 3',
      Moon: 'Scorpio 12',
      Mars: 'Scorpio 4',
      Jupiter: 'Scorpio 18',
      Rahu: 'Leo 5',
    };
    expect(keys('Taurus 5', planets)).toEqual(['musala', 'sakata']);
  });

  it('35.16: four occupied signs forming no figure give Kedara', () => {
    // Aries lagna; houses 1, 2, 3 and 5 occupied. Mixed sign qualities, so no ashraya;
    // only the Moon is in a kendra, so no dala; {1, 2, 3, 5} matches no akriti figure.
    const planets: P = {
      Moon: 'Aries 15',
      Sun: 'Taurus 10',
      Mercury: 'Taurus 22',
      Venus: 'Gemini 5',
      Saturn: 'Gemini 20',
      Mars: 'Leo 8',
      Jupiter: 'Leo 14',
      Rahu: 'Virgo 1',
    };
    expect(keys('Aries 1', planets)).toEqual(['kedara']);
  });

  it('35.7 and 35.16: all seven in Aries give Rajju and Gola; without the lagna only Rajju', () => {
    const planets: P = {
      Sun: 'Aries 10',
      Moon: 'Aries 20',
      Mars: 'Aries 5',
      Mercury: 'Aries 12',
      Jupiter: 'Aries 14',
      Venus: 'Aries 16',
      Saturn: 'Aries 18',
      Rahu: 'Libra 25',
    };
    expect(keys('Aries 1', planets)).toEqual(['gola', 'rajju']);
    expect(keys(null, planets)).toEqual(['rajju']);
  });
});
