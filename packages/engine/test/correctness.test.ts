/**
 * Correctness against independent facts (never the code's own output).
 * - V1: a published chart (Nehru: Cancer lagna, Moon in Cancer).
 * - V3 traditional tables: nakshatra/pada boundaries, Vimshottari order and years, rashi drishti
 *   (BPHS 8.2-5) and graha drishti (BPHS 26.3-4) read in the e-text
 *   sanskrit/raw_etexts@1ee0342b jyotiSham/parashara_hora_shastra.md.
 */
import type { Swe } from '@jyotir/swe-wasm';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  DASHA_ORDER,
  DASHA_YEARS,
  NAKSHATRAS,
  NORTH_INDIAN_V1,
  RASHI_DRISHTI,
  SIGNS,
  computeChartFacts,
  grahaDrishti,
  nakshatra,
  nakshatraLord,
  rashiDrishti,
  type Graha,
  type SignIndex,
} from '../src/index.js';
import { only, swe as loadShared, unwrap } from './helpers.js';

let swe: Swe;
beforeAll(async () => {
  swe = await loadShared();
});

describe('V1 correctness: published chart', () => {
  it('Nehru, 1889-11-14 23:30 LMT Allahabad: Cancer lagna, Moon in Cancer', () => {
    const lat = 25.45;
    const lon = 81.85;
    // LMT = UT + lon/15 h.
    const jdUt = swe.julday(1889, 11, 14, 23.5 - lon / 15);
    const f = unwrap(
      computeChartFacts({ jdUt, lat, lon, asOf: '1964-05-27' }, NORTH_INDIAN_V1, swe),
    );
    expect(f.utc).toBe('1889-11-14T18:02:36.000Z');
    const frame = only(f.lagnaFrame ?? []);
    expect(SIGNS[frame.lagna.sign]).toBe('Cancer');
    expect(SIGNS[only(f.planets.Moon).sign]).toBe('Cancer');
    expect(frame.planetHouses.Moon).toBe(1);
  });
});

describe('V3 nakshatra and pada boundaries', () => {
  it.each([
    [0, 'Ashwini', 1],
    [3 + 1 / 3, 'Ashwini', 2],
    [40 / 3, 'Bharani', 1],
    [13 + 20 / 60, 'Bharani', 1],
    [90, 'Punarvasu', 4],
    [89.99999999, 'Punarvasu', 3],
    [120, 'Magha', 1],
    [359.9, 'Revati', 4],
    [360 - 1e-12, 'Revati', 4],
    [360, 'Ashwini', 1],
  ] as const)('%f deg -> %s pada %i', (lon, name, pada) => {
    const n = nakshatra(lon);
    expect(NAKSHATRAS[n.index]).toBe(name);
    expect(n.pada).toBe(pada);
  });

  it('nakshatra lords follow the Vimshottari order from Ashwini (Ketu) and repeat every 9', () => {
    expect(nakshatraLord(0)).toBe('Ketu');
    expect(nakshatraLord(1)).toBe('Venus');
    expect(nakshatraLord(9)).toBe('Ketu'); // Magha
    expect(nakshatraLord(18)).toBe('Ketu'); // Mula
    expect(nakshatraLord(26)).toBe('Mercury'); // Revati
  });

  it('Vimshottari order and years: Ketu 7, Venus 20, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19, Mercury 17', () => {
    expect(DASHA_ORDER).toEqual([
      'Ketu',
      'Venus',
      'Sun',
      'Moon',
      'Mars',
      'Rahu',
      'Jupiter',
      'Saturn',
      'Mercury',
    ]);
    expect(DASHA_ORDER.map((g) => DASHA_YEARS[g])).toEqual([7, 20, 6, 10, 7, 18, 16, 19, 17]);
  });
});

describe('V3 rashi drishti, BPHS 8.2-5', () => {
  const names = (s: number): string[] => (RASHI_DRISHTI[s] ?? []).map((t) => SIGNS[t]);
  it('movable signs aspect the fixed signs except the adjacent one', () => {
    expect(names(0)).toEqual(['Leo', 'Scorpio', 'Aquarius']); // Aries: not Taurus
    expect(names(3)).toEqual(['Taurus', 'Scorpio', 'Aquarius']); // Cancer: not Leo
    expect(names(6)).toEqual(['Taurus', 'Leo', 'Aquarius']); // Libra: not Scorpio
    expect(names(9)).toEqual(['Taurus', 'Leo', 'Scorpio']); // Capricorn: not Aquarius
  });
  it('fixed signs aspect the movable signs except the adjacent one', () => {
    expect(names(1)).toEqual(['Cancer', 'Libra', 'Capricorn']); // Taurus: not Aries
    expect(names(4)).toEqual(['Aries', 'Libra', 'Capricorn']); // Leo: not Cancer
    expect(names(7)).toEqual(['Aries', 'Cancer', 'Capricorn']); // Scorpio: not Libra
    expect(names(10)).toEqual(['Aries', 'Cancer', 'Libra']); // Aquarius: not Capricorn
  });
  it('dual signs aspect the other dual signs', () => {
    expect(names(2)).toEqual(['Virgo', 'Sagittarius', 'Pisces']);
    expect(names(11)).toEqual(['Gemini', 'Virgo', 'Sagittarius']);
  });
  it('is mutual: a sign is aspected by every sign it aspects', () => {
    RASHI_DRISHTI.forEach((targets, from) => {
      for (const to of targets) expect(RASHI_DRISHTI[to]).toContain(from);
    });
  });
});

describe('V3 graha drishti, BPHS 26.3-4 (whole-sign count)', () => {
  const signs = (over: Partial<Record<Graha, SignIndex>>): Record<Graha, SignIndex> => ({
    Sun: 0,
    Moon: 0,
    Mars: 0,
    Mercury: 0,
    Jupiter: 0,
    Venus: 0,
    Saturn: 0,
    Rahu: 0,
    Ketu: 6,
    ...over,
  });
  const signTargets = (g: Graha, s: Record<Graha, SignIndex>): [number, number][] =>
    grahaDrishti(s, NORTH_INDIAN_V1)
      .filter((a) => a.from === g && a.target.kind === 'sign')
      .map((a) => [a.kind, a.target.kind === 'sign' ? a.target.sign : -1]);

  it('all grahas aspect the 7th; Mars 4/8, Jupiter 5/9, Saturn 3/10 as well', () => {
    const s = signs({});
    expect(signTargets('Sun', s)).toEqual([[7, 6]]);
    expect(signTargets('Mars', s)).toEqual([
      [4, 3],
      [7, 6],
      [8, 7],
    ]);
    expect(signTargets('Jupiter', s)).toEqual([
      [5, 4],
      [7, 6],
      [9, 8],
    ]);
    expect(signTargets('Saturn', s)).toEqual([
      [3, 2],
      [7, 6],
      [10, 9],
    ]);
  });

  it('counts around the zodiac (Saturn in Pisces aspects Taurus, Virgo, Sagittarius)', () => {
    expect(signTargets('Saturn', signs({ Saturn: 11 }))).toEqual([
      [3, 1],
      [7, 5],
      [10, 8],
    ]);
  });

  it('nodes: 7th only (editorial profile choice; no node-aspect verse located)', () => {
    const s = signs({});
    expect(signTargets('Rahu', s)).toEqual([[7, 6]]);
    expect(signTargets('Ketu', s)).toEqual([[7, 0]]);
  });

  it('adds a graha aspect for each occupant of the aspected sign, kept apart from rashi drishti', () => {
    const s = signs({ Venus: 6 });
    const g = grahaDrishti(s, NORTH_INDIAN_V1).filter(
      (a) => a.from === 'Sun' && a.target.kind === 'graha',
    );
    expect(g.map((a) => (a.target.kind === 'graha' ? a.target.graha : ''))).toEqual([
      'Venus',
      'Ketu',
    ]);
    // Rashi drishti from Aries reaches Leo/Scorpio/Aquarius, not Libra: no Sun -> Venus there.
    const r = rashiDrishti(s).filter((a) => a.from === 'Sun' && a.target.kind === 'graha');
    expect(r).toEqual([]);
  });
});
