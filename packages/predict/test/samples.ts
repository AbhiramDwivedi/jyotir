/** Schematic sample charts for report tests and the M3b handoff (positions only). */
import type { PositionSpec } from './positions.js';

/**
 * A: Libra lagna. Mars (7th lord) exalted in Capricorn (BPHS 18.1) and strong with Jupiter's aspect
 * (18.4); it aspects the 7th by its 4th (11.14). Venus own sign and vargottama in Taurus (BJ 20.11,
 * 1.14). From the Moon (Aquarius) the 7th lord is the Sun, joined in Sagittarius by Ketu and by
 * Mercury, malefic in their company (18.16, BPHS 3.11): L lagna favourable, L moon challenging ->
 * D1(L) mixed (decision-tables.md section 3.2) -> MAR-99. Personality: Venus own sign (dignity) decides
 * L favourable over its 8th-house placement; Saturn rules Aquarius from its 5th (12.1b) -> PER-02.
 */
export const SAMPLE_A: PositionSpec = {
  lagna: 'Libra 10',
  planets: {
    Sun: 'Sagittarius 15',
    Moon: 'Aquarius 20',
    Mars: 'Capricorn 10',
    Mercury: 'Sagittarius 25',
    Jupiter: 'Cancer 10',
    Venus: 'Taurus 15',
    Saturn: 'Gemini 5',
    Rahu: 'Gemini 20',
  },
  birth: '1990-06-01T04:00:00Z',
};

/** B: the same positions with the birth time unknown -> MAR-00 and PER-00 (BPHS 11.8, 11.2). */
export const SAMPLE_B: PositionSpec = { planets: SAMPLE_A.planets, birth: '1990-06-01T04:00:00Z' };

/**
 * C: Libra lagna. Saturn (malefic, debilitated) in Aries, the 7th (18.16); Mars, the 7th lord,
 * debilitated in Cancer (18.5); Venus debilitated in Virgo (BJ 20.11); in D9 Saturn's navamsha is
 * Cancer, the 7th from the D9 lagna Capricorn (7.3a, 18.16). B, L, K and N challenging (Jupiter in
 * Pisces, 7th from Venus, supports only on the lower placement rung) -> MAR-03. Personality: Saturn
 * aspects Libra with no benefic aspect (12.3); Venus, the lagna lord, debilitated (12.2) in the 12th
 * (12.1a); the Sun and the Moon in ordinary signs -> L and B challenging, K n/a -> PER-03.
 */
export const SAMPLE_C: PositionSpec = {
  lagna: 'Libra 10',
  planets: {
    Sun: 'Sagittarius 15',
    Moon: 'Aquarius 20',
    Mars: 'Cancer 10',
    Mercury: 'Capricorn 5',
    Jupiter: 'Pisces 15',
    Venus: 'Virgo 10',
    Saturn: 'Aries 10',
    Rahu: 'Gemini 20',
  },
  birth: '1985-03-15T12:00:00Z',
};
