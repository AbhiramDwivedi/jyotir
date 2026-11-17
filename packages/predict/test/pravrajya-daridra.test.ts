/**
 * Pravrajya (BPHS ch. 79) and daridra (BPHS ch. 42) yogas.
 *
 * No published worked example was found. B.V. Raman, "Three Hundred Important
 * Combinations" (archive.org scan, item ThreeHundredImportantCombinationsInVedicAstrology,
 * read in November 2026) lists the daridra yogas as combinations 148-157 on pages
 * 151-153 but prints no example chart for any of them, and it has no pravrajya entry.
 * So each case is built by hand straight from the verse, with whole-sign houses,
 * BPHS 26.3-4 graha drishti and sign lords, plus a near miss that must not trigger.
 */
import type { Graha } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import { factsView, snapshotAt } from '../src/index.js';
import { detectDaridra, detectPravrajya } from '../src/yogas/pravrajya-daridra.js';
import type { PravrajyaDaridraFinding } from '../src/yogas/pravrajya-daridra.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

type Planets = Record<Exclude<Graha, 'Ketu'>, string>;
const view = (lagna: string, planets: Planets, lacksStrength?: readonly Graha[]) => {
  const spec: PositionSpec = { lagna, planets, ...(lacksStrength ? { lacksStrength } : {}) };
  const f = positionsChart(spec);
  return factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
};
const keys = (fs: readonly PravrajyaDaridraFinding[]): string[] => fs.map((f) => f.key);

describe('BPHS 79.2-3: four or more grahas in one sign, the strongest naming the kind', () => {
  // Strength is stated: every graha exactly at its Shadbala minimum, so Mercury (7 rupas) is
  // the strongest. Mercury is 30 degrees from the Sun, so not combust.
  const planets: Planets = {
    Sun: 'Aries 25',
    Moon: 'Taurus 5',
    Mars: 'Taurus 10',
    Mercury: 'Taurus 25',
    Jupiter: 'Taurus 15',
    Venus: 'Gemini 10',
    Saturn: 'Leo 10',
    Rahu: 'Virgo 10',
  };
  it('Moon, Mars, Mercury and Jupiter in Taurus: Mercury decides, an ekadandi', () => {
    const f = detectPravrajya(view('Aries 1', planets, [])).find((x) => x.id === 'pravrajya');
    expect(f?.grahas).toEqual(['Moon', 'Mars', 'Mercury', 'Jupiter']);
    expect(f?.via.some((v) => v.startsWith('Mercury strongest') && v.includes('ekadandi'))).toBe(
      true,
    );
  });
  it('near miss: with Jupiter moved to Gemini only three remain', () => {
    const r = detectPravrajya(view('Aries 1', { ...planets, Jupiter: 'Gemini 15' }, []));
    expect(keys(r)).not.toContain('pravrajya:Taurus');
  });
});

describe('BPHS 79.6: the lord of the Moon sign unaspected by others and aspecting Saturn', () => {
  // Moon in Leo, so the lord is the Sun (Aries). Saturn in Libra is 7th from it. Moon (Leo),
  // Mars (Leo), Jupiter (Taurus) and Venus (Pisces) cast no drishti on Aries.
  const planets: Planets = {
    Sun: 'Aries 10',
    Moon: 'Leo 10',
    Mars: 'Leo 5',
    Mercury: 'Aries 20',
    Jupiter: 'Taurus 10',
    Venus: 'Pisces 20',
    Saturn: 'Libra 10',
    Rahu: 'Gemini 10',
  };
  it('the Sun aspects Saturn and only Saturn aspects the Sun', () => {
    expect(keys(detectPravrajya(view('Cancer 1', planets)))).toContain('pravrajya-janma-lord');
  });
  it('near miss: Jupiter in Leo aspects Aries (its 9th), so the Sun is not seen by Saturn alone', () => {
    const r = detectPravrajya(view('Cancer 1', { ...planets, Jupiter: 'Leo 10' }));
    expect(keys(r)).not.toContain('pravrajya-janma-lord');
  });
});

describe('BPHS 42.2: lagna lord and 12th lord exchanged, with a 2nd or 7th lord', () => {
  // Aries lagna: Mars (lagna lord) in Pisces, the 12th; Jupiter (12th lord) in Aries.
  // Venus owns the 2nd and the 7th and joins Mars in Pisces.
  const planets: Planets = {
    Sun: 'Aquarius 20',
    Moon: 'Cancer 10',
    Mars: 'Pisces 10',
    Mercury: 'Aquarius 25',
    Jupiter: 'Aries 10',
    Venus: 'Pisces 20',
    Saturn: 'Libra 10',
    Rahu: 'Gemini 10',
  };
  it('Venus joins Mars: the yoga holds', () => {
    const f = detectDaridra(view('Aries 1', planets)).find(
      (x) => x.id === 'daridra-lagna-12-exchange',
    );
    // The maraka lord the verse names (Venus) is a forming graha too, as in 42.7.
    expect(f?.grahas).toEqual(['Mars', 'Jupiter', 'Venus']);
    expect(f?.via).toContain('Venus, lord of the 2nd or 7th, joins Mars');
  });
  it('near miss: Venus in Capricorn neither joins nor aspects either lord', () => {
    const r = detectDaridra(view('Aries 1', { ...planets, Venus: 'Capricorn 20' }));
    expect(keys(r)).not.toContain('daridra-lagna-12-exchange');
  });
});

describe("BPHS 42.16-17: Mars and Saturn in the 2nd, undone by Mercury's aspect", () => {
  const planets: Planets = {
    Sun: 'Sagittarius 1',
    Moon: 'Cancer 10',
    Mars: 'Taurus 5',
    Mercury: 'Sagittarius 10',
    Jupiter: 'Gemini 10',
    Venus: 'Libra 10',
    Saturn: 'Taurus 15',
    Rahu: 'Leo 10',
  };
  it('without Mercury aspecting Taurus the yoga holds', () => {
    expect(keys(detectDaridra(view('Aries 1', planets)))).toContain('daridra-second-mars-saturn');
  });
  it('Mercury in Scorpio aspects Taurus (its 7th), which the verse says reverses it', () => {
    const r = detectDaridra(
      view('Aries 1', { ...planets, Mercury: 'Scorpio 10', Sun: 'Scorpio 1' }),
    );
    expect(keys(r)).not.toContain('daridra-second-mars-saturn');
  });
});
