/**
 * Mangal dosha.
 * - V3 traditional fidelity: BPHS 80.47 (Mars in 1, 12, 4, 7, 8 from the lagna without a
 *   benefic's aspect or conjunction), the benefics of BPHS 3.11, and the both-partners
 *   cancellation of BPHS 80.48-49. Expected values are read from the verses.
 * - The popular block (lagna, Moon and Venus frames, no benefic condition) is labelled.
 */
import type { Swe } from '@jyotir/swe-wasm';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  NORTH_INDIAN_V1 as P,
  POPULAR_LABEL,
  computeChartFacts,
  grahaDrishti,
  mangalDosha,
  mangalFromChart,
  mangalMatch,
  naturalBenefics,
  type Graha,
  type MangalDosha,
  type SignIndex,
} from '../src/index.js';
import { swe as loadShared, unwrap } from './helpers.js';

type Signs = Record<Graha, SignIndex>;
// Lagna Aries. Mars in Libra (7th). Benefics kept in Cancer, which neither joins nor aspects Libra.
const BASE: Signs = {
  Sun: 3,
  Moon: 3,
  Mars: 6,
  Mercury: 3,
  Jupiter: 3,
  Venus: 3,
  Saturn: 9,
  Rahu: 1,
  Ketu: 7,
};
const WAXING = { sunLon: 95, moonLon: 110 };
const WANING = { sunLon: 95, moonLon: 92 };

const dosha = (
  over: Partial<Signs>,
  lagnaSign: SignIndex | null = 0,
  lons: { sunLon: number; moonLon: number } = WAXING,
): MangalDosha => {
  const signs = { ...BASE, ...over };
  return mangalDosha(
    {
      signs,
      ...(lagnaSign === null ? {} : { lagnaSign }),
      aspects: grahaDrishti(signs, P),
      ...lons,
    },
    P,
  );
};

describe('V3: benefics of BPHS 3.11', () => {
  it('waxing Moon, Mercury, Jupiter, Venus are benefic; the rest malefic', () => {
    expect(naturalBenefics(BASE, WAXING.sunLon, WAXING.moonLon, P)).toEqual([
      'Moon',
      'Jupiter',
      'Venus',
    ]); // Mercury here shares Cancer with the Sun: "krūraḥ krūrayuto budhaḥ"
    const apart = { ...BASE, Mercury: 4 as SignIndex };
    expect(naturalBenefics(apart, WAXING.sunLon, WAXING.moonLon, P)).toEqual([
      'Moon',
      'Mercury',
      'Jupiter',
      'Venus',
    ]);
    expect(naturalBenefics(apart, WANING.sunLon, WANING.moonLon, P)).toEqual([
      'Mercury',
      'Jupiter',
      'Venus',
    ]);
  });
});

describe('V3: classical mangal dosha (BPHS 80.47)', () => {
  it.each([1, 4, 7, 8, 12])(
    'Mars in house %i from the lagna, no benefic influence: present',
    (h) => {
      const mars = ((h - 1) % 12) as SignIndex;
      // Keep benefics in a sign that neither holds Mars nor aspects it.
      const safe = ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as SignIndex[]).find((s) => {
        const t = dosha({ Mars: mars, Moon: s, Mercury: s, Jupiter: s, Venus: s, Sun: s });
        return t.classical.beneficAspect.length === 0 && t.classical.beneficConjunct.length === 0;
      });
      if (safe === undefined) throw new Error('no benefic-free sign');
      const d = dosha({
        Mars: mars,
        Moon: safe,
        Mercury: safe,
        Jupiter: safe,
        Venus: safe,
        Sun: safe,
      });
      expect(d.classical.marsHouse).toBe(h);
      expect(d.classical.state).toBe('present');
      expect(d.classical.source.locator).toBe('BPHS 80.47');
    },
  );

  it.each([2, 3, 5, 6, 9, 10, 11])('Mars in house %i from the lagna: absent', (h) => {
    const d = dosha({ Mars: (h - 1) as SignIndex });
    expect(d.classical.inMangalHouse).toBe(false);
    expect(d.classical.state).toBe('absent');
  });

  it('a benefic aspect on Mars removes it: Jupiter in Gemini aspects Libra (5th)', () => {
    const d = dosha({ Jupiter: 2 });
    expect(d.classical.inMangalHouse).toBe(true);
    expect(d.classical.beneficAspect).toEqual(['Jupiter']);
    expect(d.classical.state).toBe('absent');
  });

  it('a benefic conjunction removes it: Venus with Mars', () => {
    const d = dosha({ Venus: 6 });
    expect(d.classical.beneficConjunct).toContain('Venus');
    expect(d.classical.state).toBe('absent');
  });

  it('Mercury joined with Mars is malefic, so it does not remove the dosha', () => {
    const d = dosha({ Mercury: 6 });
    expect(d.classical.beneficConjunct).toEqual([]);
    expect(d.classical.state).toBe('present');
  });

  it('a waxing Moon with Mars removes it; a waning Moon does not', () => {
    expect(dosha({ Moon: 6 }, 0, { sunLon: 95, moonLon: 185 }).classical.state).toBe('absent');
    expect(dosha({ Moon: 6, Sun: 9 }, 0, { sunLon: 275, moonLon: 185 }).classical.state).toBe(
      'present',
    );
  });

  it('unknown birth time: classical is insufficient, raw has no lagna frame', () => {
    const d = dosha({}, null);
    expect(d.classical.state).toBe('insufficient');
    expect(d.raw.map((r) => r.frame)).toEqual(['Moon', 'Venus']);
  });
});

describe('Popular tradition block (labelled)', () => {
  it('counts lagna, Moon and Venus separately with no benefic condition', () => {
    const d = dosha({ Jupiter: 2 }); // benefic aspect: classically absent
    expect(d.classical.state).toBe('absent');
    expect(d.popular.tradition).toBe('popular');
    expect(d.popular.label).toBe(POPULAR_LABEL);
    expect(d.popular.label).toBe('Popular tradition, not in classical texts');
    // Mars in Libra: 7th from Aries, 4th from Cancer (Moon, Venus).
    expect(d.raw).toEqual([
      { frame: 'lagna', house: 7, dosha: true },
      { frame: 'Moon', house: 4, dosha: true },
      { frame: 'Venus', house: 4, dosha: true },
    ]);
    expect(d.popular.present).toBe(true);
    expect(d.popular.frames).toEqual(['lagna', 'Moon', 'Venus']);
  });

  it('the popular house set comes from the profile; the classical one is the verse (BPHS 80.47)', () => {
    const d = mangalDosha(
      { signs: BASE, lagnaSign: 0, aspects: grahaDrishti(BASE, P), ...WAXING },
      { ...P, mangalHouses: [2] },
    );
    // Mars 7th from the lagna: still the classical yoga, whatever the profile says.
    expect(d.classical.state).toBe('present');
    expect(d.classical.inMangalHouse).toBe(true);
    expect(d.popular.present).toBe(false);
    expect(d.raw.every((r) => !r.dosha)).toBe(true);
    // And a profile house outside the verse never makes the classical yoga.
    const second = mangalDosha(
      { signs: { ...BASE, Mars: 1 }, lagnaSign: 0, aspects: grahaDrishti(BASE, P), ...WAXING },
      { ...P, mangalHouses: [2] },
    );
    expect(second.classical.state).toBe('absent');
    expect(second.popular.frames).toEqual(['lagna']);
  });
});

describe('V3: both partners (BPHS 80.48-49)', () => {
  const present = dosha({});
  const absent = dosha({ Mars: 1 });
  const unknown = dosha({}, null);

  it('both have the classical yoga: cancelled, cited', () => {
    const m = mangalMatch(present, present);
    expect(m.classical.state).toBe('cancelled-both');
    expect(m.classical.cancellation?.source.locator).toBe('BPHS 80.48-49');
    expect(m.popular.state).toBe('both');
    expect(m.popular.note).toContain('BPHS 80.49');
  });

  it('one partner only: one-sided; neither: none; unknown time: insufficient', () => {
    expect(mangalMatch(present, absent).classical.state).toBe('one-sided');
    expect(mangalMatch(absent, present).classical.state).toBe('one-sided');
    expect(mangalMatch(absent, dosha({ Mars: 2 })).classical.state).toBe('none');
    expect(mangalMatch(present, unknown).classical.state).toBe('insufficient');
    expect(mangalMatch(present, absent).popular.note).toBeUndefined();
  });
});

describe('mangalFromChart on chart facts', () => {
  let swe: Swe;
  beforeAll(async () => {
    swe = await loadShared();
  });
  it('reads signs, lagna and aspects from the first segment', () => {
    const f = unwrap(
      computeChartFacts({ jdUt: 2447892.5, lat: 28.6, lon: 77.2, asOf: '2000-01-01' }, P, swe),
    );
    const d = mangalFromChart(f, P);
    expect(d.raw.map((r) => r.frame)).toEqual(['lagna', 'Moon', 'Venus']);
    const noTime = unwrap(
      computeChartFacts(
        { jdUt: 2447892.5, lat: 28.6, lon: 77.2, asOf: '2000-01-01', timeKnown: false },
        P,
        swe,
      ),
    );
    expect(mangalFromChart(noTime, P).classical.state).toBe('insufficient');
  });
});
