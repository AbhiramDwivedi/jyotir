/**
 * Ashtakoota matching.
 * - V3 traditional fidelity: the hand-checked pair from reference/python/tests/test_engine.py
 *   (24.5, worked by hand from the textbook rules), same-nakshatra Nadi, Yoni table symmetry and
 *   its zeros = the MC 6.26 enemy pairs, tara counting (MC 6.24), koota maxima (MC 6.21).
 * - Exceptions: one positive and one negative fixture per located verse (MC 6.32, 6.33, 6.35).
 * - Properties: totals 0..36, exceptions never change any score.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  KOOTAS,
  NORTH_INDIAN_V1,
  YONI_ANIMALS,
  YONI_TABLE,
  ashtakoota,
  avakhada,
  matchSegments,
  tara,
  type AshtakootaResult,
  type IsoUtc,
  type KootaName,
  type KootaResult,
  type MatchPartner,
} from '../src/index.js';

const P = NORTH_INDIAN_V1;
const at = (lon: number, moonNavamsa?: number): MatchPartner =>
  moonNavamsa === undefined ? avakhada(lon) : ({ ...avakhada(lon), moonNavamsa } as MatchPartner);
const koota = (r: AshtakootaResult, k: KootaName): KootaResult => {
  const x = r.kootas.find((y) => y.koota === k);
  if (x === undefined) throw new Error(`no ${k}`);
  return x;
};
const ids = (r: AshtakootaResult, k: KootaName): string[] =>
  koota(r, k).exceptions.map((e) => e.id);
const scores = (r: AshtakootaResult): Record<string, number> =>
  Object.fromEntries(r.kootas.map((k) => [k.koota, k.score]));

describe('V3: hand-checked pair and textbook facts', () => {
  it('groom Aries 5 (Ashwini) x bride Taurus 15 (Rohini) = 24.5 (test_engine.py, by hand)', () => {
    const r = ashtakoota(at(5), at(45), P);
    expect(scores(r)).toEqual({
      Varna: 1,
      Vashya: 2,
      Tara: 1.5,
      Yoni: 3,
      'Graha Maitri': 3,
      Gana: 6,
      Bhakoot: 0,
      Nadi: 8,
    });
    expect(r.total).toBe(24.5);
    expect(r.bhakootDosha).toBe(true);
    expect(r.nadiDosha).toBe(false);
  });

  it('same nakshatra gives Nadi 0 and a raw Nadi dosha', () => {
    const r = ashtakoota(at(45), at(45), P);
    expect(koota(r, 'Nadi').score).toBe(0);
    expect(r.nadiDosha).toBe(true);
    expect(r.total).toBeGreaterThanOrEqual(0);
    expect(r.total).toBeLessThanOrEqual(36);
  });

  it('Yoni table is symmetric and its zeros are exactly the MC 6.26 enemy pairs', () => {
    // "yoniḥ pādagayoḥ parasparamahāvairam": horse-buffalo, lion-elephant, sheep-monkey,
    // mongoose-serpent, deer-dog, cat-rat, tiger-cow.
    const enemy = [
      ['Horse', 'Buffalo'],
      ['Lion', 'Elephant'],
      ['Sheep', 'Monkey'],
      ['Mongoose', 'Serpent'],
      ['Deer', 'Dog'],
      ['Cat', 'Rat'],
      ['Tiger', 'Cow'],
    ].map(([a, b]) => [YONI_ANIMALS.indexOf(a as never), YONI_ANIMALS.indexOf(b as never)]);
    const zeros: string[] = [];
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 14; j++) {
        expect(YONI_TABLE[i]?.[j]).toBe(YONI_TABLE[j]?.[i]);
        if (YONI_TABLE[i]?.[j] === 0)
          zeros.push(`${String(Math.min(i, j))}-${String(Math.max(i, j))}`);
      }
    const want = enemy.map(
      ([a = 0, b = 0]) => `${String(Math.min(a, b))}-${String(Math.max(a, b))}`,
    );
    expect([...new Set(zeros)].sort()).toEqual(want.sort());
    for (let i = 0; i < 14; i++) expect(YONI_TABLE[i]?.[i]).toBe(4);
  });

  it('tara counts inclusively mod 9 (MC 6.24): count 3, 5, 7 inauspicious', () => {
    expect(tara(0, 0)).toBe(1); // Janma
    expect(tara(0, 2)).toBe(3); // 3rd nakshatra: Vipat
    expect(tara(0, 9)).toBe(1); // 10th: remainder 1
    expect(tara(0, 26)).toBe(9); // 27th: remainder 0 counts as 9
    expect(tara(26, 0)).toBe(2); // wraps
  });

  it('tara text gives the nakshatra count (1-27) and the tara it falls in, apart', () => {
    // groom Magha (10th nakshatra), bride Uttara Bhadrapada (26th): from the bride the groom is
    // the 12th (tara 3), from the groom the bride is the 17th (tara 8)
    const r = ashtakoota(at(125), at(340), P);
    expect(koota(r, 'Tara').detail).toContain(
      "Counted from the bride's nakshatra, the groom's is number 12 and falls in tara 3, an " +
        "unfavourable tara; counted from the groom's, the bride's is number 17 and falls in " +
        'tara 8, a favourable tara.',
    );
  });

  it('koota maxima are 1..8 in the MC 6.21 order, 36 in all', () => {
    expect(KOOTAS.map(([k]) => k)).toEqual([
      'Varna',
      'Vashya',
      'Tara',
      'Yoni',
      'Graha Maitri',
      'Gana',
      'Bhakoot',
      'Nadi',
    ]);
    expect(KOOTAS.map(([, m]) => m)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe('Exceptions (MC 6.32-35): positive and negative fixtures per verse', () => {
  it('MC 6.32 ekādhipatya: Aries x Scorpio (6/8, one lord Mars) cancels Bhakoot dosha', () => {
    const r = ashtakoota(at(5), at(215), P);
    expect(koota(r, 'Bhakoot').dosha).toBe(true);
    expect(ids(r, 'Bhakoot')).toContain('mc6.32-bhakoot-same-lord');
    expect(koota(r, 'Bhakoot').doshaCancelled).toBe(true);
    expect(koota(r, 'Bhakoot').score).toBe(0); // raw score unchanged
    const e = koota(r, 'Bhakoot').exceptions[0];
    expect(e?.source.locator).toBe('MC 6.32');
    expect(e?.source.etext).toContain('muhurta_chintamani.md L781-785');
  });

  it('MC 6.32 negative: Aries x Virgo (6/8, Mars x Mercury, enemies) stays a dosha', () => {
    const r = ashtakoota(at(5), at(175), P); // Ashwini (Adi) x Chitra (Madhya): no Nadi dosha
    expect(koota(r, 'Bhakoot').dosha).toBe(true);
    expect(r.nadiDosha).toBe(false);
    expect(ids(r, 'Bhakoot')).toEqual([]);
    expect(koota(r, 'Bhakoot').doshaCancelled).toBe(false);
    // The navamsa-lord clause is located but needs strength: reported, not guessed.
    expect(koota(r, 'Bhakoot').unevaluated.map((u) => u.id)).toEqual([
      'mc6.32-bhakoot-navamsa-lords',
    ]);
  });

  it('MC 6.32 friendly lords with nadi purity: Leo (Magha) x Pisces (Uttara Bhadrapada)', () => {
    const r = ashtakoota(at(125), at(340), P);
    expect(koota(r, 'Bhakoot').dosha).toBe(true);
    expect(r.nadiDosha).toBe(false);
    expect(ids(r, 'Bhakoot')).toEqual(['mc6.32-bhakoot-friendly-lords']);
  });

  it('MC 6.32 negative: friendly lords but one nadi: Leo (Magha) x Pisces (Revati)', () => {
    const r = ashtakoota(at(125), at(350), P);
    expect(koota(r, 'Bhakoot').dosha).toBe(true);
    expect(r.nadiDosha).toBe(true);
    expect(ids(r, 'Bhakoot')).toEqual([]);
  });

  it('MC 6.32 vashya absent but tara pure: Leo (P. Phalguni) x Sagittarius (Mula)', () => {
    const r = ashtakoota(at(140), at(245), P);
    expect(koota(r, 'Vashya').score).toBe(0);
    expect(koota(r, 'Tara').score).toBe(3);
    expect(ids(r, 'Vashya')).toEqual(['mc6.32-vashya-tara']);
  });

  it('MC 6.32 negative: vashya absent and tara impure: Leo (U. Phalguni 1) x Mula', () => {
    const r = ashtakoota(at(147), at(245), P);
    expect(koota(r, 'Vashya').score).toBe(0);
    expect(koota(r, 'Tara').score).toBe(1.5);
    expect(ids(r, 'Vashya')).toEqual([]);
  });

  it('MC 6.33 gana dosha cancelled by friendly rashi lords: Magha (Sun) x P. Ashadha (Jupiter)', () => {
    const r = ashtakoota(at(125), at(258), P);
    expect(koota(r, 'Gana').dosha).toBe(true);
    expect(ids(r, 'Gana')).toContain('mc6.33-gana-friendly-lords');
  });

  it('MC 6.33 negative, and the navamsa-lord clause: Magha (Sun) x Swati (Venus)', () => {
    const r = ashtakoota(at(125), at(190), P);
    expect(koota(r, 'Gana').dosha).toBe(true);
    expect(ids(r, 'Gana')).toEqual([]);
    expect(koota(r, 'Gana').unevaluated.map((u) => u.id)).toEqual([
      'mc6.33-gana-friendly-navamsa-lords',
    ]);
    // With Moon navamsas in Leo (Sun) and Sagittarius (Jupiter) the navamsa lords are friends.
    const withD9 = ashtakoota(at(125, 4), at(190, 8), P);
    expect(ids(withD9, 'Gana')).toEqual(['mc6.33-gana-friendly-navamsa-lords']);
    expect(koota(withD9, 'Gana').unevaluated).toEqual([]);
    // Navamsas in Leo (Sun) and Libra (Venus): enemies, no exception.
    expect(ids(ashtakoota(at(125, 4), at(190, 6), P), 'Gana')).toEqual([]);
  });

  it('MC 6.33 good bhakoot cancels graha enmity: Leo x Libra (3/11, Sun x Venus)', () => {
    const r = ashtakoota(at(125), at(190), P);
    expect(koota(r, 'Graha Maitri').dosha).toBe(true);
    expect(r.bhakootDosha).toBe(false);
    expect(ids(r, 'Graha Maitri')).toEqual(['mc6.33-maitri-good-bhakoot']);
  });

  it('MC 6.33 negative: Leo x Capricorn (6/8, Sun x Saturn) keeps the maitri dosha', () => {
    const r = ashtakoota(at(125), at(281), P);
    expect(koota(r, 'Graha Maitri').dosha).toBe(true);
    expect(r.bhakootDosha).toBe(true);
    expect(ids(r, 'Graha Maitri')).toEqual([]);
  });

  it('MC 6.35 one rashi, different nakshatras: Taurus Krittika x Taurus Rohini (both Antya)', () => {
    const r = ashtakoota(at(32), at(45), P);
    expect(r.nadiDosha).toBe(true);
    expect(ids(r, 'Nadi')).toEqual(['mc6.35-same-rashi-different-nakshatra']);
    expect(ids(r, 'Gana')).toContain('mc6.35-same-rashi-different-nakshatra');
    expect(koota(r, 'Nadi').score).toBe(0);
  });

  it('MC 6.35 negative: one nadi in different rashis and nakshatras (Ashwini x Ardra)', () => {
    const r = ashtakoota(at(5), at(70), P);
    expect(r.nadiDosha).toBe(true);
    expect(ids(r, 'Nadi')).toEqual([]);
    expect(koota(r, 'Nadi').doshaCancelled).toBe(false);
  });

  it('MC 6.35 one nakshatra, different rashis: Krittika 1 (Aries) x Krittika 2 (Taurus)', () => {
    const r = ashtakoota(at(28), at(32), P);
    expect(ids(r, 'Nadi').sort()).toEqual([
      'mc6.35-same-nakshatra-different-pada',
      'mc6.35-same-nakshatra-different-rashi',
    ]);
  });

  it('MC 6.35 one nakshatra, different padas: Rohini 1 x Rohini 3', () => {
    const r = ashtakoota(at(41), at(48), P);
    expect(ids(r, 'Nadi')).toEqual(['mc6.35-same-nakshatra-different-pada']);
  });

  it('MC 6.35 negative: one nakshatra and one pada (Rohini 2 x Rohini 2) keeps the Nadi dosha', () => {
    const r = ashtakoota(at(45), at(46), P);
    expect(r.nadiDosha).toBe(true);
    expect(ids(r, 'Nadi')).toEqual([]);
  });

  it('editorial readings are visible on the findings that rest on them', () => {
    const reading = (r: AshtakootaResult, k: KootaName, id: string) =>
      koota(r, k).exceptions.find((e) => e.id === id)?.reading;
    const sameLord = reading(ashtakoota(at(5), at(215), P), 'Bhakoot', 'mc6.32-bhakoot-same-lord');
    expect(sameLord?.editorial).toBe(true);
    expect(sameLord?.note).toContain('yadi');
    const friendly = reading(
      ashtakoota(at(125), at(340), P),
      'Bhakoot',
      'mc6.32-bhakoot-friendly-lords',
    );
    expect(friendly?.editorial).toBe(true);
    expect(friendly?.note).toContain('no Nadi dosha');
    const vt = reading(ashtakoota(at(140), at(245), P), 'Vashya', 'mc6.32-vashya-tara');
    expect(vt?.editorial).toBe(true);
    expect(vt?.note).toContain('3/3');
    expect(vt?.note).toContain('prokte duṣṭabhakūṭake');
    // A clause with a plain reading carries none.
    const r = ashtakoota(at(32), at(45), P); // Taurus Krittika x Taurus Rohini
    const plain = koota(r, 'Nadi').exceptions.find(
      (e) => e.id === 'mc6.35-same-rashi-different-nakshatra',
    );
    expect(plain).toBeDefined();
    expect(plain?.reading).toBeUndefined();
  });

  it('MC 6.32 navamsa-lord clause: not applicable under Nadi dosha or after an earlier cancellation', () => {
    const nav = (r: AshtakootaResult) => koota(r, 'Bhakoot').unevaluated.map((u) => u.id);
    // Leo (Magha) x Pisces (Revati): Bhakoot and Nadi dosha -> nāḍyṛkṣaśuddhau fails.
    const nadi = ashtakoota(at(125), at(350), P);
    expect(nadi.bhakootDosha && nadi.nadiDosha).toBe(true);
    expect(nav(nadi)).toEqual([]);
    expect(ids(nadi, 'Bhakoot')).toEqual([]);
    // One lord (Aries x Scorpio) and friendly lords (Leo x Pisces U. Bhadrapada) already cancel.
    const same = ashtakoota(at(5), at(215), P);
    expect(same.nadiDosha).toBe(false);
    expect(nav(same)).toEqual([]);
    const friendly = ashtakoota(at(125), at(340), P);
    expect(nav(friendly)).toEqual([]);
    // Aries (Ashwini, Adi) x Virgo (Chitra, Madhya): no Nadi dosha, enemy lords: the clause
    // applies and stays unevaluated.
    const open = ashtakoota(at(5), at(175), P);
    expect(open.nadiDosha).toBe(false);
    expect(nav(open)).toEqual(['mc6.32-bhakoot-navamsa-lords']);
  });

  it('exceptions are profile-controlled: with none enabled, no findings', () => {
    const r = ashtakoota(at(5), at(215), { ...P, kootaExceptions: [] });
    expect(r.kootas.flatMap((k) => [...k.exceptions, ...k.unevaluated])).toEqual([]);
  });
});

const lonArb = fc.double({ min: 0, max: 359.999999, noNaN: true });

describe('Properties', () => {
  it('totals lie in 0..36, equal the sum of the kootas, and each score in 0..max', () => {
    fc.assert(
      fc.property(lonArb, lonArb, (a, b) => {
        const r = ashtakoota(at(a), at(b), P);
        expect(r.total).toBeGreaterThanOrEqual(0);
        expect(r.total).toBeLessThanOrEqual(36);
        expect(r.total).toBe(r.kootas.reduce((s, k) => s + k.score, 0));
        for (const k of r.kootas) {
          expect(k.score).toBeGreaterThanOrEqual(0);
          expect(k.score).toBeLessThanOrEqual(k.max);
        }
      }),
      { numRuns: 2000 },
    );
  });

  it('exceptions never change a score, and attach only to a koota whose raw dosha holds', () => {
    fc.assert(
      fc.property(lonArb, lonArb, (a, b) => {
        const withEx = ashtakoota(at(a), at(b), P);
        const without = ashtakoota(at(a), at(b), { ...P, kootaExceptions: [] });
        expect(withEx.kootas.map((k) => k.score)).toEqual(without.kootas.map((k) => k.score));
        expect(withEx.total).toBe(without.total);
        for (const k of withEx.kootas) {
          if (!k.dosha) expect(k.exceptions).toEqual([]);
          expect(k.doshaCancelled).toBe(k.dosha && k.exceptions.length > 0);
        }
      }),
      { numRuns: 2000 },
    );
  });

  it('matchSegments evaluates every pair of Avakhada segments', () => {
    const t = '2000-01-01T00:00:00.000Z' as IsoUtc;
    const seg = (lon: number) => ({ fromUtc: t, toUtc: t, value: avakhada(lon) });
    const out = matchSegments({ groom: [seg(5), seg(20)], bride: [seg(45)] }, P);
    expect(out).toHaveLength(2);
    expect(out[0]?.result.total).toBe(24.5);
  });
});
